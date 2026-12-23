"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Award,
  BookOpen,
  CheckCircle2,
  Circle,
  ClipboardCheck,
  FileCode2,
  FileText,
  Maximize2,
  Presentation,
  Send,
  Star,
  Video,
} from "lucide-react";
import type { EnrollmentStatus, ModuleType } from "@prisma/client";
import {
  ResourceViewerModal,
  type PreviewableResource,
} from "@/components/trainer/ResourceViewerModal";
import {
  extractGoogleDrivePreviewUrl,
  extractVimeoEmbedUrl,
  extractYouTubeEmbedUrl,
} from "@/lib/validation";
import { pickLocalized, type Locale } from "@/lib/i18n";

export interface CoursePlayerModule {
  id: string;
  orderIndex: number;
  titleEn: string;
  titleHi: string;
  type: ModuleType;
  contentUrl: string;
  readingBodyEn: string;
  readingBodyHi: string;
  durationMinutes: number;
}

export interface CoursePlayerProps {
  locale: Locale;
  course: {
    id: string;
    titleEn: string;
    titleHi: string;
    descriptionEn: string;
    descriptionHi: string;
    difficulty: string;
    competency: { code: string; nameEn: string; nameHi: string };
    trainer: { id: string; name: string; division: string };
    modules: CoursePlayerModule[];
    linkedAssessments: Array<{ id: string; titleEn: string; titleHi: string }>;
  };
  initialEnrollment: {
    status: EnrollmentStatus;
    progressPct: number;
    completedModuleIds: string[];
  } | null;
  initialCertificateCode: string | null;
  initialFeedback: { rating: number; comment: string } | null;
}

function moduleIcon(type: ModuleType) {
  switch (type) {
    case "VIDEO":
      return Video;
    case "PPT":
      return Presentation;
    case "PDF":
      return FileText;
    case "HTML":
      return FileCode2;
    default:
      return BookOpen;
  }
}

