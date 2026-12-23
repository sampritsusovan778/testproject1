"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  Award,
  BookOpen,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Compass,
  Eye,
  FolderOpen,
  Layers,
  PlayCircle,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  Upload,
  UserCheck,
} from "lucide-react";
import type { EnrollmentStatus, LibraryFormat, ProctoringStatus } from "@prisma/client";
import type { HeaderUser } from "@/components/PortalHeader";
import {
  ResourceViewerModal,
  type PreviewableResource,
} from "@/components/trainer/ResourceViewerModal";
import type { CompetencySummaryPayload, GapStatus, PriorityLevel } from "@/lib/competency";
import { pickLocalized, type Locale } from "@/lib/i18n";
import { formatBytes, formatDate, formatDateTime, formatDuration } from "@/lib/format";

interface TraineeWorkspaceClientProps {
  user: HeaderUser;
  locale: Locale;
}

type TabKey = "OVERVIEW" | "CATALOG" | "ASSESSMENTS" | "LIBRARY" | "PROFILE";

interface CatalogItem {
  id: string;
  titleEn: string;
  titleHi: string;
  descriptionEn: string;
  descriptionHi: string;
  difficulty: string;
  competency: { id: string; code: string; nameEn: string; nameHi: string; domain: string };
  trainer: { id: string; name: string; division: string };
  moduleCount: number;
  totalDurationMinutes: number;
  linkedAssessments: Array<{ id: string; titleEn: string; titleHi: string }>;
  enrolled: boolean;
  enrollment: {
    id: string;
    status: EnrollmentStatus;
    progressPct: number;
    completedModuleIds: string[];
  } | null;
  certificate: { code: string; scorePct: number; issuedAt: string } | null;
}

interface TraineeAssessmentItem {
  id: string;
  titleEn: string;
  titleHi: string;
  descriptionEn: string;
  descriptionHi: string;
  isBaseline: boolean;
  durationMinutes: number;
  passingScore: number;
  deadline: string | null;
  maxAttempts: number;
  enableProctoring: boolean;
  requireWebcam: boolean;
  course: { id: string; titleEn: string; titleHi: string } | null;
  competency: { id: string; code: string; nameEn: string; nameHi: string } | null;
  questionCount: number;
  attemptsUsed: number;
  remainingAttempts: number;
  isPastDeadline: boolean;
  canAttempt: boolean;
  lastSubmission: {
    id: string;
    attemptNumber: number;
    scorePct: number;
    passed: boolean;
    proctoringStatus: ProctoringStatus;
    submittedAt: string;
  } | null;
}

interface LibraryItem {
  id: string;
  titleEn: string;
  titleHi: string;
  descriptionEn: string;
  descriptionHi: string;
  format: LibraryFormat;
  url: string;
  fileSizeBytes: number | null;
  createdAt: string;
  trainer: { name: string; division: string };
  competency: { id: string; code: string; nameEn: string; nameHi: string } | null;
}

interface CredentialEntry {
  id: string;
  title: string;
  issuer: string;
  fileUrl: string;
  mimeType: string;
  uploadedAt: string;
}

interface EarnedCert {
  id: string;
  code: string;
  scorePct: number;
  issuedAt: string;
  status: "VALID" | "REVOKED";
  course: {
    id: string;
    titleEn: string;
    titleHi: string;
    competency: { code: string; nameEn: string; nameHi: string };
  };
}

function gapBadge(status: GapStatus): string {
  switch (status) {
    case "ON_TRACK":
      return "bg-emerald-50 text-emerald-800 border-emerald-200";
    case "NEEDS_FOCUS":
      return "bg-amber-50 text-amber-800 border-amber-200";
    case "CRITICAL_GAP":
      return "bg-red-50 text-red-800 border-red-200";
    default:
      return "bg-slate-100 text-slate-700 border-slate-300";
  }
}

function priorityBadge(p: PriorityLevel): string {
  if (p === "HIGH") return "bg-red-50 text-red-800 border-red-200";
  if (p === "MEDIUM") return "bg-amber-50 text-amber-800 border-amber-200";
  return "bg-emerald-50 text-emerald-800 border-emerald-200";
}

function gapBarColor(status: GapStatus): string {
  if (status === "ON_TRACK") return "bg-emerald-600";
  if (status === "NEEDS_FOCUS") return "bg-amber-500";
  if (status === "CRITICAL_GAP") return "bg-red-600";
  return "bg-slate-300";
}

