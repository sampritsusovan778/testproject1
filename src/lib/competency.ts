import { prisma } from "./prisma";

export type CompetencyStatus = "STRONG" | "ON_TRACK" | "NEEDS_FOCUS" | "UNASSESSED";

export interface CompetencyGapItem {
  id: string;
  code: string;
  nameEn: string;
  nameHi: string;
  domain: string;
  targetScore: number;
  score: number | null;
  gap: number;
  status: CompetencyStatus;
  recommendedCourses: Array<{
    id: string;
    titleEn: string;
    titleHi: string;
    difficulty: string;
  }>;
}

export function parseCompetencyBreakdown(raw: unknown): Record<string, number> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const out: Record<string, number> = {};
  for (const [key, val] of Object.entries(raw as Record<string, unknown>)) {
    const num = typeof val === "number" ? val : Number(val);
    if (Number.isFinite(num)) {
      out[key] = Math.max(0, Math.min(100, Math.round(num)));
    }
  }
  return out;
}

export function mergeCompetencyScores(
  existing: unknown,
  updates: Record<string, number>
): Record<string, number> {
  const base = parseCompetencyBreakdown(existing);
  for (const [code, score] of Object.entries(updates)) {
    if (!Number.isFinite(score)) continue;
    base[code] = Math.max(0, Math.min(100, Math.round(score)));
  }
  return base;
}

export async function getCompetencyGapAnalysis(userId: string): Promise<{
  baselineCompleted: boolean;
  designation: string;
  items: CompetencyGapItem[];
  averageScore: number | null;
  weakestCompetencies: CompetencyGapItem[];
}> {
  const [profile, competencies, publishedCourses] = await Promise.all([
    prisma.traineeProfile.findUnique({
      where: { userId },
      select: {
        designation: true,
        baselineCompleted: true,
        competencyBreakdownJson: true,
      },
    }),
    prisma.competency.findMany({
      orderBy: { code: "asc" },
    }),
    prisma.course.findMany({
      where: { isPublished: true },
      select: {
        id: true,
        titleEn: true,
        titleHi: true,
        difficulty: true,
        competencyId: true,
      },
      orderBy: { updatedAt: "desc" },
    }),
  ]);

  const scores = parseCompetencyBreakdown(profile?.competencyBreakdownJson);

  const items: CompetencyGapItem[] = competencies.map((comp) => {
    const hasScore = Object.prototype.hasOwnProperty.call(scores, comp.code);
    const score = hasScore ? scores[comp.code] : null;
    const gap = score === null ? comp.targetScore : Math.max(0, comp.targetScore - score);

    let status: CompetencyStatus = "UNASSESSED";
    if (score !== null) {
      if (score >= comp.targetScore + 10) status = "STRONG";
      else if (score >= comp.targetScore) status = "ON_TRACK";
      else status = "NEEDS_FOCUS";
    }

    const recommendedCourses = publishedCourses
      .filter((c) => c.competencyId === comp.id)
      .map((c) => ({
        id: c.id,
        titleEn: c.titleEn,
        titleHi: c.titleHi,
        difficulty: c.difficulty,
      }));

    return {
      id: comp.id,
      code: comp.code,
      nameEn: comp.nameEn,
      nameHi: comp.nameHi,
      domain: comp.domain,
      targetScore: comp.targetScore,
      score,
      gap,
      status,
      recommendedCourses,
    };
  });

  const assessedScores = items
    .map((i) => i.score)
    .filter((s): s is number => s !== null);

  const averageScore =
    assessedScores.length > 0
      ? Number(
          (
            assessedScores.reduce((sum, s) => sum + s, 0) / assessedScores.length
          ).toFixed(1)
        )
      : null;

  const weakestCompetencies = [...items]
    .filter((i) => i.status === "NEEDS_FOCUS" || i.status === "UNASSESSED")
    .sort((a, b) => b.gap - a.gap);

  return {
    baselineCompleted: profile?.baselineCompleted ?? false,
    designation: profile?.designation ?? "IMD Personnel",
    items,
    averageScore,
    weakestCompetencies,
  };
}
