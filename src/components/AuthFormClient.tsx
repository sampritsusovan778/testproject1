"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowRight, CheckCircle2, KeyRound, ShieldCheck } from "lucide-react";
import type { Locale } from "@/lib/i18n";

type PortalRole = "TRAINEE" | "TRAINER" | "ADMIN";

interface DemoCredential {
  label: string;
  email: string;
  password: string;
  note: string;
}

const DEMO_CREDENTIALS: Record<PortalRole, DemoCredential[]> = {
  TRAINER: [
    {
      label: "Approved Trainer (Dr. Arvind Kulkarni)",
      email: "trainer@imd.gov.in",
      password: "Trainer@123",
      note: "Opens /trainer Faculty Studio",
    },
    {
      label: "Pending Trainer (Dr. Meera Subramanian)",
      email: "pending.trainer@imd.gov.in",
      password: "Trainer@123",
      note: "Tests /pending-approval gate",
    },
  ],
  TRAINEE: [
    {
      label: "Approved Trainee (Ananya Mohanty)",
      email: "trainee@imd.gov.in",
      password: "Trainee@123",
      note: "Bhubaneswar MC · Opens /trainee LMS",
    },
    {
      label: "Pending Trainee (Rohan Kulkarni)",
      email: "pending.trainee@imd.gov.in",
      password: "Trainee@123",
      note: "Tests /pending-approval gate",
    },
  ],
  ADMIN: [
    {
      label: "Nodal Admin (Shri Rajeshwar Nair)",
      email: "admin@imd.gov.in",
      password: "Admin@123",
      note: "MoES Nodal Command",
    },
  ],
};

interface AuthFormClientProps {
  mode: "login" | "signup";
  role: PortalRole;
  locale: Locale;
}

