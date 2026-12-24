import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApprovedRole } from "@/lib/auth";
import { assessmentCreateSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireApprovedRole(["TRAINEE", "TRAINER", "ADMIN"]);
  if ("error" in auth) return auth.error;

  const { user } = auth;
  const where =
    user.role === "ADMIN"
      ? {}
      : user.role === "TRAINER"
        ? { OR: [{ createdById: user.id }, { course: { trainerId: user.id } }] }
        : {};

  const assessments = await prisma.assessment.findMany({
    where,
    orderBy: [{ isBaseline: "desc" }, { createdAt: "desc" }],
    include: {
      course: { select: { id: true, titleEn: true, titleHi: true } },
      competency: { select: { id: true, code: true, nameEn: true, nameHi: true } },
      questions: {
        orderBy: { orderIndex: "asc" },
        select:
          user.role === "TRAINEE"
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
      submissions:
        user.role === "TRAINEE"
          ? {
              where: { traineeId: user.id },
              orderBy: { attemptNumber: "desc" },
            }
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

  const payload = assessments.map((a) => {
    const rollups =
      user.role === "TRAINEE"
        ? undefined
        : {
            total: a.submissions.length,
            clean: a.submissions.filter((s) => s.proctoringStatus === "CLEAN").length,
            flagged: a.submissions.filter((s) => s.proctoringStatus === "FLAGGED").length,
            autoSubmitted: a.submissions.filter(
              (s) => s.proctoringStatus === "AUTO_SUBMITTED"
            ).length,
          };

    return {
      ...a,
      rollups,
    };
  });

  return NextResponse.json({ assessments: payload }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const auth = await requireApprovedRole(["TRAINER", "ADMIN"]);
  if ("error" in auth) return auth.error;

  try {
    const body = await request.json();
    const parsed = assessmentCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid assessment payload.", issues: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    // Ownership check if linked to a course
    if (parsed.data.courseId) {
      const course = await prisma.course.findUnique({
        where: { id: parsed.data.courseId },
        select: { id: true, trainerId: true },
      });
      if (!course) {
        return NextResponse.json({ error: "Linked course not found." }, { status: 400 });
      }
      if (auth.user.role !== "ADMIN" && course.trainerId !== auth.user.id) {
        return NextResponse.json(
          { error: "You can only attach assessments to your own courses." },
          { status: 403 }
        );
      }
    }

    for (const q of parsed.data.questions) {
      if (q.correctIndex >= q.optionsEn.length) {
        return NextResponse.json(
          { error: `Question "${q.promptEn.slice(0, 40)}" has an out-of-range correctIndex.` },
          { status: 400 }
        );
      }
    }

    const deadlineDate =
      parsed.data.deadline && parsed.data.deadline.trim()
        ? new Date(parsed.data.deadline)
        : null;
    if (deadlineDate && Number.isNaN(deadlineDate.getTime())) {
      return NextResponse.json({ error: "Invalid deadline date." }, { status: 400 });
    }

    const created = await prisma.assessment.create({
      data: {
        titleEn: parsed.data.titleEn,
        titleHi: parsed.data.titleHi || parsed.data.titleEn,
        descriptionEn: parsed.data.descriptionEn ?? "",
        descriptionHi: parsed.data.descriptionHi ?? "",
        courseId: parsed.data.courseId || null,
        competencyId: parsed.data.competencyId || null,
        createdById: auth.user.id,
        isBaseline: false,
        durationMinutes: parsed.data.durationMinutes,
        passingScore: parsed.data.passingScore,
        deadline: deadlineDate,
        maxAttempts: parsed.data.maxAttempts,
        enableProctoring: parsed.data.enableProctoring,
        requireWebcam: parsed.data.requireWebcam,
        questions: {
          create: parsed.data.questions.map((q, idx) => ({
            orderIndex: typeof q.orderIndex === "number" ? q.orderIndex : idx,
            promptEn: q.promptEn,
            promptHi: q.promptHi || q.promptEn,
            optionsEn: q.optionsEn,
            optionsHi: q.optionsHi && q.optionsHi.length === q.optionsEn.length ? q.optionsHi : q.optionsEn,
            correctIndex: q.correctIndex,
            competencyId: q.competencyId || parsed.data.competencyId || null,
          })),
        },
      },
      include: {
        questions: { orderBy: { orderIndex: "asc" } },
        course: { select: { id: true, titleEn: true, titleHi: true } },
        competency: { select: { id: true, code: true, nameEn: true, nameHi: true } },
      },
    });

    return NextResponse.json({ assessment: created }, { status: 201 });
  } catch (err) {
    console.error("Assessment POST error:", err);
    return NextResponse.json({ error: "Unable to create assessment." }, { status: 500 });
  }
}
