"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Award, CheckCircle2, Clock, ShieldCheck, XCircle } from "lucide-react";
import { WebcamProctor, type ViolationLogEntry } from "@/components/WebcamProctor";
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
  const deadlinePassed = assessment.deadline
    ? new Date(assessment.deadline).getTime() < Date.now()
    : false;
  const attemptsExhausted = attemptsUsed >= assessment.maxAttempts;

  const [started, setStarted] = useState(false);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [secondsLeft, setSecondsLeft] = useState(assessment.durationMinutes * 60);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    scorePct: number;
    passed: boolean;
    correctCount: number;
    totalQuestions: number;
    proctoringStatus: string;
    issuedCertificateCode: string | null;
  } | null>(null);

  const logsRef = useRef<ViolationLogEntry[]>([]);

  async function doSubmit(autoSubmitted: boolean) {
    if (submitting || result) return;
    setSubmitting(true);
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

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const ss = String(secondsLeft % 60).padStart(2, "0");

  return (
    <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="bg-[#0b2545] text-white rounded-lg p-5 border-b-4 border-[#0e7490] flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-bold uppercase text-cyan-200">
            <ShieldCheck className="w-4 h-4" />
            <span>{assessment.isBaseline ? "Baseline Diagnostic" : "Certification Assessment"}</span>
          </div>
          <h1 className="text-xl font-extrabold mt-1">
            {pickLocalized(locale, assessment.titleEn, assessment.titleHi)}
          </h1>
          <p className="text-xs text-slate-300 mt-1">
            Attempts used: {attemptsUsed}/{assessment.maxAttempts} · Passing score:{" "}
            {assessment.passingScore}%
          </p>
        </div>

        {started && (
          <div className="bg-white/10 border border-white/20 rounded-md px-4 py-2 text-center">
            <p className="text-[10px] uppercase text-cyan-200 font-bold">Time Remaining</p>
            <p className="text-2xl font-mono font-extrabold tabular-nums">
              {mm}:{ss}
            </p>
          </div>
        )}
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-md px-4 py-3 text-xs text-red-800 font-medium">
          {error}
        </div>
      )}

      {result ? (
        <div className="bg-white border border-[#dbe3ec] rounded-lg p-8 text-center space-y-4">
          {result.passed ? (
            <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
          ) : (
            <XCircle className="w-12 h-12 text-red-600 mx-auto" />
          )}
          <h2 className="text-2xl font-extrabold text-[#0b2545]">
            {result.passed ? "Assessment Passed!" : "Assessment Completed"}
          </h2>
          <p className="text-sm text-slate-600">
            Score: <strong>{result.scorePct.toFixed(1)}%</strong> ({result.correctCount}/
            {result.totalQuestions} correct) · Integrity Status:{" "}
            <strong>{result.proctoringStatus}</strong>
          </p>

          <div className="flex flex-wrap justify-center gap-3 pt-2">
            {result.issuedCertificateCode && (
              <Link
                href={`/certificates/${result.issuedCertificateCode}`}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-emerald-700 text-white text-xs font-semibold"
              >
                <Award className="w-4 h-4" />
                View Certificate ({result.issuedCertificateCode})
              </Link>
            )}
            <Link
              href="/trainee"
              className="px-5 py-2.5 rounded-md bg-[#0b2545] text-white text-xs font-semibold"
            >
              Return to Dashboard
            </Link>
          </div>
        </div>
      ) : deadlinePassed || attemptsExhausted ? (
        <div className="bg-white border border-amber-300 rounded-lg p-8 text-center space-y-3">
          <Clock className="w-10 h-10 text-amber-700 mx-auto" />
          <h2 className="text-lg font-bold text-[#0b2545]">
            {deadlinePassed ? "Assessment Deadline Passed" : "Maximum Attempts Reached"}
          </h2>
          <p className="text-xs text-slate-600">
            {deadlinePassed
              ? "Submissions are closed by server policy."
              : "Contact your trainer if you need a single latest-attempt reset."}
          </p>
          <Link
            href="/trainee"
            className="inline-block px-4 py-2 rounded-md bg-[#0b2545] text-white text-xs font-semibold"
          >
            Back to Trainee Portal
          </Link>
        </div>
      ) : !started ? (
        <div className="bg-white border border-[#dbe3ec] rounded-lg p-6 space-y-4">
          <p className="text-sm text-slate-700">
            {pickLocalized(locale, assessment.descriptionEn, assessment.descriptionHi)}
          </p>
          <ul className="text-xs text-slate-600 list-disc pl-5 space-y-1">
            <li>Duration: {assessment.durationMinutes} minutes (auto-submits at 00:00).</li>
            <li>Questions: {questions.length} multiple-choice items.</li>
            <li>
              Privacy: Client-side proctoring logs only lightweight event metadata — zero video
              frames are uploaded.
            </li>
          </ul>
          <button
            type="button"
            onClick={() => setStarted(true)}
            className="px-6 py-2.5 rounded-md bg-[#0e7490] hover:bg-[#0891b2] text-white text-sm font-semibold cursor-pointer"
          >
            Start Timed Assessment
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 space-y-4">
            {questions.map((q, idx) => {
              const opts =
                locale === "hi" && q.optionsHi.length === q.optionsEn.length
                  ? q.optionsHi
                  : q.optionsEn;
              return (
                <div
                  key={q.id}
                  className="bg-white border border-[#dbe3ec] rounded-lg p-5 space-y-3"
                >
                  <p className="text-[11px] font-bold uppercase text-[#0e7490]">
                    Question {idx + 1} of {questions.length}
                  </p>
                  <p className="text-sm font-bold text-[#0b2545]">
                    {pickLocalized(locale, q.promptEn, q.promptHi)}
                  </p>
                  <div className="space-y-2">
                    {opts.map((opt, optIdx) => {
                      const selected = answers[q.id] === optIdx;
                      return (
                        <label
                          key={optIdx}
                          className={`flex items-center gap-2.5 p-3 rounded-md border text-xs cursor-pointer transition-colors ${
                            selected
                              ? "bg-[#e0f2fe] border-[#0e7490] text-[#0b2545] font-semibold"
                              : "bg-slate-50 border-slate-200 hover:bg-slate-100"
                          }`}
                        >
                          <input
                            type="radio"
                            name={q.id}
                            checked={selected}
                            onChange={() =>
                              setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
                            }
                          />
                          <span>{opt}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              );
            })}

            <button
              type="button"
              disabled={submitting}
              onClick={() => void doSubmit(false)}
              className="px-6 py-3 rounded-md bg-[#0b2545] hover:bg-[#133c6b] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
            >
              {submitting ? "Submitting…" : "Submit Assessment"}
            </button>
          </div>

          <div className="lg:col-span-4 lg:sticky lg:top-28">
            <WebcamProctor
              enabled={assessment.enableProctoring}
              requireWebcam={assessment.requireWebcam}
              active={started && !result}
              maxViolations={3}
              onViolation={(entry) => {
                logsRef.current = [...logsRef.current, entry];
              }}
              onAutoSubmit={() => {
                void doSubmit(true);
              }}
            />
          </div>
        </div>
      )}
    </main>
  );
}
