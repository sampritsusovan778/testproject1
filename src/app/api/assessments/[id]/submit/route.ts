import { NextResponse } from "next/server";
import type { ProctoringStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireApprovedRole } from "@/lib/auth";
import { maybeIssueCourseCertificate } from "@/lib/certificates";
import { parseBreakdownMap } from "@/lib/competency";
import { submitAssessmentSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApprovedRole(["TRAINEE", "ADMIN"]);
  if ("error" in auth) return auth.error;

  const { id } = await context.params;
  const traineeId = auth.user.id;

  try {
    const body = await request.json();

    // Reject any attempt to sneak webcam images/frames in payload
    if (body?.frame || body?.image || body?.snapshot || body?.webcamFrame) {
      return NextResponse.json(
        { error: "Raw webcam frames are never accepted by this endpoint." },
        { status: 400 }
      );
    }

    const parsed = submitAssessmentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid submission payload.",
          issues: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const [assessment, attemptsUsed] = await Promise.all([
      prisma.assessment.findUnique({
        where: { id },
        include: {
          questions: {
            select: {
              id: true,
              correctIndex: true,
              competencyId: true,
              competency: { select: { code: true } },
            },
          },
        },
      }),
      prisma.submission.count({
        where: { assessmentId: id, traineeId },
      }),
    ]);

    if (!assessment) {
      return NextResponse.json({ error: "Assessment not found." }, { status: 404 });
    }

    if (assessment.deadline && new Date() > assessment.deadline) {
      return NextResponse.json(
        { error: "Assessment deadline has expired.", code: "DEADLINE_EXPIRED" },
        { status: 403 }
      );
    }

    if (attemptsUsed >= assessment.maxAttempts) {
      return NextResponse.json(
        {
          error: `Maximum attempts reached (${assessment.maxAttempts}/${assessment.maxAttempts}).`,
          code: "MAX_ATTEMPTS_REACHED",
        },
        { status: 403 }
      );
    }

    // Server-side grading strictly against DB correctIndex
    const totalQuestions = Math.max(1, assessment.questions.length);
    let correctCount = 0;

    const compStats = new Map<string, { correct: number; total: number }>();

    for (const q of assessment.questions) {
      const chosen = parsed.data.answers[q.id];
      const isCorrect = typeof chosen === "number" && chosen === q.correctIndex;
      if (isCorrect) correctCount += 1;

      const compKey = q.competency?.code ?? q.competencyId ?? assessment.competencyId;
      if (compKey) {
        const entry = compStats.get(compKey) ?? { correct: 0, total: 0 };
        entry.total += 1;
        if (isCorrect) entry.correct += 1;
        compStats.set(compKey, entry);
      }
    }

    const scorePct = Number(((correctCount / totalQuestions) * 100).toFixed(1));
    const passed = scorePct >= assessment.passingScore;

    // Server-derived proctoringStatus
    const violationLogs = parsed.data.violationLogs;
    let proctoringStatus: ProctoringStatus = "CLEAN";
    if (parsed.data.autoSubmitted || violationLogs.length >= 3) {
      proctoringStatus = "AUTO_SUBMITTED";
    } else if (violationLogs.length > 0) {
      proctoringStatus = "FLAGGED";
    }

    const autoSubmittedFlag =
      parsed.data.autoSubmitted || violationLogs.length >= 3;

    const submission = await prisma.submission.create({
      data: {
        assessmentId: assessment.id,
        traineeId,
        attemptNumber: attemptsUsed + 1,
        scorePct,
        passed,
        proctoringStatus,
        violationCount: violationLogs.length,
        autoSubmitted: autoSubmittedFlag,
        violationLogsJson: violationLogs,
      },
    });

    let competencyUpdated = false;

    if (assessment.isBaseline) {
      const existingProfile = await prisma.traineeProfile.findUnique({
        where: { userId: traineeId },
        select: { competencyBreakdownJson: true },
      });
      const currentBreakdown = parseBreakdownMap(existingProfile?.competencyBreakdownJson);
      for (const [key, stats] of compStats.entries()) {
        currentBreakdown[key] = Math.round((stats.correct / stats.total) * 100);
      }

      await prisma.traineeProfile.upsert({
        where: { userId: traineeId },
        update: {
          baselineCompleted: true,
          competencyBreakdownJson: currentBreakdown,
        },
        create: {
          userId: traineeId,
          cadre: "",
          designation: "",
          baselineCompleted: true,
          competencyBreakdownJson: currentBreakdown,
          credentialsJson: [],
        },
      });
      competencyUpdated = true;
    }

    const certificate =
      assessment.courseId && passed
        ? await maybeIssueCourseCertificate(traineeId, assessment.courseId)
        : null;

    return NextResponse.json(
      {
        submission: {
          id: submission.id,
          attemptNumber: submission.attemptNumber,
          scorePct: submission.scorePct,
          passed: submission.passed,
          correctCount,
          totalQuestions: assessment.questions.length,
          proctoringStatus: submission.proctoringStatus,
          violationCount: violationLogs.length,
          submittedAt: submission.submittedAt.toISOString(),
        },
        certificate,
        competencyUpdated,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Assessment submit error:", err);
    return NextResponse.json(
      { error: "Unable to grade and save submission." },
      { status: 500 }
    );
  }
}
