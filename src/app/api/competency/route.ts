import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApprovedRole } from "@/lib/auth";
import { getCompetencyGapAnalysis } from "@/lib/competency";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireApprovedRole(["TRAINEE", "TRAINER", "ADMIN"]);
  if ("error" in auth) return auth.error;

  if (auth.user.role === "TRAINEE") {
    const gapAnalysis = await getCompetencyGapAnalysis(auth.user.id);
    return NextResponse.json(gapAnalysis, { headers: { "Cache-Control": "no-store" } });
  }

  const competencies = await prisma.competency.findMany({
    orderBy: { code: "asc" },
    include: {
      _count: {
        select: {
          courses: true,
          libraryResources: true,
          assessments: true,
        },
      },
    },
  });

  return NextResponse.json({ competencies }, { headers: { "Cache-Control": "no-store" } });
}
