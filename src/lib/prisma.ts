import { PrismaClient } from "@prisma/client";

const PLACEHOLDER_DB_PATTERN =
  /HOST-pooler\.REGION\.aws\.neon\.tech|ep-xxxx-pooler|USER:PASSWORD|REPLACE_PASSWORD/i;

export type DatabaseTargetHint = "neon" | "local" | "placeholder" | "missing" | "other";

export function getDatabaseTargetHint(): DatabaseTargetHint {
  const url = process.env.DATABASE_URL?.trim() ?? "";
  if (!url) return "missing";
  if (PLACEHOLDER_DB_PATTERN.test(url)) return "placeholder";
  if (/@(localhost|127\.0\.0\.1)(:|\/|$)/i.test(url)) return "local";
  if (/neon\.tech/i.test(url)) return "neon";
  return "other";
}

export function getDatabaseConfigIssue(): string | null {
  const url = process.env.DATABASE_URL?.trim() ?? "";
  if (!url) {
    return "DATABASE_URL is missing. Copy .env.example to .env and set a valid PostgreSQL connection string.";
  }
  if (PLACEHOLDER_DB_PATTERN.test(url)) {
    return "DATABASE_URL still uses a placeholder host/password (causes Prisma P1001). Replace it in .env with your real Neon or localhost PostgreSQL URL.";
  }
  if (!/^postgres(ql)?:\/\//i.test(url)) {
    return "DATABASE_URL must begin with postgresql:// or postgres://.";
  }
  return null;
}

export function isDbConnectionError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const name = "name" in err ? String((err as { name?: unknown }).name) : "";
  const code = "code" in err ? String((err as { code?: unknown }).code) : "";
  const message = err instanceof Error ? err.message : String(err);
  return (
    name === "PrismaClientInitializationError" ||
    name === "PrismaClientRustPanicError" ||
    code === "P1000" ||
    code === "P1001" ||
    code === "P1002" ||
    code === "P1003" ||
    code === "P1017" ||
    /P100[0-3]|P1017|Can't reach database server|ECONNREFUSED|ENOTFOUND|getaddrinfo/i.test(
      message
    )
  );
}

export function formatDbError(err: unknown): string {
  const code =
    typeof err === "object" && err !== null && "code" in err
      ? String((err as { code?: unknown }).code)
      : "";
  const message = err instanceof Error ? err.message : String(err);
  const target = getDatabaseTargetHint();

  if (code === "P1001" || /P1001|Can't reach database server/i.test(message)) {
    if (target === "local") {
      return (
        "Local PostgreSQL (localhost:5432) is not reachable (Prisma P1001). " +
        "Start it with `docker compose up -d` (or your local Postgres service) and clear any stale shell DATABASE_URL."
      );
    }
    if (target === "neon") {
      return (
        "Neon PostgreSQL is unreachable (Prisma P1001). " +
        "Confirm your Neon branch is awake, check internet/firewall access, verify ?sslmode=require, and clear any stale shell DATABASE_URL."
      );
    }
    return (
      "Database unreachable (Prisma P1001). Verify DATABASE_URL in .env is a real running PostgreSQL host " +
      "(not a placeholder like HOST-pooler.REGION.aws.neon.tech) and clear any stale shell DATABASE_URL."
    );
  }
  if (code === "P1000" || /P1000|Authentication failed/i.test(message)) {
    return "Database authentication failed (Prisma P1000). Check the username/password in DATABASE_URL.";
  }
  if (code === "P1003" || /P1003|does not exist/i.test(message)) {
    return "Database not found (Prisma P1003). Check the database name in DATABASE_URL or run `npm run db:push`.";
  }
  const configIssue = getDatabaseConfigIssue();
  if (configIssue) return configIssue;
  return "Database operation failed. Verify PostgreSQL connectivity and schema (`npm run db:push`).";
}

const DB_WARN_THROTTLE_MS = 60_000;

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
  prismaWarned?: boolean;
  dbWarnTimestamps?: Record<string, number>;
};

/**
 * Logs expected DB-offline notices as a throttled warning (not console.error)
 * so Next.js 16 dev overlays do not treat expected P1001 outages as uncaught crashes.
 * Set DEBUG_DB=1 to log every occurrence.
 */
export function logDbOfflineWarning(scope: string, message: string): void {
  const forceDebug = process.env.DEBUG_DB === "1";
  const now = Date.now();
  const timestamps = (globalForPrisma.dbWarnTimestamps ??= {});
  const last = timestamps[scope] ?? 0;

  if (!forceDebug && now - last < DB_WARN_THROTTLE_MS) {
    return;
  }
  timestamps[scope] = now;
  console.warn(`[${scope}] ${message}`);
}

if (
  process.env.NODE_ENV === "development" &&
  !globalForPrisma.prismaWarned
) {
  const issue = getDatabaseConfigIssue();
  if (issue) {
    logDbOfflineWarning("prisma", issue);
  }
  globalForPrisma.prismaWarned = true;
}

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
