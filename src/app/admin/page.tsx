import Link from "next/link";
import { redirect } from "next/navigation";
import { Building2, Presentation } from "lucide-react";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AdminPlaceholderPage() {
  const user = await getSessionUser();

  if (!user) redirect("/login/admin");
  if (user.approvalStatus !== "APPROVED") redirect("/pending-approval");
  if (user.role !== "ADMIN") redirect(user.role === "TRAINER" ? "/trainer" : "/trainee");

  return (
    <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="bg-white border border-slate-200 rounded-lg shadow-xs p-8 space-y-4">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded bg-slate-100 border border-slate-300 text-[#0c2d57] text-xs font-bold uppercase tracking-wider">
          <Building2 className="w-4 h-4" />
          <span>Admin Nodal Command</span>
        </div>
        <h1 className="text-2xl font-bold text-[#0c2d57]">Welcome, {user.name}</h1>
        <p className="text-sm text-slate-600 leading-relaxed">
          This clean placeholder is reserved for the full Admin Nodal Command dashboard. As an
          approved ADMIN, you may also inspect and manage courses, assets, and assessments
          inside the Trainer / Faculty Studio.
        </p>
        <div className="flex flex-wrap gap-3 pt-2">
          <Link
            href="/trainer"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#154c8a] text-white text-xs font-semibold"
          >
            <Presentation className="w-4 h-4" />
            Open Trainer / Faculty Studio
          </Link>
          <Link
            href="/"
            className="px-4 py-2 rounded-md border border-slate-300 text-[#0c2d57] text-xs font-semibold"
          >
            Return to Public Portal
          </Link>
        </div>
      </div>
    </main>
  );
}
