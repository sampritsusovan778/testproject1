import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Building2, GraduationCap, Presentation, ShieldCheck } from "lucide-react";
import { PortalHeader } from "@/components/PortalHeader";
import { PortalFooter } from "@/components/PortalFooter";
import { getSessionUser, workspacePathForRole } from "@/lib/auth";
import { getServerLocale } from "@/lib/i18n-server";
import { DICT } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function LoginGatewayPage() {
  const [user, locale] = await Promise.all([getSessionUser(), getServerLocale()]);

  if (user) {
    redirect(
      user.approvalStatus === "APPROVED"
        ? workspacePathForRole(user.role)
        : "/pending-approval"
    );
  }

  const dict = DICT[locale];

  const portals = [
    {
      role: "TRAINEE",
      href: "/login/trainee",
      signupHref: "/signup/trainee",
      title: dict.roles.traineeTitle,
      desc: dict.roles.traineeDesc,
      icon: GraduationCap,
      accent: "border-t-[#0e7490]",
      btn: "bg-[#0b2545] hover:bg-[#133c6b] text-white",
      badge: "LMS",
    },
    {
      role: "TRAINER",
      href: "/login/trainer",
      signupHref: "/signup/trainer",
      title: dict.roles.trainerTitle,
      desc: dict.roles.trainerDesc,
      icon: Presentation,
      accent: "border-t-[#138808]",
      btn: "bg-[#0e7490] hover:bg-[#0891b2] text-white",
      badge: "FACULTY",
    },
    {
      role: "ADMIN",
      href: "/login/admin",
      signupHref: null,
      title: dict.roles.adminTitle,
      desc: dict.roles.adminDesc,
      icon: Building2,
      accent: "border-t-[#ff9933]",
      btn: "bg-[#0b2545] hover:bg-[#133c6b] text-white",
      badge: "NODAL",
    },
  ];

  return (
    <>
      <PortalHeader locale={locale} user={null} />
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="mb-8 text-center max-w-2xl mx-auto space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded bg-[#e0f2fe] text-[#0e7490] text-xs font-bold uppercase tracking-wider">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>{locale === "hi" ? "भूमिका-आधारित प्रवेश द्वार" : "Role-Separated Sign In"}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0b2545]">
            {locale === "hi"
              ? "अपना VidyaSathi पोर्टल चुनें"
              : "Select Your VidyaSathi Portal"}
          </h1>
          <p className="text-sm text-slate-600">
            {dict.roles.subhead}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {portals.map((p) => {
            const Icon = p.icon;
            return (
              <div
                key={p.role}
                className={`bg-white border border-[#dbe3ec] border-t-4 ${p.accent} rounded-lg p-6 shadow-xs flex flex-col justify-between`}
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-10 h-10 rounded-md bg-slate-100 text-[#0b2545] flex items-center justify-center">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                      {p.badge}
                    </span>
                  </div>
                  <h2 className="text-base font-bold text-[#0b2545]">{p.title}</h2>
                  <p className="text-xs text-slate-600 leading-relaxed mt-2">{p.desc}</p>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-100 space-y-2">
                  <Link
                    href={p.href}
                    className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-md text-xs font-semibold transition-colors ${p.btn}`}
                  >
                    <span>{dict.roles.signInAction}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                  {p.signupHref ? (
                    <Link
                      href={p.signupHref}
                      className="block w-full text-center px-4 py-2 rounded-md border border-slate-300 text-[#0b2545] hover:bg-slate-50 text-xs font-semibold transition-colors"
                    >
                      {dict.roles.registerAction}
                    </Link>
                  ) : (
                    <p className="text-[11px] text-center text-slate-500 pt-1">
                      {dict.roles.adminNoSignup}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-8 text-center">
          <Link href="/" className="text-xs font-semibold text-[#0e7490] hover:underline">
            {locale === "hi" ? "← मुख्य पृष्ठ पर लौटें" : "← Back to Public Portal"}
          </Link>
        </div>
      </main>
      <PortalFooter locale={locale} />
    </>
  );
}
