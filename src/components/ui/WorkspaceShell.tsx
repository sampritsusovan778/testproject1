"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronRight,
  Globe,
  Home,
  LogOut,
  Menu,
  Search,
  Settings,
  ShieldCheck,
  X,
} from "lucide-react";
import { BrandMark } from "@/components/ui/BrandMark";
import { FontScaleControl } from "@/components/ui/FontScaleControl";
import { ThemeSwitcher } from "@/components/ui/ThemeSwitcher";
import type { Locale } from "@/lib/i18n";

export interface WorkspaceNavItem {
  key: string;
  label: string;
  icon: ReactNode;
  badge?: number | string;
}

interface WorkspaceShellProps {
  locale: Locale;
  roleLabel: string;
  roleAccentClass?: string;
  portalTitle: string;
  userName: string;
  userSubtitle: string;
  navItems: WorkspaceNavItem[];
  activeKey: string;
  onSelectKey: (key: string) => void;
  searchValue?: string;
  onSearchChange?: (val: string) => void;
  searchPlaceholder?: string;
  headerActions?: ReactNode;
  children: ReactNode;
}

export function WorkspaceShell({
  locale,
  roleLabel,
  roleAccentClass = "bg-accent-soft text-accent border border-status-ok-border",
  portalTitle,
  userName,
  userSubtitle,
  navItems,
  activeKey,
  onSelectKey,
  searchValue,
  onSearchChange,
  searchPlaceholder,
  headerActions,
  children,
}: WorkspaceShellProps) {
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [switchingLocale, setSwitchingLocale] = useState(false);

  const activeItem = navItems.find((n) => n.key === activeKey);

  async function toggleLocale() {
    setSwitchingLocale(true);
    try {
      await fetch("/api/locale", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ locale: locale === "en" ? "hi" : "en" }),
      });
      router.refresh();
    } finally {
      setSwitchingLocale(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink">
      {/* Unified Slim Workspace Topbar */}
      <header className="sticky top-0 z-40 bg-surface border-b border-edge">
        <div className="tricolor-strip" aria-hidden="true" />
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open workspace menu"
              className="lg:hidden p-2 rounded-md border border-edge text-ink hover:bg-elevated cursor-pointer shrink-0"
            >
              <Menu className="w-4 h-4" />
            </button>

            <Link href="/" className="flex items-center gap-2.5 shrink-0">
              <BrandMark size={32} />
              <span className="font-editorial text-lg font-semibold text-ink hidden sm:inline">
                VidyaSathi
              </span>
            </Link>

            <ChevronRight className="w-4 h-4 text-ink-muted hidden sm:inline shrink-0" />
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="font-semibold text-ink truncate">{portalTitle}</span>
              {activeItem && (
                <>
                  <ChevronRight className="w-4 h-4 text-ink-muted shrink-0 hidden md:inline" />
                  <span className="text-accent font-medium truncate hidden md:inline">
                    {activeItem.label}
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {onSearchChange && (
              <div className="relative hidden md:block w-56 xl:w-64">
                <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={searchValue ?? ""}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder={searchPlaceholder ?? "Search…"}
                  aria-label={searchPlaceholder ?? "Search workspace"}
                  className="w-full pl-9 pr-3 py-1.5 text-sm bg-canvas border border-edge rounded-md text-ink placeholder:text-ink-muted focus:border-accent"
                />
              </div>
            )}

            {headerActions}

            <div className="hidden sm:flex items-center gap-2 pl-2.5 border-l border-edge">
              <ThemeSwitcher compact />
              <FontScaleControl />
              <button
                type="button"
                disabled={switchingLocale}
                onClick={toggleLocale}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-elevated border border-edge hover:border-edge-strong text-ink text-xs font-semibold cursor-pointer disabled:opacity-60"
                aria-label="Switch language between English and Hindi"
              >
                <Globe className="w-3.5 h-3.5 text-accent" />
                <span>{locale === "en" ? "हिंदी" : "EN"}</span>
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-status-err-border text-status-err-fg hover:bg-status-err-bg text-xs font-semibold cursor-pointer"
                title="Sign out"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden xl:inline">{locale === "hi" ? "लॉग आउट" : "Sign Out"}</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Layout */}
      <div className="flex-1 flex w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 gap-6">
        {/* Desktop Sidebar */}
        <aside
          className="hidden lg:flex flex-col w-62 shrink-0 gap-4"
          aria-label="Workspace navigation"
        >
          <div className="card-surface rounded-md p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span
                className={`inline-flex items-center px-2 py-0.5 rounded-sm text-[11px] font-semibold uppercase tracking-wider ${roleAccentClass}`}
              >
                {roleLabel}
              </span>
              <Link
                href="/verify"
                className="text-xs font-semibold text-accent hover:underline inline-flex items-center gap-1"
                title="Public Certificate Verification"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                QR
              </Link>
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-ink truncate">{userName}</p>
              <p className="text-xs text-ink-muted truncate mt-0.5">{userSubtitle}</p>
            </div>
          </div>

          <nav className="card-surface rounded-md p-2 space-y-1">
            {navItems.map((item) => {
              const active = item.key === activeKey;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => onSelectKey(item.key)}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-md text-sm font-medium transition-colors cursor-pointer ${
                    active
                      ? "bg-accent text-accent-fg font-semibold"
                      : "text-ink-secondary hover:bg-elevated hover:text-ink"
                  }`}
                  aria-current={active ? "page" : undefined}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    {item.icon}
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.badge !== undefined && (
                    <span
                      className={`px-2 py-0.5 rounded-sm text-xs font-bold tabular-nums ${
                        active ? "bg-black/20 text-accent-fg" : "bg-elevated text-ink-muted"
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="card-surface rounded-md p-2 space-y-1">
            <Link
              href="/courses"
              className="flex items-center gap-2.5 px-3 py-2 rounded-md text-sm font-medium text-ink-secondary hover:bg-elevated hover:text-ink"
            >
              <Home className="w-4 h-4 text-accent" />
              <span>{locale === "hi" ? "पाठ्यक्रम खोजें" : "Course Catalog"}</span>
            </Link>
            <Link
              href="/settings"
              className="flex items-center gap-2.5 px-3 py-2 rounded-md text-sm font-medium text-ink-secondary hover:bg-elevated hover:text-ink"
            >
              <Settings className="w-4 h-4 text-accent" />
              <span>{locale === "hi" ? "सेटिंग्स व थीम" : "Profile & Settings"}</span>
            </Link>
          </div>
        </aside>

        {/* Main Content */}
        <main id="main-content" className="flex-1 min-w-0 space-y-6">
          {onSearchChange && (
            <div className="relative md:hidden">
              <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchValue ?? ""}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder={searchPlaceholder ?? "Search…"}
                aria-label={searchPlaceholder ?? "Search workspace"}
                className="w-full pl-9 pr-3 py-2.5 text-sm bg-surface border border-edge rounded-md text-ink"
              />
            </div>
          )}

          {/* Mobile Section Switcher */}
          <div className="flex lg:hidden overflow-x-auto gap-1.5 pb-1">
            {navItems.map((item) => {
              const active = item.key === activeKey;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => onSelectKey(item.key)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer border ${
                    active
                      ? "bg-accent text-accent-fg border-accent"
                      : "bg-surface border-edge text-ink-secondary"
                  }`}
                >
                  <span>{item.label}</span>
                  {item.badge !== undefined && (
                    <span className="opacity-85 tabular-nums">{item.badge}</span>
                  )}
                </button>
              );
            })}
          </div>

          {children}
        </main>
      </div>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 lg:hidden flex"
          onClick={() => setSidebarOpen(false)}
        >
          <div
            className="w-76 max-w-[85vw] h-full bg-surface text-ink border-r border-edge-strong flex flex-col p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-edge pb-3">
              <div>
                <span
                  className={`inline-flex px-2 py-0.5 rounded-sm text-[11px] font-semibold uppercase ${roleAccentClass}`}
                >
                  {roleLabel}
                </span>
                <p className="text-sm font-bold text-ink mt-1.5">{userName}</p>
              </div>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                aria-label="Close workspace menu"
                className="p-1.5 rounded-md hover:bg-elevated cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="space-y-1 flex-1 overflow-y-auto">
              {navItems.map((item) => {
                const active = item.key === activeKey;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      onSelectKey(item.key);
                      setSidebarOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-md text-sm font-medium cursor-pointer ${
                      active ? "bg-accent text-accent-fg font-semibold" : "text-ink-secondary hover:bg-elevated"
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      {item.icon}
                      <span>{item.label}</span>
                    </span>
                    {item.badge !== undefined && (
                      <span className="text-xs font-bold tabular-nums">{item.badge}</span>
                    )}
                  </button>
                );
              })}
            </nav>
            <div className="pt-3 border-t border-edge space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-ink-muted">Appearance</span>
                <ThemeSwitcher compact />
              </div>
              <Link
                href="/settings"
                onClick={() => setSidebarOpen(false)}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium text-ink-secondary hover:bg-elevated"
              >
                <Settings className="w-4 h-4 text-accent" />
                <span>Profile &amp; Settings</span>
              </Link>
              <button
                type="button"
                onClick={toggleLocale}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium text-ink-secondary hover:bg-elevated cursor-pointer"
              >
                <Globe className="w-4 h-4 text-accent" />
                <span>{locale === "en" ? "Switch to हिंदी" : "Switch to English"}</span>
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-md text-sm font-semibold text-status-err-fg hover:bg-status-err-bg cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>{locale === "hi" ? "लॉग आउट" : "Sign Out"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
