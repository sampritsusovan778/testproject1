"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, Clock, LogOut, RefreshCw, XCircle } from "lucide-react";
import type { HeaderUser } from "@/components/PortalHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import type { Locale } from "@/lib/i18n";

interface PendingApprovalClientProps {
  initialUser: HeaderUser;
  locale: Locale;
}

export function PendingApprovalClient({ initialUser, locale }: PendingApprovalClientProps) {
  const router = useRouter();
  const [user, setUser] = useState(initialUser);
  const [checking, setChecking] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  async function refreshStatus() {
    setChecking(true);
    setStatusMessage(null);
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (!res.ok) {
        router.push("/login/trainer");
        return;
      }
      const json = await res.json();
      if (json.user) {
        setUser(json.user);
        if (json.user.approvalStatus === "APPROVED" && json.redirectTo) {
          router.push(json.redirectTo);
          router.refresh();
          return;
        }
        setStatusMessage(
          locale === "hi"
            ? `स्थिति अपडेट की गई: ${json.user.approvalStatus}`
            : `Status checked: ${json.user.approvalStatus}`
        );
      }
    } finally {
      setChecking(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  const isRejected = user.approvalStatus === "REJECTED";

  return (
    <main id="main-content" className="flex-1 flex items-center justify-center px-4 py-12">
      <div className="max-w-xl w-full card-surface rounded-md overflow-hidden">
        <div
          className={`px-6 py-6 border-b ${
            isRejected
              ? "bg-status-err-bg text-status-err-fg border-status-err-border"
              : "bg-inverse text-ink-inverse border-edge-strong"
          }`}
        >
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider">
              {isRejected ? (
                <XCircle className="w-4 h-4" />
              ) : (
                <Clock className="w-4 h-4 text-[#c9a44c]" />
              )}
              <span>Access Governance Gate</span>
            </div>
            <StatusBadge status={user.approvalStatus} />
          </div>
          <h1 className="font-editorial text-2xl font-semibold">
            {isRejected
              ? locale === "hi"
                ? "खाता अनुमोदन अस्वीकृत"
                : "Account Access Rejected"
              : locale === "hi"
                ? "नोडल प्रशासक अनुमोदन लंबित"
                : "Pending Nodal Administrator Approval"}
          </h1>
        </div>

        <div className="p-6 space-y-5">
          <div className="grid grid-cols-3 gap-2 text-center text-xs">
            <div className="rounded-md bg-status-ok-bg border border-status-ok-border p-3 text-status-ok-fg font-semibold">
              <CheckCircle2 className="w-4 h-4 mx-auto mb-1" />
              Registered
            </div>
            <div
              className={`rounded-md border p-3 font-semibold ${
                isRejected
                  ? "bg-status-err-bg border-status-err-border text-status-err-fg"
                  : "bg-status-warn-bg border-status-warn-border text-status-warn-fg"
              }`}
            >
              {isRejected ? (
                <XCircle className="w-4 h-4 mx-auto mb-1" />
              ) : (
                <Clock className="w-4 h-4 mx-auto mb-1" />
              )}
              {isRejected ? "Declined" : "Admin Review"}
            </div>
            <div className="rounded-md bg-elevated border border-edge p-3 text-ink-muted font-semibold">
              <CheckCircle2 className="w-4 h-4 mx-auto mb-1" />
              Workspace Active
            </div>
          </div>

          <div className="rounded-md bg-canvas border border-edge p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <div>
              <p className="text-xs uppercase font-semibold text-ink-muted">Name</p>
              <p className="font-semibold text-ink mt-0.5">{user.name}</p>
            </div>
            <div>
              <p className="text-xs uppercase font-semibold text-ink-muted">Requested Role</p>
              <p className="font-semibold text-ink mt-0.5">{user.role}</p>
            </div>
            <div>
              <p className="text-xs uppercase font-semibold text-ink-muted">Email</p>
              <p className="font-mono text-xs text-ink mt-0.5 truncate">{user.email}</p>
            </div>
            <div>
              <p className="text-xs uppercase font-semibold text-ink-muted">Division</p>
              <p className="font-semibold text-ink mt-0.5">{user.division}</p>
            </div>
          </div>

          <p className="text-sm text-ink-secondary leading-relaxed">
            {isRejected
              ? locale === "hi"
                ? "आपके पंजीकरण अनुरोध को MoES/IMD नोडल प्रशासक द्वारा अस्वीकार कर दिया गया है।"
                : "Your account request was declined by the MoES/IMD Nodal Administrator. Please contact your regional training coordinator for review."
              : locale === "hi"
                ? "सुरक्षा नीति के अनुसार, कार्यक्षेत्र और API पहुँच नोडल प्रशासक द्वारा सत्यापन के बाद ही सक्रिय की जाती है।"
                : "Under MoES/IMD access governance, workspace routes and authoring APIs remain locked until your account is approved by the Nodal Administrator."}
          </p>

          {statusMessage && (
            <div
              role="status"
              aria-live="polite"
              className="text-xs font-semibold text-status-info-fg bg-status-info-bg border border-status-info-border rounded-md px-3 py-2"
            >
              {statusMessage}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={refreshStatus}
              disabled={checking}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-accent hover:bg-accent-hover text-accent-fg text-sm font-semibold cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-4 h-4 ${checking ? "animate-spin" : ""}`} />
              <span>{locale === "hi" ? "स्थिति रिफ्रेश करें" : "Refresh Status"}</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-md border border-status-err-border text-status-err-fg hover:bg-status-err-bg text-sm font-semibold cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>{locale === "hi" ? "लॉग आउट" : "Logout"}</span>
            </button>
            <Link href="/" className="text-sm font-semibold text-accent hover:underline ml-auto">
              {locale === "hi" ? "मुख्य पृष्ठ" : "Back to Home"}
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
