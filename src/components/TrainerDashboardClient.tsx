"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Eye,
  FolderOpen,
  Plus,
  Presentation,
  RotateCcw,
  ShieldAlert,
  Star,
  Trash2,
  Upload,
} from "lucide-react";
import type { LibraryFormat, ModuleType, ProctoringStatus } from "@prisma/client";
import { ResourceViewerModal, type PreviewableResource } from "@/components/ResourceViewerModal";
import { pickLocalized, type Locale } from "@/lib/i18n";
import { formatBytes, formatDateTime } from "@/lib/format";

interface CompetencyOption {
  id: string;
  code: string;
  nameEn: string;
  nameHi: string;
}

interface TrainerCourseDTO {
  id: string;
  titleEn: string;
  titleHi: string;
  descriptionEn: string;
  descriptionHi: string;
  difficulty: string;
  isPublished: boolean;
  competencyId: string;
  competency: CompetencyOption;
  modules: Array<{
    id: string;
    titleEn: string;
    titleHi: string;
    type: ModuleType;
    contentUrl: string;
    readingBodyEn: string;
    durationMinutes: number;
  }>;
  enrollmentCount: number;
  certificateCount: number;
  roster: Array<{
    traineeName: string;
    division: string;
    progressPct: number;
    status: string;
  }>;
}

interface LibraryDTO {
  id: string;
  titleEn: string;
  titleHi: string;
  descriptionEn: string;
  format: LibraryFormat;
  url: string;
  courseId: string | null;
  courseTitleEn: string | null;
  competencyCode: string | null;
  fileSizeBytes: number | null;
  mimeType: string | null;
  trainerId: string;
  trainerName: string;
  createdAt: string;
}

interface AssessmentDTO {
  id: string;
  titleEn: string;
  titleHi: string;
  isBaseline: boolean;
  durationMinutes: number;
  passingScore: number;
  maxAttempts: number;
  enableProctoring: boolean;
  requireWebcam: boolean;
  questionCount: number;
  courseTitleEn: string | null;
  rollups: {
    total: number;
    clean: number;
    flagged: number;
    autoSubmitted: number;
  };
  submissions: Array<{
    id: string;
    traineeId: string;
    traineeName: string;
    traineeDivision: string;
    attemptNumber: number;
    scorePct: number;
    passed: boolean;
    proctoringStatus: ProctoringStatus;
    violationLogs: Array<{ timestamp: string; type: string; detail: string }>;
    submittedAt: string;
  }>;
}

interface TrainerDashboardClientProps {
  locale: Locale;
  user: { id: string; name: string; email: string; role: string; division: string };
  initialProfile: {
    qualifications: string;
    experienceYears: number;
    bio: string;
    subjectExpertiseTags: string[];
    avgRating: number;
    ratingCount: number;
  };
  feedbacks: Array<{
    id: string;
    rating: number;
    comment: string;
    traineeName: string;
    courseTitleEn: string;
    createdAt: string;
  }>;
  competencies: CompetencyOption[];
  courses: TrainerCourseDTO[];
  library: LibraryDTO[];
  assessments: AssessmentDTO[];
}

type TabKey = "courses" | "library" | "assessments" | "profile";

const LIBRARY_FORMATS: LibraryFormat[] = ["PDF", "PPT", "VIDEO", "HTML", "READING", "LINK"];

