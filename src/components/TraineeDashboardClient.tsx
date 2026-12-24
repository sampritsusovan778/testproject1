"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Compass,
  ExternalLink,
  GraduationCap,
  Play,
  ShieldCheck,
} from "lucide-react";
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
  competency: { code: string; nameEn: string; nameHi: string };
  trainer: { name: string; division: string };
  moduleCount: number;
  totalDurationMinutes: number;
  enrollment: {
    status: "ENROLLED" | "IN_PROGRESS" | "COMPLETED";
    progressPct: number;
    completedCount: number;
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
}

type TabKey = "overview" | "courses" | "competency" | "assessments" | "certificates";

function statusBadge(status: CompetencyGapItem["status"]) {
  switch (status) {
    case "STRONG":
      return "bg-emerald-50 text-emerald-800 border-emerald-200";
    case "ON_TRACK":
      return "bg-sky-50 text-sky-800 border-sky-200";
    case "NEEDS_FOCUS":
      return "bg-amber-50 text-amber-800 border-amber-200";
    default:
      return "bg-slate-100 text-slate-600 border-slate-200";
  }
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
}: TraineeDashboardClientProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TabKey>("overview");
  const [enrollingId, setEnrollingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const baselineAssessment = assessments.find((a) => a.isBaseline) ?? null;
  const enrolledCourses = courses.filter((c) => c.enrollment !== null);
  const completedCount = enrolledCourses.filter((c) => c.enrollment?.progressPct === 100).length;
  const weakCompetencies = competencies.filter(
    (c) => c.status === "NEEDS_FOCUS" || c.status === "UNASSESSED"
  );

  async function handleEnroll(courseId: string) {
    setEnrollingId(courseId);
    setError(null);
    try {
      const res = await fetch("/api/enrollments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courseId }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Unable to enroll.");
        return;
      }
      router.push(`/courses/${courseId}`);
      router.refresh();
    } catch {
      setError("Network error while enrolling.");
    } finally {
      setEnrollingId(null);
    }
  }

  const tabs: Array<{ key: TabKey; label: string }> = [
    { key: "overview", label: locale === "hi" ? "सारांश" : "Overview" },
    { key: "courses", label: locale === "hi" ? "पाठ्यक्रम" : `Courses (${courses.length})` },
    { key: "competency", label: locale === "hi" ? "दक्षता अंतर" : "Competency Gaps" },
    { key: "assessments", label: locale === "hi" ? "परीक्षाएँ" : `Assessments (${assessments.length})` },
    { key: "certificates", label: locale === "hi" ? "प्रमाणपत्र" : `Certificates (${certificates.length})` },
  ];

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header Banner */}
      <section className="bg-[#0b2545] text-white rounded-lg p-6 border-b-4 border-[#0e7490] shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-cyan-200">
            <GraduationCap className="w-4 h-4" />
            <span>{locale === "hi" ? "प्रशिक्षु एलएमएस पोर्टल" : "Trainee LMS Portal"}</span>
          </div>
          <h1 className="text-2xl font-extrabold">{user.name}</h1>
          <p className="text-xs text-slate-300">
            {designation} · {user.division}
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
          <div className="bg-white/10 rounded-md px-4 py-2.5 border border-white/15">
            <p className="text-xl font-extrabold tabular-nums">
              {averageScore !== null ? `${averageScore}%` : "—"}
            </p>
            <p className="text-[10px] text-cyan-200 uppercase font-semibold">Avg Competency</p>
          </div>
          <div className="bg-white/10 rounded-md px-4 py-2.5 border border-white/15">
            <p className="text-xl font-extrabold tabular-nums">{enrolledCourses.length}</p>
            <p className="text-[10px] text-cyan-200 uppercase font-semibold">Enrolled</p>
          </div>
          <div className="bg-white/10 rounded-md px-4 py-2.5 border border-white/15">
            <p className="text-xl font-extrabold tabular-nums">{completedCount}</p>
            <p className="text-[10px] text-cyan-200 uppercase font-semibold">Completed</p>
          </div>
          <div className="bg-white/10 rounded-md px-4 py-2.5 border border-white/15">
            <p className="text-xl font-extrabold tabular-nums">
              {certificates.filter((c) => !c.revokedAt).length}
            </p>
            <p className="text-[10px] text-cyan-200 uppercase font-semibold">Valid Certs</p>
          </div>
        </div>
      </section>

      {/* Baseline alert */}
      {!baselineCompleted && baselineAssessment && (
        <div className="bg-amber-50 border border-amber-300 rounded-lg p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-bold text-amber-900">
              {locale === "hi"
                ? "बेसलाइन दक्षता निदान लंबित है"
                : "Mandatory Baseline Competency Diagnostic Pending"}
            </p>
            <p className="text-xs text-amber-800 mt-0.5">
              Complete the baseline diagnostic to populate your competency gap profile and course
              recommendations.
            </p>
          </div>
          <Link
            href={`/assessments/${baselineAssessment.id}`}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-amber-700 hover:bg-amber-800 text-white text-xs font-semibold"
          >
            <Play className="w-3.5 h-3.5" />
            <span>Start Baseline Quiz</span>
          </Link>
        </div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-md px-4 py-3 text-xs font-medium text-red-800">
          {error}
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#dbe3ec] pb-3">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setActiveTab(t.key)}
            className={`px-3.5 py-2 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
              activeTab === t.key
                ? "bg-[#0b2545] text-white"
                : "bg-white text-slate-700 border border-slate-300 hover:bg-slate-100"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* OVERVIEW */}
      {activeTab === "overview" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-4">
            <h2 className="text-base font-bold text-[#0b2545] flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[#0e7490]" />
              <span>Active Learning Paths</span>
            </h2>
            {enrolledCourses.length === 0 ? (
              <div className="bg-white border border-[#dbe3ec] rounded-lg p-6 text-center text-xs text-slate-500 space-y-2">
                <p>You have not enrolled in any courses yet.</p>
                <button
                  type="button"
                  onClick={() => setActiveTab("courses")}
                  className="text-[#0e7490] font-semibold hover:underline cursor-pointer"
                >
                  Browse Published Courses →
                </button>
              </div>
            ) : (
              enrolledCourses.map((c) => (
                <div
                  key={c.id}
                  className="bg-white border border-[#dbe3ec] rounded-lg p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-[#0b2545] text-white">
                        {c.competency.code}
                      </span>
                      <h3 className="text-sm font-bold text-[#0b2545] mt-1.5">
                        {pickLocalized(locale, c.titleEn, c.titleHi)}
                      </h3>
                      <p className="text-[11px] text-slate-500">{c.trainer.name}</p>
                    </div>
                    <span className="text-sm font-extrabold text-[#0e7490] tabular-nums">
                      {c.enrollment?.progressPct ?? 0}%
                    </span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#0e7490] transition-all"
                      style={{ width: `${c.enrollment?.progressPct ?? 0}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500">
                      {c.enrollment?.completedCount ?? 0}/{c.moduleCount} modules completed
                    </span>
                    <Link
                      href={`/courses/${c.id}`}
                      className="font-semibold text-[#0e7490] hover:underline"
                    >
                      Continue Course →
                    </Link>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="lg:col-span-5 space-y-4">
            <h2 className="text-base font-bold text-[#0b2545] flex items-center gap-2">
              <Compass className="w-4 h-4 text-[#0e7490]" />
              <span>Priority Competency Gaps</span>
            </h2>
            <div className="bg-white border border-[#dbe3ec] rounded-lg p-4 space-y-3">
              {weakCompetencies.length === 0 ? (
                <p className="text-xs text-emerald-700 font-medium flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  All core competencies meet or exceed target thresholds!
                </p>
              ) : (
                weakCompetencies.slice(0, 4).map((comp) => (
                  <div
                    key={comp.id}
                    className="pb-3 last:pb-0 border-b last:border-b-0 border-slate-100 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#0b2545]">
                        {pickLocalized(locale, comp.nameEn, comp.nameHi)}
                      </span>
                      <span
                        className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded border ${statusBadge(
                          comp.status
                        )}`}
                      >
                        {comp.score === null ? "UNASSESSED" : `-${comp.gap}%`}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Current: {comp.score ?? "—"}% · Target: {comp.targetScore}%
                    </p>
                    {comp.recommendedCourses[0] && (
                      <Link
                        href={`/courses/${comp.recommendedCourses[0].id}`}
                        className="inline-block text-[11px] font-semibold text-[#0e7490] hover:underline"
                      >
                        Recommended: {pickLocalized(locale, comp.recommendedCourses[0].titleEn, comp.recommendedCourses[0].titleHi)}
                      </Link>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* COURSES */}
      {activeTab === "courses" && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {courses.map((course) => (
            <article
              key={course.id}
              className="bg-white border border-[#dbe3ec] rounded-lg p-5 flex flex-col justify-between space-y-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="px-2 py-0.5 rounded bg-[#0b2545] text-white text-[10px] font-bold uppercase">
                    {course.competency.code}
                  </span>
                  <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                    {course.difficulty}
                  </span>
                </div>
                <h3 className="text-sm font-bold text-[#0b2545]">
                  {pickLocalized(locale, course.titleEn, course.titleHi)}
                </h3>
                <p className="text-xs text-slate-600 mt-1.5 line-clamp-3">
                  {pickLocalized(locale, course.descriptionEn, course.descriptionHi)}
                </p>
                <p className="text-[11px] text-slate-500 mt-2">
                  {course.trainer.name} · {course.moduleCount} modules ·{" "}
                  {formatDuration(course.totalDurationMinutes, locale)}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 space-y-2">
                {course.enrollment ? (
                  <>
                    <div className="flex justify-between text-[11px] font-semibold text-[#0b2545]">
                      <span>{course.enrollment.status}</span>
                      <span>{course.enrollment.progressPct}%</span>
                    </div>
                    <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#0e7490]"
                        style={{ width: `${course.enrollment.progressPct}%` }}
                      />
                    </div>
                    <Link
                      href={`/courses/${course.id}`}
                      className="block w-full text-center px-3 py-2 rounded-md bg-[#0e7490] hover:bg-[#0891b2] text-white text-xs font-semibold"
                    >
                      Open Course Player
                    </Link>
                  </>
                ) : (
                  <button
                    type="button"
                    disabled={enrollingId === course.id}
                    onClick={() => handleEnroll(course.id)}
                    className="w-full px-3 py-2 rounded-md bg-[#0b2545] hover:bg-[#133c6b] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                  >
                    {enrollingId === course.id ? "Enrolling…" : "Enroll & Start"}
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {/* COMPETENCY */}
      {activeTab === "competency" && (
        <div className="bg-white border border-[#dbe3ec] rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h2 className="text-base font-bold text-[#0b2545]">
              Meteorological Competency Profile
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Scores are updated automatically when you complete the baseline diagnostic or
              linked course assessments.
            </p>
          </div>
          <div className="divide-y divide-slate-100">
            {competencies.map((comp) => (
              <div key={comp.id} className="p-5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-slate-100 text-[#0b2545] mr-2">
                      {comp.code}
                    </span>
                    <span className="text-sm font-bold text-[#0b2545]">
                      {pickLocalized(locale, comp.nameEn, comp.nameHi)}
                    </span>
                    <span className="block text-[11px] text-slate-500 mt-0.5">{comp.domain}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-slate-600">
                      {comp.score ?? "—"}% / {comp.targetScore}% target
                    </span>
                    <span
                      className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded border ${statusBadge(
                        comp.status
                      )}`}
                    >
                      {comp.status.replace("_", " ")}
                    </span>
                  </div>
                </div>
                <div className="relative h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all ${
                      comp.status === "STRONG"
                        ? "bg-emerald-600"
                        : comp.status === "ON_TRACK"
                          ? "bg-[#0e7490]"
                          : "bg-amber-500"
                    }`}
                    style={{ width: `${comp.score ?? 0}%` }}
                  />
                  <div
                    className="absolute top-0 bottom-0 w-0.5 bg-[#0b2545]"
                    style={{ left: `${comp.targetScore}%` }}
                    title={`Target ${comp.targetScore}%`}
                  />
                </div>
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
              <div
                key={a.id}
                className="bg-white border border-[#dbe3ec] rounded-lg p-5 flex flex-col justify-between space-y-4"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-2">
                    {a.isBaseline && (
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-amber-100 text-amber-900">
                        BASELINE
                      </span>
                    )}
                    {a.enableProctoring && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-[#e0f2fe] text-[#0e7490]">
                        <ShieldCheck className="w-3 h-3" />
                        PROCTORED
                      </span>
                    )}
                    {a.passed && (
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                        PASSED
                      </span>
                    )}
                  </div>
                  <h3 className="text-sm font-bold text-[#0b2545]">
                    {pickLocalized(locale, a.titleEn, a.titleHi)}
                  </h3>
                  {a.courseTitleEn && (
                    <p className="text-[11px] text-[#0e7490] font-medium mt-0.5">
                      Course: {pickLocalized(locale, a.courseTitleEn, a.courseTitleHi)}
                    </p>
                  )}
                  <div className="flex flex-wrap gap-3 text-[11px] text-slate-600 mt-3">
                    <span className="inline-flex items-center gap-1">
                      <ClipboardCheck className="w-3.5 h-3.5" />
                      {a.questionCount} Qs
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {a.durationMinutes} min
                    </span>
                    <span>Pass: {a.passingScore}%</span>
                    <span>
                      Attempts: {a.attemptsUsed}/{a.maxAttempts}
                    </span>
                  </div>
                  {a.deadline && (
                    <p
                      className={`text-[11px] mt-1.5 ${
                        deadlinePassed ? "text-red-700 font-semibold" : "text-slate-500"
                      }`}
                    >
                      Deadline: {formatDate(a.deadline, locale)}
                      {deadlinePassed ? " (Closed)" : ""}
                    </p>
                  )}
                  {a.bestScore !== null && (
                    <p className="text-xs font-semibold text-[#0b2545] mt-2">
                      Best Score: {a.bestScore.toFixed(1)}%
                    </p>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-100">
                  {deadlinePassed || exhausted ? (
                    <span className="block text-center text-xs font-semibold text-slate-500 py-2 bg-slate-100 rounded-md">
                      {deadlinePassed ? "Deadline Passed" : "Max Attempts Reached"}
                    </span>
                  ) : (
                    <Link
                      href={`/assessments/${a.id}`}
                      className="block text-center px-4 py-2 rounded-md bg-[#0b2545] hover:bg-[#133c6b] text-white text-xs font-semibold"
                    >
                      {a.attemptsUsed > 0 ? "Retake Assessment" : "Launch Assessment"}
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* CERTIFICATES */}
      {activeTab === "certificates" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {certificates.length === 0 ? (
            <div className="md:col-span-2 bg-white border border-[#dbe3ec] rounded-lg p-8 text-center text-xs text-slate-500">
              No certificates issued yet. Complete all modules in a course and pass its linked
              assessment to earn a verifiable QR certificate.
            </div>
          ) : (
            certificates.map((cert) => (
              <div
                key={cert.id}
                className="bg-white border border-[#dbe3ec] rounded-lg p-5 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200">
                      <Award className="w-3 h-3" />
                      {cert.revokedAt ? "REVOKED" : "VERIFIED"}
                    </span>
                    <p className="font-mono text-sm font-bold text-[#0b2545] mt-1.5">
                      {cert.code}
                    </p>
                  </div>
                  <span className="text-lg font-extrabold text-[#0e7490] tabular-nums">
                    {cert.scorePct.toFixed(1)}%
                  </span>
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#0b2545]">
                    {pickLocalized(locale, cert.courseTitleEn, cert.courseTitleHi)}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {cert.competencyCode} · Issued {formatDate(cert.issuedAt, locale)}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
                  <Link
                    href={`/certificates/${cert.code}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#0b2545] text-white text-xs font-semibold"
                  >
                    <Award className="w-3.5 h-3.5" />
                    <span>View / Print PDF</span>
                  </Link>
                  <Link
                    href={`/verify/${cert.code}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-slate-300 text-[#0b2545] text-xs font-semibold hover:bg-slate-50"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Public QR Verify</span>
                  </Link>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </main>
  );
}
