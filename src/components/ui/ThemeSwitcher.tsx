"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme, type ThemePreference } from "@/components/ThemeProvider";

interface ThemeSwitcherProps {
  compact?: boolean;
  variant?: "default" | "inverse";
}

const OPTIONS: Array<{ key: ThemePreference; label: string; icon: typeof Sun }> = [
  { key: "light", label: "Light", icon: Sun },
  { key: "dark", label: "Dark", icon: Moon },
  { key: "system", label: "System", icon: Monitor },
];

export function ThemeSwitcher({ compact = false, variant = "default" }: ThemeSwitcherProps) {
  const { preference, setPreference, mounted } = useTheme();

  const wrapClass =
    variant === "inverse"
      ? "bg-white/10 border-white/15"
      : "bg-elevated border-edge";

  return (
    <div
      role="group"
      aria-label="Theme appearance"
      className={`inline-flex items-center rounded-md border p-0.5 gap-0.5 ${wrapClass}`}
    >
      {OPTIONS.map(({ key, label, icon: Icon }) => {
        const active = mounted && preference === key;
        const btnClass = active
          ? "bg-accent text-accent-fg"
          : variant === "inverse"
            ? "text-ink-inverse/80 hover:text-ink-inverse"
            : "text-ink-muted hover:text-ink";

        return (
          <button
            key={key}
            type="button"
            onClick={() => setPreference(key)}
            aria-label={`${label} theme`}
            aria-pressed={active}
            title={`${label} theme`}
            className={`inline-flex items-center gap-1 rounded px-1.5 py-1 text-xs font-medium transition-colors cursor-pointer ${btnClass}`}
          >
            <Icon className="w-3.5 h-3.5" />
            {!compact && <span className="hidden sm:inline">{label}</span>}
          </button>
        );
      })}
    </div>
  );
}
