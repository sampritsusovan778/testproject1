import { NextResponse } from "next/server";
import { requireApprovedRole } from "@/lib/auth";
import { computeTraineeCompetency } from "@/lib/competency";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireApprovedRole(["TRAINEE", "ADMIN"]);
  if ("error" in auth) return auth.error;

  try {
    const data = await computeTraineeCompetency(auth.user.id, auth.user.role);
    return NextResponse.json(data, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    console.error("Competency GET error:", err);
    return NextResponse.json(
      { error: "Unable to compute competency matrix." },
      { status: 500 }
    );
  }
}
