"use client";

import { useState } from "react";
import { ConfigProvider, theme } from "antd";
import type { Patient, PredictResponse } from "@/lib/types";
import { t } from "@/lib/i18n";
import { useAppContext } from "@/contexts/AppContext";
import PatientSection from "@/components/PatientSection";
import PredictionForm from "@/components/PredictionForm";
import ResultPanel from "@/components/ResultPanel";
import HistoryModal from "@/components/HistoryModal";
import ScoringTable from "@/components/ScoringTable";

export default function PredictPage() {
  const { colorMode, lang } = useAppContext();
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [result, setResult] = useState<PredictResponse | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);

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
            Card: { colorBgContainer: "#111d3a" },
            Modal: { colorBgElevated: "#111d3a" },
            Table: { colorBgContainer: "transparent" },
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
            Card: { colorBgContainer: "#ffffff" },
            Modal: { colorBgElevated: "#ffffff" },
            Table: { colorBgContainer: "transparent" },
          },
        };

  return (
    <ConfigProvider theme={antdTheme}>
      <div className="app-container">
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
          <div style={{ position: "sticky", top: 72 }}>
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
