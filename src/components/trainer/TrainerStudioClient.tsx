"use client";

import { useCallback, useEffect, useState } from "react";
import {
  BookOpen,
  ClipboardCheck,
  FolderOpen,
  MessageSquare,
  RefreshCw,
  ShieldCheck,
  Star,
  UserCog,
} from "lucide-react";
import type { HeaderUser } from "@/components/PortalHeader";
import { useLanguage } from "@/components/LanguageProvider";
import type { Locale } from "@/lib/i18n";
import type {
  AssessmentDTO,
  CompetencyItem,
  CourseDTO,
  FeedbackItemDTO,
  LibraryResourceDTO,
  TrainerProfileDTO,
} from "./types";
import { FacultyProfileTab, FeedbackFeedTab } from "./OverviewProfileTab";
import { CourseBuilderTab } from "./CourseBuilderTab";
import { LibraryTab } from "./LibraryTab";
import { McqIntegrityTab } from "./AssessmentIntegrityTab";

interface TrainerStudioClientProps {
  user: HeaderUser;
  locale?: Locale;
}

type TabKey = "courses" | "library" | "mcq_integrity" | "feedback" | "profile";

function fallbackEmpCode(user: HeaderUser): string {
  return user.employeeCode || `IMD-FAC-${user.id.slice(-4).toUpperCase()}`;
}

