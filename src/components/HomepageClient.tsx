"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Award,
  BookOpen,
  Building2,
  Clock,
  Compass,
  ExternalLink,
  FileText,
  FolderOpen,
  Globe,
  GraduationCap,
  Layers,
  Pin,
  Presentation,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  UserCheck,
  Users,
  Video,
} from "lucide-react";
import type { LibraryFormat, NoticeCategory } from "@prisma/client";
import type { HomepagePayload } from "@/lib/homepage";
import type { HeaderUser } from "@/components/PortalHeader";
import { CourseThumbnail } from "@/components/CourseThumbnail";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { DICT, pickLocalized, type Locale } from "@/lib/i18n";
import { formatDate, formatDuration } from "@/lib/format";

interface HomepageClientProps {
  data: HomepagePayload;
  locale: Locale;
  user: HeaderUser | null;
  initialQuery?: string;
}

type FilterCategory = "ALL" | NoticeCategory;

const CATEGORY_ORDER: FilterCategory[] = [
  "ALL",
  "ANNOUNCEMENT",
  "NOTIFICATION",
  "ACHIEVEMENT",
  "NEW_CONTENT",
];

function formatIcon(format: LibraryFormat) {
  switch (format) {
    case "VIDEO":
      return <Video className="w-4 h-4 text-accent" />;
    case "PPT":
      return <Presentation className="w-4 h-4 text-gold" />;
    case "HTML":
      return <Sparkles className="w-4 h-4 text-accent" />;
    case "LINK":
      return <Globe className="w-4 h-4 text-ink-secondary" />;
    default:
      return <FileText className="w-4 h-4 text-ink-secondary" />;
  }
}

