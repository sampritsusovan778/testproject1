import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  evaluateValidityStatus,
  signCertificateCredential,
  verifyCredentialSignature,
} from "@/lib/vc-credentials";

export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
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

    const designation = cert.trainee.traineeProfile?.designation ?? "IMD Personnel";
    const credential = signCertificateCredential({
      code: cert.code,
      scorePct: cert.scorePct,
      issuedAt: cert.issuedAt,
      revokedAt: cert.revokedAt,
      holderName: cert.trainee.name,
      role: designation,
      division: cert.trainee.division,
      courseTitle: cert.course.titleEn,
      competencyCodes: [cert.course.competency.code],
    });

    const verification = verifyCredentialSignature(credential);
    const validity = evaluateValidityStatus({
      issuedAt: cert.issuedAt,
      revokedAt: cert.revokedAt,
    });

    const url = new URL(request.url);
    if (url.searchParams.get("download") === "1") {
      const safeName = cert.code.replace(/[^A-Z0-9_-]/g, "");
      return new NextResponse(JSON.stringify(credential, null, 2), {
        status: 200,
        headers: {
          "Content-Type": "application/vc+json; charset=utf-8",
          "Content-Disposition": `attachment; filename="${safeName}.vc.json"`,
          "Cache-Control": "no-store",
        },
      });
    }

    return NextResponse.json(
      {
        certificate: {
          code: cert.code,
          status: cert.revokedAt
            ? "REVOKED"
            : validity.status === "EXPIRED"
              ? "EXPIRED"
              : "VALID",
          revocationStatus: cert.revokedAt ? "REVOKED" : "ACTIVE",
          validityStatus: validity.status,
          validUntil: validity.validUntil?.toISOString() ?? null,
          daysRemaining: validity.daysRemaining,
          signatureStatus: verification.status,
          scorePct: cert.scorePct,
          issuedAt: cert.issuedAt.toISOString(),
          revokedAt: cert.revokedAt?.toISOString() ?? null,
          recipient: {
            name: cert.trainee.name,
            division: cert.trainee.division,
            designation,
          },
          course: cert.course,
        },
        credential,
        verification,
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
