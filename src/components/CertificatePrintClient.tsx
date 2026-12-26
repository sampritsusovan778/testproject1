"use client";

import Link from "next/link";
import { Download, Printer, ShieldCheck } from "lucide-react";
import { StatusBadge } from "@/components/ui/StatusBadge";
import type { ValidityState } from "@/lib/vc-credentials";

interface CertificatePrintClientProps {
  code: string;
  validityStatus: ValidityState;
  validUntilLabel: string | null;
  daysRemaining: number | null;
  algorithm: string;
}

export function CertificatePrintClient({
  code,
  validityStatus,
  validUntilLabel,
  daysRemaining,
  algorithm,
}: CertificatePrintClientProps) {
  const badgeLabel =
    validityStatus === "REVOKED"
      ? "REVOKED"
      : validityStatus === "EXPIRED"
        ? "EXPIRED — RECERTIFY"
        : validityStatus === "EXPIRING_SOON"
          ? `EXPIRING IN ${daysRemaining ?? 0}D`
          : validUntilLabel
            ? `VALID UNTIL ${validUntilLabel}`
            : "VALID";

  return (
    <div className="print:hidden card-surface rounded-md px-4 py-3 flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <Link
          href="/trainee"
          className="text-xs font-semibold text-accent hover:underline"
        >
          ← Back to Dashboard
        </Link>
        <StatusBadge status={validityStatus} label={badgeLabel} />
        <span className="hidden sm:inline text-[11px] font-mono text-ink-muted">
          Signed ({algorithm})
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <a
          href={`/api/certificates/${encodeURIComponent(code)}?download=1`}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-edge-strong bg-surface text-ink text-xs font-semibold hover:bg-elevated transition-colors"
        >
          <Download className="w-4 h-4 text-accent" />
          Download Signed JSON
        </a>
        <Link
          href={`/verify/${code}`}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-edge-strong bg-surface text-ink text-xs font-semibold hover:bg-elevated transition-colors"
        >
          <ShieldCheck className="w-4 h-4 text-gold" />
          Public Verification
        </Link>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-accent hover:bg-accent-hover text-accent-fg text-xs font-semibold cursor-pointer transition-colors"
        >
          <Printer className="w-4 h-4" />
          Print / Save PDF (A4)
        </button>
      </div>
    </div>
  );
}
