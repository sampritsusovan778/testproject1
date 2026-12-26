"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Compass,
  ExternalLink,
  History,
  LayoutDashboard,
  Play,
  ShieldCheck,
} from "lucide-react";
import { WorkspaceShell } from "@/components/ui/WorkspaceShell";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { ProgressRing } from "@/components/ui/ProgressRing";
import { ToastBanner, type ToastMessage } from "@/components/ui/ToastBanner";
import { EmptyState } from "@/components/ui/EmptyState";
import { CourseThumbnail } from "@/components/CourseThumbnail";
import { pickLocalized, type Locale } from "@/lib/i18n";
import { formatDate, formatDuration } from "@/lib/format";
import type { CompetencyGapItem } from "@/lib/competency";

export interface TraineeCourseItem {
  id: string;
  titleEn: string;
  titleHi: string;
  descriptionEn: string;
  descriptionHi: string;
  difficulty: string;
  competency: { code: string; nameEn: string; nameHi: string; domain?: string };
  trainer: { name: string; division: string };
  moduleCount: number;
  totalDurationMinutes: number;
  enrollment: {
    status: "ENROLLED" | "IN_PROGRESS" | "COMPLETED";
    progressPct: number;
    completedCount: number;
    updatedAt?: string;
  } | null;
}

export interface TraineeAssessmentItem {
  id: string;
  titleEn: string;
  titleHi: string;
  isBaseline: boolean;
  durationMinutes: number;
  passingScore: number;
  maxAttempts: number;
  deadline: string | null;
  enableProctoring: boolean;
  requireWebcam: boolean;
  questionCount: number;
  courseTitleEn: string | null;
  courseTitleHi: string | null;
  attemptsUsed: number;
  bestScore: number | null;
  passed: boolean;
}

export interface TraineeCertificateItem {
  id: string;
  code: string;
  scorePct: number;
  issuedAt: string;
  revokedAt: string | null;
  courseTitleEn: string;
  courseTitleHi: string;
  competencyCode: string;
}

export interface LearningHistoryItem {
  id: string;
  kind: "SUBMISSION" | "CERTIFICATE";
  title: string;
  subtitle: string;
  date: string;
  status: string;
  scorePct: number;
  href?: string;
}

interface TraineeDashboardClientProps {
  locale: Locale;
  user: { name: string; email: string; division: string };
  baselineCompleted: boolean;
  designation: string;
  averageScore: number | null;
  competencies: CompetencyGapItem[];
  courses: TraineeCourseItem[];
  assessments: TraineeAssessmentItem[];
  certificates: TraineeCertificateItem[];
  history?: LearningHistoryItem[];
}

