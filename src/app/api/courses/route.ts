import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApprovedRole } from "@/lib/auth";
import { courseCreateSchema, isSafeResourceUrl } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireApprovedRole(["TRAINEE", "TRAINER", "ADMIN"]);
  if ("error" in auth) return auth.error;

  const { user } = auth;
  const where =
    user.role === "ADMIN"
      ? {}
      : user.role === "TRAINER"
        ? { trainerId: user.id }
        : { isPublished: true };

  const courses = await prisma.course.findMany({
    where,
    orderBy: [{ updatedAt: "desc" }],
    include: {
      competency: {
        select: { id: true, code: true, nameEn: true, nameHi: true, domain: true },
      },
      trainer: {
        select: { id: true, name: true, division: true },
      },
      modules: {
        orderBy: { orderIndex: "asc" },
      },
      enrollments:
        user.role === "TRAINEE"
          ? { where: { traineeId: user.id } }
          : {
              include: {
                trainee: {
                  select: { id: true, name: true, email: true, division: true },
                },
              },
              orderBy: { updatedAt: "desc" },
            },
      _count: {
        select: {
          enrollments: true,
          certificates: true,
          assessments: true,
          libraryResources: true,
        },
      },
    },
  });

  return NextResponse.json({ courses }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const auth = await requireApprovedRole(["TRAINER", "ADMIN"]);
  if ("error" in auth) return auth.error;

  try {
    const body = await request.json();
    const parsed = courseCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid course payload.", issues: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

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

    const competency = await prisma.competency.findUnique({
      where: { id: parsed.data.competencyId },
      select: { id: true },
    });
    if (!competency) {
      return NextResponse.json({ error: "Selected competency not found." }, { status: 400 });
    }

    const created = await prisma.course.create({
      data: {
        titleEn: parsed.data.titleEn,
        titleHi: parsed.data.titleHi || parsed.data.titleEn,
        descriptionEn: parsed.data.descriptionEn,
        descriptionHi: parsed.data.descriptionHi || parsed.data.descriptionEn,
        trainerId: auth.user.id,
        competencyId: parsed.data.competencyId,
        difficulty: parsed.data.difficulty,
        isPublished: parsed.data.isPublished ?? false,
        modules: {
          create: parsed.data.modules.map((m, idx) => ({
            orderIndex: typeof m.orderIndex === "number" ? m.orderIndex : idx,
            titleEn: m.titleEn,
            titleHi: m.titleHi || m.titleEn,
            type: m.type,
            contentUrl: m.contentUrl?.trim() ?? "",
            readingBodyEn: m.readingBodyEn ?? "",
            readingBodyHi: m.readingBodyHi ?? "",
            durationMinutes: m.durationMinutes ?? 15,
          })),
        },
      },
      include: {
        competency: true,
        modules: { orderBy: { orderIndex: "asc" } },
      },
    });

    return NextResponse.json({ course: created }, { status: 201 });
  } catch (err) {
    console.error("Course POST error:", err);
    return NextResponse.json({ error: "Unable to create course." }, { status: 500 });
  }
}
