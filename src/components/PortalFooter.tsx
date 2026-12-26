import Link from "next/link";
import { Mail, ShieldCheck } from "lucide-react";
import { BrandMark } from "@/components/ui/BrandMark";
import { DICT, type Locale } from "@/lib/i18n";

interface PortalFooterProps {
  locale: Locale;
}

export function PortalFooter({ locale }: PortalFooterProps) {
  const dict = DICT[locale];

  return (
    <footer className="mt-auto bg-inverse text-ink-inverse border-t border-edge-strong">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2 space-y-3">
            <div className="flex items-center gap-3">
              <BrandMark size={34} variant="light" />
              <div>
                <p className="font-editorial font-semibold text-lg leading-tight">
                  {dict.portalTitle} — {dict.portalSubtitle}
                </p>
                <p className="text-xs text-[#c9a44c]">
                  {dict.moes} · {dict.imd}
                </p>
              </div>
            </div>
            <p className="text-sm leading-relaxed opacity-80 max-w-xl">
              {dict.footer.attribution}
            </p>
            <p className="inline-flex items-center gap-2 text-xs text-[#c9a44c]">
              <Mail className="w-3.5 h-3.5" />
              <span>Nodal Helpdesk: capacity.moes@imd.gov.in</span>
            </p>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider mb-3 text-[#c9a44c]">
              {dict.footer.portalLinks}
            </h3>
            <ul className="space-y-2.5 text-sm opacity-85">
              <li>
                <Link href="/login/trainee" className="hover:opacity-100 hover:underline">
                  {dict.roles.traineeTitle}
                </Link>
              </li>
              <li>
                <Link href="/login/trainer" className="hover:opacity-100 hover:underline">
                  {dict.roles.trainerTitle}
                </Link>
              </li>
              <li>
                <Link href="/login/admin" className="hover:opacity-100 hover:underline">
                  {dict.roles.adminTitle}
                </Link>
              </li>
              <li>
                <Link href="/courses" className="hover:opacity-100 hover:underline">
                  {dict.nav.courses}
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider mb-3 text-[#c9a44c]">
              {dict.footer.verification}
            </h3>
            <ul className="space-y-2.5 text-sm opacity-85 mb-4">
              <li>
                <Link
                  href="/verify"
                  className="inline-flex items-center gap-1.5 text-[#c9a44c] hover:underline font-medium"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>{dict.nav.verify}</span>
                </Link>
              </li>
              <li>
                <Link href="/#notices" className="hover:opacity-100 hover:underline">
                  {dict.nav.notices}
                </Link>
              </li>
              <li>
                <Link href="/settings" className="hover:opacity-100 hover:underline">
                  {locale === "hi" ? "सेटिंग्स" : "Preferences"}
                </Link>
              </li>
            </ul>
            <p className="text-xs leading-relaxed opacity-70">
              {dict.footer.accessibilityText}
            </p>
          </div>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs opacity-70">
          <span>© 2026 {dict.footer.copyright}</span>
          <span>{dict.sihBadge} · GIGW &amp; WCAG AA Aligned</span>
        </div>
      </div>
    </footer>
  );
}
