import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApprovedRole } from "@/lib/auth";
import { normalizeTags, trainerProfileUpdateSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireApprovedRole(["TRAINER", "ADMIN"]);
  if ("error" in auth) return auth.error;

  const [profile, feedbacks, courseCount, libraryCount] = await Promise.all([
    prisma.trainerProfile.findUnique({
      where: { userId: auth.user.id },
    }),
    prisma.feedback.findMany({
      where: { trainerId: auth.user.id },
      orderBy: { createdAt: "desc" },
      take: 50,
      include: {
        trainee: { select: { name: true, division: true } },
        course: { select: { id: true, titleEn: true, titleHi: true } },
      },
    }),
    prisma.course.count({ where: { trainerId: auth.user.id } }),
    prisma.trainerLibraryResource.count({ where: { trainerId: auth.user.id } }),
  ]);

  return NextResponse.json(
    {
      user: auth.user,
      profile: profile ?? {
        qualifications: "",
        experienceYears: 0,
        bio: "",
        subjectExpertiseTags: [],
        avgRating: 0,
        ratingCount: 0,
      },
      stats: { courseCount, libraryCount },
      feedbacks: feedbacks.map((f) => ({
        id: f.id,
        rating: f.rating,
        comment: f.comment,
        createdAt: f.createdAt.toISOString(),
        traineeName: f.trainee.name,
        traineeDivision: f.trainee.division,
        courseId: f.course.id,
        courseTitleEn: f.course.titleEn,
        courseTitleHi: f.course.titleHi,
      })),
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function PATCH(request: Request) {
  const auth = await requireApprovedRole(["TRAINER", "ADMIN"]);
  if ("error" in auth) return auth.error;

  try {
    const body = await request.json();
    const parsed = trainerProfileUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid profile fields.", issues: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const tags = normalizeTags(parsed.data.subjectExpertiseTags);
    const profile = await prisma.trainerProfile.upsert({
      where: { userId: auth.user.id },
      update: {
        qualifications: parsed.data.qualifications,
        experienceYears: parsed.data.experienceYears,
        bio: parsed.data.bio,
        subjectExpertiseTags: tags,
      },
      create: {
        userId: auth.user.id,
        qualifications: parsed.data.qualifications,
        experienceYears: parsed.data.experienceYears,
        bio: parsed.data.bio,
        subjectExpertiseTags: tags,
        avgRating: 0,
        ratingCount: 0,
      },
    });

    return NextResponse.json({ profile });
  } catch (err) {
    console.error("Trainer profile PATCH error:", err);
    return NextResponse.json({ error: "Unable to update trainer profile." }, { status: 500 });
  }
}
