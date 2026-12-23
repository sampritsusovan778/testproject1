import { NextResponse } from "next/server";
import { getSessionUser, workspacePathForRole } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json(
      { user: null },
      { status: 401, headers: { "Cache-Control": "no-store" } }
    );
  }

  return NextResponse.json(
    {
      user,
      redirectTo:
        user.approvalStatus === "APPROVED"
          ? workspacePathForRole(user.role)
          : "/pending-approval",
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
