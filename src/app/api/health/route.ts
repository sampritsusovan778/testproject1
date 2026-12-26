import { NextResponse } from "next/server";
import {
  formatDbError,
  isDbConnectionError,
  logDbOfflineWarning,
  prisma,
} from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  const timestamp = new Date().toISOString();
  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json(
      {
        status: "ok",
        database: "connected",
        timestamp,
      },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    const unreachable = isDbConnectionError(err);
    const message = formatDbError(err);
    if (unreachable) {
      logDbOfflineWarning("health", message);
    } else {
      console.error(`[health] ${message}`);
    }
    return NextResponse.json(
      {
        status: "degraded",
        database: "unreachable",
        code: unreachable ? "DB_UNREACHABLE" : "DB_ERROR",
        message,
        timestamp,
      },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }
}
