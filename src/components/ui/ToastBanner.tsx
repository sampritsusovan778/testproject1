"use client";

import { useEffect } from "react";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";

export interface ToastMessage {
  kind: "ok" | "err" | "info";
  text: string;
}

interface ToastBannerProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
  autoHideMs?: number;
}

export function ToastBanner({ toast, onDismiss, autoHideMs = 6000 }: ToastBannerProps) {
  useEffect(() => {
    if (!toast || autoHideMs <= 0) return;
    const id = window.setTimeout(onDismiss, autoHideMs);
    return () => window.clearTimeout(id);
  }, [toast, autoHideMs, onDismiss]);

  if (!toast) return null;

  const isOk = toast.kind === "ok";
  const isErr = toast.kind === "err";

  return (
    <div
      role={isErr ? "alert" : "status"}
      aria-live={isErr ? "assertive" : "polite"}
      className={`flex items-start justify-between gap-3 px-4 py-3 rounded-md border text-sm font-medium ${
        isOk
          ? "bg-status-ok-bg border-status-ok-border text-status-ok-fg"
          : isErr
            ? "bg-status-err-bg border-status-err-border text-status-err-fg"
            : "bg-status-info-bg border-status-info-border text-status-info-fg"
      }`}
    >
      <div className="flex items-start gap-2.5">
        {isOk ? (
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
        ) : isErr ? (
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
        ) : (
          <Info className="w-4 h-4 shrink-0 mt-0.5" />
        )}
        <span className="leading-relaxed">{toast.text}</span>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="p-0.5 rounded hover:bg-black/10 cursor-pointer shrink-0"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
