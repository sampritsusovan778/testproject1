"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  Camera,
  CheckCircle2,
  Clock,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import type { ProctoringStatus } from "@prisma/client";
import { WebcamProctor, type ProctorViolationEvent } from "@/components/WebcamProctor";
import { pickLocalized, type Locale } from "@/lib/i18n";
import { formatDateTime } from "@/lib/format";

export interface RunnerQuestion {
  id: string;
  orderIndex: number;
  promptEn: string;
  promptHi: string;
  optionsEn: string[];
  optionsHi: string[];
}

export interface RunnerSubmission {
  id: string;
  attemptNumber: number;
  scorePct: number;
  passed: boolean;
  proctoringStatus: ProctoringStatus;
  submittedAt: string;
}

interface ViolationLog {
  timestamp: string;
  type:
    | "TAB_SWITCH"
    | "NO_FACE_DETECTED"
    | "MULTIPLE_FACES"
    | "COPY_PASTE_ATTEMPT"
    | "FULLSCREEN_EXIT"
    | "CONTEXT_MENU"
    | "PRINT_ATTEMPT"
    | "AUTO_SUBMIT";
  detail: string;
}

interface AssessmentRunnerClientProps {
  assessmentId: string;
  locale: Locale;
}

const MAX_STRIKES = 3;

