import { notFound, redirect } from "next/navigation";
import { PortalHeader } from "@/components/PortalHeader";
import { PortalFooter } from "@/components/PortalFooter";
import { CoursePlayerClient } from "@/components/CoursePlayerClient";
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

export default async function CourseDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [user, locale] = await Promise.all([getSessionUser(), getServerLocale()]);

  if (!user) redirect("/login/trainee");
  if (user.approvalStatus !== "APPROVED") redirect("/pending-approval");

  let course;
  let enrollment;
  let cert;
  try {
    course = await prisma.course.findUnique({
      where: { id },
      include: {
        competency: { select: { code: true, nameEn: true, nameHi: true } },
        trainer: {
          select: {
            name: true,
            division: true,
            trainerProfile: { select: { avgRating: true, ratingCount: true } },
          },
        },
        modules: { orderBy: { orderIndex: "asc" } },
        libraryResources: { orderBy: { createdAt: "desc" } },
        assessments: {
          where: { isBaseline: false },
          select: {
            id: true,
            titleEn: true,
            titleHi: true,
            durationMinutes: true,
            passingScore: true,
            maxAttempts: true,
            _count: { select: { questions: true } },
          },
        },
      },
    });

    if (!course) notFound();

    if (
      !course.isPublished &&
      user.role !== "ADMIN" &&
      course.trainerId !== user.id
    ) {
      redirect("/trainee");
    }

    [enrollment, cert] = await Promise.all([
      prisma.enrollment.findUnique({
        where: {
          traineeId_courseId: { traineeId: user.id, courseId: course.id },
        },
      }),
      prisma.certificate.findFirst({
        where: { traineeId: user.id, courseId: course.id, revokedAt: null },
        select: { code: true },
      }),
    ]);
  } catch (err) {
    if (isDbConnectionError(err)) {
      const msg = formatDbError(err);
      logDbOfflineWarning("course", msg);
      return (
        <>
          <PortalHeader locale={locale} user={user} />
          <DbUnavailableState
            locale={locale}
            dbTarget={getDatabaseTargetHint()}
            dbError={msg}
            pageTitle="Course Player"
          />
          <PortalFooter locale={locale} />
        </>
      );
    }
    throw err;
  }

  return (
    <CoursePlayerClient
      locale={locale}
      userRole={user.role}
      course={{
        id: course.id,
        titleEn: course.titleEn,
        titleHi: course.titleHi,
        descriptionEn: course.descriptionEn,
        descriptionHi: course.descriptionHi,
        difficulty: course.difficulty,
        competency: course.competency,
        trainer: {
          name: course.trainer.name,
          division: course.trainer.division,
          avgRating: course.trainer.trainerProfile?.avgRating ?? 0,
          ratingCount: course.trainer.trainerProfile?.ratingCount ?? 0,
        },
      }}
      modules={course.modules}
      resources={course.libraryResources.map((r) => ({
        id: r.id,
        titleEn: r.titleEn,
        titleHi: r.titleHi,
        descriptionEn: r.descriptionEn,
        format: r.format,
        url: r.url,
        fileSizeBytes: r.fileSizeBytes,
        mimeType: r.mimeType,
      }))}
      assessments={course.assessments.map((a) => ({
        id: a.id,
        titleEn: a.titleEn,
        titleHi: a.titleHi,
        durationMinutes: a.durationMinutes,
        passingScore: a.passingScore,
        maxAttempts: a.maxAttempts,
        questionCount: a._count.questions,
      }))}
      initialCompletedIds={enrollment?.completedModuleIds ?? []}
      initialEnrolled={Boolean(enrollment)}
      initialCertificateCode={cert?.code ?? null}
    />
  );
}
