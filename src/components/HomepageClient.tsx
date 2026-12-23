"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  BookOpen,
  Building2,
  Clock,
  Compass,
  ExternalLink,
  FolderOpen,
  GraduationCap,
  Layers,
  Pin,
  Presentation,
  ShieldCheck,
  UserCheck,
  Users,
} from "lucide-react";
import type { NoticeCategory } from "@prisma/client";
import type { HomepagePayload } from "@/lib/homepage";
import type { HeaderUser } from "@/components/PortalHeader";
import { DICT, pickLocalized, type Locale } from "@/lib/i18n";
import { formatDate, formatDuration } from "@/lib/format";

interface HomepageClientProps {
  data: HomepagePayload;
  locale: Locale;
  user: HeaderUser | null;
}

type FilterCategory = "ALL" | NoticeCategory;

const CATEGORY_ORDER: FilterCategory[] = [
  "ALL",
  "ANNOUNCEMENT",
  "NOTIFICATION",
  "ACHIEVEMENT",
  "NEW_CONTENT",
];

function categoryStyle(cat: NoticeCategory): string {
  switch (cat) {
    case "ANNOUNCEMENT":
      return "bg-blue-50 text-blue-800 border-blue-200";
    case "NOTIFICATION":
      return "bg-amber-50 text-amber-800 border-amber-200";
    case "ACHIEVEMENT":
      return "bg-emerald-50 text-emerald-800 border-emerald-200";
    case "NEW_CONTENT":
      return "bg-cyan-50 text-cyan-800 border-cyan-200";
  }
}

