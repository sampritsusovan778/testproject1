import type { EnrollmentStatus, Role } from "@prisma/client";
import { prisma } from "./prisma";

export type GapStatus = "ON_TRACK" | "NEEDS_FOCUS" | "CRITICAL_GAP" | "NOT_ASSESSED";
export type PriorityLevel = "HIGH" | "MEDIUM" | "LOW";

export interface CompetencyMatrixRow {
  competency: {
    id: string;
    code: string;
    nameEn: string;
    nameHi: string;
    domain: string;
    targetScore: number;
  };
  targetScore: number;
  actualScore: number | null;
  gap: number;
  status: GapStatus;
  priority: PriorityLevel;
}

export interface RecommendedCourseDTO {
  id: string;
  code: string;
  titleEn: string;
  titleHi: string;
  descriptionEn: string;
  descriptionHi: string;
  difficulty: string;
  estimatedHours: number | null;
  competency: {
    id: string;
    code: string;
    nameEn: string;
    nameHi: string;
    domain: string;
  };
  trainer: { name: string; division: string };
  moduleCount: number;
  totalDurationMinutes: number;
  priority: PriorityLevel;
  gapDeficit: number;
  targetStatus: GapStatus;
  enrollmentStatus: EnrollmentStatus | null;
  progressPct: number;
}

export interface CompetencySummaryPayload {
  baselineCompleted: boolean;
  baselineAssessmentId: string | null;
  summaryCounts: {
    total: number;
    onTrack: number;
    needsFocus: number;
    criticalGap: number;
    notAssessed: number;
    averageMasteryPct: number | null;
  };
  matrix: CompetencyMatrixRow[];
  recommendedCourses: RecommendedCourseDTO[];
}

export function classifyGap(
  actualScore: number | null,
  targetScore: number
): { status: GapStatus; priority: PriorityLevel; gap: number } {
  if (actualScore === null || Number.isNaN(actualScore)) {
    return { status: "NOT_ASSESSED", priority: "HIGH", gap: targetScore };
  }
  const rounded = Math.round(actualScore);
  const gap = Math.max(0, targetScore - rounded);
  if (rounded >= targetScore) {
    return { status: "ON_TRACK", priority: "LOW", gap: 0 };
  }
  if (rounded >= targetScore - 20) {
    return { status: "NEEDS_FOCUS", priority: "MEDIUM", gap };
  }
  return { status: "CRITICAL_GAP", priority: "HIGH", gap };
}

function priorityRank(p: PriorityLevel): number {
  if (p === "HIGH") return 0;
  if (p === "MEDIUM") return 1;
  return 2;
}

export function parseBreakdownMap(raw: unknown): Record<string, number> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const result: Record<string, number> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof v !== "number" && typeof v !== "string") continue;
    const num = typeof v === "number" ? v : Number(v);
    if (!Number.isNaN(num) && Number.isFinite(num)) {
      result[k] = Math.max(0, Math.min(100, Math.round(num)));
    }
  }
  return result;
}

