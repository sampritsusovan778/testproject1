import { PortalHeader } from "@/components/PortalHeader";
import { PortalFooter } from "@/components/PortalFooter";
import { HomepageClient } from "@/components/HomepageClient";
import { getHomepageData } from "@/lib/homepage";
import { getSessionUser } from "@/lib/auth";
import { getServerLocale } from "@/lib/i18n-server";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [data, user, locale] = await Promise.all([
    getHomepageData(),
    getSessionUser(),
    getServerLocale(),
  ]);

  return (
    <>
      <PortalHeader locale={locale} user={user} />
      <HomepageClient data={data} locale={locale} user={user} />
      <PortalFooter locale={locale} />
    </>
  );
}
