"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Award,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  ClipboardCheck,
  Clock,
  ExternalLink,
  FolderOpen,
  Maximize2,
  PanelRightClose,
  PanelRightOpen,
  Star,
} from "lucide-react";
import type { LibraryFormat, ModuleType } from "@prisma/client";
import { ResourceViewerModal, type PreviewableResource } from "@/components/ResourceViewerModal";
import { BrandMark } from "@/components/ui/BrandMark";
import { ProgressRing } from "@/components/ui/ProgressRing";
import { ToastBanner, type ToastMessage } from "@/components/ui/ToastBanner";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { ThemeSwitcher } from "@/components/ui/ThemeSwitcher";
import {
  extractGoogleDrivePreviewUrl,
  extractYouTubeEmbedUrl,
  isSafeResourceUrl,
} from "@/lib/validation";
import { pickLocalized, type Locale } from "@/lib/i18n";

interface ModuleItem {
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

interface ResourceItem {
  id: string;
  titleEn: string;
  titleHi: string;
  descriptionEn: string;
  format: LibraryFormat;
  url: string;
  fileSizeBytes: number | null;
  mimeType: string | null;
}

interface LinkedAssessment {
  id: string;
  titleEn: string;
  titleHi: string;
  durationMinutes: number;
  passingScore: number;
  maxAttempts: number;
  questionCount: number;
}

interface CoursePlayerClientProps {
  locale: Locale;
  userRole: "TRAINEE" | "TRAINER" | "ADMIN";
  course: {
    id: string;
    titleEn: string;
    titleHi: string;
    descriptionEn: string;
    descriptionHi: string;
    difficulty: string;
    competency: { code: string; nameEn: string; nameHi: string };
    trainer: { name: string; division: string; avgRating: number; ratingCount: number };
  };
  modules: ModuleItem[];
  resources: ResourceItem[];
  assessments: LinkedAssessment[];
  initialCompletedIds: string[];
  initialEnrolled: boolean;
  initialCertificateCode: string | null;
}

function moduleToLibraryFormat(type: ModuleType): LibraryFormat {
  switch (type) {
    case "VIDEO":
      return "VIDEO";
    case "PPT":
      return "PPT";
    case "PDF":
      return "PDF";
    case "HTML":
      return "HTML";
    default:
      return "READING";
  }
}

type StageTab = "overview" | "resources" | "quiz" | "review";

export function CoursePlayerClient({
  locale,
  userRole,
  course,
  modules,
  resources,
  assessments,
  initialCompletedIds,
  initialEnrolled,
  initialCertificateCode,
}: CoursePlayerClientProps) {
  const router = useRouter();
  const [enrolled, setEnrolled] = useState(initialEnrolled);
  const [completedIds, setCompletedIds] = useState<string[]>(initialCompletedIds);
  const [activeIndex, setActiveIndex] = useState(0);
  const [syllabusOpen, setSyllabusOpen] = useState(true);
  const [stageTab, setStageTab] = useState<StageTab>("overview");
  const [certificateCode, setCertificateCode] = useState<string | null>(initialCertificateCode);
  const [busyModule, setBusyModule] = useState<string | null>(null);
  const [preview, setPreview] = useState<PreviewableResource | null>(null);
  const [feedbackRating, setFeedbackRating] = useState("5");
  const [feedbackComment, setFeedbackComment] = useState("");
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const canTrack = userRole === "TRAINEE" || userRole === "ADMIN";
  const progressPct =
    modules.length > 0 ? Math.round((completedIds.length / modules.length) * 100) : 0;
  const activeMod = modules[activeIndex] ?? null;
  const activeDone = activeMod ? completedIds.includes(activeMod.id) : false;
  const backHref =
    userRole === "TRAINER" ? "/trainer" : userRole === "ADMIN" ? "/admin" : "/trainee";

  async function handleEnroll() {
    const res = await fetch("/api/enrollments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ courseId: course.id }),
    });
    const json = await res.json();
    if (!res.ok) {
      setToast({ kind: "err", text: json.error ?? "Unable to enroll." });
      return;
    }
    setEnrolled(true);
    setToast({ kind: "ok", text: "Enrolled! Track lesson completion below." });
    router.refresh();
  }

