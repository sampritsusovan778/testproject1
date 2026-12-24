import fs from "node:fs";
import path from "node:path";

/**
 * Secret-safe environment preflight check for VidyaSathi.
 * NEVER prints DATABASE_URL, passwords, or SESSION_SECRET values.
 */
const envPath = path.join(process.cwd(), ".env");
const envMap = {};

if (fs.existsSync(envPath)) {
  const raw = fs.readFileSync(envPath, "utf8");
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const val = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, "");
    envMap[key] = val;
  }
}

const errors = [];
const warnings = [];

if (!fs.existsSync(envPath)) {
  errors.push("Missing .env file. Run: Copy-Item .env.example .env");
}

if (process.env.DATABASE_URL) {
  warnings.push(
    "A shell-level DATABASE_URL environment variable is currently set and overrides .env. " +
      "Clear it in PowerShell with: Remove-Item Env:DATABASE_URL -ErrorAction SilentlyContinue"
  );
}

const dbUrl = process.env.DATABASE_URL || envMap.DATABASE_URL || "";
if (!dbUrl) {
  errors.push("DATABASE_URL is not set in .env.");
} else {
  const isPlaceholder =
    /HOST-pooler\.REGION\.aws\.neon\.tech|ep-xxxx-pooler|USER:PASSWORD|REPLACE_PASSWORD/i.test(
      dbUrl
    );
  if (isPlaceholder) {
    errors.push(
      "DATABASE_URL still uses a placeholder host/password (causes Prisma P1001). " +
        "Paste your real Neon connection string or start local Postgres with docker compose."
    );
  }
  if (!/^postgres(ql)?:\/\//i.test(dbUrl)) {
    errors.push("DATABASE_URL must start with postgresql:// or postgres://");
  }
  if (/neon\.tech/i.test(dbUrl) && !/sslmode=/i.test(dbUrl)) {
    warnings.push("Neon URLs normally require ?sslmode=require at the end.");
  }
}

const sessionSecret = process.env.SESSION_SECRET || envMap.SESSION_SECRET || "";
if (!sessionSecret) {
  warnings.push("SESSION_SECRET is not set in .env (required in production).");
} else if (/replace-with/i.test(sessionSecret)) {
  warnings.push(
    "SESSION_SECRET still uses the placeholder text. Generate one with: " +
      'node -e "console.log(require(\'crypto\').randomBytes(32).toString(\'hex\'))"'
  );
} else if (sessionSecret.length < 16) {
  errors.push("SESSION_SECRET must be at least 16 characters long.");
}

if (warnings.length > 0) {
  console.warn("\n[db:check] Warnings:");
  for (const w of warnings) console.warn(`  - ${w}`);
}

if (errors.length > 0) {
  console.error("\n[db:check] Configuration issues found:");
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}

console.log("[db:check] OK — DATABASE_URL format looks valid and no placeholders detected.");