export function CoursePlayerClient({
  locale,
  course,
  initialEnrollment,
  initialCertificateCode,
  initialFeedback,
}: CoursePlayerProps) {
  const [enrollment, setEnrollment] = useState(initialEnrollment);
  const [certificateCode, setCertificateCode] = useState<string | null>(
    initialCertificateCode
  );
  const [activeModuleId, setActiveModuleId] = useState<string>(
    course.modules[0]?.id ?? ""
  );
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [enrolling, setEnrolling] = useState(false);
  const [banner, setBanner] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [modalPreview, setModalPreview] = useState<PreviewableResource | null>(null);

  // Feedback state
  const [rating, setRating] = useState(initialFeedback?.rating ?? 5);
  const [comment, setComment] = useState(initialFeedback?.comment ?? "");
  const [submittingFeedback, setSubmittingFeedback] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  const activeModule =
    course.modules.find((m) => m.id === activeModuleId) ?? course.modules[0] ?? null;

  const completedSet = new Set(enrollment?.completedModuleIds ?? []);

  async function ensureEnroll() {
    setEnrolling(true);
    setBanner(null);
    try {
      const res = await fetch("/api/enrollments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courseId: course.id }),
      });
      const json = await res.json();
      if (!res.ok) {
        setBanner({ type: "err", text: json.error ?? "Enrollment failed." });
        return;
      }
      setEnrollment({
        status: json.enrollment.status,
        progressPct: json.enrollment.progressPct,
        completedModuleIds: json.enrollment.completedModuleIds,
      });
      setBanner({ type: "ok", text: "Enrolled! Toggle modules below to track progress." });
    } finally {
      setEnrolling(false);
    }
  }

  async function toggleModule(moduleId: string) {
    if (!enrollment) {
      await ensureEnroll();
      return;
    }
    setTogglingId(moduleId);
    setBanner(null);
    try {
      const res = await fetch("/api/enrollments", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courseId: course.id, moduleId }),
      });
      const json = await res.json();
      if (!res.ok) {
        setBanner({ type: "err", text: json.error ?? "Progress update failed." });
        return;
      }
      setEnrollment({
        status: json.enrollment.status,
        progressPct: json.enrollment.progressPct,
        completedModuleIds: json.enrollment.completedModuleIds,
      });
      if (json.certificate?.code) {
        setCertificateCode(json.certificate.code);
        setBanner({
          type: "ok",
          text: `Congratulations! Certificate ${json.certificate.code} has been auto-issued.`,
        });
      }
    } finally {
      setTogglingId(null);
    }
  }

  async function handleFeedback(e: FormEvent) {
    e.preventDefault();
    setSubmittingFeedback(true);
    setFeedbackMsg(null);
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courseId: course.id, rating, comment }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedbackMsg(json.error ?? "Could not submit feedback.");
        return;
      }
      setFeedbackMsg(
        `Feedback saved! Faculty rating updated live to ${json.trainerRating.avgRating.toFixed(
          2
        )} (${json.trainerRating.ratingCount} reviews).`
      );
    } finally {
      setSubmittingFeedback(false);
    }
  }

  function renderModuleBody(mod: CoursePlayerModule) {
    const title = pickLocalized(locale, mod.titleEn, mod.titleHi);
    if (mod.type === "READING") {
      return (
        <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
          <h3 className="text-xl font-bold text-[#0b2545]">{title}</h3>
          <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
            {pickLocalized(locale, mod.readingBodyEn, mod.readingBodyHi)}
          </p>
        </div>
      );
    }

    const yt = extractYouTubeEmbedUrl(mod.contentUrl);
    const vimeo = extractVimeoEmbedUrl(mod.contentUrl);
    const drive = extractGoogleDrivePreviewUrl(mod.contentUrl);
    const isDirectVideo = /\.(mp4|webm)$/i.test(mod.contentUrl);
    const isHtml = mod.type === "HTML" || mod.contentUrl.toLowerCase().endsWith(".html");
    const isPdf = mod.type === "PDF" && mod.contentUrl.toLowerCase().endsWith(".pdf");

    if (yt || vimeo || drive) {
      return (
        <iframe
          src={yt ?? vimeo ?? drive ?? ""}
          title={title}
          className="w-full h-[480px] rounded-lg border border-slate-300 bg-black"
          allowFullScreen
        />
      );
    }
    if (isDirectVideo) {
      return (
        <video
          controls
          src={mod.contentUrl}
          className="w-full max-h-[480px] rounded-lg bg-black"
        />
      );
    }
    if (isHtml) {
      return (
        <iframe
          src={mod.contentUrl}
          title={title}
          sandbox="allow-scripts allow-same-origin"
          className="w-full h-[520px] rounded-lg border border-slate-300 bg-white"
        />
      );
    }
    if (isPdf) {
      return (
        <iframe
          src={mod.contentUrl}
          title={title}
          className="w-full h-[520px] rounded-lg border border-slate-300 bg-white"
        />
      );
    }

    return (
      <div className="bg-white border border-slate-200 rounded-lg p-8 text-center space-y-3">
        <p className="text-sm font-bold text-[#0b2545]">{title}</p>
        <p className="text-xs text-slate-600">
          Open this verified institutional module using the fullscreen viewer or direct link.
        </p>
        <button
          type="button"
          onClick={() =>
            setModalPreview({
              title,
              format: mod.type,
              url: mod.contentUrl,
            })
          }
          className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#0b2545] text-white text-xs font-semibold cursor-pointer"
        >
          <Maximize2 className="w-3.5 h-3.5" />
          Open Fullscreen Viewer
        </button>
      </div>
    );
  }

  return (
    <main className="flex-1">
      {/* Course Header */}
      <section className="bg-[#0b2545] text-white border-b-4 border-[#0e7490]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-3">
          <Link
            href="/trainee"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-200 hover:text-white"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Trainee LMS
          </Link>

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2 py-0.5 rounded bg-white/15 text-cyan-200 text-[10px] font-bold uppercase">
                  {course.competency.code}
                </span>
                <span className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/30 text-emerald-200 text-[10px] font-bold uppercase">
                  {enrollment?.status ?? "NOT ENROLLED"}
                </span>
              </div>
              <h1 className="text-2xl font-extrabold">
                {pickLocalized(locale, course.titleEn, course.titleHi)}
              </h1>
              <p className="text-xs text-slate-300">
                {course.trainer.name} · {course.trainer.division}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {!enrollment && (
                <button
                  type="button"
                  disabled={enrolling}
                  onClick={ensureEnroll}
                  className="px-4 py-2 rounded-md bg-[#0e7490] hover:bg-[#0891b2] text-white text-xs font-semibold cursor-pointer"
                >
                  {enrolling ? "Enrolling..." : "Enroll in Course"}
                </button>
              )}
              {course.linkedAssessments[0] && (
                <Link
                  href={`/assessments/${course.linkedAssessments[0].id}`}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#ff9933] hover:bg-amber-500 text-[#0b2545] text-xs font-extrabold"
                >
                  <ClipboardCheck className="w-4 h-4" />
                  Take Linked MCQ
                </Link>
              )}
              {certificateCode && (
                <Link
                  href={`/certificates/${certificateCode}`}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                >
                  <Award className="w-4 h-4" />
                  View Certificate
                </Link>
              )}
            </div>
          </div>

          {enrollment && (
            <div className="pt-2 space-y-1 max-w-xl">
              <div className="flex justify-between text-xs font-semibold">
                <span className="text-slate-300">Course Progress</span>
                <span className="tabular-nums">{enrollment.progressPct}%</span>
              </div>
              <div className="h-2.5 bg-white/15 rounded-full overflow-hidden">
                <div
                  className="h-full bg-cyan-400 transition-all"
                  style={{ width: `${enrollment.progressPct}%` }}
                />
              </div>
            </div>
          )}
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {banner && (
          <div
            role="status"
            className={`px-4 py-3 rounded-md text-xs font-semibold border flex flex-wrap items-center justify-between gap-2 ${
              banner.type === "ok"
                ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                : "bg-red-50 border-red-200 text-red-800"
            }`}
          >
            <span>{banner.text}</span>
            {certificateCode && (
              <Link
                href={`/certificates/${certificateCode}`}
                className="underline text-emerald-900 font-bold"
              >
                Open {certificateCode} →
              </Link>
            )}
          </div>
        )}

        {/* Split-View Module Player */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Sidebar Checklist */}
          <aside className="lg:col-span-4 bg-white border border-[#dbe3ec] rounded-lg overflow-hidden">
            <div className="px-4 py-3 bg-slate-50 border-b border-slate-200">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#0b2545]">
                Course Modules ({course.modules.length})
              </h2>
            </div>
            <ul className="divide-y divide-slate-200">
              {course.modules.map((mod) => {
                const Icon = moduleIcon(mod.type);
                const isDone = completedSet.has(mod.id);
                const isActive = activeModule?.id === mod.id;
                return (
                  <li
                    key={mod.id}
                    className={`p-3.5 transition-colors ${
                      isActive ? "bg-cyan-50/70 border-l-4 border-l-[#0e7490]" : "hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <button
                        type="button"
                        disabled={togglingId === mod.id}
                        onClick={() => toggleModule(mod.id)}
                        className="mt-0.5 cursor-pointer disabled:opacity-50"
                        title={isDone ? "Mark incomplete" : "Mark complete"}
                      >
                        {isDone ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        ) : (
                          <Circle className="w-4 h-4 text-slate-400" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveModuleId(mod.id)}
                        className="flex-1 text-left cursor-pointer"
                      >
                        <p className="text-xs font-bold text-[#0b2545] leading-snug">
                          {pickLocalized(locale, mod.titleEn, mod.titleHi)}
                        </p>
                        <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-0.5">
                          <Icon className="w-3 h-3" />
                          <span>{mod.type}</span>
                          <span>·</span>
                          <span>{mod.durationMinutes} min</span>
                        </div>
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </aside>

          {/* Main Content Viewer */}
          <div className="lg:col-span-8 space-y-4">
            {activeModule && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-[#0b2545] text-white">
                      {activeModule.type}
                    </span>
                    <span className="ml-2 text-xs text-slate-500">
                      {activeModule.durationMinutes} min
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    {activeModule.type !== "READING" && activeModule.contentUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          setModalPreview({
                            title: pickLocalized(
                              locale,
                              activeModule.titleEn,
                              activeModule.titleHi
                            ),
                            format: activeModule.type,
                            url: activeModule.contentUrl,
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-300 bg-white hover:bg-slate-100 text-xs font-semibold text-[#0b2545] cursor-pointer"
                      >
                        <Maximize2 className="w-3.5 h-3.5" />
                        Fullscreen Viewer
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={togglingId === activeModule.id}
                      onClick={() => toggleModule(activeModule.id)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer disabled:opacity-60 ${
                        completedSet.has(activeModule.id)
                          ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                          : "bg-[#0b2545] hover:bg-[#133c6b] text-white"
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {completedSet.has(activeModule.id) ? "Completed" : "Mark Complete"}
                    </button>
                  </div>
                </div>

                {renderModuleBody(activeModule)}
              </>
            )}

            {/* Closed-Loop Feedback Widget */}
            {enrollment && (
              <form
                onSubmit={handleFeedback}
                className="bg-white border border-[#dbe3ec] rounded-lg p-5 space-y-3 mt-6"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-[#0b2545]">
                      {locale === "hi"
                        ? "संकाय एवं पाठ्यक्रम प्रतिक्रिया"
                        : "Rate Faculty & Course Quality"}
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Submitting updates {course.trainer.name}&apos;s live rating in the Faculty
                      Studio.
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        className="cursor-pointer p-0.5"
                        aria-label={`Rate ${star} stars`}
                      >
                        <Star
                          className={`w-5 h-5 ${
                            star <= rating
                              ? "text-amber-500 fill-amber-400"
                              : "text-slate-300"
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <textarea
                  rows={2}
                  required
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Share constructive feedback on module clarity, operational value, or case studies..."
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md focus-ring"
                />

                {feedbackMsg && (
                  <p className="text-xs font-semibold text-emerald-700">{feedbackMsg}</p>
                )}

                <button
                  type="submit"
                  disabled={submittingFeedback}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#0e7490] hover:bg-[#0891b2] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                >
                  <Send className="w-3.5 h-3.5" />
                  {submittingFeedback ? "Submitting..." : "Submit Review"}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>

      <ResourceViewerModal resource={modalPreview} onClose={() => setModalPreview(null)} />
    </main>
  );
}
