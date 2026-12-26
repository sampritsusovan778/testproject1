"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  KeyRound,
  Presentation,
  ShieldCheck,
} from "lucide-react";
import { FormField } from "@/components/ui/FormField";
import { StatusBadge } from "@/components/ui/StatusBadge";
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
      note: "Bhubaneswar MC · Cert holder",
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
  const [showPassword, setShowPassword] = useState(false);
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

  const RoleIcon =
    role === "TRAINER" ? Presentation : role === "ADMIN" ? Building2 : GraduationCap;

  const roleHighlights =
    role === "TRAINER"
      ? [
          "Author bilingual courses & multi-format modules",
          "Shared 25 MB faculty library with in-app viewer",
          "Timed proctored MCQs & integrity audit resets",
        ]
      : role === "ADMIN"
        ? [
            "Approve & govern Trainer and Trainee accounts",
            "Competency Mapping with ranked trainer scoring",
            "Division readiness heatmap & certificate revocation",
          ]
        : [
            "Competency baseline diagnostic & gap analysis",
            "Structured courses with progress tracking",
            "Client-side proctored exams & QR certificates",
          ];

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
  const switchRoles: PortalRole[] = ["TRAINEE", "TRAINER", "ADMIN"];

  return (
    <main id="main-content" className="flex-1 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-12 card-surface rounded-md overflow-hidden">
        {/* Left Editorial Context Panel */}
        <div className="md:col-span-5 hero-panel p-8 flex flex-col justify-between gap-6 border-0 border-r border-edge-strong">
          <div className="space-y-5">
            <div className="w-11 h-11 rounded-md bg-white/10 border border-[#c9a44c]/40 flex items-center justify-center">
              <RoleIcon className="w-5 h-5 text-[#c9a44c]" />
            </div>
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-[#c9a44c]">
                <ShieldCheck className="w-3.5 h-3.5" />
                {role} PORTAL
              </span>
              <h1 className="font-editorial text-2xl font-semibold mt-1.5 leading-snug text-[#eceae3]">
                {locale === "hi" ? titleMap[role].hi : titleMap[role].en}
              </h1>
              <p className="text-sm text-[#b7beb8] mt-2 leading-relaxed">
                {mode === "login"
                  ? locale === "hi"
                    ? "भूमिका-आधारित प्रमाणन सर्वर स्तर पर HttpOnly कुकी से सत्यापित होता है।"
                    : "Role separation is enforced server-side with signed HttpOnly session cookies."
                  : locale === "hi"
                    ? "नए खाते नोडल प्रशासक के अनुमोदन तक लंबित (PENDING) रहते हैं।"
                    : "New accounts start as PENDING until verified by the Nodal Administrator."}
              </p>
            </div>

            <ul className="space-y-3 pt-2">
              {roleHighlights.map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-xs text-[#eceae3]/90">
                  <CheckCircle2 className="w-4 h-4 text-[#2fa877] shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="pt-4 border-t border-white/15 flex items-center justify-between text-xs text-[#b7beb8]">
            <span>MoES · IMD</span>
            <Link href="/" className="text-[#c9a44c] hover:underline">
              {locale === "hi" ? "← मुख्य पृष्ठ" : "← Home"}
            </Link>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="md:col-span-7 p-6 sm:p-8 space-y-5 bg-surface">
          <div className="flex items-center border-b border-edge gap-1" role="tablist" aria-label="Switch portal role">
            {switchRoles.map((r) => {
              const active = r === role;
              return (
                <Link
                  key={r}
                  href={`/${mode}/${r.toLowerCase()}`}
                  role="tab"
                  aria-selected={active}
                  className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors ${
                    active
                      ? "border-accent text-accent"
                      : "border-transparent text-ink-muted hover:text-ink"
                  }`}
                >
                  {r.charAt(0) + r.slice(1).toLowerCase()}
                </Link>
              );
            })}
          </div>

          <h2 className="font-editorial text-2xl font-semibold text-ink">
            {mode === "login"
              ? locale === "hi"
                ? "अपने खाते में साइन इन करें"
                : "Sign in to your account"
              : locale === "hi"
                ? "पंजीकरण विवरण दर्ज करें"
                : "Create institutional account"}
          </h2>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3 rounded-md bg-status-err-bg border border-status-err-border text-status-err-fg text-sm font-medium"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "signup" && (
              <>
                <FormField label={locale === "hi" ? "पूरा नाम" : "Full Name"} htmlFor="auth-name" required>
                  <input
                    id="auth-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Dr. Kavita Sharma"
                    className="w-full px-3.5 py-2.5 text-sm bg-canvas border border-edge-strong rounded-md text-ink"
                  />
                </FormField>
                <FormField
                  label={locale === "hi" ? "IMD प्रभाग / केंद्र" : "IMD Division / Meteorological Centre"}
                  htmlFor="auth-division"
                  required
                >
                  <input
                    id="auth-division"
                    type="text"
                    required
                    value={division}
                    onChange={(e) => setDivision(e.target.value)}
                    placeholder="e.g., Regional Meteorological Centre, Mumbai"
                    className="w-full px-3.5 py-2.5 text-sm bg-canvas border border-edge-strong rounded-md text-ink"
                  />
                </FormField>
              </>
            )}

            <FormField label={locale === "hi" ? "संस्थागत ईमेल" : "Institutional Email"} htmlFor="auth-email" required>
              <input
                id="auth-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={`${roleSlug}@imd.gov.in`}
                className="w-full px-3.5 py-2.5 text-sm bg-canvas border border-edge-strong rounded-md text-ink"
              />
            </FormField>

            <FormField
              label={locale === "hi" ? "पासवर्ड" : "Password"}
              htmlFor="auth-password"
              required
              hint={mode === "signup" ? "Minimum 8 characters required." : undefined}
            >
              <div className="relative">
                <input
                  id="auth-password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={mode === "signup" ? 8 : 6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-3.5 pr-10 py-2.5 text-sm bg-canvas border border-edge-strong rounded-md text-ink"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="p-1.5 text-ink-muted hover:text-ink absolute right-1.5 top-1/2 -translate-y-1/2 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </FormField>

            {mode === "signup" && role === "TRAINEE" && (
              <FormField label={locale === "hi" ? "पदनाम" : "Designation"} htmlFor="auth-desig">
                <input
                  id="auth-desig"
                  type="text"
                  value={designation}
                  onChange={(e) => setDesignation(e.target.value)}
                  placeholder="e.g., Scientific Assistant (Grade-I)"
                  className="w-full px-3.5 py-2.5 text-sm bg-canvas border border-edge-strong rounded-md text-ink"
                />
              </FormField>
            )}

            {mode === "signup" && role === "TRAINER" && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <FormField label={locale === "hi" ? "योग्यताएँ" : "Qualifications"} htmlFor="auth-qual">
                    <input
                      id="auth-qual"
                      type="text"
                      value={qualifications}
                      onChange={(e) => setQualifications(e.target.value)}
                      placeholder="e.g., Ph.D. Atmospheric Science"
                      className="w-full px-3.5 py-2.5 text-sm bg-canvas border border-edge-strong rounded-md text-ink"
                    />
                  </FormField>
                </div>
                <FormField label={locale === "hi" ? "अनुभव (वर्ष)" : "Exp. (Years)"} htmlFor="auth-exp">
                  <input
                    id="auth-exp"
                    type="number"
                    min={0}
                    max={60}
                    value={experienceYears}
                    onChange={(e) => setExperienceYears(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-canvas border border-edge-strong rounded-md text-ink tabular-nums"
                  />
                </FormField>
              </div>
            )}

            {mode === "signup" && role === "ADMIN" && (
              <div className="flex items-start gap-2.5 p-3 rounded-md bg-status-warn-bg border border-status-warn-border text-status-warn-fg text-xs leading-relaxed">
                <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  {locale === "hi"
                    ? "नए प्रशासक खाते लंबित (PENDING) स्थिति में बनते हैं। /admin तक पहुँच के लिए किसी स्वीकृत नोडल प्रशासक की अनुमति आवश्यक है।"
                    : "New Admin accounts start as PENDING. An existing approved Nodal Administrator must approve your request before /admin access is unlocked."}
                </span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-accent hover:bg-accent-hover text-accent-fg text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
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

          {mode === "login" && (
            <div className="pt-4 border-t border-edge space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-ink">
                  <KeyRound className="w-3.5 h-3.5 text-gold" />
                  <span>
                    {locale === "hi" ? "त्वरित डेमो क्रेडेंशियल" : "1-Click Demo Credentials"}
                  </span>
                </div>
                <StatusBadge status="GOLD" label="Demo Prototype" dot={false} />
              </div>
              <div className="grid grid-cols-1 gap-2">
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
                    className="card-interactive w-full text-left p-3 rounded-md border border-edge bg-canvas cursor-pointer disabled:opacity-60"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-ink">{demo.label}</span>
                      <span className="text-xs font-semibold text-accent shrink-0">Use →</span>
                    </div>
                    <p className="text-xs text-ink-secondary mt-0.5 font-mono">{demo.email}</p>
                    <p className="text-xs text-ink-muted mt-0.5">{demo.note}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="pt-3 border-t border-edge flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
            {mode === "login" ? (
              <Link
                href={`/signup/${roleSlug}`}
                className="font-semibold text-accent hover:underline"
              >
                {locale === "hi" ? "नया खाता बनाएँ" : `Register as ${role.toLowerCase()}`}
              </Link>
            ) : (
              <Link
                href={`/login/${roleSlug}`}
                className="font-semibold text-accent hover:underline"
              >
                {locale === "hi" ? "पहले से खाता है? साइन इन करें" : "Already registered? Sign in"}
              </Link>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
