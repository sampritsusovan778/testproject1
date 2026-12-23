import { redirect } from "next/navigation";
import { PortalHeader } from "@/components/PortalHeader";
import { PortalFooter } from "@/components/PortalFooter";
import { TraineeWorkspaceClient } from "@/components/trainee/TraineeWorkspaceClient";
import { getSessionUser } from "@/lib/auth";
import { getServerLocale } from "@/lib/i18n-server";

export const dynamic = "force-dynamic";

export default async function TraineeDashboardPage() {
  const [user, locale] = await Promise.all([getSessionUser(), getServerLocale()]);

  if (!user) {
    redirect("/login/trainee");
  }
  if (user.approvalStatus !== "APPROVED") {
    redirect("/pending-approval");
  }
  if (user.role !== "TRAINEE" && user.role !== "ADMIN") {
    redirect("/trainer");
  }

  return (
    <>
      <PortalHeader locale={locale} user={user} />
      <TraineeWorkspaceClient user={user} locale={locale} />
      <PortalFooter locale={locale} />
    </>
  );
}
