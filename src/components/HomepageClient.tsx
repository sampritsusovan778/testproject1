"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Building2,
  ChevronDown,
  Clock,
  GraduationCap,
  LayoutDashboard,
  Presentation,
  ShieldCheck,
} from "lucide-react";
import type { HeaderUser } from "@/components/PortalHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { DICT, type Locale } from "@/lib/i18n";

interface HomepageClientProps {
  locale: Locale;
  user: HeaderUser | null;
}

function workspaceForRole(role: HeaderUser["role"]): string {
  if (role === "TRAINER") return "/trainer";
  if (role === "ADMIN") return "/admin";
  return "/trainee";
}

export function HomepageClient({ locale, user }: HomepageClientProps) {
  const router = useRouter();
  const dict = DICT[locale];
  const [verifyOpen, setVerifyOpen] = useState(false);
  const [certCode, setCertCode] = useState("");

  function handleVerifySubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = certCode.trim().toUpperCase();
    router.push(trimmed ? `/verify/${encodeURIComponent(trimmed)}` : "/verify");
  }

  const isApproved = user?.approvalStatus === "APPROVED";

  const portals = [
    {
      role: "TRAINEE" as const,
      badge: "LMS",
      icon: GraduationCap,
      title: locale === "hi" ? "प्रशिक्षु पोर्टल" : "Trainee Portal",
      desc: dict.roles.traineeDesc,
      loginHref: "/login/trainee",
      signupHref: "/signup/trainee",
    },
    {
      role: "TRAINER" as const,
      badge: "FACULTY",
      icon: Presentation,
      title: dict.roles.trainerTitle,
      desc: dict.roles.trainerDesc,
      loginHref: "/login/trainer",
      signupHref: "/signup/trainer",
    },
    {
      role: "ADMIN" as const,
      badge: "NODAL",
      icon: Building2,
      title: dict.roles.adminTitle,
      desc: dict.roles.adminDesc,
      loginHref: "/login/admin",
      signupHref: null,
    },
  ];

  return (
    <main
      id="main-content"
      className="flex-1 flex flex-col justify-center bg-canvas px-4 sm:px-6 lg:px-8 py-12 sm:py-16"
    >
      <div className="max-w-5xl w-full mx-auto space-y-8">
        {/* Centered Institutional Heading */}
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-sm bg-gold-soft border border-gold-border text-xs font-semibold text-gold uppercase tracking-wider">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>{dict.hero.eyebrow}</span>
          </div>

          <h1 className="font-editorial text-3xl sm:text-5xl font-semibold tracking-tight leading-[1.14] text-ink">
            {dict.portalTitle}{" "}
            <span className="text-ink-muted font-normal">—</span>{" "}
            {dict.portalSubtitle}
          </h1>

          <p className="text-sm sm:text-base text-ink-secondary leading-relaxed">
            {locale === "hi"
              ? "जारी रखने के लिए अपना निर्धारित संस्थागत पोर्टल चुनें। सभी पाठ्यक्रम, संसाधन, सूचनाएँ और दक्षता उपकरण आपके लॉग-इन कार्यक्षेत्र में उपलब्ध हैं।"
              : "Select your designated institutional portal to continue. Courses, library resources, notices, and competency tools live inside each authenticated workspace."}
          </p>
        </div>

        {/* Active Session Continue CTA */}
        {user && (
          <div className="card-surface rounded-md px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-l-4 border-l-accent">
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                  {locale === "hi" ? "वर्तमान सत्र" : "Signed in as"}
                </span>
                <StatusBadge status={user.approvalStatus} />
                <span className="text-xs font-semibold px-2 py-0.5 rounded-sm bg-elevated border border-edge text-ink-secondary">
                  {user.role}
                </span>
              </div>
              <p className="text-sm font-semibold text-ink truncate">
                {user.name}{" "}
                <span className="font-normal text-ink-muted">· {user.division}</span>
              </p>
            </div>

            {isApproved ? (
              <Link
                href={workspaceForRole(user.role)}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-md bg-accent hover:bg-accent-hover text-accent-fg text-sm font-semibold transition-colors shrink-0"
              >
                <LayoutDashboard className="w-4 h-4" />
                <span>
                  {locale === "hi" ? "अपने पोर्टल पर जाएँ" : "Continue to Your Portal"}
                </span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <Link
                href="/pending-approval"
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-md bg-status-warn-bg border border-status-warn-border text-status-warn-fg text-sm font-semibold transition-colors shrink-0"
              >
                <Clock className="w-4 h-4" />
                <span>{dict.hero.checkApproval}</span>
              </Link>
            )}
          </div>
        )}

        {/* 3 Equal-Weight Portal Cards */}
        <section
          aria-label={locale === "hi" ? "संस्थागत पोर्टल" : "Institutional portals"}
          className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch"
        >
          {portals.map((p) => {
            const Icon = p.icon;
            return (
              <article
                key={p.role}
                className="card-surface card-interactive rounded-md border-t-2 border-t-gold p-6 flex flex-col justify-between gap-6"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="w-11 h-11 rounded-md bg-accent-soft border border-status-ok-border text-accent flex items-center justify-center">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-[11px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-sm bg-elevated text-ink-secondary border border-edge">
                      {p.badge}
                    </span>
                  </div>

                  <div>
                    <h2 className="font-editorial text-2xl font-semibold text-ink leading-snug">
                      {p.title}
                    </h2>
                    <p className="text-sm text-ink-secondary leading-relaxed mt-2">
                      {p.desc}
                    </p>
                  </div>
                </div>

                <div className="pt-4 border-t border-edge space-y-2.5">
                  <Link
                    href={p.loginHref}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-accent hover:bg-accent-hover text-accent-fg text-sm font-semibold transition-colors"
                  >
                    <span>{dict.roles.signInAction}</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>

                  {p.signupHref ? (
                    <Link
                      href={p.signupHref}
                      className="block w-full text-center px-4 py-2 rounded-md border border-edge-strong bg-surface hover:bg-elevated text-ink text-sm font-semibold transition-colors"
                    >
                      {dict.roles.registerAction}
                    </Link>
                  ) : (
                    <p className="text-xs text-center text-ink-muted py-2">
                      {locale === "hi"
                        ? "नोडल प्रशासक द्वारा प्रावधानित"
                        : "Provisioned by Nodal Admin"}
                    </p>
                  )}
                </div>
              </article>
            );
          })}
        </section>

        {/* Subtle Secondary Certificate Verification Bar */}
        <section
          aria-label={locale === "hi" ? "प्रमाणपत्र सत्यापन" : "Certificate verification"}
          className="card-surface rounded-md px-5 py-3.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setVerifyOpen((prev) => !prev)}
              aria-expanded={verifyOpen}
              className="inline-flex items-center gap-2 text-sm font-semibold text-ink hover:text-accent transition-colors cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4 text-gold shrink-0" />
              <span>
                {locale === "hi"
                  ? "आईडी द्वारा प्रमाणपत्र सत्यापित करें"
                  : "Verify Certificate by ID"}
              </span>
              <ChevronDown
                className={`w-4 h-4 text-ink-muted transition-transform ${
                  verifyOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            <Link
              href="/verify"
              className="text-xs font-semibold text-accent hover:underline"
            >
              {locale === "hi" ? "सार्वजनिक सत्यापन पृष्ठ खोलें →" : "Open /verify →"}
            </Link>
          </div>

          {verifyOpen && (
            <form
              onSubmit={handleVerifySubmit}
              className="mt-3 pt-3 border-t border-edge flex flex-col sm:flex-row gap-2.5"
            >
              <input
                type="text"
                value={certCode}
                onChange={(e) => setCertCode(e.target.value)}
                placeholder="IMD-CERT-2026-8421"
                aria-label={locale === "hi" ? "प्रमाणपत्र आईडी" : "Certificate ID"}
                className="flex-1 px-3.5 py-2 text-sm font-mono uppercase rounded-md bg-canvas border border-edge-strong text-ink placeholder:text-ink-muted focus:border-accent"
              />
              <button
                type="submit"
                className="px-5 py-2 rounded-md bg-inverse text-ink-inverse hover:opacity-90 text-sm font-semibold cursor-pointer transition-opacity shrink-0"
              >
                {locale === "hi" ? "सत्यापित करें" : "Verify ID"}
              </button>
            </form>
          )}
        </section>
      </div>
    </main>
  );
}
