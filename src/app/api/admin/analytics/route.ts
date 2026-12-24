import { NextResponse } from "next/server";
import { requireApprovedRole } from "@/lib/auth";
import { getAdminAnalytics } from "@/lib/analytics";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireApprovedRole(["ADMIN"]);
  if ("error" in auth) return auth.error;

  try {
    const analytics = await getAdminAnalytics();
    return NextResponse.json(analytics, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    console.error("Admin analytics GET error:", err);
    return NextResponse.json({ error: "Unable to load admin analytics." }, { status: 500 });
  }
}
