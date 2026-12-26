import { notFound } from "next/navigation";
import { PortalHeader } from "@/components/PortalHeader";
import { PortalFooter } from "@/components/PortalFooter";
import { AuthFormClient } from "@/components/AuthFormClient";
import { getSessionUser } from "@/lib/auth";
import { getServerLocale } from "@/lib/i18n-server";

export const dynamic = "force-dynamic";

const ROLE_PARAM_MAP = {
  trainee: "TRAINEE",
  trainer: "TRAINER",
  admin: "ADMIN",
} as const;

export default async function SignupRolePage({
  params,
}: {
  params: Promise<{ role: string }>;
}) {
  const { role } = await params;
  const normalized = role.toLowerCase() as keyof typeof ROLE_PARAM_MAP;
  const mappedRole = ROLE_PARAM_MAP[normalized];
  if (!mappedRole) notFound();

  const [user, locale] = await Promise.all([getSessionUser(), getServerLocale()]);

  return (
    <>
      <PortalHeader locale={locale} user={user} />
      <AuthFormClient mode="signup" role={mappedRole} locale={locale} />
      <PortalFooter locale={locale} />
    </>
  );
}
