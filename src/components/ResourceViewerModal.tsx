"use client";

import { useEffect } from "react";
import { ExternalLink, FileText, Globe, X, BookOpen, Video, Presentation } from "lucide-react";
import type { LibraryFormat } from "@prisma/client";
import {
  extractGoogleDrivePreviewUrl,
  extractYouTubeEmbedUrl,
  isSafeResourceUrl,
} from "@/lib/validation";
import { formatBytes } from "@/lib/format";

export interface PreviewableResource {
  title: string;
  format: LibraryFormat;
  url: string;
  description?: string;
  readingBody?: string;
  fileSizeBytes?: number | null;
  mimeType?: string | null;
}

interface ResourceViewerModalProps {
  resource: PreviewableResource | null;
  onClose: () => void;
}

export function ResourceViewerModal({ resource, onClose }: ResourceViewerModalProps) {
  useEffect(() => {
    if (!resource) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [resource, onClose]);

  if (!resource) return null;

  const hasSafeUrl = resource.url ? isSafeResourceUrl(resource.url) : false;
  const ytEmbed = hasSafeUrl ? extractYouTubeEmbedUrl(resource.url) : null;
  const driveEmbed = hasSafeUrl ? extractGoogleDrivePreviewUrl(resource.url) : null;
  const lowerUrl = (resource.url ?? "").toLowerCase();
  const isDirectVideo =
    hasSafeUrl &&
    (lowerUrl.endsWith(".mp4") ||
      lowerUrl.endsWith(".webm") ||
      resource.mimeType?.startsWith("video/"));
  const isLocalHtml =
    hasSafeUrl &&
    resource.url.startsWith("/resources/") &&
    lowerUrl.endsWith(".html");
  const isUploadedHtml =
    hasSafeUrl &&
    resource.url.startsWith("/uploads/") &&
    lowerUrl.endsWith(".html");
  const isDirectPdf =
    hasSafeUrl &&
    (lowerUrl.endsWith(".pdf") || resource.mimeType === "application/pdf") &&
    resource.url.startsWith("/uploads/");
  const isImage =
    hasSafeUrl &&
    (lowerUrl.endsWith(".png") ||
      lowerUrl.endsWith(".jpg") ||
      lowerUrl.endsWith(".jpeg") ||
      lowerUrl.endsWith(".webp"));

  function FormatIcon() {
    switch (resource!.format) {
      case "VIDEO":
        return <Video className="w-4 h-4 text-cyan-300" />;
      case "PPT":
        return <Presentation className="w-4 h-4 text-amber-300" />;
      case "READING":
        return <BookOpen className="w-4 h-4 text-emerald-300" />;
      case "LINK":
        return <Globe className="w-4 h-4 text-sky-300" />;
      default:
        return <FileText className="w-4 h-4 text-cyan-200" />;
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-[1px] flex items-center justify-center p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={resource.title}
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl max-h-[90vh] bg-white rounded-lg shadow-2xl border border-slate-200 flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-[#0b2545] text-white px-5 py-3.5 flex items-center justify-between gap-4 border-b-2 border-[#0e7490]">
          <div className="flex items-center gap-2.5 min-w-0">
            <FormatIcon />
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-bold truncate">{resource.title}</h3>
              <p className="text-[11px] text-slate-300 flex items-center gap-2">
                <span className="uppercase font-semibold">{resource.format}</span>
                <span>·</span>
                <span>{formatBytes(resource.fileSizeBytes)}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {hasSafeUrl && (
              <a
                href={resource.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-white/10 hover:bg-white/20 text-xs font-semibold text-white transition-colors"
              >
                <span>Open</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close preview"
              className="p-1.5 rounded hover:bg-white/15 text-slate-200 hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto bg-slate-50 p-4 sm:p-6">
          {resource.description && (
            <p className="text-xs text-slate-600 mb-4 bg-white border border-slate-200 rounded-md px-3.5 py-2.5">
              {resource.description}
            </p>
          )}

          {resource.format === "READING" || (!hasSafeUrl && resource.readingBody) ? (
            <div className="bg-white border border-slate-200 rounded-lg p-6 text-sm text-slate-800 leading-relaxed whitespace-pre-wrap">
              {resource.readingBody || resource.description || "No reading text available."}
            </div>
          ) : ytEmbed ? (
            <div className="aspect-video w-full bg-black rounded-lg overflow-hidden border border-slate-300">
              <iframe
                src={ytEmbed}
                title={resource.title}
                className="w-full h-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          ) : driveEmbed ? (
            <div className="h-[68vh] w-full bg-white rounded-lg overflow-hidden border border-slate-300">
              <iframe
                src={driveEmbed}
                title={resource.title}
                className="w-full h-full"
                sandbox="allow-scripts allow-same-origin allow-popups"
              />
            </div>
          ) : isDirectVideo ? (
            <video
              controls
              src={resource.url}
              className="w-full max-h-[65vh] rounded-lg bg-black border border-slate-300"
            >
              Your browser does not support embedded video playback.
            </video>
          ) : isImage ? (
            <div className="flex items-center justify-center bg-white border border-slate-200 rounded-lg p-4">
              <img
                src={resource.url}
                alt={resource.title}
                className="max-h-[65vh] max-w-full object-contain rounded"
              />
            </div>
          ) : isLocalHtml || isUploadedHtml ? (
            <div className="h-[70vh] w-full bg-white rounded-lg overflow-hidden border border-slate-300">
              <iframe
                src={resource.url}
                title={resource.title}
                className="w-full h-full"
                sandbox="allow-scripts allow-same-origin"
              />
            </div>
          ) : isDirectPdf ? (
            <div className="h-[70vh] w-full bg-white rounded-lg overflow-hidden border border-slate-300">
              <iframe
                src={resource.url}
                title={resource.title}
                className="w-full h-full"
              />
            </div>
          ) : hasSafeUrl ? (
            <div className="bg-white border border-slate-200 rounded-lg p-8 text-center space-y-4">
              <div className="w-12 h-12 rounded-full bg-[#e0f2fe] text-[#0e7490] flex items-center justify-center mx-auto">
                <ExternalLink className="w-6 h-6" />
              </div>
              <div className="space-y-1 max-w-lg mx-auto">
                <h4 className="text-base font-bold text-[#0b2545]">
                  External {resource.format} Resource
                </h4>
                <p className="text-xs text-slate-600">
                  This institutional resource is hosted externally and may restrict inline iframe
                  embedding. Use the button below to open it securely in a new tab.
                </p>
                <p className="text-[11px] font-mono text-slate-500 break-all pt-1">
                  {resource.url}
                </p>
              </div>
              <a
                href={resource.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-[#0b2545] hover:bg-[#133c6b] text-white text-xs font-semibold"
              >
                <span>Open Resource in New Tab</span>
                <ExternalLink className="w-4 h-4" />
              </a>
            </div>
          ) : (
            <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center text-xs text-red-800">
              This resource URL is empty or blocked by the portal security policy.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
