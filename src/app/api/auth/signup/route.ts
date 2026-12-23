import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { attachSessionCookie, hashPassword } from "@/lib/auth";
import { signupSchema } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const body = await request.json();

    // Explicitly reject any attempt to self-register as ADMIN
    if (body?.role && String(body.role).toUpperCase() === "ADMIN") {
      return NextResponse.json(
        { error: "Admin self-registration is disabled. Contact MoES Nodal IT." },
        { status: 403 }
      );
    }

    const parsed = signupSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Please check all registration fields. Password must be at least 8 characters.",
          issues: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase();
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { error: "An account with this institutional email already exists." },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(parsed.data.password);

    const created = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email,
          name: parsed.data.name,
          passwordHash,
          role: parsed.data.role,
          approvalStatus: "PENDING",
          division: parsed.data.division,
        },
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          approvalStatus: true,
          division: true,
        },
      });

      if (parsed.data.role === "TRAINEE") {
        await tx.traineeProfile.create({
          data: {
            userId: user.id,
            cadre: parsed.data.cadre?.trim() || "Scientific Assistant Cadre",
            designation: parsed.data.designation?.trim() || "Scientific Assistant",
            baselineCompleted: false,
            competencyBreakdownJson:
              parsed.data.skillsTags && parsed.data.skillsTags.length > 0
                ? { _declaredSkills: parsed.data.skillsTags }
                : {},
            credentialsJson: [],
          },
        });
      } else {
        await tx.trainerProfile.create({
          data: {
            userId: user.id,
            qualifications: parsed.data.qualifications?.trim() || "IMD Faculty Applicant",
            experienceYears: parsed.data.experienceYears ?? 0,
            bio: parsed.data.bio?.trim() || "",
            subjectExpertiseTags: parsed.data.subjectExpertiseTags ?? [],
            avgRating: 0,
            ratingCount: 0,
          },
        });
      }

      return user;
    });

    const response = NextResponse.json(
      { user: created, redirectTo: "/pending-approval" },
      { status: 201 }
    );
    attachSessionCookie(response, { id: created.id, role: created.role }, request);
    return response;
  } catch (err) {
    console.error("Signup error:", err);
    return NextResponse.json(
      { error: "Unable to create account right now." },
      { status: 500 }
    );
  }
}
