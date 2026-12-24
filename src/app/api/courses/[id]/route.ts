import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApprovedRole } from "@/lib/auth";
import { courseUpdateSchema, isSafeResourceUrl } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApprovedRole(["TRAINEE", "TRAINER", "ADMIN"]);
  if ("error" in auth) return auth.error;

  const { id } = await context.params;
  const course = await prisma.course.findUnique({
    where: { id },
    include: {
      competency: true,
      trainer: {
        select: {
          id: true,
          name: true,
          division: true,
          trainerProfile: {
            select: { qualifications: true, avgRating: true, ratingCount: true },
          },
        },
      },
      modules: { orderBy: { orderIndex: "asc" } },
      libraryResources: { orderBy: { createdAt: "desc" } },
      assessments: {
        where: { isBaseline: false },
        select: {
          id: true,
          titleEn: true,
          titleHi: true,
          durationMinutes: true,
          passingScore: true,
          maxAttempts: true,
          deadline: true,
          enableProctoring: true,
          requireWebcam: true,
          _count: { select: { questions: true } },
        },
      },
      _count: { select: { enrollments: true, certificates: true } },
    },
  });

  if (!course) {
    return NextResponse.json({ error: "Course not found." }, { status: 404 });
  }

  // Visibility guard: unpublished drafts visible only to owner or ADMIN
  if (
    !course.isPublished &&
    auth.user.role !== "ADMIN" &&
    course.trainerId !== auth.user.id
  ) {
    return NextResponse.json({ error: "Course is not published." }, { status: 403 });
  }

  const enrollment = await prisma.enrollment.findUnique({
    where: {
      traineeId_courseId: { traineeId: auth.user.id, courseId: course.id },
    },
  });

  return NextResponse.json(
    { course, enrollment },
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
  const existing = await prisma.course.findUnique({
    where: { id },
    select: { id: true, trainerId: true },
  });
  if (!existing) {
    return NextResponse.json({ error: "Course not found." }, { status: 404 });
  }

  if (auth.user.role !== "ADMIN" && existing.trainerId !== auth.user.id) {
    return NextResponse.json(
      { error: "You can only modify courses assigned to you." },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const parsed = courseUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid course update payload.", issues: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    if (parsed.data.modules) {
      for (const mod of parsed.data.modules) {
        if (mod.contentUrl && mod.contentUrl.trim() && !isSafeResourceUrl(mod.contentUrl)) {
          return NextResponse.json(
            {
              error: `Unsafe URL in module "${mod.titleEn}". Only https://, /uploads/*, or /resources/*.html URLs are permitted.`,
            },
            { status: 400 }
          );
        }
      }
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (parsed.data.modules) {
        await tx.module.deleteMany({ where: { courseId: id } });
        if (parsed.data.modules.length > 0) {
          await tx.module.createMany({
            data: parsed.data.modules.map((m, idx) => ({
              courseId: id,
              orderIndex: typeof m.orderIndex === "number" ? m.orderIndex : idx,
              titleEn: m.titleEn,
              titleHi: m.titleHi || m.titleEn,
              type: m.type,
              contentUrl: m.contentUrl?.trim() ?? "",
              readingBodyEn: m.readingBodyEn ?? "",
              readingBodyHi: m.readingBodyHi ?? "",
              durationMinutes: m.durationMinutes ?? 15,
            })),
          });
        }
      }

      return tx.course.update({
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
          ...(parsed.data.competencyId !== undefined
            ? { competencyId: parsed.data.competencyId }
            : {}),
          ...(parsed.data.difficulty !== undefined
            ? { difficulty: parsed.data.difficulty }
            : {}),
          ...(parsed.data.isPublished !== undefined
            ? { isPublished: parsed.data.isPublished }
            : {}),
        },
        include: {
          competency: true,
          modules: { orderBy: { orderIndex: "asc" } },
        },
      });
    });

    return NextResponse.json({ course: updated });
  } catch (err) {
    console.error("Course PATCH error:", err);
    return NextResponse.json({ error: "Unable to update course." }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApprovedRole(["TRAINER", "ADMIN"]);
  if ("error" in auth) return auth.error;

  const { id } = await context.params;
  const existing = await prisma.course.findUnique({
    where: { id },
    select: {
      id: true,
      trainerId: true,
      _count: { select: { certificates: true } },
    },
  });

  if (!existing) {
    return NextResponse.json({ error: "Course not found." }, { status: 404 });
  }

  if (auth.user.role !== "ADMIN" && existing.trainerId !== auth.user.id) {
    return NextResponse.json(
      { error: "You can only delete courses assigned to you." },
      { status: 403 }
    );
  }

  if (existing._count.certificates > 0) {
    return NextResponse.json(
      {
        error:
          "Cannot delete a course that has issued certificates. Unpublish it instead to preserve credential integrity.",
      },
      { status: 409 }
    );
  }

  await prisma.course.delete({ where: { id } });
  return NextResponse.json({ deleted: true, id });
}
