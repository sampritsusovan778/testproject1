"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Award,
  Building2,
  CheckCircle2,
  Megaphone,
  Pin,
  ShieldAlert,
  Trash2,
  Users,
  XCircle,
} from "lucide-react";
import type { ApprovalStatus, NoticeCategory, Role } from "@prisma/client";
import type { HeatmapRow } from "@/lib/analytics";
import type { CourseMappingEntry } from "@/lib/competency-mapping";
import { formatDate } from "@/lib/format";
import type { Locale } from "@/lib/i18n";

interface AdminUserRow {
  id: string;
  name: string;
  email: string;
  role: Role;
  approvalStatus: ApprovalStatus;
  division: string;
  createdAt: string;
}

interface AdminNoticeRow {
  id: string;
  titleEn: string;
  titleHi: string;
  bodyEn: string;
  bodyHi: string;
  category: NoticeCategory;
  linkUrl: string | null;
  isPinned: boolean;
  createdAt: string;
}

interface AdminCertRow {
  id: string;
  code: string;
  scorePct: number;
  issuedAt: string;
  revokedAt: string | null;
  traineeName: string;
  division: string;
  courseTitleEn: string;
}

interface AdminDashboardClientProps {
  locale: Locale;
  adminName: string;
  analytics: {
    users: {
      total: number;
      pending: number;
      approved: number;
      rejected: number;
      trainees: number;
      trainers: number;
      admins: number;
    };
    courses: { published: number; draft: number; total: number };
    enrollments: { total: number; completed: number; avgProgressPct: number };
    baseline: { completed: number; totalTrainees: number };
    integrity: { total: number; clean: number; flagged: number; autoSubmitted: number };
    certificates: { valid: number; revoked: number; total: number };
    feedback: { avgRating: number; total: number };
    libraryResources: number;
    notices: number;
    competencies: Array<{ code: string; nameEn: string; targetScore: number }>;
    heatmap: HeatmapRow[];
  };
  initialUsers: AdminUserRow[];
  initialMapping: CourseMappingEntry[];
  initialNotices: AdminNoticeRow[];
  initialCertificates: AdminCertRow[];
}

type TabKey = "analytics" | "approvals" | "mapping" | "notices" | "certificates";

function heatCellClass(avg: number | null, target: number): string {
  if (avg === null) return "bg-slate-100 text-slate-400";
  if (avg >= target + 10) return "bg-emerald-600 text-white";
  if (avg >= target) return "bg-emerald-100 text-emerald-900";
  if (avg >= target - 15) return "bg-amber-100 text-amber-900";
  return "bg-red-100 text-red-900";
}

