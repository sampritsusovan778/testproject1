import { redirect } from "next/navigation";
import type { ProctoringStatus } from "@prisma/client";
import { PortalHeader } from "@/components/PortalHeader";
import { PortalFooter } from "@/components/PortalFooter";
import { TrainerDashboardClient } from "@/components/TrainerDashboardClient";
import { getSessionUser } from "@/lib/auth";
import { getServerLocale } from "@/lib/i18n-server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function TrainerPage() {
  const [user, locale] = await Promise.all([getSessionUser(), getServerLocale()]);

  if (!user) redirect("/login/trainer");
  if (user.approvalStatus !== "APPROVED") redirect("/pending-approval");
  if (user.role !== "TRAINER" && user.role !== "ADMIN") redirect("/trainee");

  const isAdmin = user.role === "ADMIN";

  const [profile, feedbacks, competencies, rawCourses, rawLibrary, rawAssessments] =
    await Promise.all([
      prisma.trainerProfile.findUnique({ where: { userId: user.id } }),
      prisma.feedback.findMany({
        where: isAdmin ? {} : { trainerId: user.id },
        orderBy: { createdAt: "desc" },
        take: 30,
        include: {
          trainee: { select: { name: true } },
          course: { select: { titleEn: true } },
        },
      }),
      prisma.competency.findMany({ orderBy: { code: "asc" } }),
      prisma.course.findMany({
        where: isAdmin ? {} : { trainerId: user.id },
        orderBy: { updatedAt: "desc" },
        include: {
          competency: { select: { id: true, code: true, nameEn: true, nameHi: true } },
          modules: { orderBy: { orderIndex: "asc" } },
          enrollments: {
            include: { trainee: { select: { name: true, division: true } } },
            orderBy: { updatedAt: "desc" },
          },
          _count: { select: { enrollments: true, certificates: true } },
        },
      }),
      prisma.trainerLibraryResource.findMany({
        orderBy: { createdAt: "desc" },
        include: {
          trainer: { select: { name: true } },
          competency: { select: { code: true } },
          course: { select: { titleEn: true } },
        },
      }),
      prisma.assessment.findMany({
        where: isAdmin ? {} : { OR: [{ createdById: user.id }, { course: { trainerId: user.id } }] },
        orderBy: [{ isBaseline: "desc" }, { createdAt: "desc" }],
        include: {
          course: { select: { titleEn: true } },
          _count: { select: { questions: true } },
          submissions: {
            include: { trainee: { select: { name: true, division: true } } },
            orderBy: { submittedAt: "desc" },
          },
        },
      }),
    ]);

  return (
    <>
      <PortalHeader locale={locale} user={user} />
      <TrainerDashboardClient
        locale={locale}
        user={{
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          division: user.division,
        }}
        initialProfile={{
          qualifications: profile?.qualifications ?? "",
          experienceYears: profile?.experienceYears ?? 0,
          bio: profile?.bio ?? "",
          subjectExpertiseTags: profile?.subjectExpertiseTags ?? [],
          avgRating: profile?.avgRating ?? 0,
          ratingCount: profile?.ratingCount ?? 0,
        }}
        feedbacks={feedbacks.map((f) => ({
          id: f.id,
          rating: f.rating,
          comment: f.comment,
          traineeName: f.trainee.name,
          courseTitleEn: f.course.titleEn,
          createdAt: f.createdAt.toISOString(),
        }))}
        competencies={competencies}
        courses={rawCourses.map((c) => ({
          id: c.id,
          titleEn: c.titleEn,
          titleHi: c.titleHi,
          descriptionEn: c.descriptionEn,
          descriptionHi: c.descriptionHi,
          difficulty: c.difficulty,
          isPublished: c.isPublished,
          competencyId: c.competencyId,
          competency: c.competency,
          modules: c.modules.map((m) => ({
            id: m.id,
            titleEn: m.titleEn,
            titleHi: m.titleHi,
            type: m.type,
            contentUrl: m.contentUrl,
            readingBodyEn: m.readingBodyEn,
            durationMinutes: m.durationMinutes,
          })),
          enrollmentCount: c._count.enrollments,
          certificateCount: c._count.certificates,
          roster: c.enrollments.map((e) => ({
            traineeName: e.trainee.name,
            division: e.trainee.division,
            progressPct: e.progressPct,
            status: e.status,
          })),
        }))}
        library={rawLibrary.map((r) => ({
          id: r.id,
          titleEn: r.titleEn,
          titleHi: r.titleHi,
          descriptionEn: r.descriptionEn,
          format: r.format,
          url: r.url,
          courseId: r.courseId,
          courseTitleEn: r.course?.titleEn ?? null,
          competencyCode: r.competency?.code ?? null,
          fileSizeBytes: r.fileSizeBytes,
          mimeType: r.mimeType,
          trainerId: r.trainerId,
          trainerName: r.trainer.name,
          createdAt: r.createdAt.toISOString(),
        }))}
        assessments={rawAssessments.map((a) => ({
          id: a.id,
          titleEn: a.titleEn,
          titleHi: a.titleHi,
          isBaseline: a.isBaseline,
          durationMinutes: a.durationMinutes,
          passingScore: a.passingScore,
          maxAttempts: a.maxAttempts,
          enableProctoring: a.enableProctoring,
          requireWebcam: a.requireWebcam,
          questionCount: a._count.questions,
          courseTitleEn: a.course?.titleEn ?? null,
          rollups: {
            total: a.submissions.length,
            clean: a.submissions.filter((s) => s.proctoringStatus === "CLEAN").length,
            flagged: a.submissions.filter((s) => s.proctoringStatus === "FLAGGED").length,
            autoSubmitted: a.submissions.filter((s) => s.proctoringStatus === "AUTO_SUBMITTED")
              .length,
          },
          submissions: a.submissions.map((s) => ({
            id: s.id,
            traineeId: s.traineeId,
            traineeName: s.trainee.name,
            traineeDivision: s.trainee.division,
            attemptNumber: s.attemptNumber,
            scorePct: s.scorePct,
            passed: s.passed,
            proctoringStatus: s.proctoringStatus as ProctoringStatus,
            violationLogs: Array.isArray(s.violationLogsJson)
              ? (s.violationLogsJson as Array<{ timestamp: string; type: string; detail: string }>)
              : [],
            submittedAt: s.submittedAt.toISOString(),
          })),
        }))}
      />
      <PortalFooter locale={locale} />
    </>
  );
}
