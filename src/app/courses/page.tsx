import { PortalHeader } from "@/components/PortalHeader";
import { PortalFooter } from "@/components/PortalFooter";
import { CoursesCatalogClient } from "@/components/CoursesCatalogClient";
import { DbStatusBanner } from "@/components/ui/EmptyState";
import { getHomepageData } from "@/lib/homepage";
import { getSessionUser } from "@/lib/auth";
import { getServerLocale } from "@/lib/i18n-server";

export const dynamic = "force-dynamic";

export default async function CoursesDiscoveryPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const [data, locale, user, sp] = await Promise.all([
    getHomepageData(),
    getServerLocale(),
    getSessionUser(),
    searchParams,
  ]);

  return (
    <>
      <PortalHeader locale={locale} user={user} />
      {data.dbUnavailable && (
        <DbStatusBanner
          locale={locale}
          dbTarget={data.dbTarget}
          dbError={data.dbError}
        />
      )}
      <CoursesCatalogClient
        locale={locale}
        courses={data.featuredCourses}
        domains={data.domains}
        initialQuery={typeof sp?.q === "string" ? sp.q : ""}
      />
      <PortalFooter locale={locale} />
    </>
  );
}
