"use client";

import { useEffect, useState } from "react";

type ScaleKey = "sm" | "md" | "lg";

const SCALE_MAP: Record<ScaleKey, string> = {
  sm: "93.75%",
  md: "100%",
  lg: "106.25%",
};

export function FontScaleControl({ variant = "default" }: { variant?: "default" | "inverse" }) {
  const [scale, setScale] = useState<ScaleKey>("md");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("vs_font_scale") as ScaleKey | null;
      if (saved && saved in SCALE_MAP) {
        setScale(saved);
        document.documentElement.style.fontSize = SCALE_MAP[saved];
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  function apply(next: ScaleKey) {
    setScale(next);
    document.documentElement.style.fontSize = SCALE_MAP[next];
    try {
      window.localStorage.setItem("vs_font_scale", next);
    } catch {
      // ignore storage errors
    }
  }

  const wrap =
    variant === "inverse"
      ? "bg-white/10 border-white/15"
      : "bg-elevated border-edge";

  return (
    <div
      className={`hidden md:inline-flex items-center rounded-md border p-0.5 text-xs font-semibold ${wrap}`}
      role="group"
      aria-label="Adjust text size"
    >
      {(
        [
          ["sm", "A-"],
          ["md", "A"],
          ["lg", "A+"],
        ] as Array<[ScaleKey, string]>
      ).map(([key, label]) => (
        <button
          key={key}
          type="button"
          onClick={() => apply(key)}
          aria-pressed={scale === key}
          className={`px-1.5 py-0.5 rounded transition-colors cursor-pointer ${
            scale === key
              ? "bg-accent text-accent-fg"
              : variant === "inverse"
                ? "text-ink-inverse/80 hover:text-ink-inverse"
                : "text-ink-muted hover:text-ink"
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
