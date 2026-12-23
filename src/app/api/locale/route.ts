import { NextResponse } from "next/server";
import { z } from "zod";
import { LOCALE_COOKIE_NAME } from "@/lib/i18n";

const localeBodySchema = z.object({
  locale: z.enum(["en", "hi"]),
});

export async function POST(request: Request) {
  try {
    const json = await request.json();
    const parsed = localeBodySchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid locale. Use 'en' or 'hi'." },
        { status: 400 }
      );
    }

    const response = NextResponse.json({ locale: parsed.data.locale });
    const proto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
    const isHttps = proto ? proto === "https" : request.url.startsWith("https://");
    response.cookies.set({
      name: LOCALE_COOKIE_NAME,
      value: parsed.data.locale,
      httpOnly: false,
      sameSite: "lax",
      secure: isHttps,
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });
    return response;
  } catch {
    return NextResponse.json({ error: "Malformed request body." }, { status: 400 });
  }
}
