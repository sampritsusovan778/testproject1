import { redirect } from "next/navigation";
import { PortalHeader } from "@/components/PortalHeader";
import { PortalFooter } from "@/components/PortalFooter";
import { AdminDashboardClient } from "@/components/AdminDashboardClient";
import { getSessionUser } from "@/lib/auth";
import { getServerLocale } from "@/lib/i18n-server";
import { getAdminAnalytics } from "@/lib/analytics";
import { getCompetencyMappingData } from "@/lib/competency-mapping";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const [user, locale] = await Promise.all([getSessionUser(), getServerLocale()]);

  if (!user) redirect("/login/admin");
  if (user.approvalStatus !== "APPROVED") redirect("/pending-approval");
  if (user.role !== "ADMIN") redirect(user.role === "TRAINER" ? "/trainer" : "/trainee");

  const [analytics, mappingData, users, notices, certificates] = await Promise.all([
    getAdminAnalytics(),
    getCompetencyMappingData(),
    prisma.user.findMany({
      orderBy: [{ approvalStatus: "asc" }, { createdAt: "desc" }],
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        approvalStatus: true,
        division: true,
        createdAt: true,
      },
    }),
    prisma.homepageNotice.findMany({
      orderBy: [{ isPinned: "desc" }, { createdAt: "desc" }],
    }),
    prisma.certificate.findMany({
      orderBy: { issuedAt: "desc" },
      include: {
        trainee: { select: { name: true, division: true } },
        course: { select: { titleEn: true } },
      },
    }),
  ]);

  return (
    <>
      <PortalHeader locale={locale} user={user} />
      <AdminDashboardClient
        locale={locale}
        adminName={user.name}
        analytics={analytics}
        initialUsers={users.map((u) => ({
          ...u,
          createdAt: u.createdAt.toISOString(),
        }))}
        initialMapping={mappingData.courses}
        initialNotices={notices.map((n) => ({
          ...n,
          createdAt: n.createdAt.toISOString(),
        }))}
        initialCertificates={certificates.map((c) => ({
          id: c.id,
          code: c.code,
          scorePct: c.scorePct,
          issuedAt: c.issuedAt.toISOString(),
          revokedAt: c.revokedAt?.toISOString() ?? null,
          traineeName: c.trainee.name,
          division: c.trainee.division,
          courseTitleEn: c.course.titleEn,
        }))}
      />
      <PortalFooter locale={locale} />
    </>
  );
}
