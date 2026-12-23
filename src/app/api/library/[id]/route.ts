import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApprovedRole } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApprovedRole(["TRAINER", "ADMIN"]);
  if ("error" in auth) return auth.error;

  const { id } = await context.params;
  const existing = await prisma.trainerLibraryResource.findUnique({
    where: { id },
    select: { id: true, trainerId: true },
  });

  if (!existing) {
    return NextResponse.json({ error: "Library resource not found." }, { status: 404 });
  }
  if (existing.trainerId !== auth.user.id && auth.user.role !== "ADMIN") {
    return NextResponse.json(
      { error: "Only the resource owner or an Admin can delete this asset." },
      { status: 403 }
    );
  }

  await prisma.trainerLibraryResource.delete({ where: { id } });
  return NextResponse.json({ deleted: true, id });
}
