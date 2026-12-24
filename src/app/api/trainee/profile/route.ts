import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApprovedRole } from "@/lib/auth";
import { isSafeResourceUrl, normalizeTags, traineeProfileUpdateSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireApprovedRole(["TRAINEE", "ADMIN"]);
  if ("error" in auth) return auth.error;

  const userId = auth.user.id;

  const [user, profile, certificates, enrollments] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        approvalStatus: true,
        division: true,
        employeeCode: true,
      },
    }),
    prisma.traineeProfile.findUnique({
      where: { userId },
      select: {
        cadre: true,
        designation: true,
        qualifications: true,
        workExperience: true,
        subjectInterests: true,
        technicalSkills: true,
        baselineCompleted: true,
        competencyBreakdownJson: true,
        credentialsJson: true,
      },
    }),
    prisma.certificate.findMany({
      where: { traineeId: userId },
      orderBy: { issuedAt: "desc" },
      select: {
        id: true,
        code: true,
        scorePct: true,
        issuedAt: true,
        revokedAt: true,
        course: {
          select: {
            id: true,
            code: true,
            titleEn: true,
            titleHi: true,
            competency: {
              select: { code: true, nameEn: true, nameHi: true },
            },
          },
        },
      },
    }),
    prisma.enrollment.findMany({
      where: { traineeId: userId },
      select: { status: true, progressPct: true },
    }),
  ]);

  const credentials = Array.isArray(profile?.credentialsJson)
    ? profile.credentialsJson
    : [];

  return NextResponse.json(
    {
      user,
      profile: {
        cadre: profile?.cadre ?? "",
        designation: profile?.designation ?? "",
        qualifications: profile?.qualifications ?? "",
        workExperience: profile?.workExperience ?? "",
        subjectInterests: profile?.subjectInterests ?? [],
        technicalSkills: profile?.technicalSkills ?? [],
        baselineCompleted: profile?.baselineCompleted ?? false,
        credentialsJson: credentials,
      },
      certificates: certificates.map((c) => ({
        ...c,
        status: c.revokedAt ? "REVOKED" : "VALID",
        issuedAt: c.issuedAt.toISOString(),
        revokedAt: c.revokedAt?.toISOString() ?? null,
      })),
      enrollmentSummary: {
        total: enrollments.length,
        completed: enrollments.filter((e) => e.status === "COMPLETED").length,
        inProgress: enrollments.filter((e) => e.status === "IN_PROGRESS").length,
      },
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function PATCH(request: Request) {
  const auth = await requireApprovedRole(["TRAINEE", "ADMIN"]);
  if ("error" in auth) return auth.error;

  try {
    const body = await request.json();
    const parsed = traineeProfileUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid profile or credential fields.",
          issues: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    // Allow manual entries (empty fileUrl) OR strictly whitelisted /uploads/* or https:// URLs
    if (parsed.data.credentialsJson) {
      for (const cred of parsed.data.credentialsJson) {
        const u = (cred.fileUrl ?? "").trim();
        if (!u) continue;
        if (u.startsWith("/uploads/")) {
          if (u.includes("..") || u.includes("\\")) {
            return NextResponse.json(
              { error: `Invalid upload path for "${cred.title}".` },
              { status: 400 }
            );
          }
        } else if (!isSafeResourceUrl(u)) {
          return NextResponse.json(
            {
              error: `Credential "${cred.title}" must use an uploaded /uploads/* file or verified https:// link.`,
            },
            { status: 400 }
          );
        }
      }
    }

    const result = await prisma.$transaction(async (tx) => {
      const updatedUser = await tx.user.update({
        where: { id: auth.user.id },
        data: {
          ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
          ...(parsed.data.division !== undefined ? { division: parsed.data.division } : {}),
        },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          approvalStatus: true,
          division: true,
          employeeCode: true,
        },
      });

      const updatedProfile = await tx.traineeProfile.upsert({
        where: { userId: auth.user.id },
        update: {
          ...(parsed.data.cadre !== undefined ? { cadre: parsed.data.cadre } : {}),
          ...(parsed.data.designation !== undefined
            ? { designation: parsed.data.designation }
            : {}),
          ...(parsed.data.qualifications !== undefined
            ? { qualifications: parsed.data.qualifications }
            : {}),
          ...(parsed.data.workExperience !== undefined
            ? { workExperience: parsed.data.workExperience }
            : {}),
          ...(parsed.data.subjectInterests !== undefined
            ? { subjectInterests: normalizeTags(parsed.data.subjectInterests) }
            : {}),
          ...(parsed.data.technicalSkills !== undefined
            ? { technicalSkills: normalizeTags(parsed.data.technicalSkills) }
            : {}),
          ...(parsed.data.credentialsJson !== undefined
            ? { credentialsJson: parsed.data.credentialsJson }
            : {}),
        },
        create: {
          userId: auth.user.id,
          cadre: parsed.data.cadre ?? "",
          designation: parsed.data.designation ?? "",
          qualifications: parsed.data.qualifications ?? "",
          workExperience: parsed.data.workExperience ?? "",
          subjectInterests: normalizeTags(parsed.data.subjectInterests ?? []),
          technicalSkills: normalizeTags(parsed.data.technicalSkills ?? []),
          baselineCompleted: false,
          competencyBreakdownJson: {},
          credentialsJson: parsed.data.credentialsJson ?? [],
        },
      });

      return { user: updatedUser, profile: updatedProfile };
    });

    return NextResponse.json(result);
  } catch (err) {
    console.error("Trainee profile PATCH error:", err);
    return NextResponse.json(
      { error: "Unable to update trainee profile." },
      { status: 500 }
    );
  }
}
