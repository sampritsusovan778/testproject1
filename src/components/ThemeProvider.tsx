"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type ThemePreference = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

interface ThemeContextValue {
  preference: ThemePreference;
  resolved: ResolvedTheme;
  setPreference: (next: ThemePreference) => void;
  mounted: boolean;
}

const STORAGE_KEY = "vs_theme";

const ThemeContext = createContext<ThemeContextValue>({
  preference: "system",
  resolved: "light",
  setPreference: () => {},
  mounted: false,
});

function resolveSystemTheme(): ResolvedTheme {
  if (typeof window === "undefined") return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function applyThemeClass(resolved: ResolvedTheme) {
  const root = document.documentElement;
  root.classList.toggle("dark", resolved === "dark");
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [preference, setPreferenceState] = useState<ThemePreference>("system");
  const [resolved, setResolved] = useState<ResolvedTheme>("light");
  const [mounted, setMounted] = useState(false);

  const computeAndApply = useCallback((pref: ThemePreference) => {
    const nextResolved: ResolvedTheme = pref === "system" ? resolveSystemTheme() : pref;
    setResolved(nextResolved);
    applyThemeClass(nextResolved);
  }, []);

  useEffect(() => {
    let initial: ThemePreference = "system";
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === "light" || saved === "dark" || saved === "system") {
        initial = saved;
      }
    } catch {
      // ignore storage access issues
    }
    setPreferenceState(initial);
    computeAndApply(initial);
    setMounted(true);
  }, [computeAndApply]);

  useEffect(() => {
    if (!mounted || preference !== "system") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const listener = () => computeAndApply("system");
    mq.addEventListener("change", listener);
    return () => mq.removeEventListener("change", listener);
  }, [mounted, preference, computeAndApply]);

  const setPreference = useCallback(
    (next: ThemePreference) => {
      setPreferenceState(next);
      computeAndApply(next);
      try {
        window.localStorage.setItem(STORAGE_KEY, next);
      } catch {
        // ignore storage access issues
      }
    },
    [computeAndApply]
  );

  const value = useMemo(
    () => ({ preference, resolved, setPreference, mounted }),
    [preference, resolved, setPreference, mounted]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext);
}