export function AdminDashboardClient({
  locale,
  adminName,
  analytics,
  initialUsers,
  initialMapping,
  initialNotices,
  initialCertificates,
}: AdminDashboardClientProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TabKey>("analytics");
  const [users, setUsers] = useState(initialUsers);
  const [mapping, setMapping] = useState(initialMapping);
  const [notices, setNotices] = useState(initialNotices);
  const [certs, setCerts] = useState(initialCertificates);
  const [toast, setToast] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  // Notice form
  const [nTitleEn, setNTitleEn] = useState("");
  const [nTitleHi, setNTitleHi] = useState("");
  const [nBodyEn, setNBodyEn] = useState("");
  const [nCategory, setNCategory] = useState<NoticeCategory>("ANNOUNCEMENT");
  const [nLink, setNLink] = useState("");
  const [nPinned, setNPinned] = useState(false);

  // Trainer assignment selection state
  const [selectedTrainer, setSelectedTrainer] = useState<Record<string, string>>({});

  async function updateApproval(userId: string, approvalStatus: ApprovalStatus) {
    const res = await fetch("/api/admin/approvals", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, approvalStatus }),
    });
    const json = await res.json();
    if (!res.ok) {
      setToast({ kind: "err", text: json.error ?? "Failed to update approval." });
      return;
    }
    setUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, approvalStatus } : u))
    );
    setToast({ kind: "ok", text: `Updated ${json.user.name} to ${approvalStatus}.` });
    router.refresh();
  }

  async function reassignTrainer(courseId: string, trainerId: string) {
    if (!trainerId) return;
    const res = await fetch("/api/admin/competency-mapping", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ courseId, trainerId }),
    });
    const json = await res.json();
    if (!res.ok) {
      setToast({ kind: "err", text: json.error ?? "Could not reassign trainer." });
      return;
    }
    if (json.mapping?.courses) setMapping(json.mapping.courses);
    setToast({ kind: "ok", text: `Course reassigned to ${json.course.trainer.name}.` });
    router.refresh();
  }

  async function createNotice(e: FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/notices", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        titleEn: nTitleEn,
        titleHi: nTitleHi,
        bodyEn: nBodyEn,
        category: nCategory,
        linkUrl: nLink || null,
        isPinned: nPinned,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setToast({ kind: "err", text: json.error ?? "Could not create notice." });
      return;
    }
    setNotices((prev) => [
      { ...json.notice, createdAt: String(json.notice.createdAt) },
      ...prev,
    ]);
    setNTitleEn("");
    setNTitleHi("");
    setNBodyEn("");
    setNLink("");
    setNPinned(false);
    setToast({ kind: "ok", text: "Notice published to homepage bulletin." });
    router.refresh();
  }

  async function toggleNoticePin(notice: AdminNoticeRow) {
    const res = await fetch(`/api/admin/notices/${notice.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isPinned: !notice.isPinned }),
    });
    if (!res.ok) return;
    setNotices((prev) =>
      prev.map((n) => (n.id === notice.id ? { ...n, isPinned: !n.isPinned } : n))
    );
    router.refresh();
  }

  async function deleteNotice(id: string) {
    const res = await fetch(`/api/admin/notices/${id}`, { method: "DELETE" });
    if (!res.ok) return;
    setNotices((prev) => prev.filter((n) => n.id !== id));
    setToast({ kind: "ok", text: "Notice removed." });
    router.refresh();
  }

  async function toggleCertRevoke(cert: AdminCertRow) {
    const res = await fetch(`/api/admin/certificates/${cert.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ revoked: !cert.revokedAt }),
    });
    const json = await res.json();
    if (!res.ok) {
      setToast({ kind: "err", text: json.error ?? "Could not update certificate." });
      return;
    }
    setCerts((prev) =>
      prev.map((c) =>
        c.id === cert.id ? { ...c, revokedAt: json.certificate.revokedAt } : c
      )
    );
    setToast({
      kind: "ok",
      text: !cert.revokedAt
        ? `Certificate ${cert.code} revoked.`
        : `Certificate ${cert.code} reinstated.`,
    });
    router.refresh();
  }

  const pendingCount = users.filter((u) => u.approvalStatus === "PENDING").length;

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <section className="bg-[#0b2545] text-white rounded-lg p-6 border-b-4 border-[#ff9933] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-200">
            <Building2 className="w-4 h-4" />
            <span>MoES / IMD Admin Nodal Command</span>
          </div>
          <h1 className="text-2xl font-extrabold mt-1">{adminName}</h1>
          <p className="text-xs text-slate-300">
            Governance, approvals, competency mapping, live heatmaps, and credential registry.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href="/trainer"
            className="px-3.5 py-2 rounded-md bg-[#0e7490] hover:bg-[#0891b2] text-white text-xs font-semibold"
          >
            Open Faculty Studio
          </Link>
          <Link
            href="/"
            className="px-3.5 py-2 rounded-md bg-white/10 hover:bg-white/20 text-white text-xs font-semibold"
          >
            Public Portal
          </Link>
        </div>
      </section>

      {toast && (
        <div
          className={`px-4 py-3 rounded-md border text-xs font-medium flex items-center justify-between ${
            toast.kind === "ok"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-red-50 border-red-200 text-red-800"
          }`}
        >
          <span>{toast.text}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="underline font-semibold ml-4 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="flex flex-wrap gap-2 border-b border-[#dbe3ec] pb-3">
        {(
          [
            ["analytics", "Analytics & Heatmap"],
            ["approvals", `Approvals (${pendingCount} pending)`],
            ["mapping", `Competency Mapping (${mapping.length})`],
            ["notices", `Notices CMS (${notices.length})`],
            ["certificates", `Certificates (${certs.length})`],
          ] as Array<[TabKey, string]>
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setActiveTab(key)}
            className={`px-3.5 py-2 rounded-md text-xs font-semibold cursor-pointer ${
              activeTab === key
                ? "bg-[#0b2545] text-white"
                : "bg-white border border-slate-300 text-slate-700 hover:bg-slate-100"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* ANALYTICS & HEATMAP */}
      {activeTab === "analytics" && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white border border-[#dbe3ec] border-t-4 border-t-[#0b2545] rounded-lg p-4">
              <p className="text-[11px] font-bold uppercase text-slate-500">Users</p>
              <p className="text-2xl font-extrabold text-[#0b2545] mt-1">{analytics.users.total}</p>
              <p className="text-[11px] text-amber-700 font-semibold mt-0.5">
                {analytics.users.pending} pending approval
              </p>
            </div>
            <div className="bg-white border border-[#dbe3ec] border-t-4 border-t-[#0e7490] rounded-lg p-4">
              <p className="text-[11px] font-bold uppercase text-slate-500">Courses</p>
              <p className="text-2xl font-extrabold text-[#0b2545] mt-1">
                {analytics.courses.published}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {analytics.courses.draft} draft · {analytics.libraryResources} library
              </p>
            </div>
            <div className="bg-white border border-[#dbe3ec] border-t-4 border-t-[#138808] rounded-lg p-4">
              <p className="text-[11px] font-bold uppercase text-slate-500">Avg Progress</p>
              <p className="text-2xl font-extrabold text-[#0b2545] mt-1">
                {analytics.enrollments.avgProgressPct}%
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {analytics.enrollments.completed}/{analytics.enrollments.total} completed
              </p>
            </div>
            <div className="bg-white border border-[#dbe3ec] border-t-4 border-t-[#ff9933] rounded-lg p-4">
              <p className="text-[11px] font-bold uppercase text-slate-500">Integrity</p>
              <p className="text-2xl font-extrabold text-[#0b2545] mt-1">
                {analytics.integrity.clean}/{analytics.integrity.total}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {analytics.integrity.flagged} flagged · {analytics.integrity.autoSubmitted} auto
              </p>
            </div>
          </div>

          <div className="bg-white border border-[#dbe3ec] rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-[#0b2545]">
                  Division × Competency Readiness Heatmap
                </h2>
                <p className="text-xs text-slate-500">
                  Baseline completed: {analytics.baseline.completed}/
                  {analytics.baseline.totalTrainees} trainees
                </p>
              </div>
              <div className="flex items-center gap-2 text-[10px] font-bold uppercase">
                <span className="px-2 py-0.5 rounded bg-emerald-600 text-white">Strong</span>
                <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-900">On Target</span>
                <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900">Gap</span>
                <span className="px-2 py-0.5 rounded bg-red-100 text-red-900">Critical</span>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-[#0b2545] border-b border-slate-200">
                  <tr>
                    <th className="text-left px-4 py-3 font-bold">IMD Division</th>
                    <th className="text-center px-3 py-3 font-bold">Trainees</th>
                    {analytics.competencies.map((c) => (
                      <th key={c.code} className="text-center px-3 py-3 font-bold">
                        <div>{c.code.replace("IMD-COMP-", "")}</div>
                        <div className="text-[10px] font-normal text-slate-500">
                          T: {c.targetScore}%
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {analytics.heatmap.map((row) => (
                    <tr key={row.division}>
                      <td className="px-4 py-3 font-semibold text-[#0b2545]">{row.division}</td>
                      <td className="px-3 py-3 text-center text-slate-600">{row.traineeCount}</td>
                      {analytics.competencies.map((c) => {
                        const cell = row.cells[c.code];
                        return (
                          <td key={c.code} className="px-2 py-2 text-center">
                            <div
                              className={`rounded px-2 py-1.5 font-bold tabular-nums ${heatCellClass(
                                cell?.avgScore ?? null,
                                c.targetScore
                              )}`}
                            >
                              {cell?.avgScore !== null && cell?.avgScore !== undefined
                                ? `${cell.avgScore}%`
                                : "—"}
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* APPROVALS */}
      {activeTab === "approvals" && (
        <div className="bg-white border border-[#dbe3ec] rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center gap-2">
            <Users className="w-4 h-4 text-[#0e7490]" />
            <h2 className="text-base font-bold text-[#0b2545]">Account Approval Queue</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-[#0b2545]">
                <tr>
                  <th className="text-left px-4 py-3 font-bold">User</th>
                  <th className="text-left px-4 py-3 font-bold">Role</th>
                  <th className="text-left px-4 py-3 font-bold">Division</th>
                  <th className="text-left px-4 py-3 font-bold">Status</th>
                  <th className="text-right px-4 py-3 font-bold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="px-4 py-3">
                      <p className="font-bold text-[#0b2545]">{u.name}</p>
                      <p className="text-[11px] font-mono text-slate-500">{u.email}</p>
                    </td>
                    <td className="px-4 py-3 font-semibold">{u.role}</td>
                    <td className="px-4 py-3 text-slate-600">{u.division}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                          u.approvalStatus === "APPROVED"
                            ? "bg-emerald-100 text-emerald-800"
                            : u.approvalStatus === "PENDING"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-red-100 text-red-800"
                        }`}
                      >
                        {u.approvalStatus}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right space-x-2">
                      {u.approvalStatus !== "APPROVED" && (
                        <button
                          type="button"
                          onClick={() => updateApproval(u.id, "APPROVED")}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-700 text-white font-semibold cursor-pointer"
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          Approve
                        </button>
                      )}
                      {u.role !== "ADMIN" && u.approvalStatus !== "REJECTED" && (
                        <button
                          type="button"
                          onClick={() => updateApproval(u.id, "REJECTED")}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-red-200 text-red-700 font-semibold hover:bg-red-50 cursor-pointer"
                        >
                          <XCircle className="w-3 h-3" />
                          Reject
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* COMPETENCY MAPPING */}
      {activeTab === "mapping" && (
        <div className="space-y-4">
          {mapping.map((entry) => {
            const chosenId = selectedTrainer[entry.courseId] ?? entry.currentTrainer.id;
            return (
              <div
                key={entry.courseId}
                className="bg-white border border-[#dbe3ec] rounded-lg p-5 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-[#0b2545] text-white">
                        {entry.competency.code}
                      </span>
                      <span className="text-xs font-semibold text-[#0e7490]">
                        {entry.competency.domain}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-[#0b2545]">{entry.titleEn}</h3>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Current Trainer: <strong>{entry.currentTrainer.name}</strong> (
                      {entry.currentTrainer.division}) · {entry.enrollmentCount} enrolled
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      value={chosenId}
                      onChange={(e) =>
                        setSelectedTrainer((prev) => ({
                          ...prev,
                          [entry.courseId]: e.target.value,
                        }))
                      }
                      className="px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
                    >
                      {entry.rankedTrainers.map((t) => (
                        <option key={t.trainerId} value={t.trainerId}>
                          {t.name} (Score {t.scoreBreakdown.totalScore})
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => reassignTrainer(entry.courseId, chosenId)}
                      className="px-3 py-1.5 rounded bg-[#0e7490] text-white text-xs font-semibold cursor-pointer"
                    >
                      Assign
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {entry.rankedTrainers.map((rt, idx) => (
                    <div
                      key={rt.trainerId}
                      className={`rounded-md border p-3 text-xs space-y-1 ${
                        rt.trainerId === entry.currentTrainer.id
                          ? "bg-cyan-50 border-[#0e7490]"
                          : "bg-slate-50 border-slate-200"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-[#0b2545]">
                          #{idx + 1} {rt.name}
                        </span>
                        <span className="font-extrabold text-[#0e7490]">
                          {rt.scoreBreakdown.totalScore} pts
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600">
                        Tags: {rt.scoreBreakdown.tagMatchScore} · Exp: {rt.scoreBreakdown.experienceScore} ·
                        Rating: {rt.scoreBreakdown.ratingScore} · Load: {rt.scoreBreakdown.workloadScore}
                      </p>
                      <p className="text-[10px] text-slate-500">
                        {rt.experienceYears}y exp · {rt.avgRating.toFixed(1)}★ · {rt.activeCourseCount} active course(s)
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* NOTICES CMS */}
      {activeTab === "notices" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={createNotice}
            className="lg:col-span-5 bg-white border border-[#dbe3ec] rounded-lg p-5 space-y-3 h-fit"
          >
            <h2 className="text-sm font-bold text-[#0b2545] flex items-center gap-1.5">
              <Megaphone className="w-4 h-4 text-[#0e7490]" />
              Publish Homepage Notice
            </h2>
            <input
              required
              value={nTitleEn}
              onChange={(e) => setNTitleEn(e.target.value)}
              placeholder="Title (English)"
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md"
            />
            <input
              value={nTitleHi}
              onChange={(e) => setNTitleHi(e.target.value)}
              placeholder="Title (Hindi, optional)"
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md"
            />
            <textarea
              required
              rows={3}
              value={nBodyEn}
              onChange={(e) => setNBodyEn(e.target.value)}
              placeholder="Notice message body..."
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md"
            />
            <select
              value={nCategory}
              onChange={(e) => setNCategory(e.target.value as NoticeCategory)}
              className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-md bg-white"
            >
              <option value="ANNOUNCEMENT">ANNOUNCEMENT</option>
              <option value="NOTIFICATION">NOTIFICATION</option>
              <option value="ACHIEVEMENT">ACHIEVEMENT</option>
              <option value="NEW_CONTENT">NEW_CONTENT</option>
            </select>
            <input
              value={nLink}
              onChange={(e) => setNLink(e.target.value)}
              placeholder="Optional link (/verify/... or https://...)"
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md font-mono"
            />
            <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={nPinned}
                onChange={(e) => setNPinned(e.target.checked)}
              />
              Pin to top of homepage bulletin
            </label>
            <button
              type="submit"
              className="w-full px-4 py-2 rounded-md bg-[#0b2545] text-white text-xs font-semibold cursor-pointer"
            >
              Publish Notice
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {notices.map((n) => (
              <div
                key={n.id}
                className="bg-white border border-[#dbe3ec] rounded-lg p-4 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-slate-100 text-[#0b2545]">
                        {n.category}
                      </span>
                      {n.isPinned && (
                        <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-[#0b2545] text-white">
                          PINNED
                        </span>
                      )}
                      <span className="text-[10px] text-slate-400">
                        {formatDate(n.createdAt, locale)}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-[#0b2545]">{n.titleEn}</h3>
                    <p className="text-xs text-slate-600 mt-1">{n.bodyEn}</p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => toggleNoticePin(n)}
                      title="Toggle pin"
                      className="p-1.5 rounded border border-slate-200 hover:bg-slate-100 cursor-pointer"
                    >
                      <Pin className="w-3.5 h-3.5 text-[#0e7490]" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteNotice(n.id)}
                      title="Delete notice"
                      className="p-1.5 rounded border border-red-200 hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5 text-red-700" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* CERTIFICATES */}
      {activeTab === "certificates" && (
        <div className="bg-white border border-[#dbe3ec] rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center gap-2">
            <Award className="w-4 h-4 text-[#0e7490]" />
            <h2 className="text-base font-bold text-[#0b2545]">Issued Credential Registry</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-[#0b2545]">
                <tr>
                  <th className="text-left px-4 py-3 font-bold">Code</th>
                  <th className="text-left px-4 py-3 font-bold">Recipient</th>
                  <th className="text-left px-4 py-3 font-bold">Course</th>
                  <th className="text-center px-3 py-3 font-bold">Score</th>
                  <th className="text-center px-3 py-3 font-bold">Status</th>
                  <th className="text-right px-4 py-3 font-bold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {certs.map((cert) => (
                  <tr key={cert.id}>
                    <td className="px-4 py-3 font-mono font-bold text-[#0b2545]">
                      <Link href={`/verify/${cert.code}`} className="hover:underline text-[#0e7490]">
                        {cert.code}
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-[#0b2545]">{cert.traineeName}</p>
                      <p className="text-[11px] text-slate-500">{cert.division}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{cert.courseTitleEn}</td>
                    <td className="px-3 py-3 text-center font-bold">{cert.scorePct.toFixed(1)}%</td>
                    <td className="px-3 py-3 text-center">
                      <span
                        className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                          cert.revokedAt
                            ? "bg-amber-100 text-amber-800"
                            : "bg-emerald-100 text-emerald-800"
                        }`}
                      >
                        {cert.revokedAt ? "REVOKED" : "VALID"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right space-x-2">
                      <Link
                        href={`/certificates/${cert.code}`}
                        className="text-[#0e7490] font-semibold hover:underline"
                      >
                        PDF
                      </Link>
                      <button
                        type="button"
                        onClick={() => toggleCertRevoke(cert)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                          cert.revokedAt
                            ? "bg-emerald-700 text-white"
                            : "border border-amber-300 text-amber-900 hover:bg-amber-50"
                        }`}
                      >
                        <ShieldAlert className="w-3 h-3" />
                        {cert.revokedAt ? "Reinstate" : "Revoke"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </main>
  );
}
