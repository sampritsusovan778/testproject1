"use client";

import Link from "next/link";
import { CloudRain, ShieldCheck } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { DICT, type Locale } from "@/lib/i18n";

interface PortalFooterProps {
  locale?: Locale;
}

export function PortalFooter(_props: PortalFooterProps) {
  const { locale } = useLanguage();
  const dict = DICT[locale];

  return (
    <footer className="mt-auto bg-[#0c2d57] text-slate-200">
      <div className="tricolor-strip" aria-hidden="true" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2 space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-md bg-white/10 flex items-center justify-center border border-white/20">
                <CloudRain className="w-5 h-5 text-white" />
              </div>
              <div>
                <p className="font-extrabold text-white text-base leading-tight">
                  {dict.portalTitle} — {dict.portalSubtitle}
                </p>
                <p className="text-xs text-sky-200">
                  {dict.moes} · {dict.imd}
                </p>
              </div>
            </div>
            <p className="text-xs leading-relaxed text-slate-300 max-w-xl">
              {dict.footer.attribution}
            </p>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-white mb-3">
              {dict.footer.portalLinks}
            </h3>
            <ul className="space-y-2 text-xs text-slate-300">
              <li>
                <Link href="/login" className="hover:text-white transition-colors">
                  {dict.nav.signIn} Hub (/login)
                </Link>
              </li>
              <li>
                <Link href="/signup" className="hover:text-white transition-colors">
                  {locale === "hi" ? "पंजीकरण हब" : "Register Hub"} (/signup)
                </Link>
              </li>
              <li>
                <Link href="/login/trainee" className="hover:text-white transition-colors">
                  {dict.roles.traineeTitle}
                </Link>
              </li>
              <li>
                <Link href="/login/trainer" className="hover:text-white transition-colors">
                  {dict.roles.trainerTitle}
                </Link>
              </li>
              <li>
                <Link href="/login/admin" className="hover:text-white transition-colors">
                  {dict.roles.adminTitle}
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-white mb-3">
              {dict.footer.verification}
            </h3>
            <ul className="space-y-2 text-xs text-slate-300 mb-4">
              <li>
                <Link
                  href="/verify"
                  className="inline-flex items-center gap-1.5 text-emerald-300 hover:text-white transition-colors font-semibold"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>{dict.nav.verify}</span>
                </Link>
              </li>
              <li>
                <Link href="/#notices" className="hover:text-white transition-colors">
                  {dict.nav.notices}
                </Link>
              </li>
              <li>
                <Link href="/#courses" className="hover:text-white transition-colors">
                  {dict.nav.courses}
                </Link>
              </li>
            </ul>
            <p className="text-[11px] leading-relaxed text-slate-400">
              {dict.footer.accessibilityText}
            </p>
          </div>
        </div>
      </div>

      <div className="bg-[#081e3a] border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-slate-400">
          <span>© 2026 {dict.footer.copyright}</span>
          <span>{dict.sihBadge} · Institutional Platform</span>
        </div>
      </div>
    </footer>
  );
}
