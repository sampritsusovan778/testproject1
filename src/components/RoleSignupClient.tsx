"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  GraduationCap,
  Plus,
  Presentation,
  ShieldCheck,
  X,
} from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";

const IMD_DIVISIONS = [
  "NWFC HQ, New Delhi",
  "Doppler Weather Radar & Cyclone Warning, New Delhi",
  "Regional Meteorological Centre, Chennai",
  "Regional Meteorological Centre, Mumbai",
  "Regional Meteorological Centre, Kolkata",
  "Regional Meteorological Centre, Guwahati",
  "Regional Meteorological Centre, Nagpur",
  "Meteorological Centre, Bhubaneswar",
  "Climate Research & Services, Pune",
];

interface RoleSignupClientProps {
  role: "TRAINEE" | "TRAINER";
}

export function RoleSignupClient({ role }: RoleSignupClientProps) {
  const router = useRouter();
  const { locale } = useLanguage();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [division, setDivision] = useState(IMD_DIVISIONS[0]);
  const [cadre, setCadre] = useState(
    role === "TRAINEE" ? "Scientific Assistant Cadre" : "Scientist Cadre"
  );
  const [designation, setDesignation] = useState("");
  const [qualifications, setQualifications] = useState("");
  const [experienceYears, setExperienceYears] = useState("5");
  const [bio, setBio] = useState("");
  const [tagInput, setTagInput] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const isTrainer = role === "TRAINER";
  const headerBg = isTrainer ? "bg-[#ea580c]" : "bg-[#0c2d57]";
  const btnBg = isTrainer
    ? "bg-[#ea580c] hover:bg-[#c2410c]"
    : "bg-[#0c2d57] hover:bg-[#154c8a]";
  const Icon = isTrainer ? Presentation : GraduationCap;

  function addTag() {
    const clean = tagInput.trim().replace(/\s+/g, " ");
    if (!clean) return;
    if (!tags.some((t) => t.toLowerCase() === clean.toLowerCase())) {
      setTags((prev) => [...prev, clean]);
    }
    setTagInput("");
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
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
          cadre,
          designation: role === "TRAINEE" ? designation : undefined,
          qualifications,
          experienceYears: isTrainer ? Number(experienceYears) || 0 : undefined,
          bio: isTrainer ? bio : undefined,
          subjectExpertiseTags: isTrainer ? tags : undefined,
          skillsTags: role === "TRAINEE" ? tags : undefined,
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
      setError("Network error while registering.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="mb-4 flex items-center justify-between text-xs">
        <Link href="/signup" className="font-semibold text-[#154c8a] hover:underline">
          ← All Registration Options (/signup)
        </Link>
        <Link
          href={`/login/${role.toLowerCase()}`}
          className="font-semibold text-slate-600 hover:text-[#0c2d57]"
        >
          Already registered? Sign In
        </Link>
      </div>

      <div className="bg-white border border-slate-200 rounded-lg shadow-sm overflow-hidden">
        <div className={`${headerBg} text-white px-6 py-5 flex items-center gap-3`}>
          <div className="w-10 h-10 rounded-md bg-white/15 flex items-center justify-center">
            <Icon className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-white/80">
              Approval-Gated Onboarding · {role}
            </p>
            <h1 className="text-xl font-extrabold">
              {isTrainer
                ? locale === "hi"
                  ? "प्रशिक्षक / संकाय पंजीकरण"
                  : "Trainer / Faculty Registration"
                : locale === "hi"
                  ? "प्रशिक्षु पंजीकरण"
                  : "Trainee Registration"}
            </h1>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3 rounded-md bg-red-50 border border-red-200 text-red-800 text-xs font-semibold"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#0c2d57] mb-1">
                Full Name *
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
              <label className="block text-xs font-bold text-[#0c2d57] mb-1">
                Institutional Email *
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@imd.gov.in"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus-ring"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#0c2d57] mb-1">
                Password (min 8 chars) *
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus-ring"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#0c2d57] mb-1">
                IMD Division / Meteorological Centre *
              </label>
              <select
                value={division}
                onChange={(e) => setDivision(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus-ring"
              >
                {IMD_DIVISIONS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#0c2d57] mb-1">
                Cadre
              </label>
              <input
                type="text"
                value={cadre}
                onChange={(e) => setCadre(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus-ring"
              />
            </div>
            {isTrainer ? (
              <div>
                <label className="block text-xs font-bold text-[#0c2d57] mb-1">
                  Experience (Years)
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
            ) : (
              <div>
                <label className="block text-xs font-bold text-[#0c2d57] mb-1">
                  Designation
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
          </div>

          <div>
            <label className="block text-xs font-bold text-[#0c2d57] mb-1">
              Qualifications
            </label>
            <input
              type="text"
              value={qualifications}
              onChange={(e) => setQualifications(e.target.value)}
              placeholder="e.g., M.Sc. Meteorology / Ph.D. Atmospheric Science"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus-ring"
            />
          </div>

          {isTrainer && (
            <div>
              <label className="block text-xs font-bold text-[#0c2d57] mb-1">
                Faculty Bio
              </label>
              <textarea
                rows={2}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Brief operational & teaching background..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus-ring"
              />
            </div>
          )}

          {/* Role-Adaptive Tag Chip Input */}
          <div>
            <label className="block text-xs font-bold text-[#0c2d57] mb-1.5">
              {isTrainer ? "Subject Expertise Tags" : "Meteorological Skills / Interests"}
            </label>
            <div className="flex flex-wrap gap-1.5 p-2.5 rounded-md border border-slate-300 bg-slate-50 min-h-[42px]">
              {tags.length === 0 && (
                <span className="text-xs text-slate-400">
                  Add tags below (e.g., Doppler Radar, NWP, Cyclone Warning)
                </span>
              )}
              {tags.map((t) => (
                <span
                  key={t}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#0c2d57] text-white text-xs font-medium"
                >
                  {t}
                  <button
                    type="button"
                    onClick={() => setTags((prev) => prev.filter((x) => x !== t))}
                    className="hover:text-orange-300 cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
            <div className="flex gap-2 mt-2">
              <input
                type="text"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addTag();
                  }
                }}
                placeholder="Type tag and click Add..."
                className="flex-1 px-3 py-1.5 text-xs border border-slate-300 rounded-md focus-ring"
              />
              <button
                type="button"
                onClick={addTag}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-slate-200 hover:bg-slate-300 text-[#0c2d57] text-xs font-semibold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add
              </button>
            </div>
          </div>

          <div className="p-3 rounded-md bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 shrink-0 text-[#15803d]" />
            <span>
              New accounts start as <strong>PENDING</strong> and route to{" "}
              <code>/pending-approval</code> until approved by the Nodal Admin.
            </span>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md text-white text-sm font-bold transition-colors cursor-pointer disabled:opacity-60 ${btnBg}`}
          >
            <span>{submitting ? "Submitting..." : "Submit Registration"}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      </div>
    </main>
  );
}
