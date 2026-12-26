"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  BookOpen,
  ClipboardCheck,
  Eye,
  FolderOpen,
  Plus,
  RotateCcw,
  ShieldAlert,
  Star,
  Trash2,
  Upload,
  UserCheck,
  Users,
} from "lucide-react";
import type { LibraryFormat, ModuleType, ProctoringStatus } from "@prisma/client";
import { ResourceViewerModal, type PreviewableResource } from "@/components/ResourceViewerModal";
import { WorkspaceShell } from "@/components/ui/WorkspaceShell";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { ToastBanner, type ToastMessage } from "@/components/ui/ToastBanner";
import { DrawerModal } from "@/components/ui/DrawerModal";
import { EmptyState } from "@/components/ui/EmptyState";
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
  const [activeTab, setActiveTab] = useState("courses");
  const [searchQuery, setSearchQuery] = useState("");
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [preview, setPreview] = useState<PreviewableResource | null>(null);

  // Authoring drawers
  const [courseFilter, setCourseFilter] = useState<"ALL" | "PUBLISHED" | "DRAFT">("ALL");
  const [courseDrawerOpen, setCourseDrawerOpen] = useState(false);
  const [libraryDrawerOpen, setLibraryDrawerOpen] = useState(false);
  const [assessmentDrawerOpen, setAssessmentDrawerOpen] = useState(false);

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
          enrollmentCount: (c._count as { enrollments?: number })?.enrollments ?? 0,
          certificateCount: (c._count as { certificates?: number })?.certificates ?? 0,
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
        setToast({ kind: "err", text: json.error ?? "Failed to create course." });
        return;
      }
      setCourseTitleEn("");
      setCourseTitleHi("");
      setCourseDescEn("");
      setModuleTitleEn("");
      setModuleUrl("");
      setModuleBody("");
      setCourseDrawerOpen(false);
      setToast({ kind: "ok", text: "Draft course created successfully." });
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
      setToast({ kind: "err", text: json.error ?? "Could not update publish status." });
      return;
    }
    setToast({
      kind: "ok",
      text: !course.isPublished ? "Course published live!" : "Course moved back to draft.",
    });
    await refreshAll();
  }

  async function handleDeleteCourse(courseId: string) {
    const res = await fetch(`/api/courses/${courseId}`, { method: "DELETE" });
    const json = await res.json();
    if (!res.ok) {
      setToast({ kind: "err", text: json.error ?? "Cannot delete course." });
      return;
    }
    setToast({ kind: "ok", text: "Course deleted." });
    await refreshAll();
  }

  async function handleFileUpload(file: File | undefined) {
    if (!file) return;
    setUploadingFile(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) {
        setToast({ kind: "err", text: json.error ?? "Upload failed." });
        return;
      }
      setLibUrl(json.url);
      setLibFileMeta({ fileSizeBytes: json.fileSizeBytes, mimeType: json.mimeType });
      if (!libTitleEn) setLibTitleEn(file.name.replace(/\.[^.]+$/, ""));
      setToast({
        kind: "ok",
        text: `Uploaded ${json.fileName} (${formatBytes(json.fileSizeBytes)}). Save resource to publish.`,
      });
    } finally {
      setUploadingFile(false);
    }
  }

  async function handleSaveLibrary(e: FormEvent) {
    e.preventDefault();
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
      setToast({ kind: "err", text: json.error ?? "Could not save resource." });
      return;
    }
    setLibTitleEn("");
    setLibDescEn("");
    setLibUrl("");
    setLibFileMeta(null);
    setLibraryDrawerOpen(false);
    setToast({ kind: "ok", text: "Resource added to shared faculty library." });
    await refreshAll();
  }

  async function handleDeleteLibrary(id: string) {
    const res = await fetch(`/api/library/${id}`, { method: "DELETE" });
    const json = await res.json();
    if (!res.ok) {
      setToast({ kind: "err", text: json.error ?? "Could not delete resource." });
      return;
    }
    setToast({ kind: "ok", text: "Resource removed." });
    await refreshAll();
  }

  async function handleCreateAssessment(e: FormEvent) {
    e.preventDefault();
    const cleanOpts = aOptions.map((o) => o.trim()).filter(Boolean);
    if (cleanOpts.length < 2) {
      setToast({ kind: "err", text: "Provide at least 2 answer options." });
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
      setToast({ kind: "err", text: json.error ?? "Could not create assessment." });
      return;
    }
    setATitleEn("");
    setAPromptEn("");
    setAOptions(["", "", "", ""]);
    setAssessmentDrawerOpen(false);
    setToast({ kind: "ok", text: "Proctored assessment created." });
    await refreshAll();
  }

  async function handleResetAttempt(assessmentId: string, traineeId: string) {
    const res = await fetch(
      `/api/assessments/${assessmentId}?resetUserId=${encodeURIComponent(traineeId)}`,
      { method: "DELETE" }
    );
    const json = await res.json();
    if (!res.ok) {
      setToast({ kind: "err", text: json.error ?? "Could not reset attempt." });
      return;
    }
    setToast({ kind: "ok", text: `Reset latest attempt #${json.attemptNumber}.` });
    await refreshAll();
  }

  async function handleDeleteAssessment(assessmentId: string) {
    const res = await fetch(`/api/assessments/${assessmentId}`, { method: "DELETE" });
    const json = await res.json();
    if (!res.ok) {
      setToast({ kind: "err", text: json.error ?? "Could not delete assessment." });
      return;
    }
    setToast({ kind: "ok", text: "Assessment deleted." });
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
        setToast({ kind: "err", text: json.error ?? "Could not update profile." });
        return;
      }
      setTagsInput((json.profile.subjectExpertiseTags ?? []).join(", "));
      setToast({ kind: "ok", text: "Faculty profile & expertise tags updated." });
      router.refresh();
    } finally {
      setSavingProfile(false);
    }
  }

  const q = searchQuery.trim().toLowerCase();
  const filteredCourses = courses.filter((c) => {
    if (courseFilter === "PUBLISHED" && !c.isPublished) return false;
    if (courseFilter === "DRAFT" && c.isPublished) return false;
    return (
      !q ||
      c.titleEn.toLowerCase().includes(q) ||
      c.competency.code.toLowerCase().includes(q)
    );
  });
  const totalEnrolled = courses.reduce((s, c) => s + c.enrollmentCount, 0);
  const allRoster = courses.flatMap((c) => c.roster);
  const avgCompletionPct =
    allRoster.length > 0
      ? Math.round(allRoster.reduce((s, r) => s + r.progressPct, 0) / allRoster.length)
      : 0;
  const ratingCounts = [5, 4, 3, 2, 1].map((star) => ({
    star,
    count: feedbacks.filter((f) => f.rating === star).length,
  }));
  const filteredLibrary = library.filter((item) => {
    if (libFormatFilter !== "ALL" && item.format !== libFormatFilter) return false;
    if (libCourseFilter !== "ALL") {
      if (libCourseFilter === "NONE" && item.courseId !== null) return false;
      if (libCourseFilter !== "NONE" && item.courseId !== libCourseFilter) return false;
    }
    if (q && !item.titleEn.toLowerCase().includes(q) && !item.format.toLowerCase().includes(q)) {
      return false;
    }
    return true;
  });

  const totalFlagged = assessments.reduce(
    (sum, a) => sum + a.rollups.flagged + a.rollups.autoSubmitted,
    0
  );

  const navItems = [
    {
      key: "courses",
      label: "Courses & Modules",
      icon: <BookOpen className="w-4 h-4" />,
      badge: courses.length,
    },
    {
      key: "library",
      label: "Shared Library",
      icon: <FolderOpen className="w-4 h-4" />,
      badge: library.length,
    },
    {
      key: "assessments",
      label: "Assessments",
      icon: <ClipboardCheck className="w-4 h-4" />,
      badge: assessments.length,
    },
    {
      key: "integrity",
      label: "Cohort & Integrity",
      icon: <Users className="w-4 h-4" />,
      badge: totalFlagged || undefined,
    },
    {
      key: "profile",
      label: "Profile & Feedback",
      icon: <UserCheck className="w-4 h-4" />,
    },
  ];

  const primaryActionButton =
    activeTab === "courses" ? (
      <button
        type="button"
        onClick={() => setCourseDrawerOpen(true)}
        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-accent hover:bg-accent-hover text-accent-fg text-xs font-semibold cursor-pointer"
      >
        <Plus className="w-3.5 h-3.5" />
        New Course
      </button>
    ) : activeTab === "library" ? (
      <button
        type="button"
        onClick={() => setLibraryDrawerOpen(true)}
        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-accent hover:bg-accent-hover text-accent-fg text-xs font-semibold cursor-pointer"
      >
        <Plus className="w-3.5 h-3.5" />
        Publish Asset
      </button>
    ) : activeTab === "assessments" ? (
      <button
        type="button"
        onClick={() => setAssessmentDrawerOpen(true)}
        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-accent hover:bg-accent-hover text-accent-fg text-xs font-semibold cursor-pointer"
      >
        <Plus className="w-3.5 h-3.5" />
        New Assessment
      </button>
    ) : null;

  return (
    <WorkspaceShell
      locale={locale}
      roleLabel="Faculty"
      roleAccentClass="bg-accent text-accent-fg"
      portalTitle="Faculty Studio"
      userName={user.name}
      userSubtitle={user.division}
      navItems={navItems}
      activeKey={activeTab}
      onSelectKey={setActiveTab}
      searchValue={searchQuery}
      onSearchChange={setSearchQuery}
      searchPlaceholder="Search courses or assets…"
      headerActions={primaryActionButton}
    >
      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />

      {/* Summary KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card-surface rounded-md p-4 border-t-4 border-t-edge-strong">
          <p className="text-xs font-semibold text-ink-muted">Courses</p>
          <p className="text-2xl font-extrabold text-ink tabular-nums mt-1">
            {courses.length}
          </p>
          <p className="text-xs text-ink-muted mt-0.5 tabular-nums">
            {courses.filter((c) => c.isPublished).length} published
          </p>
        </div>
        <div className="card-surface rounded-md p-4 border-t-4 border-t-accent">
          <p className="text-xs font-semibold text-ink-muted">Enrolled Learners</p>
          <p className="text-2xl font-extrabold text-ink tabular-nums mt-1">
            {totalEnrolled}
          </p>
          <p className="text-xs text-ink-muted mt-0.5 tabular-nums">
            Avg completion {avgCompletionPct}%
          </p>
        </div>
        <div className="card-surface rounded-md p-4 border-t-4 border-t-gold">
          <p className="text-xs font-semibold text-ink-muted">Integrity Flags</p>
          <p className="text-2xl font-extrabold text-ink tabular-nums mt-1">
            {totalFlagged}
          </p>
          <p className="text-xs text-ink-muted mt-0.5">Flagged / Auto-submitted</p>
        </div>
        <div className="card-surface rounded-md p-4 border-t-4 border-t-accent">
          <p className="text-xs font-semibold text-ink-muted">Faculty Rating</p>
          <p className="text-2xl font-extrabold text-ink tabular-nums mt-1 inline-flex items-center gap-1.5">
            <Star className="w-5 h-5 text-gold fill-current" />
            {initialProfile.avgRating.toFixed(2)}
          </p>
          <p className="text-xs text-ink-muted mt-0.5 tabular-nums">
            {initialProfile.ratingCount} trainee reviews
          </p>
        </div>
      </div>

      {/* COURSES TAB */}
      {activeTab === "courses" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex gap-1.5 bg-surface border border-edge p-1 rounded-full">
              {(["ALL", "PUBLISHED", "DRAFT"] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setCourseFilter(status)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                    courseFilter === status
                      ? "bg-accent text-accent-fg"
                      : "text-ink-secondary hover:text-ink"
                  }`}
                >
                  {status === "ALL" ? "All" : status === "PUBLISHED" ? "Published" : "Drafts"}
                </button>
              ))}
            </div>
            <span className="text-xs text-ink-muted tabular-nums">
              {filteredCourses.length} course(s)
            </span>
          </div>

          {filteredCourses.length === 0 ? (
            <EmptyState
              icon={<BookOpen className="w-5 h-5" />}
              title="No courses found"
              description="Create a bilingual course using the New Course button above."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredCourses.map((course) => (
                <div
                  key={course.id}
                  className="card-surface card-interactive rounded-md p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-bold uppercase px-2 py-0.5 rounded bg-accent text-accent-fg">
                        {course.competency.code}
                      </span>
                      <StatusBadge status={course.isPublished ? "PUBLISHED" : "DRAFT"} />
                      <span className="text-xs font-semibold text-ink-muted ml-auto">
                        {course.difficulty}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-ink">
                      {pickLocalized(locale, course.titleEn, course.titleHi)}
                    </h3>
                    <p className="text-xs text-ink-secondary line-clamp-2">{course.descriptionEn}</p>
                    <p className="text-xs text-ink-muted tabular-nums">
                      {course.modules.length} modules · {course.enrollmentCount} enrolled ·{" "}
                      {course.certificateCount} certs issued
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-edge">
                    <Link
                      href={`/courses/${course.id}`}
                      className="px-3 py-1.5 rounded-md border border-edge-strong text-xs font-semibold text-ink hover:bg-elevated"
                    >
                      Preview Player
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleTogglePublish(course)}
                      className="px-3 py-1.5 rounded-md bg-accent hover:bg-accent-hover text-accent-fg text-xs font-semibold cursor-pointer"
                    >
                      {course.isPublished ? "Unpublish" : "Publish Live"}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteCourse(course.id)}
                      title="Delete course"
                      className="p-1.5 rounded-md border border-status-err-border text-status-err-fg hover:bg-status-err-bg cursor-pointer ml-auto"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* LIBRARY TAB */}
      {activeTab === "library" && (
        <div className="space-y-4">
          <div className="card-surface rounded-md p-3 flex flex-wrap items-center gap-2">
            <select
              value={libCourseFilter}
              onChange={(e) => setLibCourseFilter(e.target.value)}
              className="px-2.5 py-1.5 text-xs border border-edge-strong rounded-md bg-surface"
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
              className="px-2.5 py-1.5 text-xs border border-edge-strong rounded-md bg-surface"
            >
              <option value="ALL">All Formats</option>
              {LIBRARY_FORMATS.map((f) => (
                <option key={f}>{f}</option>
              ))}
            </select>
            <span className="text-[11px] text-ink-muted ml-auto tabular-nums">
              {filteredLibrary.length} asset(s)
            </span>
          </div>

          {filteredLibrary.length === 0 ? (
            <EmptyState
              icon={<FolderOpen className="w-5 h-5" />}
              title="No matching library resources"
              description="Adjust filters or click Publish Asset to add PDF, PPT, VIDEO, HTML, READING, or LINK resources."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredLibrary.map((res) => (
                <div
                  key={res.id}
                  className="card-surface card-interactive rounded-md p-4 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <StatusBadge status="INFO" label={res.format} dot={false} />
                      {res.competencyCode && (
                        <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-elevated text-ink">
                          {res.competencyCode}
                        </span>
                      )}
                    </div>
                    <h3 className="text-sm font-bold text-ink truncate">
                      {pickLocalized(locale, res.titleEn, res.titleHi)}
                    </h3>
                    <p className="text-[11px] text-ink-muted truncate">
                      {res.trainerName} · {formatBytes(res.fileSizeBytes)}
                      {res.courseTitleEn ? ` · ${res.courseTitleEn}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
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
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-accent text-accent-fg text-xs font-semibold cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      View
                    </button>
                    {(user.role === "ADMIN" || res.trainerId === user.id) && (
                      <button
                        type="button"
                        onClick={() => handleDeleteLibrary(res.id)}
                        className="p-1.5 rounded-md border border-status-err-border text-status-err-fg hover:bg-status-err-bg cursor-pointer"
                        title="Delete resource"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ASSESSMENTS TAB */}
      {activeTab === "assessments" && (
        <div className="space-y-4">
          {assessments.map((a) => (
            <div key={a.id} className="card-surface rounded-md p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-1.5">
                    {a.isBaseline && <StatusBadge status="BASELINE" label="Protected Baseline" />}
                    {a.enableProctoring && <StatusBadge status="PROCTORED" />}
                  </div>
                  <h3 className="text-sm font-bold text-ink">{a.titleEn}</h3>
                  <p className="text-[11px] text-ink-muted mt-0.5 tabular-nums">
                    {a.questionCount} Qs · {a.durationMinutes} min · Pass {a.passingScore}% · Max{" "}
                    {a.maxAttempts} attempts
                  </p>
                </div>
                {!a.isBaseline && (
                  <button
                    type="button"
                    onClick={() => handleDeleteAssessment(a.id)}
                    className="p-1.5 rounded-md border border-status-err-border text-status-err-fg hover:bg-status-err-bg cursor-pointer"
                    title="Delete assessment"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-xs tabular-nums">
                <div className="bg-elevated border border-edge rounded-md p-2.5">
                  <p className="font-extrabold text-ink text-base">{a.rollups.total}</p>
                  <p className="text-[10px] text-ink-muted uppercase font-semibold">Total</p>
                </div>
                <div className="bg-status-ok-bg border border-status-ok-border rounded-md p-2.5">
                  <p className="font-extrabold text-status-ok-fg text-base">{a.rollups.clean}</p>
                  <p className="text-[10px] text-status-ok-fg uppercase font-semibold">Clean</p>
                </div>
                <div className="bg-status-warn-bg border border-status-warn-border rounded-md p-2.5">
                  <p className="font-extrabold text-status-warn-fg text-base">{a.rollups.flagged}</p>
                  <p className="text-[10px] text-gold uppercase font-semibold">Flagged</p>
                </div>
                <div className="bg-status-err-bg border border-status-err-border rounded-md p-2.5">
                  <p className="font-extrabold text-status-err-fg text-base">{a.rollups.autoSubmitted}</p>
                  <p className="text-[10px] text-status-err-fg uppercase font-semibold">Auto-Submit</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* COHORT & INTEGRITY TAB */}
      {activeTab === "integrity" && (
        <div className="space-y-5">
          <div className="card-surface rounded-md overflow-hidden">
            <div className="px-5 py-4 border-b border-edge">
              <h2 className="text-base font-bold text-ink">Cohort Progress Roster</h2>
            </div>
            <div className="divide-y divide-edge">
              {courses.flatMap((c) =>
                c.roster.map((r, i) => (
                  <div
                    key={`${c.id}-${i}`}
                    className="px-5 py-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <p className="font-bold text-ink">{r.traineeName}</p>
                      <p className="text-[11px] text-ink-muted">
                        {r.division} · {c.titleEn}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <StatusBadge
                        status={r.progressPct === 100 ? "APPROVED" : "INFO"}
                        label={r.status}
                      />
                      <span className="font-extrabold text-accent tabular-nums w-10 text-right">
                        {r.progressPct}%
                      </span>
                    </div>
                  </div>
                ))
              )}
              {courses.every((c) => c.roster.length === 0) && (
                <div className="p-6 text-center text-xs text-ink-muted">
                  No enrolled trainees yet.
                </div>
              )}
            </div>
          </div>

          <div className="card-surface rounded-md overflow-hidden">
            <div className="px-5 py-4 border-b border-edge flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-amber-600" />
              <h2 className="text-base font-bold text-ink">Submission Integrity Audit</h2>
            </div>
            <div className="divide-y divide-edge">
              {assessments.flatMap((a) =>
                a.submissions.map((sub) => (
                  <div key={sub.id} className="p-4 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div>
                        <span className="font-bold text-ink">{sub.traineeName}</span>{" "}
                        <span className="text-ink-muted">
                          · {a.titleEn} · Attempt #{sub.attemptNumber} ·{" "}
                          <strong className="tabular-nums">{sub.scorePct.toFixed(1)}%</strong>
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusBadge status={sub.proctoringStatus} />
                        {sub.violationLogs.length > 0 && (
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedLogs(expandedLogs === sub.id ? null : sub.id)
                            }
                            className="text-[11px] font-semibold text-accent hover:underline cursor-pointer"
                          >
                            Logs ({sub.violationLogs.length})
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleResetAttempt(a.id, sub.traineeId)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-edge-strong text-[11px] font-semibold text-ink-secondary hover:bg-elevated cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" />
                          Reset Latest
                        </button>
                      </div>
                    </div>
                    {expandedLogs === sub.id && (
                      <div className="bg-status-warn-bg border border-status-warn-border rounded-md p-3 space-y-1.5 text-[11px] text-status-warn-fg">
                        {sub.violationLogs.map((v, idx) => (
                          <div key={idx} className="flex items-start gap-2">
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-gold" />
                            <span>
                              <strong>{v.type}</strong> ({formatDateTime(v.timestamp, locale)}):{" "}
                              {v.detail}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* PROFILE & FEEDBACK TAB */}
      {activeTab === "profile" && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          <form
            onSubmit={handleSaveProfile}
            className="xl:col-span-6 card-surface rounded-md p-5 space-y-4"
          >
            <h2 className="text-base font-bold text-ink">Faculty Profile &amp; Expertise</h2>
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                Qualifications
              </label>
              <input
                required
                value={qualifications}
                onChange={(e) => setQualifications(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-edge-strong rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                Experience (Years)
              </label>
              <input
                type="number"
                min={0}
                max={60}
                value={experienceYears}
                onChange={(e) => setExperienceYears(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-edge-strong rounded-md tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                Subject Expertise Tags (comma-separated)
              </label>
              <input
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                placeholder="Doppler Radar, Cyclone Track, NWP"
                className="w-full px-3 py-2 text-xs border border-edge-strong rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">Bio</label>
              <textarea
                rows={4}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-edge-strong rounded-md"
              />
            </div>
            <button
              type="submit"
              disabled={savingProfile}
              className="px-5 py-2 rounded-md bg-accent hover:bg-accent-hover text-accent-fg text-xs font-semibold cursor-pointer"
            >
              {savingProfile ? "Saving…" : "Save Profile"}
            </button>
          </form>

          <div className="xl:col-span-6 card-surface rounded-md p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-ink">Trainee Feedback</h2>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-ink tabular-nums">
                <Star className="w-4 h-4 text-gold fill-current" />
                {initialProfile.avgRating.toFixed(2)} ({initialProfile.ratingCount})
              </span>
            </div>
            {/* Rating Breakdown Bars */}
            <div className="space-y-1.5 pb-3 border-b border-edge">
              {ratingCounts.map(({ star, count }) => {
                const pct = feedbacks.length > 0 ? Math.round((count / feedbacks.length) * 100) : 0;
                return (
                  <div key={star} className="flex items-center gap-2 text-xs tabular-nums">
                    <span className="w-8 font-semibold text-ink-secondary">{star}★</span>
                    <div className="flex-1 h-2 bg-elevated rounded-full overflow-hidden">
                      <div className="h-full bg-gold rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="w-8 text-right text-ink-muted">{count}</span>
                  </div>
                );
              })}
            </div>
            <div className="space-y-3">
              {feedbacks.length === 0 ? (
                <p className="text-xs text-ink-muted">No feedback received yet.</p>
              ) : (
                feedbacks.map((fb) => (
                  <div
                    key={fb.id}
                    className="p-3.5 rounded-md bg-elevated border border-edge space-y-1"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-ink">{fb.traineeName}</span>
                      <span className="font-bold text-gold tabular-nums">{fb.rating}/5 ★</span>
                    </div>
                    <p className="text-[11px] font-medium text-accent">{fb.courseTitleEn}</p>
                    <p className="text-xs text-ink-secondary leading-relaxed">{fb.comment}</p>
                    <p className="text-[10px] text-ink-muted tabular-nums">
                      {formatDateTime(fb.createdAt, locale)}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* AUTHORING DRAWERS */}
      <DrawerModal
        open={courseDrawerOpen}
        onClose={() => setCourseDrawerOpen(false)}
        title="Create Bilingual Course"
        subtitle="Saved as DRAFT until you publish it live to the catalog and homepage."
      >
        <form onSubmit={handleCreateCourse} className="space-y-3.5">
          <input
            required
            value={courseTitleEn}
            onChange={(e) => setCourseTitleEn(e.target.value)}
            placeholder="Course Title (English)"
            className="w-full px-3 py-2 text-xs border border-edge-strong rounded-md"
          />
          <input
            value={courseTitleHi}
            onChange={(e) => setCourseTitleHi(e.target.value)}
            placeholder="Course Title (Hindi, optional)"
            className="w-full px-3 py-2 text-xs border border-edge-strong rounded-md"
          />
          <textarea
            required
            minLength={10}
            rows={3}
            value={courseDescEn}
            onChange={(e) => setCourseDescEn(e.target.value)}
            placeholder="Course Description (English)"
            className="w-full px-3 py-2 text-xs border border-edge-strong rounded-md"
          />
          <div className="grid grid-cols-2 gap-2.5">
            <select
              value={courseCompId}
              onChange={(e) => setCourseCompId(e.target.value)}
              className="px-2.5 py-2 text-xs border border-edge-strong rounded-md bg-surface"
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
              className="px-2.5 py-2 text-xs border border-edge-strong rounded-md bg-surface"
            >
              <option>Beginner</option>
              <option>Intermediate</option>
              <option>Advanced</option>
            </select>
          </div>
          <div className="pt-3 border-t border-edge space-y-2.5">
            <p className="text-[11px] font-bold text-ink-secondary">Starter Module (Optional)</p>
            <input
              value={moduleTitleEn}
              onChange={(e) => setModuleTitleEn(e.target.value)}
              placeholder="Module Title"
              className="w-full px-3 py-2 text-xs border border-edge-strong rounded-md"
            />
            <div className="grid grid-cols-3 gap-2">
              <select
                value={moduleType}
                onChange={(e) => setModuleType(e.target.value as ModuleType)}
                className="px-2 py-2 text-xs border border-edge-strong rounded-md bg-surface"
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
                className="col-span-2 px-3 py-2 text-xs border border-edge-strong rounded-md font-mono"
              />
            </div>
            {moduleType === "READING" && (
              <textarea
                rows={3}
                value={moduleBody}
                onChange={(e) => setModuleBody(e.target.value)}
                placeholder="Reading content body..."
                className="w-full px-3 py-2 text-xs border border-edge-strong rounded-md"
              />
            )}
          </div>
          <button
            type="submit"
            disabled={creatingCourse}
            className="w-full px-4 py-2.5 rounded-md bg-accent hover:bg-accent-hover text-accent-fg text-xs font-semibold cursor-pointer"
          >
            {creatingCourse ? "Saving…" : "Save Draft Course"}
          </button>
        </form>
      </DrawerModal>

      <DrawerModal
        open={libraryDrawerOpen}
        onClose={() => setLibraryDrawerOpen(false)}
        title="Publish Library Resource"
        subtitle="Supports PDF, PPT, VIDEO, HTML, READING, and LINK formats (25 MB upload limit)."
      >
        <form onSubmit={handleSaveLibrary} className="space-y-3.5">
          <div className="grid grid-cols-3 gap-1 bg-elevated p-1 rounded-md text-[11px] font-semibold">
            {(["url", "upload", "deck"] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setLibMode(m)}
                className={`py-1.5 rounded-md cursor-pointer ${
                  libMode === m ? "bg-surface text-ink shadow-xs" : "text-ink-secondary"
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
            className="w-full px-3 py-2 text-xs border border-edge-strong rounded-md"
          />
          <textarea
            rows={2}
            value={libDescEn}
            onChange={(e) => setLibDescEn(e.target.value)}
            placeholder="Short description..."
            className="w-full px-3 py-2 text-xs border border-edge-strong rounded-md"
          />
          <div className="grid grid-cols-2 gap-2.5">
            <select
              value={libFormat}
              onChange={(e) => setLibFormat(e.target.value as LibraryFormat)}
              className="px-2 py-2 text-xs border border-edge-strong rounded-md bg-surface"
            >
              {LIBRARY_FORMATS.map((f) => (
                <option key={f}>{f}</option>
              ))}
            </select>
            <select
              value={libCompId}
              onChange={(e) => setLibCompId(e.target.value)}
              className="px-2 py-2 text-xs border border-edge-strong rounded-md bg-surface"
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
            className="w-full px-2.5 py-2 text-xs border border-edge-strong rounded-md bg-surface"
          >
            <option value="">General Library (unscoped)</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.titleEn}
              </option>
            ))}
          </select>

          {libMode === "upload" ? (
            <label className="block border-2 border-dashed border-edge-strong rounded-md p-5 text-center text-xs text-ink-secondary cursor-pointer hover:border-accent">
              <Upload className="w-5 h-5 mx-auto mb-1.5 text-accent" />
              <span>{uploadingFile ? "Uploading…" : "Select file (max 25 MB)"}</span>
              <input
                type="file"
                className="hidden"
                accept=".pdf,.ppt,.pptx,.mp4,.webm,.html,.png,.jpg,.jpeg,.webp"
                onChange={(e) => handleFileUpload(e.target.files?.[0])}
              />
              {libUrl && (
                <p className="text-[10px] font-mono text-status-ok-fg mt-2 truncate">{libUrl}</p>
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
              className="w-full px-3 py-2 text-xs border border-edge-strong rounded-md font-mono"
            />
          )}
          <button
            type="submit"
            className="w-full px-4 py-2.5 rounded-md bg-accent hover:bg-accent-hover text-accent-fg text-xs font-semibold cursor-pointer"
          >
            Save to Library
          </button>
        </form>
      </DrawerModal>

      <DrawerModal
        open={assessmentDrawerOpen}
        onClose={() => setAssessmentDrawerOpen(false)}
        title="Create Proctored Assessment"
        subtitle="Client-side proctoring logs only lightweight event metadata — zero video uploads."
      >
        <form onSubmit={handleCreateAssessment} className="space-y-3.5">
          <input
            required
            value={aTitleEn}
            onChange={(e) => setATitleEn(e.target.value)}
            placeholder="Assessment Title (English)"
            className="w-full px-3 py-2 text-xs border border-edge-strong rounded-md"
          />
          <select
            value={aCourseId}
            onChange={(e) => setACourseId(e.target.value)}
            className="w-full px-2.5 py-2 text-xs border border-edge-strong rounded-md bg-surface"
          >
            <option value="">Standalone Assessment</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.titleEn}
              </option>
            ))}
          </select>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="text-[10px] font-bold uppercase text-ink-muted">Minutes</label>
              <input
                type="number"
                min={1}
                max={300}
                value={aDuration}
                onChange={(e) => setADuration(e.target.value)}
                className="w-full px-2 py-2 text-xs border border-edge-strong rounded-md tabular-nums"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase text-ink-muted">Pass %</label>
              <input
                type="number"
                min={1}
                max={100}
                value={aPassing}
                onChange={(e) => setAPassing(e.target.value)}
                className="w-full px-2 py-2 text-xs border border-edge-strong rounded-md tabular-nums"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase text-ink-muted">Max Att.</label>
              <input
                type="number"
                min={1}
                max={5}
                value={aMaxAttempts}
                onChange={(e) => setAMaxAttempts(e.target.value)}
                className="w-full px-2 py-2 text-xs border border-edge-strong rounded-md tabular-nums"
              />
            </div>
          </div>
          <textarea
            required
            rows={2}
            value={aPromptEn}
            onChange={(e) => setAPromptEn(e.target.value)}
            placeholder="Starter Question Prompt"
            className="w-full px-3 py-2 text-xs border border-edge-strong rounded-md"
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
              className="w-full px-3 py-1.5 text-xs border border-edge-strong rounded-md"
            />
          ))}
          <select
            value={aCorrectIdx}
            onChange={(e) => setACorrectIdx(e.target.value)}
            className="w-full px-2.5 py-2 text-xs border border-edge-strong rounded-md bg-surface"
          >
            <option value="0">Correct: Option 1</option>
            <option value="1">Correct: Option 2</option>
            <option value="2">Correct: Option 3</option>
            <option value="3">Correct: Option 4</option>
          </select>
          <button
            type="submit"
            className="w-full px-4 py-2.5 rounded-md bg-accent text-accent-fg text-xs font-semibold cursor-pointer"
          >
            Create Assessment
          </button>
        </form>
      </DrawerModal>

      <ResourceViewerModal resource={preview} onClose={() => setPreview(null)} />
    </WorkspaceShell>
  );
}
