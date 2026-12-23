import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApprovedRole } from "@/lib/auth";
import { assessmentUpdateSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApprovedRole(["TRAINEE", "TRAINER", "ADMIN"]);
  if ("error" in auth) return auth.error;

  const { id } = await context.params;

  // Anti-leak answer-key gating for TRAINEE role: NEVER select or return correctIndex!
  if (auth.user.role === "TRAINEE") {
    const [assessment, mySubmissions] = await Promise.all([
      prisma.assessment.findUnique({
        where: { id },
        select: {
          id: true,
          titleEn: true,
          titleHi: true,
          descriptionEn: true,
          descriptionHi: true,
          courseId: true,
          competencyId: true,
          isBaseline: true,
          durationMinutes: true,
          passingScore: true,
          deadline: true,
          maxAttempts: true,
          enableProctoring: true,
          requireWebcam: true,
          createdAt: true,
          course: { select: { id: true, titleEn: true, titleHi: true } },
          competency: { select: { id: true, code: true, nameEn: true, nameHi: true } },
          questions: {
            orderBy: { orderIndex: "asc" },
            select: {
              id: true,
              orderIndex: true,
              promptEn: true,
              promptHi: true,
              optionsEn: true,
              optionsHi: true,
              competencyId: true,
            },
          },
        },
      }),
      prisma.submission.findMany({
        where: { assessmentId: id, traineeId: auth.user.id },
        orderBy: [{ submittedAt: "desc" }, { attemptNumber: "desc" }],
        select: {
          id: true,
          attemptNumber: true,
          scorePct: true,
          passed: true,
          proctoringStatus: true,
          submittedAt: true,
        },
      }),
    ]);

    if (!assessment) {
      return NextResponse.json({ error: "Assessment not found." }, { status: 404 });
    }

    const now = Date.now();
    const attemptsUsed = mySubmissions.length;
    const remainingAttempts = Math.max(0, assessment.maxAttempts - attemptsUsed);
    const isPastDeadline = assessment.deadline ? now > assessment.deadline.getTime() : false;

    return NextResponse.json(
      {
        assessment: {
          ...assessment,
          deadline: assessment.deadline?.toISOString() ?? null,
          createdAt: assessment.createdAt.toISOString(),
        },
        attemptsUsed,
        remainingAttempts,
        isPastDeadline,
        canAttempt: !isPastDeadline && remainingAttempts > 0,
        serverNow: new Date(now).toISOString(),
        mySubmissions: mySubmissions.map((s) => ({
          ...s,
          submittedAt: s.submittedAt.toISOString(),
        })),
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  const assessment = await prisma.assessment.findUnique({
    where: { id },
    include: {
      course: { select: { id: true, titleEn: true, titleHi: true } },
      competency: { select: { id: true, code: true, nameEn: true, nameHi: true } },
      questions: { orderBy: { orderIndex: "asc" } },
      submissions: {
        orderBy: [{ submittedAt: "desc" }, { attemptNumber: "desc" }],
        include: {
          trainee: { select: { id: true, name: true, email: true, division: true } },
        },
      },
    },
  });

  if (!assessment) {
    return NextResponse.json({ error: "Assessment not found." }, { status: 404 });
  }
  if (assessment.createdById !== auth.user.id && auth.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Owner permission required." }, { status: 403 });
  }

  return NextResponse.json(
    {
      assessment: {
        ...assessment,
        deadline: assessment.deadline?.toISOString() ?? null,
        createdAt: assessment.createdAt.toISOString(),
        submissions: assessment.submissions.map((s) => ({
          ...s,
          submittedAt: s.submittedAt.toISOString(),
        })),
      },
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApprovedRole(["TRAINER", "ADMIN"]);
  if ("error" in auth) return auth.error;

  const { id } = await context.params;
  const existing = await prisma.assessment.findUnique({
    where: { id },
    select: { id: true, createdById: true, isBaseline: true },
  });

  if (!existing) {
    return NextResponse.json({ error: "Assessment not found." }, { status: 404 });
  }
  if (existing.createdById !== auth.user.id && auth.user.role !== "ADMIN") {
    return NextResponse.json(
      { error: "Only the owning faculty member or an Admin can modify this assessment." },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const parsed = assessmentUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid assessment update payload.",
          issues: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    let deadlineDate: Date | null | undefined = undefined;
    if (parsed.data.deadline === null) {
      deadlineDate = null;
    } else if (parsed.data.deadline) {
      const candidate = new Date(parsed.data.deadline);
      if (Number.isNaN(candidate.getTime())) {
        return NextResponse.json({ error: "Invalid deadline date." }, { status: 400 });
      }
      deadlineDate = candidate;
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (parsed.data.questions) {
        for (const q of parsed.data.questions) {
          if (q.correctIndex < 0 || q.correctIndex >= q.optionsEn.length) {
            throw new Error("INVALID_CORRECT_INDEX");
          }
        }
        await tx.question.deleteMany({ where: { assessmentId: id } });
      }

      return tx.assessment.update({
        where: { id },
        data: {
          ...(parsed.data.titleEn !== undefined ? { titleEn: parsed.data.titleEn } : {}),
          ...(parsed.data.titleHi !== undefined ? { titleHi: parsed.data.titleHi } : {}),
          ...(parsed.data.descriptionEn !== undefined
            ? { descriptionEn: parsed.data.descriptionEn }
            : {}),
          ...(parsed.data.descriptionHi !== undefined
            ? { descriptionHi: parsed.data.descriptionHi }
            : {}),
          ...(parsed.data.courseId !== undefined ? { courseId: parsed.data.courseId } : {}),
          ...(parsed.data.competencyId !== undefined
            ? { competencyId: parsed.data.competencyId }
            : {}),
          ...(parsed.data.durationMinutes !== undefined
            ? { durationMinutes: parsed.data.durationMinutes }
            : {}),
          ...(parsed.data.passingScore !== undefined
            ? { passingScore: parsed.data.passingScore }
            : {}),
          ...(deadlineDate !== undefined ? { deadline: deadlineDate } : {}),
          ...(parsed.data.maxAttempts !== undefined
            ? { maxAttempts: parsed.data.maxAttempts }
            : {}),
          ...(parsed.data.enableProctoring !== undefined
            ? { enableProctoring: parsed.data.enableProctoring }
            : {}),
          ...(parsed.data.requireWebcam !== undefined
            ? { requireWebcam: parsed.data.requireWebcam }
            : {}),
          ...(parsed.data.questions
            ? {
                questions: {
                  create: parsed.data.questions.map((q, idx) => ({
                    orderIndex: idx,
                    promptEn: q.promptEn,
                    promptHi: q.promptHi || q.promptEn,
                    optionsEn: q.optionsEn,
                    optionsHi:
                      q.optionsHi && q.optionsHi.length === q.optionsEn.length
                        ? q.optionsHi.map((opt, i) => opt.trim() || q.optionsEn[i])
                        : q.optionsEn,
                    correctIndex: q.correctIndex,
                    competencyId: q.competencyId || null,
                  })),
                },
              }
            : {}),
        },
        include: {
          questions: { orderBy: { orderIndex: "asc" } },
        },
      });
    });

    return NextResponse.json({ assessment: updated });
  } catch (err) {
    if ((err as Error).message === "INVALID_CORRECT_INDEX") {
      return NextResponse.json(
        { error: "One or more questions have an invalid correct answer index." },
        { status: 400 }
      );
    }
    console.error("Assessment PATCH error:", err);
    return NextResponse.json({ error: "Unable to update assessment." }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApprovedRole(["TRAINER", "ADMIN"]);
  if ("error" in auth) return auth.error;

  const { id } = await context.params;
  const { searchParams } = new URL(request.url);
  const resetUserId = searchParams.get("resetUserId")?.trim() || null;

  const existing = await prisma.assessment.findUnique({
    where: { id },
    select: { id: true, createdById: true, isBaseline: true },
  });

  if (!existing) {
    return NextResponse.json({ error: "Assessment not found." }, { status: 404 });
  }
  if (existing.createdById !== auth.user.id && auth.user.role !== "ADMIN") {
    return NextResponse.json(
      { error: "Only the owning faculty member or an Admin can perform this action." },
      { status: 403 }
    );
  }

  // Per-trainee latest-attempt reset (leaves assessment & all other attempts intact)
  if (resetUserId) {
    const latestSubmission = await prisma.submission.findFirst({
      where: { assessmentId: id, traineeId: resetUserId },
      orderBy: [{ submittedAt: "desc" }, { attemptNumber: "desc" }],
      select: { id: true, attemptNumber: true, traineeId: true },
    });

    if (!latestSubmission) {
      return NextResponse.json(
        { error: "No submission found for this trainee on this assessment." },
        { status: 404 }
      );
    }

    await prisma.submission.delete({ where: { id: latestSubmission.id } });
    return NextResponse.json({
      reset: true,
      deletedSubmissionId: latestSubmission.id,
      attemptNumber: latestSubmission.attemptNumber,
      traineeId: latestSubmission.traineeId,
    });
  }

  // Hard Baseline-Assessment Delete Protection
  if (existing.isBaseline) {
    return NextResponse.json(
      {
        error:
          "Baseline diagnostic assessments are locked and cannot be deleted. Contact MoES Nodal IT for baseline governance changes.",
        code: "BASELINE_PROTECTED",
      },
      { status: 403 }
    );
  }

  await prisma.assessment.delete({ where: { id } });
  return NextResponse.json({ deleted: true, id });
}
