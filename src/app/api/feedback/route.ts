import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApprovedRole } from "@/lib/auth";
import { feedbackCreateSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const auth = await requireApprovedRole(["TRAINEE", "ADMIN"]);
  if ("error" in auth) return auth.error;

  try {
    const body = await request.json();
    const parsed = feedbackCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please provide a rating (1–5) and a brief review comment." },
        { status: 400 }
      );
    }

    const traineeId = auth.user.id;
    const { courseId, rating, comment } = parsed.data;

    const [course, enrollment] = await Promise.all([
      prisma.course.findUnique({
        where: { id: courseId },
        select: { id: true, trainerId: true },
      }),
      prisma.enrollment.findUnique({
        where: { traineeId_courseId: { traineeId, courseId } },
        select: { id: true },
      }),
    ]);

    if (!course) {
      return NextResponse.json({ error: "Course not found." }, { status: 404 });
    }
    if (!enrollment) {
      return NextResponse.json(
        { error: "Only enrolled trainees may submit feedback for this course." },
        { status: 403 }
      );
    }

    const sanitizedComment = comment.replace(/<[^>]*>/g, "").trim();

    const result = await prisma.$transaction(async (tx) => {
      const existing = await tx.feedback.findFirst({
        where: { courseId, traineeId },
        select: { id: true },
      });

      const feedback = existing
        ? await tx.feedback.update({
            where: { id: existing.id },
            data: { rating, comment: sanitizedComment },
          })
        : await tx.feedback.create({
            data: {
              courseId,
              trainerId: course.trainerId,
              traineeId,
              rating,
              comment: sanitizedComment,
            },
          });

      const agg = await tx.feedback.aggregate({
        where: { trainerId: course.trainerId },
        _avg: { rating: true },
        _count: { id: true },
      });

      const avgRating = Number((agg._avg.rating ?? 0).toFixed(2));
      const ratingCount = agg._count.id;

      await tx.trainerProfile.updateMany({
        where: { userId: course.trainerId },
        data: { avgRating, ratingCount },
      });

      return { feedback, avgRating, ratingCount };
    });

    return NextResponse.json(
      {
        feedback: {
          ...result.feedback,
          createdAt: result.feedback.createdAt.toISOString(),
        },
        trainerRating: {
          avgRating: result.avgRating,
          ratingCount: result.ratingCount,
        },
        message: "Thank you! Faculty rating has been updated live.",
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Feedback POST error:", err);
    return NextResponse.json({ error: "Unable to submit feedback." }, { status: 500 });
  }
}