export function TraineeDashboardClient({
  locale,
  user,
  baselineCompleted,
  designation,
  averageScore,
  competencies,
  courses,
  assessments,
  certificates,
  history = [],
}: TraineeDashboardClientProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("overview");
  const [learningFilter, setLearningFilter] = useState<"ALL" | "IN_PROGRESS" | "COMPLETED">("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [enrollingId, setEnrollingId] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const baselineAssessment = assessments.find((a) => a.isBaseline) ?? null;
  const enrolledCourses = courses.filter((c) => c.enrollment !== null);
  const inProgressCourses = enrolledCourses.filter(
    (c) => (c.enrollment?.progressPct ?? 0) < 100
  );
  const completedCourses = enrolledCourses.filter(
    (c) => c.enrollment?.progressPct === 100
  );
  const spotlightCourse = inProgressCourses[0] ?? enrolledCourses[0] ?? null;

  const upcomingAssessments = assessments
    .filter((a) => !a.passed && a.attemptsUsed < a.maxAttempts)
    .sort((a, b) => {
      if (a.isBaseline !== b.isBaseline) return a.isBaseline ? -1 : 1;
      if (a.deadline && b.deadline) return new Date(a.deadline).getTime() - new Date(b.deadline).getTime();
      if (a.deadline) return -1;
      return 1;
    });

  const validCertsCount = certificates.filter((c) => !c.revokedAt).length;
  const weakCompetencies = competencies.filter(
    (c) => c.status === "NEEDS_FOCUS" || c.status === "UNASSESSED"
  );

  const q = searchQuery.trim().toLowerCase();
  const filteredCatalog = courses.filter(
    (c) =>
      !q ||
      c.titleEn.toLowerCase().includes(q) ||
      c.titleHi.toLowerCase().includes(q) ||
      c.competency.code.toLowerCase().includes(q) ||
      c.trainer.name.toLowerCase().includes(q)
  );

  const filteredLearning = enrolledCourses.filter((c) => {
    if (learningFilter === "IN_PROGRESS" && (c.enrollment?.progressPct ?? 0) >= 100) return false;
    if (learningFilter === "COMPLETED" && (c.enrollment?.progressPct ?? 0) < 100) return false;
    return true;
  });

  async function handleEnroll(courseId: string) {
    setEnrollingId(courseId);
    setToast(null);
    try {
      const res = await fetch("/api/enrollments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courseId }),
      });
      const json = await res.json();
      if (!res.ok) {
        setToast({ kind: "err", text: json.error ?? "Unable to enroll." });
        return;
      }
      router.push(`/courses/${courseId}`);
      router.refresh();
    } catch {
      setToast({ kind: "err", text: "Network error while enrolling." });
    } finally {
      setEnrollingId(null);
    }
  }

  const navItems = [
    {
      key: "overview",
      label: locale === "hi" ? "मेरा शिक्षण" : "My Learning",
      icon: <LayoutDashboard className="w-4 h-4" />,
      badge: inProgressCourses.length || undefined,
    },
    {
      key: "courses",
      label: locale === "hi" ? "पाठ्यक्रम कैटलॉग" : "Explore Catalog",
      icon: <BookOpen className="w-4 h-4" />,
      badge: courses.length,
    },
    {
      key: "competency",
      label: locale === "hi" ? "दक्षता अंतर" : "Competency Gaps",
      icon: <Compass className="w-4 h-4" />,
      badge: weakCompetencies.length || undefined,
    },
    {
      key: "assessments",
      label: locale === "hi" ? "परीक्षाएँ" : "Assessments",
      icon: <ClipboardCheck className="w-4 h-4" />,
      badge: upcomingAssessments.length || undefined,
    },
    {
      key: "certificates",
      label: locale === "hi" ? "प्रमाणपत्र व इतिहास" : "Certs & History",
      icon: <Award className="w-4 h-4" />,
      badge: validCertsCount,
    },
  ];

  return (
    <WorkspaceShell
      locale={locale}
      roleLabel={locale === "hi" ? "प्रशिक्षु" : "Trainee"}
      roleAccentClass="bg-accent-soft text-accent border border-status-ok-border"
      portalTitle={locale === "hi" ? "मेरा शिक्षण" : "My Learning"}
      userName={user.name}
      userSubtitle={`${designation} · ${user.division}`}
      navItems={navItems}
      activeKey={activeTab}
      onSelectKey={setActiveTab}
      searchValue={searchQuery}
      onSearchChange={setSearchQuery}
      searchPlaceholder={locale === "hi" ? "पाठ्यक्रम खोजें…" : "Search courses…"}
    >
      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />

      {/* Baseline alert */}
      {!baselineCompleted && baselineAssessment && (
        <div className="rounded-md bg-status-warn-bg border border-status-warn-border p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-bold text-status-warn-fg">
              {locale === "hi"
                ? "अनिवार्य बेसलाइन दक्षता निदान लंबित है"
                : "Mandatory Baseline Competency Diagnostic Pending"}
            </p>
            <p className="text-xs text-status-warn-fg mt-0.5">
              Complete the baseline diagnostic to calculate your competency gaps and tailored course recommendations.
            </p>
          </div>
          <Link
            href={`/assessments/${baselineAssessment.id}`}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-gold hover:opacity-90 text-white text-xs font-semibold"
          >
            <Play className="w-3.5 h-3.5" />
            <span>Start Baseline Quiz</span>
          </Link>
        </div>
      )}

      {/* MY LEARNING (Coursera-style) */}
      {activeTab === "overview" && (
        <div className="space-y-5">
          {/* Continue Learning Spotlight */}
          {spotlightCourse && (
            <section className="card-surface rounded-md overflow-hidden grid grid-cols-1 md:grid-cols-12 shadow-sm">
              <div className="md:col-span-4">
                <CourseThumbnail
                  competencyCode={spotlightCourse.competency.code}
                  domain={spotlightCourse.competency.domain}
                  heightClass="h-40 md:h-full"
                />
              </div>
              <div className="md:col-span-8 p-5 sm:p-6 flex flex-col justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge
                      status={
                        spotlightCourse.enrollment?.progressPct === 100
                          ? "APPROVED"
                          : "INFO"
                      }
                      label={
                        spotlightCourse.enrollment?.progressPct === 100
                          ? "COMPLETED"
                          : "CONTINUE LEARNING"
                      }
                    />
                    <span className="text-xs text-ink-muted">
                      {spotlightCourse.trainer.name}
                    </span>
                  </div>
                  <h1 className="text-xl font-extrabold text-ink">
                    {pickLocalized(locale, spotlightCourse.titleEn, spotlightCourse.titleHi)}
                  </h1>
                  <p className="text-xs text-ink-secondary line-clamp-2">
                    {pickLocalized(
                      locale,
                      spotlightCourse.descriptionEn,
                      spotlightCourse.descriptionHi
                    )}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-edge">
                  <div className="flex items-center gap-3">
                    <ProgressRing
                      value={spotlightCourse.enrollment?.progressPct ?? 0}
                      size={48}
                      color={
                        spotlightCourse.enrollment?.progressPct === 100
                          ? "#059669"
                          : "#0e7490"
                      }
                    />
                    <div className="text-xs">
                      <p className="font-bold text-ink tabular-nums">
                        {spotlightCourse.enrollment?.completedCount ?? 0} of{" "}
                        {spotlightCourse.moduleCount} modules
                      </p>
                      <p className="text-ink-muted tabular-nums">
                        {formatDuration(spotlightCourse.totalDurationMinutes, locale)} total
                      </p>
                    </div>
                  </div>
                  <Link
                    href={`/courses/${spotlightCourse.id}`}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-accent hover:bg-accent-hover text-accent-fg text-xs font-semibold transition-colors"
                  >
                    <span>
                      {spotlightCourse.enrollment?.progressPct === 100
                        ? "Review Course"
                        : "Resume Course"}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            </section>
          )}

          {/* KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="card-surface rounded-md p-4 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-ink-muted">Avg Competency</p>
                <p className="text-2xl font-extrabold text-ink tabular-nums mt-0.5">
                  {averageScore !== null ? `${averageScore}%` : "—"}
                </p>
              </div>
              <ProgressRing
                value={averageScore ?? 0}
                size={46}
                color={averageScore !== null && averageScore >= 70 ? "#059669" : "#d97706"}
              />
            </div>
            <div className="card-surface rounded-md p-4 border-t-4 border-t-accent">
              <p className="text-xs font-semibold text-ink-muted">In Progress</p>
              <p className="text-2xl font-extrabold text-ink tabular-nums mt-0.5">
                {inProgressCourses.length}
              </p>
            </div>
            <div className="card-surface rounded-md p-4 border-t-4 border-t-edge-strong">
              <p className="text-xs font-semibold text-ink-muted">Completed</p>
              <p className="text-2xl font-extrabold text-ink tabular-nums mt-0.5">
                {completedCourses.length}
              </p>
            </div>
            <div className="card-surface rounded-md p-4 border-t-4 border-t-accent">
              <p className="text-xs font-semibold text-ink-muted">Certificates</p>
              <p className="text-2xl font-extrabold text-ink tabular-nums mt-0.5">
                {validCertsCount}
              </p>
            </div>
          </div>

          {/* Enrolled Course Filter Pills */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-ink">Enrolled Courses</h2>
              <div className="flex gap-1.5 bg-surface border border-edge p-1 rounded-full">
                {(
                  [
                    ["ALL", `All (${enrolledCourses.length})`],
                    ["IN_PROGRESS", `In Progress (${inProgressCourses.length})`],
                    ["COMPLETED", `Completed (${completedCourses.length})`],
                  ] as Array<["ALL" | "IN_PROGRESS" | "COMPLETED", string]>
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setLearningFilter(key)}
                    className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer transition-colors ${
                      learningFilter === key
                        ? "bg-accent text-accent-fg"
                        : "text-ink-secondary hover:text-ink"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {filteredLearning.length === 0 ? (
              <EmptyState
                icon={<BookOpen className="w-5 h-5" />}
                title="No courses in this view"
                description="Enroll in published IMD courses from Explore Catalog to get started."
                action={
                  <button
                    type="button"
                    onClick={() => setActiveTab("courses")}
                    className="px-4 py-2 rounded-md bg-accent text-accent-fg text-xs font-semibold cursor-pointer"
                  >
                    Explore Catalog
                  </button>
                }
              />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredLearning.map((c) => (
                  <div
                    key={c.id}
                    className="card-surface card-interactive rounded-md p-4 flex items-center gap-4"
                  >
                    <ProgressRing
                      value={c.enrollment?.progressPct ?? 0}
                      size={52}
                      color={c.enrollment?.progressPct === 100 ? "#059669" : "#0e7490"}
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <span className="text-[11px] font-bold text-accent">
                        {c.competency.code}
                      </span>
                      <h3 className="text-sm font-bold text-ink truncate">
                        {pickLocalized(locale, c.titleEn, c.titleHi)}
                      </h3>
                      <p className="text-xs text-ink-muted tabular-nums">
                        {c.enrollment?.completedCount ?? 0}/{c.moduleCount} lessons ·{" "}
                        {c.trainer.name}
                      </p>
                    </div>
                    <Link
                      href={`/courses/${c.id}`}
                      className="px-3.5 py-2 rounded-md bg-accent hover:bg-accent-hover text-accent-fg text-xs font-semibold shrink-0"
                    >
                      Open
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 2-Col Split: Upcoming Assessments + Competency Gaps */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
            <div className="card-surface rounded-md p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-ink">Upcoming Assessments</h2>
                <button
                  type="button"
                  onClick={() => setActiveTab("assessments")}
                  className="text-xs font-semibold text-accent hover:underline cursor-pointer"
                >
                  All →
                </button>
              </div>
              {upcomingAssessments.length === 0 ? (
                <p className="text-xs text-status-ok-fg font-semibold flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  All available assessments are completed!
                </p>
              ) : (
                upcomingAssessments.slice(0, 3).map((a) => (
                  <div
                    key={a.id}
                    className="rounded-md bg-elevated border border-edge p-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 mb-1">
                        {a.isBaseline && <StatusBadge status="BASELINE" />}
                        <span className="text-xs text-ink-muted tabular-nums">
                          {a.durationMinutes} min · {a.attemptsUsed}/{a.maxAttempts} att.
                        </span>
                      </div>
                      <p className="text-sm font-bold text-ink truncate">
                        {pickLocalized(locale, a.titleEn, a.titleHi)}
                      </p>
                      {a.deadline && (
                        <p className="text-xs text-ink-muted tabular-nums">
                          Due {formatDate(a.deadline, locale)}
                        </p>
                      )}
                    </div>
                    <Link
                      href={`/assessments/${a.id}`}
                      className="px-3 py-1.5 rounded-md bg-accent text-accent-fg text-xs font-semibold shrink-0"
                    >
                      Start
                    </Link>
                  </div>
                ))
              )}
            </div>

            <div className="card-surface rounded-md p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-ink">Priority Competency Gaps</h2>
                <button
                  type="button"
                  onClick={() => setActiveTab("competency")}
                  className="text-xs font-semibold text-accent hover:underline cursor-pointer"
                >
                  Full view →
                </button>
              </div>
              {weakCompetencies.length === 0 ? (
                <p className="text-xs text-status-ok-fg font-semibold flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  All competencies meet institutional targets!
                </p>
              ) : (
                weakCompetencies.slice(0, 3).map((comp) => (
                  <div key={comp.id} className="space-y-1.5 pb-2.5 last:pb-0 border-b last:border-b-0 border-edge">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-ink truncate">
                        {pickLocalized(locale, comp.nameEn, comp.nameHi)}
                      </span>
                      <StatusBadge
                        status={comp.status}
                        label={comp.score === null ? "UNASSESSED" : `-${comp.gap}%`}
                      />
                    </div>
                    <div className="h-2 bg-elevated rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gold rounded-full"
                        style={{ width: `${comp.score ?? 0}%` }}
                      />
                    </div>
                    {comp.recommendedCourses[0] && (
                      <Link
                        href={`/courses/${comp.recommendedCourses[0].id}`}
                        className="text-xs font-semibold text-accent hover:underline inline-block"
                      >
                        Recommended: {comp.recommendedCourses[0].titleEn} →
                      </Link>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* EXPLORE CATALOG */}
      {activeTab === "courses" && (
        filteredCatalog.length === 0 ? (
          <EmptyState
            icon={<BookOpen className="w-5 h-5" />}
            title="No matching courses found"
            description="Clear your search filter to see all published IMD courses."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {filteredCatalog.map((course) => (
              <article
                key={course.id}
                className="card-surface card-interactive rounded-md overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <CourseThumbnail
                    competencyCode={course.competency.code}
                    domain={course.competency.domain}
                    heightClass="h-28"
                  />
                  <div className="p-4 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-accent truncate">
                        {course.trainer.name}
                      </span>
                      <StatusBadge status="NEUTRAL" label={course.difficulty} dot={false} />
                    </div>
                    <h3 className="text-sm font-bold text-ink leading-snug">
                      {pickLocalized(locale, course.titleEn, course.titleHi)}
                    </h3>
                    <p className="text-xs text-ink-secondary line-clamp-2 leading-relaxed">
                      {pickLocalized(locale, course.descriptionEn, course.descriptionHi)}
                    </p>
                  </div>
                </div>

                <div className="px-4 py-3 border-t border-edge bg-elevated/60">
                  {course.enrollment ? (
                    <div className="flex items-center justify-between gap-3">
                      <ProgressRing
                        value={course.enrollment.progressPct}
                        size={38}
                        strokeWidth={4}
                        color={course.enrollment.progressPct === 100 ? "#059669" : "#0e7490"}
                      />
                      <Link
                        href={`/courses/${course.id}`}
                        className="flex-1 text-center px-3 py-2 rounded-md bg-accent hover:bg-accent-hover text-accent-fg text-xs font-semibold"
                      >
                        Open Player
                      </Link>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={enrollingId === course.id}
                      onClick={() => handleEnroll(course.id)}
                      className="w-full px-3 py-2 rounded-md bg-accent hover:bg-accent-hover text-accent-fg text-xs font-semibold cursor-pointer disabled:opacity-60"
                    >
                      {enrollingId === course.id ? "Enrolling…" : "Enroll & Start"}
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )
      )}

      {/* COMPETENCY */}
      {activeTab === "competency" && (
        <div className="card-surface rounded-md overflow-hidden">
          <div className="px-5 py-4 border-b border-edge">
            <h2 className="text-base font-bold text-ink">
              Meteorological Competency Profile
            </h2>
            <p className="text-xs text-ink-muted mt-0.5">
              Vertical marker indicates institutional target threshold.
            </p>
          </div>
          <div className="divide-y divide-edge">
            {competencies.map((comp) => (
              <div key={comp.id} className="p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-bold uppercase px-2 py-0.5 rounded bg-elevated text-ink mr-2">
                      {comp.code}
                    </span>
                    <span className="text-sm font-bold text-ink">
                      {pickLocalized(locale, comp.nameEn, comp.nameHi)}
                    </span>
                    <span className="block text-xs text-ink-muted mt-0.5">{comp.domain}</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <span className="text-xs font-semibold text-ink-secondary tabular-nums">
                      {comp.score ?? "—"}% / {comp.targetScore}%
                    </span>
                    <StatusBadge status={comp.status} />
                  </div>
                </div>
                <div className="relative h-2.5 w-full bg-elevated rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      comp.status === "STRONG"
                        ? "bg-accent"
                        : comp.status === "ON_TRACK"
                          ? "bg-accent"
                          : "bg-gold"
                    }`}
                    style={{ width: `${comp.score ?? 0}%` }}
                  />
                  <div
                    className="absolute top-0 bottom-0 w-0.5 bg-accent"
                    style={{ left: `${comp.targetScore}%` }}
                  />
                </div>
                {comp.recommendedCourses.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {comp.recommendedCourses.map((rc) => (
                      <Link
                        key={rc.id}
                        href={`/courses/${rc.id}`}
                        className="text-xs font-semibold text-accent bg-accent-soft border border-status-ok-border hover:bg-accent-soft px-3 py-1 rounded-full"
                      >
                        Start: {pickLocalized(locale, rc.titleEn, rc.titleHi)} →
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ASSESSMENTS */}
      {activeTab === "assessments" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {assessments.map((a) => {
            const deadlinePassed = a.deadline ? new Date(a.deadline).getTime() < Date.now() : false;
            const exhausted = a.attemptsUsed >= a.maxAttempts;
            return (
              <div key={a.id} className="card-surface rounded-md p-5 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5 mb-2.5">
                    {a.isBaseline && <StatusBadge status="BASELINE" />}
                    {a.enableProctoring && <StatusBadge status="PROCTORED" />}
                    {a.passed && <StatusBadge status="PASSED" />}
                  </div>
                  <h3 className="text-sm font-bold text-ink">
                    {pickLocalized(locale, a.titleEn, a.titleHi)}
                  </h3>
                  {a.courseTitleEn && (
                    <p className="text-xs text-accent font-medium mt-0.5">
                      Course: {pickLocalized(locale, a.courseTitleEn, a.courseTitleHi)}
                    </p>
                  )}
                  <div className="flex flex-wrap gap-3 text-xs text-ink-secondary mt-3 tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <ClipboardCheck className="w-3.5 h-3.5" />
                      {a.questionCount} Qs
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {a.durationMinutes} min
                    </span>
                    <span>Pass: {a.passingScore}%</span>
                    <span>Attempts: {a.attemptsUsed}/{a.maxAttempts}</span>
                  </div>
                  {a.deadline && (
                    <p className={`text-xs mt-1.5 ${deadlinePassed ? "text-status-err-fg font-semibold" : "text-ink-muted"}`}>
                      Deadline: {formatDate(a.deadline, locale)}
                      {deadlinePassed ? " (Closed)" : ""}
                    </p>
                  )}
                  {a.bestScore !== null && (
                    <p className="text-xs font-bold text-ink mt-2 tabular-nums">
                      Best Score: {a.bestScore.toFixed(1)}%
                    </p>
                  )}
                </div>

                <div className="pt-3 border-t border-edge">
                  {deadlinePassed || exhausted ? (
                    <span className="block text-center text-xs font-semibold text-ink-muted py-2 bg-elevated rounded-md">
                      {deadlinePassed ? "Deadline Passed" : "Max Attempts Reached"}
                    </span>
                  ) : (
                    <Link
                      href={`/assessments/${a.id}`}
                      className="inline-flex w-full items-center justify-center gap-1.5 px-4 py-2 rounded-md bg-accent hover:bg-accent-hover text-accent-fg text-xs font-semibold"
                    >
                      <ShieldCheck className="w-3.5 h-3.5 text-[#c9a44c]" />
                      {a.attemptsUsed > 0 ? "Retake Assessment" : "Launch Assessment"}
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* CERTIFICATES & LEARNING HISTORY */}
      {activeTab === "certificates" && (
        <div className="space-y-6">
          {certificates.length === 0 ? (
            <EmptyState
              icon={<Award className="w-5 h-5" />}
              title="No certificates issued yet"
              description="Complete all modules in a course and pass its linked assessment to earn a verifiable QR certificate."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {certificates.map((cert) => (
                <div key={cert.id} className="card-surface rounded-md p-5 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <StatusBadge status={cert.revokedAt ? "REVOKED" : "VALID"} />
                      <p className="font-mono text-sm font-bold text-ink mt-2">
                        {cert.code}
                      </p>
                    </div>
                    <span className="text-xl font-extrabold text-accent tabular-nums">
                      {cert.scorePct.toFixed(1)}%
                    </span>
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-ink">
                      {pickLocalized(locale, cert.courseTitleEn, cert.courseTitleHi)}
                    </p>
                    <p className="text-xs text-ink-muted mt-0.5 tabular-nums">
                      {cert.competencyCode} · Issued {formatDate(cert.issuedAt, locale)}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2 pt-3 border-t border-edge">
                    <Link
                      href={`/certificates/${cert.code}`}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-accent text-accent-fg text-xs font-semibold"
                    >
                      <Award className="w-3.5 h-3.5" />
                      Print / PDF
                    </Link>
                    <Link
                      href={`/verify/${cert.code}`}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md border border-edge-strong text-ink text-xs font-semibold hover:bg-elevated"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Verify QR
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}

          {history.length > 0 && (
            <div className="card-surface rounded-md overflow-hidden">
              <div className="px-5 py-4 border-b border-edge flex items-center gap-2">
                <History className="w-4 h-4 text-accent" />
                <h2 className="text-base font-bold text-ink">Learning History</h2>
              </div>
              <div className="divide-y divide-edge">
                {history.map((item) => (
                  <div key={item.id} className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div>
                      <p className="font-bold text-ink">{item.title}</p>
                      <p className="text-ink-muted tabular-nums">
                        {item.subtitle} · {formatDate(item.date, locale)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <span className="font-extrabold text-accent tabular-nums">
                        {item.scorePct.toFixed(1)}%
                      </span>
                      <StatusBadge status={item.status} />
                      {item.href && (
                        <Link href={item.href} className="text-accent font-semibold hover:underline">
                          View
                        </Link>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </WorkspaceShell>
  );
}
