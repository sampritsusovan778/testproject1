"use client";

import { useCallback, useEffect, useState } from "react";
import {
  BookOpen,
  ClipboardCheck,
  FolderOpen,
  LayoutDashboard,
  RefreshCw,
  ShieldAlert,
} from "lucide-react";
import type { HeaderUser } from "@/components/PortalHeader";
import type { Locale } from "@/lib/i18n";
import type {
  AssessmentDTO,
  CompetencyItem,
  CourseDTO,
  FeedbackItemDTO,
  LibraryResourceDTO,
  TrainerProfileDTO,
} from "./types";
import { OverviewProfileTab } from "./OverviewProfileTab";
import { CourseBuilderTab } from "./CourseBuilderTab";
import { LibraryTab } from "./LibraryTab";
import { AssessmentBuilderTab, IntegrityAuditTab } from "./AssessmentIntegrityTab";

interface TrainerStudioClientProps {
  user: HeaderUser;
  locale: Locale;
}

type TabKey = "overview" | "courses" | "library" | "assessments" | "integrity";

export function TrainerStudioClient({ user, locale }: TrainerStudioClientProps) {
  const [activeTab, setActiveTab] = useState<TabKey>("overview");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [profile, setProfile] = useState<TrainerProfileDTO>({
    qualifications: "",
    experienceYears: 0,
    bio: "",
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
        ...profJson.profile,
        avgRating: profJson.ratingSummary?.avgRating ?? profJson.profile.avgRating ?? 0,
        ratingCount: profJson.ratingSummary?.ratingCount ?? profJson.profile.ratingCount ?? 0,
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

  const kpis = {
    totalCourses: courses.length,
    publishedCourses: courses.filter((c) => c.isPublished).length,
    libraryCount: library.length,
    assessmentCount: assessments.length,
    flaggedSubmissions: assessments.reduce(
      (sum, a) => sum + a.integritySummary.flagged + a.integritySummary.autoSubmitted,
      0
    ),
  };

  const tabs: Array<{ key: TabKey; labelEn: string; labelHi: string; icon: typeof LayoutDashboard }> = [
    { key: "overview", labelEn: "Overview & Profile", labelHi: "अवलोकन व प्रोफ़ाइल", icon: LayoutDashboard },
    { key: "courses", labelEn: "Course Builder", labelHi: "पाठ्यक्रम बिल्डर", icon: BookOpen },
    { key: "library", labelEn: "Shared Library", labelHi: "साझा पुस्तकालय", icon: FolderOpen },
    { key: "assessments", labelEn: "Proctored MCQs", labelHi: "प्रॉक्टर्ड MCQ", icon: ClipboardCheck },
    { key: "integrity", labelEn: "Integrity & Resets", labelHi: "अखंडता ऑडिट", icon: ShieldAlert },
  ];

  return (
    <main className="flex-1">
      {/* Studio Banner */}
      <section className="bg-[#0b2545] text-white border-b-4 border-[#0e7490]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-cyan-200">
                Portal 1 · Approved Faculty Studio
              </p>
              <h1 className="text-2xl font-extrabold mt-0.5">{user.name}</h1>
              <p className="text-xs text-slate-300 mt-0.5">{user.division}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                void loadAll();
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-white/10 hover:bg-white/20 text-white border border-white/20 text-xs font-semibold cursor-pointer self-start sm:self-auto"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              Refresh Live Data
            </button>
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

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {error && (
          <div className="mb-5 p-3 rounded-md bg-red-50 border border-red-200 text-red-800 text-xs font-medium">
            {error}
          </div>
        )}

        {loading ? (
          <div className="bg-white border border-[#dbe3ec] rounded-lg p-12 text-center text-sm text-slate-500">
            Loading Faculty Studio telemetry from Neon PostgreSQL...
          </div>
        ) : (
          <>
            {activeTab === "overview" && (
              <OverviewProfileTab
                locale={locale}
                profile={profile}
                feedbacks={feedbacks}
                kpis={kpis}
                onProfileSaved={(updated) => setProfile(updated)}
              />
            )}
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
            {activeTab === "assessments" && (
              <AssessmentBuilderTab
                locale={locale}
                assessments={assessments}
                courses={courses}
                competencies={competencies}
                onRefresh={loadAll}
              />
            )}
            {activeTab === "integrity" && (
              <IntegrityAuditTab
                locale={locale}
                assessments={assessments}
                onRefresh={loadAll}
              />
            )}
          </>
        )}
      </div>
    </main>
  );
}
