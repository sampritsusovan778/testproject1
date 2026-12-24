import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApprovedRole } from "@/lib/auth";
import { courseCreateSchema, isSafeResourceUrl } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireApprovedRole(["TRAINER", "ADMIN"]);
  if ("error" in auth) return auth.error;

  const { user } = auth;
  const whereClause = user.role === "ADMIN" ? {} : { trainerId: user.id };

  const courses = await prisma.course.findMany({
    where: whereClause,
    orderBy: { updatedAt: "desc" },
    include: {
      competency: {
        select: { id: true, code: true, nameEn: true, nameHi: true, domain: true },
      },
      trainer: {
        select: {
          id: true,
          name: true,
          division: true,
          trainerProfile: { select: { avgRating: true, ratingCount: true } },
        },
      },
      modules: {
        orderBy: { orderIndex: "asc" },
      },
      enrollments: {
        orderBy: { updatedAt: "desc" },
        select: {
          id: true,
          status: true,
          progressPct: true,
          enrolledAt: true,
          updatedAt: true,
          trainee: {
            select: { id: true, name: true, email: true, division: true },
          },
        },
      },
      certificates: {
        select: {
          id: true,
          code: true,
          traineeId: true,
          scorePct: true,
          issuedAt: true,
          revokedAt: true,
        },
      },
    },
  });

  const formatted = courses.map((course) => {
    const certByTrainee = new Map(course.certificates.map((c) => [c.traineeId, c]));
    return {
      id: course.id,
      code: course.code || course.competency.code,
      titleEn: course.titleEn,
      titleHi: course.titleHi,
      descriptionEn: course.descriptionEn,
      descriptionHi: course.descriptionHi,
      trainerId: course.trainerId,
      competencyId: course.competencyId,
      difficulty: course.difficulty,
      estimatedHours:
        course.estimatedHours ??
        Number(
          (
            course.modules.reduce((acc, m) => acc + m.durationMinutes, 0) / 60
          ).toFixed(1)
        ),
      isPublished: course.isPublished,
      createdAt: course.createdAt.toISOString(),
      updatedAt: course.updatedAt.toISOString(),
      competency: course.competency,
      trainer: {
        id: course.trainer.id,
        name: course.trainer.name,
        division: course.trainer.division,
        avgRating: course.trainer.trainerProfile?.avgRating ?? 0,
        ratingCount: course.trainer.trainerProfile?.ratingCount ?? 0,
      },
      modules: course.modules,
      moduleCount: course.modules.length,
      totalDurationMinutes: course.modules.reduce((acc, m) => acc + m.durationMinutes, 0),
      enrollmentCount: course.enrollments.length,
      certificateCount: course.certificates.filter((c) => !c.revokedAt).length,
      roster: course.enrollments.map((enr) => {
        const cert = certByTrainee.get(enr.trainee.id);
        return {
          enrollmentId: enr.id,
          traineeId: enr.trainee.id,
          name: enr.trainee.name,
          email: enr.trainee.email,
          division: enr.trainee.division,
          status: enr.status,
          progressPct: enr.progressPct,
          updatedAt: enr.updatedAt.toISOString(),
          completedAt: enr.status === "COMPLETED" ? enr.updatedAt.toISOString() : null,
          certificate: cert
            ? {
                code: cert.code,
                scorePct: cert.scorePct,
                status: cert.revokedAt ? "REVOKED" : "ISSUED",
                issuedAt: cert.issuedAt.toISOString(),
              }
            : null,
        };
      }),
    };
  });

  return NextResponse.json({ courses: formatted }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const auth = await requireApprovedRole(["TRAINER", "ADMIN"]);
  if ("error" in auth) return auth.error;

  const { user } = auth;

  try {
    const body = await request.json();
    const parsed = courseCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Please check course fields.",
          issues: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    // Validate competency exists
    const competency = await prisma.competency.findUnique({
      where: { id: parsed.data.competencyId },
    });
    if (!competency) {
      return NextResponse.json({ error: "Selected competency not found." }, { status: 400 });
    }

    // Validate module URLs strictly
    for (const m of parsed.data.modules) {
      if (m.type !== "READING" && m.contentUrl && !isSafeResourceUrl(m.contentUrl)) {
        return NextResponse.json(
          {
            error: `Blocked unsafe URL in module "${m.titleEn}". Use https://, /uploads/*, or /resources/*.html only.`,
          },
          { status: 400 }
        );
      }
    }

    const created = await prisma.course.create({
      data: {
        code: parsed.data.code?.trim() || competency.code,
        titleEn: parsed.data.titleEn,
        titleHi: parsed.data.titleHi || parsed.data.titleEn,
        descriptionEn: parsed.data.descriptionEn,
        descriptionHi: parsed.data.descriptionHi || parsed.data.descriptionEn,
        trainerId: user.id,
        competencyId: parsed.data.competencyId,
        difficulty: parsed.data.difficulty,
        estimatedHours: parsed.data.estimatedHours ?? null,
        isPublished: parsed.data.isPublished ?? false,
        modules: {
          create: parsed.data.modules.map((m, idx) => ({
            orderIndex: idx,
            titleEn: m.titleEn,
            titleHi: m.titleHi || m.titleEn,
            type: m.type,
            contentUrl: m.type === "READING" ? "" : m.contentUrl,
            readingBodyEn: m.readingBodyEn,
            readingBodyHi: m.readingBodyHi || m.readingBodyEn,
            durationMinutes: m.durationMinutes,
          })),
        },
      },
      include: {
        competency: true,
        modules: { orderBy: { orderIndex: "asc" } },
      },
    });

    return NextResponse.json({ course: created }, { status: 201 });
  } catch (err) {
    console.error("Course POST error:", err);
    return NextResponse.json({ error: "Unable to create course." }, { status: 500 });
  }
}
