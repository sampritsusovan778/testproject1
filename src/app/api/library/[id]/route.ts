import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApprovedRole } from "@/lib/auth";
import { isSafeResourceUrl, libraryCreateSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApprovedRole(["TRAINEE", "TRAINER", "ADMIN"]);
  if ("error" in auth) return auth.error;

  const { id } = await context.params;
  const resource = await prisma.trainerLibraryResource.findUnique({
    where: { id },
    include: {
      trainer: { select: { id: true, name: true, division: true } },
      competency: { select: { id: true, code: true, nameEn: true, nameHi: true } },
      course: { select: { id: true, titleEn: true, titleHi: true, isPublished: true } },
    },
  });

  if (!resource) {
    return NextResponse.json({ error: "Resource not found." }, { status: 404 });
  }

  return NextResponse.json({ resource }, { headers: { "Cache-Control": "no-store" } });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApprovedRole(["TRAINER", "ADMIN"]);
  if ("error" in auth) return auth.error;

  const { id } = await context.params;
  const existing = await prisma.trainerLibraryResource.findUnique({
    where: { id },
    select: { id: true, trainerId: true },
  });
  if (!existing) {
    return NextResponse.json({ error: "Resource not found." }, { status: 404 });
  }
  if (auth.user.role !== "ADMIN" && existing.trainerId !== auth.user.id) {
    return NextResponse.json(
      { error: "You can only update your own library resources." },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const parsed = libraryCreateSchema.partial().safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid update payload." }, { status: 400 });
    }
    if (parsed.data.url && !isSafeResourceUrl(parsed.data.url)) {
      return NextResponse.json(
        { error: "Unsafe resource URL. Only https://, /uploads/*, or /resources/*.html allowed." },
        { status: 400 }
      );
    }

    const updated = await prisma.trainerLibraryResource.update({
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
        ...(parsed.data.format !== undefined ? { format: parsed.data.format } : {}),
        ...(parsed.data.url !== undefined ? { url: parsed.data.url.trim() } : {}),
        ...(parsed.data.competencyId !== undefined
          ? { competencyId: parsed.data.competencyId || null }
          : {}),
        ...(parsed.data.courseId !== undefined
          ? { courseId: parsed.data.courseId || null }
          : {}),
      },
    });

    return NextResponse.json({ resource: updated });
  } catch (err) {
    console.error("Library PATCH error:", err);
    return NextResponse.json({ error: "Unable to update library resource." }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApprovedRole(["TRAINER", "ADMIN"]);
  if ("error" in auth) return auth.error;

  const { id } = await context.params;
  const existing = await prisma.trainerLibraryResource.findUnique({
    where: { id },
    select: { id: true, trainerId: true },
  });
  if (!existing) {
    return NextResponse.json({ error: "Resource not found." }, { status: 404 });
  }
  if (auth.user.role !== "ADMIN" && existing.trainerId !== auth.user.id) {
    return NextResponse.json(
      { error: "You can only delete your own library resources." },
      { status: 403 }
    );
  }

  await prisma.trainerLibraryResource.delete({ where: { id } });
  return NextResponse.json({ deleted: true, id });
}
