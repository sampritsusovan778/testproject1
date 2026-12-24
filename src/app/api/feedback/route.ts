import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApprovedRole } from "@/lib/auth";
import { recomputeTrainerRating } from "@/lib/certificates";

export const dynamic = "force-dynamic";

const feedbackCreateSchema = z.object({
  courseId: z.string().trim().min(1),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().min(3).max(1500),
});

export async function GET(request: Request) {
  const auth = await requireApprovedRole(["TRAINEE", "TRAINER", "ADMIN"]);
  if ("error" in auth) return auth.error;

  const url = new URL(request.url);
  const courseId = url.searchParams.get("courseId")?.trim() || undefined;

  const where: Record<string, unknown> = {};
  if (courseId) where.courseId = courseId;
  if (auth.user.role === "TRAINEE") where.traineeId = auth.user.id;
  if (auth.user.role === "TRAINER") where.trainerId = auth.user.id;

  const feedbacks = await prisma.feedback.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: {
      course: { select: { id: true, titleEn: true, titleHi: true } },
      trainer: { select: { id: true, name: true } },
      trainee: { select: { id: true, name: true, division: true } },
    },
  });

  return NextResponse.json({ feedbacks }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const auth = await requireApprovedRole(["TRAINEE", "ADMIN"]);
  if ("error" in auth) return auth.error;

  try {
    const body = await request.json();
    const parsed = feedbackCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Provide courseId, rating (1–5), and a short comment." },
        { status: 400 }
      );
    }

    const course = await prisma.course.findUnique({
      where: { id: parsed.data.courseId },
      select: { id: true, trainerId: true, isPublished: true },
    });
    if (!course) {
      return NextResponse.json({ error: "Course not found." }, { status: 404 });
    }

    if (auth.user.role === "TRAINEE") {
      const enrolled = await prisma.enrollment.findUnique({
        where: {
          traineeId_courseId: { traineeId: auth.user.id, courseId: course.id },
        },
        select: { id: true },
      });
      if (!enrolled) {
        return NextResponse.json(
          { error: "You must be enrolled in this course before submitting feedback." },
          { status: 403 }
        );
      }
    }

    const feedback = await prisma.feedback.create({
      data: {
        courseId: course.id,
        trainerId: course.trainerId,
        traineeId: auth.user.id,
        rating: parsed.data.rating,
        comment: parsed.data.comment,
      },
    });

    const trainerRating = await recomputeTrainerRating(course.trainerId);

    return NextResponse.json({ feedback, trainerRating }, { status: 201 });
  } catch (err) {
    console.error("Feedback POST error:", err);
    return NextResponse.json({ error: "Unable to submit feedback." }, { status: 500 });
  }
}
