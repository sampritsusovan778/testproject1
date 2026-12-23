"use client";

import { useState, type FormEvent } from "react";
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  FolderOpen,
  Plus,
  Save,
  Star,
  X,
} from "lucide-react";
import type { FeedbackItemDTO, TrainerProfileDTO } from "./types";
import { pickLocalized, type Locale } from "@/lib/i18n";
import { formatDate } from "@/lib/format";

interface OverviewProfileTabProps {
  locale: Locale;
  profile: TrainerProfileDTO;
  feedbacks: FeedbackItemDTO[];
  kpis: {
    totalCourses: number;
    publishedCourses: number;
    libraryCount: number;
    assessmentCount: number;
    flaggedSubmissions: number;
  };
  onProfileSaved: (updated: TrainerProfileDTO) => void;
}

export function OverviewProfileTab({
  locale,
  profile,
  feedbacks,
  kpis,
  onProfileSaved,
}: OverviewProfileTabProps) {
  const [qualifications, setQualifications] = useState(profile.qualifications);
  const [experienceYears, setExperienceYears] = useState(String(profile.experienceYears));
  const [bio, setBio] = useState(profile.bio);
  const [tags, setTags] = useState<string[]>(profile.subjectExpertiseTags);
  const [tagInput, setTagInput] = useState("");
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  function addTag() {
    const clean = tagInput.trim().replace(/\s+/g, " ");
    if (!clean) return;
    if (tags.some((t) => t.toLowerCase() === clean.toLowerCase())) {
      setTagInput("");
      return;
    }
    setTags((prev) => [...prev, clean]);
    setTagInput("");
  }

  function removeTag(target: string) {
    setTags((prev) => prev.filter((t) => t !== target));
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setToast(null);
    try {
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
        setToast({ type: "err", text: json.error ?? "Failed to update profile." });
        return;
      }
      setTags(json.profile.subjectExpertiseTags);
      onProfileSaved(json.profile);
      setToast({
        type: "ok",
        text:
          locale === "hi"
            ? "प्रोफ़ाइल और विशेषज्ञता टैग Admin Competency Mapping में सिंक किए गए।"
            : json.message ?? "Profile saved and synced to Admin Competency Mapping.",
      });
    } catch {
      setToast({ type: "err", text: "Network error while saving profile." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <div className="bg-white border border-[#dbe3ec] border-t-4 border-t-[#0b2545] rounded-lg p-4">
          <div className="flex items-center justify-between text-slate-500 text-xs mb-1">
            <span>{locale === "hi" ? "पाठ्यक्रम" : "Courses"}</span>
            <BookOpen className="w-4 h-4 text-[#0b2545]" />
          </div>
          <p className="text-2xl font-extrabold text-[#0b2545] tabular-nums">
            {kpis.totalCourses}
          </p>
          <p className="text-[11px] text-emerald-700 font-semibold">
            {kpis.publishedCourses} {locale === "hi" ? "प्रकाशित" : "published"}
          </p>
        </div>

        <div className="bg-white border border-[#dbe3ec] border-t-4 border-t-[#0e7490] rounded-lg p-4">
          <div className="flex items-center justify-between text-slate-500 text-xs mb-1">
            <span>{locale === "hi" ? "पुस्तकालय" : "Library"}</span>
            <FolderOpen className="w-4 h-4 text-[#0e7490]" />
          </div>
          <p className="text-2xl font-extrabold text-[#0b2545] tabular-nums">
            {kpis.libraryCount}
          </p>
          <p className="text-[11px] text-slate-500">
            {locale === "hi" ? "साझा संसाधन" : "shared assets"}
          </p>
        </div>

        <div className="bg-white border border-[#dbe3ec] border-t-4 border-t-[#138808] rounded-lg p-4">
          <div className="flex items-center justify-between text-slate-500 text-xs mb-1">
            <span>{locale === "hi" ? "मूल्यांकन" : "Assessments"}</span>
            <ClipboardCheck className="w-4 h-4 text-[#138808]" />
          </div>
          <p className="text-2xl font-extrabold text-[#0b2545] tabular-nums">
            {kpis.assessmentCount}
          </p>
          <p className="text-[11px] text-slate-500">
            {locale === "hi" ? "सक्रिय क्विज़" : "active quizzes"}
          </p>
        </div>

        <div className="bg-white border border-[#dbe3ec] border-t-4 border-t-amber-500 rounded-lg p-4">
          <div className="flex items-center justify-between text-slate-500 text-xs mb-1">
            <span>{locale === "hi" ? "फ्लैग लॉग" : "Integrity Flags"}</span>
            <AlertTriangle className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-2xl font-extrabold text-[#0b2545] tabular-nums">
            {kpis.flaggedSubmissions}
          </p>
          <p className="text-[11px] text-amber-700 font-semibold">
            {locale === "hi" ? "ऑडिट हेतु" : "flagged / auto"}
          </p>
        </div>

        <div className="bg-white border border-[#dbe3ec] border-t-4 border-t-[#ff9933] rounded-lg p-4 col-span-2 md:col-span-1">
          <div className="flex items-center justify-between text-slate-500 text-xs mb-1">
            <span>{locale === "hi" ? "संकाय रेटिंग" : "Avg Rating"}</span>
            <Star className="w-4 h-4 text-amber-500 fill-amber-400" />
          </div>
          <p className="text-2xl font-extrabold text-[#0b2545] tabular-nums">
            {profile.ratingCount > 0 ? profile.avgRating.toFixed(2) : "—"}
          </p>
          <p className="text-[11px] text-slate-500">
            {profile.ratingCount} {locale === "hi" ? "समीक्षाएँ" : "reviews"}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Editable Profile + Expertise Tag Editor */}
        <form
          onSubmit={handleSave}
          className="lg:col-span-7 bg-white border border-[#dbe3ec] rounded-lg p-6 space-y-4"
        >
          <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-slate-200">
            <div>
              <h2 className="text-lg font-bold text-[#0b2545]">
                {locale === "hi"
                  ? "संकाय प्रोफ़ाइल एवं विशेषज्ञता टैग"
                  : "Faculty Profile & Expertise Tags"}
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                {locale === "hi"
                  ? "आपकी विषय विशेषज्ञता सीधे प्रशासक दक्षता मैपिंग से सिंक होती है।"
                  : "Expertise chips automatically feed institutional SME mapping."}
              </p>
            </div>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Synced to Admin Competency Mapping
            </span>
          </div>

          {toast && (
            <div
              role="status"
              className={`px-3 py-2 rounded-md text-xs font-medium border ${
                toast.type === "ok"
                  ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                  : "bg-red-50 border-red-200 text-red-800"
              }`}
            >
              {toast.text}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="sm:col-span-3">
              <label className="block text-xs font-semibold text-[#0b2545] mb-1">
                {locale === "hi" ? "शैक्षणिक योग्यता एवं पद" : "Qualifications & Designation"}
              </label>
              <input
                type="text"
                required
                value={qualifications}
                onChange={(e) => setQualifications(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus-ring"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#0b2545] mb-1">
                {locale === "hi" ? "अनुभव (वर्ष)" : "Experience (Yrs)"}
              </label>
              <input
                type="number"
                min={0}
                max={60}
                value={experienceYears}
                onChange={(e) => setExperienceYears(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus-ring"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0b2545] mb-1">
              {locale === "hi" ? "संकाय परिचय" : "Operational Bio"}
            </label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus-ring"
            />
          </div>

          {/* Interactive Chip Editor */}
          <div>
            <label className="block text-xs font-semibold text-[#0b2545] mb-1.5">
              {locale === "hi" ? "विषय विशेषज्ञता टैग" : "Subject Expertise Tags"}
            </label>
            <div className="flex flex-wrap gap-2 p-2.5 rounded-md border border-slate-300 bg-slate-50 min-h-[46px]">
              {tags.length === 0 && (
                <span className="text-xs text-slate-400">
                  No expertise tags yet — add tags below.
                </span>
              )}
              {tags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#0b2545] text-white text-xs font-medium"
                >
                  {tag}
                  <button
                    type="button"
                    onClick={() => removeTag(tag)}
                    className="hover:text-cyan-300 cursor-pointer"
                    aria-label={`Remove ${tag}`}
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
            <div className="flex gap-2 mt-2">
              <input
                type="text"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addTag();
                  }
                }}
                placeholder="e.g., Dual-Pol Radar, Monsoon Dynamics"
                className="flex-1 px-3 py-1.5 text-xs border border-slate-300 rounded-md focus-ring"
              />
              <button
                type="button"
                onClick={addTag}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-slate-200 hover:bg-slate-300 text-[#0b2545] text-xs font-semibold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Tag
              </button>
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#0b2545] hover:bg-[#133c6b] text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60"
            >
              <Save className="w-3.5 h-3.5" />
              {saving
                ? locale === "hi"
                  ? "सहेजा जा रहा है..."
                  : "Saving..."
                : locale === "hi"
                  ? "प्रोफ़ाइल व टैग सहेजें"
                  : "Save Profile & Expertise Tags"}
            </button>
          </div>
        </form>

        {/* Live Trainee Feedback-to-Rating Feed */}
        <div className="lg:col-span-5 bg-white border border-[#dbe3ec] rounded-lg p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-200">
            <div>
              <h2 className="text-lg font-bold text-[#0b2545]">
                {locale === "hi" ? "प्रशिक्षु प्रतिक्रिया फ़ीड" : "Live Trainee Feedback"}
              </h2>
              <p className="text-xs text-slate-500">
                {locale === "hi"
                  ? "Neon DB से गणना की गई औसत रेटिंग"
                  : "Live rating rollup aggregated from Neon"}
              </p>
            </div>
            <div className="text-right">
              <div className="inline-flex items-center gap-1 text-base font-extrabold text-[#0b2545]">
                <Star className="w-4 h-4 text-amber-500 fill-amber-400" />
                {profile.ratingCount > 0 ? profile.avgRating.toFixed(2) : "0.00"}
              </div>
              <p className="text-[10px] text-slate-500 uppercase font-bold">
                {profile.ratingCount} ratings
              </p>
            </div>
          </div>

          {feedbacks.length === 0 ? (
            <p className="text-xs text-slate-500 py-8 text-center">
              No trainee feedback received yet.
            </p>
          ) : (
            <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
              {feedbacks.map((fb) => (
                <div
                  key={fb.id}
                  className="rounded-md border border-slate-200 bg-slate-50 p-3.5 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#0b2545]">
                      {fb.trainee.name}
                    </span>
                    <div className="flex items-center gap-0.5">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`w-3.5 h-3.5 ${
                            i < fb.rating
                              ? "text-amber-500 fill-amber-400"
                              : "text-slate-300"
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  <p className="text-[11px] font-medium text-[#0e7490]">
                    {pickLocalized(locale, fb.course.titleEn, fb.course.titleHi)}
                  </p>
                  <p className="text-xs text-slate-700 leading-relaxed">{fb.comment}</p>
                  <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1">
                    <span className="truncate">{fb.trainee.division}</span>
                    <span>{formatDate(fb.createdAt, locale)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
