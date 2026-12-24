"use client";

import Link from "next/link";
import { Printer, ShieldCheck } from "lucide-react";

interface CertificatePrintClientProps {
  code: string;
}

export function CertificatePrintClient({ code }: CertificatePrintClientProps) {
  return (
    <div className="print:hidden flex flex-wrap items-center justify-between gap-3">
      <Link
        href="/trainee"
        className="text-xs font-semibold text-[#0e7490] hover:underline"
      >
        ← Back to Dashboard
      </Link>
      <div className="flex items-center gap-2">
        <Link
          href={`/verify/${code}`}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-slate-300 bg-white text-[#0b2545] text-xs font-semibold hover:bg-slate-50"
        >
          <ShieldCheck className="w-4 h-4 text-[#0e7490]" />
          Public Verification Page
        </Link>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#0b2545] hover:bg-[#133c6b] text-white text-xs font-semibold cursor-pointer"
        >
          <Printer className="w-4 h-4" />
          Print / Save as PDF
        </button>
      </div>
    </div>
  );
}
