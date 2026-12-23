"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  Building2,
  ClipboardCopy,
  GraduationCap,
  KeyRound,
  LogIn,
  Presentation,
  ShieldCheck,
} from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";

type PortalRole = "TRAINEE" | "TRAINER" | "ADMIN";

interface DemoAccount {
  label: string;
  badge: string;
  badgeTone: string;
  email: string;
  password: string;
  outcome: string;
}

const DEMO_ACCOUNTS: Record<PortalRole, DemoAccount[]> = {
  TRAINEE: [
    {
      label: "Approved Trainee · Ananya Mohanty",
      badge: "APPROVED",
      badgeTone: "bg-emerald-500/20 text-emerald-200 border-emerald-400/40",
      email: "trainee@imd.gov.in",
      password: "Trainee@123",
      outcome: "Routes directly to /trainee LMS Workspace",
    },
    {
      label: "Pending Trainee · Rohan Kulkarni",
      badge: "PENDING GATE",
      badgeTone: "bg-amber-500/20 text-amber-200 border-amber-400/40",
      email: "pending.trainee@imd.gov.in",
      password: "Trainee@123",
      outcome: "Tests /pending-approval holding gate",
    },
  ],
  TRAINER: [
    {
      label: "Approved Trainer · Dr. Arvind Kulkarni",
      badge: "APPROVED",
      badgeTone: "bg-emerald-500/20 text-emerald-200 border-emerald-400/40",
      email: "trainer@imd.gov.in",
      password: "Trainer@123",
      outcome: "Routes directly to /trainer Faculty Studio",
    },
    {
      label: "Pending Trainer · Dr. Meera Subramanian",
      badge: "PENDING GATE",
      badgeTone: "bg-amber-500/20 text-amber-200 border-amber-400/40",
      email: "pending.trainer@imd.gov.in",
      password: "Trainer@123",
      outcome: "Tests /pending-approval holding gate",
    },
  ],
  ADMIN: [
    {
      label: "Nodal Admin · Shri Rajeshwar Nair",
      badge: "APPROVED",
      badgeTone: "bg-sky-500/20 text-sky-200 border-sky-400/40",
      email: "admin@imd.gov.in",
      password: "Admin@123",
      outcome: "Routes to /admin Nodal Command",
    },
  ],
};

const ROLE_META: Record<
  PortalRole,
  {
    headerBg: string;
    btnBg: string;
    titleEn: string;
    titleHi: string;
    icon: typeof GraduationCap;
  }
> = {
  TRAINEE: {
    headerBg: "bg-[#0c2d57]",
    btnBg: "bg-[#0c2d57] hover:bg-[#154c8a]",
    titleEn: "Trainee LMS Sign In",
    titleHi: "प्रशिक्षु एलएमएस साइन इन",
    icon: GraduationCap,
  },
  TRAINER: {
    headerBg: "bg-[#ea580c]",
    btnBg: "bg-[#ea580c] hover:bg-[#c2410c]",
    titleEn: "Trainer / Faculty Studio Sign In",
    titleHi: "प्रशिक्षक / संकाय स्टूडियो साइन इन",
    icon: Presentation,
  },
  ADMIN: {
    headerBg: "bg-[#1e293b]",
    btnBg: "bg-[#1e293b] hover:bg-slate-800",
    titleEn: "Admin Nodal Command Sign In",
    titleHi: "प्रशासक नोडल कमांड साइन इन",
    icon: Building2,
  },
};

