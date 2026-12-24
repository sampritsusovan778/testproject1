import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApprovedRole } from "@/lib/auth";
import { isSafeResourceUrl, libraryCreateSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireApprovedRole(["TRAINEE", "TRAINER", "ADMIN"]);
  if ("error" in auth) return auth.error;

  const resources = await prisma.trainerLibraryResource.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      trainer: { select: { id: true, name: true, division: true } },
      competency: { select: { id: true, code: true, nameEn: true, nameHi: true } },
      course: { select: { id: true, code: true, titleEn: true, titleHi: true } },
    },
  });

  return NextResponse.json(
    {
      resources: resources.map((r) => ({
        ...r,
        createdAt: r.createdAt.toISOString(),
        isOwner: r.trainerId === auth.user.id || auth.user.role === "ADMIN",
      })),
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(request: Request) {
  const auth = await requireApprovedRole(["TRAINER", "ADMIN"]);
  if ("error" in auth) return auth.error;

  try {
    const body = await request.json();
    const parsed = libraryCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid library resource fields.",
          issues: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    if (!isSafeResourceUrl(parsed.data.url)) {
      return NextResponse.json(
        {
          error:
            "Unsafe resource URL rejected. Only https:// links, /uploads/* files, or /resources/*.html decks are permitted.",
        },
        { status: 400 }
      );
    }

    const created = await prisma.trainerLibraryResource.create({
      data: {
        trainerId: auth.user.id,
        titleEn: parsed.data.titleEn,
        titleHi: parsed.data.titleHi || parsed.data.titleEn,
        descriptionEn: parsed.data.descriptionEn || "",
        descriptionHi: parsed.data.descriptionHi || parsed.data.descriptionEn || "",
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
        course: { select: { id: true, code: true, titleEn: true, titleHi: true } },
      },
    });

    return NextResponse.json(
      {
        resource: {
          ...created,
          createdAt: created.createdAt.toISOString(),
          isOwner: true,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Library POST error:", err);
    return NextResponse.json(
      { error: "Unable to publish library resource." },
      { status: 500 }
    );
  }
}
