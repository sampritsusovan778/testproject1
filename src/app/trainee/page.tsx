import Link from "next/link";
import { redirect } from "next/navigation";
import { GraduationCap, ShieldCheck } from "lucide-react";
import { PortalHeader } from "@/components/PortalHeader";
import { PortalFooter } from "@/components/PortalFooter";
import { getSessionUser } from "@/lib/auth";
import { getServerLocale } from "@/lib/i18n-server";

export const dynamic = "force-dynamic";

export default async function TraineePlaceholderPage() {
  const [user, locale] = await Promise.all([getSessionUser(), getServerLocale()]);

  if (!user) redirect("/login/trainee");
  if (user.approvalStatus !== "APPROVED") redirect("/pending-approval");
  if (user.role !== "TRAINEE" && user.role !== "ADMIN") redirect("/trainer");

  return (
    <>
      <PortalHeader locale={locale} user={user} />
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="bg-white border border-[#dbe3ec] rounded-lg shadow-sm p-8 space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded bg-sky-50 border border-sky-200 text-[#0e7490] text-xs font-bold uppercase tracking-wider">
            <GraduationCap className="w-4 h-4" />
            <span>Trainee LMS Portal</span>
          </div>
          <h1 className="text-2xl font-bold text-[#0b2545]">
            Welcome, {user.name}
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            This clean placeholder is reserved for the full Trainee LMS &amp; MediaPipe Edge ML
            proctored player (scheduled outside Milestones A &amp; B). Your database schema,
            enrollments, baseline competency profile, and certificates are already live in Neon
            PostgreSQL.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/verify/IMD-CERT-2026-8421"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#0b2545] text-white text-xs font-semibold"
            >
              <ShieldCheck className="w-4 h-4" />
              Verify Sample Certificate
            </Link>
            <Link
              href="/"
              className="px-4 py-2 rounded-md border border-slate-300 text-[#0b2545] text-xs font-semibold"
            >
              Return to Public Portal
            </Link>
          </div>
        </div>
      </main>
      <PortalFooter locale={locale} />
    </>
  );
}
