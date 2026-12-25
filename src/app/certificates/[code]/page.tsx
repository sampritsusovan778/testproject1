import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ShieldAlert, ShieldCheck } from "lucide-react";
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

  // Strict owner-gating: only the certificate recipient or an approved ADMIN
  if (cert.trainee.id !== user.id && user.role !== "ADMIN") {
    return (
      <main className="flex-1 flex items-center justify-center px-4 py-14">
        <div className="max-w-md w-full bg-white border-2 border-red-200 rounded-2xl p-6 text-center space-y-3 shadow-xs">
          <ShieldAlert className="w-10 h-10 text-red-700 mx-auto" />
          <h1 className="text-lg font-extrabold text-[#0c2d57]">
            Owner Access Required
          </h1>
          <p className="text-xs text-slate-600 leading-relaxed">
            The printable A4 PDF certificate view is restricted to its recipient or an
            authorized Nodal Administrator. Use the public verification service to confirm
            authenticity and revocation status.
          </p>
          <div className="flex justify-center gap-2 pt-2">
            <Link
              href={`/verify/${cert.code}`}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0c2d57] text-white text-xs font-bold"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              Public Verify
            </Link>
            <Link
              href="/"
              className="px-4 py-2 rounded-xl border border-slate-300 text-[#0c2d57] text-xs font-semibold"
            >
              Home
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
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
  );
}
