import crypto from "node:crypto";
import { prisma } from "./prisma";

export async function generateUniqueCertificateCode(): Promise<string> {
  const year = new Date().getFullYear();
  for (let i = 0; i < 6; i++) {
    const suffix = crypto.randomInt(1000, 999999).toString().padStart(4, "0");
    const candidate = `IMD-CERT-${year}-${suffix}`;
    const exists = await prisma.certificate.findUnique({
      where: { code: candidate },
      select: { id: true },
    });
    if (!exists) return candidate;
  }
  const fallback = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `IMD-CERT-${year}-${fallback}`;
}

export async function getCertificateByCode(rawCode: string) {
  const normalized = decodeURIComponent(rawCode).trim().toUpperCase();
  if (!normalized || normalized.length > 64) return null;

  return prisma.certificate.findUnique({
    where: { code: normalized },
    select: {
      id: true,
      code: true,
      scorePct: true,
      issuedAt: true,
      revokedAt: true,
      traineeId: true,
      courseId: true,
      trainee: {
        select: {
          name: true,
          division: true,
          traineeProfile: {
            select: { designation: true },
          },
        },
      },
      course: {
        select: {
          titleEn: true,
          titleHi: true,
          difficulty: true,
          competency: {
            select: { code: true, nameEn: true, nameHi: true, domain: true },
          },
          trainer: {
            select: { name: true, division: true },
          },
        },
      },
    },
  });
}

/**
 * Issues a verifiable certificate automatically when:
 * 1) Trainee has completed all course modules (100% progress), AND
 * 2) Trainee has passed at least one linked assessment (or no linked assessment exists).
 * If a non-revoked certificate already exists for (traineeId, courseId), returns it unchanged.
 */
export async function issueCertificateIfEligible(params: {
  traineeId: string;
  courseId: string;
  scorePctOverride?: number;
}) {
  const { traineeId, courseId, scorePctOverride } = params;

  const existing = await prisma.certificate.findFirst({
    where: { traineeId, courseId, revokedAt: null },
    orderBy: { issuedAt: "desc" },
  });
  if (existing) {
    return existing;
  }

  const [enrollment, courseAssessments] = await Promise.all([
    prisma.enrollment.findUnique({
      where: {
        traineeId_courseId: { traineeId, courseId },
      },
      select: {
        progressPct: true,
        status: true,
      },
    }),
    prisma.assessment.findMany({
      where: { courseId, isBaseline: false },
      select: { id: true },
    }),
  ]);

  const completedModules =
    enrollment?.progressPct === 100 || enrollment?.status === "COMPLETED";

  // If course has linked assessments, require a passing submission
  let bestPassingScore: number | null =
    typeof scorePctOverride === "number" ? scorePctOverride : null;

  if (courseAssessments.length > 0) {
    const passingSub = await prisma.submission.findFirst({
      where: {
        traineeId,
        assessmentId: { in: courseAssessments.map((a) => a.id) },
        passed: true,
      },
      orderBy: { scorePct: "desc" },
      select: { scorePct: true },
    });

    if (!passingSub && bestPassingScore === null) {
      return null;
    }
    if (passingSub && (bestPassingScore === null || passingSub.scorePct > bestPassingScore)) {
      bestPassingScore = passingSub.scorePct;
    }
    // Wait until modules are complete OR allow issuance when assessment is passed & enrolled
    if (!completedModules) {
      return null;
    }
  } else if (!completedModules) {
    return null;
  }

  const finalScore = Number((bestPassingScore ?? 100).toFixed(1));
  const code = await generateUniqueCertificateCode();

  return prisma.certificate.create({
    data: {
      code,
      traineeId,
      courseId,
      scorePct: finalScore,
    },
  });
}

export async function recomputeTrainerRating(trainerId: string) {
  const agg = await prisma.feedback.aggregate({
    where: { trainerId },
    _avg: { rating: true },
    _count: { id: true },
  });

  const avgRating = Number((agg._avg.rating ?? 0).toFixed(2));
  const ratingCount = agg._count.id;

  await prisma.trainerProfile.updateMany({
    where: { userId: trainerId },
    data: { avgRating, ratingCount },
  });

  return { avgRating, ratingCount };
}
