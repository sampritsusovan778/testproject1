import { redirect } from "next/navigation";
import { TrainerStudioClient } from "@/components/trainer/TrainerStudioClient";
import { getSessionUser } from "@/lib/auth";
import { getServerLocale } from "@/lib/i18n-server";

export const dynamic = "force-dynamic";

export default async function TrainerStudioPage() {
  const [user, locale] = await Promise.all([getSessionUser(), getServerLocale()]);

  if (!user) {
    redirect("/login/trainer");
  }
  if (user.approvalStatus !== "APPROVED") {
    redirect("/pending-approval");
  }
  if (user.role !== "TRAINER" && user.role !== "ADMIN") {
    redirect("/trainee");
  }

  return <TrainerStudioClient user={user} locale={locale} />;
}
