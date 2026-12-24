"use client";

import { useState, type FormEvent } from "react";
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Clock,
  Lock,
  Plus,
  RotateCcw,
  ShieldAlert,
  Trash2,
  X,
} from "lucide-react";
import type {
  AssessmentDTO,
  CompetencyItem,
  CourseDTO,
  QuestionDTO,
  SubmissionDTO,
  ViolationLogEntry,
} from "./types";
import { pickLocalized, type Locale } from "@/lib/i18n";
import { formatDateTime } from "@/lib/format";

function blankQuestion(idx: number): QuestionDTO {
  return {
    orderIndex: idx,
    promptEn: "",
    promptHi: "",
    optionsEn: ["", "", "", ""],
    optionsHi: ["", "", "", ""],
    correctIndex: 0,
  };
}

function parseViolations(raw: unknown): ViolationLogEntry[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter(
    (item): item is ViolationLogEntry => typeof item === "object" && item !== null
  );
}

export function McqIntegrityTab({
  locale,
  assessments,
  courses,
  competencies,
  onRefresh,
}: {
  locale: Locale;
  assessments: AssessmentDTO[];
  courses: CourseDTO[];
  competencies: CompetencyItem[];
  onRefresh: () => Promise<void>;
}) {
  const [showForm, setShowForm] = useState(false);
  const [titleEn, setTitleEn] = useState("");
  const [titleHi, setTitleHi] = useState("");
  const [descriptionEn, setDescriptionEn] = useState("");
  const [courseId, setCourseId] = useState(courses[0]?.id ?? "");
  const [competencyId, setCompetencyId] = useState(competencies[0]?.id ?? "");
  const [durationMinutes, setDurationMinutes] = useState("20");
  const [passingScore, setPassingScore] = useState("60");
  const [maxAttempts, setMaxAttempts] = useState("3");
  const [deadline, setDeadline] = useState("2027-06-30T17:00");
  const [enableProctoring, setEnableProctoring] = useState(true);
  const [requireWebcam, setRequireWebcam] = useState(true);
  const [questions, setQuestions] = useState<QuestionDTO[]>([blankQuestion(0)]);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const [selectedAssessmentId, setSelectedAssessmentId] = useState<string>("ALL");
  const [inspectSub, setInspectSub] = useState<SubmissionDTO | null>(null);

  function updateQ(idx: number, patch: Partial<QuestionDTO>) {
    setQuestions((prev) => prev.map((q, i) => (i === idx ? { ...q, ...patch } : q)));
  }

  function updateOption(qIdx: number, optIdx: number, value: string) {
    setQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== qIdx) return q;
        const next = [...q.optionsEn];
        next[optIdx] = value;
        return { ...q, optionsEn: next };
      })
    );
  }

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    try {
      const res = await fetch("/api/assessments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          titleEn,
          titleHi,
          descriptionEn,
          courseId: courseId || null,
          competencyId: competencyId || null,
          durationMinutes: Number(durationMinutes) || 20,
          passingScore: Number(passingScore) || 60,
          maxAttempts: Math.min(5, Math.max(1, Number(maxAttempts) || 3)),
          deadline: deadline ? new Date(deadline).toISOString() : null,
          enableProctoring,
          requireWebcam,
          questions,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setMsg({ type: "err", text: json.error ?? "Failed to create assessment." });
        return;
      }
      setShowForm(false);
      setTitleEn("");
      setTitleHi("");
      setDescriptionEn("");
      setQuestions([blankQuestion(0)]);
      await onRefresh();
      setMsg({ type: "ok", text: "Timed bilingual MCQ published." });
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(a: AssessmentDTO) {
    if (!window.confirm(`Delete "${a.titleEn}"?`)) return;
    setBusyId(a.id);
    setMsg(null);
    try {
      const res = await fetch(`/api/assessments/${a.id}`, { method: "DELETE" });
      const json = await res.json();
      if (!res.ok) {
        setMsg({ type: "err", text: json.error ?? "Delete blocked." });
        return;
      }
      await onRefresh();
      setMsg({ type: "ok", text: `Deleted "${a.titleEn}".` });
    } finally {
      setBusyId(null);
    }
  }

  async function handleResetLatest(sub: SubmissionDTO) {
    if (
      !window.confirm(
        `Reset ONLY the latest attempt for ${sub.trainee.name}? Earlier attempts and the assessment stay intact.`
      )
    ) {
      return;
    }
    setBusyId(sub.id);
    setMsg(null);
    try {
      const res = await fetch(
        `/api/assessments/${sub.assessmentId}?resetUserId=${encodeURIComponent(
          sub.traineeId
        )}`,
        { method: "DELETE" }
      );
      const json = await res.json();
      if (!res.ok) {
        setMsg({ type: "err", text: json.error ?? "Reset failed." });
        return;
      }
      setInspectSub(null);
      await onRefresh();
      setMsg({
        type: "ok",
        text: `Reset attempt #${json.attemptNumber} for ${sub.trainee.name}.`,
      });
    } finally {
      setBusyId(null);
    }
  }

  const allSubs = assessments.flatMap((a) =>
    a.submissions.map((s) => ({
      ...s,
      assessmentTitle: pickLocalized(locale, a.titleEn, a.titleHi),
    }))
  );
  const filteredSubs =
    selectedAssessmentId === "ALL"
      ? allSubs
      : allSubs.filter((s) => s.assessmentId === selectedAssessmentId);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-extrabold text-[#0c2d57]">
            Proctored MCQ &amp; Integrity Console
          </h2>
          <p className="text-xs text-slate-600">
            Publish timed bilingual MCQs, inspect `violationLogs`, and issue single-attempt
            resets.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((p) => !p)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#ea580c] hover:bg-[#c2410c] text-white text-xs font-bold cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Publish New MCQ
        </button>
      </div>

      {msg && (
        <div
          role="status"
          className={`px-4 py-2.5 rounded-xl text-xs font-bold border ${
            msg.type === "ok"
              ? "bg-emerald-50 border-emerald-200 text-[#15803d]"
              : "bg-red-50 border-red-200 text-red-800"
          }`}
        >
          {msg.text}
        </div>
      )}

      {/* Timed Bilingual MCQ Publisher */}
      {showForm && (
        <form
          onSubmit={handleCreate}
          className="rounded-2xl bg-white border-2 border-[#0c2d57] p-6 space-y-4 shadow-sm"
        >
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <h3 className="text-base font-extrabold text-[#0c2d57]">
              Timed Bilingual MCQ Publisher
            </h3>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="p-1 text-slate-500 hover:text-[#0c2d57] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input
              type="text"
              required
              placeholder="Assessment Title (EN) *"
              value={titleEn}
              onChange={(e) => setTitleEn(e.target.value)}
              className="px-3 py-2 text-sm border border-slate-300 rounded-xl"
            />
            <input
              type="text"
              placeholder="मूल्यांकन शीर्षक (HI)"
              value={titleHi}
              onChange={(e) => setTitleHi(e.target.value)}
              className="px-3 py-2 text-sm border border-slate-300 rounded-xl"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <select
              value={courseId}
              onChange={(e) => setCourseId(e.target.value)}
              className="px-2.5 py-2 text-xs border border-slate-300 rounded-xl bg-white"
            >
              <option value="">Standalone Quiz</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} — {c.titleEn}
                </option>
              ))}
            </select>
            <select
              value={competencyId}
              onChange={(e) => setCompetencyId(e.target.value)}
              className="px-2.5 py-2 text-xs border border-slate-300 rounded-xl bg-white"
            >
              <option value="">General</option>
              {competencies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code}
                </option>
              ))}
            </select>
            <input
              type="number"
              min={1}
              max={300}
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(e.target.value)}
              placeholder="durationMin"
              className="px-2.5 py-2 text-xs border border-slate-300 rounded-xl tabular-nums"
            />
            <input
              type="number"
              min={1}
              max={100}
              value={passingScore}
              onChange={(e) => setPassingScore(e.target.value)}
              placeholder="passingScore %"
              className="px-2.5 py-2 text-xs border border-slate-300 rounded-xl tabular-nums"
            />
            <input
              type="number"
              min={1}
              max={5}
              value={maxAttempts}
              onChange={(e) => setMaxAttempts(e.target.value)}
              placeholder="maxAttempts (1–5)"
              className="px-2.5 py-2 text-xs border border-slate-300 rounded-xl tabular-nums"
            />
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs">
            <label className="flex items-center gap-2 font-bold text-[#0c2d57]">
              <CalendarClock className="w-4 h-4 text-[#ea580c]" />
              Deadline:
              <input
                type="datetime-local"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="px-2.5 py-1.5 border border-slate-300 rounded-lg font-normal"
              />
            </label>
            <label className="inline-flex items-center gap-2 font-bold text-[#0c2d57] cursor-pointer">
              <input
                type="checkbox"
                checked={enableProctoring}
                onChange={(e) => setEnableProctoring(e.target.checked)}
                className="w-4 h-4 accent-[#0c2d57]"
              />
              Enable Proctoring
            </label>
            <label className="inline-flex items-center gap-2 font-bold text-[#0c2d57] cursor-pointer">
              <input
                type="checkbox"
                checked={requireWebcam}
                onChange={(e) => setRequireWebcam(e.target.checked)}
                className="w-4 h-4 accent-[#0c2d57]"
              />
              Require Webcam
            </label>
          </div>

          <div className="space-y-3 border-t border-slate-200 pt-4">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-[#0c2d57]">
                Bilingual Questions ({questions.length})
              </h4>
              <button
                type="button"
                onClick={() =>
                  setQuestions((prev) => [...prev, blankQuestion(prev.length)])
                }
                className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold text-[#0c2d57] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Question
              </button>
            </div>
            {questions.map((q, qIdx) => (
              <div
                key={qIdx}
                className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2.5"
              >
                <div className="flex justify-between">
                  <span className="text-xs font-bold text-[#154c8a]">Q{qIdx + 1}</span>
                  {questions.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setQuestions((prev) => prev.filter((_, i) => i !== qIdx))
                      }
                      className="text-xs text-red-700 font-semibold cursor-pointer"
                    >
                      Remove
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  required
                  placeholder="Prompt (EN) *"
                  value={q.promptEn}
                  onChange={(e) => updateQ(qIdx, { promptEn: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                />
                <input
                  type="text"
                  placeholder="प्रश्न (HI)"
                  value={q.promptHi}
                  onChange={(e) => updateQ(qIdx, { promptHi: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {q.optionsEn.map((opt, optIdx) => (
                    <div key={optIdx} className="flex items-center gap-2">
                      <input
                        type="radio"
                        name={`mcq-c-${qIdx}`}
                        checked={q.correctIndex === optIdx}
                        onChange={() => updateQ(qIdx, { correctIndex: optIdx })}
                        className="accent-[#15803d]"
                      />
                      <input
                        type="text"
                        required
                        placeholder={`Option ${optIdx + 1} *`}
                        value={opt}
                        onChange={(e) => updateOption(qIdx, optIdx, e.target.value)}
                        className="flex-1 px-2.5 py-1 text-xs border border-slate-300 rounded-lg bg-white"
                      />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-xl bg-[#0c2d57] hover:bg-[#154c8a] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
          >
            {saving ? "Publishing..." : "Publish MCQ Assessment"}
          </button>
        </form>
      )}

      {/* Per-Exam Integrity Rollup Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {assessments.map((a) => (
          <div
            key={a.id}
            className="rounded-2xl bg-white border border-slate-200 p-5 flex flex-col justify-between gap-4"
          >
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                {a.isBaseline && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 border border-amber-300 text-amber-900 text-[10px] font-bold uppercase">
                    <Lock className="w-3 h-3" />
                    Baseline Protected
                  </span>
                )}
                {(a.course?.code || a.competency?.code) && (
                  <span className="font-mono px-2 py-0.5 rounded bg-[#0c2d57] text-white text-[10px] font-bold">
                    {a.course?.code || a.competency?.code}
                  </span>
                )}
              </div>

              <h3 className="text-base font-bold text-[#0c2d57]">
                {pickLocalized(locale, a.titleEn, a.titleHi)}
              </h3>
              <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-slate-600 tabular-nums">
                <span>{a.questionCount} MCQs</span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" /> {a.durationMinutes} min
                </span>
                <span>Pass {a.passingScore}%</span>
                <span>Max {a.maxAttempts} attempts</span>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1 text-[10px] font-bold uppercase tabular-nums">
                <span className="px-2 py-0.5 rounded-full bg-slate-100 border border-slate-200 text-[#0c2d57]">
                  Total: {a.integritySummary.total}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[#15803d]">
                  Clean: {a.integritySummary.clean}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800">
                  Flagged: {a.integritySummary.flagged}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-red-50 border border-red-200 text-red-700">
                  Auto-Submitted: {a.integritySummary.autoSubmitted}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setSelectedAssessmentId(a.id)}
                className="text-xs font-bold text-[#154c8a] hover:underline cursor-pointer"
              >
                Filter Submissions →
              </button>
              {a.isBaseline ? (
                <button
                  type="button"
                  disabled
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold cursor-not-allowed"
                >
                  <Lock className="w-3 h-3" /> Locked
                </button>
              ) : (
                <button
                  type="button"
                  disabled={busyId === a.id}
                  onClick={() => void handleDelete(a)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 text-xs font-bold cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Delete
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Integrity Audit Table */}
      <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
        <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-extrabold text-[#0c2d57]">
            Submission Integrity Audit Log
          </h3>
          <select
            value={selectedAssessmentId}
            onChange={(e) => setSelectedAssessmentId(e.target.value)}
            className="px-3 py-1.5 text-xs font-semibold border border-slate-300 rounded-lg bg-white"
          >
            <option value="ALL">All Assessments</option>
            {assessments.map((a) => (
              <option key={a.id} value={a.id}>
                {pickLocalized(locale, a.titleEn, a.titleHi)}
              </option>
            ))}
          </select>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse min-w-[760px]">
            <thead>
              <tr className="text-left text-[#0c2d57] border-b border-slate-200 bg-white">
                <th className="p-3 font-bold">Trainee</th>
                <th className="p-3 font-bold">Assessment</th>
                <th className="p-3 font-bold">Score</th>
                <th className="p-3 font-bold">Status</th>
                <th className="p-3 font-bold">Flags</th>
                <th className="p-3 font-bold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredSubs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-500">
                    No submissions yet.
                  </td>
                </tr>
              ) : (
                filteredSubs.map((sub) => {
                  const violations = parseViolations(sub.violationLogsJson);
                  const badge =
                    sub.proctoringStatus === "CLEAN"
                      ? "bg-emerald-50 text-[#15803d] border-emerald-200"
                      : sub.proctoringStatus === "FLAGGED"
                        ? "bg-amber-50 text-amber-800 border-amber-200"
                        : "bg-red-50 text-red-700 border-red-200";
                  return (
                    <tr key={sub.id} className="hover:bg-slate-50">
                      <td className="p-3">
                        <p className="font-bold text-[#0c2d57]">{sub.trainee.name}</p>
                        <p className="text-[11px] text-slate-500">{sub.trainee.division}</p>
                      </td>
                      <td className="p-3 max-w-[210px]">
                        <p className="truncate font-semibold text-slate-800">
                          {sub.assessmentTitle}
                        </p>
                        <p className="text-[10px] text-slate-500 tabular-nums">
                          Attempt #{sub.attemptNumber} •{" "}
                          {formatDateTime(sub.submittedAt, locale)}
                        </p>
                      </td>
                      <td className="p-3 font-bold tabular-nums">
                        {sub.scorePct.toFixed(0)}%{" "}
                        <span
                          className={`text-[10px] ${
                            sub.passed ? "text-[#15803d]" : "text-red-700"
                          }`}
                        >
                          ({sub.passed ? "PASS" : "FAIL"})
                        </span>
                      </td>
                      <td className="p-3">
                        <span
                          className={`px-2 py-0.5 rounded-full border text-[10px] font-bold uppercase ${badge}`}
                        >
                          {sub.proctoringStatus}
                        </span>
                      </td>
                      <td className="p-3 font-bold tabular-nums">{violations.length}</td>
                      <td className="p-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setInspectSub(sub)}
                            className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-[#0c2d57] font-bold cursor-pointer"
                          >
                            View Logs
                          </button>
                          <button
                            type="button"
                            disabled={busyId === sub.id}
                            onClick={() => void handleResetLatest(sub)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 font-bold cursor-pointer disabled:opacity-60"
                          >
                            <RotateCcw className="w-3 h-3" />
                            Reset Latest Attempt
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Chronological violationLogs Modal */}
      {inspectSub && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[85vh]">
            <div className="bg-[#0c2d57] text-white px-5 py-4 flex items-center justify-between border-b-2 border-[#ea580c]">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-orange-200">
                  Chronological Violation Audit
                </p>
                <h3 className="text-base font-bold">
                  {inspectSub.trainee.name} — Attempt #{inspectSub.attemptNumber}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setInspectSub(null)}
                className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-auto p-5 space-y-4">
              {parseViolations(inspectSub.violationLogsJson).length === 0 ? (
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-xs text-[#15803d] font-bold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4" />
                  Zero integrity violations logged for this attempt.
                </div>
              ) : (
                <ol className="relative border-l-2 border-red-300 ml-2 space-y-3 pl-5">
                  {parseViolations(inspectSub.violationLogsJson).map((ev, i) => (
                    <li key={i} className="relative">
                      <span className="absolute -left-[27px] top-1.5 w-3 h-3 rounded-full bg-red-600 border-2 border-white" />
                      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[11px] font-bold text-red-700 inline-flex items-center gap-1">
                            {ev.type === "AUTO_SUBMIT" ? (
                              <ShieldAlert className="w-3.5 h-3.5" />
                            ) : (
                              <AlertTriangle className="w-3.5 h-3.5" />
                            )}
                            {ev.type ?? "EVENT"}
                          </span>
                          <span className="text-[10px] text-slate-500 tabular-nums">
                            {ev.timestamp ? formatDateTime(ev.timestamp, locale) : "—"}
                          </span>
                        </div>
                        <p className="text-xs text-slate-700">{ev.detail ?? ""}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </div>

            <div className="p-4 border-t border-slate-200 bg-slate-50 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setInspectSub(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => void handleResetLatest(inspectSub)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-red-700 hover:bg-red-800 text-white text-xs font-bold cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Latest Attempt
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
