"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  Award,
  BarChart3,
  CheckCircle2,
  Download,
  ExternalLink,
  Megaphone,
  Network,
  Pencil,
  Pin,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  Users,
  X,
  XCircle,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { ApprovalStatus, NoticeCategory, Role } from "@prisma/client";
import type { HeaderUser } from "@/components/PortalHeader";
import { useLanguage } from "@/components/LanguageProvider";
import { formatDate } from "@/lib/format";

type TabKey = "users" | "mapping" | "analytics" | "notices" | "certificates";

interface AdminUserRow {
  id: string;
  email: string;
  name: string;
  role: Role;
  approvalStatus: ApprovalStatus;
  division: string;
  employeeCode: string | null;
  createdAt: string;
  _count: { coursesAuthored: number; enrollments: number; certificates: number };
}

interface CompetencyRanking {
  competency: { id: string; code: string; nameEn: string; domain: string; targetScore: number };
  rankedTrainers: Array<{
    trainerId: string;
    name: string;
    division: string;
    cadre: string;
    avgRating: number;
    ratingCount: number;
    experienceYears: number;
    subjectExpertiseTags: string[];
    fitScore: number;
    matchedTags: string[];
  }>;
}

interface MappingCourse {
  id: string;
  code: string | null;
  titleEn: string;
  isPublished: boolean;
  trainerId: string;
  competency: { code: string; nameEn: string };
  trainer: { id: string; name: string; division: string };
}

interface AnalyticsPayload {
  kpis: {
    pendingApprovals: number;
    publishedCourses: number;
    totalEnrollments: number;
    completedEnrollments: number;
    validCertificates: number;
    revokedCertificates: number;
    integrityClean: number;
    integrityFlagged: number;
    integrityAutoSubmitted: number;
  };
  competencies: Array<{ id: string; code: string; nameEn: string; targetScore: number }>;
  divisionMatrix: Array<{
    division: string;
    shortDivision: string;
    traineeCount: number;
    baselineDone: number;
    avgReadiness: number;
    scoresByComp: Record<string, number | null>;
  }>;
  competencyAverages: Array<{
    code: string;
    nameEn: string;
    targetScore: number;
    avgScore: number;
  }>;
}

