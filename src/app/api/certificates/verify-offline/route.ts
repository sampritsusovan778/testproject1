import { NextResponse } from "next/server";
import { verifyCredentialSignature } from "@/lib/vc-credentials";

export const dynamic = "force-dynamic";

/**
 * Stateless offline/air-gapped verification endpoint.
 * Zero database calls — verifies the cryptographic signature strictly
 * against the configured Ed25519 public key or HMAC secret (or an optional
 * caller-supplied public key PEM for externally issued Ed25519 credentials).
 */
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const credential = body?.credential ?? body;
    const publicKeyPem =
      typeof body?.publicKeyPem === "string" && body.publicKeyPem.trim()
        ? body.publicKeyPem.trim()
        : undefined;

    const result = verifyCredentialSignature(credential, publicKeyPem);
    return NextResponse.json(
      {
        verification: result,
        credentialSubject:
          credential && typeof credential === "object" && "credentialSubject" in credential
            ? (credential as { credentialSubject?: unknown }).credentialSubject ?? null
            : null,
        mode: "OFFLINE_CRYPTO_ONLY",
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload. Please paste or upload a valid signed credential JSON file." },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }
}
