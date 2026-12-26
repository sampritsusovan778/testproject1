import { redirect } from "next/navigation";
import { PortalHeader } from "@/components/PortalHeader";
import { PortalFooter } from "@/components/PortalFooter";
import {
  TraineeDashboardClient,
  type LearningHistoryItem,
  type TraineeAssessmentItem,
  type TraineeCertificateItem,
  type TraineeCourseItem,
} from "@/components/TraineeDashboardClient";
import { DbUnavailableState } from "@/components/ui/EmptyState";
import { getSessionUser } from "@/lib/auth";
import { getServerLocale } from "@/lib/i18n-server";
import { getCompetencyGapAnalysis } from "@/lib/competency";
import {
  formatDbError,
  getDatabaseTargetHint,
  isDbConnectionError,
  logDbOfflineWarning,
  prisma,
} from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function TraineePage() {
  const [user, locale] = await Promise.all([getSessionUser(), getServerLocale()]);

  if (!user) redirect("/login/trainee");
  if (user.approvalStatus !== "APPROVED") redirect("/pending-approval");
  if (user.role !== "TRAINEE" && user.role !== "ADMIN") redirect("/trainer");

  try {
    const [gapAnalysis, rawCourses, rawAssessments, rawCerts, rawHistorySubs] =
      await Promise.all([
        getCompetencyGapAnalysis(user.id),
        prisma.course.findMany({
          where: { isPublished: true },
          orderBy: { updatedAt: "desc" },
          include: {
            competency: { select: { code: true, nameEn: true, nameHi: true, domain: true } },
            trainer: { select: { name: true, division: true } },
            modules: { select: { id: true, durationMinutes: true } },
            enrollments: {
              where: { traineeId: user.id },
              select: {
                status: true,
                progressPct: true,
                completedModuleIds: true,
                updatedAt: true,
              },
            },
          },
        }),
        prisma.assessment.findMany({
          orderBy: [{ isBaseline: "desc" }, { createdAt: "desc" }],
          include: {
            course: { select: { titleEn: true, titleHi: true } },
            _count: { select: { questions: true } },
            submissions: {
              where: { traineeId: user.id },
              select: { scorePct: true, passed: true },
            },
          },
        }),
        prisma.certificate.findMany({
          where: { traineeId: user.id },
          orderBy: { issuedAt: "desc" },
          include: {
            course: {
              select: {
                titleEn: true,
                titleHi: true,
                competency: { select: { code: true } },
              },
            },
          },
        }),
        prisma.submission.findMany({
          where: { traineeId: user.id },
          orderBy: { submittedAt: "desc" },
          take: 20,
          include: {
            assessment: { select: { titleEn: true } },
          },
        }),
      ]);

    const courses: TraineeCourseItem[] = rawCourses
      .map((c) => {
        const enr = c.enrollments[0] ?? null;
        return {
          id: c.id,
          titleEn: c.titleEn,
          titleHi: c.titleHi,
          descriptionEn: c.descriptionEn,
          descriptionHi: c.descriptionHi,
          difficulty: c.difficulty,
          competency: c.competency,
          trainer: c.trainer,
          moduleCount: c.modules.length,
          totalDurationMinutes: c.modules.reduce((sum, m) => sum + m.durationMinutes, 0),
          enrollment: enr
            ? {
                status: enr.status,
                progressPct: enr.progressPct,
                completedCount: enr.completedModuleIds.length,
                updatedAt: enr.updatedAt.toISOString(),
              }
            : null,
        };
      })
      .sort((a, b) => {
        const ad = a.enrollment?.updatedAt ? new Date(a.enrollment.updatedAt).getTime() : 0;
        const bd = b.enrollment?.updatedAt ? new Date(b.enrollment.updatedAt).getTime() : 0;
        return bd - ad;
      });

    const assessments: TraineeAssessmentItem[] = rawAssessments.map((a) => {
      const bestScore =
        a.submissions.length > 0
          ? Math.max(...a.submissions.map((s) => s.scorePct))
          : null;
      return {
        id: a.id,
        titleEn: a.titleEn,
        titleHi: a.titleHi,
        isBaseline: a.isBaseline,
        durationMinutes: a.durationMinutes,
        passingScore: a.passingScore,
        maxAttempts: a.maxAttempts,
        deadline: a.deadline?.toISOString() ?? null,
        enableProctoring: a.enableProctoring,
        requireWebcam: a.requireWebcam,
        questionCount: a._count.questions,
        courseTitleEn: a.course?.titleEn ?? null,
        courseTitleHi: a.course?.titleHi ?? null,
        attemptsUsed: a.submissions.length,
        bestScore,
        passed: a.submissions.some((s) => s.passed),
      };
    });

    const certificates: TraineeCertificateItem[] = rawCerts.map((cert) => ({
      id: cert.id,
      code: cert.code,
      scorePct: cert.scorePct,
      issuedAt: cert.issuedAt.toISOString(),
      revokedAt: cert.revokedAt?.toISOString() ?? null,
      courseTitleEn: cert.course.titleEn,
      courseTitleHi: cert.course.titleHi,
      competencyCode: cert.course.competency.code,
    }));

    const history: LearningHistoryItem[] = [
      ...rawCerts.map((c) => ({
        id: `cert-${c.id}`,
        kind: "CERTIFICATE" as const,
        title: c.course.titleEn,
        subtitle: `Certificate ${c.code}`,
        date: c.issuedAt.toISOString(),
        status: c.revokedAt ? "REVOKED" : "VALID",
        scorePct: c.scorePct,
        href: `/certificates/${c.code}`,
      })),
      ...rawHistorySubs.map((s) => ({
        id: `sub-${s.id}`,
        kind: "SUBMISSION" as const,
        title: s.assessment.titleEn,
        subtitle: `Quiz Attempt #${s.attemptNumber} · ${s.proctoringStatus}`,
        date: s.submittedAt.toISOString(),
        status: s.passed ? "PASSED" : s.proctoringStatus,
        scorePct: s.scorePct,
      })),
    ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    return (
      <TraineeDashboardClient
        locale={locale}
        user={{ name: user.name, email: user.email, division: user.division }}
        baselineCompleted={gapAnalysis.baselineCompleted}
        designation={gapAnalysis.designation}
        averageScore={gapAnalysis.averageScore}
        competencies={gapAnalysis.items}
        courses={courses}
        assessments={assessments}
        certificates={certificates}
        history={history}
      />
    );
  } catch (err) {
    if (isDbConnectionError(err)) {
      const msg = formatDbError(err);
      logDbOfflineWarning("trainee", msg);
      return (
        <>
          <PortalHeader locale={locale} user={user} />
          <DbUnavailableState
            locale={locale}
            dbTarget={getDatabaseTargetHint()}
            dbError={msg}
            pageTitle="Trainee LMS Portal"
          />
          <PortalFooter locale={locale} />
        </>
      );
    }
    throw err;
  }
}
