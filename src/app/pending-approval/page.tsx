import { redirect } from "next/navigation";
import { PortalHeader } from "@/components/PortalHeader";
import { PortalFooter } from "@/components/PortalFooter";
import { PendingApprovalClient } from "@/components/PendingApprovalClient";
import { getSessionUser, workspacePathForRole } from "@/lib/auth";
import { getServerLocale } from "@/lib/i18n-server";

export const dynamic = "force-dynamic";

export default async function PendingApprovalPage() {
  const [user, locale] = await Promise.all([getSessionUser(), getServerLocale()]);

  if (!user) {
    redirect("/login/trainer");
  }

  if (user.approvalStatus === "APPROVED") {
    redirect(workspacePathForRole(user.role));
  }

  return (
    <>
      <PortalHeader locale={locale} user={user} />
      <PendingApprovalClient initialUser={user} locale={locale} />
      <PortalFooter locale={locale} />
    </>
  );
}
