import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { AlertTriangle, Award, CheckCircle2, ShieldCheck } from "lucide-react";
import { PortalHeader } from "@/components/PortalHeader";
import { PortalFooter } from "@/components/PortalFooter";
import { CertificatePrintClient } from "@/components/CertificatePrintClient";
import { DbUnavailableState } from "@/components/ui/EmptyState";
import { getCertificateByCode } from "@/lib/certificates";
import {
  evaluateValidityStatus,
  signCertificateCredential,
} from "@/lib/vc-credentials";
import { getSessionUser } from "@/lib/auth";
import { getServerLocale } from "@/lib/i18n-server";
import {
  formatDbError,
  getDatabaseTargetHint,
  isDbConnectionError,
  logDbOfflineWarning,
} from "@/lib/prisma";
import { pickLocalized } from "@/lib/i18n";
import { formatDate } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function CertificateDetailPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const [user, locale] = await Promise.all([getSessionUser(), getServerLocale()]);

  let cert;
  try {
    cert = await getCertificateByCode(code);
  } catch (err) {
    if (isDbConnectionError(err)) {
      const msg = formatDbError(err);
      logDbOfflineWarning("certificate", msg);
      return (
        <>
          <PortalHeader locale={locale} user={user} />
          <DbUnavailableState
            locale={locale}
            dbTarget={getDatabaseTargetHint()}
            dbError={msg}
            pageTitle="Certificate"
          />
          <PortalFooter locale={locale} />
        </>
      );
    }
    throw err;
  }

  if (!cert) notFound();

  const validity = evaluateValidityStatus({
    issuedAt: cert.issuedAt,
    revokedAt: cert.revokedAt,
  });
  const signedVc = signCertificateCredential({
    code: cert.code,
    scorePct: cert.scorePct,
    issuedAt: cert.issuedAt,
    revokedAt: cert.revokedAt,
    holderName: cert.trainee.name,
    role: cert.trainee.traineeProfile?.designation ?? "IMD Personnel",
    division: cert.trainee.division,
    courseTitle: cert.course.titleEn,
    competencyCodes: [cert.course.competency.code],
  });

  const baseUrl =
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/+$/, "") ||
    "https://vidyasathi.imd.gov.in";
  const verifyUrl = `/verify/${cert.code}`;
  const qrDataUrl = await QRCode.toDataURL(`${baseUrl}${verifyUrl}`, {
    width: 192,
    margin: 1,
    color: { dark: "#164e3b", light: "#ffffff" },
  });

  return (
    <>
      <div className="print:hidden">
        <PortalHeader locale={locale} user={user} />
      </div>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 print:p-0 print:max-w-none space-y-5 print:space-y-0">
        <CertificatePrintClient
          code={cert.code}
          validityStatus={validity.status}
          validUntilLabel={
            validity.validUntil ? formatDate(validity.validUntil, locale) : null
          }
          daysRemaining={validity.daysRemaining}
          algorithm={signedVc.proof.alg}
        />

        <article className="print-certificate-sheet bg-surface border-[6px] border-edge-strong rounded-md print:rounded-none shadow-lg overflow-hidden">
          <div className="tricolor-strip" />
          <div className="m-2.5 sm:m-4 border border-gold/55 rounded-sm print:rounded-none p-6 sm:p-10 space-y-6">
            {/* Header */}
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-edge pb-5">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-accent">
                  Government of India · Ministry of Earth Sciences · India Meteorological Department
                </p>
                <h1 className="font-display text-3xl sm:text-4xl font-semibold text-ink mt-1.5 tracking-tight">
                  Certificate of Competency
                </h1>
                <p className="text-xs text-ink-muted mt-1">
                  VidyaSathi — Capacity Connect (SIH PS 26075)
                </p>
              </div>
              <div className="flex items-center gap-2 px-3.5 py-2 rounded-md border border-edge-strong bg-elevated">
                <Award className="w-5 h-5 text-gold" />
                <div className="leading-tight">
                  <p className="text-[9px] font-bold uppercase tracking-wider text-ink-muted">
                    Credential ID
                  </p>
                  <p className="font-mono text-xs font-extrabold text-ink">{cert.code}</p>
                </div>
              </div>
            </div>

            {cert.revokedAt ? (
              <div className="flex items-center gap-2 p-3 rounded-md bg-status-warn-bg border border-status-warn-border text-xs font-bold text-status-warn-fg">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>
                  REVOKED on {formatDate(cert.revokedAt, locale)} by MoES/IMD Nodal Authority.
                </span>
              </div>
            ) : (
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-status-ok-bg border border-status-ok-border text-status-ok-fg text-[11px] font-bold uppercase tracking-wider">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Verified &amp; Active Credential
              </div>
            )}

            {/* Recipient */}
            <div className="space-y-1.5 py-1">
              <p className="text-xs uppercase tracking-widest text-ink-muted font-semibold">
                This is to certify that
              </p>
              <p className="font-display text-3xl sm:text-4xl font-semibold text-ink">
                {cert.trainee.name}
              </p>
              <p className="text-sm text-ink-secondary font-medium">
                {cert.trainee.traineeProfile?.designation ?? "IMD Personnel"} ·{" "}
                {cert.trainee.division}
              </p>
            </div>

            {/* Course */}
            <div className="space-y-1.5 border-t border-b border-edge py-5">
              <p className="text-xs uppercase tracking-widest text-ink-muted font-semibold">
                has successfully completed the institutional competency course
              </p>
              <p className="text-xl sm:text-2xl font-bold text-ink">
                {pickLocalized(locale, cert.course.titleEn, cert.course.titleHi)}
              </p>
              <p className="text-xs font-semibold text-accent">
                {cert.course.competency.code} ·{" "}
                {pickLocalized(
                  locale,
                  cert.course.competency.nameEn,
                  cert.course.competency.nameHi
                )}
              </p>
            </div>

            {/* Footer Metadata + QR */}
            <div className="flex flex-wrap items-end justify-between gap-6 pt-1">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 text-xs">
                <div>
                  <p className="uppercase text-[10px] font-bold tracking-wider text-ink-muted">
                    Assessment Score
                  </p>
                  <p className="text-2xl font-extrabold text-ink tabular-nums mt-0.5">
                    {cert.scorePct.toFixed(1)}%
                  </p>
                </div>
                <div>
                  <p className="uppercase text-[10px] font-bold tracking-wider text-ink-muted">
                    Issued Date
                  </p>
                  <p className="text-sm font-bold text-ink mt-1.5 tabular-nums">
                    {formatDate(cert.issuedAt, locale)}
                  </p>
                </div>
                <div>
                  <p className="uppercase text-[10px] font-bold tracking-wider text-ink-muted">
                    Valid Until
                  </p>
                  <p className="text-sm font-bold text-ink mt-1.5 tabular-nums">
                    {validity.validUntil
                      ? formatDate(validity.validUntil, locale)
                      : "Perpetual"}
                  </p>
                </div>
                <div>
                  <p className="uppercase text-[10px] font-bold tracking-wider text-ink-muted">
                    Lead Faculty
                  </p>
                  <p className="text-sm font-bold text-ink mt-1.5">
                    {cert.course.trainer.name}
                  </p>
                  <p className="text-[10px] text-ink-muted">{cert.course.trainer.division}</p>
                </div>
              </div>

              <div className="text-center shrink-0 bg-elevated border border-edge rounded-md p-2.5">
                <img
                  src={qrDataUrl}
                  alt={`QR Code for ${cert.code}`}
                  className="w-24 h-24 sm:w-28 sm:h-28 border border-edge rounded-sm p-1 bg-white mx-auto"
                />
                <p className="inline-flex items-center gap-1 text-[10px] font-semibold text-ink-secondary mt-1.5">
                  <ShieldCheck className="w-3 h-3 text-accent" />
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
