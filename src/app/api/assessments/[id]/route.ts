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
  const isTrainee = auth.user.role === "TRAINEE";

  const assessment = await prisma.assessment.findUnique({
    where: { id },
    include: {
      course: { select: { id: true, titleEn: true, titleHi: true, trainerId: true } },
      competency: { select: { id: true, code: true, nameEn: true, nameHi: true } },
      questions: {
        orderBy: { orderIndex: "asc" },
        select: isTrainee
          ? {
              id: true,
              orderIndex: true,
              promptEn: true,
              promptHi: true,
              optionsEn: true,
              optionsHi: true,
              competencyId: true,
            }
          : {
              id: true,
              orderIndex: true,
              promptEn: true,
              promptHi: true,
              optionsEn: true,
              optionsHi: true,
              correctIndex: true,
              competencyId: true,
            },
      },
      submissions: isTrainee
        ? { where: { traineeId: auth.user.id }, orderBy: { attemptNumber: "desc" } }
        : {
            include: {
              trainee: {
                select: { id: true, name: true, email: true, division: true },
              },
            },
            orderBy: { submittedAt: "desc" },
          },
    },
  });

  if (!assessment) {
    return NextResponse.json({ error: "Assessment not found." }, { status: 404 });
  }

  return NextResponse.json({ assessment }, { headers: { "Cache-Control": "no-store" } });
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
    select: {
      id: true,
      createdById: true,
      isBaseline: true,
      course: { select: { trainerId: true } },
    },
  });
  if (!existing) {
    return NextResponse.json({ error: "Assessment not found." }, { status: 404 });
  }

  const isOwner =
    existing.createdById === auth.user.id ||
    existing.course?.trainerId === auth.user.id;
  if (auth.user.role !== "ADMIN" && !isOwner) {
    return NextResponse.json(
      { error: "You do not have permission to edit this assessment." },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const parsed = assessmentUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid assessment update payload.", issues: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const deadlineDate =
      parsed.data.deadline === null
        ? null
        : parsed.data.deadline && parsed.data.deadline.trim()
          ? new Date(parsed.data.deadline)
          : undefined;
    if (deadlineDate instanceof Date && Number.isNaN(deadlineDate.getTime())) {
      return NextResponse.json({ error: "Invalid deadline date." }, { status: 400 });
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (parsed.data.questions && parsed.data.questions.length > 0) {
        await tx.question.deleteMany({ where: { assessmentId: id } });
        await tx.question.createMany({
          data: parsed.data.questions.map((q, idx) => ({
            assessmentId: id,
            orderIndex: typeof q.orderIndex === "number" ? q.orderIndex : idx,
            promptEn: q.promptEn,
            promptHi: q.promptHi || q.promptEn,
            optionsEn: q.optionsEn,
            optionsHi:
              q.optionsHi && q.optionsHi.length === q.optionsEn.length
                ? q.optionsHi
                : q.optionsEn,
            correctIndex: Math.min(q.correctIndex, q.optionsEn.length - 1),
            competencyId: q.competencyId || null,
          })),
        });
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
          ...(parsed.data.courseId !== undefined
            ? { courseId: parsed.data.courseId || null }
            : {}),
          ...(parsed.data.competencyId !== undefined
            ? { competencyId: parsed.data.competencyId || null }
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
        },
        include: { questions: { orderBy: { orderIndex: "asc" } } },
      });
    });

    return NextResponse.json({ assessment: updated });
  } catch (err) {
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
  const existing = await prisma.assessment.findUnique({
    where: { id },
    select: {
      id: true,
      createdById: true,
      isBaseline: true,
      course: { select: { trainerId: true } },
    },
  });
  if (!existing) {
    return NextResponse.json({ error: "Assessment not found." }, { status: 404 });
  }

  const isOwner =
    existing.createdById === auth.user.id ||
    existing.course?.trainerId === auth.user.id;
  if (auth.user.role !== "ADMIN" && !isOwner) {
    return NextResponse.json(
      { error: "You do not have permission to manage this assessment." },
      { status: 403 }
    );
  }

  // Single latest-attempt reset mode: DELETE /api/assessments/:id?resetUserId=...
  const url = new URL(request.url);
  const resetUserId = url.searchParams.get("resetUserId")?.trim();
  if (resetUserId) {
    const latest = await prisma.submission.findFirst({
      where: { assessmentId: id, traineeId: resetUserId },
      orderBy: [{ attemptNumber: "desc" }, { submittedAt: "desc" }],
    });
    if (!latest) {
      return NextResponse.json(
        { error: "No submission found for this trainee on this assessment." },
        { status: 404 }
      );
    }
    await prisma.submission.delete({ where: { id: latest.id } });
    return NextResponse.json({
      reset: true,
      deletedSubmissionId: latest.id,
      traineeId: resetUserId,
      attemptNumber: latest.attemptNumber,
    });
  }

  // Protect mandatory baseline diagnostic from deletion
  if (existing.isBaseline) {
    return NextResponse.json(
      { error: "The baseline diagnostic assessment is protected and cannot be deleted." },
      { status: 403 }
    );
  }

  await prisma.assessment.delete({ where: { id } });
  return NextResponse.json({ deleted: true, id });
}
