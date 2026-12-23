"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CloudRain,
  Globe,
  LogOut,
  Menu,
  ShieldCheck,
  X,
  Clock,
  LayoutDashboard,
} from "lucide-react";
import { DICT, type Locale } from "@/lib/i18n";

export interface HeaderUser {
  id: string;
  name: string;
  email: string;
  role: "TRAINEE" | "TRAINER" | "ADMIN";
  approvalStatus: "PENDING" | "APPROVED" | "REJECTED";
  division: string;
}

interface PortalHeaderProps {
  locale: Locale;
  user: HeaderUser | null;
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

export function PortalHeader({ locale, user }: PortalHeaderProps) {
  const router = useRouter();
  const dict = DICT[locale];
  const [mobileOpen, setMobileOpen] = useState(false);
  const [switchingLocale, setSwitchingLocale] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  async function toggleLocale() {
    const nextLocale: Locale = locale === "en" ? "hi" : "en";
    setSwitchingLocale(true);
    try {
      await fetch("/api/locale", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ locale: nextLocale }),
      });
      router.refresh();
    } finally {
      setSwitchingLocale(false);
    }
  }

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

  return (
    <header className="sticky top-0 z-40 w-full bg-white shadow-sm border-b border-[#dbe3ec]">
      {/* 4px Indian Tricolor Identity Strip */}
      <div className="tricolor-strip" aria-hidden="true" />

      {/* Top Utility Bar */}
      <div className="bg-[#0b2545] text-white text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-9 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 truncate">
            <span className="font-semibold tracking-wide">{dict.govIndia}</span>
            <span className="text-slate-400" aria-hidden="true">
              |
            </span>
            <span className="text-slate-200 truncate">{dict.moes}</span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <Link
              href="/verify"
              className="hidden sm:inline-flex items-center gap-1.5 text-cyan-200 hover:text-white transition-colors font-medium"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{dict.nav.verify}</span>
            </Link>
            <span className="hidden sm:inline text-slate-500" aria-hidden="true">
              |
            </span>
            <button
              type="button"
              onClick={toggleLocale}
              disabled={switchingLocale}
              className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-white/10 hover:bg-white/20 text-white font-semibold transition-colors cursor-pointer disabled:opacity-60"
              aria-label="Switch language between English and Hindi"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>{locale === "en" ? "हिंदी" : "EN"}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Navigation Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="h-16 flex items-center justify-between gap-4">
          {/* Emblem & Wordmark */}
          <Link href="/" className="flex items-center gap-3 shrink-0 group">
            <div className="w-10 h-10 rounded-lg bg-[#0b2545] flex items-center justify-center border border-[#0e7490]/50 shadow-xs group-hover:bg-[#133c6b] transition-colors">
              <CloudRain className="w-5 h-5 text-cyan-300" />
            </div>
            <div className="leading-tight">
              <div className="flex items-center gap-2">
                <span className="font-bold text-[#0b2545] text-base sm:text-lg tracking-tight">
                  {dict.portalTitle}
                </span>
                <span className="hidden md:inline-block text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#e0f2fe] text-[#0e7490] border border-[#bae6fd]">
                  {dict.sihBadge}
                </span>
              </div>
              <p className="text-[11px] font-medium text-slate-600">
                {dict.portalSubtitle} · {dict.imd}
              </p>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1" aria-label="Primary navigation">
            <Link
              href="/"
              className="px-3 py-2 text-sm font-medium text-slate-700 hover:text-[#0b2545] hover:bg-slate-100 rounded-md transition-colors"
            >
              {dict.nav.home}
            </Link>
            <Link
              href="/#notices"
              className="px-3 py-2 text-sm font-medium text-slate-700 hover:text-[#0b2545] hover:bg-slate-100 rounded-md transition-colors"
            >
              {dict.nav.notices}
            </Link>
            <Link
              href="/#courses"
              className="px-3 py-2 text-sm font-medium text-slate-700 hover:text-[#0b2545] hover:bg-slate-100 rounded-md transition-colors"
            >
              {dict.nav.courses}
            </Link>
            <Link
              href="/verify"
              className="px-3 py-2 text-sm font-medium text-slate-700 hover:text-[#0b2545] hover:bg-slate-100 rounded-md transition-colors"
            >
              {dict.nav.verify}
            </Link>

            <div className="h-6 w-px bg-slate-200 mx-2" aria-hidden="true" />

            {!user ? (
              <Link
                href="/login/trainer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#0b2545] hover:bg-[#133c6b] text-white text-sm font-semibold transition-colors"
              >
                {dict.nav.signIn}
              </Link>
            ) : isApproved ? (
              <div className="flex items-center gap-2">
                <Link
                  href={getWorkspaceHref(user.role)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#0e7490] hover:bg-[#0891b2] text-white text-sm font-semibold transition-colors"
                >
                  <LayoutDashboard className="w-4 h-4" />
                  <span>{dict.nav.openWorkspace}</span>
                </Link>
                <div className="flex items-center gap-2 px-2.5 py-1 rounded-md bg-slate-100 border border-slate-200">
                  <span className="text-xs font-semibold text-[#0b2545] max-w-[140px] truncate">
                    {user.name}
                  </span>
                  <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-[#0b2545] text-white">
                    {getRoleBadgeText(user.role, locale)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={loggingOut}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-semibold text-red-700 hover:bg-red-50 border border-red-200 transition-colors cursor-pointer disabled:opacity-60"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>{dict.nav.logout}</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  href="/pending-approval"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-amber-50 text-amber-800 border border-amber-300 text-xs font-semibold hover:bg-amber-100 transition-colors"
                >
                  <Clock className="w-3.5 h-3.5" />
                  <span>{dict.nav.approvalStatus}</span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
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
            className="lg:hidden inline-flex items-center justify-center p-2 rounded-md text-[#0b2545] hover:bg-slate-100 border border-slate-200"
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
            className="block px-3 py-2 rounded-md text-sm font-medium text-[#0b2545] hover:bg-slate-100"
          >
            {dict.nav.home}
          </Link>
          <Link
            href="/#notices"
            onClick={() => setMobileOpen(false)}
            className="block px-3 py-2 rounded-md text-sm font-medium text-[#0b2545] hover:bg-slate-100"
          >
            {dict.nav.notices}
          </Link>
          <Link
            href="/#courses"
            onClick={() => setMobileOpen(false)}
            className="block px-3 py-2 rounded-md text-sm font-medium text-[#0b2545] hover:bg-slate-100"
          >
            {dict.nav.courses}
          </Link>
          <Link
            href="/verify"
            onClick={() => setMobileOpen(false)}
            className="block px-3 py-2 rounded-md text-sm font-medium text-[#0b2545] hover:bg-slate-100"
          >
            {dict.nav.verify}
          </Link>

          <div className="pt-2 mt-2 border-t border-slate-200 space-y-2">
            {!user ? (
              <div className="grid grid-cols-1 gap-2">
                <Link
                  href="/login/trainee"
                  onClick={() => setMobileOpen(false)}
                  className="block text-center px-3 py-2 rounded-md bg-slate-100 text-[#0b2545] text-sm font-semibold"
                >
                  {dict.roles.traineeTitle}
                </Link>
                <Link
                  href="/login/trainer"
                  onClick={() => setMobileOpen(false)}
                  className="block text-center px-3 py-2 rounded-md bg-[#0b2545] text-white text-sm font-semibold"
                >
                  {dict.roles.trainerTitle}
                </Link>
                <Link
                  href="/login/admin"
                  onClick={() => setMobileOpen(false)}
                  className="block text-center px-3 py-2 rounded-md border border-slate-300 text-[#0b2545] text-sm font-semibold"
                >
                  {dict.roles.adminTitle}
                </Link>
              </div>
            ) : isApproved ? (
              <div className="space-y-2">
                <div className="px-3 py-2 rounded-md bg-slate-50 border border-slate-200 flex items-center justify-between">
                  <span className="text-sm font-semibold text-[#0b2545] truncate">{user.name}</span>
                  <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-[#0b2545] text-white">
                    {getRoleBadgeText(user.role, locale)}
                  </span>
                </div>
                <Link
                  href={getWorkspaceHref(user.role)}
                  onClick={() => setMobileOpen(false)}
                  className="block text-center px-3 py-2 rounded-md bg-[#0e7490] text-white text-sm font-semibold"
                >
                  {dict.nav.openWorkspace}
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={loggingOut}
                  className="w-full px-3 py-2 rounded-md border border-red-200 text-red-700 text-sm font-semibold hover:bg-red-50"
                >
                  {dict.nav.logout}
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                <Link
                  href="/pending-approval"
                  onClick={() => setMobileOpen(false)}
                  className="block text-center px-3 py-2 rounded-md bg-amber-50 border border-amber-300 text-amber-800 text-sm font-semibold"
                >
                  {dict.nav.approvalStatus}
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={loggingOut}
                  className="w-full px-3 py-2 rounded-md border border-red-200 text-red-700 text-sm font-semibold hover:bg-red-50"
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
