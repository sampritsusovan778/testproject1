import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { AlertTriangle, Award, ShieldCheck } from "lucide-react";
import { PortalHeader } from "@/components/PortalHeader";
import { PortalFooter } from "@/components/PortalFooter";
import { CertificatePrintClient } from "@/components/CertificatePrintClient";
import { getCertificateByCode } from "@/lib/certificates";
import { getSessionUser } from "@/lib/auth";
import { getServerLocale } from "@/lib/i18n-server";
import { pickLocalized } from "@/lib/i18n";
import { formatDate } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function CertificateDetailPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const [user, locale, cert] = await Promise.all([
    getSessionUser(),
    getServerLocale(),
    getCertificateByCode(code),
  ]);

  if (!cert) notFound();

  const verifyUrl = `/verify/${cert.code}`;
  const qrDataUrl = await QRCode.toDataURL(`https://vidyasathi.imd.gov.in${verifyUrl}`, {
    width: 180,
    margin: 1,
    color: { dark: "#0b2545", light: "#ffffff" },
  });

  return (
    <>
      <div className="print:hidden">
        <PortalHeader locale={locale} user={user} />
      </div>

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-5">
        <CertificatePrintClient code={cert.code} />

        <article className="bg-white border-4 border-[#0b2545] rounded-lg shadow-md overflow-hidden">
          <div className="tricolor-strip" />
          <div className="p-8 sm:p-10 space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-6">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-widest text-[#0e7490]">
                  Ministry of Earth Sciences · India Meteorological Department
                </p>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0b2545] mt-1">
                  Certificate of Competency
                </h1>
                <p className="text-xs text-slate-500 mt-1">
                  VidyaSathi — Capacity Connect (SIH PS 26075)
                </p>
              </div>
              <div className="flex items-center gap-2 px-3 py-1.5 rounded border border-slate-200 bg-slate-50">
                <Award className="w-5 h-5 text-[#0e7490]" />
                <span className="font-mono text-xs font-bold text-[#0b2545]">{cert.code}</span>
              </div>
            </div>

            {cert.revokedAt && (
              <div className="flex items-center gap-2 p-3 rounded bg-amber-50 border border-amber-300 text-xs font-semibold text-amber-900">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>
                  REVOKED on {formatDate(cert.revokedAt, locale)} by MoES/IMD Nodal Authority.
                </span>
              </div>
            )}

            <div className="space-y-2 py-2">
              <p className="text-xs uppercase tracking-wider text-slate-500 font-semibold">
                This certifies that
              </p>
              <p className="text-3xl font-extrabold text-[#0b2545]">{cert.trainee.name}</p>
              <p className="text-sm text-slate-700">
                {cert.trainee.traineeProfile?.designation ?? "IMD Personnel"} ·{" "}
                {cert.trainee.division}
              </p>
            </div>

            <div className="space-y-1.5 border-t border-b border-slate-200 py-5">
              <p className="text-xs uppercase tracking-wider text-slate-500 font-semibold">
                Has successfully completed the competency course
              </p>
              <p className="text-xl font-bold text-[#0b2545]">
                {pickLocalized(locale, cert.course.titleEn, cert.course.titleHi)}
              </p>
              <p className="text-xs font-semibold text-[#0e7490]">
                {cert.course.competency.code} ·{" "}
                {pickLocalized(
                  locale,
                  cert.course.competency.nameEn,
                  cert.course.competency.nameHi
                )}
              </p>
            </div>

            <div className="flex flex-wrap items-end justify-between gap-6 pt-2">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-6 text-xs">
                <div>
                  <p className="uppercase text-[10px] font-bold text-slate-500">Score Achieved</p>
                  <p className="text-xl font-extrabold text-[#0b2545] tabular-nums mt-0.5">
                    {cert.scorePct.toFixed(1)}%
                  </p>
                </div>
                <div>
                  <p className="uppercase text-[10px] font-bold text-slate-500">Issued Date</p>
                  <p className="text-sm font-bold text-[#0b2545] mt-1">
                    {formatDate(cert.issuedAt, locale)}
                  </p>
                </div>
                <div>
                  <p className="uppercase text-[10px] font-bold text-slate-500">Lead Faculty</p>
                  <p className="text-sm font-bold text-[#0b2545] mt-1">
                    {cert.course.trainer.name}
                  </p>
                </div>
              </div>

              <div className="text-center shrink-0">
                <img
                  src={qrDataUrl}
                  alt={`QR Code for ${cert.code}`}
                  className="w-28 h-28 border border-slate-200 rounded p-1 bg-white mx-auto"
                />
                <p className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-600 mt-1.5">
                  <ShieldCheck className="w-3 h-3 text-[#0e7490]" />
                  Scan to verify live
                </p>
              </div>
            </div>
          </div>
        </article>
      </main>

      <div className="print:hidden">
        <PortalFooter locale={locale} />
      </div>
    </>
  );
}
