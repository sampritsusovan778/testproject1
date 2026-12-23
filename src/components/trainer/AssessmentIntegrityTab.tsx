"use client";

import { useState, type FormEvent } from "react";
import {
  AlertTriangle,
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

interface AssessmentBuilderProps {
  locale: Locale;
  assessments: AssessmentDTO[];
  courses: CourseDTO[];
  competencies: CompetencyItem[];
  onRefresh: () => Promise<void>;
}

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

export function AssessmentBuilderTab({
  locale,
  assessments,
  courses,
  competencies,
  onRefresh,
}: AssessmentBuilderProps) {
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
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  function updateQ(idx: number, patch: Partial<QuestionDTO>) {
    setQuestions((prev) => prev.map((q, i) => (i === idx ? { ...q, ...patch } : q)));
  }

  function updateOption(qIdx: number, optIdx: number, value: string, lang: "en" | "hi") {
    setQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== qIdx) return q;
        if (lang === "en") {
          const next = [...q.optionsEn];
          next[optIdx] = value;
          return { ...q, optionsEn: next };
        }
        const next = [...q.optionsHi];
        next[optIdx] = value;
        return { ...q, optionsHi: next };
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
          questions: questions.map((q, idx) => ({
            orderIndex: idx,
            promptEn: q.promptEn,
            promptHi: q.promptHi,
            optionsEn: q.optionsEn,
            optionsHi: q.optionsHi,
            correctIndex: q.correctIndex,
          })),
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
      setMsg({ type: "ok", text: "Proctored MCQ assessment published." });
    } catch {
      setMsg({ type: "err", text: "Network error while creating assessment." });
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(a: AssessmentDTO) {
    if (!window.confirm(`Delete assessment "${a.titleEn}"?`)) return;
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
      setMsg({ type: "ok", text: `Deleted assessment "${a.titleEn}".` });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[#0b2545]">
            {locale === "hi"
              ? "समयबद्ध प्रॉक्टर्ड MCQ बिल्डर"
              : "Timed Proctored MCQ Builder"}
          </h2>
          <p className="text-xs text-slate-600">
            Configure strict deadlines, attempt limits (1–5), proctoring rules, and bilingual
            questions. Baseline diagnostic quizzes are delete-protected server-side.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setShowForm((p) => !p);
            setMsg(null);
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#0b2545] hover:bg-[#133c6b] text-white text-xs font-semibold cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          New MCQ Assessment
        </button>
      </div>

      {msg && (
        <div
          role="status"
          className={`px-4 py-2.5 rounded-md text-xs font-medium border ${
            msg.type === "ok"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-red-50 border-red-200 text-red-800"
          }`}
        >
          {msg.text}
        </div>
      )}

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="bg-white border-2 border-[#0e7490] rounded-lg p-6 space-y-4 shadow-sm"
        >
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <h3 className="text-base font-bold text-[#0b2545]">
              Create Timed Proctored MCQ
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
            <input
              type="text"
              required
              placeholder="Assessment Title (English) *"
              value={titleEn}
              onChange={(e) => setTitleEn(e.target.value)}
              className="px-3 py-2 text-sm border border-slate-300 rounded-md focus-ring"
            />
            <input
              type="text"
              placeholder="मूल्यांकन शीर्षक (हिंदी)"
              value={titleHi}
              onChange={(e) => setTitleHi(e.target.value)}
              className="px-3 py-2 text-sm border border-slate-300 rounded-md focus-ring"
            />
          </div>

          <textarea
            rows={2}
            placeholder="Instructions / assessment description..."
            value={descriptionEn}
            onChange={(e) => setDescriptionEn(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus-ring"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <select
              value={courseId}
              onChange={(e) => setCourseId(e.target.value)}
              className="px-2.5 py-2 text-xs border border-slate-300 rounded-md bg-white"
            >
              <option value="">Standalone quiz</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.titleEn}
                </option>
              ))}
            </select>
            <select
              value={competencyId}
              onChange={(e) => setCompetencyId(e.target.value)}
              className="px-2.5 py-2 text-xs border border-slate-300 rounded-md bg-white"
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
              placeholder="Duration (min)"
              aria-label="Duration in minutes"
              className="px-2.5 py-2 text-xs border border-slate-300 rounded-md"
            />
            <input
              type="number"
              min={1}
              max={100}
              value={passingScore}
              onChange={(e) => setPassingScore(e.target.value)}
              placeholder="Pass %"
              aria-label="Passing score percentage"
              className="px-2.5 py-2 text-xs border border-slate-300 rounded-md"
            />
            <input
              type="number"
              min={1}
              max={5}
              value={maxAttempts}
              onChange={(e) => setMaxAttempts(e.target.value)}
              placeholder="Max Attempts (1–5)"
              aria-label="Max attempts"
              className="px-2.5 py-2 text-xs border border-slate-300 rounded-md"
            />
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs">
            <label className="flex items-center gap-2">
              <span className="font-semibold text-[#0b2545]">Deadline:</span>
              <input
                type="datetime-local"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="px-2.5 py-1.5 border border-slate-300 rounded-md"
              />
            </label>
            <label className="inline-flex items-center gap-2 font-semibold text-[#0b2545] cursor-pointer">
              <input
                type="checkbox"
                checked={enableProctoring}
                onChange={(e) => setEnableProctoring(e.target.checked)}
                className="accent-[#0e7490]"
              />
              Enable Proctoring
            </label>
            <label className="inline-flex items-center gap-2 font-semibold text-[#0b2545] cursor-pointer">
              <input
                type="checkbox"
                checked={requireWebcam}
                onChange={(e) => setRequireWebcam(e.target.checked)}
                className="accent-[#0e7490]"
              />
              Require Webcam
            </label>
          </div>

          <div className="space-y-3 border-t border-slate-200 pt-4">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-[#0b2545]">
                Questions ({questions.length})
              </h4>
              <button
                type="button"
                onClick={() =>
                  setQuestions((prev) => [...prev, blankQuestion(prev.length)])
                }
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-[#0b2545] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Question
              </button>
            </div>

            {questions.map((q, qIdx) => (
              <div
                key={qIdx}
                className="rounded-md border border-slate-200 bg-slate-50 p-4 space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#0e7490]">Q{qIdx + 1}</span>
                  {questions.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setQuestions((prev) => prev.filter((_, i) => i !== qIdx))
                      }
                      className="text-xs text-red-700 hover:underline cursor-pointer"
                    >
                      Remove
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  required
                  placeholder="Question prompt (English) *"
                  value={q.promptEn}
                  onChange={(e) => updateQ(qIdx, { promptEn: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
                />
                <input
                  type="text"
                  placeholder="प्रश्न (हिंदी)"
                  value={q.promptHi}
                  onChange={(e) => updateQ(qIdx, { promptHi: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {q.optionsEn.map((opt, optIdx) => (
                    <div key={optIdx} className="flex items-center gap-2">
                      <input
                        type="radio"
                        name={`correct-${qIdx}`}
                        checked={q.correctIndex === optIdx}
                        onChange={() => updateQ(qIdx, { correctIndex: optIdx })}
                        className="accent-emerald-700"
                        title="Mark as correct option"
                      />
                      <input
                        type="text"
                        required
                        placeholder={`Option ${optIdx + 1} (EN) *`}
                        value={opt}
                        onChange={(e) => updateOption(qIdx, optIdx, e.target.value, "en")}
                        className="flex-1 px-2.5 py-1 text-xs border border-slate-300 rounded bg-white"
                      />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-md bg-[#0e7490] hover:bg-[#0891b2] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
            >
              {saving ? "Publishing..." : "Publish Assessment"}
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 rounded-md border border-slate-300 text-xs font-semibold text-slate-700 cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Assessment Cards */}
      <div className="space-y-4">
        {assessments.map((a) => (
          <div
            key={a.id}
            className="bg-white border border-[#dbe3ec] rounded-lg p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
          >
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                {a.isBaseline && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-100 border border-amber-300 text-amber-900 text-[10px] font-bold uppercase">
                    <Lock className="w-3 h-3" />
                    Baseline Protected
                  </span>
                )}
                {a.competency && (
                  <span className="px-2 py-0.5 rounded bg-[#0b2545] text-white text-[10px] font-bold uppercase">
                    {a.competency.code}
                  </span>
                )}
                {a.enableProctoring && (
                  <span className="px-2 py-0.5 rounded bg-cyan-50 border border-cyan-200 text-[#0e7490] text-[10px] font-bold uppercase">
                    Proctored{a.requireWebcam ? " · Webcam" : ""}
                  </span>
                )}
              </div>

              <h3 className="text-base font-bold text-[#0b2545]">
                {pickLocalized(locale, a.titleEn, a.titleHi)}
              </h3>
              <p className="text-xs text-slate-600 max-w-3xl">
                {pickLocalized(locale, a.descriptionEn, a.descriptionHi)}
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-1 text-xs font-semibold text-slate-700">
                <span>{a.questionCount} questions</span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-[#0e7490]" />
                  {a.durationMinutes} min
                </span>
                <span>Pass: {a.passingScore}%</span>
                <span>Max Attempts: {a.maxAttempts}</span>
                <span>
                  Deadline: {a.deadline ? formatDateTime(a.deadline, locale) : "Open"}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {a.isBaseline ? (
                <button
                  type="button"
                  disabled
                  title="Baseline assessments are locked from deletion"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-amber-200 bg-amber-50 text-amber-800 text-xs font-semibold cursor-not-allowed opacity-80"
                >
                  <Lock className="w-3.5 h-3.5" />
                  Locked
                </button>
              ) : (
                <button
                  type="button"
                  disabled={busyId === a.id}
                  onClick={() => handleDelete(a)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-red-200 text-red-700 hover:bg-red-50 text-xs font-semibold cursor-pointer disabled:opacity-60"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

interface IntegrityAuditProps {
  locale: Locale;
  assessments: AssessmentDTO[];
  onRefresh: () => Promise<void>;
}

function parseViolations(raw: unknown): ViolationLogEntry[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((item): item is ViolationLogEntry => typeof item === "object" && item !== null);
}

export function IntegrityAuditTab({
  locale,
  assessments,
  onRefresh,
}: IntegrityAuditProps) {
  const [selectedAssessmentId, setSelectedAssessmentId] = useState<string>("ALL");
  const [inspectSubmission, setInspectSubmission] = useState<SubmissionDTO | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const allSubmissions = assessments.flatMap((a) =>
    a.submissions.map((s) => ({
      ...s,
      assessmentTitle: pickLocalized(locale, a.titleEn, a.titleHi),
    }))
  );

  const filtered =
    selectedAssessmentId === "ALL"
      ? allSubmissions
      : allSubmissions.filter((s) => s.assessmentId === selectedAssessmentId);

  const totalCount = filtered.length;
  const cleanCount = filtered.filter((s) => s.proctoringStatus === "CLEAN").length;
  const flaggedCount = filtered.filter((s) => s.proctoringStatus === "FLAGGED").length;
  const autoCount = filtered.filter((s) => s.proctoringStatus === "AUTO_SUBMITTED").length;

  async function handleResetLatestAttempt(sub: SubmissionDTO) {
    if (
      !window.confirm(
        `Reset ONLY the latest attempt for ${sub.trainee.name}? All earlier attempts and the assessment itself remain intact.`
      )
    ) {
      return;
    }
    const key = `${sub.assessmentId}:${sub.traineeId}`;
    setBusyKey(key);
    setFeedback(null);
    try {
      const res = await fetch(
        `/api/assessments/${sub.assessmentId}?resetUserId=${encodeURIComponent(
          sub.traineeId
        )}`,
        { method: "DELETE" }
      );
      const json = await res.json();
      if (!res.ok) {
        setFeedback({ type: "err", text: json.error ?? "Attempt reset failed." });
        return;
      }
      setInspectSubmission(null);
      await onRefresh();
      setFeedback({
        type: "ok",
        text: `Reset latest attempt (#${json.attemptNumber}) for ${sub.trainee.name}. Assessment remains intact.`,
      });
    } finally {
      setBusyKey(null);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[#0b2545]">
            {locale === "hi"
              ? "अखंडता ऑडिट एवं प्रयास रीसेट"
              : "Integrity Audit & Attempt Reset"}
          </h2>
          <p className="text-xs text-slate-600">
            Inspect parsed `violationLogsJson` timelines and issue targeted single-attempt
            resets (`DELETE /api/assessments/[id]?resetUserId=...`).
          </p>
        </div>

        <select
          value={selectedAssessmentId}
          onChange={(e) => setSelectedAssessmentId(e.target.value)}
          className="px-3 py-2 text-xs font-semibold border border-slate-300 rounded-md bg-white"
        >
          <option value="ALL">All Assessments</option>
          {assessments.map((a) => (
            <option key={a.id} value={a.id}>
              {pickLocalized(locale, a.titleEn, a.titleHi)}
            </option>
          ))}
        </select>
      </div>

      {feedback && (
        <div
          role="status"
          className={`px-4 py-2.5 rounded-md text-xs font-medium border ${
            feedback.type === "ok"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-red-50 border-red-200 text-red-800"
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Rollup Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white border border-[#dbe3ec] border-t-4 border-t-[#0b2545] rounded-lg p-4">
          <p className="text-xs font-semibold text-slate-500">Total Submissions</p>
          <p className="text-2xl font-extrabold text-[#0b2545] tabular-nums mt-1">
            {totalCount}
          </p>
        </div>
        <div className="bg-white border border-[#dbe3ec] border-t-4 border-t-emerald-600 rounded-lg p-4">
          <p className="text-xs font-semibold text-emerald-700 inline-flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" /> Clean
          </p>
          <p className="text-2xl font-extrabold text-emerald-800 tabular-nums mt-1">
            {cleanCount}
          </p>
        </div>
        <div className="bg-white border border-[#dbe3ec] border-t-4 border-t-amber-500 rounded-lg p-4">
          <p className="text-xs font-semibold text-amber-700 inline-flex items-center gap-1">
            <AlertTriangle className="w-3.5 h-3.5" /> Flagged
          </p>
          <p className="text-2xl font-extrabold text-amber-800 tabular-nums mt-1">
            {flaggedCount}
          </p>
        </div>
        <div className="bg-white border border-[#dbe3ec] border-t-4 border-t-red-600 rounded-lg p-4">
          <p className="text-xs font-semibold text-red-700 inline-flex items-center gap-1">
            <ShieldAlert className="w-3.5 h-3.5" /> Auto-Submitted
          </p>
          <p className="text-2xl font-extrabold text-red-800 tabular-nums mt-1">
            {autoCount}
          </p>
        </div>
      </div>

      {/* Submissions Audit Table */}
      <div className="bg-white border border-[#dbe3ec] rounded-lg overflow-x-auto">
        <table className="w-full text-xs border-collapse min-w-[760px]">
          <thead>
            <tr className="bg-slate-100 text-left text-[#0b2545] border-b border-slate-300">
              <th className="p-3 font-bold">Trainee</th>
              <th className="p-3 font-bold">Assessment</th>
              <th className="p-3 font-bold">Attempt</th>
              <th className="p-3 font-bold">Score</th>
              <th className="p-3 font-bold">Proctoring Status</th>
              <th className="p-3 font-bold">Violations</th>
              <th className="p-3 font-bold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-8 text-center text-slate-500">
                  No submissions recorded yet.
                </td>
              </tr>
            ) : (
              filtered.map((sub) => {
                const violations = parseViolations(sub.violationLogsJson);
                const statusBadge =
                  sub.proctoringStatus === "CLEAN"
                    ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                    : sub.proctoringStatus === "FLAGGED"
                      ? "bg-amber-50 text-amber-800 border-amber-200"
                      : "bg-red-50 text-red-800 border-red-200";
                const key = `${sub.assessmentId}:${sub.traineeId}`;

                return (
                  <tr key={sub.id} className="hover:bg-slate-50">
                    <td className="p-3">
                      <p className="font-bold text-[#0b2545]">{sub.trainee.name}</p>
                      <p className="text-[11px] text-slate-500">{sub.trainee.division}</p>
                    </td>
                    <td className="p-3 max-w-[200px]">
                      <p className="font-medium text-slate-800 truncate">
                        {sub.assessmentTitle}
                      </p>
                      <p className="text-[10px] text-slate-500">
                        {formatDateTime(sub.submittedAt, locale)}
                      </p>
                    </td>
                    <td className="p-3 font-bold tabular-nums">#{sub.attemptNumber}</td>
                    <td className="p-3 font-bold tabular-nums">
                      {sub.scorePct.toFixed(0)}%{" "}
                      <span
                        className={`text-[10px] ${
                          sub.passed ? "text-emerald-700" : "text-red-700"
                        }`}
                      >
                        ({sub.passed ? "PASS" : "FAIL"})
                      </span>
                    </td>
                    <td className="p-3">
                      <span
                        className={`px-2 py-0.5 rounded border text-[10px] font-bold uppercase ${statusBadge}`}
                      >
                        {sub.proctoringStatus}
                      </span>
                    </td>
                    <td className="p-3 font-semibold tabular-nums">{violations.length}</td>
                    <td className="p-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setInspectSubmission(sub)}
                          className="px-2.5 py-1 rounded border border-slate-300 bg-white hover:bg-slate-100 text-[#0b2545] font-semibold cursor-pointer"
                        >
                          Timeline
                        </button>
                        <button
                          type="button"
                          disabled={busyKey === key}
                          onClick={() => handleResetLatestAttempt(sub)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 font-semibold cursor-pointer disabled:opacity-60"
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

      {/* Violation Timeline Inspector Drawer */}
      {inspectSubmission && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-900/50"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white w-full max-w-lg h-full shadow-2xl flex flex-col">
            <div className="bg-[#0b2545] text-white px-5 py-4 flex items-center justify-between border-b-4 border-[#0e7490]">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-cyan-200">
                  Proctoring Violation Timeline
                </p>
                <h3 className="text-base font-bold">
                  {inspectSubmission.trainee.name} — Attempt #
                  {inspectSubmission.attemptNumber}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setInspectSubmission(null)}
                className="p-1.5 rounded hover:bg-white/15 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-auto p-5 space-y-4">
              <div className="rounded-md bg-slate-50 border border-slate-200 p-3 text-xs space-y-1">
                <p>
                  <strong>Status:</strong> {inspectSubmission.proctoringStatus}
                </p>
                <p>
                  <strong>Score:</strong> {inspectSubmission.scorePct.toFixed(1)}% (
                  {inspectSubmission.passed ? "PASSED" : "FAILED"})
                </p>
                <p>
                  <strong>Submitted:</strong>{" "}
                  {formatDateTime(inspectSubmission.submittedAt, locale)}
                </p>
              </div>

              {parseViolations(inspectSubmission.violationLogsJson).length === 0 ? (
                <div className="rounded-md bg-emerald-50 border border-emerald-200 p-4 text-xs text-emerald-800 font-medium flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4" />
                  Zero integrity violations recorded during this session.
                </div>
              ) : (
                <ol className="relative border-l-2 border-amber-300 ml-2 space-y-4 pl-5">
                  {parseViolations(inspectSubmission.violationLogsJson).map((entry, idx) => (
                    <li key={idx} className="relative">
                      <span className="absolute -left-[27px] top-1 w-3 h-3 rounded-full bg-amber-500 border-2 border-white" />
                      <div className="rounded-md border border-slate-200 bg-white p-3 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold uppercase text-red-700 font-mono">
                            {entry.type ?? "EVENT"}
                          </span>
                          <span className="text-[10px] text-slate-500">
                            {entry.timestamp ? formatDateTime(entry.timestamp, locale) : "—"}
                          </span>
                        </div>
                        <p className="text-xs text-slate-700">{entry.detail ?? ""}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </div>

            <div className="p-4 border-t border-slate-200 bg-slate-50">
              <button
                type="button"
                onClick={() => handleResetLatestAttempt(inspectSubmission)}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-md bg-red-700 hover:bg-red-800 text-white text-xs font-semibold cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Latest Attempt Only
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
