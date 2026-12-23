"use client";

import { Download, ExternalLink, FileText, X } from "lucide-react";
import type { LibraryFormat } from "@prisma/client";
import {
  extractGoogleDrivePreviewUrl,
  extractVimeoEmbedUrl,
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

  const lowerUrl = resource.url.toLowerCase();
  const youtubeEmbed = extractYouTubeEmbedUrl(resource.url);
  const vimeoEmbed = extractVimeoEmbedUrl(resource.url);
  const drivePreview = extractGoogleDrivePreviewUrl(resource.url);
  const isHttps = lowerUrl.startsWith("https://");
  const isLocalFile =
    resource.url.startsWith("/uploads/") || resource.url.startsWith("/resources/");
  const isDirectVideo =
    lowerUrl.endsWith(".mp4") || lowerUrl.endsWith(".webm");
  const isImage = /\.(png|jpe?g|webp)$/i.test(resource.url);
  const isPdf =
    (resource.format === "PDF" || lowerUrl.endsWith(".pdf")) &&
    (isLocalFile || lowerUrl.endsWith(".pdf"));
  const isPpt =
    resource.format === "PPT" || lowerUrl.endsWith(".ppt") || lowerUrl.endsWith(".pptx");
  const isHtmlDeck =
    resource.format === "HTML" ||
    (resource.url.startsWith("/resources/") && lowerUrl.endsWith(".html")) ||
    lowerUrl.endsWith(".html");
  const isReader =
    Boolean(resource.readingBody) ||
    ((resource.format === "READING" || resource.format === "STUDY_MATERIAL") &&
      !isPdf &&
      !isHtmlDeck &&
      !isImage &&
      !isDirectVideo &&
      !youtubeEmbed &&
      !vimeoEmbed);

  const officeViewerUrl =
    isPpt && isHttps && !drivePreview
      ? `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(resource.url)}`
      : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={resource.title}
    >
      <div className="bg-white w-full max-w-5xl rounded-lg shadow-2xl border border-slate-300 overflow-hidden flex flex-col max-h-[90vh]">
        <div className="bg-[#0b2545] text-white px-5 py-3.5 flex items-center justify-between gap-4 border-b-2 border-[#0e7490]">
          <div className="min-w-0 flex items-center gap-2">
            <span className="inline-block shrink-0 text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-white/15 text-cyan-200">
              {resource.format}
            </span>
            <h2 className="text-sm sm:text-base font-bold truncate">{resource.title}</h2>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {resource.url && isLocalFile && (
              <a
                href={resource.url}
                download
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white/10 hover:bg-white/20 text-xs font-semibold transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                Download
              </a>
            )}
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
          {youtubeEmbed ? (
            <iframe
              src={youtubeEmbed}
              title={resource.title}
              className="w-full flex-1 min-h-[460px] rounded border border-slate-300 bg-black"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          ) : vimeoEmbed ? (
            <iframe
              src={vimeoEmbed}
              title={resource.title}
              className="w-full flex-1 min-h-[460px] rounded border border-slate-300 bg-black"
              allow="autoplay; fullscreen; picture-in-picture"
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
            <div className="flex-1 flex flex-col gap-2 min-h-[500px]">
              <iframe
                src={resource.url}
                title={resource.title}
                className="w-full flex-1 min-h-[480px] rounded border border-slate-300 bg-white"
              />
              <div className="flex justify-end">
                <a
                  href={resource.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0e7490] hover:underline"
                >
                  <Download className="w-3.5 h-3.5" />
                  Open or Download PDF
                </a>
              </div>
            </div>
          ) : officeViewerUrl ? (
            <div className="flex-1 flex flex-col gap-2 min-h-[500px]">
              <iframe
                src={officeViewerUrl}
                title={resource.title}
                className="w-full flex-1 min-h-[480px] rounded border border-slate-300 bg-white"
              />
              <p className="text-[11px] text-slate-500 text-center">
                Rendered via Microsoft Office Online Viewer. If unavailable, use Open/Download
                above.
              </p>
            </div>
          ) : isPpt && isLocalFile ? (
            <div className="bg-white rounded-md border border-slate-200 p-8 max-w-xl mx-auto my-auto text-center space-y-3">
              <FileText className="w-10 h-10 text-[#0e7490] mx-auto" />
              <h3 className="text-base font-bold text-[#0b2545]">{resource.title}</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Local PowerPoint presentations cannot be rendered inside external Office viewers
                from a private network. Download the deck directly to view slides offline.
              </p>
              <a
                href={resource.url}
                download
                className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#0b2545] text-white text-xs font-semibold hover:bg-[#133c6b]"
              >
                <Download className="w-3.5 h-3.5" />
                Download Presentation
              </a>
            </div>
          ) : isReader ? (
            <div className="bg-white rounded-md border border-slate-200 p-6 max-w-3xl mx-auto w-full space-y-4">
              <div>
                <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-cyan-50 text-[#0e7490] border border-cyan-200 mb-2">
                  {resource.format}
                </span>
                <h3 className="text-lg font-bold text-[#0b2545]">{resource.title}</h3>
              </div>
              {resource.description && (
                <p className="text-xs font-medium text-slate-500 border-l-2 border-[#0e7490] pl-3">
                  {resource.description}
                </p>
              )}
              {resource.readingBody && (
                <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
                  {resource.readingBody}
                </p>
              )}
              {resource.url && (
                <div className="pt-3 border-t border-slate-200">
                  <a
                    href={resource.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0e7490] hover:underline"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Open Associated Study Resource
                  </a>
                </div>
              )}
            </div>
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
