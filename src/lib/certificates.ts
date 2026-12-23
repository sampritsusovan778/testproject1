import crypto from "node:crypto";
import { prisma } from "./prisma";

export interface IssuedCertificateDTO {
  id: string;
  code: string;
  scorePct: number;
  issuedAt: string;
  revokedAt: string | null;
  courseId: string;
  traineeId: string;
}

/**
 * Auto-issues a verifiable IMD certificate when:
 * 1. Trainee enrollment in the course has progressPct === 100 (status === "COMPLETED").
 * 2. If the course has one or more linked non-baseline assessments, the trainee has
 *    passed at least one submission for a linked assessment.
 * 3. Returns existing active (non-revoked) certificate without duplicating.
 */
export async function maybeIssueCourseCertificate(
  traineeId: string,
  courseId: string
): Promise<IssuedCertificateDTO | null> {
  const [enrollment, linkedAssessments, existingActive] = await Promise.all([
    prisma.enrollment.findUnique({
      where: { traineeId_courseId: { traineeId, courseId } },
      select: { status: true, progressPct: true },
    }),
    prisma.assessment.findMany({
      where: { courseId, isBaseline: false },
      select: { id: true },
    }),
    prisma.certificate.findFirst({
      where: { traineeId, courseId, revokedAt: null },
      orderBy: { issuedAt: "desc" },
    }),
  ]);

  if (!enrollment || enrollment.progressPct < 100 || enrollment.status !== "COMPLETED") {
    return null;
  }

  if (existingActive) {
    return {
      id: existingActive.id,
      code: existingActive.code,
      scorePct: existingActive.scorePct,
      issuedAt: existingActive.issuedAt.toISOString(),
      revokedAt: existingActive.revokedAt?.toISOString() ?? null,
      courseId: existingActive.courseId,
      traineeId: existingActive.traineeId,
    };
  }

  let bestScore = 100;

  if (linkedAssessments.length > 0) {
    const assessmentIds = linkedAssessments.map((a) => a.id);
    const bestPassing = await prisma.submission.findFirst({
      where: {
        traineeId,
        assessmentId: { in: assessmentIds },
        passed: true,
      },
      orderBy: { scorePct: "desc" },
      select: { scorePct: true },
    });

    if (!bestPassing) {
      return null;
    }
    bestScore = bestPassing.scorePct;
  }

  const year = new Date().getFullYear();

  for (let attempt = 0; attempt < 8; attempt++) {
    const random4 = crypto.randomInt(1000, 10000);
    const code = `IMD-CERT-${year}-${random4}`;
    const conflict = await prisma.certificate.findUnique({
      where: { code },
      select: { id: true },
    });
    if (conflict) continue;

    const created = await prisma.certificate.create({
      data: {
        code,
        traineeId,
        courseId,
        scorePct: Number(bestScore.toFixed(1)),
      },
    });

    return {
      id: created.id,
      code: created.code,
      scorePct: created.scorePct,
      issuedAt: created.issuedAt.toISOString(),
      revokedAt: null,
      courseId: created.courseId,
      traineeId: created.traineeId,
    };
  }

  throw new Error("Could not generate a unique certificate code after retries.");
}
