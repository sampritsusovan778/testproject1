import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApprovedRole } from "@/lib/auth";
import { isSafeResourceUrl, libraryCreateSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = await requireApprovedRole(["TRAINEE", "TRAINER", "ADMIN"]);
  if ("error" in auth) return auth.error;

  const url = new URL(request.url);
  const courseId = url.searchParams.get("courseId")?.trim() || undefined;
  const format = url.searchParams.get("format")?.trim() || undefined;
  const scope = url.searchParams.get("scope")?.trim() || "all";

  const where: Record<string, unknown> = {};
  if (courseId) where.courseId = courseId;
  if (format && ["PDF", "PPT", "VIDEO", "HTML", "READING", "LINK"].includes(format)) {
    where.format = format;
  }
  if (auth.user.role === "TRAINER" && scope === "mine") {
    where.trainerId = auth.user.id;
  }
  if (auth.user.role === "TRAINEE") {
    where.OR = [{ courseId: null }, { course: { isPublished: true } }];
  }

  const resources = await prisma.trainerLibraryResource.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: {
      trainer: { select: { id: true, name: true, division: true } },
      competency: { select: { id: true, code: true, nameEn: true, nameHi: true } },
      course: { select: { id: true, titleEn: true, titleHi: true, isPublished: true } },
    },
  });

  return NextResponse.json({ resources }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const auth = await requireApprovedRole(["TRAINER", "ADMIN"]);
  if ("error" in auth) return auth.error;

  try {
    const body = await request.json();
    const parsed = libraryCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid library resource payload.", issues: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    if (!isSafeResourceUrl(parsed.data.url)) {
      return NextResponse.json(
        {
          error:
            "Unsafe resource URL. Only https:// links, /uploads/*, or /resources/*.html paths are allowed.",
        },
        { status: 400 }
      );
    }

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
          { error: "You can only link resources to courses assigned to you." },
          { status: 403 }
        );
      }
    }

    const resource = await prisma.trainerLibraryResource.create({
      data: {
        trainerId: auth.user.id,
        titleEn: parsed.data.titleEn,
        titleHi: parsed.data.titleHi || parsed.data.titleEn,
        descriptionEn: parsed.data.descriptionEn ?? "",
        descriptionHi: parsed.data.descriptionHi ?? "",
        format: parsed.data.format,
        url: parsed.data.url.trim(),
        competencyId: parsed.data.competencyId || null,
        courseId: parsed.data.courseId || null,
        fileSizeBytes: parsed.data.fileSizeBytes ?? null,
        mimeType: parsed.data.mimeType ?? null,
      },
      include: {
        trainer: { select: { id: true, name: true, division: true } },
        competency: { select: { id: true, code: true, nameEn: true, nameHi: true } },
        course: { select: { id: true, titleEn: true, titleHi: true } },
      },
    });

    return NextResponse.json({ resource }, { status: 201 });
  } catch (err) {
    console.error("Library POST error:", err);
    return NextResponse.json({ error: "Unable to create library resource." }, { status: 500 });
  }
}
