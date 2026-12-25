import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApprovedRole } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApprovedRole(["ADMIN"]);
  if ("error" in auth) return auth.error;

  const { id } = await context.params;
  const { searchParams } = new URL(request.url);
  const reassignTo = searchParams.get("reassignTo")?.trim() || null;

  // Self-lock guard
  if (id === auth.user.id) {
    return NextResponse.json(
      { error: "Self-lock guard: You cannot delete your own Admin account.", code: "SELF_LOCK_BLOCKED" },
      { status: 403 }
    );
  }

  const target = await prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      _count: {
        select: {
          coursesAuthored: true,
          libraryResources: true,
          assessments: true,
          certificates: true,
        },
      },
    },
  });

  if (!target) {
    return NextResponse.json({ error: "User not found." }, { status: 404 });
  }

  const ownsAssets =
    target._count.coursesAuthored > 0 ||
    target._count.libraryResources > 0 ||
    target._count.assessments > 0;

  if (ownsAssets && !reassignTo) {
    return NextResponse.json(
      {
        error: `Cannot delete ${target.name} while they own ${target._count.coursesAuthored} course(s), ${target._count.libraryResources} library asset(s), or ${target._count.assessments} assessment(s). Provide ?reassignTo=<trainerId>.`,
        code: "REASSIGNMENT_REQUIRED",
        owned: target._count,
      },
      { status: 409 }
    );
  }

  if (target._count.certificates > 0) {
    return NextResponse.json(
      {
        error: `Cannot delete ${target.name}: they hold ${target._count.certificates} issued certificate(s). Reject/disable their account instead to preserve audit history.`,
        code: "HAS_CERTIFICATES",
      },
      { status: 409 }
    );
  }

  if (reassignTo) {
    if (reassignTo === id) {
      return NextResponse.json(
        { error: "Cannot reassign assets to the user being deleted." },
        { status: 400 }
      );
    }
    const receiver = await prisma.user.findFirst({
      where: {
        id: reassignTo,
        approvalStatus: "APPROVED",
        role: { in: ["TRAINER", "ADMIN"] },
      },
      select: { id: true },
    });
    if (!receiver) {
      return NextResponse.json(
        { error: "Reassignment target must be an APPROVED Trainer or Admin." },
        { status: 400 }
      );
    }
  }

  await prisma.$transaction(async (tx) => {
    if (reassignTo) {
      await tx.course.updateMany({
        where: { trainerId: id },
        data: { trainerId: reassignTo },
      });
      await tx.trainerLibraryResource.updateMany({
        where: { trainerId: id },
        data: { trainerId: reassignTo },
      });
      await tx.assessment.updateMany({
        where: { createdById: id },
        data: { createdById: reassignTo },
      });
    }
    await tx.user.delete({ where: { id } });
  });

  return NextResponse.json({ deleted: true, id, reassignedTo: reassignTo });
}
