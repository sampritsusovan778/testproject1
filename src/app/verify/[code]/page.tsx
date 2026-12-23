import Link from "next/link";
import QRCode from "qrcode";
import { AlertTriangle, CheckCircle2, ShieldCheck, XCircle } from "lucide-react";
import { PortalHeader } from "@/components/PortalHeader";
import { PortalFooter } from "@/components/PortalFooter";
import { VerifySearchClient } from "@/components/VerifySearchClient";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { getServerLocale } from "@/lib/i18n-server";
import { pickLocalized } from "@/lib/i18n";
import { formatDate } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function VerifyCodePage({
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
            name: true,
            division: true,
            traineeProfile: {
              select: { cadre: true, designation: true },
            },
          },
        },
        course: {
          select: {
            titleEn: true,
            titleHi: true,
            difficulty: true,
            competency: {
              select: { code: true, nameEn: true, nameHi: true, domain: true },
            },
            trainer: {
              select: { name: true, division: true },
            },
          },
        },
      },
    }),
  ]);

  let qrDataUrl: string | null = null;
  if (cert) {
    qrDataUrl = await QRCode.toDataURL(`https://vidyasathi.imd.gov.in/verify/${cert.code}`, {
      width: 160,
      margin: 1,
      color: { dark: "#0b2545", light: "#ffffff" },
    });
  }

  return (
    <>
      <PortalHeader locale={locale} user={user} />
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        <div className="bg-white border border-[#dbe3ec] rounded-lg p-5 shadow-sm">
          <VerifySearchClient initialCode={normalized} locale={locale} />
        </div>

        {!cert ? (
          <div className="bg-white border border-red-200 rounded-lg p-8 text-center space-y-3 shadow-sm">
            <XCircle className="w-12 h-12 text-red-600 mx-auto" />
            <h1 className="text-xl font-bold text-[#0b2545]">
              {locale === "hi" ? "प्रमाणपत्र नहीं मिला" : "Certificate Not Found"}
            </h1>
            <p className="text-sm text-slate-600">
              No credential matching{" "}
              <span className="font-mono font-semibold text-[#0b2545]">{normalized}</span> exists
              in the MoES/IMD VidyaSathi registry.
            </p>
            <Link
              href="/verify/IMD-CERT-2026-8421"
              className="inline-block text-xs font-semibold text-[#0e7490] hover:underline"
            >
              Try sample certificate IMD-CERT-2026-8421
            </Link>
          </div>
        ) : (
          <article className="bg-white border border-[#dbe3ec] rounded-lg shadow-sm overflow-hidden">
            <div className="tricolor-strip" />
            <div
              className={`px-6 py-5 flex flex-wrap items-center justify-between gap-4 border-b ${
                cert.revokedAt
                  ? "bg-amber-50 border-amber-200"
                  : "bg-emerald-50 border-emerald-200"
              }`}
            >
              <div className="flex items-center gap-3">
                {cert.revokedAt ? (
                  <AlertTriangle className="w-8 h-8 text-amber-700 shrink-0" />
                ) : (
                  <CheckCircle2 className="w-8 h-8 text-emerald-700 shrink-0" />
                )}
                <div>
                  <p
                    className={`text-xs font-extrabold uppercase tracking-wider ${
                      cert.revokedAt ? "text-amber-800" : "text-emerald-800"
                    }`}
                  >
                    {cert.revokedAt
                      ? "REVOKED CREDENTIAL"
                      : locale === "hi"
                        ? "सत्यापित एवं वैध प्रमाणपत्र"
                        : "VERIFIED & AUTHENTIC CREDENTIAL"}
                  </p>
                  <h1 className="text-xl font-bold font-mono text-[#0b2545]">{cert.code}</h1>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded bg-white border border-slate-200 text-[#0b2545]">
                <ShieldCheck className="w-4 h-4 text-[#0e7490]" />
                MoES / IMD Registry
              </span>
            </div>

            <div className="p-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
              <div className="md:col-span-8 space-y-5">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    {locale === "hi" ? "प्रमाणपत्र धारक" : "Recipient"}
                  </p>
                  <p className="text-2xl font-extrabold text-[#0b2545] mt-0.5">
                    {cert.trainee.name}
                  </p>
                  <p className="text-sm text-slate-700">
                    {[
                      cert.trainee.traineeProfile?.cadre,
                      cert.trainee.traineeProfile?.designation ?? "IMD Personnel",
                      cert.trainee.division,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>

                <div className="border-t border-slate-200 pt-4">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    {locale === "hi" ? "पूर्ण पाठ्यक्रम" : "Completed Course"}
                  </p>
                  <p className="text-lg font-bold text-[#0b2545] mt-0.5">
                    {pickLocalized(locale, cert.course.titleEn, cert.course.titleHi)}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 mt-2">
                    <span className="px-2 py-0.5 rounded bg-[#0b2545] text-white text-[10px] font-bold uppercase">
                      {cert.course.competency.code}
                    </span>
                    <span className="text-xs font-semibold text-[#0e7490]">
                      {pickLocalized(
                        locale,
                        cert.course.competency.nameEn,
                        cert.course.competency.nameHi
                      )}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 border-t border-slate-200 pt-4 text-sm">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      {locale === "hi" ? "प्राप्तांक" : "Score"}
                    </p>
                    <p className="text-xl font-extrabold text-[#0b2545] tabular-nums">
                      {cert.scorePct.toFixed(1)}%
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      {locale === "hi" ? "जारी तिथि" : "Issued On"}
                    </p>
                    <p className="font-semibold text-[#0b2545] mt-1">
                      {formatDate(cert.issuedAt, locale)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      {locale === "hi" ? "जारीकर्ता संकाय" : "Issued By"}
                    </p>
                    <p className="font-semibold text-[#0b2545] mt-1">
                      {cert.course.trainer.name}
                    </p>
                  </div>
                </div>

                {cert.revokedAt && (
                  <div className="p-3 rounded-md bg-amber-50 border border-amber-300 text-xs text-amber-900">
                    This certificate was revoked on {formatDate(cert.revokedAt, locale)} by the
                    MoES/IMD Nodal Authority.
                  </div>
                )}
              </div>

              <div className="md:col-span-4 flex flex-col items-center justify-center bg-slate-50 border border-slate-200 rounded-lg p-5 text-center">
                {qrDataUrl && (
                  <img
                    src={qrDataUrl}
                    alt={`QR Code for certificate ${cert.code}`}
                    className="w-40 h-40 rounded border border-slate-200 bg-white p-1"
                  />
                )}
                <p className="text-[11px] font-mono text-slate-600 mt-3 break-all">{cert.code}</p>
                <p className="text-[11px] text-slate-500 mt-1">
                  Scan to verify authenticity directly against Neon PostgreSQL.
                </p>
              </div>
            </div>
          </article>
        )}
      </main>
      <PortalFooter locale={locale} />
    </>
  );
}
