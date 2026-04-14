"use client";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Lang } from "@/lib/types";

export type ColorMode = "dark" | "light";
export type { Lang };

interface AppContextValue {
  colorMode: ColorMode;
  lang: Lang;
  setColorMode: (v: ColorMode) => void;
  setLang: (v: Lang) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

const COLOR_MODE_KEY = "vietcan-color-mode";

export function AppProvider({ children }: { children: ReactNode }) {
  const [colorMode, setColorModeState] = useState<ColorMode>("dark");
  const [lang, setLang] = useState<Lang>("vi");

  useEffect(() => {
    const saved = window.localStorage.getItem(COLOR_MODE_KEY);
    const initial: ColorMode =
      saved === "dark" || saved === "light"
        ? saved
        : window.matchMedia?.("(prefers-color-scheme: dark)")?.matches
        ? "dark"
        : "light";
    document.documentElement.dataset.theme = initial;
    queueMicrotask(() => setColorModeState(initial));
  }, []);

  function setColorMode(next: ColorMode) {
    setColorModeState(next);
    window.localStorage.setItem(COLOR_MODE_KEY, next);
    document.documentElement.dataset.theme = next;
  }

  return (
    <AppContext.Provider value={{ colorMode, lang, setColorMode, setLang }}>
      {children}
    </AppContext.Provider>
  );
}

export function useAppContext() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useAppContext must be used within AppProvider");
  return ctx;
}
