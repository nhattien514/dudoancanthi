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
const LANG_KEY = "vietcan-lang";

export function AppProvider({ children }: { children: ReactNode }) {
  const [colorMode, setColorModeState] = useState<ColorMode>("dark");
  const [lang, setLangState] = useState<Lang>("vi");

  useEffect(() => {
    const savedColor = window.localStorage.getItem(COLOR_MODE_KEY);
    const initialColor: ColorMode =
      savedColor === "dark" || savedColor === "light"
        ? savedColor
        : window.matchMedia?.("(prefers-color-scheme: dark)")?.matches
        ? "dark"
        : "light";
    document.documentElement.dataset.theme = initialColor;

    const savedLang = window.localStorage.getItem(LANG_KEY);
    const initialLang: Lang = savedLang === "en" ? "en" : "vi";

    queueMicrotask(() => {
      setColorModeState(initialColor);
      setLangState(initialLang);
    });
  }, []);

  function setColorMode(next: ColorMode) {
    setColorModeState(next);
    window.localStorage.setItem(COLOR_MODE_KEY, next);
    document.documentElement.dataset.theme = next;
  }

  function setLang(next: Lang) {
    setLangState(next);
    window.localStorage.setItem(LANG_KEY, next);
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
