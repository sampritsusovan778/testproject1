import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import type { ApprovalStatus, Role } from "@prisma/client";
import {
  formatDbError,
  isDbConnectionError,
  logDbOfflineWarning,
  prisma,
} from "./prisma";

export const SESSION_COOKIE_NAME = "vs_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  role: Role;
  approvalStatus: ApprovalStatus;
  division: string;
}

interface SessionPayload {
  uid: string;
  role: Role;
  exp: number;
}

function getSessionSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (secret && secret.length >= 16) return secret;
  if (process.env.NODE_ENV === "production") {
    throw new Error("SESSION_SECRET must be set to at least 16 characters in production.");
  }
  return "dev-only-vidyasathi-fallback-secret-change-me";
}

function base64UrlEncode(input: Buffer | string): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function base64UrlDecode(input: string): Buffer {
  const pad = input.length % 4 === 0 ? "" : "=".repeat(4 - (input.length % 4));
  const normalized = input.replace(/-/g, "+").replace(/_/g, "/") + pad;
  return Buffer.from(normalized, "base64");
}

function sign(data: string): string {
  return base64UrlEncode(
    crypto.createHmac("sha256", getSessionSecret()).update(data).digest()
  );
}

export function createSessionToken(user: { id: string; role: Role }): string {
  const payload: SessionPayload = {
    uid: user.id,
    role: user.role,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  const encoded = base64UrlEncode(JSON.stringify(payload));
  const signature = sign(encoded);
  return `${encoded}.${signature}`;
}

export function verifySessionToken(token: string | undefined): SessionPayload | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) return null;

  const expectedSig = sign(encoded);
  const a = Buffer.from(providedSig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }

  try {
    const parsed = JSON.parse(base64UrlDecode(encoded).toString("utf8")) as SessionPayload;
    if (!parsed.uid || !parsed.role || typeof parsed.exp !== "number") return null;
    if (parsed.exp < Math.floor(Date.now() / 1000)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE_NAME)?.value;
  const payload = verifySessionToken(token);
  if (!payload) return null;

  try {
    const user = await prisma.user.findUnique({
      where: { id: payload.uid },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        approvalStatus: true,
        division: true,
      },
    });

    return user;
  } catch (err) {
    if (isDbConnectionError(err)) {
      logDbOfflineWarning("auth", formatDbError(err));
      return null;
    }
    throw err;
  }
}

export function isHttpsRequest(request?: Request): boolean {
  if (!request) return process.env.NODE_ENV === "production";
  const proto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  if (proto) return proto === "https";
  return request.url.startsWith("https://");
}

export function attachSessionCookie(
  response: NextResponse,
  user: { id: string; role: Role },
  request?: Request
): void {
  const token = createSessionToken(user);
  response.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: token,
    httpOnly: true,
    sameSite: "lax",
    secure: isHttpsRequest(request),
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export function clearSessionCookie(response: NextResponse, request?: Request): void {
  response.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    secure: isHttpsRequest(request),
    path: "/",
    maxAge: 0,
  });
}

export async function requireApprovedRole(
  allowedRoles: Role[]
): Promise<{ user: SessionUser } | { error: NextResponse }> {
  const user = await getSessionUser();
  if (!user) {
    return {
      error: NextResponse.json(
        { error: "Authentication required. Please sign in." },
        { status: 401 }
      ),
    };
  }
  if (user.approvalStatus !== "APPROVED") {
    return {
      error: NextResponse.json(
        {
          error:
            user.approvalStatus === "PENDING"
              ? "Account is pending nodal administrator approval."
              : "Account access has been rejected. Contact IMD nodal administrator.",
          approvalStatus: user.approvalStatus,
        },
        { status: 403 }
      ),
    };
  }
  if (!allowedRoles.includes(user.role)) {
    return {
      error: NextResponse.json(
        { error: "You do not have permission for this resource." },
        { status: 403 }
      ),
    };
  }
  return { user };
}

/**
 * Thin compatibility wrapper around requireApprovedRole.
 * Allows any approved user when allowedRoles is omitted, or checks allowedRoles when supplied.
 */
export async function requireApprovedUser(
  allowedRoles?: Role[]
): Promise<{ user: SessionUser } | { error: NextResponse }> {
  return requireApprovedRole(allowedRoles ?? ["TRAINEE", "TRAINER", "ADMIN"]);
}

export function workspacePathForRole(role: Role): string {
  switch (role) {
    case "TRAINER":
      return "/trainer";
    case "ADMIN":
      return "/admin";
    case "TRAINEE":
    default:
      return "/trainee";
  }
}

export function roleLabel(role: Role, locale: "en" | "hi" = "en"): string {
  if (locale === "hi") {
    if (role === "TRAINER") return "प्रशिक्षक";
    if (role === "ADMIN") return "प्रशासक";
    return "प्रशिक्षु";
  }
  if (role === "TRAINER") return "Trainer";
  if (role === "ADMIN") return "Admin";
  return "Trainee";
}