export function HomepageClient({ data, locale, user }: HomepageClientProps) {
  const dict = DICT[locale];
  const [activeCategory, setActiveCategory] = useState<FilterCategory>("ALL");

  const filteredNotices =
    activeCategory === "ALL"
      ? data.notices
      : data.notices.filter((n) => n.category === activeCategory);

  const primaryCta = (() => {
    if (!user) {
      return {
        label: dict.hero.getStarted,
        href: "/login/trainer",
      };
    }
    if (user.approvalStatus !== "APPROVED") {
      return {
        label: dict.hero.checkApproval,
        href: "/pending-approval",
      };
    }
    if (user.role === "TRAINER") {
      return {
        label: dict.hero.openTrainer,
        href: "/trainer",
      };
    }
    if (user.role === "ADMIN") {
      return {
        label: dict.hero.openAdmin,
        href: "/admin",
      };
    }
    return {
      label: dict.hero.openTrainee,
      href: "/trainee",
    };
  })();

  const telemetryCards = [
    {
      label: dict.telemetry.publishedCourses,
      value: data.telemetry.publishedCourses,
      icon: BookOpen,
      accent: "border-t-[#0b2545]",
    },
    {
      label: dict.telemetry.coreCompetencies,
      value: data.telemetry.coreCompetencies,
      icon: Compass,
      accent: "border-t-[#0e7490]",
    },
    {
      label: dict.telemetry.approvedFaculty,
      value: data.telemetry.approvedFaculty,
      icon: Users,
      accent: "border-t-[#138808]",
    },
    {
      label: dict.telemetry.libraryResources,
      value: data.telemetry.libraryResources,
      icon: FolderOpen,
      accent: "border-t-[#ff9933]",
    },
  ];

  const lifecycleIcons = [UserCheck, Compass, Award, Building2];

  return (
    <main className="flex-1">
      {/* 1. HERO & WORKSPACE-AWARE BANNER */}
      <section className="bg-[#0b2545] text-white border-b border-slate-700/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-7 space-y-5">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded bg-white/10 border border-white/15 text-xs font-semibold text-cyan-200 tracking-wide">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>{dict.hero.eyebrow}</span>
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-[2.6rem] font-extrabold leading-tight tracking-tight text-white">
                {dict.hero.headline}
              </h1>

              <p className="text-sm sm:text-base text-slate-200 leading-relaxed max-w-2xl">
                {dict.hero.subhead}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  href={primaryCta.href}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-[#0e7490] hover:bg-[#0891b2] text-white text-sm font-semibold shadow-sm transition-colors"
                >
                  <span>{primaryCta.label}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/verify"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-white/10 hover:bg-white/20 text-white border border-white/25 text-sm font-semibold transition-colors"
                >
                  <ShieldCheck className="w-4 h-4 text-cyan-300" />
                  <span>{dict.hero.verifyCert}</span>
                </Link>
              </div>
            </div>

            {/* Live DB-Backed Telemetry Panel */}
            <div className="lg:col-span-5">
              <div className="bg-white/5 border border-white/15 rounded-lg p-5">
                <div className="flex items-center justify-between gap-2 mb-4">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-cyan-200">
                    {dict.telemetry.heading}
                  </h2>
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-200 border border-emerald-400/30">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                    LIVE DB
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {telemetryCards.map((item) => {
                    const Icon = item.icon;
                    return (
                      <div
                        key={item.label}
                        className={`bg-white text-[#0b2545] rounded-md p-4 border border-slate-200 border-t-4 ${item.accent}`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <Icon className="w-4 h-4 text-[#0e7490]" />
                        </div>
                        <p className="text-2xl sm:text-3xl font-extrabold tabular-nums">
                          {item.value}
                        </p>
                        <p className="text-[11px] font-semibold text-slate-600 mt-1 leading-snug">
                          {item.label}
                        </p>
                      </div>
                    );
                  })}
                </div>

                <p className="text-[11px] text-slate-300 mt-3">{dict.hero.liveDbNote}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. ROLE-SEPARATED PORTAL ENTRY CARDS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-6 relative z-10">
        <div className="bg-white rounded-lg border border-[#dbe3ec] shadow-sm p-6">
          <div className="mb-5">
            <h2 className="text-lg font-bold text-[#0b2545]">{dict.roles.heading}</h2>
            <p className="text-sm text-slate-600 mt-1">{dict.roles.subhead}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {/* Trainee Card */}
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-5 flex flex-col justify-between hover:border-[#0e7490] transition-colors">
              <div>
                <div className="w-9 h-9 rounded-md bg-sky-100 text-[#0e7490] flex items-center justify-center mb-3">
                  <GraduationCap className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-[#0b2545] text-base">{dict.roles.traineeTitle}</h3>
                <p className="text-xs text-slate-600 leading-relaxed mt-1.5">
                  {dict.roles.traineeDesc}
                </p>
              </div>
              <div className="flex items-center gap-2 mt-4 pt-3 border-t border-slate-200">
                <Link
                  href="/login/trainee"
                  className="flex-1 text-center px-3 py-2 rounded-md bg-[#0b2545] hover:bg-[#133c6b] text-white text-xs font-semibold transition-colors"
                >
                  {dict.roles.signInAction}
                </Link>
                <Link
                  href="/signup/trainee"
                  className="px-3 py-2 rounded-md border border-slate-300 bg-white hover:bg-slate-100 text-[#0b2545] text-xs font-semibold transition-colors"
                >
                  {dict.roles.registerAction}
                </Link>
              </div>
            </div>

            {/* Trainer Card */}
            <div className="rounded-lg border-2 border-[#0e7490]/50 bg-cyan-50/40 p-5 flex flex-col justify-between hover:border-[#0e7490] transition-colors">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="w-9 h-9 rounded-md bg-[#0e7490] text-white flex items-center justify-center">
                    <Presentation className="w-5 h-5" />
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-[#0e7490]/10 text-[#0e7490]">
                    Faculty Studio
                  </span>
                </div>
                <h3 className="font-bold text-[#0b2545] text-base">{dict.roles.trainerTitle}</h3>
                <p className="text-xs text-slate-600 leading-relaxed mt-1.5">
                  {dict.roles.trainerDesc}
                </p>
              </div>
              <div className="flex items-center gap-2 mt-4 pt-3 border-t border-[#0e7490]/20">
                <Link
                  href="/login/trainer"
                  className="flex-1 text-center px-3 py-2 rounded-md bg-[#0e7490] hover:bg-[#0891b2] text-white text-xs font-semibold transition-colors"
                >
                  {dict.roles.signInAction}
                </Link>
                <Link
                  href="/signup/trainer"
                  className="px-3 py-2 rounded-md border border-[#0e7490]/40 bg-white hover:bg-cyan-50 text-[#0b2545] text-xs font-semibold transition-colors"
                >
                  {dict.roles.registerAction}
                </Link>
              </div>
            </div>

            {/* Admin Card (No Self-Signup) */}
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-5 flex flex-col justify-between hover:border-[#0b2545] transition-colors">
              <div>
                <div className="w-9 h-9 rounded-md bg-[#0b2545] text-white flex items-center justify-center mb-3">
                  <Building2 className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-[#0b2545] text-base">{dict.roles.adminTitle}</h3>
                <p className="text-xs text-slate-600 leading-relaxed mt-1.5">
                  {dict.roles.adminDesc}
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-200 space-y-2">
                <Link
                  href="/login/admin"
                  className="block text-center px-3 py-2 rounded-md bg-[#0b2545] hover:bg-[#133c6b] text-white text-xs font-semibold transition-colors"
                >
                  {dict.roles.signInAction}
                </Link>
                <p className="text-[11px] text-center text-slate-500">
                  {dict.roles.adminNoSignup}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. LIVE NOTICE BULLETIN (CMS FEED) */}
      <section id="notices" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl font-bold text-[#0b2545]">{dict.notices.heading}</h2>
            <p className="text-sm text-slate-600 mt-1">{dict.notices.subhead}</p>
          </div>

          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Notice category filter">
            {CATEGORY_ORDER.map((cat) => {
              const isActive = activeCategory === cat;
              const label = cat === "ALL" ? dict.notices.all : dict.notices[cat];
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveCategory(cat)}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold border transition-colors cursor-pointer ${
                    isActive
                      ? "bg-[#0b2545] text-white border-[#0b2545]"
                      : "bg-white text-slate-700 border-slate-300 hover:bg-slate-100"
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        {filteredNotices.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-lg p-8 text-center text-sm text-slate-500">
            {dict.notices.empty}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredNotices.map((notice) => {
              const title = pickLocalized(locale, notice.titleEn, notice.titleHi);
              const body = pickLocalized(locale, notice.bodyEn, notice.bodyHi);
              const isExternal = notice.linkUrl?.startsWith("https://") ?? false;

              return (
                <article
                  key={notice.id}
                  className={`bg-white rounded-lg border p-5 flex flex-col justify-between transition-shadow hover:shadow-sm ${
                    notice.isPinned
                      ? "border-[#0e7490] ring-1 ring-[#0e7490]/20"
                      : "border-[#dbe3ec]"
                  }`}
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2 mb-2.5">
                      {notice.isPinned && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-[#0b2545] text-white">
                          <Pin className="w-3 h-3" />
                          {dict.notices.pinned}
                        </span>
                      )}
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border ${categoryStyle(
                          notice.category
                        )}`}
                      >
                        {dict.notices[notice.category]}
                      </span>
                      <span className="text-[11px] text-slate-500 ml-auto">
                        {formatDate(notice.createdAt, locale)}
                      </span>
                    </div>

                    <h3 className="text-base font-bold text-[#0b2545] leading-snug">{title}</h3>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed mt-2">
                      {body}
                    </p>
                  </div>

                  {notice.linkUrl && (
                    <div className="mt-4 pt-3 border-t border-slate-100">
                      {isExternal ? (
                        <a
                          href={notice.linkUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0e7490] hover:text-[#0b2545] transition-colors"
                        >
                          <span>{dict.notices.openLink}</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      ) : (
                        <Link
                          href={notice.linkUrl}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0e7490] hover:text-[#0b2545] transition-colors"
                        >
                          <span>{dict.notices.openLink}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* 4. FEATURED PUBLISHED IMD COURSES GRID */}
      <section id="courses" className="bg-white border-y border-[#dbe3ec] py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6">
            <div>
              <h2 className="text-2xl font-bold text-[#0b2545]">{dict.courses.heading}</h2>
              <p className="text-sm text-slate-600 mt-1">{dict.courses.subhead}</p>
            </div>
            <p className="text-[11px] font-medium text-slate-500">
              {dict.courses.publishedOnlyNote}
            </p>
          </div>

          {data.featuredCourses.length === 0 ? (
            <div className="border border-dashed border-slate-300 rounded-lg p-8 text-center text-sm text-slate-500">
              {dict.courses.empty}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {data.featuredCourses.map((course) => {
                const title = pickLocalized(locale, course.titleEn, course.titleHi);
                const desc = pickLocalized(locale, course.descriptionEn, course.descriptionHi);
                const compName = pickLocalized(
                  locale,
                  course.competency.nameEn,
                  course.competency.nameHi
                );

                return (
                  <article
                    key={course.id}
                    className="rounded-lg border border-[#dbe3ec] bg-[#f8fafc] p-5 flex flex-col justify-between hover:border-[#0e7490] transition-colors"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-3">
                        <span className="inline-block px-2 py-0.5 rounded bg-[#0b2545] text-white text-[10px] font-bold tracking-wider uppercase">
                          {course.competency.code}
                        </span>
                        <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded bg-slate-200/80 text-slate-700">
                          {course.difficulty}
                        </span>
                      </div>

                      <p className="text-[11px] font-semibold text-[#0e7490] mb-1.5">
                        {compName}
                      </p>
                      <h3 className="text-base font-bold text-[#0b2545] leading-snug">{title}</h3>
                      <p className="text-xs text-slate-600 leading-relaxed mt-2 line-clamp-3">
                        {desc}
                      </p>
                    </div>

                    <div className="mt-5 pt-3 border-t border-slate-200 space-y-2.5">
                      <div className="text-xs text-slate-700">
                        <span className="font-semibold text-[#0b2545]">
                          {dict.courses.faculty}:{" "}
                        </span>
                        <span>{course.trainer.name}</span>
                        <span className="block text-[11px] text-slate-500 mt-0.5 truncate">
                          {course.trainer.division}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-xs font-semibold text-[#0b2545]">
                        <span className="inline-flex items-center gap-1.5">
                          <Layers className="w-3.5 h-3.5 text-[#0e7490]" />
                          {course.moduleCount} {dict.courses.modules}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-[#0e7490]" />
                          {formatDuration(course.totalDurationMinutes, locale)}
                        </span>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* 5. 4-STEP CLOSED-LOOP CAPACITY LIFECYCLE */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-[#0b2545]">{dict.lifecycle.heading}</h2>
          <p className="text-sm text-slate-600 mt-1">{dict.lifecycle.subhead}</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {dict.lifecycle.steps.map((step, idx) => {
            const Icon = lifecycleIcons[idx] ?? ShieldCheck;
            return (
              <div
                key={step.num}
                className="bg-white rounded-lg border border-[#dbe3ec] p-5 relative"
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-extrabold tracking-widest px-2 py-0.5 rounded bg-[#e0f2fe] text-[#0e7490]">
                    {step.num}
                  </span>
                  <Icon className="w-4 h-4 text-[#0b2545]" />
                </div>
                <h3 className="text-sm font-bold text-[#0b2545]">{step.title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed mt-1.5">{step.desc}</p>
              </div>
            );
          })}
        </div>
      </section>
    </main>
  );
}
