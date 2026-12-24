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
          select: {
            id: true,
            code: true,
            titleEn: true,
            titleHi: true,
            competency: { select: { code: true } },
          },
        },
        trainee: {
          select: {
            name: true,
            division: true,
            traineeProfile: { select: { cadre: true, designation: true } },
          },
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
      profile: profile
        ? {
            cadre: profile.cadre ?? "Scientist Cadre",
            qualifications: profile.qualifications,
            experienceYears: profile.experienceYears,
            bio: profile.bio,
            bioEn: profile.bioEn ?? profile.bio,
            bioHi: profile.bioHi ?? "",
            subjectExpertiseTags: profile.subjectExpertiseTags,
            avgRating: computedAvg,
            ratingCount: computedCount,
          }
        : {
            cadre: user.role === "ADMIN" ? "Nodal Administration" : "Scientist Cadre",
            qualifications: user.role === "ADMIN" ? "Nodal Administrator" : "",
            experienceYears: 0,
            bio: "",
            bioEn: "",
            bioHi: "",
            subjectExpertiseTags: [],
            avgRating: computedAvg,
            ratingCount: computedCount,
          },
      ratingSummary: {
        avgRating: computedAvg,
        ratingCount: computedCount,
      },
      feedbacks: feedbacks.map((f) => ({
        id: f.id,
        rating: f.rating,
        comment: f.comment,
        createdAt: f.createdAt.toISOString(),
        course: {
          id: f.course.id,
          code: f.course.code || f.course.competency.code,
          titleEn: f.course.titleEn,
          titleHi: f.course.titleHi,
        },
        trainee: {
          name: f.trainee.name,
          division: f.trainee.division,
          cadre: f.trainee.traineeProfile?.cadre ?? "",
          designation: f.trainee.traineeProfile?.designation ?? "",
        },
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
    const bioEn = parsed.data.bioEn ?? parsed.data.bio ?? "";
    const bioHi = parsed.data.bioHi ?? "";

    const ratingAgg = await prisma.feedback.aggregate({
      where: { trainerId: user.id },
      _avg: { rating: true },
      _count: { id: true },
    });

    const updated = await prisma.trainerProfile.upsert({
      where: { userId: user.id },
      update: {
        ...(parsed.data.cadre !== undefined ? { cadre: parsed.data.cadre } : {}),
        qualifications: parsed.data.qualifications,
        experienceYears: parsed.data.experienceYears,
        bio: bioEn,
        bioEn,
        bioHi,
        subjectExpertiseTags: tags,
        avgRating: Number((ratingAgg._avg.rating ?? 0).toFixed(2)),
        ratingCount: ratingAgg._count.id,
      },
      create: {
        userId: user.id,
        cadre: parsed.data.cadre ?? "Scientist Cadre",
        qualifications: parsed.data.qualifications,
        experienceYears: parsed.data.experienceYears,
        bio: bioEn,
        bioEn,
        bioHi,
        subjectExpertiseTags: tags,
        avgRating: Number((ratingAgg._avg.rating ?? 0).toFixed(2)),
        ratingCount: ratingAgg._count.id,
      },
    });

    return NextResponse.json({
      profile: {
        cadre: updated.cadre ?? "Scientist Cadre",
        qualifications: updated.qualifications,
        experienceYears: updated.experienceYears,
        bio: updated.bio,
        bioEn: updated.bioEn ?? updated.bio,
        bioHi: updated.bioHi ?? "",
        subjectExpertiseTags: updated.subjectExpertiseTags,
        avgRating: updated.avgRating,
        ratingCount: updated.ratingCount,
      },
      message: "Faculty profile and expertise tags synced to Admin Competency Mapping.",
    });
  } catch (err) {
    console.error("Profile PATCH error:", err);
    return NextResponse.json({ error: "Unable to update trainer profile." }, { status: 500 });
  }
}
