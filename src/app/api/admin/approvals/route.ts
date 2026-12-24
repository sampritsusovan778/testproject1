import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApprovedRole } from "@/lib/auth";

export const dynamic = "force-dynamic";

const approvalUpdateSchema = z.object({
  userId: z.string().trim().min(1),
  approvalStatus: z.enum(["PENDING", "APPROVED", "REJECTED"]),
});

export async function GET() {
  const auth = await requireApprovedRole(["ADMIN"]);
  if ("error" in auth) return auth.error;

  const users = await prisma.user.findMany({
    orderBy: [{ approvalStatus: "asc" }, { createdAt: "desc" }],
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      approvalStatus: true,
      division: true,
      createdAt: true,
      traineeProfile: {
        select: { designation: true, baselineCompleted: true },
      },
      trainerProfile: {
        select: { qualifications: true, experienceYears: true, avgRating: true, ratingCount: true },
      },
    },
  });

  return NextResponse.json({ users }, { headers: { "Cache-Control": "no-store" } });
}

export async function PATCH(request: Request) {
  const auth = await requireApprovedRole(["ADMIN"]);
  if ("error" in auth) return auth.error;

  try {
    const body = await request.json();
    const parsed = approvalUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid approval request." }, { status: 400 });
    }

    if (parsed.data.userId === auth.user.id && parsed.data.approvalStatus !== "APPROVED") {
      return NextResponse.json(
        { error: "You cannot suspend or reject your own administrator account." },
        { status: 400 }
      );
    }

    const updated = await prisma.user.update({
      where: { id: parsed.data.userId },
      data: { approvalStatus: parsed.data.approvalStatus },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        approvalStatus: true,
        division: true,
      },
    });

    return NextResponse.json({ user: updated });
  } catch (err) {
    console.error("Admin approvals PATCH error:", err);
    return NextResponse.json({ error: "Unable to update approval status." }, { status: 500 });
  }
}
