import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApprovedRole } from "@/lib/auth";

export const dynamic = "force-dynamic";

const certPatchSchema = z.object({
  certificateId: z.string().trim().min(1),
  revoke: z.boolean(),
});

export async function GET() {
  const auth = await requireApprovedRole(["ADMIN"]);
  if ("error" in auth) return auth.error;

  const certs = await prisma.certificate.findMany({
    orderBy: { issuedAt: "desc" },
    select: {
      id: true,
      code: true,
      scorePct: true,
      issuedAt: true,
      revokedAt: true,
      trainee: {
        select: {
          id: true,
          name: true,
          email: true,
          division: true,
          traineeProfile: { select: { cadre: true } },
        },
      },
      course: {
        select: {
          id: true,
          code: true,
          titleEn: true,
          competency: { select: { code: true } },
          trainer: { select: { name: true } },
        },
      },
    },
  });

  return NextResponse.json(
    {
      certificates: certs.map((c) => ({
        ...c,
        status: c.revokedAt ? "REVOKED" : "VALID",
        issuedAt: c.issuedAt.toISOString(),
        revokedAt: c.revokedAt?.toISOString() ?? null,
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
    const parsed = certPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid certificate patch payload." }, { status: 400 });
    }

    const updated = await prisma.certificate.update({
      where: { id: parsed.data.certificateId },
      data: {
        revokedAt: parsed.data.revoke ? new Date() : null,
      },
      select: {
        id: true,
        code: true,
        revokedAt: true,
      },
    });

    return NextResponse.json({
      certificate: {
        ...updated,
        status: updated.revokedAt ? "REVOKED" : "VALID",
        revokedAt: updated.revokedAt?.toISOString() ?? null,
      },
    });
  } catch (err) {
    console.error("Admin certificates PATCH error:", err);
    return NextResponse.json({ error: "Certificate not found." }, { status: 404 });
  }
}
