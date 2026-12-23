import { notFound, redirect } from "next/navigation";
import { PortalHeader } from "@/components/PortalHeader";
import { PortalFooter } from "@/components/PortalFooter";
import { CertificateViewClient } from "@/components/trainee/CertificateViewClient";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { getServerLocale } from "@/lib/i18n-server";

export const dynamic = "force-dynamic";

export default async function CertificatePage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const normalized = decodeURIComponent(code).trim().toUpperCase();

  const [user, locale, cert] = await Promise.all([
    getSessionUser(),
    getServerLocale(),
    prisma.certificate.findUnique({
      where: { code: normalized },
      select: {
        code: true,
        scorePct: true,
        issuedAt: true,
        revokedAt: true,
        trainee: {
          select: {
            id: true,
            name: true,
            division: true,
            traineeProfile: { select: { cadre: true, designation: true } },
          },
        },
        course: {
          select: {
            titleEn: true,
            titleHi: true,
            competency: { select: { code: true, nameEn: true, nameHi: true } },
            trainer: { select: { name: true } },
          },
        },
      },
    }),
  ]);

  if (!user) redirect("/login/trainee");
  if (user.approvalStatus !== "APPROVED") redirect("/pending-approval");
  if (!cert) notFound();

  return (
    <>
      <PortalHeader locale={locale} user={user} />
      <CertificateViewClient
        locale={locale}
        cert={{
          code: cert.code,
          scorePct: cert.scorePct,
          issuedAt: cert.issuedAt.toISOString(),
          revokedAt: cert.revokedAt?.toISOString() ?? null,
          traineeName: cert.trainee.name,
          traineeCadre: cert.trainee.traineeProfile?.cadre ?? "",
          traineeDesignation: cert.trainee.traineeProfile?.designation ?? "IMD Personnel",
          traineeDivision: cert.trainee.division,
          courseTitleEn: cert.course.titleEn,
          courseTitleHi: cert.course.titleHi,
          competencyCode: cert.course.competency.code,
          competencyNameEn: cert.course.competency.nameEn,
          competencyNameHi: cert.course.competency.nameHi,
          trainerName: cert.course.trainer.name,
        }}
      />
      <PortalFooter locale={locale} />
    </>
  );
}
