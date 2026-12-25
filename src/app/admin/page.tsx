import { redirect } from "next/navigation";
import { AdminCommandClient } from "@/components/admin/AdminCommandClient";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AdminNodalCommandPage() {
  const user = await getSessionUser();

  if (!user) redirect("/login/admin");
  if (user.approvalStatus !== "APPROVED") redirect("/pending-approval");
  if (user.role !== "ADMIN") redirect(user.role === "TRAINER" ? "/trainer" : "/trainee");

  return <AdminCommandClient user={user} />;
}
