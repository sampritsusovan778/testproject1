import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApprovedRole } from "@/lib/auth";

export const dynamic = "force-dynamic";

const reassignSchema = z.object({
  courseId: z.string().trim().min(1),
  trainerId: z.string().trim().min(1),
});

function tokenize(input: string): string[] {
  return input
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 3);
}

function scoreTrainerForCompetency(
  competency: { code: string; nameEn: string; domain: string },
  trainer: {
    subjectExpertiseTags: string[];
    qualifications: string;
    bio: string;
    experienceYears: number;
    avgRating: number;
  }
): { score: number; matchedTags: string[] } {
  const compTokens = new Set([
    ...tokenize(competency.nameEn),
    ...tokenize(competency.domain),
    ...tokenize(competency.code),
  ]);

  const matchedTags: string[] = [];
  for (const tag of trainer.subjectExpertiseTags) {
    const tTokens = tokenize(tag);
    if (tTokens.some((tok) => compTokens.has(tok))) {
      matchedTags.push(tag);
    }
  }

  const profileTokens = new Set([
    ...tokenize(trainer.qualifications),
    ...tokenize(trainer.bio),
  ]);
  let bioHits = 0;
  for (const tok of compTokens) {
    if (profileTokens.has(tok)) bioHits += 1;
  }

  const tagScore = Math.min(50, matchedTags.length * 22);
  const bioScore = Math.min(20, bioHits * 5);
  const expScore = Math.min(15, trainer.experienceYears);
  const ratingScore = Math.round((trainer.avgRating / 5) * 15);
  const total = Math.min(100, tagScore + bioScore + expScore + ratingScore);

  return { score: total, matchedTags };
}

export async function GET() {
  const auth = await requireApprovedRole(["ADMIN"]);
  if ("error" in auth) return auth.error;

  const [competencies, trainers, courses] = await Promise.all([
    prisma.competency.findMany({ orderBy: { code: "asc" } }),
    prisma.user.findMany({
      where: { role: { in: ["TRAINER", "ADMIN"] }, approvalStatus: "APPROVED" },
      select: {
        id: true,
        name: true,
        email: true,
        division: true,
        employeeCode: true,
        role: true,
        trainerProfile: {
          select: {
            cadre: true,
            qualifications: true,
            experienceYears: true,
            bio: true,
            bioEn: true,
            subjectExpertiseTags: true,
            avgRating: true,
            ratingCount: true,
          },
        },
        _count: { select: { coursesAuthored: true } },
      },
    }),
    prisma.course.findMany({
      orderBy: { updatedAt: "desc" },
      select: {
        id: true,
        code: true,
        titleEn: true,
        titleHi: true,
        isPublished: true,
        competencyId: true,
        trainerId: true,
        competency: { select: { code: true, nameEn: true, domain: true } },
        trainer: { select: { id: true, name: true, division: true } },
      },
    }),
  ]);

  const competencyRankings = competencies.map((comp) => {
    const ranked = trainers
      .filter((t) => t.role === "TRAINER" || t.trainerProfile)
      .map((t) => {
        const tp = t.trainerProfile;
        const { score, matchedTags } = scoreTrainerForCompetency(comp, {
          subjectExpertiseTags: tp?.subjectExpertiseTags ?? [],
          qualifications: tp?.qualifications ?? "",
          bio: tp?.bioEn ?? tp?.bio ?? "",
          experienceYears: tp?.experienceYears ?? 0,
          avgRating: tp?.avgRating ?? 0,
        });
        return {
          trainerId: t.id,
          name: t.name,
          division: t.division,
          employeeCode: t.employeeCode,
          cadre: tp?.cadre ?? "Faculty",
          avgRating: tp?.avgRating ?? 0,
          ratingCount: tp?.ratingCount ?? 0,
          experienceYears: tp?.experienceYears ?? 0,
          subjectExpertiseTags: tp?.subjectExpertiseTags ?? [],
          coursesAuthored: t._count.coursesAuthored,
          fitScore: score,
          matchedTags,
        };
      })
      .sort((a, b) => b.fitScore - a.fitScore || b.avgRating - a.avgRating);

    return {
      competency: comp,
      rankedTrainers: ranked,
    };
  });

  return NextResponse.json(
    {
      competencyRankings,
      courses,
      trainers: trainers.map((t) => ({
        id: t.id,
        name: t.name,
        division: t.division,
        role: t.role,
      })),
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(request: Request) {
  const auth = await requireApprovedRole(["ADMIN"]);
  if ("error" in auth) return auth.error;

  try {
    const body = await request.json();
    const parsed = reassignSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "courseId and trainerId are required." },
        { status: 400 }
      );
    }

    const [course, trainer] = await Promise.all([
      prisma.course.findUnique({ where: { id: parsed.data.courseId } }),
      prisma.user.findFirst({
        where: {
          id: parsed.data.trainerId,
          approvalStatus: "APPROVED",
          role: { in: ["TRAINER", "ADMIN"] },
        },
      }),
    ]);

    if (!course) return NextResponse.json({ error: "Course not found." }, { status: 404 });
    if (!trainer) {
      return NextResponse.json(
        { error: "Target trainer must be APPROVED." },
        { status: 400 }
      );
    }

    const updated = await prisma.course.update({
      where: { id: course.id },
      data: { trainerId: trainer.id },
      select: {
        id: true,
        code: true,
        titleEn: true,
        trainerId: true,
        trainer: { select: { name: true, division: true } },
      },
    });

    return NextResponse.json({ course: updated });
  } catch (err) {
    console.error("Competency mapping POST error:", err);
    return NextResponse.json({ error: "Unable to reassign course." }, { status: 500 });
  }
}
