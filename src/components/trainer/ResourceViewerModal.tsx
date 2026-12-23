"use client";

import { ExternalLink, X } from "lucide-react";
import type { LibraryFormat } from "@prisma/client";
import {
  extractGoogleDrivePreviewUrl,
  extractYouTubeEmbedUrl,
} from "@/lib/validation";

export interface PreviewableResource {
  title: string;
  format: LibraryFormat;
  url: string;
  description?: string;
  readingBody?: string;
}

interface ResourceViewerModalProps {
  resource: PreviewableResource | null;
  onClose: () => void;
}

export function ResourceViewerModal({ resource, onClose }: ResourceViewerModalProps) {
  if (!resource) return null;

  const youtubeEmbed = extractYouTubeEmbedUrl(resource.url);
  const drivePreview = extractGoogleDrivePreviewUrl(resource.url);
  const isLocalFile =
    resource.url.startsWith("/uploads/") || resource.url.startsWith("/resources/");
  const isDirectVideo =
    resource.url.toLowerCase().endsWith(".mp4") ||
    resource.url.toLowerCase().endsWith(".webm");
  const isImage = /\.(png|jpe?g|webp)$/i.test(resource.url);
  const isPdf =
    resource.format === "PDF" &&
    (isLocalFile || resource.url.toLowerCase().endsWith(".pdf"));
  const isHtmlDeck =
    resource.format === "HTML" ||
    (resource.url.startsWith("/resources/") && resource.url.endsWith(".html"));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={resource.title}
    >
      <div className="bg-white w-full max-w-5xl rounded-lg shadow-2xl border border-slate-300 overflow-hidden flex flex-col max-h-[90vh]">
        <div className="bg-[#0b2545] text-white px-5 py-3.5 flex items-center justify-between gap-4 border-b-2 border-[#0e7490]">
          <div className="min-w-0">
            <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-white/15 text-cyan-200 mr-2">
              {resource.format}
            </span>
            <h2 className="inline text-sm sm:text-base font-bold truncate">
              {resource.title}
            </h2>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {resource.url && (
              <a
                href={resource.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white/10 hover:bg-white/20 text-xs font-semibold transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Open
              </a>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded hover:bg-white/15 transition-colors cursor-pointer"
              aria-label="Close preview"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-auto bg-slate-100 p-4 min-h-[420px] flex flex-col">
          {resource.readingBody ? (
            <div className="bg-white rounded-md border border-slate-200 p-6 max-w-3xl mx-auto w-full space-y-3">
              <h3 className="text-lg font-bold text-[#0b2545]">{resource.title}</h3>
              <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
                {resource.readingBody}
              </p>
            </div>
          ) : youtubeEmbed ? (
            <iframe
              src={youtubeEmbed}
              title={resource.title}
              className="w-full flex-1 min-h-[460px] rounded border border-slate-300 bg-black"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          ) : drivePreview ? (
            <iframe
              src={drivePreview}
              title={resource.title}
              className="w-full flex-1 min-h-[500px] rounded border border-slate-300 bg-white"
            />
          ) : isDirectVideo ? (
            <video
              controls
              src={resource.url}
              className="w-full max-h-[520px] rounded bg-black mx-auto"
            />
          ) : isImage ? (
            <img
              src={resource.url}
              alt={resource.title}
              className="max-h-[520px] w-auto mx-auto rounded border border-slate-300 bg-white"
            />
          ) : isHtmlDeck ? (
            <iframe
              src={resource.url}
              title={resource.title}
              sandbox="allow-scripts allow-same-origin"
              className="w-full flex-1 min-h-[520px] rounded border border-slate-300 bg-white"
            />
          ) : isPdf ? (
            <iframe
              src={resource.url}
              title={resource.title}
              className="w-full flex-1 min-h-[520px] rounded border border-slate-300 bg-white"
            />
          ) : (
            <div className="bg-white rounded-md border border-slate-200 p-8 max-w-xl mx-auto my-auto text-center space-y-3">
              <h3 className="text-base font-bold text-[#0b2545]">{resource.title}</h3>
              {resource.description && (
                <p className="text-xs text-slate-600 leading-relaxed">
                  {resource.description}
                </p>
              )}
              <p className="text-xs text-slate-500">
                External institutional portals often disallow inline iframe embedding
                (X-Frame-Options). Open this verified HTTPS resource in a new tab to inspect
                it directly.
              </p>
              <a
                href={resource.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#0b2545] text-white text-xs font-semibold hover:bg-[#133c6b]"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Open Verified Resource
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
