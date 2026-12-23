import Link from "next/link";
import { CloudRain, ShieldCheck } from "lucide-react";
import { DICT, type Locale } from "@/lib/i18n";

interface PortalFooterProps {
  locale: Locale;
}

export function PortalFooter({ locale }: PortalFooterProps) {
  const dict = DICT[locale];

  return (
    <footer className="mt-auto bg-[#0b2545] text-slate-200 border-t-4 border-[#0e7490]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2 space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded bg-white/10 flex items-center justify-center border border-white/15">
                <CloudRain className="w-4 h-4 text-cyan-300" />
              </div>
              <div>
                <p className="font-bold text-white text-base leading-tight">
                  {dict.portalTitle} — {dict.portalSubtitle}
                </p>
                <p className="text-xs text-cyan-200">{dict.moes} · {dict.imd}</p>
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
                  className="inline-flex items-center gap-1.5 text-cyan-200 hover:text-white transition-colors font-medium"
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
            <h4 className="text-[11px] font-semibold text-white mb-1">
              {dict.footer.accessibility}
            </h4>
            <p className="text-[11px] leading-relaxed text-slate-400">
              {dict.footer.accessibilityText}
            </p>
          </div>
        </div>
      </div>

      <div className="bg-[#07192f] border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-slate-400">
          <span>© 2026 {dict.footer.copyright}</span>
          <span>{dict.sihBadge} · Institutional Prototype</span>
        </div>
      </div>
    </footer>
  );
}
