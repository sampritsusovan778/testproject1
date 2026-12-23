import { notFound, redirect } from "next/navigation";
import { PortalHeader } from "@/components/PortalHeader";
import { PortalFooter } from "@/components/PortalFooter";
import { CoursePlayerClient } from "@/components/trainee/CoursePlayerClient";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { getServerLocale } from "@/lib/i18n-server";

export const dynamic = "force-dynamic";

export default async function CoursePlayerPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [user, locale] = await Promise.all([getSessionUser(), getServerLocale()]);

  if (!user) redirect("/login/trainee");
  if (user.approvalStatus !== "APPROVED") redirect("/pending-approval");

  const [course, enrollment, certificate, feedback] = await Promise.all([
    prisma.course.findFirst({
      where: { id, isPublished: true },
      include: {
        competency: { select: { code: true, nameEn: true, nameHi: true } },
        trainer: { select: { id: true, name: true, division: true } },
        modules: { orderBy: { orderIndex: "asc" } },
        assessments: {
          where: { isBaseline: false },
          select: { id: true, titleEn: true, titleHi: true },
        },
      },
    }),
    prisma.enrollment.findUnique({
      where: { traineeId_courseId: { traineeId: user.id, courseId: id } },
      select: { status: true, progressPct: true, completedModuleIds: true },
    }),
    prisma.certificate.findFirst({
      where: { traineeId: user.id, courseId: id, revokedAt: null },
      select: { code: true },
    }),
    prisma.feedback.findFirst({
      where: { traineeId: user.id, courseId: id },
      select: { rating: true, comment: true },
    }),
  ]);

  if (!course) notFound();

  return (
    <>
      <PortalHeader locale={locale} user={user} />
      <CoursePlayerClient
        locale={locale}
        course={{
          id: course.id,
          titleEn: course.titleEn,
          titleHi: course.titleHi,
          descriptionEn: course.descriptionEn,
          descriptionHi: course.descriptionHi,
          difficulty: course.difficulty,
          competency: course.competency,
          trainer: course.trainer,
          modules: course.modules,
          linkedAssessments: course.assessments,
        }}
        initialEnrollment={enrollment}
        initialCertificateCode={certificate?.code ?? null}
        initialFeedback={feedback}
      />
      <PortalFooter locale={locale} />
    </>
  );
}
