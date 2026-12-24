"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  Award,
  BookOpen,
  CalendarClock,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Compass,
  Eye,
  FolderOpen,
  Layers,
  Lock,
  PlayCircle,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Star,
  Trash2,
  Upload,
  UserCheck,
  X,
} from "lucide-react";
import type { EnrollmentStatus, LibraryFormat, ProctoringStatus } from "@prisma/client";
import type { HeaderUser } from "@/components/PortalHeader";
import { useLanguage } from "@/components/LanguageProvider";
import {
  ResourceViewerModal,
  type PreviewableResource,
} from "@/components/trainer/ResourceViewerModal";
import type { CompetencySummaryPayload, GapStatus, PriorityLevel } from "@/lib/competency";
import { pickLocalized, type Locale } from "@/lib/i18n";
import { formatBytes, formatDate, formatDateTime } from "@/lib/format";

interface TraineeWorkspaceClientProps {
  user: HeaderUser;
  locale?: Locale;
}

type TabKey = "OVERVIEW" | "CATALOG" | "ASSESSMENTS" | "LIBRARY" | "PROFILE";

interface CatalogItem {
  id: string;
  code: string;
  titleEn: string;
  titleHi: string;
  descriptionEn: string;
  descriptionHi: string;
  difficulty: string;
  estimatedHours: number;
  competency: { id: string; code: string; nameEn: string; nameHi: string; domain: string };
  trainer: {
    id: string;
    name: string;
    division: string;
    avgRating: number;
    ratingCount: number;
  };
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
  course: { id: string; code?: string | null; titleEn: string; titleHi: string } | null;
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
  course: { id: string; code?: string | null; titleEn: string; titleHi: string } | null;
}

interface CredentialEntry {
  id: string;
  title: string;
  issuer: string;
  issueYear?: string;
  fileUrl: string;
  mimeType: string;
  source?: "MANUAL" | "UPLOAD";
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
    code?: string | null;
    titleEn: string;
    titleHi: string;
    competency: { code: string; nameEn: string; nameHi: string };
  };
}

function fallbackEmpCode(user: HeaderUser): string {
  return user.employeeCode || `IMD-EMP-${user.id.slice(-4).toUpperCase()}`;
}

function gapBadge(status: GapStatus): string {
  switch (status) {
    case "ON_TRACK":
      return "bg-emerald-50 text-[#15803d] border-emerald-200";
    case "NEEDS_FOCUS":
      return "bg-amber-50 text-amber-800 border-amber-200";
    case "CRITICAL_GAP":
      return "bg-red-50 text-red-700 border-red-200";
    default:
      return "bg-slate-100 text-slate-700 border-slate-300";
  }
}

function gapBarColor(status: GapStatus): string {
  if (status === "ON_TRACK") return "bg-[#15803d]";
  if (status === "NEEDS_FOCUS") return "bg-amber-500";
  if (status === "CRITICAL_GAP") return "bg-red-600";
  return "bg-slate-300";
}

function priorityBadge(p: PriorityLevel): string {
  if (p === "HIGH") return "bg-red-50 text-red-700 border-red-200";
  if (p === "MEDIUM") return "bg-amber-50 text-amber-800 border-amber-200";
  return "bg-blue-50 text-[#154c8a] border-blue-200";
}

function TagEditor({
  label,
  tags,
  onChange,
  placeholder,
}: {
  label: string;
  tags: string[];
  onChange: (next: string[]) => void;
  placeholder: string;
}) {
  const [input, setInput] = useState("");
  function add() {
    const clean = input.trim().replace(/\s+/g, " ");
    if (!clean) return;
    if (!tags.some((t) => t.toLowerCase() === clean.toLowerCase())) {
      onChange([...tags, clean]);
    }
    setInput("");
  }
  return (
    <div>
      <label className="block text-xs font-bold text-[#0c2d57] mb-1.5">{label}</label>
      <div className="flex flex-wrap gap-1.5 p-2.5 rounded-xl border border-slate-200 bg-slate-50 min-h-[44px]">
        {tags.length === 0 && (
          <span className="text-xs text-slate-400">No items added yet.</span>
        )}
        {tags.map((t) => (
          <span
            key={t}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#0c2d57] text-white text-xs font-medium"
          >
            {t}
            <button
              type="button"
              onClick={() => onChange(tags.filter((x) => x !== t))}
              className="hover:text-orange-300 cursor-pointer"
              aria-label={`Remove ${t}`}
            >
              <X className="w-3 h-3" />
            </button>
          </span>
        ))}
      </div>
      <div className="flex gap-2 mt-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add();
            }
          }}
          placeholder={placeholder}
          className="flex-1 px-3 py-1.5 text-xs border border-slate-300 rounded-lg focus-ring"
        />
        <button
          type="button"
          onClick={add}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 text-[#0c2d57] text-xs font-semibold cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          Add
        </button>
      </div>
    </div>
  );
}

