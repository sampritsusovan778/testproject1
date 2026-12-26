"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Award,
  BarChart3,
  CheckCircle2,
  Compass,
  Megaphone,
  Pin,
  Plus,
  ShieldAlert,
  Trash2,
  Users,
  XCircle,
} from "lucide-react";
import type { ApprovalStatus, NoticeCategory, Role } from "@prisma/client";
import type { HeatmapRow } from "@/lib/analytics";
import type { CourseMappingEntry } from "@/lib/competency-mapping";
import { WorkspaceShell } from "@/components/ui/WorkspaceShell";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { ToastBanner, type ToastMessage } from "@/components/ui/ToastBanner";
import { DrawerModal } from "@/components/ui/DrawerModal";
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
  validUntil?: string | null;
  validityStatus?: "VALID" | "EXPIRING_SOON" | "EXPIRED" | "REVOKED";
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
    certificates: {
      valid: number;
      expiringSoon: number;
      expired: number;
      revoked: number;
      total: number;
    };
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

function heatCellClass(avg: number | null, target: number): string {
  if (avg === null) return "bg-elevated text-ink-secondary border border-dashed border-edge-strong";
  if (avg >= target + 10) return "bg-accent text-accent-fg";
  if (avg >= target) return "bg-status-ok-bg text-status-ok-fg";
  if (avg >= target - 15) return "bg-gold-soft text-status-warn-fg";
  return "bg-status-err-bg text-status-err-fg";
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
  const [activeTab, setActiveTab] = useState("analytics");
  const [approvalFilter, setApprovalFilter] = useState<"ALL" | ApprovalStatus>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeHeatTip, setActiveHeatTip] = useState<string | null>(null);
  const [users, setUsers] = useState(initialUsers);
  const [mapping, setMapping] = useState(initialMapping);
  const [notices, setNotices] = useState(initialNotices);
  const [certs, setCerts] = useState(initialCertificates);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  // Drawers
  const [mappingDrawerCourse, setMappingDrawerCourse] = useState<CourseMappingEntry | null>(null);
  const [noticeDrawerOpen, setNoticeDrawerOpen] = useState(false);

  // Notice form
  const [nTitleEn, setNTitleEn] = useState("");
  const [nTitleHi, setNTitleHi] = useState("");
  const [nBodyEn, setNBodyEn] = useState("");
  const [nCategory, setNCategory] = useState<NoticeCategory>("ANNOUNCEMENT");
  const [nLink, setNLink] = useState("");
  const [nPinned, setNPinned] = useState(false);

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
    if (json.mapping?.courses) {
      setMapping(json.mapping.courses);
      const updatedEntry = (json.mapping.courses as CourseMappingEntry[]).find(
        (c) => c.courseId === courseId
      );
      if (updatedEntry) setMappingDrawerCourse(updatedEntry);
    }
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
    setNoticeDrawerOpen(false);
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
  const q = searchQuery.trim().toLowerCase();
  const filteredUsers = users.filter((u) => {
    if (approvalFilter !== "ALL" && u.approvalStatus !== approvalFilter) return false;
    return (
      !q ||
      u.name.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      u.division.toLowerCase().includes(q)
    );
  });
  const filteredCerts = certs.filter(
    (c) =>
      !q ||
      c.code.toLowerCase().includes(q) ||
      c.traineeName.toLowerCase().includes(q) ||
      c.courseTitleEn.toLowerCase().includes(q)
  );

  const navItems = [
    {
      key: "analytics",
      label: "Analytics & Heatmap",
      icon: <BarChart3 className="w-4 h-4" />,
    },
    {
      key: "approvals",
      label: "Approval Queue",
      icon: <Users className="w-4 h-4" />,
      badge: pendingCount || undefined,
    },
    {
      key: "mapping",
      label: "Competency Mapping",
      icon: <Compass className="w-4 h-4" />,
      badge: mapping.length,
    },
    {
      key: "notices",
      label: "Notices CMS",
      icon: <Megaphone className="w-4 h-4" />,
      badge: notices.length,
    },
    {
      key: "certificates",
      label: "Certificate Audit",
      icon: <Award className="w-4 h-4" />,
      badge: certs.length,
    },
  ];

  const headerActions =
    activeTab === "notices" ? (
      <button
        type="button"
        onClick={() => setNoticeDrawerOpen(true)}
        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-accent text-accent-fg text-xs font-semibold cursor-pointer"
      >
        <Plus className="w-3.5 h-3.5" />
        New Notice
      </button>
    ) : (
      <Link
        href="/trainer"
        className="px-3 py-1.5 rounded-md bg-accent hover:bg-accent-hover text-accent-fg text-xs font-semibold"
      >
        Faculty Studio
      </Link>
    );

  return (
    <WorkspaceShell
      locale={locale}
      roleLabel="Admin Nodal"
      roleAccentClass="bg-[#ff9933]/20 text-status-warn-fg border border-status-warn-border"
      portalTitle="Nodal Command"
      userName={adminName}
      userSubtitle="MoES / IMD Governance"
      navItems={navItems}
      activeKey={activeTab}
      onSelectKey={setActiveTab}
      searchValue={searchQuery}
      onSearchChange={setSearchQuery}
      searchPlaceholder="Filter users or certs…"
      headerActions={headerActions}
    >
      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />

      {/* ANALYTICS & HEATMAP */}
      {activeTab === "analytics" && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="card-surface rounded-md p-4 border-t-4 border-t-edge-strong">
              <p className="text-[11px] font-bold uppercase text-ink-muted">Total Users</p>
              <p className="text-2xl font-extrabold text-ink tabular-nums mt-1">
                {analytics.users.total}
              </p>
              <p className="text-[11px] text-gold font-semibold mt-0.5 tabular-nums">
                {analytics.users.pending} pending review
              </p>
            </div>
            <div className="card-surface rounded-md p-4 border-t-4 border-t-accent">
              <p className="text-[11px] font-bold uppercase text-ink-muted">Courses</p>
              <p className="text-2xl font-extrabold text-ink tabular-nums mt-1">
                {analytics.courses.published}
              </p>
              <p className="text-[11px] text-ink-muted mt-0.5 tabular-nums">
                {analytics.courses.draft} draft · {analytics.libraryResources} library
              </p>
            </div>
            <div className="card-surface rounded-md p-4 border-t-4 border-t-accent">
              <p className="text-[11px] font-bold uppercase text-ink-muted">Avg Progress</p>
              <p className="text-2xl font-extrabold text-ink tabular-nums mt-1">
                {analytics.enrollments.avgProgressPct}%
              </p>
              <p className="text-[11px] text-ink-muted mt-0.5 tabular-nums">
                {analytics.enrollments.completed}/{analytics.enrollments.total} completed
              </p>
            </div>
            <div className="card-surface rounded-md p-4 border-t-4 border-t-gold">
              <p className="text-[11px] font-bold uppercase text-ink-muted">Credentials</p>
              <p className="text-2xl font-extrabold text-ink tabular-nums mt-1">
                {analytics.certificates.valid}
              </p>
              <p className="text-[11px] text-ink-muted mt-0.5 tabular-nums">
                {analytics.certificates.expiringSoon} expiring · {analytics.certificates.expired} expired · {analytics.certificates.revoked} revoked
              </p>
            </div>
          </div>

          <div className="card-surface rounded-md overflow-hidden">
            <div className="px-5 py-4 border-b border-edge flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-ink">
                  Division × Competency Readiness Heatmap
                </h2>
                <p className="text-xs text-ink-muted tabular-nums">
                  Baseline completed: {analytics.baseline.completed}/
                  {analytics.baseline.totalTrainees} trainees · Hover or focus any cell for details.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold uppercase">
                <span className="px-2 py-0.5 rounded bg-accent text-accent-fg">Strong</span>
                <span className="px-2 py-0.5 rounded bg-status-ok-bg text-status-ok-fg">On Target</span>
                <span className="px-2 py-0.5 rounded bg-gold-soft text-status-warn-fg">Gap</span>
                <span className="px-2 py-0.5 rounded bg-status-err-bg text-status-err-fg">Critical</span>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-elevated text-ink border-b border-edge">
                  <tr>
                    <th className="sticky left-0 z-10 bg-elevated text-left px-4 py-3 font-bold">
                      IMD Division
                    </th>
                    <th className="text-center px-3 py-3 font-bold">Trainees</th>
                    {analytics.competencies.map((c) => (
                      <th key={c.code} className="text-center px-3 py-3 font-bold" title={c.nameEn}>
                        <div>{c.code.replace("IMD-COMP-", "")}</div>
                        <div className="text-[11px] font-normal text-ink-muted tabular-nums">
                          T: {c.targetScore}%
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-edge">
                  {analytics.heatmap.map((row) => (
                    <tr key={row.division}>
                      <td className="sticky left-0 z-10 bg-surface px-4 py-3 font-semibold text-ink border-r border-edge">
                        {row.division}
                      </td>
                      <td className="px-3 py-3 text-center text-ink-secondary tabular-nums">
                        {row.traineeCount}
                      </td>
                      {analytics.competencies.map((c) => {
                        const cell = row.cells[c.code];
                        const avg = cell?.avgScore ?? null;
                        const cellKey = `${row.division}::${c.code}`;
                        const tooltipText =
                          avg === null
                            ? `${row.division} · ${c.nameEn}: Unassessed (target ${c.targetScore}%)`
                            : `${row.division} · ${c.nameEn}: ${avg}% avg vs ${c.targetScore}% target (n=${cell?.sampleSize ?? 0})`;
                        return (
                          <td key={c.code} className="px-2 py-2 text-center relative">
                            <button
                              type="button"
                              onMouseEnter={() => setActiveHeatTip(cellKey)}
                              onMouseLeave={() => setActiveHeatTip(null)}
                              onFocus={() => setActiveHeatTip(cellKey)}
                              onBlur={() => setActiveHeatTip(null)}
                              onClick={() =>
                                setActiveHeatTip((prev) => (prev === cellKey ? null : cellKey))
                              }
                              aria-label={tooltipText}
                              className={`w-full rounded-md px-2 py-2 font-bold tabular-nums cursor-pointer transition-opacity ${heatCellClass(
                                avg,
                                c.targetScore
                              )}`}
                            >
                              {avg !== null ? `${avg}%` : "N/A"}
                            </button>
                            {activeHeatTip === cellKey && (
                              <div
                                role="tooltip"
                                className="absolute left-1/2 -translate-x-1/2 bottom-full mb-1.5 z-30 w-52 rounded-md bg-inverse text-ink-inverse border border-edge-strong text-[11px] p-2.5 shadow-lg text-left pointer-events-none"
                              >
                                <p className="font-bold text-[#c9a44c]">{c.nameEn}</p>
                                <p className="mt-0.5 leading-snug">{tooltipText}</p>
                              </div>
                            )}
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
        <div className="card-surface rounded-md overflow-hidden">
          <div className="px-5 py-4 border-b border-edge flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-ink">Account Approval Queue</h2>
            <div className="flex flex-wrap gap-1.5">
              {(["ALL", "PENDING", "APPROVED", "REJECTED"] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setApprovalFilter(st)}
                  className={`px-2.5 py-1 rounded-full text-xs font-semibold border cursor-pointer ${
                    approvalFilter === st
                      ? "bg-accent text-accent-fg border-edge-strong"
                      : "bg-surface text-ink-secondary border-edge-strong hover:bg-elevated"
                  }`}
                >
                  {st === "ALL" ? "All" : st}
                </button>
              ))}
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-elevated border-b border-edge text-ink">
                <tr>
                  <th className="text-left px-4 py-3 font-bold">User</th>
                  <th className="text-left px-4 py-3 font-bold">Role</th>
                  <th className="text-left px-4 py-3 font-bold">Division</th>
                  <th className="text-left px-4 py-3 font-bold">Status</th>
                  <th className="text-right px-4 py-3 font-bold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-edge">
                {filteredUsers.map((u) => (
                  <tr key={u.id} className="hover:bg-elevated/60">
                    <td className="px-4 py-3">
                      <p className="font-bold text-ink">{u.name}</p>
                      <p className="text-[11px] font-mono text-ink-muted">{u.email}</p>
                    </td>
                    <td className="px-4 py-3 font-semibold">{u.role}</td>
                    <td className="px-4 py-3 text-ink-secondary">{u.division}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={u.approvalStatus} />
                    </td>
                    <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                      {u.approvalStatus !== "APPROVED" && (
                        <button
                          type="button"
                          onClick={() => updateApproval(u.id, "APPROVED")}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-accent hover:bg-accent-hover text-accent-fg font-semibold cursor-pointer"
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          Approve
                        </button>
                      )}
                      {u.role !== "ADMIN" && u.approvalStatus !== "REJECTED" && (
                        <button
                          type="button"
                          onClick={() => updateApproval(u.id, "REJECTED")}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-status-err-border text-status-err-fg font-semibold hover:bg-status-err-bg cursor-pointer"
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

      {/* COMPETENCY MAPPING TABLE + DRAWER */}
      {activeTab === "mapping" && (
        <div className="card-surface rounded-md overflow-hidden">
          <div className="px-5 py-4 border-b border-edge">
            <h2 className="text-base font-bold text-ink">Competency Mapping &amp; Faculty Ranking</h2>
            <p className="text-xs text-ink-muted mt-0.5">
              Ranked by expertise tag match (45), experience (20), rating (20), and course load fairness (15).
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-elevated border-b border-edge text-ink">
                <tr>
                  <th className="text-left px-4 py-3 font-bold">Course &amp; Competency</th>
                  <th className="text-left px-4 py-3 font-bold">Assigned Faculty</th>
                  <th className="text-left px-4 py-3 font-bold">Top Ranked Match</th>
                  <th className="text-center px-3 py-3 font-bold">Enrolled</th>
                  <th className="text-right px-4 py-3 font-bold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-edge">
                {mapping.map((entry) => {
                  const top = entry.rankedTrainers[0];
                  return (
                    <tr key={entry.courseId} className="hover:bg-elevated/60">
                      <td className="px-4 py-3">
                        <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-accent text-accent-fg mr-1.5">
                          {entry.competency.code}
                        </span>
                        <span className="font-bold text-ink">{entry.titleEn}</span>
                        <p className="text-[11px] text-ink-muted mt-0.5">{entry.competency.domain}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-ink">{entry.currentTrainer.name}</p>
                        <p className="text-[11px] text-ink-muted">{entry.currentTrainer.division}</p>
                      </td>
                      <td className="px-4 py-3">
                        {top ? (
                          <div>
                            <span className="font-bold text-accent tabular-nums">
                              {top.scoreBreakdown.totalScore} pts
                            </span>{" "}
                            <span className="text-ink-secondary">· {top.name}</span>
                          </div>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="px-3 py-3 text-center tabular-nums">{entry.enrollmentCount}</td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => setMappingDrawerCourse(entry)}
                          className="px-3 py-1.5 rounded-md bg-accent hover:bg-accent-hover text-accent-fg font-semibold cursor-pointer"
                        >
                          Rank &amp; Assign
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* NOTICES CMS */}
      {activeTab === "notices" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {notices.map((n) => (
            <div
              key={n.id}
              className={`card-surface rounded-md p-4 space-y-2 ${
                n.isPinned ? "border-accent border-l-4 border-l-gold" : ""
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <StatusBadge status="INFO" label={n.category} dot={false} />
                    {n.isPinned && <StatusBadge status="APPROVED" label="PINNED" />}
                    <span className="text-[10px] text-ink-muted tabular-nums">
                      {formatDate(n.createdAt, locale)}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-ink">{n.titleEn}</h3>
                  <p className="text-xs text-ink-secondary leading-relaxed">{n.bodyEn}</p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => toggleNoticePin(n)}
                    title="Toggle pin"
                    className="p-1.5 rounded-md border border-edge hover:bg-elevated cursor-pointer"
                  >
                    <Pin className="w-3.5 h-3.5 text-accent" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteNotice(n.id)}
                    title="Delete notice"
                    className="p-1.5 rounded-md border border-status-err-border hover:bg-status-err-bg cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5 text-status-err-fg" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* CERTIFICATES */}
      {activeTab === "certificates" && (
        <div className="card-surface rounded-md overflow-hidden">
          <div className="px-5 py-4 border-b border-edge flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-ink">Issued Credential Registry</h2>
              <p className="text-xs text-ink-muted tabular-nums mt-0.5">
                {analytics.certificates.valid} active · {analytics.certificates.expiringSoon} expiring soon · {analytics.certificates.expired} expired · {analytics.certificates.revoked} revoked
              </p>
            </div>
            <Link
              href="/verify"
              className="text-xs font-semibold text-accent hover:underline"
            >
              Offline Verifier →
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-elevated border-b border-edge text-ink">
                <tr>
                  <th className="text-left px-4 py-3 font-bold">Code</th>
                  <th className="text-left px-4 py-3 font-bold">Recipient</th>
                  <th className="text-left px-4 py-3 font-bold">Course</th>
                  <th className="text-center px-3 py-3 font-bold">Score</th>
                  <th className="text-center px-3 py-3 font-bold">Valid Until</th>
                  <th className="text-center px-3 py-3 font-bold">Status</th>
                  <th className="text-right px-4 py-3 font-bold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-edge">
                {filteredCerts.map((cert) => (
                  <tr key={cert.id} className="hover:bg-elevated/60">
                    <td className="px-4 py-3 font-mono font-bold">
                      <Link href={`/verify/${cert.code}`} className="hover:underline text-accent">
                        {cert.code}
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-ink">{cert.traineeName}</p>
                      <p className="text-[11px] text-ink-muted">{cert.division}</p>
                    </td>
                    <td className="px-4 py-3 text-ink-secondary">{cert.courseTitleEn}</td>
                    <td className="px-3 py-3 text-center font-bold tabular-nums">
                      {cert.scorePct.toFixed(1)}%
                    </td>
                    <td className="px-3 py-3 text-center text-ink-muted tabular-nums whitespace-nowrap">
                      {cert.validUntil ? formatDate(cert.validUntil, locale) : "—"}
                    </td>
                    <td className="px-3 py-3 text-center">
                      <StatusBadge
                        status={
                          cert.revokedAt
                            ? "REVOKED"
                            : cert.validityStatus ?? "VALID"
                        }
                      />
                    </td>
                    <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                      <a
                        href={`/api/certificates/${encodeURIComponent(cert.code)}?download=1`}
                        className="text-ink-secondary font-semibold hover:text-ink hover:underline"
                      >
                        JSON
                      </a>
                      <Link
                        href={`/certificates/${cert.code}`}
                        className="text-accent font-semibold hover:underline"
                      >
                        PDF
                      </Link>
                      <button
                        type="button"
                        onClick={() => toggleCertRevoke(cert)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
                          cert.revokedAt
                            ? "bg-accent text-accent-fg"
                            : "border border-status-warn-border text-status-warn-fg hover:bg-status-warn-bg"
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

      {/* REASSIGNMENT DRAWER */}
      <DrawerModal
        open={mappingDrawerCourse !== null}
        onClose={() => setMappingDrawerCourse(null)}
        title={mappingDrawerCourse ? `Faculty Ranking — ${mappingDrawerCourse.titleEn}` : ""}
        subtitle={
          mappingDrawerCourse
            ? `${mappingDrawerCourse.competency.code} · Currently assigned to ${mappingDrawerCourse.currentTrainer.name}`
            : ""
        }
        size="lg"
      >
        {mappingDrawerCourse && (
          <div className="space-y-3">
            {mappingDrawerCourse.rankedTrainers.map((rt, idx) => {
              const isCurrent = rt.trainerId === mappingDrawerCourse.currentTrainer.id;
              return (
                <div
                  key={rt.trainerId}
                  className={`rounded-md border p-4 space-y-2 ${
                    isCurrent
                      ? "bg-accent-soft border-accent"
                      : "bg-elevated border-edge"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-xs font-extrabold text-ink">
                        #{idx + 1} {rt.name}
                      </span>
                      {isCurrent && (
                        <span className="ml-2">
                          <StatusBadge status="APPROVED" label="Assigned" />
                        </span>
                      )}
                      <p className="text-[11px] text-ink-muted mt-0.5">{rt.division}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-base font-extrabold text-accent tabular-nums">
                        {rt.scoreBreakdown.totalScore} pts
                      </span>
                      {!isCurrent && (
                        <button
                          type="button"
                          onClick={() =>
                            reassignTrainer(mappingDrawerCourse.courseId, rt.trainerId)
                          }
                          className="px-3 py-1.5 rounded-md bg-accent hover:bg-accent-hover text-accent-fg text-xs font-semibold cursor-pointer"
                        >
                          Assign
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="grid grid-cols-4 gap-2 text-center text-[10px] tabular-nums">
                    <div className="bg-surface border border-edge rounded p-1.5">
                      <p className="font-bold text-ink">{rt.scoreBreakdown.tagMatchScore}/45</p>
                      <p className="text-ink-muted">Tags</p>
                    </div>
                    <div className="bg-surface border border-edge rounded p-1.5">
                      <p className="font-bold text-ink">{rt.scoreBreakdown.experienceScore}/20</p>
                      <p className="text-ink-muted">Exp ({rt.experienceYears}y)</p>
                    </div>
                    <div className="bg-surface border border-edge rounded p-1.5">
                      <p className="font-bold text-ink">{rt.scoreBreakdown.ratingScore}/20</p>
                      <p className="text-ink-muted">Rating ({rt.avgRating.toFixed(1)}★)</p>
                    </div>
                    <div className="bg-surface border border-edge rounded p-1.5">
                      <p className="font-bold text-ink">{rt.scoreBreakdown.workloadScore}/15</p>
                      <p className="text-ink-muted">Load ({rt.activeCourseCount})</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </DrawerModal>

      {/* NOTICE DRAWER */}
      <DrawerModal
        open={noticeDrawerOpen}
        onClose={() => setNoticeDrawerOpen(false)}
        title="Publish Homepage Notice"
        subtitle="Appears live on the public VidyaSathi Notice Bulletin."
      >
        <form onSubmit={createNotice} className="space-y-3.5">
          <input
            required
            value={nTitleEn}
            onChange={(e) => setNTitleEn(e.target.value)}
            placeholder="Title (English)"
            className="w-full px-3 py-2 text-xs border border-edge-strong rounded-md"
          />
          <input
            value={nTitleHi}
            onChange={(e) => setNTitleHi(e.target.value)}
            placeholder="Title (Hindi, optional)"
            className="w-full px-3 py-2 text-xs border border-edge-strong rounded-md"
          />
          <textarea
            required
            rows={4}
            value={nBodyEn}
            onChange={(e) => setNBodyEn(e.target.value)}
            placeholder="Notice message body..."
            className="w-full px-3 py-2 text-xs border border-edge-strong rounded-md"
          />
          <select
            value={nCategory}
            onChange={(e) => setNCategory(e.target.value as NoticeCategory)}
            className="w-full px-2.5 py-2 text-xs border border-edge-strong rounded-md bg-surface"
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
            className="w-full px-3 py-2 text-xs border border-edge-strong rounded-md font-mono"
          />
          <label className="inline-flex items-center gap-2 text-xs text-ink-secondary cursor-pointer">
            <input
              type="checkbox"
              checked={nPinned}
              onChange={(e) => setNPinned(e.target.checked)}
            />
            Pin to top of homepage bulletin
          </label>
          <button
            type="submit"
            className="w-full px-4 py-2.5 rounded-md bg-accent text-accent-fg text-xs font-semibold cursor-pointer"
          >
            Publish Notice
          </button>
        </form>
      </DrawerModal>
    </WorkspaceShell>
  );
}
