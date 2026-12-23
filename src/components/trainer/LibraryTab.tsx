"use client";

import { useState, type FormEvent } from "react";
import {
  AlertTriangle,
  Eye,
  FileCode2,
  Link2,
  Trash2,
  Upload,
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

type PublishMode = "UPLOAD" | "LINK" | "STATIC_DECK";
const FORMAT_FILTERS: Array<"ALL" | LibraryFormat> = [
  "ALL",
  "PDF",
  "PPT",
  "VIDEO",
  "STUDY_MATERIAL",
  "HTML",
  "READING",
  "LINK",
];

const STATIC_DECKS = [
  {
    label: "Operational Doppler Weather Radar Briefing Deck",
    url: "/resources/doppler-radar-briefing.html",
    format: "HTML" as LibraryFormat,
  },
];

export function LibraryTab({
  locale,
  resources,
  competencies,
  courses,
  onRefresh,
}: LibraryTabProps) {
  const [mode, setMode] = useState<PublishMode>("UPLOAD");
  const [titleEn, setTitleEn] = useState("");
  const [titleHi, setTitleHi] = useState("");
  const [descriptionEn, setDescriptionEn] = useState("");
  const [format, setFormat] = useState<LibraryFormat>("PDF");
  const [url, setUrl] = useState("");
  const [competencyId, setCompetencyId] = useState(competencies[0]?.id ?? "");
  const [courseId, setCourseId] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [filter, setFilter] = useState<"ALL" | LibraryFormat>("ALL");
  const [publishing, setPublishing] = useState(false);
  const [readOnlyFallback, setReadOnlyFallback] = useState(false);
  const [status, setStatus] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [preview, setPreview] = useState<PreviewableResource | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const visibleResources =
    filter === "ALL" ? resources : resources.filter((r) => r.format === filter);

  async function handlePublish(e: FormEvent) {
    e.preventDefault();
    setPublishing(true);
    setStatus(null);
    setReadOnlyFallback(false);

    try {
      let finalUrl = url.trim();
      let fileSizeBytes: number | null = null;
      let mimeType: string | null = null;
      let finalFormat = format;

      if (mode === "UPLOAD") {
        if (!selectedFile) {
          setStatus({ type: "err", text: "Please choose a file (<= 25 MB) to upload." });
          return;
        }
        const fd = new FormData();
        fd.append("file", selectedFile);

        const uploadRes = await fetch("/api/upload", { method: "POST", body: fd });
        const uploadJson = await uploadRes.json();
        if (!uploadRes.ok) {
          if (uploadJson.code === "READ_ONLY_FS") {
            setReadOnlyFallback(true);
            setMode("LINK");
          }
          setStatus({
            type: "err",
            text: uploadJson.error ?? "File upload rejected.",
          });
          return;
        }
        finalUrl = uploadJson.url;
        fileSizeBytes = uploadJson.fileSizeBytes;
        mimeType = uploadJson.mimeType;
      } else if (mode === "STATIC_DECK") {
        finalUrl = url.trim() || STATIC_DECKS[0].url;
        finalFormat = "HTML";
        mimeType = "text/html";
      }

      const libRes = await fetch("/api/library", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          titleEn,
          titleHi,
          descriptionEn,
          format: finalFormat,
          url: finalUrl,
          competencyId: competencyId || null,
          courseId: courseId || null,
          fileSizeBytes,
          mimeType,
        }),
      });
      const libJson = await libRes.json();
      if (!libRes.ok) {
        setStatus({ type: "err", text: libJson.error ?? "Unable to save resource." });
        return;
      }

      setTitleEn("");
      setTitleHi("");
      setDescriptionEn("");
      setUrl("");
      setSelectedFile(null);
      await onRefresh();
      setStatus({
        type: "ok",
        text: "Resource published to the Shared Faculty Library (live Telemetry updated).",
      });
    } catch {
      setStatus({ type: "err", text: "Network error while publishing asset." });
    } finally {
      setPublishing(false);
    }
  }

  async function handleDelete(item: LibraryResourceDTO) {
    if (!window.confirm(`Delete library asset "${item.titleEn}"?`)) return;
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
      {/* 3-Mode Publisher */}
      <form
        onSubmit={handlePublish}
        className="bg-white border border-[#dbe3ec] rounded-lg p-6 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
          <div>
            <h2 className="text-lg font-bold text-[#0b2545]">
              {locale === "hi"
                ? "साझा पुस्तकालय एवं 25 MB अपलोड पाइपलाइन"
                : "Shared Library & 25 MB Upload Pipeline"}
            </h2>
            <p className="text-xs text-slate-600">
              Strict MIME/extension whitelist (.pdf, .ppt, .pptx, .mp4, .webm, .html, images)
              and HTTPS / local path validation.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setMode("UPLOAD")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold border cursor-pointer ${
                mode === "UPLOAD"
                  ? "bg-[#0b2545] text-white border-[#0b2545]"
                  : "bg-slate-50 text-slate-700 border-slate-300"
              }`}
            >
              <Upload className="w-3.5 h-3.5" />
              File (≤25 MB)
            </button>
            <button
              type="button"
              onClick={() => setMode("LINK")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold border cursor-pointer ${
                mode === "LINK"
                  ? "bg-[#0b2545] text-white border-[#0b2545]"
                  : "bg-slate-50 text-slate-700 border-slate-300"
              }`}
            >
              <Link2 className="w-3.5 h-3.5" />
              HTTPS / YouTube / Drive
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("STATIC_DECK");
                setFormat("HTML");
                setUrl(STATIC_DECKS[0].url);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold border cursor-pointer ${
                mode === "STATIC_DECK"
                  ? "bg-[#0b2545] text-white border-[#0b2545]"
                  : "bg-slate-50 text-slate-700 border-slate-300"
              }`}
            >
              <FileCode2 className="w-3.5 h-3.5" />
              Static HTML Deck
            </button>
          </div>
        </div>

        {readOnlyFallback && (
          <div className="flex items-start gap-2 p-3 rounded-md bg-amber-50 border border-amber-300 text-amber-900 text-xs">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              <strong>READ_ONLY_FS detected:</strong> Switched to HTTPS / YouTube / Drive Link
              mode automatically so you can publish without local disk writes.
            </span>
          </div>
        )}

        {status && (
          <div
            role="status"
            className={`px-3 py-2 rounded-md text-xs font-medium border ${
              status.type === "ok"
                ? "bg-emerald-50 border-emerald-200 text-emerald-800"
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
            placeholder="Resource Title (English) *"
            value={titleEn}
            onChange={(e) => setTitleEn(e.target.value)}
            className="px-3 py-2 text-sm border border-slate-300 rounded-md focus-ring"
          />
          <input
            type="text"
            placeholder="संसाधन शीर्षक (हिंदी)"
            value={titleHi}
            onChange={(e) => setTitleHi(e.target.value)}
            className="px-3 py-2 text-sm border border-slate-300 rounded-md focus-ring"
          />
        </div>

        <input
          type="text"
          placeholder="Short operational description..."
          value={descriptionEn}
          onChange={(e) => setDescriptionEn(e.target.value)}
          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus-ring"
        />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <select
            value={format}
            onChange={(e) => setFormat(e.target.value as LibraryFormat)}
            className="px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus-ring"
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
            className="px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus-ring"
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
            className="px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus-ring"
          >
            <option value="">Not linked to a course</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.titleEn}
              </option>
            ))}
          </select>
        </div>

        {mode === "UPLOAD" ? (
          <div className="rounded-md border-2 border-dashed border-slate-300 bg-slate-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <input
              type="file"
              accept=".pdf,.ppt,.pptx,.mp4,.webm,.html,.png,.jpg,.jpeg,.webp"
              onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
              className="text-xs text-slate-700"
            />
            <span className="text-[11px] text-slate-500">
              {selectedFile
                ? `${selectedFile.name} (${formatBytes(selectedFile.size)})`
                : "Max 25 MB · UUID-prefixed sanitized storage"}
            </span>
          </div>
        ) : mode === "LINK" ? (
          <input
            type="text"
            required
            placeholder="https://www.youtube.com/watch?v=... or https://drive.google.com/file/d/... or https://..."
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-md focus-ring"
          />
        ) : (
          <select
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-md bg-white focus-ring"
          >
            {STATIC_DECKS.map((deck) => (
              <option key={deck.url} value={deck.url}>
                {deck.label} ({deck.url})
              </option>
            ))}
          </select>
        )}

        <button
          type="submit"
          disabled={publishing}
          className="px-5 py-2 rounded-md bg-[#0e7490] hover:bg-[#0891b2] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
        >
          {publishing ? "Publishing..." : "Publish to Shared Library"}
        </button>
      </form>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-2">
        {FORMAT_FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={`px-3 py-1 rounded-md text-xs font-semibold border cursor-pointer ${
              filter === f
                ? "bg-[#0b2545] text-white border-[#0b2545]"
                : "bg-white text-slate-700 border-slate-300 hover:bg-slate-100"
            }`}
          >
            {f}
          </button>
        ))}
        <span className="ml-auto text-xs font-semibold text-slate-500">
          {visibleResources.length} assets
        </span>
      </div>

      {/* Resource Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {visibleResources.map((item) => (
          <article
            key={item.id}
            className="bg-white border border-[#dbe3ec] rounded-lg p-5 flex flex-col justify-between"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="px-2 py-0.5 rounded bg-[#0b2545] text-white text-[10px] font-bold uppercase">
                  {item.format}
                </span>
                <span className="text-[11px] text-slate-500">
                  {formatBytes(item.fileSizeBytes)}
                </span>
              </div>
              <h3 className="text-sm font-bold text-[#0b2545] leading-snug">
                {pickLocalized(locale, item.titleEn, item.titleHi)}
              </h3>
              {item.competency && (
                <p className="text-[11px] font-semibold text-[#0e7490]">
                  {item.competency.code} ·{" "}
                  {pickLocalized(locale, item.competency.nameEn, item.competency.nameHi)}
                </p>
              )}
              <p className="text-xs text-slate-600 line-clamp-2">
                {pickLocalized(locale, item.descriptionEn, item.descriptionHi)}
              </p>
              <p className="text-[11px] text-slate-400">
                {item.trainer.name} · {formatDate(item.createdAt, locale)}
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
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md bg-[#0b2545] hover:bg-[#133c6b] text-white text-xs font-semibold cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" />
                Preview
              </button>
              {item.isOwner && (
                <button
                  type="button"
                  disabled={deletingId === item.id}
                  onClick={() => handleDelete(item)}
                  className="inline-flex items-center justify-center p-1.5 rounded-md border border-red-200 text-red-700 hover:bg-red-50 cursor-pointer disabled:opacity-60"
                  aria-label={`Delete ${item.titleEn}`}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </article>
        ))}
      </div>

      <ResourceViewerModal resource={preview} onClose={() => setPreview(null)} />
    </div>
  );
}
