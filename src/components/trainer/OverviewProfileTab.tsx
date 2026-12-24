"use client";

import { useState, type FormEvent } from "react";
import { CheckCircle2, Info, Plus, Save, Star, X } from "lucide-react";
import type { FeedbackItemDTO, TrainerProfileDTO } from "./types";
import { pickLocalized, type Locale } from "@/lib/i18n";
import { formatDate } from "@/lib/format";

export function FeedbackFeedTab({
  locale,
  profile,
  feedbacks,
}: {
  locale: Locale;
  profile: TrainerProfileDTO;
  feedbacks: FeedbackItemDTO[];
}) {
  const starCounts = [5, 4, 3, 2, 1].map((stars) => ({
    stars,
    count: feedbacks.filter((f) => f.rating === stars).length,
  }));
  const maxCount = Math.max(1, feedbacks.length);

  return (
    <div className="space-y-6">
      {/* Top Live Summary Rating Card */}
      <section className="rounded-2xl bg-white border border-slate-200 p-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
        <div className="md:col-span-4 text-center md:text-left md:border-r md:border-slate-200 md:pr-6 space-y-1">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Live Faculty Rating
          </p>
          <div className="inline-flex items-center gap-2 text-4xl font-extrabold text-[#0c2d57] tabular-nums">
            <Star className="w-8 h-8 fill-amber-400 text-amber-500" />
            {profile.ratingCount > 0 ? profile.avgRating.toFixed(2) : "—"}
          </div>
          <p className="text-xs text-slate-600 tabular-nums">
            {profile.ratingCount} verified trainee{" "}
            {profile.ratingCount === 1 ? "review" : "reviews"}
          </p>
        </div>

        <div className="md:col-span-8 space-y-2">
          {starCounts.map((row) => (
            <div key={row.stars} className="flex items-center gap-3 text-xs">
              <span className="w-12 font-bold text-[#0c2d57] tabular-nums">
                {row.stars} ★
              </span>
              <div className="flex-1 h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-amber-400"
                  style={{ width: `${(row.count / maxCount) * 100}%` }}
                />
              </div>
              <span className="w-8 text-right font-semibold text-slate-600 tabular-nums">
                {row.count}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Chronological Course-Tagged Review Cards */}
      <section className="space-y-3">
        <h2 className="text-lg font-extrabold text-[#0c2d57]">
          {locale === "hi"
            ? "कालानुक्रमिक प्रशिक्षु समीक्षाएँ"
            : "Chronological Course Reviews"}
        </h2>

        {feedbacks.length === 0 ? (
          <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center text-sm text-slate-500">
            No trainee reviews submitted yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {feedbacks.map((fb) => (
              <article
                key={fb.id}
                className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-[#0c2d57]">{fb.trainee.name}</p>
                    <p className="text-[11px] text-slate-500">
                      {[fb.trainee.cadre, fb.trainee.division].filter(Boolean).join(" • ")}
                    </p>
                  </div>
                  <div className="flex items-center gap-0.5 shrink-0">
                    {Array.from({ length: 5 }).map((_, idx) => (
                      <Star
                        key={idx}
                        className={`w-4 h-4 ${
                          idx < fb.rating
                            ? "text-amber-500 fill-amber-400"
                            : "text-slate-300"
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-[#0c2d57] text-white">
                    {fb.course.code}
                  </span>
                  <span className="text-xs font-semibold text-[#154c8a] truncate">
                    {pickLocalized(locale, fb.course.titleEn, fb.course.titleHi)}
                  </span>
                </div>

                <p className="text-xs text-slate-700 leading-relaxed">{fb.comment}</p>
                <p className="text-[11px] text-slate-400 pt-1 border-t border-slate-100 tabular-nums">
                  {formatDate(fb.createdAt, locale)}
                </p>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export function FacultyProfileTab({
  locale,
  profile,
  onProfileSaved,
}: {
  locale: Locale;
  profile: TrainerProfileDTO;
  onProfileSaved: (updated: TrainerProfileDTO) => void;
}) {
  const [cadre, setCadre] = useState(profile.cadre);
  const [qualifications, setQualifications] = useState(profile.qualifications);
  const [experienceYears, setExperienceYears] = useState(String(profile.experienceYears));
  const [bioEn, setBioEn] = useState(profile.bioEn || profile.bio);
  const [bioHi, setBioHi] = useState(profile.bioHi || "");
  const [tags, setTags] = useState<string[]>(profile.subjectExpertiseTags);
  const [tagInput, setTagInput] = useState("");
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  function addTag() {
    const clean = tagInput.trim().replace(/\s+/g, " ");
    if (!clean) return;
    if (!tags.some((t) => t.toLowerCase() === clean.toLowerCase())) {
      setTags((prev) => [...prev, clean]);
    }
    setTagInput("");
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
          cadre,
          qualifications,
          experienceYears: Number(experienceYears) || 0,
          bio: bioEn,
          bioEn,
          bioHi,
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
        text: "Faculty profile & expertise tags saved and synced.",
      });
    } catch {
      setToast({ type: "err", text: "Network error while saving profile." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSave}
      className="rounded-2xl bg-white border border-slate-200 p-6 space-y-5 max-w-4xl"
    >
      <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-slate-200">
        <div>
          <h2 className="text-lg font-extrabold text-[#0c2d57]">
            {locale === "hi"
              ? "संकाय प्रोफ़ाइल एवं विशेषज्ञता रजिस्ट्री"
              : "Faculty Profile & Expertise Registry"}
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            Maintain bilingual faculty credentials and operational subject tags.
          </p>
        </div>
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-[#15803d] text-[11px] font-bold">
          <CheckCircle2 className="w-3.5 h-3.5" />
          Live Registry
        </span>
      </div>

      {toast && (
        <div
          role="status"
          className={`px-4 py-2.5 rounded-xl text-xs font-bold border ${
            toast.type === "ok"
              ? "bg-emerald-50 border-emerald-200 text-[#15803d]"
              : "bg-red-50 border-red-200 text-red-800"
          }`}
        >
          {toast.text}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="sm:col-span-2">
          <label className="block text-xs font-bold text-[#0c2d57] mb-1">
            Qualifications
          </label>
          <input
            type="text"
            required
            value={qualifications}
            onChange={(e) => setQualifications(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus-ring"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-[#0c2d57] mb-1">
            Years of Experience
          </label>
          <input
            type="number"
            min={0}
            max={60}
            value={experienceYears}
            onChange={(e) => setExperienceYears(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus-ring tabular-nums"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-bold text-[#0c2d57] mb-1">
          Faculty Cadre / Rank
        </label>
        <input
          type="text"
          value={cadre}
          onChange={(e) => setCadre(e.target.value)}
          placeholder="e.g., Scientist-E (Radar Meteorology)"
          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus-ring"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-bold text-[#0c2d57] mb-1">
            Bio (EN)
          </label>
          <textarea
            rows={4}
            value={bioEn}
            onChange={(e) => setBioEn(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus-ring"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-[#0c2d57] mb-1">
            Bio (HI) / परिचय (हिंदी)
          </label>
          <textarea
            rows={4}
            value={bioHi}
            onChange={(e) => setBioHi(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus-ring"
          />
        </div>
      </div>

      <div className="space-y-2">
        <label className="block text-xs font-bold text-[#0c2d57]">
          Subject Expertise Tags
        </label>
        <div className="flex flex-wrap gap-2 p-3 rounded-xl border border-slate-200 bg-slate-50 min-h-[48px]">
          {tags.length === 0 && (
            <span className="text-xs text-slate-400">No tags added yet.</span>
          )}
          {tags.map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0c2d57] text-white text-xs font-medium"
            >
              {tag}
              <button
                type="button"
                onClick={() => setTags((prev) => prev.filter((t) => t !== tag))}
                className="hover:text-orange-300 cursor-pointer"
                aria-label={`Remove ${tag}`}
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>
        <div className="flex gap-2">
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
            placeholder="e.g., Dual-Pol Radar, Monsoon Forecasting"
            className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-xl focus-ring"
          />
          <button
            type="button"
            onClick={addTag}
            className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-[#0c2d57] text-xs font-bold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Tag
          </button>
        </div>

        <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#154c8a] bg-blue-50 border border-blue-100 rounded-xl px-3 py-2 w-full">
          <Info className="w-4 h-4 shrink-0" />
          <span>
            These expertise tags directly feed the Admin Competency Mapping engine.
          </span>
        </p>
      </div>

      <button
        type="submit"
        disabled={saving}
        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0c2d57] hover:bg-[#154c8a] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
      >
        <Save className="w-4 h-4" />
        {saving ? "Saving..." : "Save Faculty Profile"}
      </button>
    </form>
  );
}
