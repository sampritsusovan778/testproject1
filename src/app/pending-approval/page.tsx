import { redirect } from "next/navigation";
import { PendingApprovalClient } from "@/components/PendingApprovalClient";
import { getSessionUser, workspacePathForRole } from "@/lib/auth";
import { getServerLocale } from "@/lib/i18n-server";

export const dynamic = "force-dynamic";

export default async function PendingApprovalPage() {
  const [user, locale] = await Promise.all([getSessionUser(), getServerLocale()]);

  if (!user) {
    redirect("/login");
  }

  if (user.approvalStatus === "APPROVED") {
    redirect(workspacePathForRole(user.role));
  }

  return <PendingApprovalClient initialUser={user} locale={locale} />;
}
