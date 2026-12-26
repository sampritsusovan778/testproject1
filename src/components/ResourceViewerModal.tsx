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
        return <Video className="w-4 h-4 text-[#c9a44c]" />;
      case "PPT":
        return <Presentation className="w-4 h-4 text-[#c9a44c]" />;
      case "READING":
        return <BookOpen className="w-4 h-4 text-[#6fd3a7]" />;
      case "LINK":
        return <Globe className="w-4 h-4 text-[#c9a44c]" />;
      default:
        return <FileText className="w-4 h-4 text-[#c9a44c]" />;
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={resource.title}
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl max-h-[90vh] bg-surface rounded-md shadow-2xl border border-edge flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-inverse text-ink-inverse px-5 py-3.5 flex items-center justify-between gap-4 border-b border-edge-strong">
          <div className="flex items-center gap-2.5 min-w-0">
            <FormatIcon />
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-bold truncate">{resource.title}</h3>
              <p className="text-[11px] text-ink-inverse/80 flex items-center gap-2">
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
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-white/10 hover:bg-white/20 text-xs font-semibold text-ink-inverse transition-colors"
              >
                <span>Open</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close preview"
              className="p-1.5 rounded hover:bg-white/15 text-ink-inverse/90 hover:text-ink-inverse cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto bg-elevated p-4 sm:p-6">
          {resource.description && (
            <p className="text-xs text-ink-secondary mb-4 bg-surface border border-edge rounded-md px-3.5 py-2.5">
              {resource.description}
            </p>
          )}

          {resource.format === "READING" || (!hasSafeUrl && resource.readingBody) ? (
            <div className="bg-surface border border-edge rounded-md p-6 text-sm text-ink leading-relaxed whitespace-pre-wrap">
              {resource.readingBody || resource.description || "No reading text available."}
            </div>
          ) : ytEmbed ? (
            <div className="aspect-video w-full bg-black rounded-md overflow-hidden border border-edge-strong">
              <iframe
                src={ytEmbed}
                title={resource.title}
                className="w-full h-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          ) : driveEmbed ? (
            <div className="h-[68vh] w-full bg-surface rounded-md overflow-hidden border border-edge-strong">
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
              className="w-full max-h-[65vh] rounded-md bg-black border border-edge-strong"
            >
              Your browser does not support embedded video playback.
            </video>
          ) : isImage ? (
            <div className="flex items-center justify-center bg-surface border border-edge rounded-md p-4">
              <img
                src={resource.url}
                alt={resource.title}
                className="max-h-[65vh] max-w-full object-contain rounded"
              />
            </div>
          ) : isLocalHtml || isUploadedHtml ? (
            <div className="h-[70vh] w-full bg-surface rounded-md overflow-hidden border border-edge-strong">
              <iframe
                src={resource.url}
                title={resource.title}
                className="w-full h-full"
                sandbox="allow-scripts allow-same-origin"
              />
            </div>
          ) : isDirectPdf ? (
            <div className="h-[70vh] w-full bg-surface rounded-md overflow-hidden border border-edge-strong">
              <iframe
                src={resource.url}
                title={resource.title}
                className="w-full h-full"
              />
            </div>
          ) : hasSafeUrl ? (
            <div className="bg-surface border border-edge rounded-md p-8 text-center space-y-4">
              <div className="w-12 h-12 rounded-full bg-accent-soft text-accent flex items-center justify-center mx-auto">
                <ExternalLink className="w-6 h-6" />
              </div>
              <div className="space-y-1 max-w-lg mx-auto">
                <h4 className="text-base font-bold text-ink">
                  External {resource.format} Resource
                </h4>
                <p className="text-xs text-ink-secondary">
                  This institutional resource is hosted externally and may restrict inline iframe
                  embedding. Use the button below to open it securely in a new tab.
                </p>
                <p className="text-[11px] font-mono text-ink-muted break-all pt-1">
                  {resource.url}
                </p>
              </div>
              <a
                href={resource.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-accent hover:bg-accent-hover text-accent-fg text-xs font-semibold"
              >
                <span>Open Resource in New Tab</span>
                <ExternalLink className="w-4 h-4" />
              </a>
            </div>
          ) : (
            <div className="bg-status-err-bg border border-status-err-border rounded-md p-6 text-center text-xs text-status-err-fg">
              This resource URL is empty or blocked by the portal security policy.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
