import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApprovedRole } from "@/lib/auth";
import { parseBreakdownMap } from "@/lib/competency";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireApprovedRole(["ADMIN"]);
  if ("error" in auth) return auth.error;

  const [competencies, trainees, enrollments, certs, submissions, courses, pendingUsers] =
    await Promise.all([
      prisma.competency.findMany({ orderBy: { code: "asc" } }),
      prisma.user.findMany({
        where: { role: "TRAINEE" },
        select: {
          id: true,
          division: true,
          approvalStatus: true,
          traineeProfile: {
            select: { baselineCompleted: true, competencyBreakdownJson: true },
          },
        },
      }),
      prisma.enrollment.findMany({ select: { status: true, progressPct: true } }),
      prisma.certificate.findMany({ select: { revokedAt: true } }),
      prisma.submission.findMany({
        select: { proctoringStatus: true, scorePct: true, traineeId: true },
      }),
      prisma.course.count({ where: { isPublished: true } }),
      prisma.user.count({ where: { approvalStatus: "PENDING" } }),
    ]);

  // Division readiness aggregation across all competencies
  const divisionMap = new Map<
    string,
    {
      division: string;
      traineeCount: number;
      baselineDone: number;
      buckets: Record<string, number[]>;
    }
  >();

  for (const tr of trainees) {
    const div = tr.division || "Unspecified Division";
    const entry = divisionMap.get(div) ?? {
      division: div,
      traineeCount: 0,
      baselineDone: 0,
      buckets: {},
    };
    entry.traineeCount += 1;
    if (tr.traineeProfile?.baselineCompleted) entry.baselineDone += 1;

    const scores = parseBreakdownMap(tr.traineeProfile?.competencyBreakdownJson);
    for (const comp of competencies) {
      const val =
        scores[comp.code] !== undefined ? scores[comp.code] : scores[comp.id];
      if (val !== undefined) {
        if (!entry.buckets[comp.code]) entry.buckets[comp.code] = [];
        entry.buckets[comp.code].push(val);
      }
    }
    divisionMap.set(div, entry);
  }

  const divisionMatrix = Array.from(divisionMap.values()).map((entry) => {
    const scoresByComp: Record<string, number | null> = {};
    const allVals: number[] = [];
    for (const comp of competencies) {
      const arr = entry.buckets[comp.code] ?? [];
      if (arr.length > 0) {
        const avg = Math.round(arr.reduce((a, b) => a + b, 0) / arr.length);
        scoresByComp[comp.code] = avg;
        allVals.push(avg);
      } else {
        scoresByComp[comp.code] = null;
      }
    }
    const avgReadiness =
      allVals.length > 0
        ? Math.round(allVals.reduce((a, b) => a + b, 0) / allVals.length)
        : 0;
    return {
      division: entry.division,
      shortDivision: entry.division.split(",").pop()?.trim() || entry.division.slice(0, 18),
      traineeCount: entry.traineeCount,
      baselineDone: entry.baselineDone,
      avgReadiness,
      scoresByComp,
    };
  });

  const competencyAverages = competencies.map((comp) => {
    const vals = divisionMatrix
      .map((d) => d.scoresByComp[comp.code])
      .filter((v): v is number => v !== null);
    const avgScore =
      vals.length > 0 ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : 0;
    return {
      code: comp.code,
      nameEn: comp.nameEn,
      targetScore: comp.targetScore,
      avgScore,
    };
  });

  return NextResponse.json(
    {
      kpis: {
        pendingApprovals: pendingUsers,
        publishedCourses: courses,
        totalEnrollments: enrollments.length,
        completedEnrollments: enrollments.filter((e) => e.status === "COMPLETED").length,
        validCertificates: certs.filter((c) => !c.revokedAt).length,
        revokedCertificates: certs.filter((c) => Boolean(c.revokedAt)).length,
        integrityClean: submissions.filter((s) => s.proctoringStatus === "CLEAN").length,
        integrityFlagged: submissions.filter((s) => s.proctoringStatus === "FLAGGED").length,
        integrityAutoSubmitted: submissions.filter(
          (s) => s.proctoringStatus === "AUTO_SUBMITTED"
        ).length,
      },
      competencies,
      divisionMatrix,
      competencyAverages,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