export function TrainerDashboardClient({
  locale,
  user,
  initialProfile,
  feedbacks,
  competencies,
  courses: initialCourses,
  library: initialLibrary,
  assessments: initialAssessments,
}: TrainerDashboardClientProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TabKey>("courses");
  const [toast, setToast] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [preview, setPreview] = useState<PreviewableResource | null>(null);

  // Courses state
  const [courses, setCourses] = useState(initialCourses);
  const [courseTitleEn, setCourseTitleEn] = useState("");
  const [courseTitleHi, setCourseTitleHi] = useState("");
  const [courseDescEn, setCourseDescEn] = useState("");
  const [courseCompId, setCourseCompId] = useState(competencies[0]?.id ?? "");
  const [courseDifficulty, setCourseDifficulty] = useState<"Beginner" | "Intermediate" | "Advanced">("Intermediate");
  const [moduleTitleEn, setModuleTitleEn] = useState("");
  const [moduleType, setModuleType] = useState<ModuleType>("READING");
  const [moduleUrl, setModuleUrl] = useState("");
  const [moduleBody, setModuleBody] = useState("");
  const [creatingCourse, setCreatingCourse] = useState(false);

  // Library state
  const [library, setLibrary] = useState(initialLibrary);
  const [libFormatFilter, setLibFormatFilter] = useState<"ALL" | LibraryFormat>("ALL");
  const [libCourseFilter, setLibCourseFilter] = useState<string>("ALL");
  const [libMode, setLibMode] = useState<"upload" | "url" | "deck">("url");
  const [libTitleEn, setLibTitleEn] = useState("");
  const [libDescEn, setLibDescEn] = useState("");
  const [libFormat, setLibFormat] = useState<LibraryFormat>("PDF");
  const [libUrl, setLibUrl] = useState("");
  const [libCourseId, setLibCourseId] = useState("");
  const [libCompId, setLibCompId] = useState(competencies[0]?.id ?? "");
  const [uploadingFile, setUploadingFile] = useState(false);
  const [libFileMeta, setLibFileMeta] = useState<{ fileSizeBytes: number; mimeType: string } | null>(null);

  // Assessments state
  const [assessments, setAssessments] = useState(initialAssessments);
  const [aTitleEn, setATitleEn] = useState("");
  const [aCourseId, setACourseId] = useState("");
  const [aDuration, setADuration] = useState("20");
  const [aPassing, setAPassing] = useState("60");
  const [aMaxAttempts, setAMaxAttempts] = useState("3");
  const [aPromptEn, setAPromptEn] = useState("");
  const [aOptions, setAOptions] = useState(["", "", "", ""]);
  const [aCorrectIdx, setACorrectIdx] = useState("0");
  const [expandedLogs, setExpandedLogs] = useState<string | null>(null);

  // Profile state
  const [qualifications, setQualifications] = useState(initialProfile.qualifications);
  const [experienceYears, setExperienceYears] = useState(String(initialProfile.experienceYears));
  const [bio, setBio] = useState(initialProfile.bio);
  const [tagsInput, setTagsInput] = useState(initialProfile.subjectExpertiseTags.join(", "));
  const [savingProfile, setSavingProfile] = useState(false);

  function notify(kind: "ok" | "err", text: string) {
    setToast({ kind, text });
  }

  async function refreshAll() {
    router.refresh();
    const [cRes, lRes, aRes] = await Promise.all([
      fetch("/api/courses", { cache: "no-store" }),
      fetch("/api/library", { cache: "no-store" }),
      fetch("/api/assessments", { cache: "no-store" }),
    ]);
    if (cRes.ok) {
      const cj = await cRes.json();
      setCourses(
        (cj.courses ?? []).map((c: Record<string, unknown>) => ({
          ...(c as unknown as TrainerCourseDTO),
          enrollmentCount: ((c._count as { enrollments?: number })?.enrollments ?? 0),
          certificateCount: ((c._count as { certificates?: number })?.certificates ?? 0),
          roster: (
            (c.enrollments as Array<{
              trainee?: { name: string; division: string };
              progressPct: number;
              status: string;
            }>) ?? []
          ).map((e) => ({
            traineeName: e.trainee?.name ?? "Trainee",
            division: e.trainee?.division ?? "",
            progressPct: e.progressPct,
            status: e.status,
          })),
        }))
      );
    }
    if (lRes.ok) {
      const lj = await lRes.json();
      setLibrary(
        (lj.resources ?? []).map((r: Record<string, unknown>) => ({
          id: String(r.id),
          titleEn: String(r.titleEn),
          titleHi: String(r.titleHi ?? ""),
          descriptionEn: String(r.descriptionEn ?? ""),
          format: r.format as LibraryFormat,
          url: String(r.url),
          courseId: (r.courseId as string | null) ?? null,
          courseTitleEn: (r.course as { titleEn?: string } | null)?.titleEn ?? null,
          competencyCode: (r.competency as { code?: string } | null)?.code ?? null,
          fileSizeBytes: (r.fileSizeBytes as number | null) ?? null,
          mimeType: (r.mimeType as string | null) ?? null,
          trainerId: String(r.trainerId),
          trainerName: (r.trainer as { name?: string } | null)?.name ?? user.name,
          createdAt: String(r.createdAt),
        }))
      );
    }
    if (aRes.ok) {
      const aj = await aRes.json();
      setAssessments(
        (aj.assessments ?? []).map((a: Record<string, unknown>) => ({
          id: String(a.id),
          titleEn: String(a.titleEn),
          titleHi: String(a.titleHi ?? ""),
          isBaseline: Boolean(a.isBaseline),
          durationMinutes: Number(a.durationMinutes),
          passingScore: Number(a.passingScore),
          maxAttempts: Number(a.maxAttempts),
          enableProctoring: Boolean(a.enableProctoring),
          requireWebcam: Boolean(a.requireWebcam),
          questionCount: Array.isArray(a.questions) ? a.questions.length : 0,
          courseTitleEn: (a.course as { titleEn?: string } | null)?.titleEn ?? null,
          rollups: (a.rollups as AssessmentDTO["rollups"]) ?? {
            total: 0,
            clean: 0,
            flagged: 0,
            autoSubmitted: 0,
          },
          submissions: (
            (a.submissions as Array<{
              id: string;
              traineeId: string;
              trainee?: { name: string; division: string };
              attemptNumber: number;
              scorePct: number;
              passed: boolean;
              proctoringStatus: ProctoringStatus;
              violationLogsJson?: Array<{ timestamp: string; type: string; detail: string }>;
              submittedAt: string;
            }>) ?? []
          ).map((s) => ({
            id: s.id,
            traineeId: s.traineeId,
            traineeName: s.trainee?.name ?? "Trainee",
            traineeDivision: s.trainee?.division ?? "",
            attemptNumber: s.attemptNumber,
            scorePct: s.scorePct,
            passed: s.passed,
            proctoringStatus: s.proctoringStatus,
            violationLogs: Array.isArray(s.violationLogsJson) ? s.violationLogsJson : [],
            submittedAt: s.submittedAt,
          })),
        }))
      );
    }
  }

  async function handleCreateCourse(e: FormEvent) {
    e.preventDefault();
    setCreatingCourse(true);
    setToast(null);
    try {
      const modules = moduleTitleEn.trim()
        ? [
            {
              orderIndex: 0,
              titleEn: moduleTitleEn.trim(),
              titleHi: moduleTitleEn.trim(),
              type: moduleType,
              contentUrl: moduleUrl.trim(),
              readingBodyEn: moduleBody,
              durationMinutes: 20,
            },
          ]
        : [];

      const res = await fetch("/api/courses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          titleEn: courseTitleEn,
          titleHi: courseTitleHi,
          descriptionEn: courseDescEn,
          competencyId: courseCompId,
          difficulty: courseDifficulty,
          isPublished: false,
          modules,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        notify("err", json.error ?? "Failed to create course.");
        return;
      }
      setCourseTitleEn("");
      setCourseTitleHi("");
      setCourseDescEn("");
      setModuleTitleEn("");
      setModuleUrl("");
      setModuleBody("");
      notify("ok", "Draft course created. Publish it whenever ready to show on the homepage.");
      await refreshAll();
    } finally {
      setCreatingCourse(false);
    }
  }

  async function handleTogglePublish(course: TrainerCourseDTO) {
    const res = await fetch(`/api/courses/${course.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isPublished: !course.isPublished }),
    });
    const json = await res.json();
    if (!res.ok) {
      notify("err", json.error ?? "Could not update publish state.");
      return;
    }
    notify("ok", !course.isPublished ? "Course published live!" : "Course moved back to draft.");
    await refreshAll();
  }

  async function handleDeleteCourse(courseId: string) {
    const res = await fetch(`/api/courses/${courseId}`, { method: "DELETE" });
    const json = await res.json();
    if (!res.ok) {
      notify("err", json.error ?? "Cannot delete course.");
      return;
    }
    notify("ok", "Course deleted.");
    await refreshAll();
  }

  async function handleFileUpload(file: File | undefined) {
    if (!file) return;
    setUploadingFile(true);
    setToast(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) {
        notify("err", json.error ?? "Upload failed.");
        return;
      }
      setLibUrl(json.url);
      setLibFileMeta({ fileSizeBytes: json.fileSizeBytes, mimeType: json.mimeType });
      if (!libTitleEn) setLibTitleEn(file.name.replace(/\.[^.]+$/, ""));
      notify("ok", `Uploaded ${json.fileName} (${formatBytes(json.fileSizeBytes)}). Click Save Resource to publish.`);
    } finally {
      setUploadingFile(false);
    }
  }

  async function handleSaveLibrary(e: FormEvent) {
    e.preventDefault();
    setToast(null);
    const finalUrl =
      libMode === "deck" && !libUrl.trim()
        ? "/resources/doppler-radar-briefing.html"
        : libUrl.trim();
    const res = await fetch("/api/library", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        titleEn: libTitleEn,
        descriptionEn: libDescEn,
        format: libMode === "deck" ? "HTML" : libFormat,
        url: finalUrl,
        courseId: libCourseId || null,
        competencyId: libCompId || null,
        fileSizeBytes: libFileMeta?.fileSizeBytes ?? null,
        mimeType: libFileMeta?.mimeType ?? null,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      notify("err", json.error ?? "Could not save resource.");
      return;
    }
    setLibTitleEn("");
    setLibDescEn("");
    setLibUrl("");
    setLibFileMeta(null);
    notify("ok", "Resource added to shared faculty library.");
    await refreshAll();
  }

  async function handleDeleteLibrary(id: string) {
    const res = await fetch(`/api/library/${id}`, { method: "DELETE" });
    const json = await res.json();
    if (!res.ok) {
      notify("err", json.error ?? "Could not delete resource.");
      return;
    }
    notify("ok", "Resource removed.");
    await refreshAll();
  }

  async function handleCreateAssessment(e: FormEvent) {
    e.preventDefault();
    const cleanOpts = aOptions.map((o) => o.trim()).filter(Boolean);
    if (cleanOpts.length < 2) {
      notify("err", "Provide at least 2 answer options for the starter question.");
      return;
    }
    const res = await fetch("/api/assessments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        titleEn: aTitleEn,
        courseId: aCourseId || null,
        durationMinutes: Number(aDuration) || 20,
        passingScore: Number(aPassing) || 60,
        maxAttempts: Number(aMaxAttempts) || 3,
        enableProctoring: true,
        requireWebcam: true,
        questions: [
          {
            orderIndex: 0,
            promptEn: aPromptEn,
            optionsEn: cleanOpts,
            correctIndex: Math.min(Number(aCorrectIdx) || 0, cleanOpts.length - 1),
          },
        ],
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      notify("err", json.error ?? "Could not create assessment.");
      return;
    }
    setATitleEn("");
    setAPromptEn("");
    setAOptions(["", "", "", ""]);
    notify("ok", "Proctored assessment created.");
    await refreshAll();
  }

  async function handleResetAttempt(assessmentId: string, traineeId: string) {
    const res = await fetch(
      `/api/assessments/${assessmentId}?resetUserId=${encodeURIComponent(traineeId)}`,
      { method: "DELETE" }
    );
    const json = await res.json();
    if (!res.ok) {
      notify("err", json.error ?? "Could not reset attempt.");
      return;
    }
    notify("ok", `Reset latest attempt #${json.attemptNumber}.`);
    await refreshAll();
  }

  async function handleDeleteAssessment(assessmentId: string) {
    const res = await fetch(`/api/assessments/${assessmentId}`, { method: "DELETE" });
    const json = await res.json();
    if (!res.ok) {
      notify("err", json.error ?? "Could not delete assessment.");
      return;
    }
    notify("ok", "Assessment deleted.");
    await refreshAll();
  }

  async function handleSaveProfile(e: FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const tags = tagsInput
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);
      const res = await fetch("/api/trainer/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          qualifications,
          experienceYears: Number(experienceYears) || 0,
          bio,
          subjectExpertiseTags: tags,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        notify("err", json.error ?? "Could not update profile.");
        return;
      }
      setTagsInput((json.profile.subjectExpertiseTags ?? []).join(", "));
      notify("ok", "Faculty profile & expertise tags updated.");
      router.refresh();
    } finally {
      setSavingProfile(false);
    }
  }

  const filteredLibrary = library.filter((item) => {
    if (libFormatFilter !== "ALL" && item.format !== libFormatFilter) return false;
    if (libCourseFilter !== "ALL") {
      if (libCourseFilter === "NONE" && item.courseId !== null) return false;
      if (libCourseFilter !== "NONE" && item.courseId !== libCourseFilter) return false;
    }
    return true;
  });

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <section className="bg-[#0b2545] text-white rounded-lg p-6 border-b-4 border-[#0e7490] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-cyan-200">
            <Presentation className="w-4 h-4" />
            <span>Trainer / Faculty Studio</span>
          </div>
          <h1 className="text-2xl font-extrabold mt-1">{user.name}</h1>
          <p className="text-xs text-slate-300">{user.division}</p>
        </div>

        <div className="flex flex-wrap gap-3 text-center">
          <div className="bg-white/10 border border-white/15 rounded-md px-4 py-2">
            <p className="text-xl font-extrabold tabular-nums">{courses.length}</p>
            <p className="text-[10px] uppercase text-cyan-200 font-semibold">Courses</p>
          </div>
          <div className="bg-white/10 border border-white/15 rounded-md px-4 py-2">
            <p className="text-xl font-extrabold tabular-nums">{library.length}</p>
            <p className="text-[10px] uppercase text-cyan-200 font-semibold">Library</p>
          </div>
          <div className="bg-white/10 border border-white/15 rounded-md px-4 py-2">
            <p className="text-xl font-extrabold tabular-nums flex items-center justify-center gap-1">
              <Star className="w-4 h-4 text-amber-300 fill-amber-300" />
              {initialProfile.avgRating.toFixed(2)}
            </p>
            <p className="text-[10px] uppercase text-cyan-200 font-semibold">
              {initialProfile.ratingCount} Reviews
            </p>
          </div>
        </div>
      </section>

      {toast && (
        <div
          className={`px-4 py-3 rounded-md border text-xs font-medium flex items-center justify-between ${
            toast.kind === "ok"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-red-50 border-red-200 text-red-800"
          }`}
        >
          <span>{toast.text}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="underline font-semibold ml-4 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="flex flex-wrap gap-2 border-b border-[#dbe3ec] pb-3">
        {(
          [
            ["courses", `Courses & Cohort (${courses.length})`],
            ["library", `Shared Library (${library.length})`],
            ["assessments", `Assessments & Integrity (${assessments.length})`],
            ["profile", "Profile & Feedback"],
          ] as Array<[TabKey, string]>
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setActiveTab(key)}
            className={`px-3.5 py-2 rounded-md text-xs font-semibold cursor-pointer ${
              activeTab === key
                ? "bg-[#0b2545] text-white"
                : "bg-white border border-slate-300 text-slate-700 hover:bg-slate-100"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* COURSES TAB */}
      {activeTab === "courses" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5">
            <form
              onSubmit={handleCreateCourse}
              className="bg-white border border-[#dbe3ec] rounded-lg p-5 space-y-3"
            >
              <h2 className="text-sm font-bold text-[#0b2545] flex items-center gap-1.5">
                <Plus className="w-4 h-4 text-[#0e7490]" />
                Create Bilingual Course (Draft)
              </h2>
              <input
                required
                value={courseTitleEn}
                onChange={(e) => setCourseTitleEn(e.target.value)}
                placeholder="Course Title (English)"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md"
              />
              <input
                value={courseTitleHi}
                onChange={(e) => setCourseTitleHi(e.target.value)}
                placeholder="Course Title (Hindi, optional)"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md"
              />
              <textarea
                required
                minLength={10}
                rows={3}
                value={courseDescEn}
                onChange={(e) => setCourseDescEn(e.target.value)}
                placeholder="Course Description (English)"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={courseCompId}
                  onChange={(e) => setCourseCompId(e.target.value)}
                  className="px-2.5 py-2 text-xs border border-slate-300 rounded-md bg-white"
                >
                  {competencies.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.code}
                    </option>
                  ))}
                </select>
                <select
                  value={courseDifficulty}
                  onChange={(e) =>
                    setCourseDifficulty(e.target.value as "Beginner" | "Intermediate" | "Advanced")
                  }
                  className="px-2.5 py-2 text-xs border border-slate-300 rounded-md bg-white"
                >
                  <option>Beginner</option>
                  <option>Intermediate</option>
                  <option>Advanced</option>
                </select>
              </div>
              <div className="pt-2 border-t border-slate-100 space-y-2">
                <p className="text-[11px] font-bold text-slate-600">Starter Module (Optional)</p>
                <input
                  value={moduleTitleEn}
                  onChange={(e) => setModuleTitleEn(e.target.value)}
                  placeholder="Module Title"
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md"
                />
                <div className="grid grid-cols-3 gap-2">
                  <select
                    value={moduleType}
                    onChange={(e) => setModuleType(e.target.value as ModuleType)}
                    className="px-2 py-2 text-xs border border-slate-300 rounded-md bg-white"
                  >
                    <option>READING</option>
                    <option>PDF</option>
                    <option>PPT</option>
                    <option>VIDEO</option>
                    <option>HTML</option>
                  </select>
                  <input
                    value={moduleUrl}
                    onChange={(e) => setModuleUrl(e.target.value)}
                    placeholder="https:// or /resources/..."
                    className="col-span-2 px-3 py-2 text-xs border border-slate-300 rounded-md"
                  />
                </div>
                {moduleType === "READING" && (
                  <textarea
                    rows={2}
                    value={moduleBody}
                    onChange={(e) => setModuleBody(e.target.value)}
                    placeholder="Reading content body..."
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md"
                  />
                )}
              </div>
              <button
                type="submit"
                disabled={creatingCourse}
                className="w-full px-4 py-2 rounded-md bg-[#0b2545] hover:bg-[#133c6b] text-white text-xs font-semibold cursor-pointer"
              >
                {creatingCourse ? "Saving…" : "Save Draft Course"}
              </button>
            </form>
          </div>

          <div className="lg:col-span-7 space-y-4">
            {courses.map((course) => (
              <div
                key={course.id}
                className="bg-white border border-[#dbe3ec] rounded-lg p-5 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-[#0b2545] text-white">
                        {course.competency.code}
                      </span>
                      <span
                        className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                          course.isPublished
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-slate-200 text-slate-700"
                        }`}
                      >
                        {course.isPublished ? "PUBLISHED" : "DRAFT"}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-[#0b2545]">
                      {pickLocalized(locale, course.titleEn, course.titleHi)}
                    </h3>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {course.modules.length} modules · {course.enrollmentCount} enrolled ·{" "}
                      {course.certificateCount} certs issued
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/courses/${course.id}`}
                      className="px-2.5 py-1.5 rounded border border-slate-300 text-xs font-semibold text-[#0b2545] hover:bg-slate-50"
                    >
                      Open
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleTogglePublish(course)}
                      className="px-2.5 py-1.5 rounded bg-[#0e7490] hover:bg-[#0891b2] text-white text-xs font-semibold cursor-pointer"
                    >
                      {course.isPublished ? "Unpublish" : "Publish"}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteCourse(course.id)}
                      title="Delete course"
                      className="p-1.5 rounded border border-red-200 text-red-700 hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {course.roster.length > 0 && (
                  <div className="bg-slate-50 border border-slate-200 rounded-md p-3 space-y-1.5">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Cohort Progress Roster
                    </p>
                    {course.roster.slice(0, 5).map((r, i) => (
                      <div key={`${course.id}-r-${i}`} className="flex items-center justify-between text-xs">
                        <span className="text-[#0b2545] font-medium truncate">
                          {r.traineeName}{" "}
                          <span className="text-slate-400">({r.division})</span>
                        </span>
                        <span className="font-bold text-[#0e7490] tabular-nums ml-2">
                          {r.progressPct}%
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* LIBRARY TAB */}
      {activeTab === "library" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4">
            <form
              onSubmit={handleSaveLibrary}
              className="bg-white border border-[#dbe3ec] rounded-lg p-5 space-y-3"
            >
              <h2 className="text-sm font-bold text-[#0b2545] flex items-center gap-1.5">
                <FolderOpen className="w-4 h-4 text-[#0e7490]" />
                Publish Library Resource
              </h2>
              <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-md text-[11px] font-semibold">
                {(["url", "upload", "deck"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setLibMode(m)}
                    className={`py-1.5 rounded cursor-pointer ${
                      libMode === m ? "bg-white text-[#0b2545] shadow-xs" : "text-slate-600"
                    }`}
                  >
                    {m === "url" ? "HTTPS Link" : m === "upload" ? "25 MB File" : "HTML Deck"}
                  </button>
                ))}
              </div>
              <input
                required
                value={libTitleEn}
                onChange={(e) => setLibTitleEn(e.target.value)}
                placeholder="Resource Title (English)"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md"
              />
              <textarea
                rows={2}
                value={libDescEn}
                onChange={(e) => setLibDescEn(e.target.value)}
                placeholder="Short description..."
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={libFormat}
                  onChange={(e) => setLibFormat(e.target.value as LibraryFormat)}
                  className="px-2 py-2 text-xs border border-slate-300 rounded-md bg-white"
                >
                  {LIBRARY_FORMATS.map((f) => (
                    <option key={f}>{f}</option>
                  ))}
                </select>
                <select
                  value={libCompId}
                  onChange={(e) => setLibCompId(e.target.value)}
                  className="px-2 py-2 text-xs border border-slate-300 rounded-md bg-white"
                >
                  <option value="">No competency</option>
                  {competencies.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.code}
                    </option>
                  ))}
                </select>
              </div>
              <select
                value={libCourseId}
                onChange={(e) => setLibCourseId(e.target.value)}
                className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-md bg-white"
              >
                <option value="">General Library (unscoped)</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.titleEn}
                  </option>
                ))}
              </select>

              {libMode === "upload" ? (
                <label className="block border-2 border-dashed border-slate-300 rounded-md p-4 text-center text-xs text-slate-600 cursor-pointer hover:border-[#0e7490]">
                  <Upload className="w-5 h-5 mx-auto mb-1 text-[#0e7490]" />
                  <span>{uploadingFile ? "Uploading…" : "Choose file (max 25 MB)"}</span>
                  <input
                    type="file"
                    className="hidden"
                    accept=".pdf,.ppt,.pptx,.mp4,.webm,.html,.png,.jpg,.jpeg,.webp"
                    onChange={(e) => handleFileUpload(e.target.files?.[0])}
                  />
                  {libUrl && (
                    <p className="text-[10px] font-mono text-emerald-700 mt-2 truncate">{libUrl}</p>
                  )}
                </label>
              ) : (
                <input
                  required={libMode === "url"}
                  value={libUrl}
                  onChange={(e) => setLibUrl(e.target.value)}
                  placeholder={
                    libMode === "deck"
                      ? "/resources/doppler-radar-briefing.html"
                      : "https://library.wmo.int/..."
                  }
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md font-mono"
                />
              )}

              <button
                type="submit"
                className="w-full px-4 py-2 rounded-md bg-[#0e7490] hover:bg-[#0891b2] text-white text-xs font-semibold cursor-pointer"
              >
                Save to Library
              </button>
            </form>
          </div>

          <div className="lg:col-span-8 space-y-4">
            <div className="bg-white border border-[#dbe3ec] rounded-lg p-3 flex flex-wrap items-center gap-2">
              <select
                value={libCourseFilter}
                onChange={(e) => setLibCourseFilter(e.target.value)}
                className="px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
              >
                <option value="ALL">All Courses</option>
                <option value="NONE">General / Unscoped</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.titleEn}
                  </option>
                ))}
              </select>
              <select
                value={libFormatFilter}
                onChange={(e) => setLibFormatFilter(e.target.value as "ALL" | LibraryFormat)}
                className="px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
              >
                <option value="ALL">All Formats</option>
                {LIBRARY_FORMATS.map((f) => (
                  <option key={f}>{f}</option>
                ))}
              </select>
              <span className="text-[11px] text-slate-500 ml-auto">
                Showing {filteredLibrary.length} asset(s)
              </span>
            </div>

            <div className="space-y-3">
              {filteredLibrary.map((res) => (
                <div
                  key={res.id}
                  className="bg-white border border-[#dbe3ec] rounded-lg p-4 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-[#e0f2fe] text-[#0e7490]">
                        {res.format}
                      </span>
                      {res.competencyCode && (
                        <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-slate-100 text-[#0b2545]">
                          {res.competencyCode}
                        </span>
                      )}
                      {res.courseTitleEn && (
                        <span className="text-[10px] text-slate-500 truncate">
                          {res.courseTitleEn}
                        </span>
                      )}
                    </div>
                    <h3 className="text-sm font-bold text-[#0b2545] truncate">
                      {pickLocalized(locale, res.titleEn, res.titleHi)}
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      {res.trainerName} · {formatBytes(res.fileSizeBytes)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        setPreview({
                          title: pickLocalized(locale, res.titleEn, res.titleHi),
                          format: res.format,
                          url: res.url,
                          description: res.descriptionEn,
                          fileSizeBytes: res.fileSizeBytes,
                          mimeType: res.mimeType,
                        })
                      }
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-[#0b2545] text-white text-xs font-semibold cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Preview
                    </button>
                    {(user.role === "ADMIN" || res.trainerId === user.id) && (
                      <button
                        type="button"
                        onClick={() => handleDeleteLibrary(res.id)}
                        className="p-1.5 rounded border border-red-200 text-red-700 hover:bg-red-50 cursor-pointer"
                        title="Delete resource"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ASSESSMENTS TAB */}
      {activeTab === "assessments" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4">
            <form
              onSubmit={handleCreateAssessment}
              className="bg-white border border-[#dbe3ec] rounded-lg p-5 space-y-3"
            >
              <h2 className="text-sm font-bold text-[#0b2545]">Create Proctored MCQ</h2>
              <input
                required
                value={aTitleEn}
                onChange={(e) => setATitleEn(e.target.value)}
                placeholder="Assessment Title (English)"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md"
              />
              <select
                value={aCourseId}
                onChange={(e) => setACourseId(e.target.value)}
                className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-md bg-white"
              >
                <option value="">Standalone Assessment</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.titleEn}
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="number"
                  min={1}
                  max={300}
                  value={aDuration}
                  onChange={(e) => setADuration(e.target.value)}
                  placeholder="Min"
                  className="px-2 py-2 text-xs border border-slate-300 rounded-md"
                />
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={aPassing}
                  onChange={(e) => setAPassing(e.target.value)}
                  placeholder="Pass %"
                  className="px-2 py-2 text-xs border border-slate-300 rounded-md"
                />
                <input
                  type="number"
                  min={1}
                  max={5}
                  value={aMaxAttempts}
                  onChange={(e) => setAMaxAttempts(e.target.value)}
                  placeholder="Max Att."
                  className="px-2 py-2 text-xs border border-slate-300 rounded-md"
                />
              </div>
              <textarea
                required
                rows={2}
                value={aPromptEn}
                onChange={(e) => setAPromptEn(e.target.value)}
                placeholder="Starter Question Prompt"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md"
              />
              {aOptions.map((opt, idx) => (
                <input
                  key={idx}
                  value={opt}
                  onChange={(e) => {
                    const next = [...aOptions];
                    next[idx] = e.target.value;
                    setAOptions(next);
                  }}
                  placeholder={`Option ${idx + 1}`}
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-md"
                />
              ))}
              <select
                value={aCorrectIdx}
                onChange={(e) => setACorrectIdx(e.target.value)}
                className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-md bg-white"
              >
                <option value="0">Correct: Option 1</option>
                <option value="1">Correct: Option 2</option>
                <option value="2">Correct: Option 3</option>
                <option value="3">Correct: Option 4</option>
              </select>
              <button
                type="submit"
                className="w-full px-4 py-2 rounded-md bg-[#0b2545] text-white text-xs font-semibold cursor-pointer"
              >
                Create Assessment
              </button>
            </form>
          </div>

          <div className="lg:col-span-8 space-y-4">
            {assessments.map((a) => (
              <div key={a.id} className="bg-white border border-[#dbe3ec] rounded-lg p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      {a.isBaseline && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-amber-100 text-amber-900">
                          <ShieldAlert className="w-3 h-3" />
                          Protected Baseline
                        </span>
                      )}
                      <span className="text-[11px] text-slate-500">
                        {a.questionCount} Qs · {a.durationMinutes} min · Pass {a.passingScore}% · Max {a.maxAttempts} attempts
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-[#0b2545]">{a.titleEn}</h3>
                  </div>
                  {!a.isBaseline && (
                    <button
                      type="button"
                      onClick={() => handleDeleteAssessment(a.id)}
                      className="p-1.5 rounded border border-red-200 text-red-700 hover:bg-red-50 cursor-pointer"
                      title="Delete assessment"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Integrity Rollups */}
                <div className="grid grid-cols-4 gap-2 text-center text-xs">
                  <div className="bg-slate-50 border border-slate-200 rounded p-2">
                    <p className="font-extrabold text-[#0b2545]">{a.rollups.total}</p>
                    <p className="text-[10px] text-slate-500">Total</p>
                  </div>
                  <div className="bg-emerald-50 border border-emerald-200 rounded p-2">
                    <p className="font-extrabold text-emerald-800">{a.rollups.clean}</p>
                    <p className="text-[10px] text-emerald-700">Clean</p>
                  </div>
                  <div className="bg-amber-50 border border-amber-200 rounded p-2">
                    <p className="font-extrabold text-amber-800">{a.rollups.flagged}</p>
                    <p className="text-[10px] text-amber-700">Flagged</p>
                  </div>
                  <div className="bg-red-50 border border-red-200 rounded p-2">
                    <p className="font-extrabold text-red-800">{a.rollups.autoSubmitted}</p>
                    <p className="text-[10px] text-red-700">Auto-Submit</p>
                  </div>
                </div>

                {a.submissions.length > 0 && (
                  <div className="divide-y divide-slate-100 border border-slate-200 rounded-md overflow-hidden">
                    {a.submissions.map((sub) => (
                      <div key={sub.id} className="p-3 bg-white space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div>
                            <span className="font-bold text-[#0b2545]">{sub.traineeName}</span>{" "}
                            <span className="text-slate-500">
                              (Attempt #{sub.attemptNumber}) · {sub.scorePct.toFixed(1)}%
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span
                              className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                                sub.proctoringStatus === "CLEAN"
                                  ? "bg-emerald-100 text-emerald-800"
                                  : sub.proctoringStatus === "FLAGGED"
                                    ? "bg-amber-100 text-amber-800"
                                    : "bg-red-100 text-red-800"
                              }`}
                            >
                              {sub.proctoringStatus}
                            </span>
                            {sub.violationLogs.length > 0 && (
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedLogs(expandedLogs === sub.id ? null : sub.id)
                                }
                                className="text-[11px] font-semibold text-[#0e7490] hover:underline cursor-pointer"
                              >
                                Logs ({sub.violationLogs.length})
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleResetAttempt(a.id, sub.traineeId)}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-300 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                            >
                              <RotateCcw className="w-3 h-3" />
                              Reset Latest
                            </button>
                          </div>
                        </div>

                        {expandedLogs === sub.id && (
                          <div className="bg-amber-50 border border-amber-200 rounded p-2.5 space-y-1 text-[11px] text-amber-950">
                            {sub.violationLogs.map((v, idx) => (
                              <div key={idx} className="flex items-start gap-2">
                                <AlertTriangle className="w-3 h-3 shrink-0 mt-0.5 text-amber-700" />
                                <span>
                                  <strong>{v.type}</strong> ({formatDateTime(v.timestamp, locale)}):{" "}
                                  {v.detail}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* PROFILE & FEEDBACK TAB */}
      {activeTab === "profile" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleSaveProfile}
            className="lg:col-span-6 bg-white border border-[#dbe3ec] rounded-lg p-5 space-y-4"
          >
            <h2 className="text-base font-bold text-[#0b2545]">Faculty Profile &amp; Expertise</h2>
            <div>
              <label className="block text-xs font-semibold text-[#0b2545] mb-1">
                Qualifications
              </label>
              <input
                required
                value={qualifications}
                onChange={(e) => setQualifications(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#0b2545] mb-1">
                Experience (Years)
              </label>
              <input
                type="number"
                min={0}
                max={60}
                value={experienceYears}
                onChange={(e) => setExperienceYears(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#0b2545] mb-1">
                Subject Expertise Tags (comma-separated)
              </label>
              <input
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                placeholder="Doppler Radar, Cyclone Track, NWP"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#0b2545] mb-1">Bio</label>
              <textarea
                rows={4}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md"
              />
            </div>
            <button
              type="submit"
              disabled={savingProfile}
              className="px-5 py-2 rounded-md bg-[#0b2545] text-white text-xs font-semibold cursor-pointer"
            >
              {savingProfile ? "Saving…" : "Save Profile"}
            </button>
          </form>

          <div className="lg:col-span-6 bg-white border border-[#dbe3ec] rounded-lg p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#0b2545]">Live Trainee Feedback</h2>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-[#0b2545]">
                <Star className="w-4 h-4 text-amber-500 fill-amber-400" />
                {initialProfile.avgRating.toFixed(2)} ({initialProfile.ratingCount})
              </span>
            </div>
            <div className="space-y-3">
              {feedbacks.length === 0 ? (
                <p className="text-xs text-slate-500">No feedback received yet.</p>
              ) : (
                feedbacks.map((fb) => (
                  <div
                    key={fb.id}
                    className="p-3.5 rounded-md bg-slate-50 border border-slate-200 space-y-1"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-[#0b2545]">{fb.traineeName}</span>
                      <span className="font-bold text-amber-700">{fb.rating}/5 ★</span>
                    </div>
                    <p className="text-[11px] font-medium text-[#0e7490]">{fb.courseTitleEn}</p>
                    <p className="text-xs text-slate-700 leading-relaxed">{fb.comment}</p>
                    <p className="text-[10px] text-slate-400">
                      {formatDateTime(fb.createdAt, locale)}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      <ResourceViewerModal resource={preview} onClose={() => setPreview(null)} />
    </main>
  );
}
