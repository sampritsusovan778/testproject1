"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Award,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Save,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { WebcamProctor, type ViolationLogEntry } from "@/components/WebcamProctor";
import { DrawerModal } from "@/components/ui/DrawerModal";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { pickLocalized, type Locale } from "@/lib/i18n";

interface QuestionDTO {
  id: string;
  orderIndex: number;
  promptEn: string;
  promptHi: string;
  optionsEn: string[];
  optionsHi: string[];
}

interface AssessmentPlayerClientProps {
  locale: Locale;
  assessment: {
    id: string;
    titleEn: string;
    titleHi: string;
    descriptionEn: string;
    descriptionHi: string;
    isBaseline: boolean;
    durationMinutes: number;
    passingScore: number;
    maxAttempts: number;
    deadline: string | null;
    enableProctoring: boolean;
    requireWebcam: boolean;
    courseId: string | null;
  };
  questions: QuestionDTO[];
  attemptsUsed: number;
}

export function AssessmentPlayerClient({
  locale,
  assessment,
  questions,
  attemptsUsed,
}: AssessmentPlayerClientProps) {
  const storageKey = `vs_exam_draft_${assessment.id}`;
  const deadlinePassed = assessment.deadline
    ? new Date(assessment.deadline).getTime() < Date.now()
    : false;
  const attemptsExhausted = attemptsUsed >= assessment.maxAttempts;

  const [started, setStarted] = useState(false);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(assessment.durationMinutes * 60);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [proctorAlert, setProctorAlert] = useState<string | null>(null);
  const [result, setResult] = useState<{
    scorePct: number;
    passed: boolean;
    correctCount: number;
    totalQuestions: number;
    proctoringStatus: string;
    issuedCertificateCode: string | null;
  } | null>(null);

  const logsRef = useRef<ViolationLogEntry[]>([]);

  // Restore draft answers locally on mount (zero frame/answer upload until submit)
  useEffect(() => {
    try {
      const raw = window.sessionStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as Record<string, number>;
        if (parsed && typeof parsed === "object") setAnswers(parsed);
      }
    } catch {
      // ignore storage errors
    }
  }, [storageKey]);

  function selectAnswer(questionId: string, optionIdx: number) {
    setAnswers((prev) => {
      const next = { ...prev, [questionId]: optionIdx };
      try {
        window.sessionStorage.setItem(storageKey, JSON.stringify(next));
        setSavedAt(
          new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })
        );
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }

  async function doSubmit(autoSubmitted: boolean) {
    if (submitting || result) return;
    setSubmitting(true);
    setConfirmOpen(false);
    setError(null);
    try {
      const res = await fetch(`/api/assessments/${assessment.id}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          answers,
          violationLogs: logsRef.current,
          autoSubmitted,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Unable to submit assessment.");
        return;
      }
      try {
        window.sessionStorage.removeItem(storageKey);
      } catch {
        // ignore
      }
      setResult({
        scorePct: json.scorePct,
        passed: json.passed,
        correctCount: json.correctCount,
        totalQuestions: json.totalQuestions,
        proctoringStatus: json.submission.proctoringStatus,
        issuedCertificateCode: json.issuedCertificate?.code ?? null,
      });
      setStarted(false);
    } catch {
      setError("Network error while submitting assessment.");
    } finally {
      setSubmitting(false);
    }
  }

  useEffect(() => {
    if (!started || result) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          void doSubmit(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [started, result]);

  const answeredCount = questions.filter((q) => answers[q.id] !== undefined).length;
  const unansweredCount = questions.length - answeredCount;
  const activeQ = questions[currentIdx];
  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const ss = String(secondsLeft % 60).padStart(2, "0");
  const urgent = secondsLeft <= 120;

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-5">
      {/* Exam Header */}
      <div className="hero-panel text-ink-inverse border border-edge-strong rounded-md p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase text-[#c9a44c]">
            <ShieldCheck className="w-4 h-4" />
            <span>{assessment.isBaseline ? "Baseline Diagnostic" : "Certification Exam"}</span>
            {assessment.enableProctoring && (
              <span className="px-2 py-0.5 rounded-sm bg-[#2fa877]/20 text-[#6fd3a7] border border-[#2fa877]/40 text-[10px]">
                LOCAL PROCTOR · ZERO UPLOADS
              </span>
            )}
          </div>
          <h1 className="text-xl font-extrabold">
            {pickLocalized(locale, assessment.titleEn, assessment.titleHi)}
          </h1>
          <p className="text-xs text-ink-inverse/80 tabular-nums">
            Attempt {attemptsUsed + 1} of {assessment.maxAttempts} · Passing score:{" "}
            {assessment.passingScore}%
          </p>
        </div>

        {started && (
          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-1.5 text-[11px] text-[#eceae3] bg-white/10 px-3 py-1.5 rounded-md">
              <Save className="w-3.5 h-3.5" />
              <span>{savedAt ? `Saved ${savedAt}` : "Autosave ready"}</span>
            </div>
            <div
              className={`border rounded-md px-4 py-2 text-center ${
                urgent
                  ? "bg-status-err-bg border-status-err-border text-status-err-fg"
                  : "bg-white/10 border-white/20 text-ink-inverse"
              }`}
            >
              <p className="text-[10px] uppercase font-bold opacity-85">Time Left</p>
              <p className="text-2xl font-mono font-extrabold tabular-nums">
                {mm}:{ss}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Live region for proctor warnings */}
      <div aria-live="polite" className="sr-only">
        {proctorAlert ?? ""}
      </div>

      {error && (
        <div role="alert" className="bg-status-err-bg border border-status-err-border rounded-md px-4 py-3 text-xs text-status-err-fg font-medium">
          {error}
        </div>
      )}

      {result ? (
        <div className="card-surface rounded-md p-8 text-center space-y-4">
          {result.passed ? (
            <CheckCircle2 className="w-12 h-12 text-accent mx-auto" />
          ) : (
            <XCircle className="w-12 h-12 text-status-err-fg mx-auto" />
          )}
          <h2 className="text-2xl font-extrabold text-ink">
            {result.passed ? "Assessment Passed!" : "Assessment Submitted"}
          </h2>
          <div className="flex flex-wrap justify-center items-center gap-3 text-sm text-ink-secondary">
            <span className="tabular-nums">
              Score: <strong>{result.scorePct.toFixed(1)}%</strong> ({result.correctCount}/
              {result.totalQuestions})
            </span>
            <StatusBadge status={result.proctoringStatus} />
          </div>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            {result.issuedCertificateCode && (
              <Link
                href={`/certificates/${result.issuedCertificateCode}`}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-accent text-accent-fg text-xs font-semibold"
              >
                <Award className="w-4 h-4" />
                View Certificate ({result.issuedCertificateCode})
              </Link>
            )}
            <Link
              href="/trainee"
              className="px-5 py-2.5 rounded-md bg-accent text-accent-fg text-xs font-semibold"
            >
              Return to Dashboard
            </Link>
          </div>
        </div>
      ) : deadlinePassed || attemptsExhausted ? (
        <div className="card-surface rounded-md p-8 text-center space-y-3 border-status-warn-border">
          <Clock className="w-10 h-10 text-gold mx-auto" />
          <h2 className="text-lg font-bold text-ink">
            {deadlinePassed ? "Assessment Deadline Passed" : "Maximum Attempts Reached"}
          </h2>
          <p className="text-xs text-ink-secondary">
            {deadlinePassed
              ? "Submissions are closed by server policy."
              : "Contact your trainer if you require a single latest-attempt reset."}
          </p>
          <Link
            href="/trainee"
            className="inline-block px-4 py-2 rounded-md bg-accent text-accent-fg text-xs font-semibold"
          >
            Back to Trainee Portal
          </Link>
        </div>
      ) : !started ? (
        <div className="card-surface rounded-md p-6 sm:p-8 space-y-5 max-w-2xl mx-auto">
          <p className="text-sm text-ink-secondary leading-relaxed">
            {pickLocalized(locale, assessment.descriptionEn, assessment.descriptionHi)}
          </p>
          <div className="grid grid-cols-3 gap-3 text-center text-xs tabular-nums">
            <div className="rounded-md bg-elevated border border-edge p-3">
              <p className="text-lg font-extrabold text-ink">{questions.length}</p>
              <p className="text-[11px] text-ink-muted">Questions</p>
            </div>
            <div className="rounded-md bg-elevated border border-edge p-3">
              <p className="text-lg font-extrabold text-ink">{assessment.durationMinutes}m</p>
              <p className="text-[11px] text-ink-muted">Duration</p>
            </div>
            <div className="rounded-md bg-elevated border border-edge p-3">
              <p className="text-lg font-extrabold text-ink">{assessment.passingScore}%</p>
              <p className="text-[11px] text-ink-muted">Pass Mark</p>
            </div>
          </div>
          <ul className="text-xs text-ink-secondary list-disc pl-5 space-y-1">
            <li>Answers autosave locally in your browser session.</li>
            <li>Assessment auto-submits when the timer reaches 00:00.</li>
            <li>
              Privacy guarantee: Webcam proctoring runs entirely on-device — zero frames leave your
              browser.
            </li>
          </ul>
          <button
            type="button"
            onClick={() => setStarted(true)}
            className="w-full sm:w-auto px-6 py-2.5 rounded-md bg-accent hover:bg-accent-hover text-accent-fg text-sm font-semibold cursor-pointer"
          >
            Start Timed Assessment
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Active Question Stage */}
          <div className="lg:col-span-8 space-y-4">
            {activeQ && (() => {
              const opts =
                locale === "hi" && activeQ.optionsHi.length === activeQ.optionsEn.length
                  ? activeQ.optionsHi
                  : activeQ.optionsEn;
              return (
                <div className="card-surface rounded-md p-6 space-y-5">
                  <div className="flex items-center justify-between border-b border-edge pb-3">
                    <span className="text-xs font-bold uppercase tracking-wider text-accent tabular-nums">
                      Question {currentIdx + 1} of {questions.length}
                    </span>
                    <StatusBadge
                      status={answers[activeQ.id] !== undefined ? "APPROVED" : "DRAFT"}
                      label={answers[activeQ.id] !== undefined ? "Answered" : "Unanswered"}
                    />
                  </div>
                  <p className="text-base font-bold text-ink leading-relaxed">
                    {pickLocalized(locale, activeQ.promptEn, activeQ.promptHi)}
                  </p>
                  <div className="space-y-2.5">
                    {opts.map((opt, optIdx) => {
                      const selected = answers[activeQ.id] === optIdx;
                      return (
                        <label
                          key={optIdx}
                          className={`flex items-center gap-3 p-3.5 rounded-md border text-sm cursor-pointer transition-colors ${
                            selected
                              ? "bg-accent-soft border-accent text-ink font-semibold"
                              : "bg-elevated border-edge hover:bg-elevated"
                          }`}
                        >
                          <input
                            type="radio"
                            name={activeQ.id}
                            checked={selected}
                            onChange={() => selectAnswer(activeQ.id, optIdx)}
                          />
                          <span>{opt}</span>
                        </label>
                      );
                    })}
                  </div>

                  <div className="pt-4 border-t border-edge flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      disabled={currentIdx === 0}
                      onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                      className="inline-flex items-center gap-1 px-4 py-2 rounded-md border border-edge-strong text-xs font-semibold text-ink disabled:opacity-40 cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                      Previous
                    </button>

                    <div className="flex items-center gap-2">
                      {currentIdx < questions.length - 1 ? (
                        <button
                          type="button"
                          onClick={() =>
                            setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))
                          }
                          className="inline-flex items-center gap-1 px-4 py-2 rounded-md bg-accent hover:bg-accent-hover text-accent-fg text-xs font-semibold cursor-pointer"
                        >
                          Next
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmOpen(true)}
                          className="px-5 py-2 rounded-md bg-accent hover:bg-accent-hover text-accent-fg text-xs font-semibold cursor-pointer"
                        >
                          Review &amp; Submit
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>

          {/* Right Rail: Question Navigator + Proctor */}
          <div className="lg:col-span-4 space-y-4 lg:sticky lg:top-28">
            <div className="card-surface rounded-md p-4 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-ink uppercase tracking-wider">
                  Question Navigator
                </span>
                <span className="text-ink-muted tabular-nums">
                  {answeredCount}/{questions.length}
                </span>
              </div>
              <div className="grid grid-cols-5 gap-2">
                {questions.map((q, idx) => {
                  const isAnswered = answers[q.id] !== undefined;
                  const isCurrent = idx === currentIdx;
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => setCurrentIdx(idx)}
                      className={`h-9 rounded-md text-xs font-bold tabular-nums border cursor-pointer transition-colors ${
                        isCurrent
                          ? "bg-accent text-accent-fg border-edge-strong"
                          : isAnswered
                            ? "bg-status-ok-bg text-status-ok-fg border-status-ok-border"
                            : "bg-surface text-ink-secondary border-edge-strong hover:bg-elevated"
                      }`}
                      aria-label={`Go to question ${idx + 1}${isAnswered ? ", answered" : ""}`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                disabled={submitting}
                onClick={() => setConfirmOpen(true)}
                className="w-full px-4 py-2 rounded-md bg-accent hover:bg-accent-hover text-accent-fg text-xs font-semibold cursor-pointer disabled:opacity-60"
              >
                Submit Assessment ({answeredCount}/{questions.length})
              </button>
            </div>

            <WebcamProctor
              enabled={assessment.enableProctoring}
              requireWebcam={assessment.requireWebcam}
              active={started && !result}
              maxViolations={3}
              onViolation={(entry) => {
                logsRef.current = [...logsRef.current, entry];
                setProctorAlert(`Proctor alert: ${entry.detail}`);
              }}
              onAutoSubmit={() => {
                void doSubmit(true);
              }}
            />
          </div>
        </div>
      )}

      {/* Confirm Submit Modal */}
      <DrawerModal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        variant="modal"
        size="sm"
        title="Confirm Final Submission"
        subtitle="You will not be able to edit answers after submitting this attempt."
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 text-center text-xs tabular-nums">
            <div className="rounded-md bg-status-ok-bg border border-status-ok-border p-3">
              <p className="text-xl font-extrabold text-status-ok-fg">{answeredCount}</p>
              <p className="text-status-ok-fg font-semibold">Answered</p>
            </div>
            <div className="rounded-md bg-status-warn-bg border border-status-warn-border p-3">
              <p className="text-xl font-extrabold text-status-warn-fg">{unansweredCount}</p>
              <p className="text-gold font-semibold">Unanswered</p>
            </div>
          </div>
          {unansweredCount > 0 && (
            <p className="text-xs text-status-warn-fg bg-status-warn-bg border border-status-warn-border rounded-md p-3">
              You still have {unansweredCount} unanswered question(s). Return to the navigator to
              review them before submitting.
            </p>
          )}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setConfirmOpen(false)}
              className="px-4 py-2 rounded-md border border-edge-strong text-xs font-semibold text-ink cursor-pointer"
            >
              Keep Reviewing
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => void doSubmit(false)}
              className="px-4 py-2 rounded-md bg-accent hover:bg-accent-hover text-accent-fg text-xs font-semibold cursor-pointer disabled:opacity-60"
            >
              {submitting ? "Submitting…" : "Submit Now"}
            </button>
          </div>
        </div>
      </DrawerModal>
    </main>
  );
}
