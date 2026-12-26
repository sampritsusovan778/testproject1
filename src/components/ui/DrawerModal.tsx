"use client";

import { useEffect, type ReactNode } from "react";
import { X } from "lucide-react";

interface DrawerModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  variant?: "drawer" | "modal";
  size?: "sm" | "md" | "lg";
  children: ReactNode;
}

const MAX_W = {
  sm: "max-w-md",
  md: "max-w-xl",
  lg: "max-w-2xl",
};

export function DrawerModal({
  open,
  onClose,
  title,
  subtitle,
  variant = "drawer",
  size = "md",
  children,
}: DrawerModalProps) {
  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className={`fixed inset-0 z-50 bg-black/60 flex ${
        variant === "drawer" ? "justify-end" : "items-center justify-center p-4"
      }`}
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        className={`w-full ${MAX_W[size]} bg-surface text-ink flex flex-col overflow-hidden ${
          variant === "drawer"
            ? "h-full border-l border-edge-strong"
            : "max-h-[90vh] rounded-md border border-edge-strong"
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-inverse text-ink-inverse px-6 py-4 flex items-start justify-between gap-4 border-b border-edge-strong shrink-0">
          <div className="min-w-0">
            <h2 className="font-editorial text-xl font-semibold leading-snug truncate">
              {title}
            </h2>
            {subtitle && (
              <p className="text-xs text-ink-inverse/75 mt-1 leading-snug">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close panel"
            className="p-1.5 rounded-md hover:bg-white/10 text-ink-inverse/80 hover:text-ink-inverse cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">{children}</div>
      </div>
    </div>
  );
}
