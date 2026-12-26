"use client";

import Link from "next/link";
import { Printer, ShieldCheck } from "lucide-react";

interface CertificatePrintClientProps {
  code: string;
}

export function CertificatePrintClient({ code }: CertificatePrintClientProps) {
  return (
    <div className="print:hidden card-surface rounded-md px-4 py-3 flex flex-wrap items-center justify-between gap-3">
      <Link
        href="/trainee"
        className="text-xs font-semibold text-accent hover:underline"
      >
        ← Back to Dashboard
      </Link>
      <div className="flex items-center gap-2">
        <Link
          href={`/verify/${code}`}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-edge-strong bg-surface text-ink text-xs font-semibold hover:bg-elevated"
        >
          <ShieldCheck className="w-4 h-4 text-accent" />
          Public Verification Page
        </Link>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-accent hover:bg-accent-hover text-accent-fg text-xs font-semibold cursor-pointer"
        >
          <Printer className="w-4 h-4" />
          Print / Save PDF (A4)
        </button>
      </div>
    </div>
  );
}
