import crypto from "node:crypto";

export const VC_ISSUER_NAME = "MoES / IMD — VidyaSathi";
export const VC_ISSUER_ID = "did:web:vidyasathi.imd.gov.in";
export const DEFAULT_VALIDITY_MONTHS = 24;
export const EXPIRING_SOON_DAYS = 60;

export type SignatureAlgorithm = "Ed25519" | "HS256";
export type RevocationState = "ACTIVE" | "REVOKED";
export type ValidityState = "VALID" | "EXPIRING_SOON" | "EXPIRED" | "REVOKED";
export type VerificationStatus = "VALID" | "REVOKED" | "EXPIRED" | "TAMPERED";

export interface CredentialSubjectPayload {
  certificateCode: string;
  holderName: string;
  role: string;
  division: string;
  courseTitle: string;
  competencyCodes: string[];
  score: number;
  issuedAt: string;
  validUntil: string | null;
  recertificationMonths: number | null;
  issuer: string;
  revocationStatus: RevocationState;
  revokedAt: string | null;
}

export interface CredentialProof {
  type: "Ed25519Signature2020" | "HmacSha256Signature2026";
  alg: SignatureAlgorithm;
  created: string;
  verificationMethod: string;
  proofPurpose: "assertionMethod";
  canonicalDigestSha256: string;
  proofValue: string;
}

export interface SignedVerifiableCredential {
  "@context": [
    "https://www.w3.org/ns/credentials/v2",
    "https://purl.imsglobal.org/spec/ob/v3p0/context-3.0.3.json",
  ];
  type: ["VerifiableCredential", "OpenBadgeCredential"];
  id: string;
  issuer: {
    id: string;
    name: string;
  };
  validFrom: string;
  validUntil?: string;
  credentialSubject: CredentialSubjectPayload;
  proof: CredentialProof;
}

export interface VerificationResult {
  validSignature: boolean;
  status: VerificationStatus;
  validity: ValidityState;
  algorithm: SignatureAlgorithm | "UNKNOWN";
  issuer: string | null;
  certificateCode: string | null;
  canonicalDigestSha256: string | null;
  reason: string;
  verifiedAt: string;
}

export interface SignableCertificateInput {
  code: string;
  scorePct: number;
  issuedAt: Date | string;
  revokedAt?: Date | string | null;
  holderName: string;
  role?: string | null;
  division: string;
  courseTitle: string;
  competencyCodes: string[];
  validityMonths?: number | null;
}

let warnedFallback = false;

function normalizePem(raw: string): string {
  return raw.replace(/\\n/g, "\n").trim();
}

export function getCredentialValidityMonths(): number {
  const raw = process.env.CREDENTIAL_VALIDITY_MONTHS;
  if (!raw) return DEFAULT_VALIDITY_MONTHS;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed) || parsed < 1 || parsed > 120) {
    return DEFAULT_VALIDITY_MONTHS;
  }
  return parsed;
}

export function computeValidUntil(
  issuedAt: Date | string,
  validityMonths: number | null = getCredentialValidityMonths()
): Date | null {
  if (validityMonths === null || validityMonths <= 0) return null;
  const issued = issuedAt instanceof Date ? new Date(issuedAt.getTime()) : new Date(issuedAt);
  if (Number.isNaN(issued.getTime())) return null;
  const expires = new Date(issued.getTime());
  expires.setUTCMonth(expires.getUTCMonth() + validityMonths);
  return expires;
}

