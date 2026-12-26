import Link from "next/link";
import QRCode from "qrcode";
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Download,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { PortalHeader } from "@/components/PortalHeader";
import { PortalFooter } from "@/components/PortalFooter";
import { VerifySearchClient } from "@/components/VerifySearchClient";
import { OfflineCredentialVerifier } from "@/components/OfflineCredentialVerifier";
import { DbUnavailableState } from "@/components/ui/EmptyState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  formatDbError,
  getDatabaseTargetHint,
  isDbConnectionError,
  logDbOfflineWarning,
  prisma,
} from "@/lib/prisma";
import {
  evaluateValidityStatus,
  signCertificateCredential,
  verifyCredentialSignature,
} from "@/lib/vc-credentials";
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

  const [user, locale] = await Promise.all([getSessionUser(), getServerLocale()]);

  let cert;
  try {
    cert = await prisma.certificate.findUnique({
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
            traineeProfile: { select: { designation: true } },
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
            trainer: { select: { name: true, division: true } },
          },
        },
      },
    });
  } catch (err) {
    if (isDbConnectionError(err)) {
      const msg = formatDbError(err);
      logDbOfflineWarning("verify", msg);
      return (
        <>
          <PortalHeader locale={locale} user={user} />
          <div className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
            <DbUnavailableState
              locale={locale}
              dbTarget={getDatabaseTargetHint()}
              dbError={msg}
              pageTitle="Certificate Verification"
            />
            <OfflineCredentialVerifier
              locale={locale}
              title={
                locale === "hi"
                  ? "डेटाबेस ऑफ़लाइन है — हस्ताक्षरित JSON से सत्यापित करें"
                  : "Database Offline — Verify Using Signed Credential JSON"
              }
            />
          </div>
          <PortalFooter locale={locale} />
        </>
      );
    }
    throw err;
  }

  const baseUrl =
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/+$/, "") ||
    "https://vidyasathi.imd.gov.in";

  let qrDataUrl: string | null = null;
  let signedVc: ReturnType<typeof signCertificateCredential> | null = null;
  let verification: ReturnType<typeof verifyCredentialSignature> | null = null;
  let validity: ReturnType<typeof evaluateValidityStatus> | null = null;

  if (cert) {
    signedVc = signCertificateCredential({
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
    verification = verifyCredentialSignature(signedVc);
    validity = evaluateValidityStatus({
      issuedAt: cert.issuedAt,
      revokedAt: cert.revokedAt,
    });
    qrDataUrl = await QRCode.toDataURL(`${baseUrl}/verify/${cert.code}`, {
      width: 168,
      margin: 1,
      color: { dark: "#164e3b", light: "#ffffff" },
    });
  }

  const overallStatus = verification?.status ?? "TAMPERED";

  return (
    <>
      <PortalHeader locale={locale} user={user} />
      <main
        id="main-content"
        className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6"
      >
        <div className="card-surface rounded-md p-5">
          <VerifySearchClient initialCode={normalized} locale={locale} />
        </div>

        {!cert ? (
          <div className="card-surface border-status-err-border rounded-md p-10 text-center space-y-3">
            <XCircle className="w-12 h-12 text-status-err-fg mx-auto" />
            <h1 className="font-editorial text-2xl font-semibold text-ink">
              {locale === "hi" ? "प्रमाणपत्र नहीं मिला" : "Certificate Not Found"}
            </h1>
            <p className="text-sm text-ink-secondary">
              No credential matching{" "}
              <span className="font-mono font-semibold text-ink">{normalized}</span> exists in the
              MoES/IMD VidyaSathi registry.
            </p>
            <Link
              href="/verify/IMD-CERT-2026-8421"
              className="inline-block text-sm font-semibold text-accent hover:underline"
            >
              Try sample certificate IMD-CERT-2026-8421
            </Link>
          </div>
        ) : (
          <article className="card-surface rounded-md overflow-hidden">
            <div className="tricolor-strip" />
            <div
              className={`px-6 py-5 flex flex-wrap items-center justify-between gap-4 border-b ${
                overallStatus === "REVOKED"
                  ? "bg-status-warn-bg border-status-warn-border"
                  : overallStatus === "EXPIRED" || overallStatus === "TAMPERED"
                    ? "bg-status-err-bg border-status-err-border"
                    : "bg-status-ok-bg border-status-ok-border"
              }`}
            >
              <div className="flex items-center gap-3">
                {overallStatus === "REVOKED" ? (
                  <AlertTriangle className="w-8 h-8 text-status-warn-fg shrink-0" />
                ) : overallStatus === "EXPIRED" || overallStatus === "TAMPERED" ? (
                  <ShieldAlert className="w-8 h-8 text-status-err-fg shrink-0" />
                ) : (
                  <CheckCircle2 className="w-8 h-8 text-status-ok-fg shrink-0" />
                )}
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge
                      status={overallStatus}
                      label={
                        overallStatus === "REVOKED"
                          ? "REVOKED CREDENTIAL"
                          : overallStatus === "EXPIRED"
                            ? "EXPIRED — RECERTIFY"
                            : overallStatus === "TAMPERED"
                              ? "SIGNATURE TAMPERED"
                              : locale === "hi"
                                ? "सत्यापित एवं वैध"
                                : "VERIFIED & AUTHENTIC"
                      }
                    />
                    {validity?.status === "EXPIRING_SOON" && overallStatus === "VALID" && (
                      <StatusBadge
                        status="EXPIRING_SOON"
                        label={`EXPIRING (${validity.daysRemaining}d)`}
                      />
                    )}
                  </div>
                  <h1 className="text-xl font-bold font-mono text-ink mt-1">{cert.code}</h1>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={`/api/certificates/${encodeURIComponent(cert.code)}?download=1`}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-md border border-edge-strong bg-surface hover:bg-elevated text-ink"
                >
                  <Download className="w-3.5 h-3.5 text-accent" />
                  Signed JSON
                </a>
                <Link
                  href={`/certificates/${cert.code}`}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-2 rounded-md bg-accent hover:bg-accent-hover text-accent-fg"
                >
                  <Award className="w-3.5 h-3.5" />
                  Print / PDF View
                </Link>
              </div>
            </div>

            <div className="p-7 grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
              <div className="md:col-span-8 space-y-5">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                    {locale === "hi" ? "प्रमाणपत्र धारक" : "Recipient"}
                  </p>
                  <p className="font-editorial text-3xl font-semibold text-ink mt-0.5">
                    {cert.trainee.name}
                  </p>
                  <p className="text-sm text-ink-secondary">
                    {cert.trainee.traineeProfile?.designation ?? "IMD Personnel"} ·{" "}
                    {cert.trainee.division}
                  </p>
                </div>

                <div className="border-t border-edge pt-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                    {locale === "hi" ? "पूर्ण पाठ्यक्रम" : "Completed Course"}
                  </p>
                  <p className="font-editorial text-xl font-semibold text-ink mt-0.5">
                    {pickLocalized(locale, cert.course.titleEn, cert.course.titleHi)}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 mt-2">
                    <span className="px-2 py-0.5 rounded-sm bg-gold-soft border border-gold-border text-gold text-xs font-semibold uppercase">
                      {cert.course.competency.code}
                    </span>
                    <span className="text-sm font-medium text-accent">
                      {pickLocalized(
                        locale,
                        cert.course.competency.nameEn,
                        cert.course.competency.nameHi
                      )}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 border-t border-edge pt-4 text-sm">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                      {locale === "hi" ? "प्राप्तांक" : "Score"}
                    </p>
                    <p className="font-editorial text-2xl font-semibold text-ink tabular-nums">
                      {cert.scorePct.toFixed(1)}%
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                      {locale === "hi" ? "जारी तिथि" : "Issued On"}
                    </p>
                    <p className="font-semibold text-ink mt-1 tabular-nums text-xs">
                      {formatDate(cert.issuedAt, locale)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                      {locale === "hi" ? "वैधता अवधि" : "Valid Until"}
                    </p>
                    <p className="font-semibold text-ink mt-1 tabular-nums text-xs">
                      {validity?.validUntil
                        ? formatDate(validity.validUntil, locale)
                        : "Perpetual"}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                      {locale === "hi" ? "जारीकर्ता संकाय" : "Issued By"}
                    </p>
                    <p className="font-semibold text-ink mt-1 text-xs">
                      {cert.course.trainer.name}
                    </p>
                  </div>
                </div>

                {verification && signedVc && (
                  <div className="rounded-md bg-canvas border border-edge p-4 space-y-1.5 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
                        <ShieldCheck className="w-4 h-4 text-accent" />
                        Cryptographic Proof ({signedVc.proof.alg})
                      </span>
                      <span className="text-[11px] font-mono text-ink-muted">
                        {signedVc.proof.type}
                      </span>
                    </div>
                    <p className="text-ink-secondary">{verification.reason}</p>
                    <p className="text-[11px] font-mono text-ink-muted break-all">
                      SHA-256: {verification.canonicalDigestSha256}
                    </p>
                  </div>
                )}
              </div>

              <div className="md:col-span-4 flex flex-col items-center justify-center bg-canvas border border-edge rounded-md p-5 text-center">
                {qrDataUrl && (
                  <img
                    src={qrDataUrl}
                    alt={`QR Code for certificate ${cert.code}`}
                    className="w-40 h-40 rounded-sm border border-edge bg-white p-1.5"
                  />
                )}
                <p className="text-xs font-mono text-ink-secondary mt-3 break-all">{cert.code}</p>
                <p className="text-xs text-ink-muted mt-1">
                  Scan to verify live or download the signed JSON for offline checks.
                </p>
              </div>
            </div>
          </article>
        )}

        <OfflineCredentialVerifier locale={locale} />
      </main>
      <PortalFooter locale={locale} />
    </>
  );
}
