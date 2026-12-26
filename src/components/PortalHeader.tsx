"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Clock,
  Globe,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";
import { BrandMark } from "@/components/ui/BrandMark";
import { FontScaleControl } from "@/components/ui/FontScaleControl";
import { ThemeSwitcher } from "@/components/ui/ThemeSwitcher";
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
  const pathname = usePathname();
  const dict = DICT[locale];
  const [mobileOpen, setMobileOpen] = useState(false);
  const [switchingLocale, setSwitchingLocale] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [navQuery, setNavQuery] = useState("");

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

  function handleNavSearch(e: FormEvent) {
    e.preventDefault();
    const q = navQuery.trim();
    router.push(q ? `/courses?q=${encodeURIComponent(q)}` : "/courses");
  }

  const isApproved = user?.approvalStatus === "APPROVED";

  return (
    <header className="sticky top-0 z-40 w-full bg-surface border-b border-edge">
      <div className="tricolor-strip" aria-hidden="true" />

      {/* Top MoES / Accessibility Utility Bar */}
      <div className="bg-inverse text-ink-inverse text-xs border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 truncate">
            <span className="font-semibold tracking-wide">{dict.govIndia}</span>
            <span className="opacity-40" aria-hidden="true">|</span>
            <span className="opacity-85 truncate">{dict.moes}</span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <ThemeSwitcher compact variant="inverse" />
            <FontScaleControl variant="inverse" />
            <Link
              href="/verify"
              className="hidden sm:inline-flex items-center gap-1.5 text-gold hover:underline font-medium"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{locale === "hi" ? "सत्यापन" : "Verify QR"}</span>
            </Link>
            <button
              type="button"
              onClick={toggleLocale}
              disabled={switchingLocale}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-white/10 hover:bg-white/20 text-ink-inverse font-semibold transition-colors cursor-pointer disabled:opacity-60"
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
        <div className="h-18 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-3 shrink-0">
            <BrandMark size={38} />
            <div className="leading-tight">
              <div className="flex items-center gap-2">
                <span className="font-editorial font-semibold text-ink text-xl tracking-tight">
                  {dict.portalTitle}
                </span>
                <span className="hidden xl:inline-block text-[11px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-sm bg-gold-soft text-gold border border-gold-border">
                  {dict.sihBadge}
                </span>
              </div>
              <p className="text-xs text-ink-muted hidden sm:block">
                {dict.portalSubtitle} · {dict.imd}
              </p>
            </div>
          </Link>

          <form
            onSubmit={handleNavSearch}
            className="hidden md:flex flex-1 max-w-sm items-center relative"
            role="search"
          >
            <Search className="w-4 h-4 text-ink-muted absolute left-3 pointer-events-none" />
            <input
              type="search"
              value={navQuery}
              onChange={(e) => setNavQuery(e.target.value)}
              placeholder={
                locale === "hi"
                  ? "पाठ्यक्रम या दक्षता खोजें…"
                  : "Search courses, radar, cyclone…"
              }
              aria-label="Search courses"
              className="w-full pl-9 pr-3 py-2 text-sm rounded-md bg-canvas border border-edge text-ink placeholder:text-ink-muted focus:border-accent"
            />
          </form>

          <nav className="hidden lg:flex items-center gap-1 shrink-0" aria-label="Primary navigation">
            <Link
              href="/courses"
              aria-current={pathname?.startsWith("/courses") ? "page" : undefined}
              className={`px-3 py-2 text-sm font-medium rounded-md transition-colors ${
                pathname?.startsWith("/courses")
                  ? "bg-accent-soft text-accent font-semibold"
                  : "text-ink-secondary hover:text-ink hover:bg-elevated"
              }`}
            >
              {dict.nav.courses}
            </Link>
            <Link
              href="/#notices"
              className="px-3 py-2 text-sm font-medium text-ink-secondary hover:text-ink hover:bg-elevated rounded-md transition-colors"
            >
              {dict.nav.notices}
            </Link>
            <Link
              href="/verify"
              aria-current={pathname?.startsWith("/verify") ? "page" : undefined}
              className={`px-3 py-2 text-sm font-medium rounded-md transition-colors ${
                pathname?.startsWith("/verify")
                  ? "bg-accent-soft text-accent font-semibold"
                  : "text-ink-secondary hover:text-ink hover:bg-elevated"
              }`}
            >
              {locale === "hi" ? "सत्यापन" : "Verify"}
            </Link>

            <div className="h-6 w-px bg-edge mx-2" aria-hidden="true" />

            {!user ? (
              <div className="flex items-center gap-2">
                <Link
                  href="/login"
                  className="px-3.5 py-2 rounded-md text-sm font-semibold text-ink hover:bg-elevated transition-colors"
                >
                  {dict.nav.signIn}
                </Link>
                <Link
                  href="/signup"
                  className="px-4 py-2 rounded-md bg-accent hover:bg-accent-hover text-accent-fg text-sm font-semibold transition-colors"
                >
                  {locale === "hi" ? "पंजीकरण" : "Join"}
                </Link>
              </div>
            ) : isApproved ? (
              <div className="flex items-center gap-2">
                <Link
                  href={getWorkspaceHref(user.role)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-accent hover:bg-accent-hover text-accent-fg text-sm font-semibold transition-colors"
                >
                  <LayoutDashboard className="w-4 h-4" />
                  <span>{dict.nav.openWorkspace}</span>
                </Link>
                <span className="text-xs font-semibold px-2.5 py-1.5 rounded-md bg-elevated border border-edge text-ink">
                  {getRoleBadgeText(user.role, locale)}
                </span>
                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={loggingOut}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-semibold text-status-err-fg hover:bg-status-err-bg border border-status-err-border cursor-pointer disabled:opacity-60"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>{dict.nav.logout}</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  href="/pending-approval"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-status-warn-bg text-status-warn-fg border border-status-warn-border text-xs font-semibold"
                >
                  <Clock className="w-3.5 h-3.5" />
                  <span>{dict.nav.approvalStatus}</span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={loggingOut}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-semibold text-status-err-fg border border-status-err-border cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>{dict.nav.logout}</span>
                </button>
              </div>
            )}
          </nav>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="lg:hidden inline-flex items-center justify-center p-2 rounded-md text-ink hover:bg-elevated border border-edge cursor-pointer"
            aria-label={mobileOpen ? dict.nav.close : dict.nav.menu}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-edge bg-surface px-4 py-4 space-y-3">
          <form onSubmit={handleNavSearch} className="flex gap-2">
            <input
              type="search"
              value={navQuery}
              onChange={(e) => setNavQuery(e.target.value)}
              placeholder={locale === "hi" ? "पाठ्यक्रम खोजें…" : "Search courses…"}
              className="flex-1 px-3 py-2 text-sm bg-canvas border border-edge rounded-md text-ink"
            />
            <button
              type="submit"
              onClick={() => setMobileOpen(false)}
              className="px-4 py-2 rounded-md bg-accent text-accent-fg text-sm font-semibold"
            >
              Go
            </button>
          </form>

          <div className="space-y-1">
            {[
              { href: "/", label: dict.nav.home },
              { href: "/courses", label: dict.nav.courses },
              { href: "/#notices", label: dict.nav.notices },
              { href: "/verify", label: dict.nav.verify },
            ].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="block px-3 py-2 rounded-md text-sm font-medium text-ink hover:bg-elevated"
              >
                {item.label}
              </Link>
            ))}
          </div>

          <div className="pt-3 border-t border-edge space-y-2">
            {!user ? (
              <div className="grid grid-cols-2 gap-2">
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="text-center px-3 py-2 rounded-md border border-edge-strong text-ink text-sm font-semibold"
                >
                  {dict.nav.signIn}
                </Link>
                <Link
                  href="/signup"
                  onClick={() => setMobileOpen(false)}
                  className="text-center px-3 py-2 rounded-md bg-accent text-accent-fg text-sm font-semibold"
                >
                  {locale === "hi" ? "पंजीकरण" : "Join"}
                </Link>
              </div>
            ) : isApproved ? (
              <div className="space-y-2">
                <Link
                  href={getWorkspaceHref(user.role)}
                  onClick={() => setMobileOpen(false)}
                  className="block text-center px-3 py-2 rounded-md bg-accent text-accent-fg text-sm font-semibold"
                >
                  {dict.nav.openWorkspace}
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={loggingOut}
                  className="w-full px-3 py-2 rounded-md border border-status-err-border text-status-err-fg text-sm font-semibold cursor-pointer"
                >
                  {dict.nav.logout}
                </button>
              </div>
            ) : (
              <Link
                href="/pending-approval"
                onClick={() => setMobileOpen(false)}
                className="block text-center px-3 py-2 rounded-md bg-status-warn-bg border border-status-warn-border text-status-warn-fg text-sm font-semibold"
              >
                {dict.nav.approvalStatus}
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
