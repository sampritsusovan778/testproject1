import { prisma } from "./prisma";
import { parseCompetencyBreakdown } from "./competency";
import { evaluateValidityStatus } from "./vc-credentials";

export interface HeatmapRow {
  division: string;
  traineeCount: number;
  cells: Record<string, { avgScore: number | null; targetScore: number; sampleSize: number }>;
}

export async function getAdminAnalytics() {
  const [
    usersByRoleApproval,
    publishedCourses,
    draftCourses,
    enrollments,
    submissions,
    certificatesRaw,
    feedbackAgg,
    libraryCount,
    competencies,
    traineeProfiles,
    noticeCount,
  ] = await Promise.all([
    prisma.user.groupBy({
      by: ["role", "approvalStatus"],
      _count: { id: true },
    }),
    prisma.course.count({ where: { isPublished: true } }),
    prisma.course.count({ where: { isPublished: false } }),
    prisma.enrollment.findMany({
      select: { status: true, progressPct: true },
    }),
    prisma.submission.groupBy({
      by: ["proctoringStatus"],
      _count: { id: true },
    }),
    prisma.certificate.findMany({
      select: { issuedAt: true, revokedAt: true },
    }),
    prisma.feedback.aggregate({
      _avg: { rating: true },
      _count: { id: true },
    }),
    prisma.trainerLibraryResource.count(),
    prisma.competency.findMany({ orderBy: { code: "asc" } }),
    prisma.traineeProfile.findMany({
      select: {
        baselineCompleted: true,
        competencyBreakdownJson: true,
        user: {
          select: { division: true, approvalStatus: true },
        },
      },
    }),
    prisma.homepageNotice.count(),
  ]);

  const userSummary = {
    total: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
    trainees: 0,
    trainers: 0,
    admins: 0,
  };

  for (const row of usersByRoleApproval) {
    const count = row._count.id;
    userSummary.total += count;
    if (row.approvalStatus === "PENDING") userSummary.pending += count;
    if (row.approvalStatus === "APPROVED") userSummary.approved += count;
    if (row.approvalStatus === "REJECTED") userSummary.rejected += count;
    if (row.role === "TRAINEE") userSummary.trainees += count;
    if (row.role === "TRAINER") userSummary.trainers += count;
    if (row.role === "ADMIN") userSummary.admins += count;
  }

  const enrollmentCount = enrollments.length;
  const completedEnrollments = enrollments.filter((e) => e.status === "COMPLETED").length;
  const avgProgressPct =
    enrollmentCount > 0
      ? Number(
          (
            enrollments.reduce((sum, e) => sum + e.progressPct, 0) / enrollmentCount
          ).toFixed(1)
        )
      : 0;

  const integrity = {
    total: 0,
    clean: 0,
    flagged: 0,
    autoSubmitted: 0,
  };
  for (const s of submissions) {
    const c = s._count.id;
    integrity.total += c;
    if (s.proctoringStatus === "CLEAN") integrity.clean += c;
    if (s.proctoringStatus === "FLAGGED") integrity.flagged += c;
    if (s.proctoringStatus === "AUTO_SUBMITTED") integrity.autoSubmitted += c;
  }

  // Division x Competency Readiness Heatmap
  const divisionBuckets = new Map<
    string,
    { traineeCount: number; sums: Record<string, number>; counts: Record<string, number> }
  >();

  let baselineCompletedCount = 0;

  for (const tp of traineeProfiles) {
    if (tp.baselineCompleted) baselineCompletedCount += 1;
    const division = tp.user.division || "Unassigned";
    if (!divisionBuckets.has(division)) {
      divisionBuckets.set(division, { traineeCount: 0, sums: {}, counts: {} });
    }
    const bucket = divisionBuckets.get(division)!;
    bucket.traineeCount += 1;

    const scores = parseCompetencyBreakdown(tp.competencyBreakdownJson);
    for (const [code, score] of Object.entries(scores)) {
      bucket.sums[code] = (bucket.sums[code] ?? 0) + score;
      bucket.counts[code] = (bucket.counts[code] ?? 0) + 1;
    }
  }

  const heatmap: HeatmapRow[] = Array.from(divisionBuckets.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([division, bucket]) => {
      const cells: HeatmapRow["cells"] = {};
      for (const comp of competencies) {
        const sampleSize = bucket.counts[comp.code] ?? 0;
        const avgScore =
          sampleSize > 0
            ? Number((bucket.sums[comp.code] / sampleSize).toFixed(1))
            : null;
        cells[comp.code] = {
          avgScore,
          targetScore: comp.targetScore,
          sampleSize,
        };
      }
      let certificatesValid = 0;
  let certificatesExpiringSoon = 0;
  let certificatesExpired = 0;
  let certificatesRevoked = 0;
  for (const cert of certificatesRaw) {
    const { status } = evaluateValidityStatus({
      issuedAt: cert.issuedAt,
      revokedAt: cert.revokedAt,
    });
    if (status === "REVOKED") certificatesRevoked += 1;
    else if (status === "EXPIRED") certificatesExpired += 1;
    else if (status === "EXPIRING_SOON") {
      certificatesValid += 1;
      certificatesExpiringSoon += 1;
    } else certificatesValid += 1;
  }

  return {
        division,
        traineeCount: bucket.traineeCount,
        cells,
      };
    });

  let certificatesValid = 0;
  let certificatesExpiringSoon = 0;
  let certificatesExpired = 0;
  let certificatesRevoked = 0;
  for (const cert of certificatesRaw) {
    const { status } = evaluateValidityStatus({
      issuedAt: cert.issuedAt,
      revokedAt: cert.revokedAt,
    });
    if (status === "REVOKED") certificatesRevoked += 1;
    else if (status === "EXPIRED") certificatesExpired += 1;
    else if (status === "EXPIRING_SOON") {
      certificatesValid += 1;
      certificatesExpiringSoon += 1;
    } else certificatesValid += 1;
  }

  return {
    users: userSummary,
    courses: {
      published: publishedCourses,
      draft: draftCourses,
      total: publishedCourses + draftCourses,
    },
    enrollments: {
      total: enrollmentCount,
      completed: completedEnrollments,
      avgProgressPct,
    },
    baseline: {
      completed: baselineCompletedCount,
      totalTrainees: traineeProfiles.length,
    },
    integrity,
    certificates: {
      valid: certificatesValid,
      expiringSoon: certificatesExpiringSoon,
      expired: certificatesExpired,
      revoked: certificatesRevoked,
      total: certificatesRaw.length,
    },
    feedback: {
      avgRating: Number((feedbackAgg._avg.rating ?? 0).toFixed(2)),
      total: feedbackAgg._count.id,
    },
    libraryResources: libraryCount,
    notices: noticeCount,
    competencies: competencies.map((c) => ({
      code: c.code,
      nameEn: c.nameEn,
      nameHi: c.nameHi,
      domain: c.domain,
      targetScore: c.targetScore,
    })),
    heatmap,
    generatedAt: new Date().toISOString(),
  };
}
