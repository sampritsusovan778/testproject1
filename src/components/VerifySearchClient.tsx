"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Search, ShieldCheck } from "lucide-react";
import type { Locale } from "@/lib/i18n";

interface VerifySearchClientProps {
  initialCode?: string;
  locale: Locale;
}

export function VerifySearchClient({ initialCode = "", locale }: VerifySearchClientProps) {
  const router = useRouter();
  const [code, setCode] = useState(initialCode);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const cleaned = code.trim().toUpperCase();
    if (!cleaned) return;
    router.push(`/verify/${encodeURIComponent(cleaned)}`);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="IMD-CERT-2026-8421"
            className="w-full pl-9 pr-3 py-2.5 text-sm font-mono uppercase bg-canvas border border-edge-strong rounded-md text-ink placeholder:text-ink-muted focus:border-accent"
            aria-label="Certificate Verification Code"
          />
        </div>
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-md bg-accent hover:bg-accent-hover text-accent-fg text-sm font-semibold cursor-pointer"
        >
          <ShieldCheck className="w-4 h-4" />
          <span>{locale === "hi" ? "सत्यापित करें" : "Verify Now"}</span>
        </button>
      </div>
      <div className="flex items-center gap-2 text-xs text-ink-muted">
        <span>{locale === "hi" ? "नमूना कोड:" : "Sample valid ID:"}</span>
        <button
          type="button"
          onClick={() => router.push("/verify/IMD-CERT-2026-8421")}
          className="font-mono font-semibold text-accent hover:underline cursor-pointer"
        >
          IMD-CERT-2026-8421
        </button>
      </div>
    </form>
  );
}
