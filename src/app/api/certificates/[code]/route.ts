import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ code: string }> }
) {
  try {
    const { code } = await context.params;
    const normalized = decodeURIComponent(code).trim().toUpperCase();

    if (!normalized || normalized.length > 64) {
      return NextResponse.json(
        { error: "Invalid certificate code." },
        { status: 400 }
      );
    }

    const cert = await prisma.certificate.findUnique({
      where: { code: normalized },
      select: {
        code: true,
        scorePct: true,
        issuedAt: true,
        revokedAt: true,
        trainee: {
          select: {
            name: true,
            division: true,
            traineeProfile: {
              select: { designation: true },
            },
          },
        },
        course: {
          select: {
            titleEn: true,
            titleHi: true,
            difficulty: true,
            competency: {
              select: { code: true, nameEn: true, nameHi: true, domain: true },
            },
            trainer: {
              select: { name: true, division: true },
            },
          },
        },
      },
    });

    if (!cert) {
      return NextResponse.json(
        { error: "No certificate found for this verification code." },
        { status: 404, headers: { "Cache-Control": "no-store" } }
      );
    }

    return NextResponse.json(
      {
        certificate: {
          code: cert.code,
          status: cert.revokedAt ? "REVOKED" : "VALID",
          scorePct: cert.scorePct,
          issuedAt: cert.issuedAt.toISOString(),
          revokedAt: cert.revokedAt?.toISOString() ?? null,
          recipient: {
            name: cert.trainee.name,
            division: cert.trainee.division,
            designation: cert.trainee.traineeProfile?.designation ?? "IMD Personnel",
          },
          course: cert.course,
        },
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    console.error("Certificate verify error:", err);
    return NextResponse.json(
      { error: "Unable to verify certificate right now." },
      { status: 500 }
    );
  }
}