export function evaluateValidityStatus(params: {
  issuedAt: Date | string;
  revokedAt?: Date | string | null;
  validUntil?: Date | string | null;
  validityMonths?: number | null;
  now?: Date;
}): {
  status: ValidityState;
  validUntil: Date | null;
  daysRemaining: number | null;
} {
  const now = params.now ?? new Date();
  const validUntil =
    params.validUntil !== undefined
      ? params.validUntil === null
        ? null
        : new Date(params.validUntil)
      : computeValidUntil(params.issuedAt, params.validityMonths);

  const daysRemaining =
    validUntil && !Number.isNaN(validUntil.getTime())
      ? Math.ceil((validUntil.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
      : null;

  if (params.revokedAt) {
    return { status: "REVOKED", validUntil, daysRemaining };
  }
  if (validUntil && validUntil.getTime() < now.getTime()) {
    return { status: "EXPIRED", validUntil, daysRemaining };
  }
  if (daysRemaining !== null && daysRemaining <= EXPIRING_SOON_DAYS) {
    return { status: "EXPIRING_SOON", validUntil, daysRemaining };
  }
  return { status: "VALID", validUntil, daysRemaining };
}

/**
 * Deterministic canonical JSON serialization:
 * Recursively sorts object keys alphabetically and omits undefined properties.
 */
export function canonicalizeJson(value: unknown): string {
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => (item === undefined ? "null" : canonicalizeJson(item))).join(",")}]`;
  }
  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj)
    .filter((k) => obj[k] !== undefined)
    .sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${canonicalizeJson(obj[k])}`).join(",")}}`;
}

function getSigningConfig():
  | { alg: "Ed25519"; privateKey: string; publicKey: string; verificationMethod: string }
  | { alg: "HS256"; secret: string; verificationMethod: string } {
  const privRaw = process.env.VC_ED25519_PRIVATE_KEY?.trim();
  const pubRaw = process.env.VC_ED25519_PUBLIC_KEY?.trim();

  if (privRaw && pubRaw) {
    return {
      alg: "Ed25519",
      privateKey: normalizePem(privRaw),
      publicKey: normalizePem(pubRaw),
      verificationMethod: `${VC_ISSUER_ID}#ed25519-key-1`,
    };
  }

  const secret =
    process.env.VC_SIGNING_SECRET?.trim() ||
    process.env.SESSION_SECRET?.trim() ||
    "vidyasathi-dev-insecure-vc-hmac-key";

  if (!warnedFallback && process.env.NODE_ENV !== "test") {
    warnedFallback = true;
    const usingDefault =
      !process.env.VC_SIGNING_SECRET?.trim() && !process.env.SESSION_SECRET?.trim();
    console.warn(
      usingDefault
        ? "[vc-credentials] VC_ED25519_PRIVATE_KEY/PUBLIC_KEY and VC_SIGNING_SECRET are unset; using a dev-only HS256 fallback key. Configure Ed25519 keys for production offline verification."
        : "[vc-credentials] Ed25519 env keys not configured; signing credentials with HS256 (VC_SIGNING_SECRET/SESSION_SECRET)."
    );
  }

  return {
    alg: "HS256",
    secret,
    verificationMethod: `${VC_ISSUER_ID}#hmac-key-1`,
  };
}

export function getPublicVerificationInfo(): {
  algorithm: SignatureAlgorithm;
  issuer: string;
  issuerId: string;
  verificationMethod: string;
  publicKeyPem: string | null;
} {
  const cfg = getSigningConfig();
  return {
    algorithm: cfg.alg,
    issuer: VC_ISSUER_NAME,
    issuerId: VC_ISSUER_ID,
    verificationMethod: cfg.verificationMethod,
    publicKeyPem: cfg.alg === "Ed25519" ? cfg.publicKey : null,
  };
}

function buildUnsignedDocument(credential: {
  "@context": SignedVerifiableCredential["@context"];
  type: SignedVerifiableCredential["type"];
  id: string;
  issuer: SignedVerifiableCredential["issuer"];
  validFrom: string;
  validUntil?: string;
  credentialSubject: CredentialSubjectPayload;
}) {
  return {
    "@context": credential["@context"],
    type: credential.type,
    id: credential.id,
    issuer: credential.issuer,
    validFrom: credential.validFrom,
    ...(credential.validUntil ? { validUntil: credential.validUntil } : {}),
    credentialSubject: credential.credentialSubject,
  };
}

/**
 * Signs an institutional certificate into an Open Badges 3.0 / W3C VC-style JSON credential.
 * Pure Node crypto — performs zero database queries.
 */
