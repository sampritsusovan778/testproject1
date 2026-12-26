"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  FileJson,
  KeyRound,
  ShieldAlert,
  ShieldCheck,
  Upload,
  XCircle,
} from "lucide-react";
import { StatusBadge } from "@/components/ui/StatusBadge";
import type {
  CredentialSubjectPayload,
  VerificationResult,
} from "@/lib/vc-credentials";
import { formatDate } from "@/lib/format";
import type { Locale } from "@/lib/i18n";

interface OfflineCredentialVerifierProps {
  locale: Locale;
  title?: string;
}

export function OfflineCredentialVerifier({
  locale,
  title,
}: OfflineCredentialVerifierProps) {
  const [jsonText, setJsonText] = useState("");
  const [publicKeyPem, setPublicKeyPem] = useState("");
  const [showKeyField, setShowKeyField] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    verification: VerificationResult;
    credentialSubject: CredentialSubjectPayload | null;
  } | null>(null);

  async function verifyRawJson(raw: string) {
    setError(null);
    setResult(null);

    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      setError(
        locale === "hi"
          ? "अमान्य JSON प्रारूप। कृपया वैध हस्ताक्षरित प्रमाणपत्र JSON पेस्ट या अपलोड करें।"
          : "Invalid JSON syntax. Please paste or upload a valid signed credential JSON file."
      );
      return;
    }

    setVerifying(true);
    try {
      const res = await fetch("/api/certificates/verify-offline", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          credential: parsed,
          publicKeyPem: publicKeyPem.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Unable to verify credential.");
        return;
      }
      setResult({
        verification: data.verification,
        credentialSubject: data.credentialSubject ?? null,
      });
    } catch {
      setError("Network error while verifying credential JSON.");
    } finally {
      setVerifying(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!jsonText.trim()) return;
    await verifyRawJson(jsonText);
  }

  function handleFileUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 512 * 1024) {
      setError("Credential JSON file must be smaller than 512 KB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === "string" ? reader.result : "";
      setJsonText(text);
      void verifyRawJson(text);
    };
    reader.onerror = () => setError("Unable to read the selected file.");
    reader.readAsText(file);
  }

  const verdict = result?.verification;
  const subject = result?.credentialSubject;

  return (
    <section
      aria-label="Offline cryptographic credential verifier"
      className="card-surface rounded-md overflow-hidden"
    >
      <div className="px-6 py-4 border-b border-edge bg-elevated/60 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <FileJson className="w-5 h-5 text-accent shrink-0" />
          <div>
            <h2 className="text-sm font-bold text-ink">
              {title ??
                (locale === "hi"
                  ? "ऑफ़लाइन / एयर-गैप्ड JSON सत्यापन"
                  : "Offline / Air-Gapped Signed JSON Verification")}
            </h2>
            <p className="text-xs text-ink-muted">
              {locale === "hi"
                ? "बिना डेटाबेस कॉल के क्रिप्टोग्राफ़िक हस्ताक्षर (Ed25519 / HMAC-SHA256) सत्यापित करें।"
                : "Verify Open Badges 3.0 / W3C VC JSON signatures cryptographically with zero database lookups."}
            </p>
          </div>
        </div>

        <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-edge-strong bg-surface hover:bg-elevated text-xs font-semibold text-ink cursor-pointer transition-colors">
          <Upload className="w-3.5 h-3.5 text-accent" />
          <span>{locale === "hi" ? "JSON फ़ाइल चुनें" : "Upload .vc.json"}</span>
          <input
            type="file"
            accept=".json,application/json,application/vc+json"
            onChange={handleFileUpload}
            className="sr-only"
          />
        </label>
      </div>

      <div className="p-6 space-y-4">
        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label
              htmlFor="offline-vc-json"
              className="block text-xs font-semibold text-ink-secondary mb-1.5"
            >
              {locale === "hi"
                ? "हस्ताक्षरित क्रेडेंशियल JSON पेस्ट करें"
                : "Paste signed credential JSON"}
            </label>
            <textarea
              id="offline-vc-json"
              rows={6}
              value={jsonText}
              onChange={(e) => setJsonText(e.target.value)}
              placeholder='{"@context": [...], "credentialSubject": {...}, "proof": {...}}'
              className="w-full px-3.5 py-2.5 text-xs font-mono bg-canvas border border-edge-strong rounded-md text-ink placeholder:text-ink-muted focus:border-accent"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setShowKeyField((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-muted hover:text-ink cursor-pointer"
            >
              <KeyRound className="w-3.5 h-3.5 text-gold" />
              <span>
                {showKeyField
                  ? "Hide custom Ed25519 public key"
                  : "Optional: Provide custom Ed25519 public key"}
              </span>
            </button>

            <button
              type="submit"
              disabled={verifying || !jsonText.trim()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-accent hover:bg-accent-hover text-accent-fg text-xs font-semibold cursor-pointer disabled:opacity-60"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>
                {verifying
                  ? locale === "hi"
                    ? "सत्यापित हो रहा है…"
                    : "Verifying…"
                  : locale === "hi"
                    ? "हस्ताक्षर सत्यापित करें"
                    : "Verify Signature"}
              </span>
            </button>
          </div>

          {showKeyField && (
            <div>
              <label
                htmlFor="offline-vc-pubkey"
                className="block text-xs font-semibold text-ink-secondary mb-1"
              >
                Ed25519 Public Key (PEM)
              </label>
              <textarea
                id="offline-vc-pubkey"
                rows={3}
                value={publicKeyPem}
                onChange={(e) => setPublicKeyPem(e.target.value)}
                placeholder="-----BEGIN PUBLIC KEY-----&#10;...&#10;-----END PUBLIC KEY-----"
                className="w-full px-3 py-2 text-xs font-mono bg-canvas border border-edge-strong rounded-md text-ink placeholder:text-ink-muted"
              />
            </div>
          )}
        </form>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 p-3 rounded-md bg-status-err-bg border border-status-err-border text-status-err-fg text-xs font-medium"
          >
            <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {verdict && (
          <div
            role="status"
            aria-live="polite"
            className={`rounded-md border p-4 space-y-3 ${
              verdict.status === "VALID"
                ? "bg-status-ok-bg border-status-ok-border"
                : verdict.status === "REVOKED"
                  ? "bg-status-warn-bg border-status-warn-border"
                  : "bg-status-err-bg border-status-err-border"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {verdict.status === "VALID" ? (
                  <CheckCircle2 className="w-5 h-5 text-status-ok-fg shrink-0" />
                ) : verdict.status === "REVOKED" ? (
                  <AlertTriangle className="w-5 h-5 text-status-warn-fg shrink-0" />
                ) : (
                  <ShieldAlert className="w-5 h-5 text-status-err-fg shrink-0" />
                )}
                <StatusBadge status={verdict.status} label={`CRYPTO: ${verdict.status}`} />
                {verdict.validity === "EXPIRING_SOON" && verdict.status === "VALID" && (
                  <StatusBadge status="EXPIRING_SOON" label="EXPIRING SOON" />
                )}
              </div>
              <span className="text-[11px] font-mono font-semibold text-ink-secondary">
                ALG: {verdict.algorithm}
              </span>
            </div>

            <p className="text-xs font-medium text-ink">{verdict.reason}</p>

            {subject && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-edge/70 text-xs">
                <div>
                  <p className="text-[11px] uppercase font-semibold text-ink-muted">Holder</p>
                  <p className="font-semibold text-ink mt-0.5">{subject.holderName}</p>
                  <p className="text-ink-muted">{subject.role}</p>
                </div>
                <div>
                  <p className="text-[11px] uppercase font-semibold text-ink-muted">Course</p>
                  <p className="font-semibold text-ink mt-0.5">{subject.courseTitle}</p>
                  {subject.competencyCodes?.length > 0 && (
                    <p className="text-accent font-mono mt-0.5">
                      {subject.competencyCodes.join(", ")}
                    </p>
                  )}
                </div>
                <div>
                  <p className="text-[11px] uppercase font-semibold text-ink-muted">
                    Score &amp; Validity
                  </p>
                  <p className="font-semibold text-ink tabular-nums mt-0.5">
                    {subject.score}% · Issued {formatDate(subject.issuedAt, locale)}
                  </p>
                  <p className="text-ink-muted tabular-nums">
                    {subject.validUntil
                      ? `Valid until ${formatDate(subject.validUntil, locale)}`
                      : "No expiry set"}
                  </p>
                </div>
              </div>
            )}

            {verdict.canonicalDigestSha256 && (
              <p className="text-[11px] font-mono text-ink-muted break-all pt-1">
                SHA-256: {verdict.canonicalDigestSha256}
              </p>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
