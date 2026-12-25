import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApprovedRole } from "@/lib/auth";

export const dynamic = "force-dynamic";

const adminUserPatchSchema = z.object({
  userId: z.string().trim().min(1),
  approvalStatus: z.enum(["PENDING", "APPROVED", "REJECTED"]).optional(),
  role: z.enum(["TRAINEE", "TRAINER", "ADMIN"]).optional(),
});

export async function GET() {
  const auth = await requireApprovedRole(["ADMIN"]);
  if ("error" in auth) return auth.error;

  const users = await prisma.user.findMany({
    orderBy: [{ approvalStatus: "asc" }, { createdAt: "desc" }],
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      approvalStatus: true,
      division: true,
      employeeCode: true,
      createdAt: true,
      traineeProfile: { select: { cadre: true, designation: true, baselineCompleted: true } },
      trainerProfile: { select: { cadre: true, qualifications: true, avgRating: true, ratingCount: true } },
      _count: {
        select: {
          coursesAuthored: true,
          enrollments: true,
          certificates: true,
        },
      },
    },
  });

  return NextResponse.json(
    {
      users: users.map((u) => ({
        ...u,
        createdAt: u.createdAt.toISOString(),
      })),
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function PATCH(request: Request) {
  const auth = await requireApprovedRole(["ADMIN"]);
  if ("error" in auth) return auth.error;

  try {
    const body = await request.json();
    const parsed = adminUserPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid user update payload." }, { status: 400 });
    }

    const { userId, approvalStatus, role } = parsed.data;

    // Self-lock guard: Admin cannot demote or reject/pending themselves
    if (userId === auth.user.id) {
      if (
        (approvalStatus && approvalStatus !== "APPROVED") ||
        (role && role !== "ADMIN")
      ) {
        return NextResponse.json(
          {
            error: "Self-lock guard: You cannot revoke your own Admin role or approval status.",
            code: "SELF_LOCK_BLOCKED",
          },
          { status: 403 }
        );
      }
    }

    const existing = await prisma.user.findUnique({ where: { id: userId } });
    if (!existing) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    const updated = await prisma.user.update({
      where: { id: userId },
      data: {
        ...(approvalStatus ? { approvalStatus } : {}),
        ...(role ? { role } : {}),
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        approvalStatus: true,
        division: true,
        employeeCode: true,
      },
    });

    return NextResponse.json({ user: updated });
  } catch (err) {
    console.error("Admin users PATCH error:", err);
    return NextResponse.json({ error: "Unable to update user." }, { status: 500 });
  }
}
