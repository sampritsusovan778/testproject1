"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import {
  Award,
  Clock,
  Eye,
  EyeOff,
  Layers,
  Pencil,
  Plus,
  Trash2,
  Users,
  X,
} from "lucide-react";
import type { ModuleType } from "@prisma/client";
import type { CompetencyItem, CourseDTO, ModuleDTO } from "./types";
import { pickLocalized, type Locale } from "@/lib/i18n";
import { formatDuration } from "@/lib/format";

interface CourseBuilderTabProps {
  locale: Locale;
  courses: CourseDTO[];
  competencies: CompetencyItem[];
  onRefresh: () => Promise<void>;
}

const MODULE_TYPES: ModuleType[] = ["READING", "VIDEO", "PPT", "PDF", "HTML"];

function blankModule(index: number): ModuleDTO {
  return {
    orderIndex: index,
    titleEn: "",
    titleHi: "",
    type: "READING",
    contentUrl: "",
    readingBodyEn: "",
    readingBodyHi: "",
    durationMinutes: 20,
  };
}

export function CourseBuilderTab({
  locale,
  courses,
  competencies,
  onRefresh,
}: CourseBuilderTabProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [titleEn, setTitleEn] = useState("");
  const [titleHi, setTitleHi] = useState("");
  const [descriptionEn, setDescriptionEn] = useState("");
  const [descriptionHi, setDescriptionHi] = useState("");
  const [competencyId, setCompetencyId] = useState(competencies[0]?.id ?? "");
  const [difficulty, setDifficulty] = useState<"Beginner" | "Intermediate" | "Advanced">(
    "Intermediate"
  );
  const [isPublished, setIsPublished] = useState(false);
  const [modules, setModules] = useState<ModuleDTO[]>([blankModule(0)]);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [rosterCourse, setRosterCourse] = useState<CourseDTO | null>(null);

  function openNewForm() {
    setEditingId(null);
    setTitleEn("");
    setTitleHi("");
    setDescriptionEn("");
    setDescriptionHi("");
    setCompetencyId(competencies[0]?.id ?? "");
    setDifficulty("Intermediate");
    setIsPublished(false);
    setModules([blankModule(0)]);
    setMessage(null);
    setShowForm(true);
  }

  function openEditForm(course: CourseDTO) {
    setEditingId(course.id);
    setTitleEn(course.titleEn);
    setTitleHi(course.titleHi);
    setDescriptionEn(course.descriptionEn);
    setDescriptionHi(course.descriptionHi);
    setCompetencyId(course.competencyId);
    setDifficulty(
      (course.difficulty as "Beginner" | "Intermediate" | "Advanced") || "Intermediate"
    );
    setIsPublished(course.isPublished);
    setModules(
      course.modules.length > 0
        ? course.modules.map((m, i) => ({ ...m, orderIndex: i }))
        : [blankModule(0)]
    );
    setMessage(null);
    setShowForm(true);
  }

  function updateModule(idx: number, patch: Partial<ModuleDTO>) {
    setModules((prev) => prev.map((m, i) => (i === idx ? { ...m, ...patch } : m)));
  }

  function removeModule(idx: number) {
    setModules((prev) => prev.filter((_, i) => i !== idx));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      const payload = {
        titleEn,
        titleHi,
        descriptionEn,
        descriptionHi,
        competencyId,
        difficulty,
        isPublished,
        modules: modules.map((m, i) => ({
          orderIndex: i,
          titleEn: m.titleEn,
          titleHi: m.titleHi,
          type: m.type,
          contentUrl: m.contentUrl,
          readingBodyEn: m.readingBodyEn,
          readingBodyHi: m.readingBodyHi,
          durationMinutes: Number(m.durationMinutes) || 15,
        })),
      };

      const url = editingId ? `/api/courses/${editingId}` : "/api/courses";
      const method = editingId ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        setMessage({ type: "err", text: json.error ?? "Failed to save course." });
        return;
      }

      setShowForm(false);
      await onRefresh();
      setMessage({
        type: "ok",
        text: isPublished
          ? "Course saved & published — live telemetry and Featured Courses on '/' updated."
          : "Course saved as draft in Faculty Studio.",
      });
    } catch {
      setMessage({ type: "err", text: "Network error while saving course." });
    } finally {
      setSaving(false);
    }
  }

  async function togglePublish(course: CourseDTO) {
    setBusyId(course.id);
    setMessage(null);
    try {
      const res = await fetch(`/api/courses/${course.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isPublished: !course.isPublished }),
      });
      const json = await res.json();
      if (!res.ok) {
        setMessage({ type: "err", text: json.error ?? "Could not toggle publish state." });
        return;
      }
      await onRefresh();
      setMessage({
        type: "ok",
        text: !course.isPublished
          ? `"${course.titleEn}" published — now live on Public Landing Page.`
          : `"${course.titleEn}" moved to Draft — removed from Public Landing Page.`,
      });
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(course: CourseDTO) {
    if (!window.confirm(`Delete course "${course.titleEn}"? This removes all its modules.`)) {
      return;
    }
    setBusyId(course.id);
    setMessage(null);
    try {
      const res = await fetch(`/api/courses/${course.id}`, { method: "DELETE" });
      const json = await res.json();
      if (!res.ok) {
        setMessage({ type: "err", text: json.error ?? "Unable to delete course." });
        return;
      }
      await onRefresh();
      setMessage({ type: "ok", text: `Deleted "${course.titleEn}".` });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[#0b2545]">
            {locale === "hi" ? "पाठ्यक्रम एवं मॉड्यूल बिल्डर" : "Course & Module Builder"}
          </h2>
          <p className="text-xs text-slate-600">
            Publishing or unpublishing immediately updates the live telemetry and Featured Courses
            grid on{" "}
            <Link href="/" className="font-semibold text-[#0e7490] hover:underline">
              Public Home (/)
            </Link>
            .
          </p>
        </div>
        <button
          type="button"
          onClick={openNewForm}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#0b2545] hover:bg-[#133c6b] text-white text-xs font-semibold transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          {locale === "hi" ? "नया पाठ्यक्रम" : "New Course"}
        </button>
      </div>

      {message && (
        <div
          role="status"
          className={`px-4 py-2.5 rounded-md text-xs font-medium border ${
            message.type === "ok"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-red-50 border-red-200 text-red-800"
          }`}
        >
          {message.text}
        </div>
      )}

      {/* Course Editor Form */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white border-2 border-[#0e7490] rounded-lg p-6 space-y-5 shadow-sm"
        >
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <h3 className="text-base font-bold text-[#0b2545]">
              {editingId ? "Edit Bilingual Course" : "Create Bilingual Course"}
            </h3>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="p-1 text-slate-500 hover:text-[#0b2545] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#0b2545] mb-1">
                Course Title (English) *
              </label>
              <input
                type="text"
                required
                value={titleEn}
                onChange={(e) => setTitleEn(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus-ring"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#0b2545] mb-1">
                पाठ्यक्रम शीर्षक (हिंदी)
              </label>
              <input
                type="text"
                value={titleHi}
                onChange={(e) => setTitleHi(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus-ring"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#0b2545] mb-1">
                Description (English) *
              </label>
              <textarea
                rows={2}
                required
                value={descriptionEn}
                onChange={(e) => setDescriptionEn(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus-ring"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#0b2545] mb-1">
                विवरण (हिंदी)
              </label>
              <textarea
                rows={2}
                value={descriptionHi}
                onChange={(e) => setDescriptionHi(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus-ring"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#0b2545] mb-1">
                Mapped Competency *
              </label>
              <select
                value={competencyId}
                onChange={(e) => setCompetencyId(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus-ring"
              >
                {competencies.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} — {c.nameEn}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#0b2545] mb-1">
                Difficulty
              </label>
              <select
                value={difficulty}
                onChange={(e) =>
                  setDifficulty(e.target.value as "Beginner" | "Intermediate" | "Advanced")
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus-ring"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>
            <div className="flex items-end pb-1">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#0b2545] cursor-pointer">
                <input
                  type="checkbox"
                  checked={isPublished}
                  onChange={(e) => setIsPublished(e.target.checked)}
                  className="w-4 h-4 accent-[#0e7490]"
                />
                Publish immediately to Public Homepage
              </label>
            </div>
          </div>

          {/* Modules Authoring */}
          <div className="space-y-3 border-t border-slate-200 pt-4">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-[#0b2545]">
                Course Modules ({modules.length})
              </h4>
              <button
                type="button"
                onClick={() => setModules((prev) => [...prev, blankModule(prev.length)])}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 text-[#0b2545] text-xs font-semibold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Module
              </button>
            </div>

            {modules.map((mod, idx) => (
              <div
                key={idx}
                className="rounded-md border border-slate-200 bg-slate-50 p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#0e7490]">
                    Module #{idx + 1}
                  </span>
                  {modules.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeModule(idx)}
                      className="text-xs text-red-700 hover:underline cursor-pointer"
                    >
                      Remove
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div className="sm:col-span-2">
                    <input
                      type="text"
                      required
                      placeholder="Module Title (EN) *"
                      value={mod.titleEn}
                      onChange={(e) => updateModule(idx, { titleEn: e.target.value })}
                      className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
                    />
                  </div>
                  <select
                    value={mod.type}
                    onChange={(e) =>
                      updateModule(idx, { type: e.target.value as ModuleType })
                    }
                    className="px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
                  >
                    {MODULE_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min={1}
                    max={600}
                    required
                    value={mod.durationMinutes}
                    onChange={(e) =>
                      updateModule(idx, { durationMinutes: Number(e.target.value) || 15 })
                    }
                    placeholder="Minutes"
                    className="px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
                  />
                </div>

                <input
                  type="text"
                  placeholder="मॉड्यूल शीर्षक (हिंदी)"
                  value={mod.titleHi}
                  onChange={(e) => updateModule(idx, { titleHi: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
                />

                {mod.type === "READING" ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <textarea
                      rows={2}
                      placeholder="Reading body (EN)"
                      value={mod.readingBodyEn}
                      onChange={(e) =>
                        updateModule(idx, { readingBodyEn: e.target.value })
                      }
                      className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
                    />
                    <textarea
                      rows={2}
                      placeholder="पठन सामग्री (HI)"
                      value={mod.readingBodyHi}
                      onChange={(e) =>
                        updateModule(idx, { readingBodyHi: e.target.value })
                      }
                      className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
                    />
                  </div>
                ) : (
                  <input
                    type="text"
                    required
                    placeholder="Allowed URL: https://..., /uploads/..., or /resources/*.html"
                    value={mod.contentUrl}
                    onChange={(e) => updateModule(idx, { contentUrl: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded bg-white"
                  />
                )}
              </div>
            ))}
          </div>

          <div className="flex items-center gap-3 pt-2 border-t border-slate-200">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-md bg-[#0e7490] hover:bg-[#0891b2] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
            >
              {saving ? "Saving..." : editingId ? "Save Changes" : "Create Course"}
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 rounded-md border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Courses List */}
      <div className="grid grid-cols-1 gap-4">
        {courses.map((course) => {
          const isBusy = busyId === course.id;
          return (
            <div
              key={course.id}
              className="bg-white border border-[#dbe3ec] rounded-lg p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-[#0b2545] text-white text-[10px] font-bold uppercase">
                    {course.competency.code}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${
                      course.isPublished
                        ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                        : "bg-slate-100 text-slate-700 border-slate-300"
                    }`}
                  >
                    {course.isPublished ? "PUBLISHED" : "DRAFT"}
                  </span>
                  <span className="text-[11px] font-semibold text-slate-500">
                    {course.difficulty}
                  </span>
                </div>

                <h3 className="text-base font-bold text-[#0b2545]">
                  {pickLocalized(locale, course.titleEn, course.titleHi)}
                </h3>
                <p className="text-xs text-slate-600 line-clamp-2 max-w-3xl">
                  {pickLocalized(locale, course.descriptionEn, course.descriptionHi)}
                </p>

                <div className="flex flex-wrap items-center gap-4 pt-1 text-xs font-semibold text-slate-700">
                  <span className="inline-flex items-center gap-1">
                    <Layers className="w-3.5 h-3.5 text-[#0e7490]" />
                    {course.moduleCount} modules
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-[#0e7490]" />
                    {formatDuration(course.totalDurationMinutes, locale)}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Users className="w-3.5 h-3.5 text-[#0e7490]" />
                    {course.enrollmentCount} enrolled
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Award className="w-3.5 h-3.5 text-emerald-700" />
                    {course.certificateCount} certs
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setRosterCourse(course)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#0e7490]/40 bg-cyan-50/60 hover:bg-cyan-100 text-[#0b2545] text-xs font-semibold cursor-pointer"
                >
                  <Users className="w-3.5 h-3.5 text-[#0e7490]" />
                  Roster ({course.enrollmentCount})
                </button>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => togglePublish(course)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold border cursor-pointer disabled:opacity-60 ${
                    course.isPublished
                      ? "border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100"
                      : "border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                  }`}
                >
                  {course.isPublished ? (
                    <>
                      <EyeOff className="w-3.5 h-3.5" />
                      Unpublish
                    </>
                  ) : (
                    <>
                      <Eye className="w-3.5 h-3.5" />
                      Publish
                    </>
                  )}
                </button>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => openEditForm(course)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-slate-300 bg-white hover:bg-slate-100 text-[#0b2545] text-xs font-semibold cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  Edit
                </button>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => handleDelete(course)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-red-200 text-red-700 hover:bg-red-50 text-xs font-semibold cursor-pointer disabled:opacity-60"
                  aria-label={`Delete ${course.titleEn}`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Cohort Progress Roster Drawer */}
      {rosterCourse && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-900/50"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white w-full max-w-2xl h-full shadow-2xl flex flex-col">
            <div className="bg-[#0b2545] text-white px-5 py-4 flex items-center justify-between border-b-4 border-[#0e7490]">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-cyan-200">
                  Cohort Progress Roster
                </p>
                <h3 className="text-base font-bold">
                  {pickLocalized(locale, rosterCourse.titleEn, rosterCourse.titleHi)}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setRosterCourse(null)}
                className="p-1.5 rounded hover:bg-white/15 cursor-pointer"
                aria-label="Close roster drawer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-auto p-5">
              {rosterCourse.roster.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-10">
                  No trainees enrolled in this course yet.
                </p>
              ) : (
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-100 text-left text-[#0b2545] border-b border-slate-300">
                      <th className="p-2.5 font-bold">Trainee</th>
                      <th className="p-2.5 font-bold">Status</th>
                      <th className="p-2.5 font-bold">Progress</th>
                      <th className="p-2.5 font-bold">Certificate</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {rosterCourse.roster.map((row) => (
                      <tr key={row.enrollmentId}>
                        <td className="p-2.5">
                          <p className="font-bold text-[#0b2545]">{row.name}</p>
                          <p className="text-[11px] text-slate-500">{row.division}</p>
                        </td>
                        <td className="p-2.5">
                          <span className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200 font-semibold text-[10px]">
                            {row.status}
                          </span>
                        </td>
                        <td className="p-2.5 w-32">
                          <div className="flex items-center gap-2">
                            <div className="flex-1 h-2 bg-slate-200 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-[#0e7490]"
                                style={{ width: `${Math.min(100, row.progressPct)}%` }}
                              />
                            </div>
                            <span className="font-bold tabular-nums">
                              {row.progressPct}%
                            </span>
                          </div>
                        </td>
                        <td className="p-2.5">
                          {row.certificate ? (
                            <Link
                              href={`/verify/${row.certificate.code}`}
                              target="_blank"
                              className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-emerald-700 hover:underline"
                            >
                              <Award className="w-3.5 h-3.5" />
                              {row.certificate.code}
                            </Link>
                          ) : (
                            <span className="text-slate-400">Pending</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