  async function toggleModule(moduleId: string) {
    if (!canTrack) return;
    setBusyModule(moduleId);
    try {
      const res = await fetch("/api/enrollments", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courseId: course.id, moduleId }),
      });
      const json = await res.json();
      if (!res.ok) {
        setToast({ kind: "err", text: json.error ?? "Could not update progress." });
        return;
      }
      setEnrolled(true);
      setCompletedIds(json.enrollment.completedModuleIds ?? []);
      if (json.issuedCertificate?.code) {
        setCertificateCode(json.issuedCertificate.code);
        setToast({
          kind: "ok",
          text: `Congratulations! Certificate ${json.issuedCertificate.code} issued.`,
        });
      }
      router.refresh();
    } finally {
      setBusyModule(null);
    }
  }

  async function submitFeedback(e: FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        courseId: course.id,
        rating: Number(feedbackRating),
        comment: feedbackComment,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setToast({ kind: "err", text: json.error ?? "Unable to submit feedback." });
      return;
    }
    setFeedbackComment("");
    setToast({
      kind: "ok",
      text: `Thank you! Faculty rating updated to ${json.trainerRating.avgRating.toFixed(2)} (${json.trainerRating.ratingCount} reviews).`,
    });
    router.refresh();
  }

  function renderStage(mod: ModuleItem) {
    const title = pickLocalized(locale, mod.titleEn, mod.titleHi);
    const body = pickLocalized(locale, mod.readingBodyEn, mod.readingBodyHi);
    const safe = mod.contentUrl ? isSafeResourceUrl(mod.contentUrl) : false;
    const yt = safe ? extractYouTubeEmbedUrl(mod.contentUrl) : null;
    const drive = safe ? extractGoogleDrivePreviewUrl(mod.contentUrl) : null;
    const lower = mod.contentUrl.toLowerCase();

    if (mod.type === "READING" || (!safe && body)) {
      return (
        <div className="bg-surface border border-edge rounded-md p-6 sm:p-10 text-sm sm:text-[15px] text-ink leading-7 whitespace-pre-wrap min-h-[300px]">
          <div className="max-w-prose mx-auto">
            {body || "No reading body supplied for this module."}
          </div>
        </div>
      );
    }
    if (yt) {
      return (
        <div className="aspect-video w-full rounded-md overflow-hidden bg-black border border-edge-strong">
          <iframe src={yt} title={title} className="w-full h-full" allowFullScreen />
        </div>
      );
    }
    if (drive) {
      return (
        <div className="h-[62vh] w-full rounded-md overflow-hidden bg-surface border border-edge-strong">
          <iframe
            src={drive}
            title={title}
            className="w-full h-full"
            sandbox="allow-scripts allow-same-origin allow-popups"
          />
        </div>
      );
    }
    if (safe && (lower.endsWith(".mp4") || lower.endsWith(".webm"))) {
      return (
        <video
          controls
          src={mod.contentUrl}
          className="w-full max-h-[62vh] rounded-md bg-black border border-edge-strong"
        />
      );
    }
    if (
      safe &&
      (mod.contentUrl.startsWith("/resources/") ||
        (mod.contentUrl.startsWith("/uploads/") &&
          (lower.endsWith(".html") || lower.endsWith(".pdf"))))
    ) {
      return (
        <div className="h-[64vh] w-full rounded-md overflow-hidden bg-surface border border-edge-strong">
          <iframe
            src={mod.contentUrl}
            title={title}
            className="w-full h-full"
            sandbox="allow-scripts allow-same-origin"
          />
        </div>
      );
    }
    if (safe) {
      return (
        <div className="bg-elevated border border-edge rounded-md p-10 text-center space-y-4">
          <p className="text-base font-bold text-ink">External {mod.type} Resource</p>
          <p className="text-xs text-ink-secondary max-w-md mx-auto">
            This resource is hosted externally and opens securely in a new tab.
          </p>
          <a
            href={mod.contentUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-accent text-accent-fg text-xs font-semibold"
          >
            <span>Open External Resource</span>
            <ExternalLink className="w-4 h-4" />
          </a>
        </div>
      );
    }
    return (
      <div className="bg-elevated border border-edge rounded-md p-10 text-center text-xs text-ink-muted">
        No media link attached to this lesson.
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-canvas">
      {/* Distraction-Free Midnight Academia Learning Bar */}
      <header className="sticky top-0 z-40 bg-inverse text-ink-inverse border-b border-edge-strong">
        <div className="tricolor-strip" aria-hidden="true" />
        <div className="max-w-[1440px] mx-auto px-3 sm:px-6 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href={backHref}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-white/10 hover:bg-white/20 text-xs font-semibold shrink-0"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">My Learning</span>
            </Link>
            <div className="hidden md:block">
              <BrandMark size={28} variant="light" />
            </div>
            <div className="min-w-0">
              <h1 className="font-editorial text-base font-semibold truncate text-[#eceae3]">
                {pickLocalized(locale, course.titleEn, course.titleHi)}
              </h1>
              <p className="text-xs text-[#c9a44c] truncate hidden sm:block">
                {course.competency.code} · {course.trainer.name}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <ThemeSwitcher compact variant="inverse" />
            {canTrack && !enrolled && (
              <button
                type="button"
                onClick={handleEnroll}
                className="px-3.5 py-1.5 rounded-md bg-accent hover:bg-accent-hover text-accent-fg text-xs font-semibold cursor-pointer"
              >
                Enroll
              </button>
            )}
            {canTrack && enrolled && (
              <div className="hidden sm:flex items-center gap-2 text-xs tabular-nums">
                <div className="w-24 h-1.5 bg-white/20 rounded-full overflow-hidden">
                  <div className="h-full bg-[#2fa877]" style={{ width: `${progressPct}%` }} />
                </div>
                <span className="font-bold text-[#c9a44c]">{progressPct}%</span>
              </div>
            )}
            {certificateCode && (
              <Link
                href={`/certificates/${certificateCode}`}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-accent hover:bg-accent-hover text-accent-fg text-xs font-semibold"
              >
                <Award className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Certificate</span>
              </Link>
            )}
            <button
              type="button"
              onClick={() => setSyllabusOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-white/10 hover:bg-white/20 text-xs font-semibold cursor-pointer"
              aria-label={syllabusOpen ? "Hide lesson sidebar" : "Show lesson sidebar"}
            >
              {syllabusOpen ? (
                <PanelRightClose className="w-4 h-4" />
              ) : (
                <PanelRightOpen className="w-4 h-4" />
              )}
              <span className="hidden md:inline">Lessons</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Split Area (Stage Left, Syllabus Right) */}
      <main id="main-content" className="flex-1 max-w-[1440px] w-full mx-auto px-3 sm:px-6 py-5 pb-24 space-y-4">
        <ToastBanner toast={toast} onDismiss={() => setToast(null)} />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* LEFT: Lesson Stage + Below-Stage Tabs */}
          <div className={`${syllabusOpen ? "lg:col-span-8 xl:col-span-9" : "lg:col-span-12"} space-y-5`}>
            {activeMod && (
              <div className="card-surface rounded-md p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold uppercase text-accent inline-flex items-center gap-1.5 tabular-nums">
                      Lesson {activeIndex + 1} of {modules.length} · {activeMod.type} ·{" "}
                      <Clock className="w-3.5 h-3.5" /> {activeMod.durationMinutes} min
                    </p>
                    <h2 className="text-lg font-extrabold text-ink mt-0.5">
                      {pickLocalized(locale, activeMod.titleEn, activeMod.titleHi)}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setPreview({
                        title: pickLocalized(locale, activeMod.titleEn, activeMod.titleHi),
                        format: moduleToLibraryFormat(activeMod.type),
                        url: activeMod.contentUrl,
                        readingBody: pickLocalized(
                          locale,
                          activeMod.readingBodyEn,
                          activeMod.readingBodyHi
                        ),
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-edge-strong text-xs font-semibold text-ink hover:bg-elevated cursor-pointer"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                    Pop Out
                  </button>
                </div>

                {renderStage(activeMod)}
              </div>
            )}

            {/* Below-Stage Coursera Tabs */}
            <div className="card-surface rounded-md overflow-hidden">
              <div className="flex overflow-x-auto border-b border-edge px-3" role="tablist">
                {(
                  [
                    ["overview", "Overview"],
                    ["resources", `Resources (${resources.length})`],
                    ["quiz", `Assessments (${assessments.length})`],
                    ["review", "Rate & Review"],
                  ] as Array<[StageTab, string]>
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={stageTab === key}
                    onClick={() => setStageTab(key)}
                    className={`px-4 py-3 text-xs font-bold border-b-2 whitespace-nowrap cursor-pointer transition-colors ${
                      stageTab === key
                        ? "border-accent text-accent"
                        : "border-transparent text-ink-secondary hover:text-ink"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="p-5">
                {stageTab === "overview" && (
                  <div className="space-y-4">
                    <p className="text-sm text-ink-secondary leading-relaxed max-w-prose">
                      {pickLocalized(locale, course.descriptionEn, course.descriptionHi)}
                    </p>
                    <div className="flex flex-wrap items-center gap-4 text-xs text-ink-secondary pt-2 border-t border-edge">
                      <span>
                        <strong className="text-ink">Instructor:</strong> {course.trainer.name} ({course.trainer.division})
                      </span>
                      <span className="inline-flex items-center gap-1 font-bold text-gold tabular-nums">
                        <Star className="w-3.5 h-3.5 fill-current" />
                        {course.trainer.avgRating.toFixed(2)} ({course.trainer.ratingCount})
                      </span>
                      <StatusBadge status="NEUTRAL" label={course.difficulty} dot={false} />
                    </div>
                  </div>
                )}

                {stageTab === "resources" && (
                  resources.length === 0 ? (
                    <p className="text-xs text-ink-muted">No supplementary library resources attached.</p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {resources.map((r) => (
                        <div
                          key={r.id}
                          className="rounded-md border border-edge bg-elevated p-3.5 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <StatusBadge status="INFO" label={r.format} dot={false} />
                            <p className="text-xs font-bold text-ink truncate mt-1">
                              {pickLocalized(locale, r.titleEn, r.titleHi)}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setPreview({
                                title: pickLocalized(locale, r.titleEn, r.titleHi),
                                format: r.format,
                                url: r.url,
                                description: r.descriptionEn,
                                fileSizeBytes: r.fileSizeBytes,
                                mimeType: r.mimeType,
                              })
                            }
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-accent text-accent-fg text-xs font-semibold cursor-pointer shrink-0"
                          >
                            <FolderOpen className="w-3.5 h-3.5" />
                            View
                          </button>
                        </div>
                      ))}
                    </div>
                  )
                )}

                {stageTab === "quiz" && (
                  assessments.length === 0 ? (
                    <p className="text-xs text-ink-muted">
                      Complete all lessons to finish this course (no linked quiz required).
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {assessments.map((a) => (
                        <div key={a.id} className="rounded-md border border-edge bg-elevated p-4 space-y-2.5">
                          <p className="text-sm font-bold text-ink flex items-center gap-1.5">
                            <ClipboardCheck className="w-4 h-4 text-accent" />
                            {pickLocalized(locale, a.titleEn, a.titleHi)}
                          </p>
                          <p className="text-xs text-ink-muted tabular-nums">
                            {a.questionCount} Qs · {a.durationMinutes} min · Pass {a.passingScore}%
                          </p>
                          <Link
                            href={`/assessments/${a.id}`}
                            className="inline-block px-4 py-2 rounded-md bg-accent text-accent-fg text-xs font-semibold"
                          >
                            Launch Proctored Quiz
                          </Link>
                        </div>
                      ))}
                    </div>
                  )
                )}

                {stageTab === "review" && (
                  canTrack && enrolled ? (
                    <form onSubmit={submitFeedback} className="space-y-3 max-w-xl">
                      <div className="flex items-center gap-3">
                        <label className="text-xs font-semibold text-ink-secondary">Rating:</label>
                        <select
                          value={feedbackRating}
                          onChange={(e) => setFeedbackRating(e.target.value)}
                          className="px-2.5 py-1.5 text-xs border border-edge-strong rounded-md bg-surface"
                        >
                          <option value="5">5 — Excellent</option>
                          <option value="4">4 — Good</option>
                          <option value="3">3 — Satisfactory</option>
                          <option value="2">2 — Needs Improvement</option>
                          <option value="1">1 — Poor</option>
                        </select>
                      </div>
                      <textarea
                        required
                        minLength={3}
                        rows={3}
                        value={feedbackComment}
                        onChange={(e) => setFeedbackComment(e.target.value)}
                        placeholder="Share concise feedback for faculty…"
                        className="w-full px-3 py-2 text-xs border border-edge-strong rounded-md"
                      />
                      <button
                        type="submit"
                        className="px-4 py-2 rounded-md bg-accent hover:bg-accent-hover text-accent-fg text-xs font-semibold cursor-pointer"
                      >
                        Submit Feedback
                      </button>
                    </form>
                  ) : (
                    <p className="text-xs text-ink-muted">
                      Enroll in this course to submit ratings and reviews for faculty.
                    </p>
                  )
                )}
              </div>
            </div>
          </div>

          {/* RIGHT: Collapsible Lesson Sidebar */}
          {syllabusOpen && (
            <aside className="lg:col-span-4 xl:col-span-3 lg:sticky lg:top-20">
              <div className="card-surface rounded-md overflow-hidden">
                <div className="px-4 py-3.5 border-b border-edge flex items-center justify-between">
                  <div>
                    <h2 className="text-xs font-bold uppercase tracking-wider text-ink">
                      Course Syllabus
                    </h2>
                    <p className="text-[11px] text-ink-muted tabular-nums">
                      {completedIds.length} of {modules.length} completed
                    </p>
                  </div>
                  {canTrack && <ProgressRing value={progressPct} size={40} strokeWidth={4} />}
                </div>
                <div className="divide-y divide-edge max-h-[68vh] overflow-y-auto">
                  {modules.map((mod, idx) => {
                    const done = completedIds.includes(mod.id);
                    const isActive = idx === activeIndex;
                    return (
                      <button
                        key={mod.id}
                        type="button"
                        onClick={() => setActiveIndex(idx)}
                        className={`w-full text-left px-4 py-3 flex items-start gap-2.5 transition-colors cursor-pointer ${
                          isActive
                            ? "bg-accent-soft border-l-4 border-l-accent"
                            : "hover:bg-elevated"
                        }`}
                      >
                        {done ? (
                          <CheckCircle2 className="w-4 h-4 text-accent shrink-0 mt-0.5" />
                        ) : (
                          <Circle className="w-4 h-4 text-ink-inverse/80 shrink-0 mt-0.5" />
                        )}
                        <div className="min-w-0">
                          <p className="text-[11px] font-bold uppercase text-accent tabular-nums">
                            {idx + 1}. {mod.type} · {mod.durationMinutes} min
                          </p>
                          <p className="text-xs font-semibold text-ink leading-snug">
                            {pickLocalized(locale, mod.titleEn, mod.titleHi)}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </aside>
          )}
        </div>
      </main>

      {/* Sticky Bottom Completion Bar */}
      {activeMod && (
        <div className="fixed bottom-0 inset-x-0 z-30 bg-surface border-t border-edge shadow-[0_-4px_16px_rgba(14,17,16,0.18)] safe-pb">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
            <button
              type="button"
              disabled={activeIndex === 0}
              onClick={() => setActiveIndex((i) => Math.max(0, i - 1))}
              className="inline-flex items-center gap-1 px-3.5 py-2 rounded-md border border-edge-strong text-xs font-semibold text-ink disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Previous</span>
            </button>

            {canTrack && (
              <button
                type="button"
                disabled={busyModule === activeMod.id}
                onClick={() => toggleModule(activeMod.id)}
                className={`inline-flex items-center gap-2 px-5 py-2 rounded-md text-xs font-semibold cursor-pointer disabled:opacity-50 transition-colors ${
                  activeDone
                    ? "bg-status-ok-bg border border-status-ok-border text-status-ok-fg hover:bg-status-ok-bg"
                    : "bg-accent hover:bg-accent-hover text-accent-fg"
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {busyModule === activeMod.id
                    ? "Saving…"
                    : activeDone
                      ? "Completed ✓"
                      : "Mark Complete"}
                </span>
              </button>
            )}

            <button
              type="button"
              disabled={activeIndex >= modules.length - 1}
              onClick={() => setActiveIndex((i) => Math.min(modules.length - 1, i + 1))}
              className="inline-flex items-center gap-1 px-3.5 py-2 rounded-md border border-edge-strong text-xs font-semibold text-ink disabled:opacity-40 cursor-pointer"
            >
              <span>Next</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      <ResourceViewerModal resource={preview} onClose={() => setPreview(null)} />
    </div>
  );
}
