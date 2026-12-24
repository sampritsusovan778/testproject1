"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import {
  Award,
  ChevronDown,
  ChevronUp,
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
import { formatDateTime } from "@/lib/format";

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
  const [code, setCode] = useState("");
  const [titleEn, setTitleEn] = useState("");
  const [titleHi, setTitleHi] = useState("");
  const [descriptionEn, setDescriptionEn] = useState("");
  const [descriptionHi, setDescriptionHi] = useState("");
  const [competencyId, setCompetencyId] = useState(competencies[0]?.id ?? "");
  const [difficulty, setDifficulty] = useState<"Beginner" | "Intermediate" | "Advanced">(
    "Intermediate"
  );
  const [estimatedHours, setEstimatedHours] = useState("1.5");
  const [isPublished, setIsPublished] = useState(false);
  const [modules, setModules] = useState<ModuleDTO[]>([blankModule(0)]);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [expandedRosterIds, setExpandedRosterIds] = useState<Record<string, boolean>>({});
  const [message, setMessage] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  function toggleRoster(courseId: string) {
    setExpandedRosterIds((prev) => ({ ...prev, [courseId]: !prev[courseId] }));
  }

  function openNewForm() {
    setEditingId(null);
    setCode("");
    setTitleEn("");
    setTitleHi("");
    setDescriptionEn("");
    setDescriptionHi("");
    setCompetencyId(competencies[0]?.id ?? "");
    setDifficulty("Intermediate");
    setEstimatedHours("1.5");
    setIsPublished(false);
    setModules([blankModule(0)]);
    setMessage(null);
    setShowForm(true);
  }

  function openEditForm(course: CourseDTO) {
    setEditingId(course.id);
    setCode(course.code || "");
    setTitleEn(course.titleEn);
    setTitleHi(course.titleHi);
    setDescriptionEn(course.descriptionEn);
    setDescriptionHi(course.descriptionHi);
    setCompetencyId(course.competencyId);
    setDifficulty(
      (course.difficulty as "Beginner" | "Intermediate" | "Advanced") || "Intermediate"
    );
    setEstimatedHours(String(course.estimatedHours ?? 1.5));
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

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      const payload = {
        code: code.trim() || undefined,
        titleEn,
        titleHi,
        descriptionEn,
        descriptionHi,
        competencyId,
        difficulty,
        estimatedHours: Number(estimatedHours) || undefined,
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

      const res = await fetch(editingId ? `/api/courses/${editingId}` : "/api/courses", {
        method: editingId ? "PATCH" : "POST",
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
          ? "Course saved & published — live Landing Page telemetry updated."
          : "Course saved as Draft.",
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
        setMessage({ type: "err", text: json.error ?? "Could not toggle status." });
        return;
      }
      await onRefresh();
      setMessage({
        type: "ok",
        text: !course.isPublished
          ? `"${course.code}" is now Published on the public catalog.`
          : `"${course.code}" moved to Draft.`,
      });
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(course: CourseDTO) {
    if (!window.confirm(`Delete course "${course.titleEn}"?`)) return;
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
          <h2 className="text-lg font-extrabold text-[#0c2d57]">
            {locale === "hi"
              ? "पाठ्यक्रम निर्माण एवं लाइव समूह रोस्टर"
              : "Courses & Cohort Studio"}
          </h2>
          <p className="text-xs text-slate-600">
            Author bilingual courses and inspect live trainee enrollment rosters &amp;
            certificates.
          </p>
        </div>
        <button
          type="button"
          onClick={openNewForm}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#ea580c] hover:bg-[#c2410c] text-white text-xs font-bold cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          New Course
        </button>
      </div>

      {message && (
        <div
          role="status"
          className={`px-4 py-2.5 rounded-xl text-xs font-bold border ${
            message.type === "ok"
              ? "bg-emerald-50 border-emerald-200 text-[#15803d]"
              : "bg-red-50 border-red-200 text-red-800"
          }`}
        >
          {message.text}
        </div>
      )}

      {/* Bilingual Course & Module Authoring Panel */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl bg-white border-2 border-[#0c2d57] p-6 space-y-5 shadow-sm"
        >
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <h3 className="text-base font-extrabold text-[#0c2d57]">
              {editingId ? "Edit Bilingual Course" : "Create Bilingual Course"}
            </h3>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="p-1 text-slate-500 hover:text-[#0c2d57] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#0c2d57] mb-1">
                Course Code
              </label>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="IMD-105"
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-xl"
              />
            </div>
            <div className="sm:col-span-1">
              <label className="block text-xs font-bold text-[#0c2d57] mb-1">
                Competency *
              </label>
              <select
                value={competencyId}
                onChange={(e) => setCompetencyId(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white"
              >
                {competencies.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-[#0c2d57] mb-1">
                Level
              </label>
              <select
                value={difficulty}
                onChange={(e) =>
                  setDifficulty(e.target.value as "Beginner" | "Intermediate" | "Advanced")
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-[#0c2d57] mb-1">
                Est. Hours
              </label>
              <input
                type="number"
                step="0.25"
                min="0.25"
                value={estimatedHours}
                onChange={(e) => setEstimatedHours(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input
              type="text"
              required
              placeholder="Title (EN) *"
              value={titleEn}
              onChange={(e) => setTitleEn(e.target.value)}
              className="px-3 py-2 text-sm border border-slate-300 rounded-xl"
            />
            <input
              type="text"
              placeholder="शीर्षक (HI)"
              value={titleHi}
              onChange={(e) => setTitleHi(e.target.value)}
              className="px-3 py-2 text-sm border border-slate-300 rounded-xl"
            />
            <textarea
              rows={2}
              required
              placeholder="Description (EN) *"
              value={descriptionEn}
              onChange={(e) => setDescriptionEn(e.target.value)}
              className="px-3 py-2 text-sm border border-slate-300 rounded-xl"
            />
            <textarea
              rows={2}
              placeholder="विवरण (HI)"
              value={descriptionHi}
              onChange={(e) => setDescriptionHi(e.target.value)}
              className="px-3 py-2 text-sm border border-slate-300 rounded-xl"
            />
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-bold text-[#0c2d57] cursor-pointer">
            <input
              type="checkbox"
              checked={isPublished}
              onChange={(e) => setIsPublished(e.target.checked)}
              className="w-4 h-4 accent-[#15803d]"
            />
            Published (visible in Public Homepage &amp; Trainee Catalog)
          </label>

          {/* Modules */}
          <div className="space-y-3 border-t border-slate-200 pt-4">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-[#0c2d57]">
                Modules ({modules.length})
              </h4>
              <button
                type="button"
                onClick={() => setModules((prev) => [...prev, blankModule(prev.length)])}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-[#0c2d57] text-xs font-bold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Append Module
              </button>
            </div>

            {modules.map((mod, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#154c8a]">
                    Module #{idx + 1}
                  </span>
                  {modules.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setModules((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="text-xs font-semibold text-red-700 hover:underline cursor-pointer"
                    >
                      Remove
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                  <input
                    type="text"
                    required
                    placeholder="Title (EN) *"
                    value={mod.titleEn}
                    onChange={(e) => updateModule(idx, { titleEn: e.target.value })}
                    className="sm:col-span-2 px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                  />
                  <select
                    value={mod.type}
                    onChange={(e) =>
                      updateModule(idx, { type: e.target.value as ModuleType })
                    }
                    className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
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
                    value={mod.durationMinutes}
                    onChange={(e) =>
                      updateModule(idx, { durationMinutes: Number(e.target.value) || 15 })
                    }
                    className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white tabular-nums"
                  />
                </div>

                <input
                  type="text"
                  placeholder="मॉड्यूल शीर्षक (HI)"
                  value={mod.titleHi}
                  onChange={(e) => updateModule(idx, { titleHi: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                />

                {mod.type === "READING" ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <textarea
                      rows={2}
                      placeholder="Reading body (EN)"
                      value={mod.readingBodyEn}
                      onChange={(e) =>
                        updateModule(idx, { readingBodyEn: e.target.value })
                      }
                      className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                    />
                    <textarea
                      rows={2}
                      placeholder="पठन सामग्री (HI)"
                      value={mod.readingBodyHi}
                      onChange={(e) =>
                        updateModule(idx, { readingBodyHi: e.target.value })
                      }
                      className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                    />
                  </div>
                ) : (
                  <input
                    type="text"
                    required
                    placeholder="https://..., /uploads/..., or /resources/*.html"
                    value={mod.contentUrl}
                    onChange={(e) => updateModule(idx, { contentUrl: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-lg bg-white"
                  />
                )}
              </div>
            ))}
          </div>

          <div className="flex gap-3 pt-2 border-t border-slate-200">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-[#0c2d57] hover:bg-[#154c8a] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
            >
              {saving ? "Saving..." : editingId ? "Save Changes" : "Create Course"}
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Courses List with Expandable Cohort Roster Accordion */}
      <div className="space-y-4">
        {courses.map((course) => {
          const isBusy = busyId === course.id;
          const isOpen = Boolean(expandedRosterIds[course.id]);

          return (
            <div
              key={course.id}
              className="rounded-2xl bg-white border border-slate-200 overflow-hidden"
            >
              <div className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono px-2 py-0.5 rounded bg-[#0c2d57] text-white text-[10px] font-bold uppercase">
                      {course.code}
                    </span>
                    <span className="font-mono px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-[#0c2d57] text-[10px] font-bold uppercase">
                      {course.competency.code}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${
                        course.isPublished
                          ? "bg-emerald-50 text-[#15803d] border-emerald-200"
                          : "bg-slate-100 text-slate-600 border-slate-300"
                      }`}
                    >
                      {course.isPublished ? "Published" : "Draft"}
                    </span>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[#15803d] text-[10px] font-bold tabular-nums">
                      <Award className="w-3 h-3" />
                      {course.certificateCount} certs
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-[#0c2d57]">
                    {pickLocalized(locale, course.titleEn, course.titleHi)}
                  </h3>
                  <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-slate-600 tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <Layers className="w-3.5 h-3.5 text-[#154c8a]" />
                      {course.moduleCount} modules
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-[#154c8a]" />
                      {course.estimatedHours.toFixed(1)} hrs
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-[#15803d]" />
                      {course.enrollmentCount} enrolled
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => toggleRoster(course.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-blue-200 bg-blue-50 hover:bg-blue-100 text-[#0c2d57] text-xs font-bold cursor-pointer"
                  >
                    <Users className="w-3.5 h-3.5 text-[#154c8a]" />
                    Cohort Roster ({course.enrollmentCount})
                    {isOpen ? (
                      <ChevronUp className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => void togglePublish(course)}
                    className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer disabled:opacity-60 ${
                      course.isPublished
                        ? "border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100"
                        : "border-emerald-200 bg-emerald-50 text-[#15803d] hover:bg-emerald-100"
                    }`}
                  >
                    {course.isPublished ? (
                      <>
                        <EyeOff className="w-3.5 h-3.5" /> Unpublish
                      </>
                    ) : (
                      <>
                        <Eye className="w-3.5 h-3.5" /> Publish
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => openEditForm(course)}
                    className="p-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-[#0c2d57] cursor-pointer"
                    title="Edit course"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => void handleDelete(course)}
                    className="p-2 rounded-xl border border-red-200 text-red-700 hover:bg-red-50 cursor-pointer disabled:opacity-60"
                    title="Delete course"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Expandable Live Cohort Roster Table */}
              {isOpen && (
                <div className="border-t border-slate-200 bg-slate-50/70 p-4 overflow-x-auto">
                  {course.roster.length === 0 ? (
                    <p className="text-xs text-slate-500 text-center py-4">
                      No trainees enrolled in this course yet.
                    </p>
                  ) : (
                    <table className="w-full text-xs border-collapse min-w-[680px]">
                      <thead>
                        <tr className="text-left text-[#0c2d57] border-b border-slate-200">
                          <th className="p-2.5 font-bold">Trainee Name</th>
                          <th className="p-2.5 font-bold">IMD Division</th>
                          <th className="p-2.5 font-bold">Status</th>
                          <th className="p-2.5 font-bold">Completion</th>
                          <th className="p-2.5 font-bold">Completed At</th>
                          <th className="p-2.5 font-bold">Certificate</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 bg-white">
                        {course.roster.map((row) => (
                          <tr key={row.enrollmentId}>
                            <td className="p-2.5 font-bold text-[#0c2d57]">{row.name}</td>
                            <td className="p-2.5 text-slate-600">{row.division}</td>
                            <td className="p-2.5">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${
                                  row.status === "COMPLETED"
                                    ? "bg-emerald-50 text-[#15803d] border-emerald-200"
                                    : row.status === "IN_PROGRESS"
                                      ? "bg-blue-50 text-[#154c8a] border-blue-200"
                                      : "bg-slate-100 text-slate-700 border-slate-200"
                                }`}
                              >
                                {row.status}
                              </span>
                            </td>
                            <td className="p-2.5 w-36">
                              <div className="flex items-center gap-2">
                                <div className="flex-1 h-2 bg-slate-200 rounded-full overflow-hidden">
                                  <div
                                    className="h-full bg-[#15803d]"
                                    style={{ width: `${row.progressPct}%` }}
                                  />
                                </div>
                                <span className="font-bold tabular-nums">
                                  {row.progressPct}%
                                </span>
                              </div>
                            </td>
                            <td className="p-2.5 text-slate-500 tabular-nums">
                              {row.completedAt
                                ? formatDateTime(row.completedAt, locale)
                                : "—"}
                            </td>
                            <td className="p-2.5">
                              {row.certificate ? (
                                <Link
                                  href={`/verify/${row.certificate.code}`}
                                  target="_blank"
                                  className="font-mono text-[11px] font-bold text-[#15803d] hover:underline"
                                >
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
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
