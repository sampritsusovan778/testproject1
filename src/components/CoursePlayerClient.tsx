"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Award,
  CheckCircle2,
  Circle,
  ClipboardCheck,
  Clock,
  Eye,
  FolderOpen,
  Star,
} from "lucide-react";
import type { LibraryFormat, ModuleType } from "@prisma/client";
import { ResourceViewerModal, type PreviewableResource } from "@/components/ResourceViewerModal";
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
  const [certificateCode, setCertificateCode] = useState<string | null>(initialCertificateCode);
  const [busyModule, setBusyModule] = useState<string | null>(null);
  const [preview, setPreview] = useState<PreviewableResource | null>(null);
  const [feedbackRating, setFeedbackRating] = useState("5");
  const [feedbackComment, setFeedbackComment] = useState("");
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const canTrack = userRole === "TRAINEE" || userRole === "ADMIN";
  const progressPct =
    modules.length > 0 ? Math.round((completedIds.length / modules.length) * 100) : 0;

  async function handleEnroll() {
    setError(null);
    const res = await fetch("/api/enrollments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ courseId: course.id }),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error ?? "Unable to enroll.");
      return;
    }
    setEnrolled(true);
    router.refresh();
  }

  async function toggleModule(moduleId: string) {
    if (!canTrack) return;
    setBusyModule(moduleId);
    setError(null);
    try {
      const res = await fetch("/api/enrollments", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courseId: course.id, moduleId }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Could not update module progress.");
        return;
      }
      setEnrolled(true);
      setCompletedIds(json.enrollment.completedModuleIds ?? []);
      if (json.issuedCertificate?.code) {
        setCertificateCode(json.issuedCertificate.code);
      }
      router.refresh();
    } finally {
      setBusyModule(null);
    }
  }

  async function submitFeedback(e: FormEvent) {
    e.preventDefault();
    setFeedbackMsg(null);
    setError(null);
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
      setError(json.error ?? "Unable to submit feedback.");
      return;
    }
    setFeedbackComment("");
    setFeedbackMsg(
      `Thank you! Faculty rating updated to ${json.trainerRating.avgRating.toFixed(2)} (${json.trainerRating.ratingCount} reviews).`
    );
    router.refresh();
  }

  return (
    <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="bg-[#0b2545] text-white rounded-lg p-6 border-b-4 border-[#0e7490] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded bg-white/15 text-cyan-200 text-[10px] font-bold uppercase">
              {course.competency.code}
            </span>
            <span className="text-xs text-slate-300">{course.difficulty}</span>
          </div>
          <Link
            href={userRole === "TRAINER" ? "/trainer" : userRole === "ADMIN" ? "/admin" : "/trainee"}
            className="text-xs text-cyan-200 hover:underline"
          >
            ← Back to Workspace
          </Link>
        </div>

        <h1 className="text-2xl font-extrabold">
          {pickLocalized(locale, course.titleEn, course.titleHi)}
        </h1>
        <p className="text-sm text-slate-200 max-w-3xl">
          {pickLocalized(locale, course.descriptionEn, course.descriptionHi)}
        </p>

        <div className="flex flex-wrap items-center gap-4 pt-2 text-xs text-slate-300">
          <span>
            Faculty: <strong className="text-white">{course.trainer.name}</strong> (
            {course.trainer.division})
          </span>
          <span className="inline-flex items-center gap-1 text-amber-300 font-semibold">
            <Star className="w-3.5 h-3.5 fill-amber-300" />
            {course.trainer.avgRating.toFixed(2)} ({course.trainer.ratingCount})
          </span>
        </div>

        {canTrack && (
          <div className="pt-3 flex flex-wrap items-center gap-4">
            {!enrolled ? (
              <button
                type="button"
                onClick={handleEnroll}
                className="px-5 py-2 rounded-md bg-[#0e7490] hover:bg-[#0891b2] text-white text-xs font-semibold cursor-pointer"
              >
                Enroll in Course
              </button>
            ) : (
              <div className="flex-1 min-w-[220px] max-w-md space-y-1">
                <div className="flex justify-between text-xs font-semibold">
                  <span>Progress</span>
                  <span>{progressPct}%</span>
                </div>
                <div className="h-2 bg-white/15 rounded-full overflow-hidden">
                  <div className="h-full bg-cyan-400" style={{ width: `${progressPct}%` }} />
                </div>
              </div>
            )}

            {certificateCode && (
              <Link
                href={`/certificates/${certificateCode}`}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
              >
                <Award className="w-4 h-4" />
                View Certificate ({certificateCode})
              </Link>
            )}
          </div>
        )}
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-800 rounded-md px-4 py-3 text-xs font-medium">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Modules */}
        <div className="lg:col-span-8 space-y-4">
          <h2 className="text-base font-bold text-[#0b2545]">
            Curriculum Modules ({modules.length})
          </h2>
          <div className="space-y-3">
            {modules.map((mod, idx) => {
              const done = completedIds.includes(mod.id);
              return (
                <div
                  key={mod.id}
                  className={`bg-white border rounded-lg p-4 space-y-2 ${
                    done ? "border-emerald-300 bg-emerald-50/30" : "border-[#dbe3ec]"
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      {canTrack && (
                        <button
                          type="button"
                          disabled={busyModule === mod.id}
                          onClick={() => toggleModule(mod.id)}
                          className="mt-0.5 cursor-pointer disabled:opacity-50"
                          title={done ? "Mark incomplete" : "Mark complete"}
                        >
                          {done ? (
                            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                          ) : (
                            <Circle className="w-5 h-5 text-slate-300 hover:text-[#0e7490]" />
                          )}
                        </button>
                      )}
                      <div>
                        <p className="text-[11px] font-bold uppercase text-[#0e7490]">
                          Module {idx + 1} · {mod.type} ·{" "}
                          <Clock className="w-3 h-3 inline -mt-0.5" /> {mod.durationMinutes} min
                        </p>
                        <h3 className="text-sm font-bold text-[#0b2545]">
                          {pickLocalized(locale, mod.titleEn, mod.titleHi)}
                        </h3>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setPreview({
                          title: pickLocalized(locale, mod.titleEn, mod.titleHi),
                          format: moduleToLibraryFormat(mod.type),
                          url: mod.contentUrl,
                          readingBody: pickLocalized(locale, mod.readingBodyEn, mod.readingBodyHi),
                        })
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#0b2545] text-white text-xs font-semibold cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      {mod.type === "READING" ? "Read" : "Open"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Feedback Form */}
          {canTrack && enrolled && (
            <form
              onSubmit={submitFeedback}
              className="bg-white border border-[#dbe3ec] rounded-lg p-5 space-y-3"
            >
              <h3 className="text-sm font-bold text-[#0b2545]">Rate &amp; Review This Course</h3>
              {feedbackMsg && (
                <p className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded px-3 py-2">
                  {feedbackMsg}
                </p>
              )}
              <div className="flex items-center gap-3">
                <label className="text-xs font-semibold text-slate-700">Rating:</label>
                <select
                  value={feedbackRating}
                  onChange={(e) => setFeedbackRating(e.target.value)}
                  className="px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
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
                rows={2}
                value={feedbackComment}
                onChange={(e) => setFeedbackComment(e.target.value)}
                placeholder="Share concise feedback for faculty..."
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-md bg-[#0e7490] text-white text-xs font-semibold cursor-pointer"
              >
                Submit Feedback
              </button>
            </form>
          )}
        </div>

        {/* Sidebar: Assessments + Library */}
        <div className="lg:col-span-4 space-y-5">
          <div className="bg-white border border-[#dbe3ec] rounded-lg p-4 space-y-3">
            <h2 className="text-sm font-bold text-[#0b2545] flex items-center gap-1.5">
              <ClipboardCheck className="w-4 h-4 text-[#0e7490]" />
              Linked Assessments
            </h2>
            {assessments.length === 0 ? (
              <p className="text-xs text-slate-500">
                Complete all modules to finish this course (no linked quiz required).
              </p>
            ) : (
              assessments.map((a) => (
                <div key={a.id} className="p-3 rounded-md bg-slate-50 border border-slate-200 space-y-2">
                  <p className="text-xs font-bold text-[#0b2545]">
                    {pickLocalized(locale, a.titleEn, a.titleHi)}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {a.questionCount} Qs · {a.durationMinutes} min · Pass {a.passingScore}%
                  </p>
                  <Link
                    href={`/assessments/${a.id}`}
                    className="block text-center px-3 py-1.5 rounded bg-[#0b2545] text-white text-xs font-semibold"
                  >
                    Launch Quiz
                  </Link>
                </div>
              ))
            )}
          </div>

          <div className="bg-white border border-[#dbe3ec] rounded-lg p-4 space-y-3">
            <h2 className="text-sm font-bold text-[#0b2545] flex items-center gap-1.5">
              <FolderOpen className="w-4 h-4 text-[#0e7490]" />
              Course Resources ({resources.length})
            </h2>
            {resources.length === 0 ? (
              <p className="text-xs text-slate-500">No extra library assets attached.</p>
            ) : (
              resources.map((r) => (
                <div
                  key={r.id}
                  className="p-2.5 rounded border border-slate-200 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <span className="text-[10px] font-bold uppercase text-[#0e7490]">
                      {r.format}
                    </span>
                    <p className="text-xs font-semibold text-[#0b2545] truncate">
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
                    className="px-2.5 py-1 rounded border border-slate-300 text-[11px] font-semibold text-[#0b2545] hover:bg-slate-50 cursor-pointer shrink-0"
                  >
                    View
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <ResourceViewerModal resource={preview} onClose={() => setPreview(null)} />
    </main>
  );
}
