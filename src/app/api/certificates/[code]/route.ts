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
              select: { designation: true, cadre: true },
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

    const revoked = Boolean(cert.revokedAt);
    return NextResponse.json(
      {
        valid: !revoked,
        revoked,
        certificate: {
          code: cert.code,
          status: revoked ? "REVOKED" : "VALID",
          scorePct: cert.scorePct,
          issuedAt: cert.issuedAt.toISOString(),
          revokedAt: cert.revokedAt?.toISOString() ?? null,
          traineeName: cert.trainee.name,
          traineeDivision: cert.trainee.division,
          traineeCadre: cert.trainee.traineeProfile?.cadre ?? "",
          traineeDesignation: cert.trainee.traineeProfile?.designation ?? "IMD Personnel",
          courseTitleEn: cert.course.titleEn,
          courseTitleHi: cert.course.titleHi,
          competencyCode: cert.course.competency.code,
          competencyNameEn: cert.course.competency.nameEn,
          competencyNameHi: cert.course.competency.nameHi,
          trainerName: cert.course.trainer.name,
          recipient: {
            name: cert.trainee.name,
            division: cert.trainee.division,
            cadre: cert.trainee.traineeProfile?.cadre ?? "",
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
