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

  return <HomepageClient data={data} locale={locale} user={user} />;
}
