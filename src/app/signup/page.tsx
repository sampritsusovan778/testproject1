import Link from "next/link";
import { ArrowRight, Building2, GraduationCap, Lock, Presentation, ShieldCheck } from "lucide-react";
import { getServerLocale } from "@/lib/i18n-server";

export const dynamic = "force-dynamic";

export default async function SignupHubPage() {
  const locale = await getServerLocale();

  return (
    <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="space-y-2 max-w-2xl">
        <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#ea580c]">
          <ShieldCheck className="w-4 h-4 text-[#15803d]" />
          <span>Approval-Gated Onboarding</span>
        </div>
        <h1 className="text-3xl font-extrabold text-[#0c2d57]">
          {locale === "hi"
            ? "नया खाता पंजीकरण (भूमिका चुनें)"
            : "Register for VidyaSathi Access"}
        </h1>
        <p className="text-sm text-slate-600">
          {locale === "hi"
            ? "सभी नए प्रशिक्षु और प्रशिक्षक खाते नोडल प्रशासक के अनुमोदन तक लंबित रहते हैं।"
            : "All self-registered Trainee and Trainer accounts are created in PENDING status and require MoES/IMD Nodal Admin approval before workspace activation."}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Trainee Card */}
        <div className="bg-white border-2 border-[#0c2d57] rounded-lg shadow-xs overflow-hidden flex flex-col justify-between">
          <div>
            <div className="bg-[#0c2d57] text-white px-5 py-4 flex items-center justify-between">
              <GraduationCap className="w-6 h-6" />
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-white/15">
                Trainee
              </span>
            </div>
            <div className="p-5 space-y-2">
              <h2 className="text-lg font-extrabold text-[#0c2d57]">
                {locale === "hi" ? "प्रशिक्षु पंजीकरण" : "Trainee Registration"}
              </h2>
              <p className="text-xs text-slate-600 leading-relaxed">
                For IMD Scientific Assistants, Meteorologists, and Officer Trainees joining
                competency programs and earning QR credentials.
              </p>
            </div>
          </div>
          <div className="p-5 pt-0">
            <Link
              href="/signup/trainee"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-[#0c2d57] hover:bg-[#154c8a] text-white text-xs font-bold transition-colors"
            >
              <span>Register as Trainee</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        {/* Trainer Card */}
        <div className="bg-white border-2 border-[#ea580c] rounded-lg shadow-xs overflow-hidden flex flex-col justify-between">
          <div>
            <div className="bg-[#ea580c] text-white px-5 py-4 flex items-center justify-between">
              <Presentation className="w-6 h-6" />
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-white/15">
                Faculty / SME
              </span>
            </div>
            <div className="p-5 space-y-2">
              <h2 className="text-lg font-extrabold text-[#0c2d57]">
                {locale === "hi" ? "प्रशिक्षक पंजीकरण" : "Trainer / Faculty Registration"}
              </h2>
              <p className="text-xs text-slate-600 leading-relaxed">
                For IMD Subject Matter Experts authoring bilingual courses, uploading shared
                study assets, and evaluating cohort mastery.
              </p>
            </div>
          </div>
          <div className="p-5 pt-0">
            <Link
              href="/signup/trainer"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-[#ea580c] hover:bg-[#c2410c] text-white text-xs font-bold transition-colors"
            >
              <span>Register as Trainer</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        {/* Admin Locked Card */}
        <div className="bg-slate-50 border-2 border-[#1e293b] rounded-lg shadow-xs overflow-hidden flex flex-col justify-between">
          <div>
            <div className="bg-[#1e293b] text-white px-5 py-4 flex items-center justify-between">
              <Building2 className="w-6 h-6" />
              <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-red-500/20 border border-red-400/40 text-red-200">
                <Lock className="w-3 h-3" /> Locked
              </span>
            </div>
            <div className="p-5 space-y-2">
              <h2 className="text-lg font-extrabold text-[#0c2d57]">
                {locale === "hi" ? "प्रशासक खाता" : "Admin Nodal Command"}
              </h2>
              <p className="text-xs font-bold text-red-700">Internal Provisioning Only</p>
              <p className="text-xs text-slate-600 leading-relaxed">
                Public Admin self-registration is permanently disabled (HTTP 403). Nodal
                Administrator accounts are provisioned strictly by MoES IT Governance.
              </p>
            </div>
          </div>
          <div className="p-5 pt-0">
            <Link
              href="/login/admin"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md border border-[#1e293b] text-[#1e293b] hover:bg-slate-200 text-xs font-bold transition-colors"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Admin Sign In Only</span>
            </Link>
          </div>
        </div>
      </div>

      <p className="text-xs text-slate-600 pt-2 border-t border-slate-200">
        Already registered?{" "}
        <Link href="/login" className="font-bold text-[#154c8a] hover:underline">
          Open Sign In Hub (/login)
        </Link>
      </p>
    </main>
  );
}
