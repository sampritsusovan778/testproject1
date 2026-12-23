import Link from "next/link";
import { notFound } from "next/navigation";
import { Lock } from "lucide-react";
import { RoleSignupClient } from "@/components/RoleSignupClient";

export const dynamic = "force-dynamic";

export default async function SignupRolePage({
  params,
}: {
  params: Promise<{ role: string }>;
}) {
  const { role } = await params;
  const normalized = role.toLowerCase();

  if (normalized === "admin") {
    return (
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="max-w-md w-full bg-white border-2 border-[#1e293b] rounded-lg p-6 text-center space-y-3 shadow-xs">
          <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6 text-[#1e293b]" />
          </div>
          <h1 className="text-lg font-extrabold text-[#0c2d57]">
            Internal Provisioning Only
          </h1>
          <p className="text-xs text-slate-600 leading-relaxed">
            MoES/IMD Nodal Administrator accounts cannot be created through public
            registration (blocked with HTTP 403). Contact MoES IT Governance for access.
          </p>
          <div className="pt-2 flex justify-center gap-3">
            <Link
              href="/login/admin"
              className="px-4 py-2 rounded-md bg-[#1e293b] text-white text-xs font-bold"
            >
              Admin Sign In
            </Link>
            <Link
              href="/signup"
              className="px-4 py-2 rounded-md border border-slate-300 text-[#0c2d57] text-xs font-semibold"
            >
              Back to /signup
            </Link>
          </div>
        </div>
      </main>
    );
  }

  if (normalized !== "trainee" && normalized !== "trainer") {
    notFound();
  }

  return <RoleSignupClient role={normalized === "trainer" ? "TRAINER" : "TRAINEE"} />;
}
