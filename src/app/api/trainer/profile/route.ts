import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApprovedRole } from "@/lib/auth";
import { normalizeTags, trainerProfileUpdateSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireApprovedRole(["TRAINER", "ADMIN"]);
  if ("error" in auth) return auth.error;

  const { user } = auth;

  const [profile, feedbacks, ratingAgg, competencies] = await Promise.all([
    prisma.trainerProfile.findUnique({
      where: { userId: user.id },
    }),
    prisma.feedback.findMany({
      where: { trainerId: user.id },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        rating: true,
        comment: true,
        createdAt: true,
        course: {
          select: { id: true, titleEn: true, titleHi: true },
        },
        trainee: {
          select: { name: true, division: true },
        },
      },
    }),
    prisma.feedback.aggregate({
      where: { trainerId: user.id },
      _avg: { rating: true },
      _count: { id: true },
    }),
    prisma.competency.findMany({
      orderBy: { code: "asc" },
      select: { id: true, code: true, nameEn: true, nameHi: true, domain: true, targetScore: true },
    }),
  ]);

  const computedAvg = Number((ratingAgg._avg.rating ?? 0).toFixed(2));
  const computedCount = ratingAgg._count.id;

  return NextResponse.json(
    {
      user,
      profile: profile ?? {
        qualifications: user.role === "ADMIN" ? "Nodal Administrator" : "",
        experienceYears: 0,
        bio: "",
        subjectExpertiseTags: [],
        avgRating: computedAvg,
        ratingCount: computedCount,
      },
      ratingSummary: {
        avgRating: computedAvg,
        ratingCount: computedCount,
      },
      feedbacks: feedbacks.map((f) => ({
        ...f,
        createdAt: f.createdAt.toISOString(),
      })),
      competencies,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function PATCH(request: Request) {
  const auth = await requireApprovedRole(["TRAINER", "ADMIN"]);
  if ("error" in auth) return auth.error;

  const { user } = auth;

  try {
    const body = await request.json();
    const parsed = trainerProfileUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid profile fields.",
          issues: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const tags = normalizeTags(parsed.data.subjectExpertiseTags);

    const ratingAgg = await prisma.feedback.aggregate({
      where: { trainerId: user.id },
      _avg: { rating: true },
      _count: { id: true },
    });

    const updated = await prisma.trainerProfile.upsert({
      where: { userId: user.id },
      update: {
        qualifications: parsed.data.qualifications,
        experienceYears: parsed.data.experienceYears,
        bio: parsed.data.bio,
        subjectExpertiseTags: tags,
        avgRating: Number((ratingAgg._avg.rating ?? 0).toFixed(2)),
        ratingCount: ratingAgg._count.id,
      },
      create: {
        userId: user.id,
        qualifications: parsed.data.qualifications,
        experienceYears: parsed.data.experienceYears,
        bio: parsed.data.bio,
        subjectExpertiseTags: tags,
        avgRating: Number((ratingAgg._avg.rating ?? 0).toFixed(2)),
        ratingCount: ratingAgg._count.id,
      },
    });

    return NextResponse.json({
      profile: updated,
      message: "Faculty profile and expertise tags synced to Admin Competency Mapping.",
    });
  } catch (err) {
    console.error("Profile PATCH error:", err);
    return NextResponse.json({ error: "Unable to update trainer profile." }, { status: 500 });
  }
}
