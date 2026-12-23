import Link from "next/link";
import { notFound } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { PortalHeader } from "@/components/PortalHeader";
import { PortalFooter } from "@/components/PortalFooter";
import { AuthFormClient } from "@/components/AuthFormClient";
import { getSessionUser } from "@/lib/auth";
import { getServerLocale } from "@/lib/i18n-server";

export const dynamic = "force-dynamic";

export default async function SignupRolePage({
  params,
}: {
  params: Promise<{ role: string }>;
}) {
  const { role } = await params;
  const normalized = role.toLowerCase();
  const [user, locale] = await Promise.all([getSessionUser(), getServerLocale()]);

  if (normalized === "admin") {
    return (
      <>
        <PortalHeader locale={locale} user={user} />
        <main className="flex-1 flex items-center justify-center px-4 py-12">
          <div className="max-w-md w-full bg-white border border-red-200 rounded-lg p-6 text-center space-y-3 shadow-sm">
            <ShieldAlert className="w-10 h-10 text-red-700 mx-auto" />
            <h1 className="text-lg font-bold text-[#0b2545]">
              Admin Self-Registration Disabled
            </h1>
            <p className="text-xs text-slate-600 leading-relaxed">
              MoES/IMD Nodal Administrator accounts are provisioned strictly by authorized IT
              governance teams and cannot be created through public registration.
            </p>
            <div className="pt-2 flex justify-center gap-3">
              <Link
                href="/login/admin"
                className="px-4 py-2 rounded-md bg-[#0b2545] text-white text-xs font-semibold"
              >
                Admin Sign In
              </Link>
              <Link
                href="/"
                className="px-4 py-2 rounded-md border border-slate-300 text-[#0b2545] text-xs font-semibold"
              >
                Home
              </Link>
            </div>
          </div>
        </main>
        <PortalFooter locale={locale} />
      </>
    );
  }

  if (normalized !== "trainee" && normalized !== "trainer") {
    notFound();
  }

  const mappedRole = normalized === "trainer" ? "TRAINER" : "TRAINEE";

  return (
    <>
      <PortalHeader locale={locale} user={user} />
      <AuthFormClient mode="signup" role={mappedRole} locale={locale} />
      <PortalFooter locale={locale} />
    </>
  );
}
