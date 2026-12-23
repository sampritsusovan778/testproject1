"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  Bell,
  BookOpen,
  Building2,
  Clock,
  Compass,
  ExternalLink,
  FolderOpen,
  GraduationCap,
  Layers,
  Megaphone,
  Pin,
  Presentation,
  ShieldCheck,
  Sparkles,
  Trophy,
  UserCheck,
  Users,
} from "lucide-react";
import type { NoticeCategory } from "@prisma/client";
import type { HomepagePayload } from "@/lib/homepage";
import type { HeaderUser } from "@/components/PortalHeader";
import { useLanguage } from "@/components/LanguageProvider";
import { DICT, pickLocalized, type Locale } from "@/lib/i18n";
import { formatDate } from "@/lib/format";

interface HomepageClientProps {
  data: HomepagePayload;
  locale?: Locale;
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

function categoryMeta(cat: NoticeCategory): {
  classes: string;
  icon: typeof Megaphone;
} {
  switch (cat) {
    case "ANNOUNCEMENT":
      return {
        classes: "bg-blue-50 text-[#154c8a] border-blue-200",
        icon: Megaphone,
      };
    case "NOTIFICATION":
      return {
        classes: "bg-orange-50 text-[#ea580c] border-orange-200",
        icon: Bell,
      };
    case "ACHIEVEMENT":
      return {
        classes: "bg-emerald-50 text-[#15803d] border-emerald-200",
        icon: Trophy,
      };
    case "NEW_CONTENT":
      return {
        classes: "bg-slate-100 text-[#0c2d57] border-slate-300",
        icon: Sparkles,
      };
  }
}

function formatHours(minutes: number, locale: Locale): string {
  const hrs = minutes / 60;
  const formatted = hrs >= 1 ? `${hrs.toFixed(1).replace(/\.0$/, "")}` : `${minutes}`;
  if (hrs >= 1) return locale === "hi" ? `${formatted} घं` : `${formatted} hrs`;
  return locale === "hi" ? `${formatted} मि` : `${formatted} min`;
}

export function HomepageClient({ data, user }: HomepageClientProps) {
  const { locale } = useLanguage();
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
        href: "/login",
      };
    }
    if (user.approvalStatus !== "APPROVED") {
      return {
        label: dict.hero.checkApproval,
        href: "/pending-approval",
      };
    }
    if (user.role === "TRAINER") return { label: dict.hero.openTrainer, href: "/trainer" };
    if (user.role === "ADMIN") return { label: dict.hero.openAdmin, href: "/admin" };
    return { label: dict.hero.openTrainee, href: "/trainee" };
  })();

  const telemetryCards = [
    {
      label: dict.telemetry.publishedCourses,
      value: data.telemetry.publishedCourses,
      icon: BookOpen,
    },
    {
      label: dict.telemetry.coreCompetencies,
      value: data.telemetry.coreCompetencies,
      icon: Compass,
    },
    {
      label: dict.telemetry.approvedFaculty,
      value: data.telemetry.approvedFaculty,
      icon: Users,
    },
    {
      label: dict.telemetry.libraryResources,
      value: data.telemetry.libraryResources,
      icon: FolderOpen,
    },
  ];

  const lifecycleIcons = [UserCheck, Compass, Award, Building2];

  return (
    <main className="flex-1 bg-[#f8fafc]">
      {/* 1. GRADIENT MISSION HERO + 2x2 GLASS LIVE DB TELEMETRY */}
      <section className="bg-gradient-to-br from-[#0c2d57] via-[#133e75] to-[#1a5296] text-white border-b border-[#081e3a]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-5">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded bg-white/10 border border-white/20 text-xs font-semibold text-sky-100 tracking-wide">
                <ShieldCheck className="w-3.5 h-3.5 text-orange-300" />
                <span>{dict.hero.eyebrow}</span>
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-[2.65rem] font-extrabold leading-tight tracking-tight text-white">
                {dict.hero.headline}
              </h1>

              <p className="text-sm sm:text-base text-slate-100/90 leading-relaxed max-w-2xl">
                {dict.hero.subhead}
              </p>

              {/* Primary Workspace-Aware CTA */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href={primaryCta.href}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-[#ea580c] hover:bg-[#c2410c] text-white text-sm font-bold transition-colors shadow-sm"
                >
                  <span>{primaryCta.label}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/verify"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-white/10 hover:bg-white/20 text-white border border-white/25 text-sm font-semibold transition-colors"
                >
                  <ShieldCheck className="w-4 h-4 text-emerald-300" />
                  <span>{dict.hero.verifyCert}</span>
                </Link>
              </div>

              {/* Inline Direct Portals Quick-Launch Pills */}
              <div className="pt-2 flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-sky-200 mr-1">
                  {locale === "hi" ? "सीधे पोर्टल:" : "Direct Portals:"}
                </span>
                <Link
                  href="/login/trainee"
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-semibold text-white transition-colors"
                >
                  <GraduationCap className="w-3.5 h-3.5 text-sky-200" />
                  {locale === "hi" ? "प्रशिक्षु" : "Trainee"}
                </Link>
                <Link
                  href="/login/trainer"
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#ea580c]/25 hover:bg-[#ea580c]/40 border border-orange-300/40 text-xs font-semibold text-white transition-colors"
                >
                  <Presentation className="w-3.5 h-3.5 text-orange-200" />
                  {locale === "hi" ? "प्रशिक्षक" : "Trainer"}
                </Link>
                <Link
                  href="/login/admin"
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-900/40 hover:bg-slate-900/60 border border-white/20 text-xs font-semibold text-slate-100 transition-colors"
                >
                  <Building2 className="w-3.5 h-3.5 text-slate-300" />
                  {locale === "hi" ? "प्रशासक" : "Admin"}
                </Link>
              </div>
            </div>

            {/* 2x2 Translucent Glass Live DB Telemetry Panel */}
            <div className="lg:col-span-5">
              <div className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-lg p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-sky-100">
                    {dict.telemetry.heading}
                  </h2>
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-[#15803d]/80 text-white border border-emerald-300/40">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-200" />
                    LIVE DB
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {telemetryCards.map((item) => {
                    const Icon = item.icon;
                    return (
                      <div
                        key={item.label}
                        className="rounded-md bg-white/10 border border-white/20 p-4 backdrop-blur-xs"
                      >
                        <Icon className="w-4 h-4 text-orange-300 mb-2" />
                        <p className="text-3xl font-extrabold text-white tabular-nums leading-none">
                          {item.value}
                        </p>
                        <p className="text-[11px] font-semibold text-sky-100/90 mt-1.5 leading-snug">
                          {item.label}
                        </p>
                      </div>
                    );
                  })}
                </div>

                <p className="text-[11px] text-sky-100/80">{dict.hero.liveDbNote}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. MoES/IMD LIVE NOTICE BULLETIN (3-COLUMN GRID) */}
      <section id="notices" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#ea580c]">
              {locale === "hi" ? "आधिकारिक CMS फ़ीड" : "Official CMS Feed"}
            </p>
            <h2 className="text-2xl font-extrabold text-[#0c2d57] mt-0.5">
              {dict.notices.heading}
            </h2>
            <p className="text-sm text-slate-600 mt-1">{dict.notices.subhead}</p>
          </div>

          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Notice filter">
            {CATEGORY_ORDER.map((cat) => {
              const active = activeCategory === cat;
              const label = cat === "ALL" ? dict.notices.all : dict.notices[cat];
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveCategory(cat)}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold border transition-colors cursor-pointer ${
                    active
                      ? "bg-[#0c2d57] text-white border-[#0c2d57]"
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
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredNotices.map((notice) => {
              const meta = categoryMeta(notice.category);
              const CatIcon = meta.icon;
              const title = pickLocalized(locale, notice.titleEn, notice.titleHi);
              const body = pickLocalized(locale, notice.bodyEn, notice.bodyHi);
              const isExternal = notice.linkUrl?.startsWith("https://") ?? false;

              return (
                <article
                  key={notice.id}
                  className={`bg-white rounded-lg border p-5 flex flex-col justify-between transition-colors ${
                    notice.isPinned
                      ? "border-[#ea580c] ring-1 ring-[#ea580c]/20"
                      : "border-slate-200 hover:border-[#154c8a]"
                  }`}
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2 mb-3">
                      {notice.isPinned && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#0c2d57] text-white text-[10px] font-bold uppercase tracking-wider">
                          <Pin className="w-3 h-3 text-orange-300" />
                          {dict.notices.pinned}
                        </span>
                      )}
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border ${meta.classes}`}
                      >
                        <CatIcon className="w-3 h-3" />
                        {dict.notices[notice.category]}
                      </span>
                    </div>

                    <h3 className="text-sm font-bold text-[#0c2d57] leading-snug">{title}</h3>
                    <p className="text-xs text-slate-600 leading-relaxed mt-2 line-clamp-4">
                      {body}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    <span className="text-[11px] font-medium text-slate-500 tabular-nums">
                      {formatDate(notice.createdAt, locale)}
                    </span>
                    {notice.linkUrl &&
                      (isExternal ? (
                        <a
                          href={notice.linkUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#154c8a] hover:text-[#0c2d57]"
                        >
                          <span>{dict.notices.openLink}</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      ) : (
                        <Link
                          href={notice.linkUrl}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#154c8a] hover:text-[#0c2d57]"
                        >
                          <span>{dict.notices.openLink}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      ))}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* 3. FEATURED PUBLISHED IMD COURSES (3-COLUMN GRID) */}
      <section id="courses" className="bg-white border-y border-slate-200 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#15803d]">
                {locale === "hi" ? "प्रकाशित पाठ्यक्रम" : "Published Curriculum"}
              </p>
              <h2 className="text-2xl font-extrabold text-[#0c2d57] mt-0.5">
                {dict.courses.heading}
              </h2>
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
                    className="rounded-lg border border-slate-200 bg-[#f8fafc] p-5 flex flex-col justify-between hover:border-[#154c8a] transition-colors"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <span className="inline-block px-2 py-0.5 rounded bg-[#0c2d57] text-white text-[10px] font-bold tracking-wider uppercase">
                          {course.competency.code}
                        </span>
                        <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-700">
                          {course.difficulty} · {formatHours(course.totalDurationMinutes, locale)}
                        </span>
                      </div>

                      <p className="text-[11px] font-semibold text-[#154c8a] mb-1">
                        {compName}
                      </p>
                      <h3 className="text-base font-bold text-[#0c2d57] leading-snug">
                        {title}
                      </h3>
                      <p className="text-xs text-slate-600 leading-relaxed mt-2 line-clamp-3">
                        {desc}
                      </p>
                    </div>

                    <div className="mt-5 pt-3 border-t border-slate-200 space-y-2">
                      <div className="text-xs text-slate-700">
                        <span className="font-semibold text-[#0c2d57]">
                          {dict.courses.faculty}:{" "}
                        </span>
                        <span>{course.trainer.name}</span>
                        <span className="block text-[11px] text-slate-500 truncate mt-0.5">
                          {course.trainer.division}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-xs font-semibold text-[#0c2d57]">
                        <span className="inline-flex items-center gap-1.5 tabular-nums">
                          <Layers className="w-3.5 h-3.5 text-[#154c8a]" />
                          {course.moduleCount} {dict.courses.modules}
                        </span>
                        <span className="inline-flex items-center gap-1.5 tabular-nums">
                          <Clock className="w-3.5 h-3.5 text-[#15803d]" />
                          {formatHours(course.totalDurationMinutes, locale)}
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

      {/* 4. 4-STEP CLOSED-LOOP CAPACITY LIFECYCLE */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="mb-8">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#154c8a]">
            {locale === "hi" ? "कार्यप्रणाली" : "End-to-End Architecture"}
          </p>
          <h2 className="text-2xl font-extrabold text-[#0c2d57] mt-0.5">
            {dict.lifecycle.heading}
          </h2>
          <p className="text-sm text-slate-600 mt-1">{dict.lifecycle.subhead}</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {dict.lifecycle.steps.map((step, idx) => {
            const Icon = lifecycleIcons[idx] ?? ShieldCheck;
            return (
              <div
                key={step.num}
                className="bg-white rounded-lg border border-slate-200 border-t-4 border-t-[#0c2d57] p-5"
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-extrabold tracking-widest px-2 py-0.5 rounded bg-slate-100 text-[#154c8a] tabular-nums">
                    {step.num}
                  </span>
                  <Icon className="w-4 h-4 text-[#0c2d57]" />
                </div>
                <h3 className="text-sm font-bold text-[#0c2d57]">{step.title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed mt-1.5">{step.desc}</p>
              </div>
            );
          })}
        </div>
      </section>
    </main>
  );
}
