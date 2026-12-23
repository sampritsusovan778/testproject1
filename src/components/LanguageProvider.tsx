"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { LOCALE_COOKIE_NAME, normalizeLocale, type Locale } from "@/lib/i18n";

interface LanguageContextValue {
  locale: Locale;
  isSwitching: boolean;
  setLocale: (next: Locale) => Promise<void>;
  toggleLocale: () => Promise<void>;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({
  initialLocale,
  children,
}: {
  initialLocale: Locale;
  children: ReactNode;
}) {
  const router = useRouter();
  const [locale, setLocaleState] = useState<Locale>(normalizeLocale(initialLocale));
  const [isSwitching, setIsSwitching] = useState(false);

  // Sync localStorage & <html lang> whenever server initialLocale updates
  useEffect(() => {
    const normalized = normalizeLocale(initialLocale);
    setLocaleState(normalized);
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(LOCALE_COOKIE_NAME, normalized);
      } catch {
        // ignore storage quota/privacy errors
      }
      document.documentElement.lang = normalized;
    }
  }, [initialLocale]);

  const setLocale = useCallback(
    async (next: Locale) => {
      const normalized = normalizeLocale(next);
      setIsSwitching(true);
      setLocaleState(normalized);
      if (typeof window !== "undefined") {
        try {
          window.localStorage.setItem(LOCALE_COOKIE_NAME, normalized);
        } catch {
          // ignore
        }
        document.documentElement.lang = normalized;
      }
      try {
        await fetch("/api/locale", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ locale: normalized }),
        });
        router.refresh();
      } finally {
        setIsSwitching(false);
      }
    },
    [router]
  );

  const toggleLocale = useCallback(async () => {
    await setLocale(locale === "en" ? "hi" : "en");
  }, [locale, setLocale]);

  return (
    <LanguageContext.Provider value={{ locale, isSwitching, setLocale, toggleLocale }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error("useLanguage must be used within a LanguageProvider.");
  }
  return ctx;
}
