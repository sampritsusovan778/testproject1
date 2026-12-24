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
import { useLanguage } from "@/components/LanguageProvider";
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
  locale?: Locale;
  course: {
    id: string;
    code?: string | null;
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
  course,
  initialEnrollment,
  initialCertificateCode,
  initialFeedback,
}: CoursePlayerProps) {
  const { locale } = useLanguage();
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
      setBanner({ type: "ok", text: "Enrolled! Check off modules to track progress." });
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
        `Saved! Faculty rating updated live to ★ ${json.trainerRating.avgRating.toFixed(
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
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <h3 className="text-xl font-bold text-[#0c2d57]">{title}</h3>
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
          className="w-full h-[480px] rounded-2xl border border-slate-200 bg-black"
          allowFullScreen
        />
      );
    }
    if (isDirectVideo) {
      return (
        <video
          controls
          src={mod.contentUrl}
          className="w-full max-h-[480px] rounded-2xl bg-black"
        />
      );
    }
    if (isHtml) {
      return (
        <iframe
          src={mod.contentUrl}
          title={title}
          sandbox="allow-scripts allow-same-origin"
          className="w-full h-[520px] rounded-2xl border border-slate-200 bg-white"
        />
      );
    }
    if (isPdf) {
      return (
        <iframe
          src={mod.contentUrl}
          title={title}
          className="w-full h-[520px] rounded-2xl border border-slate-200 bg-white"
        />
      );
    }

    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-3">
        <p className="text-base font-bold text-[#0c2d57]">{title}</p>
        <p className="text-xs text-slate-600">
          Launch the unified Resource Viewer (with Office Online / Google Docs toggle for PPT
          decks).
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
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0c2d57] hover:bg-[#154c8a] text-white text-xs font-bold cursor-pointer"
        >
          <Maximize2 className="w-3.5 h-3.5" />
          Open Fullscreen Viewer
        </button>
      </div>
    );
  }

  return (
    <main className="flex-1 bg-[#f8fafc] py-6 sm:py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Back + Course Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/trainee"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#154c8a] hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Trainee Portal
          </Link>
          {!enrollment && (
            <button
              type="button"
              disabled={enrolling}
              onClick={() => void ensureEnroll()}
              className="px-4 py-2 rounded-xl bg-[#ea580c] hover:bg-[#c2410c] text-white text-xs font-bold cursor-pointer"
            >
              {enrolling ? "Enrolling..." : "Enroll in Course"}
            </button>
          )}
        </div>

        <section className="rounded-2xl bg-gradient-to-r from-[#0c2d57] to-[#1a5296] text-white p-6 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono px-2 py-0.5 rounded bg-white/15 text-orange-200 text-[10px] font-bold uppercase">
              {course.code || course.competency.code}
            </span>
            <span className="px-2 py-0.5 rounded bg-white/10 text-sky-100 text-[10px] font-bold uppercase">
              {course.competency.code} • {course.difficulty}
            </span>
            <span className="px-2 py-0.5 rounded bg-emerald-500/25 border border-emerald-300/40 text-emerald-100 text-[10px] font-bold uppercase">
              {enrollment?.status ?? "NOT ENROLLED"}
            </span>
          </div>
          <h1 className="text-2xl font-extrabold">
            {pickLocalized(locale, course.titleEn, course.titleHi)}
          </h1>
          <p className="text-xs text-sky-100/90">
            {course.trainer.name} • {course.trainer.division}
          </p>
        </section>

        {banner && (
          <div
            role="status"
            className={`px-4 py-3 rounded-xl text-xs font-bold border flex flex-wrap items-center justify-between gap-2 ${
              banner.type === "ok"
                ? "bg-emerald-50 border-emerald-200 text-[#15803d]"
                : "bg-red-50 border-red-200 text-red-800"
            }`}
          >
            <span>{banner.text}</span>
            {certificateCode && (
              <Link
                href={`/certificates/${certificateCode}`}
                className="underline text-[#0c2d57]"
              >
                View {certificateCode} →
              </Link>
            )}
          </div>
        )}

        {/* 4-COL LEFT SIDEBAR / 8-COL RIGHT MAIN STAGE */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* 4-col Left Sidebar */}
          <aside className="lg:col-span-4 space-y-4">
            <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
              <div className="p-4 border-b border-slate-200 space-y-2">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-[#0c2d57]">
                    Course Progress ({completedSet.size}/{course.modules.length})
                  </span>
                  <span className="tabular-nums text-[#15803d]">
                    {enrollment?.progressPct ?? 0}%
                  </span>
                </div>
                <div className="h-2.5 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#15803d] transition-all"
                    style={{ width: `${enrollment?.progressPct ?? 0}%` }}
                  />
                </div>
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
                        isActive
                          ? "bg-blue-50/70 border-l-4 border-l-[#0c2d57]"
                          : "hover:bg-slate-50"
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        <button
                          type="button"
                          disabled={togglingId === mod.id}
                          onClick={() => void toggleModule(mod.id)}
                          className="mt-0.5 cursor-pointer disabled:opacity-50"
                          title={isDone ? "Mark incomplete" : "Mark complete"}
                        >
                          {isDone ? (
                            <CheckCircle2 className="w-4 h-4 text-[#15803d]" />
                          ) : (
                            <Circle className="w-4 h-4 text-slate-400" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveModuleId(mod.id)}
                          className="flex-1 text-left cursor-pointer"
                        >
                          <p className="text-xs font-bold text-[#0c2d57] leading-snug">
                            {pickLocalized(locale, mod.titleEn, mod.titleHi)}
                          </p>
                          <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-0.5">
                            <Icon className="w-3 h-3" />
                            <span>{mod.type}</span>
                            <span>•</span>
                            <span className="tabular-nums">{mod.durationMinutes} min</span>
                          </div>
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Linked Proctored Quiz & Certificate Status Card */}
            <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#0c2d57]">
                Quiz &amp; Credential Status
              </h2>
              {course.linkedAssessments[0] ? (
                <Link
                  href={`/assessments/${course.linkedAssessments[0].id}`}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#ea580c] hover:bg-[#c2410c] text-white text-xs font-bold"
                >
                  <ClipboardCheck className="w-4 h-4" />
                  Launch Proctored Quiz
                </Link>
              ) : (
                <p className="text-xs text-slate-500">
                  No separate quiz required — completing 100% of modules issues your certificate.
                </p>
              )}

              {certificateCode ? (
                <Link
                  href={`/certificates/${certificateCode}`}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#15803d] hover:bg-emerald-800 text-white text-xs font-bold"
                >
                  <Award className="w-4 h-4" />
                  Open Certificate ({certificateCode})
                </Link>
              ) : (
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600">
                  Certificate locks until 100% module completion
                  {course.linkedAssessments[0] ? " + passing score on linked MCQ." : "."}
                </div>
              )}
            </div>
          </aside>

          {/* 8-col Right Main Stage */}
          <div className="lg:col-span-8 space-y-5">
            {activeModule && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-[#0c2d57] text-white">
                      {activeModule.type}
                    </span>
                    <span className="text-xs font-semibold text-slate-600 tabular-nums">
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
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-[#0c2d57] cursor-pointer"
                      >
                        <Maximize2 className="w-3.5 h-3.5" />
                        Fullscreen Viewer
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={togglingId === activeModule.id}
                      onClick={() => void toggleModule(activeModule.id)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer disabled:opacity-60 ${
                        completedSet.has(activeModule.id)
                          ? "bg-[#15803d] hover:bg-emerald-800 text-white"
                          : "bg-[#0c2d57] hover:bg-[#154c8a] text-white"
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

            {/* Inline 1–5★ Course & Faculty Feedback Form */}
            {enrollment && (
              <form
                onSubmit={handleFeedback}
                className="rounded-2xl bg-white border border-slate-200 p-6 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-extrabold text-[#0c2d57]">
                      {locale === "hi"
                        ? "संकाय एवं पाठ्यक्रम प्रतिक्रिया"
                        : "Rate Course & Faculty"}
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Updates {course.trainer.name}&apos;s live rating on the Trainer Portal.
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
                  placeholder="Share operational feedback on module clarity, depth, and examples..."
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus-ring"
                />

                {feedbackMsg && (
                  <p className="text-xs font-bold text-[#15803d]">{feedbackMsg}</p>
                )}

                <button
                  type="submit"
                  disabled={submittingFeedback}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#ea580c] hover:bg-[#c2410c] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                >
                  <Send className="w-3.5 h-3.5" />
                  {submittingFeedback ? "Submitting..." : "Submit 1–5★ Review"}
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
