import { PortalHeader } from "@/components/PortalHeader";
import { PortalFooter } from "@/components/PortalFooter";
import { HomepageClient } from "@/components/HomepageClient";
import { getSessionUser } from "@/lib/auth";
import { getServerLocale } from "@/lib/i18n-server";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [locale, user] = await Promise.all([
    getServerLocale(),
    getSessionUser(),
  ]);

  return (
    <>
      <PortalHeader locale={locale} user={user} />
      <HomepageClient locale={locale} user={user} />
      <PortalFooter locale={locale} />
    </>
  );
}