export function TraineeWorkspaceClient({ user: initialUser }: TraineeWorkspaceClientProps) {
  const router = useRouter();
  const { locale } = useLanguage();

  const [activeTab, setActiveTab] = useState<TabKey>("OVERVIEW");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const [user, setUser] = useState(initialUser);
  const [cadre, setCadre] = useState("");
  const [designation, setDesignation] = useState("");
  const [qualifications, setQualifications] = useState("");
  const [workExperience, setWorkExperience] = useState("");
  const [subjectInterests, setSubjectInterests] = useState<string[]>([]);
  const [technicalSkills, setTechnicalSkills] = useState<string[]>([]);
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

  // Library filters
  const [libComp, setLibComp] = useState("ALL");
  const [libFormat, setLibFormat] = useState<"ALL" | LibraryFormat>("ALL");
  const [preview, setPreview] = useState<PreviewableResource | null>(null);

  const [enrollingId, setEnrollingId] = useState<string | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);

  // Combined credential adder (manual or <= 25 MB upload)
  const [credMode, setCredMode] = useState<"UPLOAD" | "MANUAL">("UPLOAD");
  const [credTitle, setCredTitle] = useState("");
  const [credIssuer, setCredIssuer] = useState("");
  const [credYear, setCredYear] = useState(String(new Date().getFullYear()));
  const [credFile, setCredFile] = useState<File | null>(null);
  const [savingCred, setSavingCred] = useState(false);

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

      if (!compRes.ok || !enrRes.ok || !assessRes.ok || !libRes.ok || !profRes.ok) {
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
      setQualifications(profJson.profile?.qualifications ?? "");
      setWorkExperience(profJson.profile?.workExperience ?? "");
      setSubjectInterests(profJson.profile?.subjectInterests ?? []);
      setTechnicalSkills(profJson.profile?.technicalSkills ?? []);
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
          text:
            locale === "hi"
              ? "पाठ्यक्रम में नामांकन पूर्ण।"
              : "Enrolled successfully! Open Course to begin learning.",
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
          qualifications,
          workExperience,
          subjectInterests,
          technicalSkills,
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
        text: locale === "hi" ? "प्रोफ़ाइल सहेजी गई।" : "Officer profile saved.",
      });
      router.refresh();
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleAddCredential(e: FormEvent) {
    e.preventDefault();
    setSavingCred(true);
    setToast(null);
    try {
      let fileUrl = "";
      let mimeType = "";

      if (credMode === "UPLOAD") {
        if (!credFile) {
          setToast({ type: "err", text: "Please choose a PDF or image file (<= 25 MB)." });
          return;
        }
        const fd = new FormData();
        fd.append("file", credFile);
        const upRes = await fetch("/api/upload", { method: "POST", body: fd });
        const upJson = await upRes.json();
        if (!upRes.ok) {
          setToast({ type: "err", text: upJson.error ?? "Credential upload failed." });
          return;
        }
        fileUrl = upJson.url;
        mimeType = upJson.mimeType || "application/pdf";
      }

      const nextCreds: CredentialEntry[] = [
        ...credentials,
        {
          id: `cred-${Date.now()}`,
          title: credTitle.trim(),
          issuer: credIssuer.trim(),
          issueYear: credYear.trim(),
          fileUrl,
          mimeType,
          source: credMode,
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
        setToast({ type: "err", text: patchJson.error ?? "Could not save credential." });
        return;
      }

      setCredentials(nextCreds);
      setCredTitle("");
      setCredIssuer("");
      setCredFile(null);
      setToast({
        type: "ok",
        text:
          credMode === "UPLOAD"
            ? "Uploaded credential saved to wallet."
            : "Manual credential added to wallet.",
      });
    } finally {
      setSavingCred(false);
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

  const empCode = fallbackEmpCode(user);
  const enrolledCount = catalog.filter((c) => c.enrolled).length;
  const baselineDone = competency?.baselineCompleted ?? false;
  const baselineId = competency?.baselineAssessmentId ?? null;
  const validCerts = certificates.filter((c) => c.status === "VALID");
  const competenciesList = competency?.matrix.map((m) => m.competency) ?? [];

  const filteredCatalog = catalog.filter((c) => {
    const q = catalogSearch.trim().toLowerCase();
    const matchesSearch =
      !q ||
      c.code.toLowerCase().includes(q) ||
      c.titleEn.toLowerCase().includes(q) ||
      c.titleHi.toLowerCase().includes(q) ||
      c.competency.code.toLowerCase().includes(q) ||
      c.trainer.name.toLowerCase().includes(q);
    const matchesComp = catalogComp === "ALL" || c.competency.id === catalogComp;
    return matchesSearch && matchesComp;
  });

  const filteredLibrary = library.filter((item) => {
    const matchesComp = libComp === "ALL" || item.competency?.id === libComp;
    const matchesFormat = libFormat === "ALL" || item.format === libFormat;
    return matchesComp && matchesFormat;
  });

  const tabs: Array<{ key: TabKey; labelEn: string; labelHi: string; icon: typeof Compass }> = [
    {
      key: "OVERVIEW",
      labelEn: "Learning Path & Gaps",
      labelHi: "शिक्षण मार्ग व अंतर",
      icon: Compass,
    },
    {
      key: "CATALOG",
      labelEn: "IMD Course Catalog",
      labelHi: "पाठ्यक्रम सूची",
      icon: BookOpen,
    },
    {
      key: "ASSESSMENTS",
      labelEn: "MCQ Assessments",
      labelHi: "MCQ मूल्यांकन",
      icon: ClipboardCheck,
    },
    {
      key: "LIBRARY",
      labelEn: "Trainer Library",
      labelHi: "प्रशिक्षक पुस्तकालय",
      icon: FolderOpen,
    },
    {
      key: "PROFILE",
      labelEn: "My Profile",
      labelHi: "मेरी प्रोफ़ाइल",
      icon: Award,
    },
  ];

  const sortedAssessments = [...assessments].sort((a, b) => {
    if (a.isBaseline !== b.isBaseline) return a.isBaseline ? -1 : 1;
    const da = a.deadline ? new Date(a.deadline).getTime() : Number.MAX_SAFE_INTEGER;
    const db = b.deadline ? new Date(b.deadline).getTime() : Number.MAX_SAFE_INTEGER;
    return da - db;
  });

  return (
    <main className="flex-1 bg-[#f8fafc] py-6 sm:py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* 1. TOP IDENTITY & 3-TILE KPI BANNER */}
        <section className="rounded-2xl bg-white border border-slate-200 p-6 shadow-xs">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-[#15803d] text-[11px] font-bold uppercase tracking-wider">
                  <UserCheck className="w-3.5 h-3.5" />
                  APPROVED TRAINEE • <span className="font-mono">{empCode}</span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setLoading(true);
                    void loadAll();
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600 text-[11px] font-semibold cursor-pointer"
                >
                  <RefreshCw className={`w-3 h-3 ${loading ? "animate-spin" : ""}`} />
                  Sync
                </button>
              </div>
              <h1 className="font-bold text-2xl text-[#0c2d57] leading-tight truncate">
                {user.name}
              </h1>
              <p className="text-sm text-slate-600">
                {[cadre || "IMD Officer Trainee", user.division].filter(Boolean).join(" • ")}
              </p>
            </div>

            {/* 3-Tile KPI Strip */}
            <div className="grid grid-cols-3 gap-3 shrink-0 lg:min-w-[360px]">
              <div className="rounded-xl bg-blue-50 border border-blue-100 p-3.5 text-[#0c2d57]">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#154c8a]">
                  {locale === "hi" ? "नामांकित" : "Enrolled"}
                </p>
                <p className="text-2xl font-extrabold tabular-nums mt-0.5">{enrolledCount}</p>
              </div>
              <div className="rounded-xl bg-amber-50 border border-amber-100 p-3.5 text-amber-900">
                <p className="text-[11px] font-bold uppercase tracking-wider text-amber-700">
                  {locale === "hi" ? "बेसलाइन" : "Baseline"}
                </p>
                <p className="text-sm sm:text-base font-extrabold mt-1.5">
                  {baselineDone
                    ? locale === "hi"
                      ? "पूर्ण"
                      : "Done"
                    : locale === "hi"
                      ? "लंबित"
                      : "Pending"}
                </p>
              </div>
              <div className="rounded-xl bg-emerald-50 border border-emerald-100 p-3.5 text-emerald-900">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#15803d]">
                  {locale === "hi" ? "प्रमाणपत्र" : "Certs"}
                </p>
                <p className="text-2xl font-extrabold tabular-nums mt-0.5">
                  {validCerts.length}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 2. 5 PILL-STYLE WORKSPACE TABS */}
        <nav
          className="flex flex-wrap gap-2"
          role="tablist"
          aria-label="Trainee Portal sections"
        >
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
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                  active
                    ? "bg-[#0c2d57] text-white border-[#0c2d57] shadow-xs"
                    : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50 hover:text-[#0c2d57]"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{locale === "hi" ? tab.labelHi : tab.labelEn}</span>
              </button>
            );
          })}
        </nav>

        {error && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {toast && (
          <div
            role="status"
            className={`px-4 py-3 rounded-xl text-xs font-semibold border ${
              toast.type === "ok"
                ? "bg-emerald-50 border-emerald-200 text-[#15803d]"
                : "bg-red-50 border-red-200 text-red-800"
            }`}
          >
            {toast.text}
          </div>
        )}

        {loading ? (
          <div className="rounded-2xl bg-white border border-slate-200 p-12 text-center text-sm text-slate-500">
            Loading Trainee LMS datasets from Neon PostgreSQL...
          </div>
        ) : (
          <>
            {/* TAB 1: LEARNING PATH & GAPS */}
            {activeTab === "OVERVIEW" && competency && (
              <div className="space-y-6">
                {/* Earned Verifiable Certificates Banner */}
                {validCerts.length > 0 && (
                  <section className="rounded-2xl border border-emerald-300 bg-emerald-50/60 p-5 space-y-3">
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#15803d]">
                      <Award className="w-4 h-4" />
                      <span>
                        {locale === "hi"
                          ? "अर्जित सत्यापन योग्य प्रमाणपत्र"
                          : "Earned Verifiable IMD Certificates"}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {validCerts.map((cert) => (
                        <div
                          key={cert.id}
                          className="bg-white border border-emerald-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <p className="font-mono text-xs font-bold text-[#0c2d57]">
                              {cert.code}
                            </p>
                            <p className="text-xs font-semibold text-slate-700 truncate mt-0.5">
                              {pickLocalized(locale, cert.course.titleEn, cert.course.titleHi)}
                            </p>
                            <p className="text-[11px] font-bold text-[#15803d] tabular-nums mt-0.5">
                              Qualifying Score: {cert.scorePct.toFixed(1)}%
                            </p>
                          </div>
                          <Link
                            href={`/certificates/${cert.code}`}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#15803d] hover:bg-emerald-800 text-white text-xs font-bold shrink-0"
                          >
                            <ShieldCheck className="w-3.5 h-3.5" />
                            View PDF / QR
                          </Link>
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                {/* Baseline Diagnostic Hero Callout */}
                {baselineId && (
                  <section className="bg-gradient-to-r from-[#0c2d57] to-[#1a5296] rounded-2xl p-6 text-white flex flex-col md:flex-row md:items-center justify-between gap-5 shadow-xs">
                    <div className="space-y-1.5 max-w-2xl">
                      <p className="text-[11px] font-bold uppercase tracking-widest text-amber-300">
                        ROLE-BASED COMPETENCY DIAGNOSTIC
                      </p>
                      <h2 className="text-xl font-extrabold">
                        {locale === "hi"
                          ? "MoES/IMD मौसम वैज्ञानिक दक्षता बेसलाइन मूल्यांकन"
                          : "Benchmark Your Meteorological Readiness"}
                      </h2>
                      <p className="text-xs sm:text-sm text-sky-100/90 leading-relaxed">
                        {baselineDone
                          ? "Baseline diagnostic complete. Review or retake to refresh your skill-gap scores and priority-ranked learning path."
                          : "Complete the 5-domain diagnostic quiz covering Doppler Radar, Cyclone Forecasting, NWP, Agromet, and Aviation METAR to unlock your personalized remediation plan."}
                      </p>
                    </div>
                    <Link
                      href={`/assessments/${baselineId}`}
                      className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#ea580c] hover:bg-[#c2410c] text-white text-xs sm:text-sm font-bold shrink-0 transition-colors"
                    >
                      <span>
                        {baselineDone ? "Review / Retake Baseline" : "Start Baseline Quiz"}
                      </span>
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </section>
                )}

                {/* 3-Column Competency Proficiency & Skill-Gap Matrix */}
                <section className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-lg font-extrabold text-[#0c2d57]">
                        {locale === "hi"
                          ? "दक्षता एवं कौशल-अंतर मैट्रिक्स"
                          : "Competency Proficiency & Skill-Gap Matrix"}
                      </h2>
                      <p className="text-xs text-slate-600">
                        Live benchmark mastery aggregated from diagnostic &amp; graded assessments.
                      </p>
                    </div>
                    {competency.summaryCounts.averageMasteryPct !== null && (
                      <span className="px-3 py-1 rounded-full bg-white border border-slate-200 text-xs font-bold text-[#0c2d57] tabular-nums">
                        Avg Mastery: {competency.summaryCounts.averageMasteryPct}%
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {competency.matrix.map((row) => (
                      <article
                        key={row.competency.id}
                        className="rounded-2xl bg-white border border-slate-200 p-5 flex flex-col justify-between space-y-4"
                      >
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-slate-100 text-[#0c2d57] border border-slate-200">
                              {row.competency.code}
                            </span>
                            <span
                              className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ${gapBadge(
                                row.status
                              )}`}
                            >
                              {row.status.replace("_", " ")}
                            </span>
                          </div>
                          <h3 className="text-sm font-bold text-[#0c2d57] leading-snug">
                            {pickLocalized(
                              locale,
                              row.competency.nameEn,
                              row.competency.nameHi
                            )}
                          </h3>
                          <p className="text-[11px] text-slate-500">{row.competency.domain}</p>
                        </div>

                        <div className="space-y-1.5">
                          <div className="relative h-2.5 bg-slate-200 rounded-full overflow-hidden">
                            <div
                              className={`h-full transition-all ${gapBarColor(row.status)}`}
                              style={{ width: `${row.actualScore ?? 0}%` }}
                            />
                            <div
                              className="absolute top-0 bottom-0 w-0.5 bg-[#0c2d57]"
                              style={{ left: `${row.targetScore}%` }}
                            />
                          </div>
                          <div className="flex items-center justify-between text-xs font-semibold tabular-nums text-slate-700">
                            <span>
                              Current: {row.actualScore !== null ? `${row.actualScore}%` : "N/A"}
                            </span>
                            <span className="text-[#0c2d57]">Target: {row.targetScore}%</span>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                </section>

                {/* 2-Column Auto-Recommended Learning Path */}
                <section className="space-y-3">
                  <div>
                    <h2 className="text-lg font-extrabold text-[#0c2d57]">
                      {locale === "hi"
                        ? "ऑटो-अनुशंसित शिक्षण मार्ग"
                        : "Auto-Recommended Learning Path"}
                    </h2>
                    <p className="text-xs text-slate-600">
                      Ranked by remediation priority and gap deficit from your live profile.
                    </p>
                  </div>

                  {competency.recommendedCourses.length === 0 ? (
                    <div className="rounded-2xl bg-white border border-emerald-200 p-8 text-center text-sm font-semibold text-[#15803d]">
                      All published courses completed — outstanding readiness!
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                      {competency.recommendedCourses.map((rc) => (
                        <article
                          key={rc.id}
                          className="rounded-2xl bg-white border border-slate-200 p-5 flex flex-col justify-between gap-4"
                        >
                          <div className="space-y-2">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-[#0c2d57] text-white">
                                {rc.code}
                              </span>
                              <span
                                className={`text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full border ${priorityBadge(
                                  rc.priority
                                )}`}
                              >
                                {rc.priority} PRIORITY
                              </span>
                            </div>
                            <h3 className="text-base font-bold text-[#0c2d57] leading-snug">
                              {pickLocalized(locale, rc.titleEn, rc.titleHi)}
                            </h3>
                            <p className="text-xs font-semibold text-[#154c8a]">
                              Addresses {rc.targetStatus.replace("_", " ")} in{" "}
                              <span className="font-mono">{rc.competency.code}</span>
                              {rc.gapDeficit > 0 ? ` (−${rc.gapDeficit}% gap)` : ""}
                            </p>
                            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 pt-1 tabular-nums">
                              <span>{rc.difficulty}</span>
                              <span>•</span>
                              <span>
                                {(
                                  rc.estimatedHours ??
                                  Number((rc.totalDurationMinutes / 60).toFixed(1))
                                ).toFixed(1)}{" "}
                                hrs
                              </span>
                              <span>•</span>
                              <span>{rc.moduleCount} modules</span>
                            </div>
                          </div>

                          <div className="flex items-center justify-end">
                            {rc.enrollmentStatus ? (
                              <Link
                                href={`/courses/${rc.id}`}
                                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0c2d57] hover:bg-[#154c8a] text-white text-xs font-bold"
                              >
                                <PlayCircle className="w-4 h-4" />
                                Continue ({rc.progressPct}%)
                              </Link>
                            ) : (
                              <button
                                type="button"
                                disabled={enrollingId === rc.id}
                                onClick={() => void handleEnroll(rc.id, true)}
                                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#ea580c] hover:bg-[#c2410c] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                              >
                                {enrollingId === rc.id ? "Enrolling..." : "1-Click Enroll"}
                              </button>
                            )}
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </section>
              </div>
            )}

            {/* TAB 2: IMD COURSE CATALOG */}
            {activeTab === "CATALOG" && (
              <div className="space-y-5">
                <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3">
                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={catalogSearch}
                      onChange={(e) => setCatalogSearch(e.target.value)}
                      placeholder="Search by course code (IMD-101), title, competency, or faculty..."
                      className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-xl focus-ring"
                    />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setCatalogComp("ALL")}
                      className={`px-3 py-1 rounded-full text-xs font-semibold border cursor-pointer ${
                        catalogComp === "ALL"
                          ? "bg-[#0c2d57] text-white border-[#0c2d57]"
                          : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      All Subjects
                    </button>
                    {competenciesList.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setCatalogComp(c.id)}
                        className={`px-3 py-1 rounded-full text-xs font-semibold border cursor-pointer ${
                          catalogComp === c.id
                            ? "bg-[#0c2d57] text-white border-[#0c2d57]"
                            : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                        }`}
                      >
                        {c.code}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {filteredCatalog.map((c) => (
                    <article
                      key={c.id}
                      className="rounded-2xl bg-white border border-slate-200 p-5 flex flex-col justify-between hover:border-[#154c8a] transition-colors"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-[#0c2d57] text-white">
                            {c.code}
                          </span>
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-bold tabular-nums">
                            <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
                            {c.trainer.ratingCount > 0
                              ? c.trainer.avgRating.toFixed(1)
                              : "New"}
                          </span>
                        </div>
                        <h3 className="text-base font-bold text-[#0c2d57] leading-snug">
                          {pickLocalized(locale, c.titleEn, c.titleHi)}
                        </h3>
                        <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed">
                          {pickLocalized(locale, c.descriptionEn, c.descriptionHi)}
                        </p>
                        <div className="flex items-center gap-4 text-xs font-semibold text-slate-600 pt-1 tabular-nums">
                          <span className="inline-flex items-center gap-1">
                            <Layers className="w-3.5 h-3.5 text-[#154c8a]" />
                            {c.moduleCount} modules
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-[#15803d]" />
                            {c.estimatedHours.toFixed(1)} hrs
                          </span>
                        </div>

                        {c.enrollment && (
                          <div className="pt-2 space-y-1">
                            <div className="flex justify-between text-[11px] font-bold">
                              <span className="text-[#15803d]">{c.enrollment.status}</span>
                              <span className="tabular-nums text-[#0c2d57]">
                                {c.enrollment.progressPct}%
                              </span>
                            </div>
                            <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-[#15803d]"
                                style={{ width: `${c.enrollment.progressPct}%` }}
                              />
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="mt-5 pt-3 border-t border-slate-100 flex items-center gap-2">
                        {c.enrolled ? (
                          <Link
                            href={`/courses/${c.id}`}
                            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#0c2d57] hover:bg-[#154c8a] text-white text-xs font-bold"
                          >
                            <PlayCircle className="w-3.5 h-3.5" />
                            Open Course
                          </Link>
                        ) : (
                          <button
                            type="button"
                            disabled={enrollingId === c.id}
                            onClick={() => void handleEnroll(c.id)}
                            className="flex-1 px-3 py-2 rounded-xl bg-[#ea580c] hover:bg-[#c2410c] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                          >
                            {enrollingId === c.id ? "Enrolling..." : "Enroll Now"}
                          </button>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 3: MCQ ASSESSMENTS */}
            {activeTab === "ASSESSMENTS" && (
              <div className="space-y-3">
                {sortedAssessments.map((a) => {
                  const deadlineMs = a.deadline ? new Date(a.deadline).getTime() : null;
                  const daysLeft = deadlineMs
                    ? (deadlineMs - Date.now()) / (1000 * 60 * 60 * 24)
                    : null;
                  const isUrgent = daysLeft !== null && daysLeft <= 3;

                  return (
                    <article
                      key={a.id}
                      className="rounded-2xl bg-white border border-slate-200 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                    >
                      <div className="space-y-2 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          {a.isBaseline && (
                            <span className="px-2 py-0.5 rounded-full bg-amber-100 border border-amber-300 text-amber-900 text-[10px] font-bold uppercase">
                              BASELINE
                            </span>
                          )}
                          {(a.course?.code || a.competency?.code) && (
                            <span className="font-mono px-2 py-0.5 rounded bg-[#0c2d57] text-white text-[10px] font-bold uppercase">
                              {a.course?.code || a.competency?.code}
                            </span>
                          )}
                          {a.enableProctoring && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-50 border border-blue-200 text-[#154c8a] text-[10px] font-bold uppercase">
                              <Camera className="w-3 h-3" />
                              Proctored
                            </span>
                          )}
                          {a.deadline && (
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-bold ${
                                a.isPastDeadline || isUrgent
                                  ? "bg-red-50 border-red-200 text-red-700"
                                  : "bg-orange-50 border-orange-200 text-[#ea580c]"
                              }`}
                            >
                              <CalendarClock className="w-3 h-3" />
                              {a.isPastDeadline
                                ? "Expired"
                                : formatDateTime(a.deadline, locale)}
                            </span>
                          )}
                          {a.lastSubmission && (
                            <span
                              className={`px-2 py-0.5 rounded-full border text-[10px] font-bold uppercase tabular-nums ${
                                a.lastSubmission.passed
                                  ? "bg-emerald-50 text-[#15803d] border-emerald-200"
                                  : "bg-amber-50 text-amber-800 border-amber-200"
                              }`}
                            >
                              {a.lastSubmission.passed ? "PASS" : "RETRY"} •{" "}
                              {a.lastSubmission.scorePct.toFixed(0)}%
                            </span>
                          )}
                        </div>
                        <h3 className="text-base font-bold text-[#0c2d57]">
                          {pickLocalized(locale, a.titleEn, a.titleHi)}
                        </h3>
                        <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-slate-600 tabular-nums">
                          <span>{a.questionCount} MCQs</span>
                          <span>•</span>
                          <span>{a.durationMinutes} min</span>
                          <span>•</span>
                          <span>Pass: {a.passingScore}%</span>
                          <span>•</span>
                          <span>
                            Attempts: {a.attemptsUsed}/{a.maxAttempts}
                          </span>
                        </div>
                      </div>

                      <div className="shrink-0">
                        {a.isPastDeadline ? (
                          <button
                            type="button"
                            disabled
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 border border-slate-300 text-slate-500 text-xs font-bold cursor-not-allowed"
                          >
                            <Lock className="w-3.5 h-3.5" />
                            Expired
                          </button>
                        ) : (
                          <Link
                            href={`/assessments/${a.id}`}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0c2d57] hover:bg-[#154c8a] text-white text-xs font-bold"
                          >
                            <span>
                              {a.remainingAttempts <= 0 ? "View Attempts" : "Launch Exam"}
                            </span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </Link>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            {/* TAB 4: TRAINER LIBRARY */}
            {activeTab === "LIBRARY" && (
              <div className="space-y-5">
                <div className="rounded-2xl bg-white border border-slate-200 p-4 flex flex-wrap items-center gap-3">
                  <select
                    value={libComp}
                    onChange={(e) => setLibComp(e.target.value)}
                    className="px-3 py-2 text-xs font-semibold border border-slate-300 rounded-xl bg-white"
                  >
                    <option value="ALL">All Subjects / Competencies</option>
                    {competenciesList.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.code} — {pickLocalized(locale, c.nameEn, c.nameHi)}
                      </option>
                    ))}
                  </select>
                  <select
                    value={libFormat}
                    onChange={(e) => setLibFormat(e.target.value as "ALL" | LibraryFormat)}
                    className="px-3 py-2 text-xs font-semibold border border-slate-300 rounded-xl bg-white"
                  >
                    <option value="ALL">All Formats</option>
                    <option value="VIDEO">VIDEO</option>
                    <option value="PPT">PPT</option>
                    <option value="PDF">PDF</option>
                    <option value="STUDY_MATERIAL">STUDY MATERIAL</option>
                    <option value="HTML">HTML Deck</option>
                    <option value="LINK">LINK</option>
                  </select>
                  <span className="ml-auto text-xs font-bold text-slate-500 tabular-nums">
                    {filteredLibrary.length} resources
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {filteredLibrary.map((item) => (
                    <article
                      key={item.id}
                      className="rounded-2xl bg-white border border-slate-200 p-5 flex flex-col justify-between"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="px-2 py-0.5 rounded bg-[#0c2d57] text-white text-[10px] font-bold uppercase">
                            {item.format.replace("_", " ")}
                          </span>
                          <span className="text-[11px] text-slate-500">
                            {formatBytes(item.fileSizeBytes)}
                          </span>
                        </div>
                        <h3 className="text-sm font-bold text-[#0c2d57]">
                          {pickLocalized(locale, item.titleEn, item.titleHi)}
                        </h3>
                        {item.competency && (
                          <p className="text-[11px] font-mono font-semibold text-[#154c8a]">
                            {item.competency.code}
                            {item.course?.code ? ` • ${item.course.code}` : ""}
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
                        className="mt-4 w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#0c2d57] hover:bg-[#154c8a] text-white text-xs font-bold cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Open Preview
                      </button>
                    </article>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 5: MY PROFILE */}
            {activeTab === "PROFILE" && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <form
                  onSubmit={handleSaveProfile}
                  className="lg:col-span-7 rounded-2xl bg-white border border-slate-200 p-6 space-y-4"
                >
                  <h2 className="text-lg font-extrabold text-[#0c2d57] border-b border-slate-200 pb-3">
                    {locale === "hi"
                      ? "अधिकारी प्रोफ़ाइल एवं कौशल"
                      : "Officer Credentials & Competencies"}
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-[#0c2d57] mb-1">
                        Officer Name
                      </label>
                      <input
                        type="text"
                        required
                        value={nameInput}
                        onChange={(e) => setNameInput(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#0c2d57] mb-1">
                        IMD Division
                      </label>
                      <input
                        type="text"
                        required
                        value={divisionInput}
                        onChange={(e) => setDivisionInput(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#0c2d57] mb-1">
                        Cadre
                      </label>
                      <input
                        type="text"
                        value={cadre}
                        onChange={(e) => setCadre(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#0c2d57] mb-1">
                        Designation
                      </label>
                      <input
                        type="text"
                        value={designation}
                        onChange={(e) => setDesignation(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#0c2d57] mb-1">
                      Qualifications
                    </label>
                    <input
                      type="text"
                      value={qualifications}
                      onChange={(e) => setQualifications(e.target.value)}
                      placeholder="e.g., M.Sc. Atmospheric Sciences, IIT"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#0c2d57] mb-1">
                      Work Experience
                    </label>
                    <textarea
                      rows={3}
                      value={workExperience}
                      onChange={(e) => setWorkExperience(e.target.value)}
                      placeholder="Summarize operational forecasting / radar watch assignments..."
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                    />
                  </div>

                  <TagEditor
                    label="Subject Interests"
                    tags={subjectInterests}
                    onChange={setSubjectInterests}
                    placeholder="e.g., Cyclone Warning, Nowcasting"
                  />
                  <TagEditor
                    label="Technical & Meteorological Skills"
                    tags={technicalSkills}
                    onChange={setTechnicalSkills}
                    placeholder="e.g., Python, IRIS Radar, Dvorak Analysis"
                  />

                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="px-5 py-2.5 rounded-xl bg-[#0c2d57] hover:bg-[#154c8a] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                  >
                    {savingProfile ? "Saving..." : "Save Profile"}
                  </button>
                </form>

                {/* Manual + <= 25 MB Uploaded Credentials */}
                <div className="lg:col-span-5 rounded-2xl bg-white border border-slate-200 p-6 space-y-4">
                  <div className="border-b border-slate-200 pb-3 flex items-center justify-between gap-2">
                    <h2 className="text-lg font-extrabold text-[#0c2d57]">
                      Credential Wallet
                    </h2>
                    <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-[11px] font-semibold">
                      <button
                        type="button"
                        onClick={() => setCredMode("UPLOAD")}
                        className={`px-2.5 py-1 rounded-md cursor-pointer ${
                          credMode === "UPLOAD"
                            ? "bg-[#0c2d57] text-white"
                            : "text-slate-600"
                        }`}
                      >
                        Upload ≤25 MB
                      </button>
                      <button
                        type="button"
                        onClick={() => setCredMode("MANUAL")}
                        className={`px-2.5 py-1 rounded-md cursor-pointer ${
                          credMode === "MANUAL"
                            ? "bg-[#0c2d57] text-white"
                            : "text-slate-600"
                        }`}
                      >
                        Manual
                      </button>
                    </div>
                  </div>

                  <form onSubmit={handleAddCredential} className="space-y-3">
                    <input
                      type="text"
                      required
                      placeholder="Credential / Certificate Title *"
                      value={credTitle}
                      onChange={(e) => setCredTitle(e.target.value)}
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                    />
                    <div className="grid grid-cols-3 gap-2">
                      <input
                        type="text"
                        required
                        placeholder="Issuer (WMO/IMD) *"
                        value={credIssuer}
                        onChange={(e) => setCredIssuer(e.target.value)}
                        className="col-span-2 px-3 py-2 text-xs border border-slate-300 rounded-lg"
                      />
                      <input
                        type="text"
                        placeholder="Year"
                        value={credYear}
                        onChange={(e) => setCredYear(e.target.value)}
                        className="px-3 py-2 text-xs border border-slate-300 rounded-lg"
                      />
                    </div>

                    {credMode === "UPLOAD" && (
                      <div className="p-3 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50">
                        <input
                          type="file"
                          accept=".pdf,.png,.jpg,.jpeg,.webp"
                          onChange={(e) => setCredFile(e.target.files?.[0] ?? null)}
                          className="text-xs text-slate-700 w-full"
                        />
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={savingCred}
                      className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#ea580c] hover:bg-[#c2410c] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                    >
                      {credMode === "UPLOAD" ? (
                        <Upload className="w-3.5 h-3.5" />
                      ) : (
                        <Plus className="w-3.5 h-3.5" />
                      )}
                      {savingCred
                        ? "Saving..."
                        : credMode === "UPLOAD"
                          ? "Upload Credential"
                          : "Add Manual Entry"}
                    </button>
                  </form>

                  <div className="space-y-2 pt-2 border-t border-slate-100">
                    {credentials.length === 0 ? (
                      <p className="text-xs text-slate-500 text-center py-4">
                        No manual or uploaded credentials yet.
                      </p>
                    ) : (
                      credentials.map((cred) => (
                        <div
                          key={cred.id}
                          className="flex items-center justify-between gap-2 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="font-bold text-[#0c2d57] truncate">{cred.title}</p>
                            <p className="text-[11px] text-slate-500">
                              {cred.issuer}
                              {cred.issueYear ? ` • ${cred.issueYear}` : ""} •{" "}
                              {formatDate(cred.uploadedAt, locale)}
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {cred.fileUrl && (
                              <button
                                type="button"
                                onClick={() =>
                                  setPreview({
                                    title: cred.title,
                                    format: cred.mimeType.includes("pdf") ? "PDF" : "READING",
                                    url: cred.fileUrl,
                                  })
                                }
                                className="px-2.5 py-1 rounded-lg bg-[#0c2d57] text-white text-[11px] font-semibold cursor-pointer"
                              >
                                View
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => void handleDeleteCredential(cred.id)}
                              className="p-1.5 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 cursor-pointer"
                              aria-label={`Delete ${cred.title}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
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
