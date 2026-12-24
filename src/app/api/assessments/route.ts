import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApprovedRole } from "@/lib/auth";
import { assessmentCreateSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireApprovedRole(["TRAINEE", "TRAINER", "ADMIN"]);
  if ("error" in auth) return auth.error;

  if (auth.user.role === "TRAINEE") {
    const assessments = await prisma.assessment.findMany({
      orderBy: [{ isBaseline: "desc" }, { createdAt: "desc" }],
      include: {
        course: { select: { id: true, code: true, titleEn: true, titleHi: true } },
        competency: { select: { id: true, code: true, nameEn: true, nameHi: true } },
        _count: { select: { questions: true } },
        submissions: {
          where: { traineeId: auth.user.id },
          orderBy: [{ submittedAt: "desc" }, { attemptNumber: "desc" }],
          select: {
            id: true,
            attemptNumber: true,
            scorePct: true,
            passed: true,
            proctoringStatus: true,
            submittedAt: true,
          },
        },
      },
    });

    const now = Date.now();
    return NextResponse.json(
      {
        serverNow: new Date(now).toISOString(),
        assessments: assessments.map((a) => {
          const attemptsUsed = a.submissions.length;
          const remainingAttempts = Math.max(0, a.maxAttempts - attemptsUsed);
          const isPastDeadline = a.deadline ? now > a.deadline.getTime() : false;
          return {
            id: a.id,
            titleEn: a.titleEn,
            titleHi: a.titleHi,
            descriptionEn: a.descriptionEn,
            descriptionHi: a.descriptionHi,
            courseId: a.courseId,
            competencyId: a.competencyId,
            isBaseline: a.isBaseline,
            durationMinutes: a.durationMinutes,
            passingScore: a.passingScore,
            deadline: a.deadline?.toISOString() ?? null,
            maxAttempts: a.maxAttempts,
            enableProctoring: a.enableProctoring,
            requireWebcam: a.requireWebcam,
            course: a.course,
            competency: a.competency,
            questionCount: a._count.questions,
            attemptsUsed,
            remainingAttempts,
            isPastDeadline,
            canAttempt: !isPastDeadline && remainingAttempts > 0,
            lastSubmission: a.submissions[0]
              ? {
                  ...a.submissions[0],
                  submittedAt: a.submissions[0].submittedAt.toISOString(),
                }
              : null,
          };
        }),
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  const whereClause = auth.user.role === "ADMIN" ? {} : { createdById: auth.user.id };

  const assessments = await prisma.assessment.findMany({
    where: whereClause,
    orderBy: [{ isBaseline: "desc" }, { createdAt: "desc" }],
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

  return NextResponse.json(
    {
      assessments: assessments.map((a) => {
        const cleanCount = a.submissions.filter((s) => s.proctoringStatus === "CLEAN").length;
        const flaggedCount = a.submissions.filter((s) => s.proctoringStatus === "FLAGGED").length;
        const autoSubmittedCount = a.submissions.filter(
          (s) => s.proctoringStatus === "AUTO_SUBMITTED"
        ).length;

        return {
          ...a,
          deadline: a.deadline?.toISOString() ?? null,
          createdAt: a.createdAt.toISOString(),
          questionCount: a.questions.length,
          integritySummary: {
            total: a.submissions.length,
            clean: cleanCount,
            flagged: flaggedCount,
            autoSubmitted: autoSubmittedCount,
          },
          submissions: a.submissions.map((s) => ({
            ...s,
            submittedAt: s.submittedAt.toISOString(),
          })),
        };
      }),
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(request: Request) {
  const auth = await requireApprovedRole(["TRAINER", "ADMIN"]);
  if ("error" in auth) return auth.error;

  try {
    const body = await request.json();
    const parsed = assessmentCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid assessment fields. Check maxAttempts (1–5) and question options.",
          issues: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    for (const q of parsed.data.questions) {
      if (q.correctIndex < 0 || q.correctIndex >= q.optionsEn.length) {
        return NextResponse.json(
          { error: `Question "${q.promptEn.slice(0, 40)}" has an invalid correct answer index.` },
          { status: 400 }
        );
      }
    }

    let deadlineDate: Date | null = null;
    if (parsed.data.deadline) {
      const candidate = new Date(parsed.data.deadline);
      if (Number.isNaN(candidate.getTime())) {
        return NextResponse.json({ error: "Invalid deadline date." }, { status: 400 });
      }
      deadlineDate = candidate;
    }

    const created = await prisma.assessment.create({
      data: {
        titleEn: parsed.data.titleEn,
        titleHi: parsed.data.titleHi || parsed.data.titleEn,
        descriptionEn: parsed.data.descriptionEn || "",
        descriptionHi: parsed.data.descriptionHi || parsed.data.descriptionEn || "",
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
            orderIndex: idx,
            promptEn: q.promptEn,
            promptHi: q.promptHi || q.promptEn,
            optionsEn: q.optionsEn,
            optionsHi:
              q.optionsHi && q.optionsHi.length === q.optionsEn.length
                ? q.optionsHi.map((opt, i) => opt.trim() || q.optionsEn[i])
                : q.optionsEn,
            correctIndex: q.correctIndex,
            competencyId: q.competencyId || parsed.data.competencyId || null,
          })),
        },
      },
      include: {
        course: { select: { id: true, code: true, titleEn: true, titleHi: true } },
        competency: { select: { id: true, code: true, nameEn: true, nameHi: true } },
        questions: { orderBy: { orderIndex: "asc" } },
      },
    });

    return NextResponse.json({ assessment: created }, { status: 201 });
  } catch (err) {
    console.error("Assessment POST error:", err);
    return NextResponse.json({ error: "Unable to create assessment." }, { status: 500 });
  }
}
