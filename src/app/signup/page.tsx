import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Building2, GraduationCap, Presentation, ShieldCheck } from "lucide-react";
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

  const portals = [
    {
      role: "TRAINEE",
      href: "/signup/trainee",
      loginHref: "/login/trainee",
      title: dict.roles.traineeTitle,
      desc: dict.roles.traineeDesc,
      cta: locale === "hi" ? "प्रशिक्षु पंजीकरण" : "Register as Trainee",
      icon: GraduationCap,
    },
    {
      role: "TRAINER",
      href: "/signup/trainer",
      loginHref: "/login/trainer",
      title: dict.roles.trainerTitle,
      desc: dict.roles.trainerDesc,
      cta: locale === "hi" ? "प्रशिक्षक पंजीकरण" : "Register as Trainer",
      icon: Presentation,
    },
    {
      role: "ADMIN",
      href: "/signup/admin",
      loginHref: "/login/admin",
      title: dict.roles.adminTitle,
      desc: dict.roles.adminDesc,
      cta: locale === "hi" ? "प्रशासक पंजीकरण" : "Register as Admin",
      icon: Building2,
    },
  ];

  return (
    <>
      <PortalHeader locale={locale} user={null} />
      <main id="main-content" className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="mb-10 text-center max-w-2xl mx-auto space-y-2.5">
          <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-ink">
            {locale === "hi"
              ? "नया VidyaSathi खाता पंजीकृत करें"
              : "Register a VidyaSathi Account"}
          </h1>
          <p className="text-sm text-ink-secondary">
            {locale === "hi"
              ? "सभी नए खाते (प्रशिक्षु, प्रशिक्षक और प्रशासक) नोडल प्रशासक अनुमोदन तक लंबित (PENDING) रहते हैं।"
              : "All new Trainee, Trainer, and Admin accounts start as PENDING until verified by an approved MoES/IMD Nodal Administrator."}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {portals.map((p) => {
            const Icon = p.icon;
            return (
              <div
                key={p.role}
                className="card-surface card-interactive rounded-md border-t-2 border-t-gold p-6 flex flex-col justify-between"
              >
                <div>
                  <div className="w-10 h-10 rounded-md bg-accent-soft border border-status-ok-border text-accent flex items-center justify-center mb-4">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h2 className="font-editorial text-xl font-semibold text-ink">{p.title}</h2>
                  <p className="text-sm text-ink-secondary leading-relaxed mt-2">{p.desc}</p>
                </div>
                <div className="mt-6 pt-4 border-t border-edge space-y-2.5">
                  <Link
                    href={p.href}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-accent hover:bg-accent-hover text-accent-fg text-sm font-semibold"
                  >
                    <span>{p.cta}</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link
                    href={p.loginHref}
                    className="block text-center text-xs font-semibold text-accent hover:underline"
                  >
                    {locale === "hi" ? "पहले से खाता है? साइन इन करें" : "Already registered? Sign in"}
                  </Link>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-6 card-surface rounded-md p-4 flex items-center gap-2.5 text-sm text-ink-secondary">
          <ShieldCheck className="w-4 h-4 text-gold shrink-0" />
          <span>
            {locale === "hi"
              ? "सुरक्षा नीति: नए प्रशासक खाते केवल किसी मौजूदा स्वीकृत नोडल प्रशासक की अनुमति के बाद ही /admin तक पहुँच सकते हैं।"
              : "Governance gate: Newly registered Admin accounts remain locked at /pending-approval until an existing approved Admin activates them."}
          </span>
        </div>
      </main>
      <PortalFooter locale={locale} />
    </>
  );
}