export function TraineeWorkspaceClient({ user: initialUser, locale }: TraineeWorkspaceClientProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TabKey>("OVERVIEW");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const [user, setUser] = useState(initialUser);
  const [cadre, setCadre] = useState("");
  const [designation, setDesignation] = useState("");
  const [nameInput, setNameInput] = useState(initialUser.name);
  const [divisionInput, setDivisionInput] = useState(initialUser.division);
  const [credentials, setCredentials] = useState<CredentialEntry[]>([]);
  const [certificates, setCertificates] = useState<EarnedCert[]>([]);

  const [competency, setCompetency] = useState<CompetencySummaryPayload | null>(null);
  const [catalog, setCatalog] = useState<CatalogItem[]>([]);
  const [assessments, setAssessments] = useState<TraineeAssessmentItem[]>([]);
  const [library, setLibrary] = useState<LibraryItem[]>([]);

  // Catalog filters
  const [catalogSearch, setCatalogSearch] = useState("");
  const [catalogComp, setCatalogComp] = useState("ALL");
  const [catalogStatus, setCatalogStatus] = useState<"ALL" | "ENROLLED" | "AVAILABLE">("ALL");

  // Library filters
  const [libComp, setLibComp] = useState("ALL");
  const [libFormat, setLibFormat] = useState<"ALL" | LibraryFormat>("ALL");
  const [preview, setPreview] = useState<PreviewableResource | null>(null);

  // Enroll busy
  const [enrollingId, setEnrollingId] = useState<string | null>(null);

  // Profile & wallet form state
  const [savingProfile, setSavingProfile] = useState(false);
  const [credTitle, setCredTitle] = useState("");
  const [credIssuer, setCredIssuer] = useState("");
  const [credFile, setCredFile] = useState<File | null>(null);
  const [uploadingCred, setUploadingCred] = useState(false);

  const loadAll = useCallback(async () => {
    setError(null);
    try {
      const [compRes, enrRes, assessRes, libRes, profRes] = await Promise.all([
        fetch("/api/competency", { cache: "no-store" }),
        fetch("/api/enrollments", { cache: "no-store" }),
        fetch("/api/assessments", { cache: "no-store" }),
        fetch("/api/library", { cache: "no-store" }),
        fetch("/api/trainee/profile", { cache: "no-store" }),
      ]);

      if (
        !compRes.ok ||
        !enrRes.ok ||
        !assessRes.ok ||
        !libRes.ok ||
        !profRes.ok
      ) {
        setError("Failed to load one or more Learner LMS datasets. Please refresh.");
        return;
      }

      const [compJson, enrJson, assessJson, libJson, profJson] = await Promise.all([
        compRes.json(),
        enrRes.json(),
        assessRes.json(),
        libRes.json(),
        profRes.json(),
      ]);

      setCompetency(compJson);
      setCatalog(enrJson.catalog ?? []);
      setAssessments(assessJson.assessments ?? []);
      setLibrary(libJson.resources ?? []);
      if (profJson.user) {
        setUser(profJson.user);
        setNameInput(profJson.user.name);
        setDivisionInput(profJson.user.division);
      }
      setCadre(profJson.profile?.cadre ?? "");
      setDesignation(profJson.profile?.designation ?? "");
      setCredentials(
        Array.isArray(profJson.profile?.credentialsJson)
          ? profJson.profile.credentialsJson
          : []
      );
      setCertificates(profJson.certificates ?? []);
    } catch {
      setError("Network error while loading Trainee LMS.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  async function handleEnroll(courseId: string, goToPlayer = false) {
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
        setToast({ type: "err", text: json.error ?? "Enrollment failed." });
        return;
      }
      await loadAll();
      if (goToPlayer) {
        router.push(`/courses/${courseId}`);
      } else {
        setToast({
          type: "ok",
          text: locale === "hi" ? "पाठ्यक्रम में नामांकन पूर्ण।" : "Enrolled! Ready to start learning.",
        });
      }
    } finally {
      setEnrollingId(null);
    }
  }

  async function handleSaveProfile(e: FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    setToast(null);
    try {
      const res = await fetch("/api/trainee/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: nameInput,
          division: divisionInput,
          cadre,
          designation,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setToast({ type: "err", text: json.error ?? "Profile update failed." });
        return;
      }
      setUser(json.user);
      setToast({
        type: "ok",
        text: locale === "hi" ? "प्रोफ़ाइल सहेजी गई।" : "Trainee profile saved.",
      });
      router.refresh();
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleUploadCredential(e: FormEvent) {
    e.preventDefault();
    if (!credFile) {
      setToast({ type: "err", text: "Please choose a PDF or image file (<= 25 MB)." });
      return;
    }
    setUploadingCred(true);
    setToast(null);
    try {
      const fd = new FormData();
      fd.append("file", credFile);
      const upRes = await fetch("/api/upload", { method: "POST", body: fd });
      const upJson = await upRes.json();
      if (!upRes.ok) {
        setToast({ type: "err", text: upJson.error ?? "Credential upload failed." });
        return;
      }

      const nextCreds: CredentialEntry[] = [
        ...credentials,
        {
          id: `cred-${Date.now()}`,
          title: credTitle.trim(),
          issuer: credIssuer.trim(),
          fileUrl: upJson.url,
          mimeType: upJson.mimeType || "application/pdf",
          uploadedAt: new Date().toISOString(),
        },
      ];

      const patchRes = await fetch("/api/trainee/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ credentialsJson: nextCreds }),
      });
      const patchJson = await patchRes.json();
      if (!patchRes.ok) {
        setToast({ type: "err", text: patchJson.error ?? "Could not save credential metadata." });
        return;
      }

      setCredentials(nextCreds);
      setCredTitle("");
      setCredIssuer("");
      setCredFile(null);
      setToast({ type: "ok", text: "External credential added to your wallet." });
    } finally {
      setUploadingCred(false);
    }
  }

  async function handleDeleteCredential(id: string) {
    if (!window.confirm("Remove this credential from your wallet?")) return;
    const nextCreds = credentials.filter((c) => c.id !== id);
    const res = await fetch("/api/trainee/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ credentialsJson: nextCreds }),
    });
    if (res.ok) {
      setCredentials(nextCreds);
      setToast({ type: "ok", text: "Credential removed." });
    }
  }

  const enrolledCount = catalog.filter((c) => c.enrolled).length;
  const baselineDone = competency?.baselineCompleted ?? false;
  const baselineId = competency?.baselineAssessmentId ?? null;
  const avgMastery = competency?.summaryCounts.averageMasteryPct ?? null;
  const competenciesList = competency?.matrix.map((m) => m.competency) ?? [];

  const filteredCatalog = catalog.filter((c) => {
    const q = catalogSearch.trim().toLowerCase();
    const matchesSearch =
      !q ||
      c.titleEn.toLowerCase().includes(q) ||
      c.titleHi.toLowerCase().includes(q) ||
      c.competency.code.toLowerCase().includes(q) ||
      c.trainer.name.toLowerCase().includes(q);
    const matchesComp = catalogComp === "ALL" || c.competency.id === catalogComp;
    const matchesStatus =
      catalogStatus === "ALL" ||
      (catalogStatus === "ENROLLED" ? c.enrolled : !c.enrolled);
    return matchesSearch && matchesComp && matchesStatus;
  });

  const filteredLibrary = library.filter((item) => {
    const matchesComp = libComp === "ALL" || item.competency?.id === libComp;
    const matchesFormat = libFormat === "ALL" || item.format === libFormat;
    return matchesComp && matchesFormat;
  });

  const tabs: Array<{ key: TabKey; labelEn: string; labelHi: string; icon: typeof Compass }> = [
    { key: "OVERVIEW", labelEn: "Overview", labelHi: "अवलोकन", icon: Compass },
    { key: "CATALOG", labelEn: "Course Catalog", labelHi: "पाठ्यक्रम सूची", icon: BookOpen },
    { key: "ASSESSMENTS", labelEn: "Assessments", labelHi: "मूल्यांकन", icon: ClipboardCheck },
    { key: "LIBRARY", labelEn: "Shared Library", labelHi: "पुस्तकालय", icon: FolderOpen },
    { key: "PROFILE", labelEn: "Profile & Wallet", labelHi: "प्रोफ़ाइल व वॉलेट", icon: Award },
  ];

  return (
    <main className="flex-1">
      {/* Cadre & Division Identity Banner */}
      <section className="bg-[#0b2545] text-white border-b-4 border-[#0e7490]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-cyan-200">
                  {locale === "hi"
                    ? "पोर्टल 2 · प्रशिक्षु क्लोज़्ड-लूप एलएमएस"
                    : "Portal 2 · Trainee Closed-Loop LMS"}
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/30 text-emerald-200 text-[10px] font-bold uppercase">
                  <UserCheck className="w-3 h-3" />
                  {user.approvalStatus}
                </span>
              </div>
              <h1 className="text-2xl font-extrabold">{user.name}</h1>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300">
                {(cadre || designation) && (
                  <span className="px-2 py-0.5 rounded bg-white/10 border border-white/15 text-white font-semibold">
                    {[cadre, designation].filter(Boolean).join(" · ")}
                  </span>
                )}
                <span>{user.division}</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 self-start md:self-auto">
              {!baselineDone && baselineId ? (
                <Link
                  href={`/assessments/${baselineId}`}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#ff9933] hover:bg-amber-500 text-[#0b2545] text-xs font-extrabold transition-colors"
                >
                  <ClipboardCheck className="w-4 h-4" />
                  {locale === "hi" ? "बेसलाइन क्विज़ शुरू करें" : "Take Baseline Quiz"}
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => setActiveTab("CATALOG")}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#0e7490] hover:bg-[#0891b2] text-white text-xs font-semibold cursor-pointer"
                >
                  <PlayCircle className="w-4 h-4" />
                  {locale === "hi" ? "प्रशिक्षण जारी रखें" : "Continue Learning"}
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setLoading(true);
                  void loadAll();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-white/10 hover:bg-white/20 text-white border border-white/20 text-xs font-semibold cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
                Refresh
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 mt-5" role="tablist">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.key)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-t-md text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? "bg-[#f4f7fa] text-[#0b2545]"
                      : "bg-white/10 text-slate-200 hover:bg-white/20"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{locale === "hi" ? tab.labelHi : tab.labelEn}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Live KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="bg-white border border-[#dbe3ec] border-t-4 border-t-[#0b2545] rounded-lg p-4">
            <p className="text-xs font-semibold text-slate-500">
              {locale === "hi" ? "नामांकित पाठ्यक्रम" : "Enrolled Courses"}
            </p>
            <p className="text-2xl font-extrabold text-[#0b2545] tabular-nums mt-1">
              {enrolledCount}
            </p>
          </div>
          <div className="bg-white border border-[#dbe3ec] border-t-4 border-t-[#0e7490] rounded-lg p-4">
            <p className="text-xs font-semibold text-slate-500">
              {locale === "hi" ? "बेसलाइन स्थिति" : "Baseline Status"}
            </p>
            <p className="text-lg font-extrabold mt-1.5">
              {baselineDone ? (
                <span className="text-emerald-700 inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-5 h-5" />
                  {locale === "hi" ? "पूर्ण" : "Completed"}
                </span>
              ) : (
                <span className="text-amber-700 inline-flex items-center gap-1.5">
                  <Clock className="w-5 h-5" />
                  {locale === "hi" ? "लंबित" : "Pending"}
                </span>
              )}
            </p>
          </div>
          <div className="bg-white border border-[#dbe3ec] border-t-4 border-t-[#138808] rounded-lg p-4">
            <p className="text-xs font-semibold text-slate-500">
              {locale === "hi" ? "अर्जित प्रमाणपत्र" : "Certificates Earned"}
            </p>
            <p className="text-2xl font-extrabold text-[#0b2545] tabular-nums mt-1">
              {certificates.filter((c) => c.status === "VALID").length}
            </p>
          </div>
          <div className="bg-white border border-[#dbe3ec] border-t-4 border-t-[#ff9933] rounded-lg p-4">
            <p className="text-xs font-semibold text-slate-500">
              {locale === "hi" ? "औसत दक्षता %" : "Average Mastery %"}
            </p>
            <p className="text-2xl font-extrabold text-[#0b2545] tabular-nums mt-1">
              {avgMastery !== null ? `${avgMastery}%` : "—"}
            </p>
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-md bg-red-50 border border-red-200 text-red-800 text-xs font-medium flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {toast && (
          <div
            role="status"
            className={`px-4 py-2.5 rounded-md text-xs font-medium border ${
              toast.type === "ok"
                ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                : "bg-red-50 border-red-200 text-red-800"
            }`}
          >
            {toast.text}
          </div>
        )}

        {loading ? (
          <div className="bg-white border border-[#dbe3ec] rounded-lg p-12 text-center text-sm text-slate-500">
            Loading Trainee LMS datasets from Neon PostgreSQL...
          </div>
        ) : (
          <>
            {/* TAB 1: OVERVIEW */}
            {activeTab === "OVERVIEW" && competency && (
              <div className="space-y-6">
                {/* Baseline Quiz CTA */}
                {baselineId && (
                  <div
                    className={`rounded-lg border p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                      baselineDone
                        ? "bg-emerald-50 border-emerald-200"
                        : "bg-amber-50 border-amber-300"
                    }`}
                  >
                    <div className="space-y-1">
                      <span
                        className={`inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${
                          baselineDone
                            ? "bg-emerald-700 text-white"
                            : "bg-amber-600 text-white"
                        }`}
                      >
                        {baselineDone ? "BASELINE COMPLETED" : "ACTION REQUIRED"}
                      </span>
                      <h2 className="text-base font-bold text-[#0b2545]">
                        {locale === "hi"
                          ? "MoES/IMD दक्षता बेसलाइन निदान क्विज़"
                          : "MoES/IMD Competency Baseline Diagnostic Quiz"}
                      </h2>
                      <p className="text-xs text-slate-700">
                        {baselineDone
                          ? "Your baseline scores feed the Skill-Gap Proficiency Matrix and recommended learning path below."
                          : "Complete the 5-competency diagnostic quiz to unlock personalized remediation recommendations."}
                      </p>
                    </div>
                    <Link
                      href={`/assessments/${baselineId}`}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#0b2545] hover:bg-[#133c6b] text-white text-xs font-semibold shrink-0"
                    >
                      <span>{baselineDone ? "View / Retake Baseline" : "Launch Baseline Quiz"}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                )}

                {/* Skill-Gap Proficiency Matrix */}
                <div className="bg-white border border-[#dbe3ec] rounded-lg p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
                    <div>
                      <h2 className="text-lg font-bold text-[#0b2545]">
                        {locale === "hi"
                          ? "कौशल-अंतर दक्षता मैट्रिक्स"
                          : "Skill-Gap Proficiency Matrix"}
                      </h2>
                      <p className="text-xs text-slate-500">
                        Target benchmark vs. actual diagnostic / graded assessment scores.
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2 text-[10px] font-bold uppercase">
                      <span className="px-2 py-0.5 rounded border bg-emerald-50 text-emerald-800 border-emerald-200">
                        On Track: {competency.summaryCounts.onTrack}
                      </span>
                      <span className="px-2 py-0.5 rounded border bg-amber-50 text-amber-800 border-amber-200">
                        Needs Focus: {competency.summaryCounts.needsFocus}
                      </span>
                      <span className="px-2 py-0.5 rounded border bg-red-50 text-red-800 border-red-200">
                        Critical: {competency.summaryCounts.criticalGap}
                      </span>
                      <span className="px-2 py-0.5 rounded border bg-slate-100 text-slate-700 border-slate-300">
                        Pending: {competency.summaryCounts.notAssessed}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-4">
                    {competency.matrix.map((row) => (
                      <div key={row.competency.id} className="space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="px-2 py-0.5 rounded bg-[#0b2545] text-white text-[10px] font-bold uppercase shrink-0">
                              {row.competency.code}
                            </span>
                            <span className="text-sm font-bold text-[#0b2545] truncate">
                              {pickLocalized(
                                locale,
                                row.competency.nameEn,
                                row.competency.nameHi
                              )}
                            </span>
                          </div>
                          <div className="flex items-center gap-3 shrink-0">
                            <span className="text-xs font-semibold tabular-nums text-slate-700">
                              Actual: {row.actualScore !== null ? `${row.actualScore}%` : "N/A"} / Target: {row.targetScore}%
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded border text-[10px] font-bold uppercase ${gapBadge(
                                row.status
                              )}`}
                            >
                              {row.status.replace("_", " ")}
                            </span>
                          </div>
                        </div>

                        <div className="relative h-3 bg-slate-200 rounded-full overflow-hidden">
                          <div
                            className={`h-full transition-all ${gapBarColor(row.status)}`}
                            style={{ width: `${row.actualScore ?? 0}%` }}
                          />
                          <div
                            className="absolute top-0 bottom-0 w-0.5 bg-[#0b2545]"
                            style={{ left: `${row.targetScore}%` }}
                            title={`Target: ${row.targetScore}%`}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Auto-Recommended Learning Path */}
                <div className="space-y-3">
                  <div>
                    <h2 className="text-lg font-bold text-[#0b2545]">
                      {locale === "hi"
                        ? "अनुशंसित व्यक्तिगत शिक्षण मार्ग"
                        : "Auto-Recommended Personalized Learning Path"}
                    </h2>
                    <p className="text-xs text-slate-600">
                      Published courses ranked strictly by remediation priority (HIGH → MEDIUM → LOW)
                      and gap deficit.
                    </p>
                  </div>

                  {competency.recommendedCourses.length === 0 ? (
                    <div className="bg-white border border-slate-200 rounded-lg p-8 text-center text-sm text-emerald-700 font-semibold">
                      All available published courses are completed!
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {competency.recommendedCourses.map((rc) => (
                        <article
                          key={rc.id}
                          className="bg-white border border-[#dbe3ec] rounded-lg p-5 flex flex-col justify-between"
                        >
                          <div className="space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className={`px-2 py-0.5 rounded border text-[10px] font-bold uppercase ${priorityBadge(
                                  rc.priority
                                )}`}
                              >
                                {rc.priority} PRIORITY
                              </span>
                              <span className="text-[11px] font-semibold text-slate-500">
                                {rc.gapDeficit > 0 ? `Gap: -${rc.gapDeficit}%` : "On Track"}
                              </span>
                            </div>
                            <h3 className="text-sm font-bold text-[#0b2545] leading-snug">
                              {pickLocalized(locale, rc.titleEn, rc.titleHi)}
                            </h3>
                            <p className="text-[11px] font-semibold text-[#0e7490]">
                              {rc.competency.code} · {rc.trainer.name}
                            </p>
                            <div className="flex items-center gap-3 text-xs text-slate-600 pt-1">
                              <span className="inline-flex items-center gap-1">
                                <Layers className="w-3.5 h-3.5" /> {rc.moduleCount} modules
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <Clock className="w-3.5 h-3.5" />{" "}
                                {formatDuration(rc.totalDurationMinutes, locale)}
                              </span>
                            </div>
                          </div>

                          <div className="mt-4 pt-3 border-t border-slate-100">
                            {rc.enrollmentStatus ? (
                              <Link
                                href={`/courses/${rc.id}`}
                                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md bg-[#0e7490] hover:bg-[#0891b2] text-white text-xs font-semibold"
                              >
                                <PlayCircle className="w-3.5 h-3.5" />
                                Resume ({rc.progressPct}%)
                              </Link>
                            ) : (
                              <button
                                type="button"
                                disabled={enrollingId === rc.id}
                                onClick={() => handleEnroll(rc.id, true)}
                                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md bg-[#0b2545] hover:bg-[#133c6b] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                              >
                                {enrollingId === rc.id ? "Enrolling..." : "Enroll Now"}
                              </button>
                            )}
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 2: CATALOG */}
            {activeTab === "CATALOG" && (
              <div className="space-y-5">
                <div className="bg-white border border-[#dbe3ec] rounded-lg p-4 grid grid-cols-1 md:grid-cols-12 gap-3">
                  <div className="md:col-span-6 relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={catalogSearch}
                      onChange={(e) => setCatalogSearch(e.target.value)}
                      placeholder="Search courses, competencies, or faculty..."
                      className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-md focus-ring"
                    />
                  </div>
                  <select
                    value={catalogComp}
                    onChange={(e) => setCatalogComp(e.target.value)}
                    className="md:col-span-3 px-3 py-2 text-xs border border-slate-300 rounded-md bg-white"
                  >
                    <option value="ALL">All Competencies</option>
                    {competenciesList.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.code} — {pickLocalized(locale, c.nameEn, c.nameHi)}
                      </option>
                    ))}
                  </select>
                  <select
                    value={catalogStatus}
                    onChange={(e) =>
                      setCatalogStatus(e.target.value as "ALL" | "ENROLLED" | "AVAILABLE")
                    }
                    className="md:col-span-3 px-3 py-2 text-xs border border-slate-300 rounded-md bg-white"
                  >
                    <option value="ALL">All Courses</option>
                    <option value="ENROLLED">Enrolled</option>
                    <option value="AVAILABLE">Available to Enroll</option>
                  </select>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {filteredCatalog.map((c) => (
                    <article
                      key={c.id}
                      className="bg-white border border-[#dbe3ec] rounded-lg p-5 flex flex-col justify-between"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="px-2 py-0.5 rounded bg-[#0b2545] text-white text-[10px] font-bold uppercase">
                            {c.competency.code}
                          </span>
                          <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                            {c.difficulty}
                          </span>
                        </div>
                        <h3 className="text-base font-bold text-[#0b2545] leading-snug">
                          {pickLocalized(locale, c.titleEn, c.titleHi)}
                        </h3>
                        <p className="text-xs text-slate-600 line-clamp-2">
                          {pickLocalized(locale, c.descriptionEn, c.descriptionHi)}
                        </p>
                        <p className="text-[11px] font-semibold text-[#0e7490]">
                          Faculty: {c.trainer.name}
                        </p>
                        <div className="flex items-center gap-4 text-xs text-slate-600">
                          <span className="inline-flex items-center gap-1">
                            <Layers className="w-3.5 h-3.5" /> {c.moduleCount} modules
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5" />{" "}
                            {formatDuration(c.totalDurationMinutes, locale)}
                          </span>
                        </div>

                        {c.enrollment && (
                          <div className="pt-2 space-y-1">
                            <div className="flex items-center justify-between text-[11px] font-semibold">
                              <span className="text-slate-600">{c.enrollment.status}</span>
                              <span className="text-[#0b2545] tabular-nums">
                                {c.enrollment.progressPct}%
                              </span>
                            </div>
                            <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-[#0e7490]"
                                style={{ width: `${c.enrollment.progressPct}%` }}
                              />
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="mt-4 pt-3 border-t border-slate-100 flex items-center gap-2">
                        {c.enrolled ? (
                          <Link
                            href={`/courses/${c.id}`}
                            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md bg-[#0e7490] hover:bg-[#0891b2] text-white text-xs font-semibold"
                          >
                            <PlayCircle className="w-3.5 h-3.5" />
                            Open Course Player
                          </Link>
                        ) : (
                          <button
                            type="button"
                            disabled={enrollingId === c.id}
                            onClick={() => handleEnroll(c.id)}
                            className="flex-1 px-3 py-2 rounded-md bg-[#0b2545] hover:bg-[#133c6b] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                          >
                            {enrollingId === c.id ? "Enrolling..." : "Enroll"}
                          </button>
                        )}
                        {c.certificate && (
                          <Link
                            href={`/certificates/${c.certificate.code}`}
                            className="inline-flex items-center justify-center p-2 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-700"
                            title="View Issued Certificate"
                          >
                            <Award className="w-4 h-4" />
                          </Link>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 3: ASSESSMENTS */}
            {activeTab === "ASSESSMENTS" && (
              <div className="space-y-4">
                {assessments.map((a) => (
                  <div
                    key={a.id}
                    className="bg-white border border-[#dbe3ec] rounded-lg p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        {a.isBaseline && (
                          <span className="px-2 py-0.5 rounded bg-amber-100 border border-amber-300 text-amber-900 text-[10px] font-bold uppercase">
                            Baseline Diagnostic
                          </span>
                        )}
                        {a.competency && (
                          <span className="px-2 py-0.5 rounded bg-[#0b2545] text-white text-[10px] font-bold uppercase">
                            {a.competency.code}
                          </span>
                        )}
                        {a.enableProctoring && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-cyan-50 border border-cyan-200 text-[#0e7490] text-[10px] font-bold uppercase">
                            <ShieldCheck className="w-3 h-3" />
                            Proctored
                          </span>
                        )}
                        {a.requireWebcam && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 border border-slate-300 text-slate-700 text-[10px] font-bold uppercase">
                            <Camera className="w-3 h-3" />
                            Webcam
                          </span>
                        )}
                        {a.lastSubmission && (
                          <span
                            className={`px-2 py-0.5 rounded border text-[10px] font-bold uppercase ${
                              a.lastSubmission.proctoringStatus === "CLEAN"
                                ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                                : a.lastSubmission.proctoringStatus === "FLAGGED"
                                  ? "bg-amber-50 text-amber-800 border-amber-200"
                                  : "bg-red-50 text-red-800 border-red-200"
                            }`}
                          >
                            Last: {a.lastSubmission.proctoringStatus} ({a.lastSubmission.scorePct}%)
                          </span>
                        )}
                      </div>
                      <h3 className="text-base font-bold text-[#0b2545]">
                        {pickLocalized(locale, a.titleEn, a.titleHi)}
                      </h3>
                      <p className="text-xs text-slate-600 max-w-3xl">
                        {pickLocalized(locale, a.descriptionEn, a.descriptionHi)}
                      </p>
                      <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-slate-700">
                        <span>{a.questionCount} questions</span>
                        <span>{a.durationMinutes} min</span>
                        <span>Pass: {a.passingScore}%</span>
                        <span>
                          Attempts: {a.attemptsUsed} / {a.maxAttempts}
                        </span>
                        <span>
                          Deadline: {a.deadline ? formatDateTime(a.deadline, locale) : "Open"}
                        </span>
                      </div>
                    </div>

                    <div className="shrink-0">
                      <Link
                        href={`/assessments/${a.id}`}
                        className={`inline-flex items-center gap-2 px-4 py-2 rounded-md text-xs font-semibold ${
                          a.canAttempt
                            ? "bg-[#0b2545] hover:bg-[#133c6b] text-white"
                            : "bg-slate-200 text-slate-600"
                        }`}
                      >
                        <span>
                          {a.isPastDeadline
                            ? "Deadline Expired"
                            : a.remainingAttempts <= 0
                              ? "View Attempts"
                              : "Launch Exam"}
                        </span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* TAB 4: SHARED LIBRARY */}
            {activeTab === "LIBRARY" && (
              <div className="space-y-5">
                <div className="bg-white border border-[#dbe3ec] rounded-lg p-4 flex flex-wrap gap-3 items-center justify-between">
                  <select
                    value={libComp}
                    onChange={(e) => setLibComp(e.target.value)}
                    className="px-3 py-2 text-xs border border-slate-300 rounded-md bg-white"
                  >
                    <option value="ALL">All Competencies / Subjects</option>
                    {competenciesList.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.code} — {pickLocalized(locale, c.nameEn, c.nameHi)}
                      </option>
                    ))}
                  </select>

                  <div className="flex flex-wrap gap-1.5">
                    {(["ALL", "VIDEO", "PPT", "PDF", "STUDY_MATERIAL", "HTML", "LINK"] as const).map(
                      (fmt) => (
                        <button
                          key={fmt}
                          type="button"
                          onClick={() => setLibFormat(fmt)}
                          className={`px-2.5 py-1 rounded text-xs font-semibold border cursor-pointer ${
                            libFormat === fmt
                              ? "bg-[#0b2545] text-white border-[#0b2545]"
                              : "bg-slate-50 text-slate-700 border-slate-300"
                          }`}
                        >
                          {fmt.replace("_", " ")}
                        </button>
                      )
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredLibrary.map((item) => (
                    <article
                      key={item.id}
                      className="bg-white border border-[#dbe3ec] rounded-lg p-5 flex flex-col justify-between"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="px-2 py-0.5 rounded bg-[#0b2545] text-white text-[10px] font-bold uppercase">
                            {item.format.replace("_", " ")}
                          </span>
                          <span className="text-[11px] text-slate-500">
                            {formatBytes(item.fileSizeBytes)}
                          </span>
                        </div>
                        <h3 className="text-sm font-bold text-[#0b2545]">
                          {pickLocalized(locale, item.titleEn, item.titleHi)}
                        </h3>
                        {item.competency && (
                          <p className="text-[11px] font-semibold text-[#0e7490]">
                            {item.competency.code} · {item.competency.nameEn}
                          </p>
                        )}
                        <p className="text-xs text-slate-600 line-clamp-2">
                          {pickLocalized(locale, item.descriptionEn, item.descriptionHi)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setPreview({
                            title: pickLocalized(locale, item.titleEn, item.titleHi),
                            format: item.format,
                            url: item.url,
                            description: pickLocalized(
                              locale,
                              item.descriptionEn,
                              item.descriptionHi
                            ),
                          })
                        }
                        className="mt-4 w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md bg-[#0b2545] hover:bg-[#133c6b] text-white text-xs font-semibold cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Preview Resource
                      </button>
                    </article>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 5: PROFILE & CREDENTIAL WALLET */}
            {activeTab === "PROFILE" && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  {/* Profile Form */}
                  <form
                    onSubmit={handleSaveProfile}
                    className="lg:col-span-6 bg-white border border-[#dbe3ec] rounded-lg p-6 space-y-4"
                  >
                    <h2 className="text-lg font-bold text-[#0b2545] border-b border-slate-200 pb-2">
                      {locale === "hi" ? "प्रशिक्षु प्रोफ़ाइल" : "Trainee Profile & Cadre"}
                    </h2>
                    <div className="space-y-3">
                      <div>
                        <label className="block text-xs font-semibold text-[#0b2545] mb-1">
                          Full Name
                        </label>
                        <input
                          type="text"
                          required
                          value={nameInput}
                          onChange={(e) => setNameInput(e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#0b2545] mb-1">
                          IMD Division / Centre
                        </label>
                        <input
                          type="text"
                          required
                          value={divisionInput}
                          onChange={(e) => setDivisionInput(e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                        />
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-semibold text-[#0b2545] mb-1">
                            Cadre
                          </label>
                          <input
                            type="text"
                            value={cadre}
                            onChange={(e) => setCadre(e.target.value)}
                            placeholder="e.g., Scientific Assistant Cadre"
                            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-[#0b2545] mb-1">
                            Designation
                          </label>
                          <input
                            type="text"
                            value={designation}
                            onChange={(e) => setDesignation(e.target.value)}
                            placeholder="e.g., Meteorologist-A"
                            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                          />
                        </div>
                      </div>
                    </div>
                    <button
                      type="submit"
                      disabled={savingProfile}
                      className="px-4 py-2 rounded-md bg-[#0b2545] hover:bg-[#133c6b] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                    >
                      {savingProfile ? "Saving..." : "Save Profile"}
                    </button>
                  </form>

                  {/* External Credential Wallet */}
                  <div className="lg:col-span-6 bg-white border border-[#dbe3ec] rounded-lg p-6 space-y-4">
                    <h2 className="text-lg font-bold text-[#0b2545] border-b border-slate-200 pb-2">
                      {locale === "hi"
                        ? "बाहरी प्रमाणपत्र वॉलेट"
                        : "External Credential Wallet (≤25 MB)"}
                    </h2>

                    <form onSubmit={handleUploadCredential} className="space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <input
                          type="text"
                          required
                          placeholder="Credential Title *"
                          value={credTitle}
                          onChange={(e) => setCredTitle(e.target.value)}
                          className="px-3 py-2 text-xs border border-slate-300 rounded-md"
                        />
                        <input
                          type="text"
                          required
                          placeholder="Issuer (e.g., WMO / IMD) *"
                          value={credIssuer}
                          onChange={(e) => setCredIssuer(e.target.value)}
                          className="px-3 py-2 text-xs border border-slate-300 rounded-md"
                        />
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded border-2 border-dashed border-slate-300 bg-slate-50">
                        <input
                          type="file"
                          accept=".pdf,.png,.jpg,.jpeg,.webp"
                          onChange={(e) => setCredFile(e.target.files?.[0] ?? null)}
                          className="text-xs text-slate-700"
                        />
                        <button
                          type="submit"
                          disabled={uploadingCred}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#0e7490] hover:bg-[#0891b2] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          {uploadingCred ? "Uploading..." : "Upload"}
                        </button>
                      </div>
                    </form>

                    {credentials.length === 0 ? (
                      <p className="text-xs text-slate-500 text-center py-4">
                        No external credentials uploaded yet.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {credentials.map((cred) => (
                          <div
                            key={cred.id}
                            className="flex items-center justify-between gap-2 p-3 rounded-md bg-slate-50 border border-slate-200 text-xs"
                          >
                            <div className="min-w-0">
                              <p className="font-bold text-[#0b2545] truncate">{cred.title}</p>
                              <p className="text-[11px] text-slate-500">
                                {cred.issuer} · {formatDate(cred.uploadedAt, locale)}
                              </p>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() =>
                                  setPreview({
                                    title: cred.title,
                                    format: cred.mimeType.includes("pdf") ? "PDF" : "READING",
                                    url: cred.fileUrl,
                                  })
                                }
                                className="px-2.5 py-1 rounded bg-[#0b2545] text-white text-[11px] font-semibold cursor-pointer"
                              >
                                View
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteCredential(cred.id)}
                                className="p-1 rounded border border-red-200 text-red-700 hover:bg-red-50 cursor-pointer"
                                aria-label={`Delete ${cred.title}`}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Earned IMD Certificates */}
                <div className="bg-white border border-[#dbe3ec] rounded-lg p-6 space-y-4">
                  <h2 className="text-lg font-bold text-[#0b2545] border-b border-slate-200 pb-2">
                    {locale === "hi"
                      ? "अर्जित आईएमडी प्रमाणपत्र"
                      : "Earned Verifiable IMD Certificates"}
                  </h2>

                  {certificates.length === 0 ? (
                    <p className="text-xs text-slate-500 py-6 text-center">
                      Complete 100% of a course&apos;s modules and pass its linked proctored quiz
                      to auto-issue an official IMD certificate.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {certificates.map((cert) => (
                        <div
                          key={cert.id}
                          className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-5 space-y-3"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-xs font-extrabold text-[#0b2545]">
                              {cert.code}
                            </span>
                            <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-emerald-700 text-white">
                              {cert.status}
                            </span>
                          </div>
                          <div>
                            <h3 className="text-sm font-bold text-[#0b2545]">
                              {pickLocalized(locale, cert.course.titleEn, cert.course.titleHi)}
                            </h3>
                            <p className="text-[11px] text-slate-600">
                              Score: <strong>{cert.scorePct.toFixed(1)}%</strong> · Issued{" "}
                              {formatDate(cert.issuedAt, locale)}
                            </p>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <Link
                              href={`/certificates/${cert.code}`}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#0b2545] hover:bg-[#133c6b] text-white text-xs font-semibold"
                            >
                              <Award className="w-3.5 h-3.5" />
                              Print / A4 PDF
                            </Link>
                            <Link
                              href={`/verify/${cert.code}`}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-slate-300 bg-white hover:bg-slate-100 text-[#0b2545] text-xs font-semibold"
                            >
                              <ShieldCheck className="w-3.5 h-3.5" />
                              Public Verify
                            </Link>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      <ResourceViewerModal resource={preview} onClose={() => setPreview(null)} />
    </main>
  );
}