interface NoticeItem {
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

interface CertRow {
  id: string;
  code: string;
  scorePct: number;
  issuedAt: string;
  revokedAt: string | null;
  status: "VALID" | "REVOKED";
  trainee: { name: string; email: string; division: string };
  course: { code: string | null; titleEn: string; competency: { code: string } };
}

function heatCellTone(score: number | null, target: number): string {
  if (score === null) return "bg-slate-100 text-slate-400";
  if (score >= target) return "bg-emerald-100 text-[#15803d] font-extrabold";
  if (score >= target - 15) return "bg-amber-100 text-amber-900 font-bold";
  return "bg-red-100 text-red-800 font-bold";
}

export function AdminCommandClient({ user }: { user: HeaderUser }) {
  const { locale } = useLanguage();
  const [activeTab, setActiveTab] = useState<TabKey>("users");
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [statusFilter, setStatusFilter] = useState<"ALL" | ApprovalStatus>("ALL");
  const [deleteTarget, setDeleteTarget] = useState<AdminUserRow | null>(null);
  const [reassignToId, setReassignToId] = useState("");

  const [rankings, setRankings] = useState<CompetencyRanking[]>([]);
  const [mapCourses, setMapCourses] = useState<MappingCourse[]>([]);
  const [trainerOptions, setTrainerOptions] = useState<Array<{ id: string; name: string }>>([]);
  const [courseReassignChoice, setCourseReassignChoice] = useState<Record<string, string>>({});

  const [analytics, setAnalytics] = useState<AnalyticsPayload | null>(null);
  const [notices, setNotices] = useState<NoticeItem[]>([]);
  const [certs, setCerts] = useState<CertRow[]>([]);

  // Notice CMS form
  const [editNoticeId, setEditNoticeId] = useState<string | null>(null);
  const [nTitleEn, setNTitleEn] = useState("");
  const [nTitleHi, setNTitleHi] = useState("");
  const [nBodyEn, setNBodyEn] = useState("");
  const [nBodyHi, setNBodyHi] = useState("");
  const [nCategory, setNCategory] = useState<NoticeCategory>("ANNOUNCEMENT");
  const [nLinkUrl, setNLinkUrl] = useState("");
  const [nPinned, setNPinned] = useState(false);

  const loadAll = useCallback(async () => {
    try {
      const [uRes, mRes, aRes, nRes, cRes] = await Promise.all([
        fetch("/api/admin/users", { cache: "no-store" }),
        fetch("/api/admin/competency-mapping", { cache: "no-store" }),
        fetch("/api/admin/analytics", { cache: "no-store" }),
        fetch("/api/admin/notices", { cache: "no-store" }),
        fetch("/api/admin/certificates", { cache: "no-store" }),
      ]);
      if (!uRes.ok || !mRes.ok || !aRes.ok || !nRes.ok || !cRes.ok) {
        setToast({ type: "err", text: "Failed to load one or more Admin datasets." });
        return;
      }
      const [uJson, mJson, aJson, nJson, cJson] = await Promise.all([
        uRes.json(),
        mRes.json(),
        aRes.json(),
        nRes.json(),
        cRes.json(),
      ]);
      setUsers(uJson.users ?? []);
      setRankings(mJson.competencyRankings ?? []);
      setMapCourses(mJson.courses ?? []);
      setTrainerOptions(mJson.trainers ?? []);
      setAnalytics(aJson);
      setNotices(nJson.notices ?? []);
      setCerts(cJson.certificates ?? []);
      const choiceInit: Record<string, string> = {};
      for (const mc of mJson.courses ?? []) choiceInit[mc.id] = mc.trainerId;
      setCourseReassignChoice(choiceInit);
    } catch {
      setToast({ type: "err", text: "Network error loading Admin Nodal Command." });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  async function patchUser(
    userId: string,
    patch: { approvalStatus?: ApprovalStatus; role?: Role }
  ) {
    setToast(null);
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, ...patch }),
    });
    const json = await res.json();
    if (!res.ok) {
      setToast({ type: "err", text: json.error ?? "Update failed." });
      return;
    }
    setToast({ type: "ok", text: `Updated ${json.user.name}.` });
    await loadAll();
  }

  async function confirmDeleteUser() {
    if (!deleteTarget) return;
    setToast(null);
    const qs = reassignToId ? `?reassignTo=${encodeURIComponent(reassignToId)}` : "";
    const res = await fetch(`/api/admin/users/${deleteTarget.id}${qs}`, {
      method: "DELETE",
    });
    const json = await res.json();
    if (!res.ok) {
      setToast({ type: "err", text: json.error ?? "Delete blocked." });
      return;
    }
    setDeleteTarget(null);
    setReassignToId("");
    setToast({ type: "ok", text: "User removed successfully." });
    await loadAll();
  }