export function signCertificateCredential(
  input: SignableCertificateInput
): SignedVerifiableCredential {
  const issuedDate =
    input.issuedAt instanceof Date ? input.issuedAt : new Date(input.issuedAt);
  const issuedIso = issuedDate.toISOString();
  const revokedIso = input.revokedAt
    ? (input.revokedAt instanceof Date ? input.revokedAt : new Date(input.revokedAt)).toISOString()
    : null;

  const recertMonths =
    input.validityMonths === undefined
      ? getCredentialValidityMonths()
      : input.validityMonths;
  const validUntilDate = computeValidUntil(issuedDate, recertMonths);
  const validUntilIso = validUntilDate ? validUntilDate.toISOString() : null;

  const baseUrl =
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/+$/, "") ||
    "https://vidyasathi.imd.gov.in";

  const subject: CredentialSubjectPayload = {
    certificateCode: input.code.trim().toUpperCase(),
    holderName: input.holderName,
    role: input.role?.trim() || "IMD Personnel",
    division: input.division,
    courseTitle: input.courseTitle,
    competencyCodes: Array.from(
      new Set(input.competencyCodes.map((c) => c.trim().toUpperCase()).filter(Boolean))
    ).sort(),
    score: Number(input.scorePct.toFixed(1)),
    issuedAt: issuedIso,
    validUntil: validUntilIso,
    recertificationMonths: recertMonths,
    issuer: VC_ISSUER_NAME,
    revocationStatus: revokedIso ? "REVOKED" : "ACTIVE",
    revokedAt: revokedIso,
  };

  const unsignedDoc = buildUnsignedDocument({
    "@context": [
      "https://www.w3.org/ns/credentials/v2",
      "https://purl.imsglobal.org/spec/ob/v3p0/context-3.0.3.json",
    ],
    type: ["VerifiableCredential", "OpenBadgeCredential"],
    id: `${baseUrl}/verify/${encodeURIComponent(subject.certificateCode)}`,
    issuer: {
      id: VC_ISSUER_ID,
      name: VC_ISSUER_NAME,
    },
    validFrom: issuedIso,
    ...(validUntilIso ? { validUntil: validUntilIso } : {}),
    credentialSubject: subject,
  });

  const canonical = canonicalizeJson(unsignedDoc);
  const canonicalDigestSha256 = crypto
    .createHash("sha256")
    .update(canonical, "utf8")
    .digest("hex");

  const cfg = getSigningConfig();
  let proofValue: string;

  if (cfg.alg === "Ed25519") {
    const sig = crypto.sign(null, Buffer.from(canonical, "utf8"), cfg.privateKey);
    proofValue = sig.toString("base64url");
  } else {
    const mac = crypto
      .createHmac("sha256", cfg.secret)
      .update(canonical, "utf8")
      .digest();
    proofValue = mac.toString("base64url");
  }

  return {
    ...unsignedDoc,
    proof: {
      type: cfg.alg === "Ed25519" ? "Ed25519Signature2020" : "HmacSha256Signature2026",
      alg: cfg.alg,
      created: new Date().toISOString(),
      verificationMethod: cfg.verificationMethod,
      proofPurpose: "assertionMethod",
      canonicalDigestSha256,
      proofValue,
    },
  };
}

function isSignedCredentialShape(value: unknown): value is SignedVerifiableCredential {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const obj = value as Record<string, unknown>;
  if (!obj.credentialSubject || typeof obj.credentialSubject !== "object") return false;
  if (!obj.proof || typeof obj.proof !== "object") return false;
  if (!obj.issuer || typeof obj.issuer !== "object") return false;
  const proof = obj.proof as Record<string, unknown>;
  const subject = obj.credentialSubject as Record<string, unknown>;
  return (
    typeof proof.proofValue === "string" &&
    (proof.alg === "Ed25519" || proof.alg === "HS256") &&
    typeof subject.certificateCode === "string" &&
    typeof subject.holderName === "string" &&
    typeof subject.issuedAt === "string"
  );
}

/**
 * Pure offline cryptographic verifier — requires NO database access.
 * Pass `publicKeyOrSecret` explicitly for air-gapped verification, or omit
 * to verify against the server's configured Ed25519 public key / HS256 secret.
 */
