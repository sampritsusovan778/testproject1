import { redirect } from "next/navigation";
import { AssessmentRunnerClient } from "@/components/trainee/AssessmentRunnerClient";
import { getSessionUser } from "@/lib/auth";
import { getServerLocale } from "@/lib/i18n-server";

export const dynamic = "force-dynamic";

export default async function AssessmentRunnerPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [user, locale] = await Promise.all([getSessionUser(), getServerLocale()]);

  if (!user) redirect("/login/trainee");
  if (user.approvalStatus !== "APPROVED") redirect("/pending-approval");

  return <AssessmentRunnerClient assessmentId={id} locale={locale} />;
}
