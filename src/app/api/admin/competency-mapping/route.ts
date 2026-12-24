import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApprovedRole } from "@/lib/auth";
import { getCompetencyMappingData } from "@/lib/competency-mapping";

export const dynamic = "force-dynamic";

const reassignSchema = z.object({
  courseId: z.string().trim().min(1),
  trainerId: z.string().trim().min(1),
});

export async function GET() {
  const auth = await requireApprovedRole(["ADMIN"]);
  if ("error" in auth) return auth.error;

  try {
    const data = await getCompetencyMappingData();
    return NextResponse.json(data, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    console.error("Competency mapping GET error:", err);
    return NextResponse.json(
      { error: "Unable to compute competency trainer mapping." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  const auth = await requireApprovedRole(["ADMIN"]);
  if ("error" in auth) return auth.error;

  try {
    const body = await request.json();
    const parsed = reassignSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Both courseId and trainerId are required." },
        { status: 400 }
      );
    }

    const [course, trainer] = await Promise.all([
      prisma.course.findUnique({ where: { id: parsed.data.courseId }, select: { id: true } }),
      prisma.user.findUnique({
        where: { id: parsed.data.trainerId },
        select: { id: true, role: true, approvalStatus: true, name: true },
      }),
    ]);

    if (!course) {
      return NextResponse.json({ error: "Course not found." }, { status: 404 });
    }
    if (!trainer || trainer.role !== "TRAINER" || trainer.approvalStatus !== "APPROVED") {
      return NextResponse.json(
        { error: "Selected user must be an APPROVED trainer." },
        { status: 400 }
      );
    }

    const updated = await prisma.course.update({
      where: { id: course.id },
      data: { trainerId: trainer.id },
      include: {
        trainer: { select: { id: true, name: true, email: true, division: true } },
        competency: { select: { id: true, code: true, nameEn: true, nameHi: true } },
      },
    });

    const refreshed = await getCompetencyMappingData();
    return NextResponse.json({ course: updated, mapping: refreshed });
  } catch (err) {
    console.error("Competency mapping PATCH error:", err);
    return NextResponse.json({ error: "Unable to reassign trainer." }, { status: 500 });
  }
}
