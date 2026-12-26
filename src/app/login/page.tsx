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
      badge: "LMS",
    },
    {
      role: "TRAINER",
      href: "/login/trainer",
      signupHref: "/signup/trainer",
      title: dict.roles.trainerTitle,
      desc: dict.roles.trainerDesc,
      icon: Presentation,
      badge: "FACULTY",
    },
    {
      role: "ADMIN",
      href: "/login/admin",
      signupHref: "/signup/admin",
      title: dict.roles.adminTitle,
      desc: dict.roles.adminDesc,
      icon: Building2,
      badge: "NODAL",
    },
  ];

  return (
    <>
      <PortalHeader locale={locale} user={null} />
      <main id="main-content" className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="mb-10 text-center max-w-2xl mx-auto space-y-2.5">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-sm bg-gold-soft border border-gold-border text-gold text-xs font-semibold uppercase tracking-wider">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>{locale === "hi" ? "भूमिका-आधारित प्रवेश द्वार" : "Role-Separated Sign In"}</span>
          </div>
          <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-ink">
            {locale === "hi"
              ? "अपना VidyaSathi पोर्टल चुनें"
              : "Select Your VidyaSathi Portal"}
          </h1>
          <p className="text-sm text-ink-secondary">{dict.roles.subhead}</p>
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
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-10 h-10 rounded-md bg-accent-soft border border-status-ok-border text-accent flex items-center justify-center">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-[11px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-sm bg-elevated text-ink-secondary border border-edge">
                      {p.badge}
                    </span>
                  </div>
                  <h2 className="font-editorial text-xl font-semibold text-ink">{p.title}</h2>
                  <p className="text-sm text-ink-secondary leading-relaxed mt-2">{p.desc}</p>
                </div>

                <div className="mt-6 pt-4 border-t border-edge space-y-2">
                  <Link
                    href={p.href}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-accent hover:bg-accent-hover text-accent-fg text-sm font-semibold"
                  >
                    <span>{dict.roles.signInAction}</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link
                    href={p.signupHref}
                    className="block w-full text-center px-4 py-2 rounded-md border border-edge-strong text-ink hover:bg-elevated text-xs font-semibold"
                  >
                    {dict.roles.registerAction}
                  </Link>
                  {p.role === "ADMIN" && (
                    <p className="text-[11px] text-center text-ink-muted pt-0.5">
                      {dict.roles.adminNoSignup}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </main>
      <PortalFooter locale={locale} />
    </>
  );
}
