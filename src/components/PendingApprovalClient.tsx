"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Clock, LogOut, RefreshCw, XCircle } from "lucide-react";
import type { HeaderUser } from "@/components/PortalHeader";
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
            : `Status refreshed: ${json.user.approvalStatus}`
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
    <main className="flex-1 flex items-center justify-center px-4 py-12">
      <div className="max-w-lg w-full bg-white border border-[#dbe3ec] rounded-lg shadow-sm overflow-hidden">
        <div
          className={`px-6 py-5 text-white border-b-4 ${
            isRejected ? "bg-red-900 border-red-400" : "bg-[#0b2545] border-amber-400"
          }`}
        >
          <div className="flex items-center gap-2 mb-1">
            {isRejected ? (
              <XCircle className="w-5 h-5 text-red-200" />
            ) : (
              <Clock className="w-5 h-5 text-amber-300" />
            )}
            <span className="text-xs font-bold uppercase tracking-wider">
              {user.approvalStatus}
            </span>
          </div>
          <h1 className="text-xl font-bold">
            {isRejected
              ? locale === "hi"
                ? "खाता अनुमोदन अस्वीकृत"
                : "Account Access Rejected"
              : locale === "hi"
                ? "नोडल प्रशासक अनुमोदन लंबित"
                : "Pending Nodal Administrator Approval"}
          </h1>
        </div>

        <div className="p-6 space-y-4">
          <div className="rounded-md bg-slate-50 border border-slate-200 p-4 space-y-1.5 text-xs">
            <p className="text-slate-700">
              <strong className="text-[#0b2545]">Name:</strong> {user.name}
            </p>
            <p className="text-slate-700">
              <strong className="text-[#0b2545]">Email:</strong> {user.email}
            </p>
            <p className="text-slate-700">
              <strong className="text-[#0b2545]">Requested Role:</strong> {user.role}
            </p>
            <p className="text-slate-700">
              <strong className="text-[#0b2545]">Division:</strong> {user.division}
            </p>
          </div>

          <p className="text-xs text-slate-600 leading-relaxed">
            {isRejected
              ? locale === "hi"
                ? "आपके पंजीकरण अनुरोध को MoES/IMD नोडल प्रशासक द्वारा अस्वीकार कर दिया गया है।"
                : "Your account request was declined by the MoES/IMD Nodal Administrator. Please reach out to your regional training coordinator for review."
              : locale === "hi"
                ? "सुरक्षा नीति के अनुसार, कार्यक्षेत्र और API पहुँच नोडल प्रशासक द्वारा सत्यापन के बाद ही सक्रिय की जाती है।"
                : "Under MoES/IMD access governance, workspace routes and authoring APIs remain locked until your account is verified and approved by the Nodal Administrator."}
          </p>

          {statusMessage && (
            <p className="text-xs font-semibold text-[#0e7490] bg-cyan-50 border border-cyan-200 rounded-md px-3 py-2">
              {statusMessage}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={refreshStatus}
              disabled={checking}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#0e7490] hover:bg-[#0891b2] text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${checking ? "animate-spin" : ""}`} />
              <span>{locale === "hi" ? "स्थिति रिफ्रेश करें" : "Refresh Status"}</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-md border border-red-200 text-red-700 hover:bg-red-50 text-xs font-semibold transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{locale === "hi" ? "लॉग आउट" : "Logout"}</span>
            </button>
            <Link
              href="/"
              className="text-xs font-semibold text-[#0b2545] hover:underline ml-auto"
            >
              {locale === "hi" ? "मुख्य पृष्ठ" : "Back to Home"}
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
