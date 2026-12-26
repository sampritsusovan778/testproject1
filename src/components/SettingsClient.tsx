"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Globe, Monitor, ShieldCheck, User } from "lucide-react";
import { ThemeSwitcher } from "@/components/ui/ThemeSwitcher";
import { FontScaleControl } from "@/components/ui/FontScaleControl";
import { StatusBadge } from "@/components/ui/StatusBadge";
import type { Locale } from "@/lib/i18n";

interface SettingsClientProps {
  locale: Locale;
  user: {
    name: string;
    email: string;
    role: "TRAINEE" | "TRAINER" | "ADMIN";
    approvalStatus: "PENDING" | "APPROVED" | "REJECTED";
    division: string;
  } | null;
}

export function SettingsClient({ locale, user }: SettingsClientProps) {
  const router = useRouter();
  const [switching, setSwitching] = useState(false);

  async function setLocale(next: Locale) {
    if (next === locale) return;
    setSwitching(true);
    try {
      await fetch("/api/locale", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ locale: next }),
      });
      router.refresh();
    } finally {
      setSwitching(false);
    }
  }

  return (
    <main id="main-content" className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
      <div className="space-y-1">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gold">
          Preferences
        </p>
        <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-ink">
          {locale === "hi" ? "प्रोफ़ाइल और सेटिंग्स" : "Profile & Settings"}
        </h1>
        <p className="text-sm text-ink-secondary">
          {locale === "hi"
            ? "अपनी थीम (डार्क / लाइट / सिस्टम), भाषा और टेक्स्ट आकार अनुकूलित करें।"
            : "Customize your appearance theme, language, and reading comfort."}
        </p>
      </div>

      {/* Appearance & Reading Preferences */}
      <section className="card-surface rounded-md divide-y divide-edge">
        <div className="p-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Monitor className="w-5 h-5 text-accent mt-0.5" />
            <div>
              <h2 className="text-sm font-bold text-ink">Appearance Theme</h2>
              <p className="text-xs text-ink-muted mt-0.5">
                Choose Light, Dark (Midnight Academia), or match your operating system.
              </p>
            </div>
          </div>
          <ThemeSwitcher />
        </div>

        <div className="p-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Globe className="w-5 h-5 text-accent mt-0.5" />
            <div>
              <h2 className="text-sm font-bold text-ink">Portal Language</h2>
              <p className="text-xs text-ink-muted mt-0.5">
                Switches static labels and bilingual course content across VidyaSathi.
              </p>
            </div>
          </div>
          <div className="inline-flex rounded-md border border-edge bg-elevated p-0.5 gap-0.5">
            {(["en", "hi"] as const).map((code) => (
              <button
                key={code}
                type="button"
                disabled={switching}
                onClick={() => setLocale(code)}
                className={`px-3 py-1.5 rounded text-xs font-semibold cursor-pointer ${
                  locale === code
                    ? "bg-accent text-accent-fg"
                    : "text-ink-muted hover:text-ink"
                }`}
              >
                {code === "en" ? "English" : "हिंदी"}
              </button>
            ))}
          </div>
        </div>

        <div className="p-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-bold text-ink">Text Size (Accessibility)</h2>
            <p className="text-xs text-ink-muted mt-0.5">
              Adjust base reading size across all pages and study modules.
            </p>
          </div>
          <FontScaleControl />
        </div>
      </section>

      {/* Account Summary */}
      <section className="card-surface rounded-md p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-editorial text-xl font-semibold text-ink flex items-center gap-2">
            <User className="w-5 h-5 text-gold" />
            Institutional Account
          </h2>
          {user && <StatusBadge status={user.approvalStatus} />}
        </div>

        {!user ? (
          <div className="text-sm text-ink-secondary flex flex-wrap items-center justify-between gap-3">
            <span>Sign in to view your institutional profile and role permissions.</span>
            <Link
              href="/login"
              className="px-4 py-2 rounded-md bg-accent hover:bg-accent-hover text-accent-fg text-xs font-semibold"
            >
              Sign In
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm pt-2 border-t border-edge">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">Name</p>
              <p className="font-semibold text-ink mt-0.5">{user.name}</p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">Role</p>
              <p className="font-semibold text-ink mt-0.5">{user.role}</p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">Email</p>
              <p className="font-mono text-xs text-ink mt-0.5">{user.email}</p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">Division</p>
              <p className="font-semibold text-ink mt-0.5">{user.division}</p>
            </div>
            <div className="sm:col-span-2 pt-2 flex flex-wrap gap-3">
              <Link
                href={
                  user.approvalStatus !== "APPROVED"
                    ? "/pending-approval"
                    : user.role === "TRAINER"
                      ? "/trainer"
                      : user.role === "ADMIN"
                        ? "/admin"
                        : "/trainee"
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-accent hover:bg-accent-hover text-accent-fg text-xs font-semibold"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                Return to Workspace
              </Link>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
