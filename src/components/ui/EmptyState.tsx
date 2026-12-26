import type { ReactNode } from "react";
import Link from "next/link";
import { AlertTriangle, Database, Inbox } from "lucide-react";
import type { DatabaseTargetHint } from "@/lib/prisma";
import type { Locale } from "@/lib/i18n";

interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: ReactNode;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({
  title,
  description,
  icon,
  action,
  className = "",
}: EmptyStateProps) {
  return (
    <div
      className={`card-surface rounded-md border-dashed border-edge-strong px-6 py-12 text-center space-y-3 ${className}`}
    >
      <div className="w-11 h-11 rounded-md bg-elevated border border-edge text-ink-muted flex items-center justify-center mx-auto">
        {icon ?? <Inbox className="w-5 h-5" />}
      </div>
      <h3 className="text-base font-bold text-ink">{title}</h3>
      {description && (
        <p className="text-sm text-ink-muted max-w-md mx-auto leading-relaxed">{description}</p>
      )}
      {action && <div className="pt-2">{action}</div>}
    </div>
  );
}

interface DbStatusBannerProps {
  locale: Locale;
  dbTarget?: DatabaseTargetHint;
  dbError?: string;
}

export function DbStatusBanner({ locale, dbTarget, dbError }: DbStatusBannerProps) {
  const headline = (() => {
    if (dbTarget === "local") {
      return locale === "hi"
        ? "स्थानीय PostgreSQL (localhost:5432) अभी चालू नहीं है — `docker compose up -d` चलाएँ।"
        : "Local PostgreSQL (localhost:5432) is not running yet — start it with `docker compose up -d`.";
    }
    if (dbTarget === "neon") {
      return locale === "hi"
        ? "Neon PostgreSQL अभी अनुपलब्ध है — नेटवर्क पहुँच जांचें और अपना Neon प्रोजेक्ट सक्रिय करें।"
        : "Neon PostgreSQL is currently unreachable — check network access and wake your Neon project.";
    }
    if (dbTarget === "placeholder" || dbTarget === "missing") {
      return locale === "hi"
        ? ".env में वास्तविक DATABASE_URL सेट करें (प्लेसहोल्डर होस्ट P1001 त्रुटि देता है)।"
        : "Set a real DATABASE_URL in .env (placeholder hosts fail with Prisma P1001).";
    }
    return locale === "hi"
      ? "डेटाबेस वर्तमान में अनुपलब्ध है — लाइव डेटा लोड नहीं हो सका।"
      : "Database currently unavailable — live portal data could not be loaded.";
  })();

  return (
    <div
      role="status"
      className="bg-status-warn-bg border-b border-status-warn-border text-status-warn-fg"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
        <div className="flex items-start gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded-sm bg-gold-soft border border-gold-border flex items-center justify-center shrink-0 mt-0.5">
            {dbTarget === "local" ? (
              <Database className="w-3.5 h-3.5 text-gold" />
            ) : (
              <AlertTriangle className="w-3.5 h-3.5 text-gold" />
            )}
          </div>
          <div className="space-y-0.5 min-w-0">
            <p className="font-semibold">{headline}</p>
            <p className="text-xs opacity-90 leading-relaxed">
              {dbError ??
                "Clear any stale shell DATABASE_URL override, check .env, and run `npx prisma db push`."}
            </p>
          </div>
        </div>
        <Link
          href="/api/health"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-surface border border-status-warn-border font-mono text-xs font-semibold text-status-warn-fg hover:border-gold shrink-0"
        >
          /api/health
        </Link>
      </div>
    </div>
  );
}

export function DbUnavailableState({
  locale,
  dbTarget,
  dbError,
  pageTitle,
}: DbStatusBannerProps & { pageTitle: string }) {
  return (
    <>
      <DbStatusBanner locale={locale} dbTarget={dbTarget} dbError={dbError} />
      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <EmptyState
          icon={<Database className="w-6 h-6 text-gold" />}
          title={`${pageTitle} — Database Temporarily Unreachable`}
          description={
            dbError ??
            "Could not reach PostgreSQL. If using Neon, wait a moment for the branch to wake and refresh. If using local Docker Postgres, run `docker compose up -d`."
          }
          action={
            <div className="flex flex-wrap justify-center gap-2.5">
              <a
                href=""
                className="px-4 py-2 rounded-md bg-accent hover:bg-accent-hover text-accent-fg text-sm font-semibold"
              >
                Retry Page
              </a>
              <Link
                href="/"
                className="px-4 py-2 rounded-md border border-edge-strong text-ink text-sm font-semibold hover:bg-elevated"
              >
                Back to Home
              </Link>
            </div>
          }
        />
      </main>
    </>
  );
}