export function verifyCredentialSignature(
  rawCredential: unknown,
  publicKeyOrSecret?: string,
  now: Date = new Date()
): VerificationResult {
  const verifiedAt = now.toISOString();

  if (!isSignedCredentialShape(rawCredential)) {
    return {
      validSignature: false,
      status: "TAMPERED",
      validity: "EXPIRED",
      algorithm: "UNKNOWN",
      issuer: null,
      certificateCode: null,
      canonicalDigestSha256: null,
      reason: "Credential JSON is missing required Open Badges 3.0 / W3C VC fields or proof block.",
      verifiedAt,
    };
  }

  const { proof, credentialSubject } = rawCredential;
  const alg: SignatureAlgorithm = proof.alg;
  const issuerName = rawCredential.issuer?.name ?? null;
  const certCode = credentialSubject.certificateCode ?? null;

  const unsignedDoc = buildUnsignedDocument({
    "@context": rawCredential["@context"],
    type: rawCredential.type,
    id: rawCredential.id,
    issuer: rawCredential.issuer,
    validFrom: rawCredential.validFrom,
    ...(rawCredential.validUntil ? { validUntil: rawCredential.validUntil } : {}),
    credentialSubject,
  });

  const canonical = canonicalizeJson(unsignedDoc);
  const recomputedDigest = crypto
    .createHash("sha256")
    .update(canonical, "utf8")
    .digest("hex");

  if (
    typeof proof.canonicalDigestSha256 === "string" &&
    proof.canonicalDigestSha256 !== recomputedDigest
  ) {
    return {
      validSignature: false,
      status: "TAMPERED",
      validity: "EXPIRED",
      algorithm: alg,
      issuer: issuerName,
      certificateCode: certCode,
      canonicalDigestSha256: recomputedDigest,
      reason: "SHA-256 canonical digest mismatch — credential payload was altered after signing.",
      verifiedAt,
    };
  }

  let validSignature = false;
  try {
    if (alg === "Ed25519") {
      const cfg = publicKeyOrSecret ? null : getSigningConfig();
      const key = publicKeyOrSecret
        ? normalizePem(publicKeyOrSecret)
        : cfg?.alg === "Ed25519"
          ? cfg.publicKey
          : null;
      if (!key) {
        return {
          validSignature: false,
          status: "TAMPERED",
          validity: "EXPIRED",
          algorithm: alg,
          issuer: issuerName,
          certificateCode: certCode,
          canonicalDigestSha256: recomputedDigest,
          reason: "No Ed25519 public key available to verify this credential signature.",
          verifiedAt,
        };
      }
      validSignature = crypto.verify(
        null,
        Buffer.from(canonical, "utf8"),
        key,
        Buffer.from(proof.proofValue, "base64url")
      );
    } else {
      const cfg = publicKeyOrSecret ? null : getSigningConfig();
      const secret =
        publicKeyOrSecret ?? (cfg?.alg === "HS256" ? cfg.secret : null);
      if (!secret) {
        return {
          validSignature: false,
          status: "TAMPERED",
          validity: "EXPIRED",
          algorithm: alg,
          issuer: issuerName,
          certificateCode: certCode,
          canonicalDigestSha256: recomputedDigest,
          reason: "No HMAC secret configured to verify this HS256 credential.",
          verifiedAt,
        };
      }
      const expectedMac = crypto
        .createHmac("sha256", secret)
        .update(canonical, "utf8")
        .digest();
      const providedMac = Buffer.from(proof.proofValue, "base64url");
      validSignature =
        expectedMac.length === providedMac.length &&
        crypto.timingSafeEqual(expectedMac, providedMac);
    }
  } catch {
    validSignature = false;
  }

  const validityEval = evaluateValidityStatus({
    issuedAt: credentialSubject.issuedAt,
    revokedAt:
      credentialSubject.revocationStatus === "REVOKED"
        ? credentialSubject.revokedAt || credentialSubject.issuedAt
        : null,
    validUntil: credentialSubject.validUntil ?? rawCredential.validUntil ?? null,
    validityMonths: credentialSubject.recertificationMonths,
    now,
  });

  if (!validSignature) {
    return {
      validSignature: false,
      status: "TAMPERED",
      validity: validityEval.status,
      algorithm: alg,
      issuer: issuerName,
      certificateCode: certCode,
      canonicalDigestSha256: recomputedDigest,
      reason: "Cryptographic signature verification failed — payload or proof has been tampered with.",
      verifiedAt,
    };
  }

  if (
    credentialSubject.revocationStatus === "REVOKED" ||
    validityEval.status === "REVOKED"
  ) {
    return {
      validSignature: true,
      status: "REVOKED",
      validity: "REVOKED",
      algorithm: alg,
      issuer: issuerName,
      certificateCode: certCode,
      canonicalDigestSha256: recomputedDigest,
      reason: "Signature is authentic, but this credential has been revoked by the issuing authority.",
      verifiedAt,
    };
  }

  if (validityEval.status === "EXPIRED") {
    return {
      validSignature: true,
      status: "EXPIRED",
      validity: "EXPIRED",
      algorithm: alg,
      issuer: issuerName,
      certificateCode: certCode,
      canonicalDigestSha256: recomputedDigest,
      reason: "Signature is authentic, but competency validity has expired and recertification is required.",
      verifiedAt,
    };
  }

  return {
    validSignature: true,
    status: "VALID",
    validity: validityEval.status,
    algorithm: alg,
    issuer: issuerName,
    certificateCode: certCode,
    canonicalDigestSha256: recomputedDigest,
    reason:
      validityEval.status === "EXPIRING_SOON"
        ? "Cryptographic signature valid. Competency is expiring soon — schedule recertification."
        : "Cryptographic signature verified and credential is active.",
    verifiedAt,
  };
}
