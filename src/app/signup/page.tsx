import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Building2, GraduationCap, Presentation, ShieldAlert } from "lucide-react";
import { PortalHeader } from "@/components/PortalHeader";
import { PortalFooter } from "@/components/PortalFooter";
import { getSessionUser, workspacePathForRole } from "@/lib/auth";
import { getServerLocale } from "@/lib/i18n-server";
import { DICT } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function SignupGatewayPage() {
  const [user, locale] = await Promise.all([getSessionUser(), getServerLocale()]);

  if (user) {
    redirect(
      user.approvalStatus === "APPROVED"
        ? workspacePathForRole(user.role)
        : "/pending-approval"
    );
  }

  const dict = DICT[locale];

  return (
    <>
      <PortalHeader locale={locale} user={null} />
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="mb-8 text-center max-w-2xl mx-auto space-y-2">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0b2545]">
            {locale === "hi"
              ? "नया VidyaSathi खाता पंजीकृत करें"
              : "Register a VidyaSathi Account"}
          </h1>
          <p className="text-sm text-slate-600">
            {locale === "hi"
              ? "सभी नए प्रशिक्षु और प्रशिक्षक खाते नोडल प्रशासक अनुमोदन तक लंबित (PENDING) रहते हैं।"
              : "All new Trainee and Trainer accounts start as PENDING until verified by the MoES/IMD Nodal Administrator."}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="bg-white border border-[#dbe3ec] border-t-4 border-t-[#0e7490] rounded-lg p-6 shadow-xs flex flex-col justify-between">
            <div>
              <div className="w-10 h-10 rounded-md bg-sky-100 text-[#0e7490] flex items-center justify-center mb-4">
                <GraduationCap className="w-5 h-5" />
              </div>
              <h2 className="text-lg font-bold text-[#0b2545]">{dict.roles.traineeTitle}</h2>
              <p className="text-xs text-slate-600 leading-relaxed mt-2">{dict.roles.traineeDesc}</p>
            </div>
            <div className="mt-6 pt-4 border-t border-slate-100 space-y-2">
              <Link
                href="/signup/trainee"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-md bg-[#0b2545] hover:bg-[#133c6b] text-white text-xs font-semibold"
              >
                <span>{locale === "hi" ? "प्रशिक्षु पंजीकरण" : "Register as Trainee"}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link
                href="/login/trainee"
                className="block text-center text-xs font-semibold text-[#0e7490] hover:underline"
              >
                {locale === "hi" ? "पहले से खाता है? साइन इन करें" : "Already registered? Sign in"}
              </Link>
            </div>
          </div>

          <div className="bg-white border border-[#dbe3ec] border-t-4 border-t-[#138808] rounded-lg p-6 shadow-xs flex flex-col justify-between">
            <div>
              <div className="w-10 h-10 rounded-md bg-emerald-100 text-emerald-800 flex items-center justify-center mb-4">
                <Presentation className="w-5 h-5" />
              </div>
              <h2 className="text-lg font-bold text-[#0b2545]">{dict.roles.trainerTitle}</h2>
              <p className="text-xs text-slate-600 leading-relaxed mt-2">{dict.roles.trainerDesc}</p>
            </div>
            <div className="mt-6 pt-4 border-t border-slate-100 space-y-2">
              <Link
                href="/signup/trainer"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-md bg-[#0e7490] hover:bg-[#0891b2] text-white text-xs font-semibold"
              >
                <span>{locale === "hi" ? "प्रशिक्षक पंजीकरण" : "Register as Trainer"}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link
                href="/login/trainer"
                className="block text-center text-xs font-semibold text-[#0e7490] hover:underline"
              >
                {locale === "hi" ? "पहले से खाता है? साइन इन करें" : "Already registered? Sign in"}
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-6 bg-slate-50 border border-slate-200 rounded-lg p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs text-slate-700">
            <ShieldAlert className="w-4 h-4 text-[#0b2545] shrink-0" />
            <span>
              <strong>{dict.roles.adminTitle}:</strong> {dict.roles.adminNoSignup}.
            </span>
          </div>
          <Link
            href="/login/admin"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0b2545] hover:underline"
          >
            <Building2 className="w-3.5 h-3.5" />
            <span>Admin Sign In</span>
          </Link>
        </div>
      </main>
      <PortalFooter locale={locale} />
    </>
  );
}
