import type { LibraryFormat, NoticeCategory } from "@prisma/client";
import {
  formatDbError,
  getDatabaseTargetHint,
  isDbConnectionError,
  logDbOfflineWarning,
  prisma,
  type DatabaseTargetHint,
} from "./prisma";
import { isSafeNoticeLink } from "./validation";

export interface HomepageTelemetry {
  publishedCourses: number;
  coreCompetencies: number;
  approvedFaculty: number;
  libraryResources: number;
}

export interface HomepageNoticeDTO {
  id: string;
  titleEn: string;
  titleHi: string;
  bodyEn: string;
  bodyHi: string;
  category: NoticeCategory;
  linkUrl: string | null;
  isPinned: boolean;
  createdAt: string;
}

export interface FeaturedCourseDTO {
  id: string;
  titleEn: string;
  titleHi: string;
  descriptionEn: string;
  descriptionHi: string;
  difficulty: string;
  updatedAt: string;
  competency: {
    code: string;
    nameEn: string;
    nameHi: string;
    domain: string;
  };
  trainer: {
    name: string;
    division: string;
    avgRating: number;
    ratingCount: number;
  };
  moduleCount: number;
  totalDurationMinutes: number;
}

export interface RecentResourceDTO {
  id: string;
  titleEn: string;
  titleHi: string;
  format: LibraryFormat;
  createdAt: string;
  competencyCode: string | null;
  trainerName: string;
  courseId: string | null;
  courseTitleEn: string | null;
}

export interface HomepageDomainDTO {
  domain: string;
  courseCount: number;
}

export interface HomepagePayload {
  telemetry: HomepageTelemetry;
  notices: HomepageNoticeDTO[];
  featuredCourses: FeaturedCourseDTO[];
  recentResources: RecentResourceDTO[];
  domains: HomepageDomainDTO[];
  generatedAt: string;
  dbUnavailable?: boolean;
  dbError?: string;
  dbTarget?: DatabaseTargetHint;
}

export async function getHomepageData(): Promise<HomepagePayload> {
  try {
    const [
      publishedCourses,
      coreCompetencies,
      approvedFaculty,
      libraryResources,
      rawNotices,
      rawFeaturedCourses,
      rawRecentResources,
      allCompetencies,
    ] = await Promise.all([
      prisma.course.count({ where: { isPublished: true } }),
      prisma.competency.count(),
      prisma.user.count({
        where: { role: "TRAINER", approvalStatus: "APPROVED" },
      }),
      prisma.trainerLibraryResource.count(),
      prisma.homepageNotice.findMany({
        orderBy: [{ isPinned: "desc" }, { createdAt: "desc" }],
      }),
      prisma.course.findMany({
        where: { isPublished: true },
        orderBy: [{ updatedAt: "desc" }],
        select: {
          id: true,
          titleEn: true,
          titleHi: true,
          descriptionEn: true,
          descriptionHi: true,
          difficulty: true,
          updatedAt: true,
          competency: {
            select: {
              code: true,
              nameEn: true,
              nameHi: true,
              domain: true,
            },
          },
          trainer: {
            select: {
              name: true,
              division: true,
              trainerProfile: {
                select: { avgRating: true, ratingCount: true },
              },
            },
          },
          modules: {
            select: {
              id: true,
              durationMinutes: true,
            },
          },
        },
      }),
      prisma.trainerLibraryResource.findMany({
        orderBy: { createdAt: "desc" },
        take: 6,
        select: {
          id: true,
          titleEn: true,
          titleHi: true,
          format: true,
          createdAt: true,
          courseId: true,
          competency: { select: { code: true } },
          trainer: { select: { name: true } },
          course: { select: { titleEn: true, isPublished: true } },
        },
      }),
      prisma.competency.findMany({
        select: {
          domain: true,
          _count: { select: { courses: { where: { isPublished: true } } } },
        },
        orderBy: { domain: "asc" },
      }),
    ]);

    const notices: HomepageNoticeDTO[] = rawNotices.map((n) => ({
      id: n.id,
      titleEn: n.titleEn,
      titleHi: n.titleHi,
      bodyEn: n.bodyEn,
      bodyHi: n.bodyHi,
      category: n.category,
      linkUrl: isSafeNoticeLink(n.linkUrl) ? n.linkUrl!.trim() : null,
      isPinned: n.isPinned,
      createdAt: n.createdAt.toISOString(),
    }));

    const featuredCourses: FeaturedCourseDTO[] = rawFeaturedCourses.map((c) => ({
      id: c.id,
      titleEn: c.titleEn,
      titleHi: c.titleHi,
      descriptionEn: c.descriptionEn,
      descriptionHi: c.descriptionHi,
      difficulty: c.difficulty,
      updatedAt: c.updatedAt.toISOString(),
      competency: c.competency,
      trainer: {
        name: c.trainer.name,
        division: c.trainer.division,
        avgRating: c.trainer.trainerProfile?.avgRating ?? 0,
        ratingCount: c.trainer.trainerProfile?.ratingCount ?? 0,
      },
      moduleCount: c.modules.length,
      totalDurationMinutes: c.modules.reduce((sum, m) => sum + m.durationMinutes, 0),
    }));

    const recentResources: RecentResourceDTO[] = rawRecentResources.map((r) => ({
      id: r.id,
      titleEn: r.titleEn,
      titleHi: r.titleHi,
      format: r.format,
      createdAt: r.createdAt.toISOString(),
      competencyCode: r.competency?.code ?? null,
      trainerName: r.trainer.name,
      courseId: r.course?.isPublished ? r.courseId : null,
      courseTitleEn: r.course?.isPublished ? r.course.titleEn : null,
    }));

    const domainCounts = new Map<string, number>();
    for (const c of allCompetencies) {
      domainCounts.set(c.domain, (domainCounts.get(c.domain) ?? 0) + c._count.courses);
    }
    const domains: HomepageDomainDTO[] = Array.from(domainCounts.entries()).map(
      ([domain, courseCount]) => ({ domain, courseCount })
    );

    return {
      telemetry: {
        publishedCourses,
        coreCompetencies,
        approvedFaculty,
        libraryResources,
      },
      notices,
      featuredCourses,
      recentResources,
      domains,
      generatedAt: new Date().toISOString(),
      dbUnavailable: false,
    };
  } catch (err) {
    if (isDbConnectionError(err)) {
      const msg = formatDbError(err);
      logDbOfflineWarning("homepage", msg);
      return {
        telemetry: {
          publishedCourses: 0,
          coreCompetencies: 0,
          approvedFaculty: 0,
          libraryResources: 0,
        },
        notices: [],
        featuredCourses: [],
        recentResources: [],
        domains: [],
        generatedAt: new Date().toISOString(),
        dbUnavailable: true,
        dbError: msg,
        dbTarget: getDatabaseTargetHint(),
      };
    }
    throw err;
  }
}
