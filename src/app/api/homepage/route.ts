import { NextResponse } from "next/server";
import { getHomepageData } from "@/lib/homepage";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const data = await getHomepageData();
    return NextResponse.json(data, {
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate",
      },
    });
  } catch (err) {
    console.error("Homepage API error:", err);
    return NextResponse.json(
      { error: "Unable to load homepage data." },
      { status: 500 }
    );
  }
}