export function HomepageClient({
  data,
  locale,
  user,
  initialQuery = "",
}: HomepageClientProps) {
  const router = useRouter();
  const dict = DICT[locale];
  const [activeDomain, setActiveDomain] = useState<string>("ALL");
  const [courseQuery, setCourseQuery] = useState(initialQuery);
  const [activeCategory, setActiveCategory] = useState<FilterCategory>("ALL");
  const [noticeQuery, setNoticeQuery] = useState("");
  const [quickCertCode, setQuickCertCode] = useState("");

  const cq = courseQuery.trim().toLowerCase();
  const filteredCourses = data.featuredCourses.filter((c) => {
    if (activeDomain !== "ALL" && c.competency.domain !== activeDomain) return false;
    if (!cq) return true;
    return (
      c.titleEn.toLowerCase().includes(cq) ||
      c.titleHi.toLowerCase().includes(cq) ||
      c.competency.code.toLowerCase().includes(cq) ||
      c.competency.domain.toLowerCase().includes(cq) ||
      c.trainer.name.toLowerCase().includes(cq)
    );
  });

  const filteredNotices = data.notices.filter((n) => {
    if (activeCategory !== "ALL" && n.category !== activeCategory) return false;
    const q = noticeQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      n.titleEn.toLowerCase().includes(q) ||
      n.titleHi.toLowerCase().includes(q) ||
      n.bodyEn.toLowerCase().includes(q) ||
      n.bodyHi.toLowerCase().includes(q)
    );
  });

  function handleHeroSearch(e: FormEvent) {
    e.preventDefault();
    const el = document.getElementById("courses");
    el?.scrollIntoView({ behavior: "smooth" });
  }

  function handleQuickVerify(e: FormEvent) {
    e.preventDefault();
    const code = quickCertCode.trim().toUpperCase();
    router.push(code ? `/verify/${encodeURIComponent(code)}` : "/verify");
  }

  const primaryCta = (() => {
    if (!user) return { label: dict.hero.getStarted, href: "/login" };
    if (user.approvalStatus !== "APPROVED")
      return { label: dict.hero.checkApproval, href: "/pending-approval" };
    if (user.role === "TRAINER") return { label: dict.hero.openTrainer, href: "/trainer" };
    if (user.role === "ADMIN") return { label: dict.hero.openAdmin, href: "/admin" };
    return { label: dict.hero.openTrainee, href: "/trainee" };
  })();

  const telemetryCards = [
    { label: dict.telemetry.publishedCourses, value: data.telemetry.publishedCourses, icon: BookOpen },
    { label: dict.telemetry.coreCompetencies, value: data.telemetry.coreCompetencies, icon: Compass },
    { label: dict.telemetry.approvedFaculty, value: data.telemetry.approvedFaculty, icon: Users },
    { label: dict.telemetry.libraryResources, value: data.telemetry.libraryResources, icon: FolderOpen },
  ];

  const lifecycleIcons = [UserCheck, Compass, Award, Building2];

  return (
    <main id="main-content" className="flex-1">
      {/* 1. EDITORIAL HERO */}
      <section className="bg-surface border-b border-edge">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-sm bg-gold-soft border border-gold-border text-xs font-semibold text-gold uppercase tracking-wider">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>{dict.hero.eyebrow}</span>
              </div>

              <h1 className="font-editorial text-4xl sm:text-5xl font-semibold leading-[1.12] text-ink">
                {dict.hero.headline}
              </h1>

              <p className="text-base text-ink-secondary leading-relaxed max-w-2xl">
                {dict.hero.subhead}
              </p>

              {/* Editorial Course Search */}
              <form
                onSubmit={handleHeroSearch}
                className="flex flex-col sm:flex-row gap-2.5 max-w-xl"
                role="search"
              >
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={courseQuery}
                    onChange={(e) => setCourseQuery(e.target.value)}
                    placeholder={
                      locale === "hi"
                        ? "रडार, चक्रवात, NWP या पाठ्यक्रम खोजें…"
                        : "Search Radar, Cyclone, NWP, or faculty…"
                    }
                    aria-label="Search learning catalog"
                    className="w-full pl-10 pr-4 py-3 text-sm rounded-md bg-canvas border border-edge-strong text-ink placeholder:text-ink-muted focus:border-accent"
                  />
                </div>
                <button
                  type="submit"
                  className="px-6 py-3 rounded-md bg-accent hover:bg-accent-hover text-accent-fg text-sm font-semibold cursor-pointer transition-colors shrink-0"
                >
                  {locale === "hi" ? "खोजें" : "Explore Courses"}
                </button>
              </form>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href={primaryCta.href}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-inverse text-ink-inverse hover:opacity-90 text-sm font-semibold transition-opacity"
                >
                  <span>{primaryCta.label}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/verify"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md border border-edge-strong text-ink hover:bg-elevated text-sm font-semibold transition-colors"
                >
                  <ShieldCheck className="w-4 h-4 text-gold" />
                  <span>{dict.hero.verifyCert}</span>
                </Link>
              </div>
            </div>

            {/* Right Academic Ledger Card */}
            <div className="lg:col-span-5">
              <div className="hero-panel rounded-md p-6 sm:p-7 space-y-5">
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/15">
                  <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#c9a44c]">
                    {dict.telemetry.heading}
                  </h2>
                  <span
                    className={`inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase px-2 py-0.5 rounded-sm border ${
                      data.dbUnavailable
                        ? "bg-amber-950/60 text-[#e2be6d] border-[#574520]"
                        : "bg-emerald-950/60 text-[#6fd3a7] border-[#24513f]"
                    }`}
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-current" />
                    {data.dbUnavailable ? "OFFLINE" : "LIVE DB"}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  {telemetryCards.map((item) => {
                    const Icon = item.icon;
                    return (
                      <div
                        key={item.label}
                        className="border-t-2 border-[#c9a44c]/60 pt-3 space-y-1"
                      >
                        <Icon className="w-4 h-4 text-[#2fa877]" />
                        <p className="font-editorial text-3xl font-semibold tabular-nums text-[#eceae3]">
                          {data.dbUnavailable ? "—" : item.value}
                        </p>
                        <p className="text-xs text-[#b7beb8] leading-snug">{item.label}</p>
                      </div>
                    );
                  })}
                </div>

                <div className="pt-4 border-t border-white/15 flex flex-wrap gap-3 text-xs font-medium text-[#eceae3]/90">
                  <Link href="/login/trainee" className="hover:text-[#c9a44c] transition-colors">
                    Trainee →
                  </Link>
                  <Link href="/login/trainer" className="hover:text-[#c9a44c] transition-colors">
                    Faculty →
                  </Link>
                  <Link href="/login/admin" className="hover:text-[#c9a44c] transition-colors">
                    Admin →
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. FEATURED COURSES & DOMAIN FILTERS */}
      <section id="courses" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gold mb-1">
              Academic Curriculum
            </p>
            <h2 className="font-editorial text-3xl font-semibold text-ink">
              {dict.courses.heading}
            </h2>
            <p className="text-sm text-ink-secondary mt-1">{dict.courses.subhead}</p>
          </div>
          <Link
            href="/courses"
            className="text-sm font-semibold text-accent hover:underline shrink-0"
          >
            {locale === "hi" ? "संपूर्ण कैटलॉग →" : "Full Catalog →"}
          </Link>
        </div>

        {data.domains.length > 0 && (
          <div className="flex overflow-x-auto gap-2 pb-1" role="tablist" aria-label="Learning domains">
            <button
              type="button"
              role="tab"
              aria-selected={activeDomain === "ALL"}
              onClick={() => setActiveDomain("ALL")}
              className={`px-3.5 py-2 rounded-md text-xs font-semibold border whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                activeDomain === "ALL"
                  ? "bg-accent text-accent-fg border-accent"
                  : "bg-surface text-ink-secondary border-edge hover:border-edge-strong"
              }`}
            >
              {locale === "hi" ? "सभी क्षेत्र" : "All Domains"} ({data.featuredCourses.length})
            </button>
            {data.domains.map((d) => (
              <button
                key={d.domain}
                type="button"
                role="tab"
                aria-selected={activeDomain === d.domain}
                onClick={() => setActiveDomain(d.domain)}
                className={`px-3.5 py-2 rounded-md text-xs font-semibold border whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  activeDomain === d.domain
                    ? "bg-accent text-accent-fg border-accent"
                    : "bg-surface text-ink-secondary border-edge hover:border-edge-strong"
                }`}
              >
                {d.domain} ({d.courseCount})
              </button>
            ))}
          </div>
        )}

        {filteredCourses.length === 0 ? (
          <EmptyState
            icon={<BookOpen className="w-5 h-5" />}
            title={dict.courses.empty}
            description={
              data.dbUnavailable
                ? "Live course catalog is unavailable until PostgreSQL is connected."
                : "No courses matched your search or domain filter."
            }
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {filteredCourses.map((course) => (
              <Link
                key={course.id}
                href={`/courses/${course.id}`}
                className="card-surface card-interactive rounded-md overflow-hidden flex flex-col justify-between group"
              >
                <div>
                  <CourseThumbnail
                    competencyCode={course.competency.code}
                    domain={course.competency.domain}
                  />
                  <div className="p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-accent truncate">
                        {course.trainer.name}
                      </span>
                      <span className="inline-flex items-center gap-1 font-semibold text-gold tabular-nums shrink-0">
                        <Star className="w-3.5 h-3.5 fill-current" />
                        {course.trainer.avgRating > 0
                          ? course.trainer.avgRating.toFixed(1)
                          : "New"}
                      </span>
                    </div>

                    <h3 className="font-editorial text-lg font-semibold text-ink group-hover:text-accent transition-colors leading-snug line-clamp-2">
                      {pickLocalized(locale, course.titleEn, course.titleHi)}
                    </h3>
                    <p className="text-xs text-ink-secondary leading-relaxed line-clamp-2">
                      {pickLocalized(locale, course.descriptionEn, course.descriptionHi)}
                    </p>
                  </div>
                </div>

                <div className="px-4 py-3 border-t border-edge bg-elevated/50 flex items-center justify-between text-xs text-ink-secondary tabular-nums">
                  <span className="font-semibold text-ink">{course.difficulty}</span>
                  <span className="inline-flex items-center gap-3">
                    <span className="inline-flex items-center gap-1">
                      <Layers className="w-3.5 h-3.5 text-accent" />
                      {course.moduleCount}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-accent" />
                      {formatDuration(course.totalDurationMinutes, locale)}
                    </span>
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* 3. RECENTLY ADDED LEARNING CONTENT */}
      {data.recentResources.length > 0 && (
        <section className="bg-surface border-y border-edge py-14">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gold mb-1">
                  Faculty Library
                </p>
                <h2 className="font-editorial text-3xl font-semibold text-ink">
                  {locale === "hi"
                    ? "हाल ही में जोड़ी गई शिक्षण सामग्री"
                    : "Recently Added Learning Content"}
                </h2>
              </div>
              <Link
                href={user ? (user.role === "TRAINER" ? "/trainer" : "/trainee") : "/login"}
                className="text-sm font-semibold text-accent hover:underline"
              >
                {locale === "hi" ? "पुस्तकालय खोलें →" : "Open Library →"}
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {data.recentResources.map((res) => (
                <Link
                  key={res.id}
                  href={res.courseId ? `/courses/${res.courseId}` : "/login"}
                  className="card-surface card-interactive rounded-md p-4 flex items-start gap-3.5 bg-canvas"
                >
                  <div className="w-10 h-10 rounded-md bg-surface border border-edge flex items-center justify-center shrink-0">
                    {formatIcon(res.format)}
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status="INFO" label={res.format} dot={false} />
                      {res.competencyCode && (
                        <span className="text-xs font-semibold text-ink-secondary">
                          {res.competencyCode}
                        </span>
                      )}
                    </div>
                    <h3 className="text-sm font-bold text-ink truncate">
                      {pickLocalized(locale, res.titleEn, res.titleHi)}
                    </h3>
                    <p className="text-xs text-ink-muted tabular-nums truncate">
                      {res.trainerName} · {formatDate(res.createdAt, locale)}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 4. OFFICIAL NOTICE BULLETIN */}
      <section id="notices" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gold mb-1">
              Dispatches
            </p>
            <h2 className="font-editorial text-3xl font-semibold text-ink">
              {dict.notices.heading}
            </h2>
            <p className="text-sm text-ink-secondary mt-1">{dict.notices.subhead}</p>
          </div>

          <div className="flex flex-col sm:flex-row gap-2 sm:items-center">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={noticeQuery}
                onChange={(e) => setNoticeQuery(e.target.value)}
                placeholder={locale === "hi" ? "सूचनाएँ खोजें…" : "Search notices…"}
                aria-label="Search notices"
                className="pl-8 pr-3 py-2 text-xs bg-surface border border-edge rounded-md text-ink w-full sm:w-48"
              />
            </div>

            <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Notice category filter">
              {CATEGORY_ORDER.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={activeCategory === cat}
                  onClick={() => setActiveCategory(cat)}
                  className={`px-3 py-2 rounded-md text-xs font-semibold border transition-colors cursor-pointer ${
                    activeCategory === cat
                      ? "bg-accent text-accent-fg border-accent"
                      : "bg-surface text-ink-secondary border-edge hover:border-edge-strong"
                  }`}
                >
                  {cat === "ALL" ? dict.notices.all : dict.notices[cat]}
                </button>
              ))}
            </div>
          </div>
        </div>

        {filteredNotices.length === 0 ? (
          <EmptyState
            title={dict.notices.empty}
            description={
              data.dbUnavailable
                ? "Connect PostgreSQL to load live notices."
                : "Try selecting a different category or clearing your search query."
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredNotices.map((notice) => {
              const title = pickLocalized(locale, notice.titleEn, notice.titleHi);
              const body = pickLocalized(locale, notice.bodyEn, notice.bodyHi);
              const isExternal = notice.linkUrl?.startsWith("https://") ?? false;

              return (
                <article
                  key={notice.id}
                  className={`card-surface card-interactive rounded-md p-6 flex flex-col justify-between ${
                    notice.isPinned ? "border-l-4 border-l-gold" : ""
                  }`}
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2 mb-3">
                      {notice.isPinned && (
                        <StatusBadge
                          status="GOLD"
                          label={dict.notices.pinned}
                          dot={false}
                        />
                      )}
                      <StatusBadge
                        status={
                          notice.category === "ACHIEVEMENT"
                            ? "APPROVED"
                            : notice.category === "NOTIFICATION"
                              ? "PENDING"
                              : "INFO"
                        }
                        label={dict.notices[notice.category]}
                        dot={false}
                      />
                      <span className="text-xs text-ink-muted ml-auto tabular-nums">
                        {formatDate(notice.createdAt, locale)}
                      </span>
                    </div>

                    <h3 className="font-editorial text-xl font-semibold text-ink leading-snug">
                      {notice.isPinned && (
                        <Pin className="w-3.5 h-3.5 inline mr-1.5 text-gold -mt-0.5" />
                      )}
                      {title}
                    </h3>
                    <p className="text-sm text-ink-secondary leading-relaxed mt-2">{body}</p>
                  </div>

                  {notice.linkUrl && (
                    <div className="mt-4 pt-3 border-t border-edge">
                      {isExternal ? (
                        <a
                          href={notice.linkUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:underline"
                        >
                          <span>{dict.notices.openLink}</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      ) : (
                        <Link
                          href={notice.linkUrl}
                          className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:underline"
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

      {/* 5. ROLE GATEWAY + QR VERIFY BAND */}
      <section className="bg-surface border-y border-edge py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[
              {
                icon: GraduationCap,
                title: dict.roles.traineeTitle,
                desc: dict.roles.traineeDesc,
                href: "/login/trainee",
                reg: "/signup/trainee",
              },
              {
                icon: Presentation,
                title: dict.roles.trainerTitle,
                desc: dict.roles.trainerDesc,
                href: "/login/trainer",
                reg: "/signup/trainer",
              },
              {
                icon: Building2,
                title: dict.roles.adminTitle,
                desc: dict.roles.adminDesc,
                href: "/login/admin",
                reg: "/signup/admin",
              },
            ].map((r) => {
              const Icon = r.icon;
              return (
                <div
                  key={r.title}
                  className="card-surface card-interactive rounded-md p-6 bg-canvas flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="w-10 h-10 rounded-md bg-accent-soft border border-status-ok-border text-accent flex items-center justify-center mb-4">
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="font-editorial text-xl font-semibold text-ink">{r.title}</h3>
                    <p className="text-sm text-ink-secondary leading-relaxed mt-1.5">{r.desc}</p>
                  </div>
                  <div className="flex items-center gap-2 pt-4 border-t border-edge">
                    <Link
                      href={r.href}
                      className="flex-1 text-center px-3 py-2 rounded-md bg-accent hover:bg-accent-hover text-accent-fg text-sm font-semibold"
                    >
                      {dict.roles.signInAction}
                    </Link>
                    {r.reg ? (
                      <Link
                        href={r.reg}
                        className="px-3.5 py-2 rounded-md border border-edge-strong bg-surface hover:bg-elevated text-ink text-sm font-semibold"
                      >
                        {dict.roles.registerAction}
                      </Link>
                    ) : (
                      <span className="text-xs text-ink-muted">Nodal IT</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="hero-panel rounded-md p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="space-y-1.5 max-w-xl">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#c9a44c] flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4" />
                Credential Registry
              </p>
              <h2 className="font-editorial text-2xl font-semibold text-[#eceae3]">
                {locale === "hi"
                  ? "किसी भी VidyaSathi प्रमाणपत्र की तुरंत पुष्टि करें"
                  : "Authenticate any VidyaSathi certificate instantly"}
              </h2>
              <p className="text-sm text-[#b7beb8]">
                Sample ID: <span className="font-mono text-[#c9a44c]">IMD-CERT-2026-8421</span>
              </p>
            </div>
            <form onSubmit={handleQuickVerify} className="flex flex-col sm:flex-row gap-2 w-full lg:w-auto">
              <input
                type="text"
                value={quickCertCode}
                onChange={(e) => setQuickCertCode(e.target.value)}
                placeholder="IMD-CERT-2026-8421"
                aria-label="Certificate ID"
                className="px-3.5 py-2.5 text-sm font-mono uppercase rounded-md bg-surface text-ink border border-edge placeholder:text-ink-muted sm:w-64"
              />
              <button
                type="submit"
                className="px-5 py-2.5 rounded-md bg-accent hover:bg-accent-hover text-accent-fg text-sm font-semibold cursor-pointer shrink-0"
              >
                {locale === "hi" ? "सत्यापित करें" : "Verify ID"}
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* 6. 4-STEP LIFECYCLE */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="mb-8">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gold mb-1">
            Methodology
          </p>
          <h2 className="font-editorial text-3xl font-semibold text-ink">
            {dict.lifecycle.heading}
          </h2>
          <p className="text-sm text-ink-secondary mt-1">{dict.lifecycle.subhead}</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {dict.lifecycle.steps.map((step, idx) => {
            const Icon = lifecycleIcons[idx] ?? ShieldCheck;
            return (
              <div key={step.num} className="card-surface rounded-md p-5 space-y-3 border-t-2 border-t-gold">
                <div className="flex items-center justify-between">
                  <span className="font-editorial text-xl font-semibold text-gold tabular-nums">
                    {step.num}
                  </span>
                  <Icon className="w-4 h-4 text-accent" />
                </div>
                <h3 className="text-sm font-bold text-ink">{step.title}</h3>
                <p className="text-xs text-ink-secondary leading-relaxed">{step.desc}</p>
              </div>
            );
          })}
        </div>
      </section>
    </main>
  );
}