export function AuthFormClient({ mode, role, locale }: AuthFormClientProps) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [division, setDivision] = useState("");
  const [designation, setDesignation] = useState("");
  const [qualifications, setQualifications] = useState("");
  const [experienceYears, setExperienceYears] = useState("5");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const roleSlug = role.toLowerCase();
  const titleMap: Record<PortalRole, { en: string; hi: string }> = {
    TRAINEE: { en: "Trainee LMS Portal", hi: "प्रशिक्षु एलएमएस पोर्टल" },
    TRAINER: { en: "Trainer / Faculty Studio", hi: "प्रशिक्षक / संकाय स्टूडियो" },
    ADMIN: { en: "Admin Nodal Command", hi: "प्रशासक नोडल कमांड" },
  };

  async function submitLogin(loginEmail: string, loginPassword: string) {
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: loginEmail,
          password: loginPassword,
          expectedRole: role,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Sign-in failed.");
        return;
      }
      router.push(json.redirectTo ?? "/");
      router.refresh();
    } catch {
      setError("Network error while signing in. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (mode === "login") {
      await submitLogin(email, password);
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          password,
          division,
          role,
          designation: role === "TRAINEE" ? designation : undefined,
          qualifications: role === "TRAINER" ? qualifications : undefined,
          experienceYears: role === "TRAINER" ? Number(experienceYears) || 0 : undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Registration failed.");
        return;
      }
      router.push(json.redirectTo ?? "/pending-approval");
      router.refresh();
    } catch {
      setError("Network error while registering. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const demos = DEMO_CREDENTIALS[role];

  return (
    <main className="flex-1 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg bg-white border border-[#dbe3ec] rounded-lg shadow-sm overflow-hidden">
        <div className="bg-[#0b2545] text-white px-6 py-5 border-b-4 border-[#0e7490]">
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-cyan-200">
              <ShieldCheck className="w-3.5 h-3.5" />
              {role} PORTAL
            </span>
            <Link
              href="/"
              className="text-xs text-slate-300 hover:text-white underline underline-offset-2"
            >
              {locale === "hi" ? "मुख्य पृष्ठ" : "Back to Home"}
            </Link>
          </div>
          <h1 className="text-xl font-bold">
            {mode === "login"
              ? locale === "hi"
                ? `${titleMap[role].hi} — साइन इन`
                : `${titleMap[role].en} — Sign In`
              : locale === "hi"
                ? `${titleMap[role].hi} — पंजीकरण`
                : `${titleMap[role].en} — Registration`}
          </h1>
          <p className="text-xs text-slate-300 mt-1">
            {mode === "login"
              ? locale === "hi"
                ? "भूमिका-आधारित प्रमाणन सर्वर स्तर पर सत्यापित किया जाता है।"
                : "Strict role separation is enforced server-side with signed HttpOnly cookies."
              : locale === "hi"
                ? "नए खाते नोडल प्रशासक के अनुमोदन तक लंबित रहते हैं।"
                : "New accounts are created as PENDING and require Admin approval before access."}
          </p>
        </div>

        <div className="p-6 space-y-5">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3 rounded-md bg-red-50 border border-red-200 text-red-800 text-xs font-medium"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "signup" && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-[#0b2545] mb-1">
                    {locale === "hi" ? "पूरा नाम" : "Full Name"}
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Dr. Kavita Sharma"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus-ring"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0b2545] mb-1">
                    {locale === "hi" ? "IMD प्रभाग / केंद्र" : "IMD Division / Meteorological Centre"}
                  </label>
                  <input
                    type="text"
                    required
                    value={division}
                    onChange={(e) => setDivision(e.target.value)}
                    placeholder="e.g., Regional Meteorological Centre, Mumbai"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus-ring"
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#0b2545] mb-1">
                {locale === "hi" ? "संस्थागत ईमेल" : "Institutional Email"}
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={`${roleSlug}@imd.gov.in`}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus-ring"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0b2545] mb-1">
                {locale === "hi" ? "पासवर्ड" : "Password"}
              </label>
              <input
                type="password"
                required
                minLength={mode === "signup" ? 8 : 6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus-ring"
              />
            </div>

            {mode === "signup" && role === "TRAINEE" && (
              <div>
                <label className="block text-xs font-semibold text-[#0b2545] mb-1">
                  {locale === "hi" ? "पदनाम" : "Designation"}
                </label>
                <input
                  type="text"
                  value={designation}
                  onChange={(e) => setDesignation(e.target.value)}
                  placeholder="e.g., Scientific Assistant (Grade-I)"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus-ring"
                />
              </div>
            )}

            {mode === "signup" && role === "TRAINER" && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#0b2545] mb-1">
                    {locale === "hi" ? "योग्यताएँ" : "Qualifications"}
                  </label>
                  <input
                    type="text"
                    value={qualifications}
                    onChange={(e) => setQualifications(e.target.value)}
                    placeholder="e.g., Ph.D. Atmospheric Science"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus-ring"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0b2545] mb-1">
                    {locale === "hi" ? "अनुभव (वर्ष)" : "Exp. (Years)"}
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
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-[#0b2545] hover:bg-[#133c6b] text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
            >
              <span>
                {submitting
                  ? locale === "hi"
                    ? "प्रतीक्षा करें..."
                    : "Please wait..."
                  : mode === "login"
                    ? locale === "hi"
                      ? "साइन इन करें"
                      : "Sign In"
                    : locale === "hi"
                      ? "खाता पंजीकृत करें"
                      : "Submit Registration"}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* 1-Click Demo Credentials on Login */}
          {mode === "login" && (
            <div className="pt-4 border-t border-slate-200 space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#0b2545]">
                <KeyRound className="w-3.5 h-3.5 text-[#0e7490]" />
                <span>
                  {locale === "hi" ? "त्वरित डेमो क्रेडेंशियल" : "1-Click Demo Credentials"}
                </span>
              </div>
              <div className="space-y-2">
                {demos.map((demo) => (
                  <button
                    key={demo.email}
                    type="button"
                    disabled={submitting}
                    onClick={() => {
                      setEmail(demo.email);
                      setPassword(demo.password);
                      void submitLogin(demo.email, demo.password);
                    }}
                    className="w-full text-left p-3 rounded-md border border-slate-200 bg-slate-50 hover:bg-[#e0f2fe]/50 hover:border-[#0e7490] transition-colors cursor-pointer disabled:opacity-60"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#0b2545]">{demo.label}</span>
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#0e7490] shrink-0" />
                    </div>
                    <p className="text-[11px] text-slate-600 mt-0.5 font-mono">{demo.email}</p>
                    <p className="text-[11px] text-[#0e7490] mt-0.5">{demo.note}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Switch Mode & Role Links */}
          <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
            {mode === "login" && role !== "ADMIN" ? (
              <Link
                href={`/signup/${roleSlug}`}
                className="font-semibold text-[#0e7490] hover:underline"
              >
                {locale === "hi" ? "नया खाता बनाएँ" : `Register as ${role.toLowerCase()}`}
              </Link>
            ) : mode === "signup" ? (
              <Link
                href={`/login/${roleSlug}`}
                className="font-semibold text-[#0e7490] hover:underline"
              >
                {locale === "hi" ? "पहले से खाता है? साइन इन करें" : "Already registered? Sign in"}
              </Link>
            ) : (
              <span className="text-slate-500">
                {locale === "hi"
                  ? "प्रशासक स्वयं-पंजीकरण अक्षम है"
                  : "Admin self-signup is disabled"}
              </span>
            )}

            <div className="flex items-center gap-2">
              {role !== "TRAINEE" && (
                <Link href="/login/trainee" className="hover:text-[#0b2545] underline">
                  Trainee
                </Link>
              )}
              {role !== "TRAINER" && (
                <Link href="/login/trainer" className="hover:text-[#0b2545] underline">
                  Trainer
                </Link>
              )}
              {role !== "ADMIN" && (
                <Link href="/login/admin" className="hover:text-[#0b2545] underline">
                  Admin
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
