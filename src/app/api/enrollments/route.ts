import { NextResponse } from "next/server";
import type { EnrollmentStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireApprovedRole } from "@/lib/auth";
import { maybeIssueCourseCertificate } from "@/lib/certificates";
import { enrollmentCreateSchema, enrollmentToggleSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireApprovedRole(["TRAINEE", "ADMIN"]);
  if ("error" in auth) return auth.error;

  const traineeId = auth.user.id;

  const [publishedCourses, enrollments, certificates] = await Promise.all([
    prisma.course.findMany({
      where: { isPublished: true },
      orderBy: { updatedAt: "desc" },
      include: {
        competency: {
          select: { id: true, code: true, nameEn: true, nameHi: true, domain: true },
        },
        trainer: {
          select: {
            id: true,
            name: true,
            division: true,
            trainerProfile: { select: { avgRating: true, ratingCount: true } },
          },
        },
        modules: {
          orderBy: { orderIndex: "asc" },
          select: { id: true, durationMinutes: true, type: true, titleEn: true, titleHi: true },
        },
        assessments: {
          where: { isBaseline: false },
          select: { id: true, titleEn: true, titleHi: true },
        },
      },
    }),
    prisma.enrollment.findMany({
      where: { traineeId },
      orderBy: { updatedAt: "desc" },
    }),
    prisma.certificate.findMany({
      where: { traineeId, revokedAt: null },
      select: { code: true, courseId: true, scorePct: true, issuedAt: true },
    }),
  ]);

  const enrMap = new Map(enrollments.map((e) => [e.courseId, e]));
  const certMap = new Map(certificates.map((c) => [c.courseId, c]));

  const catalog = publishedCourses.map((c) => {
    const enr = enrMap.get(c.id);
    const cert = certMap.get(c.id);
    return {
      id: c.id,
      code: c.code || c.competency.code,
      titleEn: c.titleEn,
      titleHi: c.titleHi,
      descriptionEn: c.descriptionEn,
      descriptionHi: c.descriptionHi,
      difficulty: c.difficulty,
      estimatedHours:
        c.estimatedHours ??
        Number(
          (c.modules.reduce((acc, m) => acc + m.durationMinutes, 0) / 60).toFixed(1)
        ),
      competency: c.competency,
      trainer: {
        id: c.trainer.id,
        name: c.trainer.name,
        division: c.trainer.division,
        avgRating: c.trainer.trainerProfile?.avgRating ?? 0,
        ratingCount: c.trainer.trainerProfile?.ratingCount ?? 0,
      },
      moduleCount: c.modules.length,
      totalDurationMinutes: c.modules.reduce((acc, m) => acc + m.durationMinutes, 0),
      linkedAssessments: c.assessments,
      enrolled: Boolean(enr),
      enrollment: enr
        ? {
            id: enr.id,
            status: enr.status,
            progressPct: enr.progressPct,
            completedModuleIds: enr.completedModuleIds,
            enrolledAt: enr.enrolledAt.toISOString(),
            updatedAt: enr.updatedAt.toISOString(),
          }
        : null,
      certificate: cert
        ? {
            code: cert.code,
            scorePct: cert.scorePct,
            issuedAt: cert.issuedAt.toISOString(),
          }
        : null,
    };
  });

  const myEnrollments = catalog.filter((c) => c.enrolled);

  return NextResponse.json(
    { enrollments: myEnrollments, catalog },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(request: Request) {
  const auth = await requireApprovedRole(["TRAINEE", "ADMIN"]);
  if ("error" in auth) return auth.error;

  try {
    const body = await request.json();
    const parsed = enrollmentCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "courseId is required." }, { status: 400 });
    }

    const course = await prisma.course.findFirst({
      where: { id: parsed.data.courseId, isPublished: true },
      select: { id: true, titleEn: true },
    });

    if (!course) {
      return NextResponse.json(
        { error: "Published course not found or unavailable for enrollment." },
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

    return NextResponse.json(
      {
        enrollment: {
          ...enrollment,
          enrolledAt: enrollment.enrolledAt.toISOString(),
          updatedAt: enrollment.updatedAt.toISOString(),
        },
      },
      { status: 201 }
    );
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
    const parsed = enrollmentToggleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "courseId and moduleId are required." },
        { status: 400 }
      );
    }

    const { courseId, moduleId } = parsed.data;
    const traineeId = auth.user.id;

    const [course, enrollment] = await Promise.all([
      prisma.course.findUnique({
        where: { id: courseId },
        select: { id: true, modules: { select: { id: true } } },
      }),
      prisma.enrollment.findUnique({
        where: { traineeId_courseId: { traineeId, courseId } },
      }),
    ]);

    if (!course) {
      return NextResponse.json({ error: "Course not found." }, { status: 404 });
    }
    if (!enrollment) {
      return NextResponse.json(
        { error: "Please enroll in this course before tracking progress." },
        { status: 403 }
      );
    }

    const validModuleIds = new Set(course.modules.map((m) => m.id));
    if (!validModuleIds.has(moduleId)) {
      return NextResponse.json(
        { error: "Module does not belong to this course." },
        { status: 400 }
      );
    }

    const completedSet = new Set(
      enrollment.completedModuleIds.filter((id) => validModuleIds.has(id))
    );

    if (parsed.data.completed === true) {
      completedSet.add(moduleId);
    } else if (parsed.data.completed === false) {
      completedSet.delete(moduleId);
    } else if (completedSet.has(moduleId)) {
      completedSet.delete(moduleId);
    } else {
      completedSet.add(moduleId);
    }

    const nextCompleted = Array.from(completedSet);
    const totalModules = Math.max(1, validModuleIds.size);
    const progressPct = Math.round((nextCompleted.length / totalModules) * 100);

    let status: EnrollmentStatus = "ENROLLED";
    if (progressPct >= 100) {
      status = "COMPLETED";
    } else if (progressPct > 0) {
      status = "IN_PROGRESS";
    }

    const updated = await prisma.enrollment.update({
      where: { id: enrollment.id },
      data: {
        completedModuleIds: nextCompleted,
        progressPct,
        status,
      },
    });

    const certificate =
      progressPct === 100 ? await maybeIssueCourseCertificate(traineeId, courseId) : null;

    return NextResponse.json({
      enrollment: {
        ...updated,
        enrolledAt: updated.enrolledAt.toISOString(),
        updatedAt: updated.updatedAt.toISOString(),
      },
      certificate,
    });
  } catch (err) {
    console.error("Enrollment PATCH error:", err);
    return NextResponse.json({ error: "Unable to update module progress." }, { status: 500 });
  }
}