export function AssessmentRunnerClient({
  assessmentId,
  locale,
}: AssessmentRunnerClientProps) {
  const [phase, setPhase] = useState<"loading" | "ready" | "running" | "result" | "error">(
    "loading"
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [assessment, setAssessment] = useState<{
    id: string;
    titleEn: string;
    titleHi: string;
    descriptionEn: string;
    descriptionHi: string;
    courseId: string | null;
    isBaseline: boolean;
    durationMinutes: number;
    passingScore: number;
    deadline: string | null;
    maxAttempts: number;
    enableProctoring: boolean;
    requireWebcam: boolean;
    questions: RunnerQuestion[];
  } | null>(null);

  const [attemptsUsed, setAttemptsUsed] = useState(0);
  const [remainingAttempts, setRemainingAttempts] = useState(0);
  const [isPastDeadline, setIsPastDeadline] = useState(false);
  const [canAttempt, setCanAttempt] = useState(false);
  const [mySubmissions, setMySubmissions] = useState<RunnerSubmission[]>([]);

  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [violations, setViolations] = useState<ViolationLog[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{
    submission: {
      attemptNumber: number;
      scorePct: number;
      passed: boolean;
      correctCount: number;
      totalQuestions: number;
      proctoringStatus: ProctoringStatus;
      violationCount: number;
    };
    certificate: { code: string } | null;
    competencyUpdated: boolean;
  } | null>(null);

  const submittedOnceRef = useRef(false);
  const violationsRef = useRef<ViolationLog[]>([]);
  const answersRef = useRef<Record<string, number>>({});
  violationsRef.current = violations;
  answersRef.current = answers;

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await fetch(`/api/assessments/${assessmentId}`, { cache: "no-store" });
        const json = await res.json();
        if (!res.ok) {
          if (active) {
            setErrorMsg(json.error ?? "Unable to load assessment.");
            setPhase("error");
          }
          return;
        }
        if (!active) return;
        setAssessment(json.assessment);
        setAttemptsUsed(json.attemptsUsed ?? 0);
        setRemainingAttempts(json.remainingAttempts ?? 0);
        setIsPastDeadline(Boolean(json.isPastDeadline));
        setCanAttempt(Boolean(json.canAttempt));
        setMySubmissions(json.mySubmissions ?? []);
        setSecondsLeft((json.assessment?.durationMinutes ?? 20) * 60);
        setPhase("ready");
      } catch {
        if (active) {
          setErrorMsg("Network error loading assessment.");
          setPhase("error");
        }
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [assessmentId]);

  const submitExam = useCallback(
    async (autoSubmitted: boolean, extraLog?: ViolationLog) => {
      if (submittedOnceRef.current) return;
      submittedOnceRef.current = true;
      setSubmitting(true);

      const finalLogs = extraLog
        ? [...violationsRef.current, extraLog]
        : violationsRef.current;

      // Exit fullscreen cleanly if active
      if (typeof document !== "undefined" && document.fullscreenElement) {
        await document.exitFullscreen().catch(() => {});
      }

      try {
        const res = await fetch(`/api/assessments/${assessmentId}/submit`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            answers: answersRef.current,
            violationLogs: finalLogs,
            autoSubmitted,
          }),
        });
        const json = await res.json();
        if (!res.ok) {
          setErrorMsg(json.error ?? "Submission failed.");
          setPhase("error");
          return;
        }
        setResult(json);
        setPhase("result");
      } catch {
        setErrorMsg("Network error while submitting exam.");
        setPhase("error");
      } finally {
        setSubmitting(false);
      }
    },
    [assessmentId]
  );

  const registerViolation = useCallback(
    (entry: ViolationLog) => {
      if (submittedOnceRef.current) return;
      setViolations((prev) => {
        const next = [...prev, entry];
        violationsRef.current = next;
        if (next.length >= MAX_STRIKES) {
          void submitExam(true);
        }
        return next;
      });
    },
    [submitExam]
  );

  // Countdown timer during exam
  useEffect(() => {
    if (phase !== "running") return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          void submitExam(true, {
            timestamp: new Date().toISOString(),
            type: "AUTO_SUBMIT",
            detail: "Timer expired (00:00). Exam auto-submitted.",
          });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [phase, submitExam]);

  // Browser integrity listeners during proctored exam
  useEffect(() => {
    if (phase !== "running" || !assessment?.enableProctoring) return;

    let lastClipEvent = 0;

    function logThrottled(type: ViolationLog["type"], detail: string) {
      const now = Date.now();
      if (now - lastClipEvent < 2500) return;
      lastClipEvent = now;
      registerViolation({ timestamp: new Date(now).toISOString(), type, detail });
    }

    function handleVisibility() {
      if (document.hidden) {
        logThrottled("TAB_SWITCH", "Browser tab lost focus during active exam.");
      }
    }
    function handleFullscreen() {
      if (!document.fullscreenElement) {
        logThrottled("FULLSCREEN_EXIT", "Exited fullscreen mode during proctored exam.");
      }
    }
    function handleClipboard(e: ClipboardEvent) {
      e.preventDefault();
      logThrottled("COPY_PASTE_ATTEMPT", `Clipboard ${e.type} intercepted during exam.`);
    }
    function handleContext(e: MouseEvent) {
      e.preventDefault();
      logThrottled("CONTEXT_MENU", "Right-click context menu blocked during exam.");
    }
    function handleKeydown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "p") {
        e.preventDefault();
        logThrottled("PRINT_ATTEMPT", "Print shortcut (Ctrl+P) blocked during exam.");
      }
    }

    document.addEventListener("visibilitychange", handleVisibility);
    document.addEventListener("fullscreenchange", handleFullscreen);
    document.addEventListener("copy", handleClipboard);
    document.addEventListener("cut", handleClipboard);
    document.addEventListener("paste", handleClipboard);
    document.addEventListener("contextmenu", handleContext);
    window.addEventListener("keydown", handleKeydown);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      document.removeEventListener("fullscreenchange", handleFullscreen);
      document.removeEventListener("copy", handleClipboard);
      document.removeEventListener("cut", handleClipboard);
      document.removeEventListener("paste", handleClipboard);
      document.removeEventListener("contextmenu", handleContext);
      window.removeEventListener("keydown", handleKeydown);
    };
  }, [phase, assessment?.enableProctoring, registerViolation]);

  async function startExam() {
    submittedOnceRef.current = false;
    setViolations([]);
    setAnswers({});
    if (assessment?.enableProctoring && typeof document !== "undefined") {
      await document.documentElement.requestFullscreen?.().catch(() => {});
    }
    setPhase("running");
  }

  function formatTimer(totalSec: number): string {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }

  if (phase === "loading") {
    return (
      <main className="flex-1 flex items-center justify-center p-12 text-sm text-slate-500">
        Loading assessment...
      </main>
    );
  }

  if (phase === "error" || !assessment) {
    return (
      <main className="flex-1 max-w-xl mx-auto p-10">
        <div className="bg-white border border-red-200 rounded-lg p-6 text-center space-y-3">
          <ShieldAlert className="w-10 h-10 text-red-600 mx-auto" />
          <p className="text-sm font-bold text-[#0b2545]">{errorMsg ?? "Assessment unavailable."}</p>
          <Link
            href="/trainee"
            className="inline-block px-4 py-2 rounded bg-[#0b2545] text-white text-xs font-semibold"
          >
            Back to Trainee LMS
          </Link>
        </div>
      </main>
    );
  }

  const title = pickLocalized(locale, assessment.titleEn, assessment.titleHi);

  return (
    <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* PRE-EXAM READINESS */}
      {phase === "ready" && (
        <div className="space-y-6">
          <Link
            href="/trainee"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0e7490] hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Trainee LMS
          </Link>

          <div className="bg-white border border-[#dbe3ec] rounded-lg shadow-sm overflow-hidden">
            <div className="bg-[#0b2545] text-white p-6 border-b-4 border-[#0e7490]">
              <div className="flex flex-wrap gap-2 mb-2">
                {assessment.isBaseline && (
                  <span className="px-2 py-0.5 rounded bg-amber-400 text-[#0b2545] text-[10px] font-bold uppercase">
                    Baseline Diagnostic
                  </span>
                )}
                {assessment.enableProctoring && (
                  <span className="px-2 py-0.5 rounded bg-white/15 text-cyan-200 text-[10px] font-bold uppercase inline-flex items-center gap-1">
                    <ShieldCheck className="w-3 h-3" /> Edge-ML Proctored
                  </span>
                )}
              </div>
              <h1 className="text-2xl font-extrabold">{title}</h1>
              <p className="text-xs text-slate-300 mt-1">
                {pickLocalized(locale, assessment.descriptionEn, assessment.descriptionHi)}
              </p>
            </div>

            <div className="p-6 space-y-5">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3 rounded bg-slate-50 border border-slate-200">
                  <p className="text-slate-500">Questions</p>
                  <p className="text-lg font-extrabold text-[#0b2545]">
                    {assessment.questions.length}
                  </p>
                </div>
                <div className="p-3 rounded bg-slate-50 border border-slate-200">
                  <p className="text-slate-500">Duration</p>
                  <p className="text-lg font-extrabold text-[#0b2545]">
                    {assessment.durationMinutes} min
                  </p>
                </div>
                <div className="p-3 rounded bg-slate-50 border border-slate-200">
                  <p className="text-slate-500">Attempts Left</p>
                  <p className="text-lg font-extrabold text-[#0b2545]">
                    {remainingAttempts} / {assessment.maxAttempts}
                  </p>
                </div>
                <div className="p-3 rounded bg-slate-50 border border-slate-200">
                  <p className="text-slate-500">Pass Score</p>
                  <p className="text-lg font-extrabold text-[#0b2545]">
                    {assessment.passingScore}%
                  </p>
                </div>
              </div>

              {assessment.enableProctoring && (
                <div className="rounded-md bg-cyan-50/70 border border-cyan-200 p-4 text-xs text-slate-700 space-y-1.5">
                  <p className="font-bold text-[#0b2545] flex items-center gap-1.5">
                    <Camera className="w-4 h-4 text-[#0e7490]" />
                    Proctoring &amp; Integrity Rules (3-Strike Auto-Submit)
                  </p>
                  <ul className="list-disc pl-5 space-y-1">
                    <li>
                      On-device MediaPipe FaceDetector monitors presence locally —{" "}
                      <strong>zero webcam frames are ever uploaded</strong>.
                    </li>
                    <li>
                      Tab switching, exiting fullscreen, copy/paste, right-click, and Ctrl+P are
                      blocked and logged.
                    </li>
                    <li>
                      Reaching <strong>3 total strikes</strong> immediately locks and auto-submits
                      your attempt as <code>AUTO_SUBMITTED</code>.
                    </li>
                  </ul>
                </div>
              )}

              {!canAttempt ? (
                <div className="p-3 rounded bg-red-50 border border-red-200 text-xs font-semibold text-red-800">
                  {isPastDeadline
                    ? "This assessment deadline has expired."
                    : `All attempts used (${attemptsUsed}/${assessment.maxAttempts}). Request an attempt reset from faculty if needed.`}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={startExam}
                  className="px-6 py-3 rounded-md bg-[#0b2545] hover:bg-[#133c6b] text-white text-sm font-bold cursor-pointer"
                >
                  {assessment.enableProctoring ? "Start Proctored Exam" : "Start Assessment"}
                </button>
              )}

              {mySubmissions.length > 0 && (
                <div className="pt-4 border-t border-slate-200">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                    Your Previous Attempts
                  </h2>
                  <div className="space-y-2">
                    {mySubmissions.map((s) => (
                      <div
                        key={s.id}
                        className="flex flex-wrap items-center justify-between gap-2 p-3 rounded bg-slate-50 border border-slate-200 text-xs"
                      >
                        <span className="font-bold text-[#0b2545]">
                          Attempt #{s.attemptNumber} · {s.scorePct.toFixed(1)}% (
                          {s.passed ? "PASS" : "FAIL"})
                        </span>
                        <span className="font-semibold text-slate-600">
                          {s.proctoringStatus} · {formatDateTime(s.submittedAt, locale)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ACTIVE EXAM RUNNER */}
      {phase === "running" && (
        <div className="proctored-exam-protected grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-9 space-y-5">
            <div className="sticky top-16 z-30 bg-[#0b2545] text-white rounded-lg px-5 py-3 flex flex-wrap items-center justify-between gap-3 shadow">
              <h1 className="text-sm font-bold truncate">{title}</h1>
              <div className="flex items-center gap-4 text-xs font-bold">
                <span className="inline-flex items-center gap-1.5 text-cyan-200 tabular-nums">
                  <Clock className="w-4 h-4" />
                  {formatTimer(secondsLeft)}
                </span>
                <span
                  className={`px-2 py-0.5 rounded ${
                    violations.length > 0
                      ? "bg-red-600 text-white"
                      : "bg-emerald-600/80 text-white"
                  }`}
                >
                  Strikes: {violations.length}/{MAX_STRIKES}
                </span>
              </div>
            </div>

            {violations.length > 0 && (
              <div className="p-3 rounded-md bg-amber-50 border border-amber-300 text-xs text-amber-900 flex items-center gap-2 font-semibold">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>
                  Latest integrity flag: {violations[violations.length - 1].type} —{" "}
                  {violations[violations.length - 1].detail}
                </span>
              </div>
            )}

            <div className="space-y-4">
              {assessment.questions.map((q, idx) => {
                const options =
                  locale === "hi" && q.optionsHi.length === q.optionsEn.length
                    ? q.optionsHi
                    : q.optionsEn;
                return (
                  <div
                    key={q.id}
                    className="bg-white border border-[#dbe3ec] rounded-lg p-5 space-y-3"
                  >
                    <p className="text-sm font-bold text-[#0b2545]">
                      <span className="text-[#0e7490] mr-2">Q{idx + 1}.</span>
                      {pickLocalized(locale, q.promptEn, q.promptHi)}
                    </p>
                    <div className="space-y-2">
                      {options.map((opt, optIdx) => {
                        const checked = answers[q.id] === optIdx;
                        return (
                          <label
                            key={optIdx}
                            className={`flex items-center gap-3 p-3 rounded-md border text-xs cursor-pointer transition-colors ${
                              checked
                                ? "bg-cyan-50 border-[#0e7490] text-[#0b2545] font-semibold"
                                : "bg-slate-50 border-slate-200 hover:bg-slate-100"
                            }`}
                          >
                            <input
                              type="radio"
                              name={`q-${q.id}`}
                              checked={checked}
                              onChange={() =>
                                setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
                              }
                              className="accent-[#0e7490]"
                            />
                            <span>{opt}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                disabled={submitting}
                onClick={() => void submitExam(false)}
                className="px-6 py-2.5 rounded-md bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-bold cursor-pointer disabled:opacity-60"
              >
                {submitting ? "Grading & Submitting..." : "Submit Assessment"}
              </button>
            </div>
          </div>

          <aside className="lg:col-span-3 space-y-4 lg:sticky lg:top-20">
            {assessment.requireWebcam && assessment.enableProctoring && (
              <WebcamProctor
                active={phase === "running"}
                strikeCount={violations.length}
                maxStrikes={MAX_STRIKES}
                onViolation={(ev: ProctorViolationEvent) => registerViolation(ev)}
              />
            )}

            <div className="bg-white border border-[#dbe3ec] rounded-lg p-4 text-xs space-y-2">
              <p className="font-bold text-[#0b2545]">Answered Progress</p>
              <p className="text-slate-600 tabular-nums">
                {Object.keys(answers).length} / {assessment.questions.length} answered
              </p>
              <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#0e7490]"
                  style={{
                    width: `${
                      (Object.keys(answers).length / Math.max(1, assessment.questions.length)) *
                      100
                    }%`,
                  }}
                />
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* SUBMISSION RESULT */}
      {phase === "result" && result && (
        <div className="max-w-2xl mx-auto bg-white border border-[#dbe3ec] rounded-lg shadow-sm overflow-hidden">
          <div
            className={`px-6 py-6 text-white border-b-4 ${
              result.submission.passed
                ? "bg-emerald-800 border-emerald-400"
                : "bg-[#0b2545] border-amber-400"
            }`}
          >
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider mb-1">
              <CheckCircle2 className="w-4 h-4" />
              <span>Attempt #{result.submission.attemptNumber} Graded</span>
            </div>
            <h1 className="text-2xl font-extrabold">
              Score: {result.submission.scorePct.toFixed(1)}% (
              {result.submission.passed ? "PASSED" : "DID NOT PASS"})
            </h1>
          </div>

          <div className="p-6 space-y-4 text-sm">
            <div className="grid grid-cols-3 gap-3 text-xs">
              <div className="p-3 rounded bg-slate-50 border border-slate-200">
                <p className="text-slate-500">Correct</p>
                <p className="font-extrabold text-[#0b2545] text-base">
                  {result.submission.correctCount} / {result.submission.totalQuestions}
                </p>
              </div>
              <div className="p-3 rounded bg-slate-50 border border-slate-200">
                <p className="text-slate-500">Proctoring</p>
                <p className="font-extrabold text-[#0b2545] text-base">
                  {result.submission.proctoringStatus}
                </p>
              </div>
              <div className="p-3 rounded bg-slate-50 border border-slate-200">
                <p className="text-slate-500">Flags Logged</p>
                <p className="font-extrabold text-[#0b2545] text-base">
                  {result.submission.violationCount}
                </p>
              </div>
            </div>

            {result.competencyUpdated && (
              <div className="p-3 rounded bg-cyan-50 border border-cyan-200 text-xs text-[#0b2545] font-semibold">
                Your Skill-Gap Proficiency Matrix &amp; Personalized Learning Path have been
                updated live!
              </div>
            )}

            {result.certificate && (
              <div className="p-4 rounded bg-emerald-50 border border-emerald-200 flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs text-emerald-900">
                  <p className="font-bold">Official Certificate Auto-Issued!</p>
                  <p className="font-mono">{result.certificate.code}</p>
                </div>
                <Link
                  href={`/certificates/${result.certificate.code}`}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded bg-emerald-700 text-white text-xs font-semibold"
                >
                  <Award className="w-4 h-4" />
                  Download A4 PDF
                </Link>
              </div>
            )}

            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/trainee"
                className="px-4 py-2 rounded-md bg-[#0b2545] text-white text-xs font-semibold"
              >
                Return to Trainee LMS
              </Link>
              {assessment.courseId && (
                <Link
                  href={`/courses/${assessment.courseId}`}
                  className="px-4 py-2 rounded-md border border-slate-300 text-[#0b2545] text-xs font-semibold"
                >
                  Back to Course Player
                </Link>
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
