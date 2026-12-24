import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { PortalHeader } from "@/components/PortalHeader";
import { PortalFooter } from "@/components/PortalFooter";
import { HomepageClient } from "@/components/HomepageClient";
import { getHomepageData } from "@/lib/homepage";
import { getSessionUser, type SessionUser } from "@/lib/auth";
import { getServerLocale } from "@/lib/i18n-server";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [data, locale, user] = await Promise.all([
    getHomepageData(),
    getServerLocale(),
    getSessionUser().catch((): SessionUser | null => null),
  ]);

  return (
    <>
      <PortalHeader locale={locale} user={user} />
      {data.dbUnavailable && (
        <div
          role="status"
          className="bg-amber-50 border-b border-amber-300 text-amber-950"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-start justify-between gap-3 text-xs">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <p className="font-bold">
                  {locale === "hi"
                    ? "डेटाबेस वर्तमान में अनुपलब्ध है — लाइव डेटा लोड नहीं हो सका।"
                    : "Database currently unavailable — live portal data could not be loaded."}
                </p>
                <p className="text-amber-900/90">
                  {data.dbError ??
                    "Check DATABASE_URL in .env (or start local PostgreSQL with `docker compose up -d`), run `npx prisma db push`, and refresh."}
                </p>
              </div>
            </div>
            <Link
              href="/api/health"
              className="font-mono font-semibold text-amber-900 underline underline-offset-2 hover:text-amber-700 shrink-0"
            >
              /api/health
            </Link>
          </div>
        </div>
      )}
      <HomepageClient data={data} locale={locale} user={user} />
      <PortalFooter locale={locale} />
    </>
  );
}
