import { prisma } from "./prisma";

export interface RankedTrainer {
  trainerId: string;
  name: string;
  email: string;
  division: string;
  qualifications: string;
  experienceYears: number;
  avgRating: number;
  ratingCount: number;
  subjectExpertiseTags: string[];
  activeCourseCount: number;
  matchedTags: string[];
  scoreBreakdown: {
    tagMatchScore: number;
    experienceScore: number;
    ratingScore: number;
    workloadScore: number;
    totalScore: number;
  };
}

export interface CourseMappingEntry {
  courseId: string;
  titleEn: string;
  titleHi: string;
  difficulty: string;
  isPublished: boolean;
  competency: {
    id: string;
    code: string;
    nameEn: string;
    nameHi: string;
    domain: string;
  };
  currentTrainer: {
    id: string;
    name: string;
    email: string;
    division: string;
  };
  moduleCount: number;
  enrollmentCount: number;
  rankedTrainers: RankedTrainer[];
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 3);
}

export async function getCompetencyMappingData(): Promise<{
  courses: CourseMappingEntry[];
  approvedTrainers: Array<{
    id: string;
    name: string;
    email: string;
    division: string;
    qualifications: string;
    experienceYears: number;
    avgRating: number;
    ratingCount: number;
    subjectExpertiseTags: string[];
    activeCourseCount: number;
  }>;
}> {
  const [courses, trainers] = await Promise.all([
    prisma.course.findMany({
      orderBy: [{ isPublished: "desc" }, { updatedAt: "desc" }],
      select: {
        id: true,
        titleEn: true,
        titleHi: true,
        difficulty: true,
        isPublished: true,
        competency: {
          select: {
            id: true,
            code: true,
            nameEn: true,
            nameHi: true,
            domain: true,
          },
        },
        trainer: {
          select: {
            id: true,
            name: true,
            email: true,
            division: true,
          },
        },
        _count: {
          select: {
            modules: true,
            enrollments: true,
          },
        },
      },
    }),
    prisma.user.findMany({
      where: {
        role: "TRAINER",
        approvalStatus: "APPROVED",
      },
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        email: true,
        division: true,
        trainerProfile: {
          select: {
            qualifications: true,
            experienceYears: true,
            avgRating: true,
            ratingCount: true,
            subjectExpertiseTags: true,
          },
        },
        _count: {
          select: {
            coursesAuthored: true,
          },
        },
      },
    }),
  ]);

  const approvedTrainers = trainers.map((t) => ({
    id: t.id,
    name: t.name,
    email: t.email,
    division: t.division,
    qualifications: t.trainerProfile?.qualifications ?? "IMD Faculty",
    experienceYears: t.trainerProfile?.experienceYears ?? 0,
    avgRating: t.trainerProfile?.avgRating ?? 0,
    ratingCount: t.trainerProfile?.ratingCount ?? 0,
    subjectExpertiseTags: t.trainerProfile?.subjectExpertiseTags ?? [],
    activeCourseCount: t._count.coursesAuthored,
  }));

  const courseEntries: CourseMappingEntry[] = courses.map((course) => {
    const contextText = [
      course.titleEn,
      course.competency.code,
      course.competency.nameEn,
      course.competency.domain,
    ].join(" ");
    const contextTokens = new Set(tokenize(contextText));
    const contextLower = contextText.toLowerCase();

    const rankedTrainers: RankedTrainer[] = approvedTrainers
      .map((trainer) => {
        const matchedTags = trainer.subjectExpertiseTags.filter((tag) => {
          const clean = tag.trim().toLowerCase();
          if (!clean) return false;
          if (contextLower.includes(clean)) return true;
          return tokenize(clean).some((tok) => contextTokens.has(tok));
        });

        // Tag match: up to 45 pts
        const tagMatchScore = Math.min(45, matchedTags.length * 15);
        // Experience: up to 20 pts (1 pt per year, capped at 20)
        const experienceScore = Math.min(20, Math.max(0, trainer.experienceYears));
        // Rating: up to 20 pts
        const ratingScore = Number(
          (Math.min(5, Math.max(0, trainer.avgRating)) / 5 * 20).toFixed(1)
        );
        // Workload fairness: 15 pts minus 3 pts per active course
        const workloadScore = Math.max(0, 15 - trainer.activeCourseCount * 3);

        const totalScore = Number(
          (tagMatchScore + experienceScore + ratingScore + workloadScore).toFixed(1)
        );

        return {
          trainerId: trainer.id,
          name: trainer.name,
          email: trainer.email,
          division: trainer.division,
          qualifications: trainer.qualifications,
          experienceYears: trainer.experienceYears,
          avgRating: trainer.avgRating,
          ratingCount: trainer.ratingCount,
          subjectExpertiseTags: trainer.subjectExpertiseTags,
          activeCourseCount: trainer.activeCourseCount,
          matchedTags,
          scoreBreakdown: {
            tagMatchScore,
            experienceScore,
            ratingScore,
            workloadScore,
            totalScore,
          },
        };
      })
      .sort((a, b) => {
        if (b.scoreBreakdown.totalScore !== a.scoreBreakdown.totalScore) {
          return b.scoreBreakdown.totalScore - a.scoreBreakdown.totalScore;
        }
        return b.avgRating - a.avgRating;
      });

    return {
      courseId: course.id,
      titleEn: course.titleEn,
      titleHi: course.titleHi,
      difficulty: course.difficulty,
      isPublished: course.isPublished,
      competency: course.competency,
      currentTrainer: course.trainer,
      moduleCount: course._count.modules,
      enrollmentCount: course._count.enrollments,
      rankedTrainers,
    };
  });

  return {
    courses: courseEntries,
    approvedTrainers,
  };
}