export function RoleLoginClient({ role }: { role: PortalRole }) {
  const router = useRouter();
  const { locale } = useLanguage();
  const meta = ROLE_META[role];
  const Icon = meta.icon;
  const demos = DEMO_ACCOUNTS[role];

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function doLogin(loginEmail: string, loginPassword: string) {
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
      setError("Network error while signing in.");
    } finally {
      setSubmitting(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void doLogin(email, password);
  }

  return (
    <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="mb-4 flex items-center justify-between text-xs">
        <Link href="/login" className="font-semibold text-[#154c8a] hover:underline">
          ← All Portals (/login)
        </Link>
        <div className="flex items-center gap-3">
          {role !== "TRAINEE" && (
            <Link href="/login/trainee" className="text-slate-600 hover:text-[#0c2d57]">
              Trainee
            </Link>
          )}
          {role !== "TRAINER" && (
            <Link href="/login/trainer" className="text-slate-600 hover:text-[#ea580c]">
              Trainer
            </Link>
          )}
          {role !== "ADMIN" && (
            <Link href="/login/admin" className="text-slate-600 hover:text-[#1e293b]">
              Admin
            </Link>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 rounded-lg overflow-hidden border border-slate-200 shadow-sm bg-white">
        {/* Left: Role-Enforced Sign-In Form */}
        <div className="lg:col-span-7 flex flex-col">
          <div className={`${meta.headerBg} text-white px-6 py-5 flex items-center gap-3`}>
            <div className="w-10 h-10 rounded-md bg-white/15 flex items-center justify-center">
              <Icon className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-white/80">
                Strict Role-Enforced Gateway · {role}
              </p>
              <h1 className="text-xl font-extrabold">
                {locale === "hi" ? meta.titleHi : meta.titleEn}
              </h1>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="p-6 space-y-4 flex-1 flex flex-col justify-between">
            <div className="space-y-4">
              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 p-3 rounded-md bg-red-50 border border-red-200 text-red-800 text-xs font-semibold"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-[#0c2d57] mb-1">
                  {locale === "hi" ? "संस्थागत ईमेल" : "Institutional Email"}
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={`${role.toLowerCase()}@imd.gov.in`}
                  className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-md focus-ring"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0c2d57] mb-1">
                  {locale === "hi" ? "पासवर्ड" : "Password"}
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-md focus-ring"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md text-white text-sm font-bold transition-colors cursor-pointer disabled:opacity-60 ${meta.btnBg}`}
              >
                <span>
                  {submitting
                    ? locale === "hi"
                      ? "सत्यापित किया जा रहा है..."
                      : "Authenticating..."
                    : locale === "hi"
                      ? "साइन इन करें"
                      : `Sign In to ${role} Portal`}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="pt-4 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
              {role !== "ADMIN" ? (
                <Link
                  href={`/signup/${role.toLowerCase()}`}
                  className="font-bold text-[#ea580c] hover:underline"
                >
                  {locale === "hi" ? "नया खाता पंजीकृत करें" : `Register as ${role.toLowerCase()} →`}
                </Link>
              ) : (
                <span className="font-medium text-slate-500">
                  Internal Provisioning Only
                </span>
              )}
              <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                <ShieldCheck className="w-3.5 h-3.5 text-[#15803d]" />
                vs_session HttpOnly
              </span>
            </div>
          </form>
        </div>

        {/* Right: Dark Evaluation Panel (bg-slate-900) */}
        <aside className="lg:col-span-5 bg-slate-900 text-slate-100 p-6 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-orange-300">
              <KeyRound className="w-4 h-4" />
              <span>Evaluation Sandbox Accounts</span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Use <strong>Autofill</strong> to inspect credentials in the form or{" "}
              <strong>Demo Sign In</strong> to authenticate immediately against Neon PostgreSQL.
            </p>

            <div className="space-y-3">
              {demos.map((demo) => (
                <div
                  key={demo.email}
                  className="rounded-md bg-slate-800/80 border border-slate-700 p-4 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-bold text-white leading-snug">{demo.label}</p>
                    <span
                      className={`shrink-0 text-[9px] font-bold uppercase px-1.5 py-0.5 rounded border ${demo.badgeTone}`}
                    >
                      {demo.badge}
                    </span>
                  </div>
                  <div className="text-[11px] font-mono text-slate-300 space-y-0.5">
                    <p>{demo.email}</p>
                    <p className="text-slate-400">Password: {demo.password}</p>
                  </div>
                  <p className="text-[11px] text-sky-300">{demo.outcome}</p>
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => {
                        setEmail(demo.email);
                        setPassword(demo.password);
                        setError(null);
                      }}
                      className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded bg-slate-700 hover:bg-slate-600 text-white text-[11px] font-semibold cursor-pointer disabled:opacity-60"
                    >
                      <ClipboardCopy className="w-3 h-3" />
                      Autofill
                    </button>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => {
                        setEmail(demo.email);
                        setPassword(demo.password);
                        void doLogin(demo.email, demo.password);
                      }}
                      className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded bg-[#ea580c] hover:bg-[#c2410c] text-white text-[11px] font-bold cursor-pointer disabled:opacity-60"
                    >
                      <LogIn className="w-3 h-3" />
                      Demo Sign In
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <p className="text-[11px] text-slate-400 border-t border-slate-800 pt-3">
            Cross-portal sign-ins return HTTP <code className="text-orange-300">403</code> and
            never issue a session cookie.
          </p>
        </aside>
      </div>
    </main>
  );
}
