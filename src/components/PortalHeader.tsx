"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Clock,
  CloudRain,
  Globe,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  UserPlus,
  X,
} from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { DICT, type Locale } from "@/lib/i18n";

export interface HeaderUser {
  id: string;
  name: string;
  email: string;
  role: "TRAINEE" | "TRAINER" | "ADMIN";
  approvalStatus: "PENDING" | "APPROVED" | "REJECTED";
  division: string;
  employeeCode?: string | null;
}

interface PortalHeaderProps {
  user: HeaderUser | null;
  locale?: Locale;
}

function getWorkspaceHref(role: HeaderUser["role"]): string {
  if (role === "TRAINER") return "/trainer";
  if (role === "ADMIN") return "/admin";
  return "/trainee";
}

function getRoleBadgeText(role: HeaderUser["role"], locale: Locale): string {
  if (locale === "hi") {
    if (role === "TRAINER") return "प्रशिक्षक";
    if (role === "ADMIN") return "प्रशासक";
    return "प्रशिक्षु";
  }
  return role;
}

export function PortalHeader({ user }: PortalHeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { locale, toggleLocale, isSwitching } = useLanguage();
  const dict = DICT[locale];

  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      setMobileOpen(false);
      router.push("/");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  const isApproved = user?.approvalStatus === "APPROVED";

  function isActive(href: string): boolean {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  const navLinkClass = (href: string) =>
    `px-3 py-2 text-sm font-semibold rounded-md transition-colors ${
      isActive(href)
        ? "text-[#0c2d57] bg-[#e2e8f0]/70"
        : "text-slate-700 hover:text-[#0c2d57] hover:bg-slate-100"
    }`;

  return (
    <header className="sticky top-0 z-40 w-full bg-white border-b border-slate-200 shadow-xs">
      {/* 4px Indian Tricolor Identity Strip */}
      <div className="tricolor-strip" aria-hidden="true" />

      {/* Top Institutional Navy Bar */}
      <div className="bg-[#0c2d57] text-white text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-9 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-semibold tracking-wide shrink-0">{dict.govIndia}</span>
            <span className="text-slate-400" aria-hidden="true">
              |
            </span>
            <span className="text-slate-200 truncate">{dict.moes}</span>
            <span className="hidden md:inline-block ml-2 px-1.5 py-0.5 rounded bg-white/10 border border-white/20 text-[10px] font-bold tracking-wider text-orange-300 shrink-0">
              {dict.sihBadge}
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <Link
              href="/verify"
              className="hidden sm:inline-flex items-center gap-1.5 text-sky-200 hover:text-white transition-colors font-medium"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{dict.nav.verify}</span>
            </Link>
            <span className="hidden sm:inline text-slate-500" aria-hidden="true">
              |
            </span>
            <button
              type="button"
              data-testid="language-toggle"
              onClick={() => void toggleLocale()}
              disabled={isSwitching}
              className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-white/10 hover:bg-white/20 border border-white/20 text-white font-semibold transition-colors cursor-pointer disabled:opacity-60"
              aria-label="Switch language between English and Hindi"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>{locale === "en" ? "हिंदी" : "EN"}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main White Navigation Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="h-16 flex items-center justify-between gap-4">
          {/* Emblem & Wordmark */}
          <Link href="/" className="flex items-center gap-3 shrink-0 group">
            <div className="w-10 h-10 rounded-md bg-[#0c2d57] flex items-center justify-center border border-[#154c8a] group-hover:bg-[#154c8a] transition-colors">
              <CloudRain className="w-5 h-5 text-white" />
            </div>
            <div className="leading-tight">
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-[#0c2d57] text-base sm:text-lg tracking-tight">
                  {dict.portalTitle}
                </span>
                <span className="hidden sm:inline-block text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-slate-100 text-[#154c8a] border border-slate-200">
                  {dict.portalSubtitle}
                </span>
              </div>
              <p className="text-[11px] font-medium text-slate-600">{dict.imd}</p>
            </div>
          </Link>

          {/* Desktop Primary Nav */}
          <nav className="hidden lg:flex items-center gap-1" aria-label="Primary navigation">
            <Link href="/" className={navLinkClass("/")}>
              {dict.nav.home}
            </Link>
            <Link
              href="/#notices"
              className="px-3 py-2 text-sm font-semibold text-slate-700 hover:text-[#0c2d57] hover:bg-slate-100 rounded-md transition-colors"
            >
              {dict.nav.notices}
            </Link>
            <Link
              href="/#courses"
              className="px-3 py-2 text-sm font-semibold text-slate-700 hover:text-[#0c2d57] hover:bg-slate-100 rounded-md transition-colors"
            >
              {dict.nav.courses}
            </Link>
            <Link href="/verify" className={navLinkClass("/verify")}>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#15803d]" />
                {dict.nav.verify}
              </span>
            </Link>

            <div className="h-6 w-px bg-slate-200 mx-2" aria-hidden="true" />

            {!user ? (
              <div className="flex items-center gap-2">
                <Link
                  href="/login"
                  className="px-4 py-2 rounded-md border border-[#0c2d57] text-[#0c2d57] hover:bg-slate-100 text-sm font-semibold transition-colors"
                >
                  {dict.nav.signIn}
                </Link>
                <Link
                  href="/signup"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#ea580c] hover:bg-[#c2410c] text-white text-sm font-semibold transition-colors"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>{locale === "hi" ? "पंजीकरण" : "Register"}</span>
                </Link>
              </div>
            ) : isApproved ? (
              <div className="flex items-center gap-2">
                <Link
                  href={getWorkspaceHref(user.role)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#154c8a] hover:bg-[#0c2d57] text-white text-xs font-semibold transition-colors"
                >
                  <LayoutDashboard className="w-4 h-4" />
                  <span>{dict.nav.openWorkspace}</span>
                </Link>
                <div className="flex items-center gap-2 px-2.5 py-1 rounded-md bg-slate-50 border border-slate-200">
                  <span className="text-xs font-semibold text-[#0c2d57] max-w-[130px] truncate">
                    {user.name}
                  </span>
                  <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-[#15803d] text-white">
                    {getRoleBadgeText(user.role, locale)} · {user.approvalStatus}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  disabled={loggingOut}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-semibold text-red-700 hover:bg-red-50 border border-red-200 transition-colors cursor-pointer disabled:opacity-60"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>{dict.nav.logout}</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold uppercase px-2 py-1 rounded bg-amber-100 text-amber-900 border border-amber-300">
                  {getRoleBadgeText(user.role, locale)} · {user.approvalStatus}
                </span>
                <Link
                  href="/pending-approval"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#0c2d57] text-white text-xs font-semibold hover:bg-[#154c8a] transition-colors"
                >
                  <Clock className="w-3.5 h-3.5" />
                  <span>{dict.nav.approvalStatus}</span>
                </Link>
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  disabled={loggingOut}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-semibold text-red-700 hover:bg-red-50 border border-red-200 transition-colors cursor-pointer disabled:opacity-60"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>{dict.nav.logout}</span>
                </button>
              </div>
            )}
          </nav>

          {/* Mobile Drawer Trigger */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="lg:hidden inline-flex items-center justify-center p-2 rounded-md text-[#0c2d57] hover:bg-slate-100 border border-slate-200 cursor-pointer"
            aria-label={mobileOpen ? dict.nav.close : dict.nav.menu}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Responsive Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-2 shadow-md">
          <Link
            href="/"
            onClick={() => setMobileOpen(false)}
            className="block px-3 py-2 rounded-md text-sm font-semibold text-[#0c2d57] hover:bg-slate-100"
          >
            {dict.nav.home}
          </Link>
          <Link
            href="/#notices"
            onClick={() => setMobileOpen(false)}
            className="block px-3 py-2 rounded-md text-sm font-semibold text-[#0c2d57] hover:bg-slate-100"
          >
            {dict.nav.notices}
          </Link>
          <Link
            href="/#courses"
            onClick={() => setMobileOpen(false)}
            className="block px-3 py-2 rounded-md text-sm font-semibold text-[#0c2d57] hover:bg-slate-100"
          >
            {dict.nav.courses}
          </Link>
          <Link
            href="/verify"
            onClick={() => setMobileOpen(false)}
            className="flex items-center gap-2 px-3 py-2 rounded-md text-sm font-semibold text-[#15803d] bg-emerald-50 border border-emerald-200"
          >
            <ShieldCheck className="w-4 h-4" />
            {dict.nav.verify}
          </Link>

          <div className="pt-3 mt-2 border-t border-slate-200 space-y-2">
            {!user ? (
              <div className="grid grid-cols-2 gap-2">
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="text-center px-3 py-2 rounded-md border border-[#0c2d57] text-[#0c2d57] text-sm font-semibold"
                >
                  {dict.nav.signIn}
                </Link>
                <Link
                  href="/signup"
                  onClick={() => setMobileOpen(false)}
                  className="text-center px-3 py-2 rounded-md bg-[#ea580c] text-white text-sm font-semibold"
                >
                  {locale === "hi" ? "पंजीकरण" : "Register"}
                </Link>
              </div>
            ) : isApproved ? (
              <div className="space-y-2">
                <div className="px-3 py-2 rounded-md bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[#0c2d57] truncate">
                    {user.name}
                  </span>
                  <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-[#15803d] text-white shrink-0">
                    {getRoleBadgeText(user.role, locale)}
                  </span>
                </div>
                <Link
                  href={getWorkspaceHref(user.role)}
                  onClick={() => setMobileOpen(false)}
                  className="block text-center px-3 py-2 rounded-md bg-[#154c8a] text-white text-sm font-semibold"
                >
                  {dict.nav.openWorkspace}
                </Link>
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  disabled={loggingOut}
                  className="w-full px-3 py-2 rounded-md border border-red-200 text-red-700 text-sm font-semibold hover:bg-red-50 cursor-pointer"
                >
                  {dict.nav.logout}
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                <Link
                  href="/pending-approval"
                  onClick={() => setMobileOpen(false)}
                  className="block text-center px-3 py-2 rounded-md bg-amber-50 border border-amber-300 text-amber-900 text-sm font-semibold"
                >
                  {dict.nav.approvalStatus} ({user.approvalStatus})
                </Link>
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  disabled={loggingOut}
                  className="w-full px-3 py-2 rounded-md border border-red-200 text-red-700 text-sm font-semibold hover:bg-red-50 cursor-pointer"
                >
                  {dict.nav.logout}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
