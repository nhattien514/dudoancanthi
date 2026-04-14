"use client";

import { useEffect, useState } from "react";
import { ConfigProvider, Segmented, Select, theme } from "antd";
import { GlobalOutlined, MoonOutlined, SunOutlined } from "@ant-design/icons";
import type { Lang, Patient, PredictResponse } from "@/lib/types";
import { t } from "@/lib/i18n";
import PatientSection from "@/components/PatientSection";
import PredictionForm from "@/components/PredictionForm";
import ResultPanel from "@/components/ResultPanel";
import HistoryModal from "@/components/HistoryModal";
import ScoringTable from "@/components/ScoringTable";

type ColorMode = "dark" | "light";

const COLOR_MODE_STORAGE_KEY = "vietcan-color-mode";

function resolveInitialColorMode(): ColorMode {
  if (typeof window === "undefined") return "dark";
  const saved = window.localStorage.getItem(COLOR_MODE_STORAGE_KEY);
  if (saved === "dark" || saved === "light") return saved;
  return window.matchMedia?.("(prefers-color-scheme: dark)")?.matches
    ? "dark"
    : "light";
}

export default function PredictPage() {
  const [lang, setLang] = useState<Lang>("vi");
  const [colorMode, setColorMode] = useState<ColorMode>("dark");
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [result, setResult] = useState<PredictResponse | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);

  useEffect(() => {
    const initial = resolveInitialColorMode();
    document.documentElement.dataset.theme = initial;
    window.localStorage.setItem(COLOR_MODE_STORAGE_KEY, initial);
    queueMicrotask(() => setColorMode(initial));
  }, []);

  const updateColorMode = (next: ColorMode) => {
    setColorMode(next);
    window.localStorage.setItem(COLOR_MODE_STORAGE_KEY, next);
    document.documentElement.dataset.theme = next;
  };

  const antdTheme =
    colorMode === "dark"
      ? {
          algorithm: theme.darkAlgorithm,
          token: {
            colorPrimary: "#00d4ff",
            colorBgBase: "#0a1128",
            colorBgContainer: "#111d3a",
            colorBgElevated: "#111d3a",
            colorBorder: "#1a2d52",
            colorText: "#e8edf5",
            colorTextSecondary: "#8899b8",
            borderRadius: 10,
            fontFamily:
              "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif",
          },
          components: {
            Card: {
              colorBgContainer: "#111d3a",
            },
            Modal: {
              colorBgElevated: "#111d3a",
            },
            Table: {
              colorBgContainer: "transparent",
            },
          },
        }
      : {
          algorithm: theme.defaultAlgorithm,
          token: {
            colorPrimary: "#00a7c7",
            colorBgBase: "#f7f9ff",
            colorBgContainer: "#ffffff",
            colorBgElevated: "#ffffff",
            colorBorder: "#e5e7eb",
            colorText: "#0f172a",
            colorTextSecondary: "#475569",
            borderRadius: 10,
            fontFamily:
              "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif",
          },
          components: {
            Card: {
              colorBgContainer: "#ffffff",
            },
            Modal: {
              colorBgElevated: "#ffffff",
            },
            Table: {
              colorBgContainer: "transparent",
            },
          },
        };

  return (
    <ConfigProvider theme={antdTheme}>
      <div className="app-container">
        <div className="top-controls">
          <div className="theme-switcher">
            <Segmented
              value={colorMode}
              onChange={(v) => updateColorMode(v as ColorMode)}
              options={[
                {
                  value: "light",
                  label: (
                    <span style={{ display: "inline-flex", gap: 8 }}>
                      <SunOutlined />
                      Light
                    </span>
                  ),
                },
                {
                  value: "dark",
                  label: (
                    <span style={{ display: "inline-flex", gap: 8 }}>
                      <MoonOutlined />
                      Dark
                    </span>
                  ),
                },
              ]}
            />
          </div>

          {/* Language Switcher */}
          <div className="lang-switcher">
            <Select
              value={lang}
              onChange={(v) => setLang(v)}
              style={{ width: 120 }}
              suffixIcon={
                <GlobalOutlined style={{ color: "var(--accent-cyan)" }} />
              }
              options={[
                { value: "vi", label: "Tieng Viet" },
                { value: "en", label: "English" },
              ]}
            />
          </div>
        </div>

        {/* Header */}
        <header className="app-header">
          <h1 className="app-title">{t(lang, "title")}</h1>
          <p className="app-subtitle">{t(lang, "subtitle")}</p>
          <p className="app-citation">
            {t(lang, "citation").split("DOI:")[0]}
            <a
              href="https://doi.org/10.1111/opo.13416"
              target="_blank"
              rel="noopener noreferrer"
            >
              DOI: 10.1111/opo.13416
            </a>
          </p>
        </header>

        {/* Main Grid */}
        <div className="main-grid">
          {/* Left Column */}
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <PatientSection
              lang={lang}
              selectedPatient={selectedPatient}
              onSelectPatient={setSelectedPatient}
              onOpenHistory={() => setHistoryOpen(true)}
            />
            <PredictionForm
              lang={lang}
              selectedPatient={selectedPatient}
              onResult={setResult}
            />
            <ScoringTable lang={lang} />
          </div>

          {/* Right Column */}
          <div style={{ position: "sticky", top: 20 }}>
            <ResultPanel lang={lang} result={result} />
          </div>
        </div>

        {/* Footer */}
        <footer className="app-footer">
          <p>{t(lang, "footer_note")}</p>
          <p style={{ marginTop: 8 }}>
            Viet Can Risk Indicator |{" "}
            <a
              href="https://doi.org/10.1111/opo.13416"
              target="_blank"
              rel="noopener noreferrer"
            >
              Fulton et al. (2025)
            </a>
          </p>
        </footer>

        {/* History Modal */}
        <HistoryModal
          lang={lang}
          open={historyOpen}
          patient={selectedPatient}
          onClose={() => setHistoryOpen(false)}
        />
      </div>
    </ConfigProvider>
  );
}
