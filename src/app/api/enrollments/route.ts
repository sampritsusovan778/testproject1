import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApprovedRole } from "@/lib/auth";
import { issueCertificateIfEligible } from "@/lib/certificates";

export const dynamic = "force-dynamic";

const enrollSchema = z.object({
  courseId: z.string().trim().min(1),
});

const toggleModuleSchema = z.object({
  courseId: z.string().trim().min(1),
  moduleId: z.string().trim().min(1),
  completed: z.boolean().optional(),
});

export async function GET() {
  const auth = await requireApprovedRole(["TRAINEE", "TRAINER", "ADMIN"]);
  if ("error" in auth) return auth.error;

  const where =
    auth.user.role === "ADMIN"
      ? {}
      : auth.user.role === "TRAINER"
        ? { course: { trainerId: auth.user.id } }
        : { traineeId: auth.user.id };

  const enrollments = await prisma.enrollment.findMany({
    where,
    orderBy: { updatedAt: "desc" },
    include: {
      trainee: {
        select: { id: true, name: true, email: true, division: true },
      },
      course: {
        select: {
          id: true,
          titleEn: true,
          titleHi: true,
          difficulty: true,
          competency: { select: { code: true, nameEn: true, nameHi: true } },
          modules: { select: { id: true, durationMinutes: true } },
        },
      },
    },
  });

  return NextResponse.json({ enrollments }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const auth = await requireApprovedRole(["TRAINEE", "ADMIN"]);
  if ("error" in auth) return auth.error;

  try {
    const body = await request.json();
    const parsed = enrollSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "courseId is required." }, { status: 400 });
    }

    const course = await prisma.course.findUnique({
      where: { id: parsed.data.courseId },
      select: { id: true, isPublished: true },
    });
    if (!course || !course.isPublished) {
      return NextResponse.json(
        { error: "Course is not available for enrollment." },
        { status: 404 }
      );
    }

    const enrollment = await prisma.enrollment.upsert({
      where: {
        traineeId_courseId: {
          traineeId: auth.user.id,
          courseId: course.id,
        },
      },
      update: {},
      create: {
        traineeId: auth.user.id,
        courseId: course.id,
        status: "ENROLLED",
        progressPct: 0,
        completedModuleIds: [],
      },
    });

    return NextResponse.json({ enrollment }, { status: 201 });
  } catch (err) {
    console.error("Enrollment POST error:", err);
    return NextResponse.json({ error: "Unable to enroll in course." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const auth = await requireApprovedRole(["TRAINEE", "ADMIN"]);
  if ("error" in auth) return auth.error;

  try {
    const body = await request.json();
    const parsed = toggleModuleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "courseId and moduleId are required." },
        { status: 400 }
      );
    }

    const { courseId, moduleId } = parsed.data;
    const course = await prisma.course.findUnique({
      where: { id: courseId },
      select: {
        id: true,
        isPublished: true,
        modules: { select: { id: true } },
      },
    });
    if (!course || !course.isPublished) {
      return NextResponse.json({ error: "Course not found." }, { status: 404 });
    }

    const validModuleIds = new Set(course.modules.map((m) => m.id));
    if (!validModuleIds.has(moduleId)) {
      return NextResponse.json({ error: "Module does not belong to this course." }, { status: 400 });
    }

    const existing = await prisma.enrollment.findUnique({
      where: {
        traineeId_courseId: { traineeId: auth.user.id, courseId },
      },
    });

    const currentSet = new Set(
      (existing?.completedModuleIds ?? []).filter((mid) => validModuleIds.has(mid))
    );

    const shouldComplete =
      typeof parsed.data.completed === "boolean"
        ? parsed.data.completed
        : !currentSet.has(moduleId);

    if (shouldComplete) currentSet.add(moduleId);
    else currentSet.delete(moduleId);

    const completedModuleIds = Array.from(currentSet);
    const totalModules = Math.max(1, course.modules.length);
    const progressPct = Math.round((completedModuleIds.length / totalModules) * 100);
    const status =
      progressPct >= 100
        ? "COMPLETED"
        : completedModuleIds.length > 0
          ? "IN_PROGRESS"
          : "ENROLLED";

    const enrollment = await prisma.enrollment.upsert({
      where: {
        traineeId_courseId: { traineeId: auth.user.id, courseId },
      },
      update: {
        completedModuleIds,
        progressPct,
        status,
      },
      create: {
        traineeId: auth.user.id,
        courseId,
        completedModuleIds,
        progressPct,
        status,
      },
    });

    let issuedCertificate = null;
    if (progressPct >= 100) {
      issuedCertificate = await issueCertificateIfEligible({
        traineeId: auth.user.id,
        courseId,
      });
    }

    return NextResponse.json({ enrollment, issuedCertificate });
  } catch (err) {
    console.error("Enrollment PATCH error:", err);
    return NextResponse.json({ error: "Unable to update module progress." }, { status: 500 });
  }
}
