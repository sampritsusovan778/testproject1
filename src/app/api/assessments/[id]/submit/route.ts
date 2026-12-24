import { NextResponse } from "next/server";
import { z } from "zod";
import type { Prisma, ProctoringStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireApprovedRole } from "@/lib/auth";
import { mergeCompetencyScores } from "@/lib/competency";
import { issueCertificateIfEligible } from "@/lib/certificates";

const submitSchema = z.object({
  answers: z.record(z.string(), z.number().int().min(0).max(5)).default({}),
  violationLogs: z
    .array(
      z.object({
        timestamp: z.string().max(64),
        type: z.string().max(64),
        detail: z.string().max(400),
      })
    )
    .max(200)
    .optional()
    .default([]),
  autoSubmitted: z.boolean().optional().default(false),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApprovedRole(["TRAINEE", "ADMIN"]);
  if ("error" in auth) return auth.error;

  const { id } = await context.params;

  try {
    const body = await request.json();
    const parsed = submitSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid submission payload." }, { status: 400 });
    }

    const assessment = await prisma.assessment.findUnique({
      where: { id },
      include: {
        competency: { select: { id: true, code: true } },
        questions: {
          orderBy: { orderIndex: "asc" },
          include: {
            competency: { select: { code: true } },
          },
        },
      },
    });

    if (!assessment) {
      return NextResponse.json({ error: "Assessment not found." }, { status: 404 });
    }

    // Server-side deadline enforcement
    if (assessment.deadline && Date.now() > assessment.deadline.getTime()) {
      return NextResponse.json(
        { error: "Assessment deadline has passed. Submissions are closed." },
        { status: 403 }
      );
    }

    // Server-side max-attempt enforcement
    const attemptCount = await prisma.submission.count({
      where: { assessmentId: assessment.id, traineeId: auth.user.id },
    });
    if (attemptCount >= assessment.maxAttempts) {
      return NextResponse.json(
        {
          error: `Maximum attempts (${assessment.maxAttempts}) reached. Ask your trainer to reset your latest attempt if needed.`,
        },
        { status: 403 }
      );
    }

    const totalQuestions = Math.max(1, assessment.questions.length);
    let correctCount = 0;

    const perComp = new Map<string, { correct: number; total: number }>();

    for (const q of assessment.questions) {
      const chosen = parsed.data.answers[q.id];
      const isCorrect = typeof chosen === "number" && chosen === q.correctIndex;
      if (isCorrect) correctCount += 1;

      const compCode = q.competency?.code ?? assessment.competency?.code;
      if (compCode) {
        const bucket = perComp.get(compCode) ?? { correct: 0, total: 0 };
        bucket.total += 1;
        if (isCorrect) bucket.correct += 1;
        perComp.set(compCode, bucket);
      }
    }

    const scorePct = Number(((correctCount / totalQuestions) * 100).toFixed(1));
    const passed = scorePct >= assessment.passingScore;

    const majorFlags = parsed.data.violationLogs.filter((v) =>
      ["TAB_SWITCH", "NO_FACE_DETECTED", "MULTIPLE_FACES", "COPY_PASTE_ATTEMPT"].includes(
        v.type
      )
    );
    let proctoringStatus: ProctoringStatus = "CLEAN";
    if (parsed.data.autoSubmitted) proctoringStatus = "AUTO_SUBMITTED";
    else if (majorFlags.length > 0) proctoringStatus = "FLAGGED";

    const submission = await prisma.submission.create({
      data: {
        assessmentId: assessment.id,
        traineeId: auth.user.id,
        attemptNumber: attemptCount + 1,
        scorePct,
        passed,
        proctoringStatus,
        violationLogsJson: parsed.data.violationLogs as unknown as Prisma.InputJsonValue,
      },
    });

    // Update trainee competency profile (baseline or course-linked competency)
    const compUpdates: Record<string, number> = {};
    for (const [code, bucket] of perComp.entries()) {
      compUpdates[code] = Math.round((bucket.correct / Math.max(1, bucket.total)) * 100);
    }
    if (assessment.competency?.code && !Object.prototype.hasOwnProperty.call(compUpdates, assessment.competency.code)) {
      compUpdates[assessment.competency.code] = Math.round(scorePct);
    }

    if (auth.user.role === "TRAINEE" && (assessment.isBaseline || Object.keys(compUpdates).length > 0)) {
      const existingProfile = await prisma.traineeProfile.findUnique({
        where: { userId: auth.user.id },
        select: { competencyBreakdownJson: true, baselineCompleted: true },
      });
      const merged = mergeCompetencyScores(
        existingProfile?.competencyBreakdownJson,
        compUpdates
      );
      await prisma.traineeProfile.upsert({
        where: { userId: auth.user.id },
        update: {
          baselineCompleted: existingProfile?.baselineCompleted || assessment.isBaseline,
          competencyBreakdownJson: merged as Prisma.InputJsonValue,
        },
        create: {
          userId: auth.user.id,
          designation: "Scientific Assistant",
          baselineCompleted: assessment.isBaseline,
          competencyBreakdownJson: merged as Prisma.InputJsonValue,
        },
      });
    }

    // Automatic certificate issuance check when course-linked assessment is passed
    let issuedCertificate = null;
    if (passed && assessment.courseId) {
      issuedCertificate = await issueCertificateIfEligible({
        traineeId: auth.user.id,
        courseId: assessment.courseId,
        scorePctOverride: scorePct,
      });
    }

    return NextResponse.json(
      {
        submission,
        correctCount,
        totalQuestions,
        passed,
        scorePct,
        issuedCertificate,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Assessment submit error:", err);
    return NextResponse.json({ error: "Unable to submit assessment." }, { status: 500 });
  }
}
