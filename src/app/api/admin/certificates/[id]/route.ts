import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApprovedRole } from "@/lib/auth";

const certUpdateSchema = z.object({
  revoked: z.boolean(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApprovedRole(["ADMIN"]);
  if ("error" in auth) return auth.error;

  const { id } = await context.params;
  try {
    const body = await request.json();
    const parsed = certUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Provide { revoked: boolean }." }, { status: 400 });
    }

    const updated = await prisma.certificate.update({
      where: { id },
      data: {
        revokedAt: parsed.data.revoked ? new Date() : null,
      },
      select: {
        id: true,
        code: true,
        scorePct: true,
        issuedAt: true,
        revokedAt: true,
      },
    });

    return NextResponse.json({ certificate: updated });
  } catch (err) {
    console.error("Admin certificate PATCH error:", err);
    return NextResponse.json({ error: "Certificate not found." }, { status: 404 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApprovedRole(["ADMIN"]);
  if ("error" in auth) return auth.error;

  const { id } = await context.params;
  try {
    const updated = await prisma.certificate.update({
      where: { id },
      data: { revokedAt: new Date() },
      select: { id: true, code: true, revokedAt: true },
    });
    return NextResponse.json({ revoked: true, certificate: updated });
  } catch (err) {
    console.error("Admin certificate DELETE error:", err);
    return NextResponse.json({ error: "Certificate not found." }, { status: 404 });
  }
}
