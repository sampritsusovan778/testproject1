import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  attachSessionCookie,
  verifyPassword,
  workspacePathForRole,
} from "@/lib/auth";
import { loginSchema } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please enter a valid email, password, and portal role." },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase();
    const user = await prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        email: true,
        name: true,
        passwordHash: true,
        role: true,
        approvalStatus: true,
        division: true,
      },
    });

    if (!user) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const valid = await verifyPassword(parsed.data.password, user.passwordHash);
    if (!valid) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    // Strict role separation enforced server-side
    if (user.role !== parsed.data.expectedRole) {
      return NextResponse.json(
        {
          error: `This account is registered as ${user.role}. Please sign in through the ${user.role.toLowerCase()} portal.`,
        },
        { status: 403 }
      );
    }

    const redirectTo =
      user.approvalStatus === "APPROVED"
        ? workspacePathForRole(user.role)
        : "/pending-approval";

    const response = NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        approvalStatus: user.approvalStatus,
        division: user.division,
      },
      redirectTo,
    });

    attachSessionCookie(response, { id: user.id, role: user.role }, request);
    return response;
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json(
      { error: "Unable to process sign-in request." },
      { status: 500 }
    );
  }
}
