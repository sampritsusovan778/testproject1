import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApprovedRole } from "@/lib/auth";
import { courseUpdateSchema, isSafeResourceUrl } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApprovedRole(["TRAINER", "ADMIN"]);
  if ("error" in auth) return auth.error;

  const { id } = await context.params;
  const course = await prisma.course.findUnique({
    where: { id },
    include: {
      competency: true,
      modules: { orderBy: { orderIndex: "asc" } },
      enrollments: {
        include: {
          trainee: { select: { id: true, name: true, email: true, division: true } },
        },
      },
      certificates: true,
    },
  });

  if (!course) {
    return NextResponse.json({ error: "Course not found." }, { status: 404 });
  }
  if (course.trainerId !== auth.user.id && auth.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Owner permission required." }, { status: 403 });
  }

  return NextResponse.json({ course }, { headers: { "Cache-Control": "no-store" } });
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
  if (existing.trainerId !== auth.user.id && auth.user.role !== "ADMIN") {
    return NextResponse.json(
      { error: "Only the owning faculty member or an Admin can edit this course." },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const parsed = courseUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid course update payload.",
          issues: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    if (parsed.data.modules) {
      for (const m of parsed.data.modules) {
        if (m.type !== "READING" && m.contentUrl && !isSafeResourceUrl(m.contentUrl)) {
          return NextResponse.json(
            {
              error: `Blocked unsafe URL in module "${m.titleEn}". Use https://, /uploads/*, or /resources/*.html only.`,
            },
            { status: 400 }
          );
        }
      }
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (parsed.data.modules) {
        await tx.module.deleteMany({ where: { courseId: id } });
      }

      return tx.course.update({
        where: { id },
        data: {
          ...(parsed.data.code !== undefined ? { code: parsed.data.code.trim() || null } : {}),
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
          ...(parsed.data.difficulty !== undefined ? { difficulty: parsed.data.difficulty } : {}),
          ...(parsed.data.estimatedHours !== undefined
            ? { estimatedHours: parsed.data.estimatedHours }
            : {}),
          ...(parsed.data.isPublished !== undefined
            ? { isPublished: parsed.data.isPublished }
            : {}),
          ...(parsed.data.modules
            ? {
                modules: {
                  create: parsed.data.modules.map((m, idx) => ({
                    orderIndex: idx,
                    titleEn: m.titleEn,
                    titleHi: m.titleHi || m.titleEn,
                    type: m.type,
                    contentUrl: m.type === "READING" ? "" : m.contentUrl,
                    readingBodyEn: m.readingBodyEn,
                    readingBodyHi: m.readingBodyHi || m.readingBodyEn,
                    durationMinutes: m.durationMinutes,
                  })),
                },
              }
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
  if (existing.trainerId !== auth.user.id && auth.user.role !== "ADMIN") {
    return NextResponse.json(
      { error: "Only the owning faculty member or an Admin can delete this course." },
      { status: 403 }
    );
  }
  if (existing._count.certificates > 0) {
    return NextResponse.json(
      {
        error:
          "Cannot delete a course that has issued certificates. Unpublish it instead to preserve credential auditability.",
      },
      { status: 409 }
    );
  }

  await prisma.course.delete({ where: { id } });
  return NextResponse.json({ deleted: true, id });
}