  async function reassignCourse(courseId: string) {
    const trainerId = courseReassignChoice[courseId];
    if (!trainerId) return;
    const res = await fetch("/api/admin/competency-mapping", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ courseId, trainerId }),
    });
    const json = await res.json();
    if (!res.ok) {
      setToast({ type: "err", text: json.error ?? "Reassignment failed." });
      return;
    }
    setToast({
      type: "ok",
      text: `Reassigned "${json.course.titleEn}" to ${json.course.trainer.name}.`,
    });
    await loadAll();
  }

  function exportCsv() {
    if (!analytics) return;
    const headers = [
      "Division",
      "Trainees",
      "Baseline Completed",
      "Avg Readiness %",
      ...analytics.competencies.map((c) => c.code),
    ];
    const rows = analytics.divisionMatrix.map((d) => [
      `"${d.division.replace(/"/g, '""')}"`,
      d.traineeCount,
      d.baselineDone,
      d.avgReadiness,
      ...analytics.competencies.map((c) => d.scoresByComp[c.code] ?? ""),
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `imd-division-readiness-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function resetNoticeForm() {
    setEditNoticeId(null);
    setNTitleEn("");
    setNTitleHi("");
    setNBodyEn("");
    setNBodyHi("");
    setNCategory("ANNOUNCEMENT");
    setNLinkUrl("");
    setNPinned(false);
  }

  async function saveNotice(e: FormEvent) {
    e.preventDefault();
    setToast(null);
    const url = editNoticeId ? `/api/admin/notices/${editNoticeId}` : "/api/admin/notices";
    const method = editNoticeId ? "PATCH" : "POST";
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        titleEn: nTitleEn,
        titleHi: nTitleHi,
        bodyEn: nBodyEn,
        bodyHi: nBodyHi,
        category: nCategory,
        linkUrl: nLinkUrl.trim() || null,
        isPinned: nPinned,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setToast({ type: "err", text: json.error ?? "Failed to save notice." });
      return;
    }
    resetNoticeForm();
    setToast({ type: "ok", text: "Notice saved — live on Public Homepage (/)." });
    await loadAll();
  }

  async function toggleRevoke(cert: CertRow) {
    const res = await fetch("/api/admin/certificates", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        certificateId: cert.id,
        revoke: cert.status === "VALID",
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setToast({ type: "err", text: json.error ?? "Action failed." });
      return;
    }
    setToast({
      type: "ok",
      text: `${cert.code} is now ${json.certificate.status} (reflected live on /verify/${cert.code}).`,
    });
    await loadAll();
  }

  const visibleUsers =
    statusFilter === "ALL" ? users : users.filter((u) => u.approvalStatus === statusFilter);

  const tabs: Array<{ key: TabKey; label: string; icon: typeof Users }> = [
    { key: "users", label: "User Governance", icon: Users },
    { key: "mapping", label: "AI Competency Mapping", icon: Network },
    { key: "analytics", label: "Readiness Heatmap", icon: BarChart3 },
    { key: "notices", label: "Notice CMS", icon: Megaphone },
    { key: "certificates", label: "Certificates Registry", icon: Award },
  ];

  return (
    <main className="flex-1 bg-[#f8fafc] py-6 sm:py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Identity & 4-Tile KPI Banner */}
        <section className="rounded-2xl bg-white border border-slate-200 p-6 shadow-xs">
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-900 text-white text-[11px] font-bold uppercase tracking-wider">
                  <ShieldCheck className="w-3.5 h-3.5 text-orange-300" />
                  PORTAL 3 • ADMIN NODAL COMMAND
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setLoading(true);
                    void loadAll();
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600 text-[11px] font-semibold cursor-pointer"
                >
                  <RefreshCw className={`w-3 h-3 ${loading ? "animate-spin" : ""}`} />
                  Sync
                </button>
              </div>
              <h1 className="font-bold text-2xl text-[#0c2d57]">{user.name}</h1>
              <p className="text-sm text-slate-600">{user.division}</p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 shrink-0">
              <div className="rounded-xl bg-amber-50 border border-amber-100 p-3.5 min-w-[125px]">
                <p className="text-[10px] font-bold uppercase text-amber-800">Pending Users</p>
                <p className="text-2xl font-extrabold text-amber-900 tabular-nums mt-0.5">
                  {analytics?.kpis.pendingApprovals ?? 0}
                </p>
              </div>
              <div className="rounded-xl bg-blue-50 border border-blue-100 p-3.5 min-w-[125px]">
                <p className="text-[10px] font-bold uppercase text-[#154c8a]">Live Courses</p>
                <p className="text-2xl font-extrabold text-[#0c2d57] tabular-nums mt-0.5">
                  {analytics?.kpis.publishedCourses ?? 0}
                </p>
              </div>
              <div className="rounded-xl bg-emerald-50 border border-emerald-100 p-3.5 min-w-[125px]">
                <p className="text-[10px] font-bold uppercase text-[#15803d]">Valid Certs</p>
                <p className="text-2xl font-extrabold text-emerald-900 tabular-nums mt-0.5">
                  {analytics?.kpis.validCertificates ?? 0}
                </p>
              </div>
              <div className="rounded-xl bg-red-50 border border-red-100 p-3.5 min-w-[125px]">
                <p className="text-[10px] font-bold uppercase text-red-700">Flagged / Auto</p>
                <p className="text-2xl font-extrabold text-red-800 tabular-nums mt-0.5">
                  {(analytics?.kpis.integrityFlagged ?? 0) +
                    (analytics?.kpis.integrityAutoSubmitted ?? 0)}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Tabs */}
        <nav className="flex flex-wrap gap-2" role="tablist">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.key)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                  active
                    ? "bg-[#0c2d57] text-white border-[#0c2d57]"
                    : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </nav>

        {toast && (
          <div
            role="status"
            className={`px-4 py-3 rounded-xl text-xs font-bold border ${
              toast.type === "ok"
                ? "bg-emerald-50 border-emerald-200 text-[#15803d]"
                : "bg-red-50 border-red-200 text-red-800"
            }`}
          >
            {toast.text}
          </div>
        )}

        {loading ? (
          <div className="rounded-2xl bg-white border border-slate-200 p-12 text-center text-sm text-slate-500">
            Loading Nodal Command telemetry...
          </div>
        ) : (
          <>
            {/* TAB 1: USER GOVERNANCE */}
            {activeTab === "users" && (
              <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
                <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    {(["ALL", "PENDING", "APPROVED", "REJECTED"] as const).map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setStatusFilter(s)}
                        className={`px-3 py-1 rounded-full text-xs font-bold border cursor-pointer ${
                          statusFilter === s
                            ? "bg-[#0c2d57] text-white border-[#0c2d57]"
                            : "bg-white text-slate-700 border-slate-200"
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                  <span className="text-xs font-bold text-slate-500 tabular-nums">
                    {visibleUsers.length} accounts
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-xs border-collapse min-w-[820px]">
                    <thead>
                      <tr className="text-left text-[#0c2d57] border-b border-slate-200">
                        <th className="p-3 font-bold">Officer</th>
                        <th className="p-3 font-bold">Role</th>
                        <th className="p-3 font-bold">Status</th>
                        <th className="p-3 font-bold">Owned / Activity</th>
                        <th className="p-3 font-bold text-right">Governance</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {visibleUsers.map((u) => {
                        const isSelf = u.id === user.id;
                        return (
                          <tr key={u.id} className="hover:bg-slate-50">
                            <td className="p-3">
                              <p className="font-bold text-[#0c2d57]">
                                {u.name}{" "}
                                {isSelf && (
                                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-900 text-white ml-1">
                                    YOU
                                  </span>
                                )}
                              </p>
                              <p className="text-[11px] font-mono text-slate-500">{u.email}</p>
                              <p className="text-[11px] text-slate-500">{u.division}</p>
                            </td>
                            <td className="p-3">
                              <select
                                value={u.role}
                                disabled={isSelf}
                                onChange={(e) =>
                                  void patchUser(u.id, { role: e.target.value as Role })
                                }
                                className="px-2 py-1 text-xs font-bold border border-slate-300 rounded-lg bg-white disabled:opacity-60"
                              >
                                <option value="TRAINEE">TRAINEE</option>
                                <option value="TRAINER">TRAINER</option>
                                <option value="ADMIN">ADMIN</option>
                              </select>
                            </td>
                            <td className="p-3">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${
                                  u.approvalStatus === "APPROVED"
                                    ? "bg-emerald-50 text-[#15803d] border-emerald-200"
                                    : u.approvalStatus === "PENDING"
                                      ? "bg-amber-50 text-amber-800 border-amber-200"
                                      : "bg-red-50 text-red-700 border-red-200"
                                }`}
                              >
                                {u.approvalStatus}
                              </span>
                            </td>
                            <td className="p-3 text-slate-600 tabular-nums">
                              {u._count.coursesAuthored} courses • {u._count.enrollments}{" "}
                              enr • {u._count.certificates} certs
                            </td>
                            <td className="p-3 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                {u.approvalStatus !== "APPROVED" && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void patchUser(u.id, { approvalStatus: "APPROVED" })
                                    }
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#15803d] text-white font-bold cursor-pointer"
                                  >
                                    <CheckCircle2 className="w-3 h-3" /> Approve
                                  </button>
                                )}
                                {!isSelf && u.approvalStatus !== "REJECTED" && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void patchUser(u.id, { approvalStatus: "REJECTED" })
                                    }
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-amber-300 bg-amber-50 text-amber-900 font-bold cursor-pointer"
                                  >
                                    <XCircle className="w-3 h-3" /> Reject
                                  </button>
                                )}
                                {!isSelf && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setDeleteTarget(u);
                                      setReassignToId(
                                        trainerOptions.find((t) => t.id !== u.id)?.id ?? ""
                                      );
                                    }}
                                    className="p-1.5 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 cursor-pointer"
                                    title="Delete user"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* TAB 2: AI COMPETENCY MAPPING */}
            {activeTab === "mapping" && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {rankings.map((item) => (
                    <div
                      key={item.competency.id}
                      className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-[#0c2d57] text-white">
                          {item.competency.code}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase text-[#ea580c]">
                          <Sparkles className="w-3 h-3" /> AI Fit Ranking
                        </span>
                      </div>
                      <h3 className="text-sm font-bold text-[#0c2d57]">
                        {item.competency.nameEn}
                      </h3>
                      <div className="space-y-2">
                        {item.rankedTrainers.slice(0, 3).map((rt, idx) => (
                          <div
                            key={rt.trainerId}
                            className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3 text-xs"
                          >
                            <div className="min-w-0">
                              <p className="font-bold text-[#0c2d57]">
                                #{idx + 1} {rt.name}
                              </p>
                              <p className="text-[11px] text-slate-500 truncate">
                                {rt.experienceYears}y exp • ★{" "}
                                {rt.avgRating.toFixed(1)} • Matched:{" "}
                                {rt.matchedTags.length > 0
                                  ? rt.matchedTags.join(", ")
                                  : "Domain / Bio"}
                              </p>
                            </div>
                            <span className="shrink-0 px-2.5 py-1 rounded-full bg-blue-100 text-[#0c2d57] font-extrabold tabular-nums">
                              {rt.fitScore}/100
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Course Reassignment Table */}
                <div className="rounded-2xl bg-white border border-slate-200 overflow-x-auto">
                  <div className="p-4 bg-slate-50 border-b border-slate-200">
                    <h3 className="text-sm font-extrabold text-[#0c2d57]">
                      Live Course Faculty Assignment
                    </h3>
                  </div>
                  <table className="w-full text-xs border-collapse min-w-[680px]">
                    <thead>
                      <tr className="text-left text-[#0c2d57] border-b border-slate-200">
                        <th className="p-3 font-bold">Course</th>
                        <th className="p-3 font-bold">Current Faculty</th>
                        <th className="p-3 font-bold">Reassign To</th>
                        <th className="p-3 font-bold text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {mapCourses.map((c) => (
                        <tr key={c.id}>
                          <td className="p-3">
                            <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#0c2d57] text-white mr-2">
                              {c.code || c.competency.code}
                            </span>
                            <span className="font-bold text-[#0c2d57]">{c.titleEn}</span>
                          </td>
                          <td className="p-3 text-slate-600">{c.trainer.name}</td>
                          <td className="p-3">
                            <select
                              value={courseReassignChoice[c.id] ?? c.trainerId}
                              onChange={(e) =>
                                setCourseReassignChoice((prev) => ({
                                  ...prev,
                                  [c.id]: e.target.value,
                                }))
                              }
                              className="px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white"
                            >
                              {trainerOptions.map((t) => (
                                <option key={t.id} value={t.id}>
                                  {t.name}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="p-3 text-right">
                            <button
                              type="button"
                              onClick={() => void reassignCourse(c.id)}
                              className="px-3 py-1.5 rounded-lg bg-[#ea580c] hover:bg-[#c2410c] text-white font-bold cursor-pointer"
                            >
                              Reassign
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* TAB 3: READINESS HEATMAP & RECHARTS */}
            {activeTab === "analytics" && analytics && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-extrabold text-[#0c2d57]">
                      Division Readiness Heatmap &amp; Benchmark Chart
                    </h2>
                    <p className="text-xs text-slate-600">
                      Aggregated live across all IMD divisions from Neon PostgreSQL.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={exportCsv}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0c2d57] hover:bg-[#154c8a] text-white text-xs font-bold cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    Export CSV
                  </button>
                </div>

                {/* Recharts BarChart */}
                <div className="rounded-2xl bg-white border border-slate-200 p-6">
                  <h3 className="text-sm font-bold text-[#0c2d57] mb-4">
                    National Competency Mastery vs. Target Benchmark (%)
                  </h3>
                  <div className="h-[300px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={analytics.competencyAverages}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis dataKey="code" tick={{ fontSize: 11, fill: "#0c2d57" }} />
                        <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: "#475569" }} />
                        <Tooltip />
                        <Legend />
                        <Bar dataKey="avgScore" name="Actual Avg %" fill="#154c8a" radius={[6, 6, 0, 0]} />
                        <Bar dataKey="targetScore" name="Target %" fill="#ea580c" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Heatmap Table */}
                <div className="rounded-2xl bg-white border border-slate-200 overflow-x-auto">
                  <table className="w-full text-xs border-collapse min-w-[760px]">
                    <thead>
                      <tr className="bg-slate-50 text-left text-[#0c2d57] border-b border-slate-200">
                        <th className="p-3 font-bold">IMD Division</th>
                        <th className="p-3 font-bold text-center">Trainees</th>
                        {analytics.competencies.map((c) => (
                          <th key={c.id} className="p-3 font-mono font-bold text-center">
                            {c.code.replace("IMD-COMP-", "")}
                          </th>
                        ))}
                        <th className="p-3 font-bold text-center">Avg %</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {analytics.divisionMatrix.map((d) => (
                        <tr key={d.division}>
                          <td className="p-3 font-bold text-[#0c2d57]">{d.division}</td>
                          <td className="p-3 text-center tabular-nums">
                            {d.baselineDone}/{d.traineeCount}
                          </td>
                          {analytics.competencies.map((c) => {
                            const val = d.scoresByComp[c.code];
                            return (
                              <td key={c.id} className="p-2 text-center">
                                <span
                                  className={`inline-block min-w-[46px] px-2 py-1 rounded-lg tabular-nums ${heatCellTone(
                                    val,
                                    c.targetScore
                                  )}`}
                                >
                                  {val !== null ? `${val}%` : "—"}
                                </span>
                              </td>
                            );
                          })}
                          <td className="p-3 text-center font-extrabold text-[#0c2d57] tabular-nums">
                            {d.avgReadiness}%
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* TAB 4: HOMEPAGE NOTICE CMS */}
            {activeTab === "notices" && (
              <div className="space-y-6">
                <form
                  onSubmit={saveNotice}
                  className="rounded-2xl bg-white border border-slate-200 p-6 space-y-4"
                >
                  <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                    <h2 className="text-base font-extrabold text-[#0c2d57]">
                      {editNoticeId ? "Edit Homepage Notice" : "Publish Bilingual Notice"}
                    </h2>
                    {editNoticeId && (
                      <button
                        type="button"
                        onClick={resetNoticeForm}
                        className="text-xs font-semibold text-slate-600 cursor-pointer"
                      >
                        Cancel Edit
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <input
                      type="text"
                      required
                      placeholder="Title (EN) *"
                      value={nTitleEn}
                      onChange={(e) => setNTitleEn(e.target.value)}
                      className="px-3 py-2 text-sm border border-slate-300 rounded-xl"
                    />
                    <input
                      type="text"
                      placeholder="शीर्षक (HI)"
                      value={nTitleHi}
                      onChange={(e) => setNTitleHi(e.target.value)}
                      className="px-3 py-2 text-sm border border-slate-300 rounded-xl"
                    />
                    <textarea
                      rows={2}
                      required
                      placeholder="Body (EN) *"
                      value={nBodyEn}
                      onChange={(e) => setNBodyEn(e.target.value)}
                      className="px-3 py-2 text-sm border border-slate-300 rounded-xl"
                    />
                    <textarea
                      rows={2}
                      placeholder="विवरण (HI)"
                      value={nBodyHi}
                      onChange={(e) => setNBodyHi(e.target.value)}
                      className="px-3 py-2 text-sm border border-slate-300 rounded-xl"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
                    <select
                      value={nCategory}
                      onChange={(e) => setNCategory(e.target.value as NoticeCategory)}
                      className="px-3 py-2 text-xs font-bold border border-slate-300 rounded-xl bg-white"
                    >
                      <option value="ANNOUNCEMENT">ANNOUNCEMENT</option>
                      <option value="NOTIFICATION">NOTIFICATION</option>
                      <option value="ACHIEVEMENT">ACHIEVEMENT</option>
                      <option value="NEW_CONTENT">NEW_CONTENT</option>
                    </select>
                    <input
                      type="text"
                      placeholder="Safe Link (/verify or https://...)"
                      value={nLinkUrl}
                      onChange={(e) => setNLinkUrl(e.target.value)}
                      className="px-3 py-2 text-xs font-mono border border-slate-300 rounded-xl"
                    />
                    <label className="inline-flex items-center gap-2 text-xs font-bold text-[#0c2d57] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={nPinned}
                        onChange={(e) => setNPinned(e.target.checked)}
                        className="accent-[#ea580c] w-4 h-4"
                      />
                      Pin to top of Homepage Bulletin
                    </label>
                  </div>
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-xl bg-[#ea580c] hover:bg-[#c2410c] text-white text-xs font-bold cursor-pointer"
                  >
                    {editNoticeId ? "Save Changes" : "Publish Notice"}
                  </button>
                </form>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {notices.map((n) => (
                    <article
                      key={n.id}
                      className="rounded-2xl bg-white border border-slate-200 p-5 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          {n.isPinned && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#0c2d57] text-white text-[10px] font-bold">
                              <Pin className="w-3 h-3 text-orange-300" /> PINNED
                            </span>
                          )}
                          <span className="px-2 py-0.5 rounded bg-slate-100 text-[#0c2d57] text-[10px] font-bold">
                            {n.category}
                          </span>
                        </div>
                        <span className="text-[11px] text-slate-500">
                          {formatDate(n.createdAt, locale)}
                        </span>
                      </div>
                      <h3 className="text-sm font-bold text-[#0c2d57]">{n.titleEn}</h3>
                      <p className="text-xs text-slate-600 line-clamp-2">{n.bodyEn}</p>
                      <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                        <button
                          type="button"
                          onClick={() => {
                            setEditNoticeId(n.id);
                            setNTitleEn(n.titleEn);
                            setNTitleHi(n.titleHi);
                            setNBodyEn(n.bodyEn);
                            setNBodyHi(n.bodyHi);
                            setNCategory(n.category);
                            setNLinkUrl(n.linkUrl ?? "");
                            setNPinned(n.isPinned);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-300 text-xs font-bold text-[#0c2d57] cursor-pointer"
                        >
                          <Pencil className="w-3 h-3" /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            if (!window.confirm("Delete this notice?")) return;
                            await fetch(`/api/admin/notices/${n.id}`, { method: "DELETE" });
                            await loadAll();
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-red-200 text-xs font-bold text-red-700 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" /> Delete
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 5: CERTIFICATES AUDIT & REVOCATION REGISTRY */}
            {activeTab === "certificates" && (
              <div className="rounded-2xl bg-white border border-slate-200 overflow-x-auto">
                <table className="w-full text-xs border-collapse min-w-[760px]">
                  <thead>
                    <tr className="bg-slate-50 text-left text-[#0c2d57] border-b border-slate-200">
                      <th className="p-3 font-bold">Certificate Code</th>
                      <th className="p-3 font-bold">Recipient</th>
                      <th className="p-3 font-bold">Course</th>
                      <th className="p-3 font-bold">Score</th>
                      <th className="p-3 font-bold">Status</th>
                      <th className="p-3 font-bold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {certs.map((cert) => (
                      <tr key={cert.id} className="hover:bg-slate-50">
                        <td className="p-3 font-mono font-bold text-[#0c2d57]">
                          {cert.code}
                        </td>
                        <td className="p-3">
                          <p className="font-bold text-[#0c2d57]">{cert.trainee.name}</p>
                          <p className="text-[11px] text-slate-500">
                            {cert.trainee.division}
                          </p>
                        </td>
                        <td className="p-3">
                          <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-slate-100 mr-1.5 font-bold">
                            {cert.course.code || cert.course.competency.code}
                          </span>
                          {cert.course.titleEn}
                        </td>
                        <td className="p-3 font-bold tabular-nums">
                          {cert.scorePct.toFixed(1)}%
                        </td>
                        <td className="p-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${
                              cert.status === "VALID"
                                ? "bg-emerald-50 text-[#15803d] border-emerald-200"
                                : "bg-red-50 text-red-700 border-red-200"
                            }`}
                          >
                            {cert.status}
                          </span>
                        </td>
                        <td className="p-3 text-right">
                          <div className="inline-flex items-center gap-2">
                            <Link
                              href={`/verify/${cert.code}`}
                              target="_blank"
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-300 text-[#0c2d57] font-bold"
                            >
                              <ExternalLink className="w-3 h-3" /> Verify
                            </Link>
                            <button
                              type="button"
                              onClick={() => void toggleRevoke(cert)}
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-bold cursor-pointer ${
                                cert.status === "VALID"
                                  ? "bg-red-50 border border-red-200 text-red-700 hover:bg-red-100"
                                  : "bg-[#15803d] text-white"
                              }`}
                            >
                              <ShieldAlert className="w-3 h-3" />
                              {cert.status === "VALID" ? "Soft Revoke" : "Reinstate"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </div>

      {/* Delete User with Course-Reassignment Modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white w-full max-w-md rounded-2xl border border-slate-200 shadow-2xl overflow-hidden">
            <div className="bg-[#0c2d57] text-white px-5 py-4 flex items-center justify-between">
              <h3 className="text-sm font-bold">Delete User: {deleteTarget.name}</h3>
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4 text-xs">
              <p className="text-slate-600">
                If this user owns courses, library assets, or assessments, select an approved
                Trainer/Admin to reassign ownership before deletion.
              </p>
              {deleteTarget._count.coursesAuthored > 0 && (
                <div>
                  <label className="block font-bold text-[#0c2d57] mb-1">
                    Reassign Owned Assets To
                  </label>
                  <select
                    value={reassignToId}
                    onChange={(e) => setReassignToId(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white"
                  >
                    {trainerOptions
                      .filter((t) => t.id !== deleteTarget.id)
                      .map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                  </select>
                </div>
              )}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setDeleteTarget(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => void confirmDeleteUser()}
                  className="px-4 py-2 rounded-xl bg-red-700 hover:bg-red-800 text-white font-bold cursor-pointer"
                >
                  Confirm Delete
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
