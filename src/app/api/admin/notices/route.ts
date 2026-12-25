import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApprovedRole } from "@/lib/auth";
import { isSafeNoticeLink } from "@/lib/validation";

export const dynamic = "force-dynamic";

const noticeCreateSchema = z.object({
  titleEn: z.string().trim().min(3).max(200),
  titleHi: z.string().trim().max(200).optional().default(""),
  bodyEn: z.string().trim().min(5).max(2000),
  bodyHi: z.string().trim().max(2000).optional().default(""),
  category: z.enum(["ANNOUNCEMENT", "NOTIFICATION", "ACHIEVEMENT", "NEW_CONTENT"]),
  linkUrl: z.string().trim().max(600).nullable().optional(),
  isPinned: z.boolean().optional().default(false),
});

export async function GET() {
  const auth = await requireApprovedRole(["ADMIN"]);
  if ("error" in auth) return auth.error;

  const notices = await prisma.homepageNotice.findMany({
    orderBy: [{ isPinned: "desc" }, { createdAt: "desc" }],
  });

  return NextResponse.json(
    {
      notices: notices.map((n) => ({ ...n, createdAt: n.createdAt.toISOString() })),
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(request: Request) {
  const auth = await requireApprovedRole(["ADMIN"]);
  if ("error" in auth) return auth.error;

  try {
    const body = await request.json();
    const parsed = noticeCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid notice fields.", issues: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const linkUrl = parsed.data.linkUrl?.trim() || null;
    if (linkUrl && !isSafeNoticeLink(linkUrl)) {
      return NextResponse.json(
        {
          error:
            "Unsafe linkUrl rejected. Only internal paths starting with '/' or valid https:// URLs are allowed.",
        },
        { status: 400 }
      );
    }

    const created = await prisma.homepageNotice.create({
      data: {
        titleEn: parsed.data.titleEn,
        titleHi: parsed.data.titleHi || parsed.data.titleEn,
        bodyEn: parsed.data.bodyEn,
        bodyHi: parsed.data.bodyHi || parsed.data.bodyEn,
        category: parsed.data.category,
        linkUrl,
        isPinned: parsed.data.isPinned ?? false,
      },
    });

    return NextResponse.json(
      { notice: { ...created, createdAt: created.createdAt.toISOString() } },
      { status: 201 }
    );
  } catch (err) {
    console.error("Admin notices POST error:", err);
    return NextResponse.json({ error: "Unable to publish notice." }, { status: 500 });
  }
}
