import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApprovedRole } from "@/lib/auth";
import { isSafeNoticeLink } from "@/lib/validation";

const noticeUpdateSchema = z.object({
  titleEn: z.string().trim().min(3).max(200).optional(),
  titleHi: z.string().trim().max(200).optional(),
  bodyEn: z.string().trim().min(5).max(2000).optional(),
  bodyHi: z.string().trim().max(2000).optional(),
  category: z.enum(["ANNOUNCEMENT", "NOTIFICATION", "ACHIEVEMENT", "NEW_CONTENT"]).optional(),
  linkUrl: z.string().trim().max(500).nullable().optional(),
  isPinned: z.boolean().optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApprovedRole(["ADMIN"]);
  if ("error" in auth) return auth.error;

  const { id } = await context.params;
  try {
    const body = await request.json();
    const parsed = noticeUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid notice update payload." }, { status: 400 });
    }

    if (parsed.data.linkUrl && parsed.data.linkUrl.trim() && !isSafeNoticeLink(parsed.data.linkUrl)) {
      return NextResponse.json(
        { error: "Notice link must be a relative route (/...) or https:// URL." },
        { status: 400 }
      );
    }

    const updated = await prisma.homepageNotice.update({
      where: { id },
      data: {
        ...(parsed.data.titleEn !== undefined ? { titleEn: parsed.data.titleEn } : {}),
        ...(parsed.data.titleHi !== undefined ? { titleHi: parsed.data.titleHi } : {}),
        ...(parsed.data.bodyEn !== undefined ? { bodyEn: parsed.data.bodyEn } : {}),
        ...(parsed.data.bodyHi !== undefined ? { bodyHi: parsed.data.bodyHi } : {}),
        ...(parsed.data.category !== undefined ? { category: parsed.data.category } : {}),
        ...(parsed.data.linkUrl !== undefined
          ? { linkUrl: parsed.data.linkUrl?.trim() || null }
          : {}),
        ...(parsed.data.isPinned !== undefined ? { isPinned: parsed.data.isPinned } : {}),
      },
    });

    return NextResponse.json({ notice: updated });
  } catch (err) {
    console.error("Admin notice PATCH error:", err);
    return NextResponse.json({ error: "Unable to update notice." }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApprovedRole(["ADMIN"]);
  if ("error" in auth) return auth.error;

  const { id } = await context.params;
  try {
    await prisma.homepageNotice.delete({ where: { id } });
    return NextResponse.json({ deleted: true, id });
  } catch (err) {
    console.error("Admin notice DELETE error:", err);
    return NextResponse.json({ error: "Notice not found." }, { status: 404 });
  }
}
