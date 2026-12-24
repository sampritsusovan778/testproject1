"use client";

import { useState, type FormEvent } from "react";
import {
  AlertTriangle,
  Eye,
  Link2,
  Pencil,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import type { LibraryFormat } from "@prisma/client";
import type { CompetencyItem, CourseDTO, LibraryResourceDTO } from "./types";
import { ResourceViewerModal, type PreviewableResource } from "./ResourceViewerModal";
import { pickLocalized, type Locale } from "@/lib/i18n";
import { formatBytes, formatDate } from "@/lib/format";

interface LibraryTabProps {
  locale: Locale;
  resources: LibraryResourceDTO[];
  competencies: CompetencyItem[];
  courses: CourseDTO[];
  onRefresh: () => Promise<void>;
}

export function LibraryTab({
  locale,
  resources,
  competencies,
  courses,
  onRefresh,
}: LibraryTabProps) {
  const [mode, setMode] = useState<"UPLOAD" | "URL">("UPLOAD");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [titleEn, setTitleEn] = useState("");
  const [titleHi, setTitleHi] = useState("");
  const [descriptionEn, setDescriptionEn] = useState("");
  const [format, setFormat] = useState<LibraryFormat>("PDF");
  const [url, setUrl] = useState("");
  const [competencyId, setCompetencyId] = useState(competencies[0]?.id ?? "");
  const [courseId, setCourseId] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const [subjectFilter, setSubjectFilter] = useState("ALL");
  const [formatFilter, setFormatFilter] = useState<"ALL" | LibraryFormat>("ALL");

  const [saving, setSaving] = useState(false);
  const [readOnlyFallback, setReadOnlyFallback] = useState(false);
  const [status, setStatus] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [preview, setPreview] = useState<PreviewableResource | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const visibleResources = resources.filter((r) => {
    const mSub = subjectFilter === "ALL" || r.competencyId === subjectFilter;
    const mFmt = formatFilter === "ALL" || r.format === formatFilter;
    return mSub && mFmt;
  });

  function resetForm() {
    setEditingId(null);
    setTitleEn("");
    setTitleHi("");
    setDescriptionEn("");
    setFormat("PDF");
    setUrl("");
    setCourseId("");
    setSelectedFile(null);
  }

  function startEdit(item: LibraryResourceDTO) {
    setEditingId(item.id);
    setMode("URL");
    setTitleEn(item.titleEn);
    setTitleHi(item.titleHi);
    setDescriptionEn(item.descriptionEn);
    setFormat(item.format);
    setUrl(item.url);
    setCompetencyId(item.competencyId ?? "");
    setCourseId(item.courseId ?? "");
    setStatus(null);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setStatus(null);
    setReadOnlyFallback(false);

    try {
      let finalUrl = url.trim();
      let fileSizeBytes: number | null = null;
      let mimeType: string | null = null;

      if (editingId) {
        const res = await fetch(`/api/library/${editingId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            titleEn,
            titleHi,
            descriptionEn,
            format,
            url: finalUrl,
            competencyId: competencyId || null,
            courseId: courseId || null,
          }),
        });
        const json = await res.json();
        if (!res.ok) {
          setStatus({ type: "err", text: json.error ?? "Update failed." });
          return;
        }
        resetForm();
        await onRefresh();
        setStatus({ type: "ok", text: "Library asset updated." });
        return;
      }

      if (mode === "UPLOAD") {
        if (!selectedFile) {
          setStatus({ type: "err", text: "Select a file (<= 25 MB) to upload." });
          return;
        }
        const fd = new FormData();
        fd.append("file", selectedFile);
        const upRes = await fetch("/api/upload", { method: "POST", body: fd });
        const upJson = await upRes.json();
        if (!upRes.ok) {
          if (upJson.code === "READ_ONLY_FS") {
            setReadOnlyFallback(true);
            setMode("URL");
          }
          setStatus({ type: "err", text: upJson.error ?? "Upload rejected." });
          return;
        }
        finalUrl = upJson.url;
        fileSizeBytes = upJson.fileSizeBytes;
        mimeType = upJson.mimeType;
      }

      const libRes = await fetch("/api/library", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          titleEn,
          titleHi,
          descriptionEn,
          format,
          url: finalUrl,
          competencyId: competencyId || null,
          courseId: courseId || null,
          fileSizeBytes,
          mimeType,
        }),
      });
      const libJson = await libRes.json();
      if (!libRes.ok) {
        setStatus({ type: "err", text: libJson.error ?? "Publish failed." });
        return;
      }

      resetForm();
      await onRefresh();
      setStatus({ type: "ok", text: "Asset published to Shared Faculty Library." });
    } catch {
      setStatus({ type: "err", text: "Network error while saving asset." });
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(item: LibraryResourceDTO) {
    if (!window.confirm(`Delete "${item.titleEn}"?`)) return;
    setDeletingId(item.id);
    setStatus(null);
    try {
      const res = await fetch(`/api/library/${item.id}`, { method: "DELETE" });
      const json = await res.json();
      if (!res.ok) {
        setStatus({ type: "err", text: json.error ?? "Delete failed." });
        return;
      }
      await onRefresh();
      setStatus({ type: "ok", text: `Deleted "${item.titleEn}".` });
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* Dual-Mode 25 MB Asset Ingestion Bar */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl bg-white border border-slate-200 p-6 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
          <div>
            <h2 className="text-lg font-extrabold text-[#0c2d57]">
              {editingId ? "Edit Library Asset" : "Shared Faculty Library & 25 MB Uploader"}
            </h2>
            <p className="text-xs text-slate-600">
              Dual-mode ingestion: local ≤25 MB upload OR whitelisted HTTPS / YouTube / Drive /
              HTML deck URL.
            </p>
          </div>

          <div className="flex items-center gap-2">
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-600 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" /> Cancel Edit
              </button>
            )}
            <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200">
              <button
                type="button"
                onClick={() => setMode("UPLOAD")}
                disabled={Boolean(editingId)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                  mode === "UPLOAD" && !editingId
                    ? "bg-[#0c2d57] text-white"
                    : "text-slate-700"
                }`}
              >
                <Upload className="w-3.5 h-3.5" />
                Local File (≤25 MB)
              </button>
              <button
                type="button"
                onClick={() => setMode("URL")}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                  mode === "URL" || editingId ? "bg-[#0c2d57] text-white" : "text-slate-700"
                }`}
              >
                <Link2 className="w-3.5 h-3.5" />
                Direct URL / Deck
              </button>
            </div>
          </div>
        </div>

        {readOnlyFallback && (
          <div className="flex items-start gap-2 p-3 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              <strong>Read-only filesystem detected:</strong> Switched to Direct URL mode so
              you can publish via HTTPS / YouTube / Drive links.
            </span>
          </div>
        )}

        {status && (
          <div
            role="status"
            className={`px-4 py-2.5 rounded-xl text-xs font-bold border ${
              status.type === "ok"
                ? "bg-emerald-50 border-emerald-200 text-[#15803d]"
                : "bg-red-50 border-red-200 text-red-800"
            }`}
          >
            {status.text}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <input
            type="text"
            required
            placeholder="Title (EN) *"
            value={titleEn}
            onChange={(e) => setTitleEn(e.target.value)}
            className="px-3 py-2 text-sm border border-slate-300 rounded-xl"
          />
          <input
            type="text"
            placeholder="शीर्षक (HI)"
            value={titleHi}
            onChange={(e) => setTitleHi(e.target.value)}
            className="px-3 py-2 text-sm border border-slate-300 rounded-xl"
          />
        </div>

        <input
          type="text"
          placeholder="Operational summary / briefing note..."
          value={descriptionEn}
          onChange={(e) => setDescriptionEn(e.target.value)}
          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
        />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <select
            value={format}
            onChange={(e) => setFormat(e.target.value as LibraryFormat)}
            className="px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white"
          >
            <option value="PDF">PDF</option>
            <option value="PPT">PPT / PPTX</option>
            <option value="VIDEO">VIDEO</option>
            <option value="STUDY_MATERIAL">Study Material</option>
            <option value="HTML">HTML Deck</option>
            <option value="READING">Reading</option>
            <option value="LINK">External Link</option>
          </select>
          <select
            value={competencyId}
            onChange={(e) => setCompetencyId(e.target.value)}
            className="px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white"
          >
            <option value="">No competency tag</option>
            {competencies.map((c) => (
              <option key={c.id} value={c.id}>
                {c.code} — {c.nameEn}
              </option>
            ))}
          </select>
          <select
            value={courseId}
            onChange={(e) => setCourseId(e.target.value)}
            className="px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white"
          >
            <option value="">Unlinked asset</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.code} — {c.titleEn}
              </option>
            ))}
          </select>
        </div>

        {mode === "UPLOAD" && !editingId ? (
          <div className="rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <input
              type="file"
              accept=".pdf,.ppt,.pptx,.mp4,.webm,.html,.png,.jpg,.jpeg,.webp"
              onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
              className="text-xs text-slate-700"
            />
            <span className="text-[11px] font-medium text-slate-500">
              {selectedFile
                ? `${selectedFile.name} (${formatBytes(selectedFile.size)})`
                : "Max 25 MB • .pdf .ppt .pptx .mp4 .webm .html .png .jpg .webp"}
            </span>
          </div>
        ) : (
          <input
            type="text"
            required
            placeholder="https://..., YouTube/Drive link, or /resources/doppler-radar-briefing.html"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-xl"
          />
        )}

        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2.5 rounded-xl bg-[#ea580c] hover:bg-[#c2410c] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
        >
          {saving ? "Saving..." : editingId ? "Save Asset Updates" : "Publish to Library"}
        </button>
      </form>

      {/* Filters */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 flex flex-wrap items-center gap-3">
        <select
          value={subjectFilter}
          onChange={(e) => setSubjectFilter(e.target.value)}
          className="px-3 py-2 text-xs font-semibold border border-slate-300 rounded-xl bg-white"
        >
          <option value="ALL">All Competencies</option>
          {competencies.map((c) => (
            <option key={c.id} value={c.id}>
              {c.code} — {c.nameEn}
            </option>
          ))}
        </select>
        <select
          value={formatFilter}
          onChange={(e) => setFormatFilter(e.target.value as "ALL" | LibraryFormat)}
          className="px-3 py-2 text-xs font-semibold border border-slate-300 rounded-xl bg-white"
        >
          <option value="ALL">All Formats</option>
          <option value="PDF">PDF</option>
          <option value="PPT">PPT</option>
          <option value="VIDEO">VIDEO</option>
          <option value="STUDY_MATERIAL">STUDY MATERIAL</option>
          <option value="HTML">HTML</option>
          <option value="READING">READING</option>
          <option value="LINK">LINK</option>
        </select>
        <span className="ml-auto text-xs font-bold text-slate-500 tabular-nums">
          {visibleResources.length} assets
        </span>
      </div>

      {/* 3-Column Repository Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {visibleResources.map((item) => (
          <article
            key={item.id}
            className="rounded-2xl bg-white border border-slate-200 p-5 flex flex-col justify-between"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="px-2 py-0.5 rounded bg-[#0c2d57] text-white text-[10px] font-bold uppercase">
                    {item.format.replace("_", " ")}
                  </span>
                  {item.course?.code && (
                    <span className="font-mono px-2 py-0.5 rounded bg-blue-50 border border-blue-200 text-[#154c8a] text-[10px] font-bold">
                      {item.course.code}
                    </span>
                  )}
                </div>
                <span className="text-[11px] text-slate-500 tabular-nums">
                  {formatBytes(item.fileSizeBytes)}
                </span>
              </div>
              <h3 className="text-sm font-bold text-[#0c2d57] leading-snug">
                {pickLocalized(locale, item.titleEn, item.titleHi)}
              </h3>
              <p className="text-xs text-slate-600 line-clamp-2">
                {pickLocalized(locale, item.descriptionEn, item.descriptionHi)}
              </p>
              <p className="text-[11px] text-slate-400">
                {item.trainer.name} • {formatDate(item.createdAt, locale)}
              </p>
            </div>

            <div className="flex items-center gap-2 mt-4 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() =>
                  setPreview({
                    title: pickLocalized(locale, item.titleEn, item.titleHi),
                    format: item.format,
                    url: item.url,
                    description: pickLocalized(
                      locale,
                      item.descriptionEn,
                      item.descriptionHi
                    ),
                  })
                }
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#0c2d57] hover:bg-[#154c8a] text-white text-xs font-bold cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" />
                Preview
              </button>
              {item.isOwner && (
                <>
                  <button
                    type="button"
                    onClick={() => startEdit(item)}
                    className="p-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-[#0c2d57] cursor-pointer"
                    aria-label={`Edit ${item.titleEn}`}
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={deletingId === item.id}
                    onClick={() => void handleDelete(item)}
                    className="p-2 rounded-xl border border-red-200 text-red-700 hover:bg-red-50 cursor-pointer disabled:opacity-60"
                    aria-label={`Delete ${item.titleEn}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </>
              )}
            </div>
          </article>
        ))}
      </div>

      <ResourceViewerModal resource={preview} onClose={() => setPreview(null)} />
    </div>
  );
}