export async function computeTraineeCompetency(
  traineeId: string,
  role?: Role
): Promise<CompetencySummaryPayload> {
  const [competencies, profile, submissions, baselineAssessment, publishedCourses, enrollments] =
    await Promise.all([
      prisma.competency.findMany({ orderBy: { code: "asc" } }),
      prisma.traineeProfile.findUnique({
        where: { userId: traineeId },
        select: { baselineCompleted: true, competencyBreakdownJson: true },
      }),
      prisma.submission.findMany({
        where: { traineeId },
        orderBy: { submittedAt: "desc" },
        select: {
          scorePct: true,
          assessment: {
            select: {
              isBaseline: true,
              competencyId: true,
              competency: { select: { code: true } },
            },
          },
        },
      }),
      prisma.assessment.findFirst({
        where: { isBaseline: true },
        orderBy: { createdAt: "asc" },
        select: { id: true },
      }),
      prisma.course.findMany({
        where: { isPublished: true },
        orderBy: { updatedAt: "desc" },
        include: {
          competency: {
            select: { id: true, code: true, nameEn: true, nameHi: true, domain: true },
          },
          trainer: { select: { name: true, division: true } },
          modules: { select: { id: true, durationMinutes: true } },
        },
      }),
      prisma.enrollment.findMany({
        where: { traineeId },
        select: { courseId: true, status: true, progressPct: true },
      }),
    ]);

  const breakdown = parseBreakdownMap(profile?.competencyBreakdownJson);

  // Best graded non-baseline submission score per competencyId / code
  const bestSubmissionByCompId = new Map<string, number>();
  for (const sub of submissions) {
    const cid = sub.assessment.competencyId;
    if (!cid || sub.assessment.isBaseline) continue;
    const prev = bestSubmissionByCompId.get(cid);
    if (prev === undefined || sub.scorePct > prev) {
      bestSubmissionByCompId.set(cid, sub.scorePct);
    }
  }

  const matrix: CompetencyMatrixRow[] = competencies.map((comp) => {
    const baselineVal =
      breakdown[comp.id] !== undefined
        ? breakdown[comp.id]
        : breakdown[comp.code] !== undefined
          ? breakdown[comp.code]
          : null;
    const subVal = bestSubmissionByCompId.get(comp.id) ?? null;

    let actualScore: number | null = null;
    if (baselineVal !== null && subVal !== null) {
      actualScore = Math.round(Math.max(baselineVal, subVal));
    } else if (subVal !== null) {
      actualScore = Math.round(subVal);
    } else if (baselineVal !== null) {
      actualScore = Math.round(baselineVal);
    }

    const { status, priority, gap } = classifyGap(actualScore, comp.targetScore);

    return {
      competency: {
        id: comp.id,
        code: comp.code,
        nameEn: comp.nameEn,
        nameHi: comp.nameHi,
        domain: comp.domain,
        targetScore: comp.targetScore,
      },
      targetScore: comp.targetScore,
      actualScore,
      gap,
      status,
      priority,
    };
  });

  const assessedScores = matrix
    .map((m) => m.actualScore)
    .filter((s): s is number => s !== null);
  const averageMasteryPct =
    assessedScores.length > 0
      ? Math.round(assessedScores.reduce((a, b) => a + b, 0) / assessedScores.length)
      : null;

  const summaryCounts = {
    total: matrix.length,
    onTrack: matrix.filter((m) => m.status === "ON_TRACK").length,
    needsFocus: matrix.filter((m) => m.status === "NEEDS_FOCUS").length,
    criticalGap: matrix.filter((m) => m.status === "CRITICAL_GAP").length,
    notAssessed: matrix.filter((m) => m.status === "NOT_ASSESSED").length,
    averageMasteryPct,
  };

  const enrollmentByCourse = new Map(enrollments.map((e) => [e.courseId, e]));
  const rowByCompId = new Map(matrix.map((m) => [m.competency.id, m]));

  const recommendedCourses: RecommendedCourseDTO[] = publishedCourses
    .filter((c) => {
      const enr = enrollmentByCourse.get(c.id);
      return enr?.status !== "COMPLETED";
    })
    .map((c) => {
      const row = rowByCompId.get(c.competencyId);
      const enr = enrollmentByCourse.get(c.id);
      return {
        id: c.id,
        code: c.code || c.competency.code,
        titleEn: c.titleEn,
        titleHi: c.titleHi,
        descriptionEn: c.descriptionEn,
        descriptionHi: c.descriptionHi,
        difficulty: c.difficulty,
        estimatedHours: c.estimatedHours,
        competency: c.competency,
        trainer: c.trainer,
        moduleCount: c.modules.length,
        totalDurationMinutes: c.modules.reduce((acc, m) => acc + m.durationMinutes, 0),
        priority: row?.priority ?? "LOW",
        gapDeficit: row?.gap ?? 0,
        targetStatus: row?.status ?? "NOT_ASSESSED",
        enrollmentStatus: enr?.status ?? null,
        progressPct: enr?.progressPct ?? 0,
      };
    })
    .sort((a, b) => {
      const pDiff = priorityRank(a.priority) - priorityRank(b.priority);
      if (pDiff !== 0) return pDiff;
      return b.gapDeficit - a.gapDeficit;
    });

  return {
    baselineCompleted: Boolean(profile?.baselineCompleted) || role === "ADMIN",
    baselineAssessmentId: baselineAssessment?.id ?? null,
    summaryCounts,
    matrix,
    recommendedCourses,
  };
}
