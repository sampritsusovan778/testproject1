import { PortalHeader } from "@/components/PortalHeader";
import { PortalFooter } from "@/components/PortalFooter";
import { SettingsClient } from "@/components/SettingsClient";
import { getSessionUser } from "@/lib/auth";
import { getServerLocale } from "@/lib/i18n-server";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const [user, locale] = await Promise.all([getSessionUser(), getServerLocale()]);

  return (
    <>
      <PortalHeader locale={locale} user={user} />
      <SettingsClient locale={locale} user={user} />
      <PortalFooter locale={locale} />
    </>
  );
}
