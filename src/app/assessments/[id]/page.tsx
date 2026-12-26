import { notFound, redirect } from "next/navigation";
import { PortalHeader } from "@/components/PortalHeader";
import { PortalFooter } from "@/components/PortalFooter";
import { AssessmentPlayerClient } from "@/components/AssessmentPlayerClient";
import { DbUnavailableState } from "@/components/ui/EmptyState";
import { getSessionUser } from "@/lib/auth";
import { getServerLocale } from "@/lib/i18n-server";
import {
  formatDbError,
  getDatabaseTargetHint,
  isDbConnectionError,
  logDbOfflineWarning,
  prisma,
} from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function AssessmentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [user, locale] = await Promise.all([getSessionUser(), getServerLocale()]);

  if (!user) redirect("/login/trainee");
  if (user.approvalStatus !== "APPROVED") redirect("/pending-approval");

  let assessment;
  let attemptsUsed;
  try {
    [assessment, attemptsUsed] = await Promise.all([
      prisma.assessment.findUnique({
        where: { id },
        include: {
          questions: {
            orderBy: { orderIndex: "asc" },
            select: {
              id: true,
              orderIndex: true,
              promptEn: true,
              promptHi: true,
              optionsEn: true,
              optionsHi: true,
            },
          },
        },
      }),
      prisma.submission.count({
        where: { assessmentId: id, traineeId: user.id },
      }),
    ]);
  } catch (err) {
    if (isDbConnectionError(err)) {
      const msg = formatDbError(err);
      logDbOfflineWarning("assessment", msg);
      return (
        <>
          <PortalHeader locale={locale} user={user} />
          <DbUnavailableState
            locale={locale}
            dbTarget={getDatabaseTargetHint()}
            dbError={msg}
            pageTitle="Assessment"
          />
          <PortalFooter locale={locale} />
        </>
      );
    }
    throw err;
  }

  if (!assessment) notFound();

  return (
    <>
      <PortalHeader locale={locale} user={user} />
      <AssessmentPlayerClient
        locale={locale}
        assessment={{
          id: assessment.id,
          titleEn: assessment.titleEn,
          titleHi: assessment.titleHi,
          descriptionEn: assessment.descriptionEn,
          descriptionHi: assessment.descriptionHi,
          isBaseline: assessment.isBaseline,
          durationMinutes: assessment.durationMinutes,
          passingScore: assessment.passingScore,
          maxAttempts: assessment.maxAttempts,
          deadline: assessment.deadline?.toISOString() ?? null,
          enableProctoring: assessment.enableProctoring,
          requireWebcam: assessment.requireWebcam,
          courseId: assessment.courseId,
        }}
        questions={assessment.questions}
        attemptsUsed={attemptsUsed}
      />
      <PortalFooter locale={locale} />
    </>
  );
}