export function TrainerStudioClient({ user }: TrainerStudioClientProps) {
  const { locale } = useLanguage();
  const [activeTab, setActiveTab] = useState<TabKey>("courses");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [profile, setProfile] = useState<TrainerProfileDTO>({
    cadre: "Scientist Cadre",
    qualifications: "",
    experienceYears: 0,
    bio: "",
    bioEn: "",
    bioHi: "",
    subjectExpertiseTags: [],
    avgRating: 0,
    ratingCount: 0,
  });
  const [feedbacks, setFeedbacks] = useState<FeedbackItemDTO[]>([]);
  const [competencies, setCompetencies] = useState<CompetencyItem[]>([]);
  const [courses, setCourses] = useState<CourseDTO[]>([]);
  const [library, setLibrary] = useState<LibraryResourceDTO[]>([]);
  const [assessments, setAssessments] = useState<AssessmentDTO[]>([]);

  const loadAll = useCallback(async () => {
    setError(null);
    try {
      const [profRes, courseRes, libRes, assessRes] = await Promise.all([
        fetch("/api/trainer/profile", { cache: "no-store" }),
        fetch("/api/courses", { cache: "no-store" }),
        fetch("/api/library", { cache: "no-store" }),
        fetch("/api/assessments", { cache: "no-store" }),
      ]);

      if (!profRes.ok || !courseRes.ok || !libRes.ok || !assessRes.ok) {
        setError("Failed to load one or more Faculty Studio datasets. Please refresh.");
        return;
      }

      const [profJson, courseJson, libJson, assessJson] = await Promise.all([
        profRes.json(),
        courseRes.json(),
        libRes.json(),
        assessRes.json(),
      ]);

      setProfile({
        cadre: profJson.profile?.cadre ?? "Scientist Cadre",
        qualifications: profJson.profile?.qualifications ?? "",
        experienceYears: profJson.profile?.experienceYears ?? 0,
        bio: profJson.profile?.bio ?? "",
        bioEn: profJson.profile?.bioEn ?? profJson.profile?.bio ?? "",
        bioHi: profJson.profile?.bioHi ?? "",
        subjectExpertiseTags: profJson.profile?.subjectExpertiseTags ?? [],
        avgRating: profJson.ratingSummary?.avgRating ?? profJson.profile?.avgRating ?? 0,
        ratingCount: profJson.ratingSummary?.ratingCount ?? profJson.profile?.ratingCount ?? 0,
      });
      setFeedbacks(profJson.feedbacks ?? []);
      setCompetencies(profJson.competencies ?? []);
      setCourses(courseJson.courses ?? []);
      setLibrary(libJson.resources ?? []);
      setAssessments(assessJson.assessments ?? []);
    } catch {
      setError("Network error while loading Trainer Studio.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const totalEnrollments = courses.reduce((acc, c) => acc + c.enrollmentCount, 0);
  const flaggedSubmissions = assessments.reduce(
    (sum, a) => sum + a.integritySummary.flagged + a.integritySummary.autoSubmitted,
    0
  );
  const empCode = fallbackEmpCode(user);

  const tabs: Array<{
    key: TabKey;
    labelEn: string;
    labelHi: string;
    icon: typeof BookOpen;
  }> = [
    {
      key: "courses",
      labelEn: "Courses & Cohort",
      labelHi: "पाठ्यक्रम व समूह",
      icon: BookOpen,
    },
    {
      key: "library",
      labelEn: "Shared Library",
      labelHi: "साझा पुस्तकालय",
      icon: FolderOpen,
    },
    {
      key: "mcq_integrity",
      labelEn: "MCQ & Integrity",
      labelHi: "MCQ व अखंडता",
      icon: ClipboardCheck,
    },
    {
      key: "feedback",
      labelEn: "Trainee Feedback",
      labelHi: "प्रशिक्षु प्रतिक्रिया",
      icon: MessageSquare,
    },
    {
      key: "profile",
      labelEn: "Faculty Profile",
      labelHi: "संकाय प्रोफ़ाइल",
      icon: UserCog,
    },
  ];

  return (
    <main className="flex-1 bg-[#f8fafc] py-6 sm:py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* 1. TOP FACULTY IDENTITY & 4-TILE KPI BANNER */}
        <section className="rounded-2xl bg-white border border-slate-200 p-6 shadow-xs">
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-6">
            <div className="space-y-2 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-orange-50 border border-orange-200 text-[#ea580c] text-[11px] font-bold uppercase tracking-wider">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  APPROVED FACULTY • <span className="font-mono">{empCode}</span>
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-bold tabular-nums">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                  {profile.ratingCount > 0 ? profile.avgRating.toFixed(1) : "—"} (
                  {profile.ratingCount})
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
                {[profile.cadre || "Scientist Cadre", user.division].filter(Boolean).join(" • ")}
              </p>
            </div>

            {/* 4-Tile KPI Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 shrink-0">
              <div className="rounded-xl bg-blue-50 border border-blue-100 p-3.5 min-w-[125px]">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#154c8a]">
                  Courses Managed
                </p>
                <p className="text-2xl font-extrabold text-[#0c2d57] tabular-nums mt-0.5">
                  {courses.length}
                </p>
              </div>
              <div className="rounded-xl bg-emerald-50 border border-emerald-100 p-3.5 min-w-[125px]">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#15803d]">
                  Total Enrollments
                </p>
                <p className="text-2xl font-extrabold text-emerald-900 tabular-nums mt-0.5">
                  {totalEnrollments}
                </p>
              </div>
              <div className="rounded-xl bg-amber-50 border border-amber-100 p-3.5 min-w-[125px]">
                <p className="text-[10px] font-bold uppercase tracking-wider text-amber-800">
                  Published MCQs
                </p>
                <p className="text-2xl font-extrabold text-amber-900 tabular-nums mt-0.5">
                  {assessments.length}
                </p>
              </div>
              <div className="rounded-xl bg-red-50 border border-red-100 p-3.5 min-w-[125px]">
                <p className="text-[10px] font-bold uppercase tracking-wider text-red-700">
                  Integrity Flags
                </p>
                <p className="text-2xl font-extrabold text-red-800 tabular-nums mt-0.5">
                  {flaggedSubmissions}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 2. 5 MATCHING ROUNDED-XL STUDIO TABS */}
        <nav
          className="flex flex-wrap gap-2"
          role="tablist"
          aria-label="Trainer Studio sections"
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
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs font-semibold">
            {error}
          </div>
        )}

        {loading ? (
          <div className="rounded-2xl bg-white border border-slate-200 p-12 text-center text-sm text-slate-500">
            Loading Faculty Studio telemetry from Neon PostgreSQL...
          </div>
        ) : (
          <>
            {activeTab === "courses" && (
              <CourseBuilderTab
                locale={locale}
                courses={courses}
                competencies={competencies}
                onRefresh={loadAll}
              />
            )}
            {activeTab === "library" && (
              <LibraryTab
                locale={locale}
                resources={library}
                competencies={competencies}
                courses={courses}
                onRefresh={loadAll}
              />
            )}
            {activeTab === "mcq_integrity" && (
              <McqIntegrityTab
                locale={locale}
                assessments={assessments}
                courses={courses}
                competencies={competencies}
                onRefresh={loadAll}
              />
            )}
            {activeTab === "feedback" && (
              <FeedbackFeedTab
                locale={locale}
                profile={profile}
                feedbacks={feedbacks}
              />
            )}
            {activeTab === "profile" && (
              <FacultyProfileTab
                locale={locale}
                profile={profile}
                onProfileSaved={(updated) => setProfile(updated)}
              />
            )}
          </>
        )}
      </div>
    </main>
  );
}
