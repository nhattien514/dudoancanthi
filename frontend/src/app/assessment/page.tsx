"use client";

import { useState } from "react";
import { ConfigProvider, theme, Card, Form, InputNumber, Select, Button, message, Divider, Tag } from "antd";
import {
  ExperimentOutlined,
  EyeOutlined,
  SafetyOutlined,
  AlertOutlined,
  MedicineBoxOutlined,
} from "@ant-design/icons";
import { useAppContext } from "@/contexts/AppContext";
import { t } from "@/lib/i18n";
import PatientSection from "@/components/PatientSection";
import AssessmentHistoryModal from "@/components/AssessmentHistoryModal";
import type { Patient } from "@/lib/types";

type Tier = "safe" | "warning" | "intervention";

interface AssessmentResult {
  success: boolean;
  assessment_id?: number | null;
  tier_color: string;
  age: number;
  sex: "male" | "female";
  alCrRatio: number | null;
  alGrowthPerYear: number | null;
  envRiskScore: number | null;
  alTier: Tier;
  alcrTier: Tier | null;
  growthTier: Tier | null;
  serTier: Tier;
  overallTier: Tier;
  overallLabel: string;
  overallDescription: string;
  recommendations: { key: string; title: string; desc: string; severity: Tier }[];
  thresholds: {
    al: { safe: number; warning: number };
    alcr: { safe: number; intervention: number };
    growth: { safe: number; intervention: number };
  };
  error?: string;
}

const TIER_COLORS: Record<Tier, string> = {
  safe: "#22c55e",
  warning: "#f97316",
  intervention: "#ef4444",
};

function tierTagColor(tier: Tier): string {
  return tier === "safe" ? "green" : tier === "warning" ? "orange" : "red";
}

function tierLabel(tier: Tier | null, lang: "vi" | "en"): string {
  if (!tier) return t(lang, "asm_tier_na");
  return t(lang, `asm_tier_${tier}`);
}

export default function AssessmentPage() {
  const { colorMode, lang } = useAppContext();
  const [form] = Form.useForm();
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [result, setResult] = useState<AssessmentResult | null>(null);
  const [loading, setLoading] = useState(false);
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
            fontFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif",
          },
          components: {
            Card: { colorBgContainer: "#111d3a" },
            Modal: { colorBgElevated: "#111d3a" },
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
            fontFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif",
          },
          components: {
            Card: { colorBgContainer: "#ffffff" },
            Modal: { colorBgElevated: "#ffffff" },
          },
        };

  const handleSubmit = async (values: Record<string, unknown>) => {
    if (!selectedPatient) {
      message.warning(t(lang, "asm_require_patient"));
      return;
    }
    setLoading(true);
    try {
      const body: Record<string, unknown> = {
        age: values.age,
        sex: selectedPatient.gender,
        ser: values.ser,
        axial_length: values.axial_length,
        num_myopic_parents: values.num_myopic_parents,
        corneal_radius: values.corneal_radius ?? undefined,
        prev_axial_length: values.prev_axial_length ?? undefined,
        months_since_prev: values.months_since_prev ?? undefined,
        computer_hours_per_day: values.computer_hours_per_day ?? undefined,
        outdoor_hours_per_day: values.outdoor_hours_per_day ?? undefined,
        lang,
        patient_id: selectedPatient.patient_id,
      };

      const res = await fetch("/api/clinical-assessment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data: AssessmentResult = await res.json();
      if (data.success) {
        setResult(data);
        if (selectedPatient && data.assessment_id) {
          message.success(t(lang, "prediction_saved"));
        }
      } else {
        message.error(data.error || t(lang, "error_connection"));
      }
    } catch {
      message.error(t(lang, "error_connection"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <ConfigProvider theme={antdTheme}>
      <div className="app-container">
        <header className="app-header">
          <h1 className="app-title">{t(lang, "asm_title")}</h1>
          <p className="app-subtitle">{t(lang, "asm_subtitle")}</p>
          <p className="app-citation">{t(lang, "asm_citation")}</p>
        </header>

        <div className="main-grid">
          {/* Left Column - Form */}
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <PatientSection
              lang={lang}
              selectedPatient={selectedPatient}
              onSelectPatient={setSelectedPatient}
              onOpenHistory={() => setHistoryOpen(true)}
            />

            <Card
              title={
                <span style={{ color: "var(--text-primary)", fontWeight: 700 }}>
                  <ExperimentOutlined style={{ marginRight: 8, color: "var(--accent-cyan)" }} />
                  {t(lang, "asm_section_biometric")}
                </span>
              }
              styles={{ body: { padding: "20px" } }}
            >
              <Form form={form} layout="vertical" onFinish={handleSubmit} requiredMark={false}>
                <Form.Item name="age" label={t(lang, "asm_label_age")} rules={[{ required: true }]}>
                  <InputNumber min={6} max={15} precision={0} style={{ width: "100%" }} />
                </Form.Item>

                <Form.Item name="ser" label={t(lang, "asm_label_ser")} rules={[{ required: true }]}>
                  <InputNumber step={0.125} precision={3} style={{ width: "100%" }} />
                </Form.Item>

                <Form.Item name="axial_length" label={t(lang, "asm_label_al")} rules={[{ required: true }]}>
                  <InputNumber min={18} max={32} step={0.01} precision={2} style={{ width: "100%" }} />
                </Form.Item>

                <Form.Item name="corneal_radius" label={t(lang, "asm_label_cr")}>
                  <InputNumber min={6} max={10} step={0.01} precision={2} style={{ width: "100%" }} />
                </Form.Item>

                <Form.Item
                  name="num_myopic_parents"
                  label={t(lang, "asm_label_parents")}
                  rules={[{ required: true }]}
                >
                  <Select
                    placeholder={t(lang, "opt_select")}
                    options={[
                      { value: 0, label: t(lang, "opt_0_parents") },
                      { value: 1, label: t(lang, "opt_1_parent") },
                      { value: 2, label: t(lang, "opt_2_parents") },
                    ]}
                  />
                </Form.Item>

                <Divider style={{ margin: "8px 0 16px" }}>{t(lang, "asm_section_history")}</Divider>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                  <Form.Item name="prev_axial_length" label={t(lang, "asm_label_prev_al")}>
                    <InputNumber min={18} max={32} step={0.01} precision={2} style={{ width: "100%" }} />
                  </Form.Item>
                  <Form.Item name="months_since_prev" label={t(lang, "asm_label_months")}>
                    <InputNumber min={1} max={60} precision={1} style={{ width: "100%" }} />
                  </Form.Item>
                </div>

                <Divider style={{ margin: "8px 0 16px" }}>{t(lang, "asm_section_env")}</Divider>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                  <Form.Item name="computer_hours_per_day" label={t(lang, "asm_label_computer")}>
                    <InputNumber min={0} max={16} step={0.5} style={{ width: "100%" }} />
                  </Form.Item>
                  <Form.Item name="outdoor_hours_per_day" label={t(lang, "asm_label_outdoor")}>
                    <InputNumber min={0} max={12} step={0.5} style={{ width: "100%" }} />
                  </Form.Item>
                </div>
                <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: -8, marginBottom: 16 }}>
                  {t(lang, "asm_env_explain")}
                </div>

                <Form.Item style={{ marginBottom: 0 }}>
                  <Button
                    type="primary"
                    htmlType="submit"
                    icon={<ExperimentOutlined />}
                    block
                    size="large"
                    loading={loading}
                  >
                    {t(lang, "asm_btn_assess")}
                  </Button>
                </Form.Item>
              </Form>
            </Card>
          </div>

          {/* Right Column - Result */}
          <div style={{ position: "sticky", top: 72 }}>
            {!result ? (
              <Card>
                <div className="placeholder-box">
                  <div className="placeholder-icon">
                    <EyeOutlined />
                  </div>
                  <p>{t(lang, "asm_placeholder")}</p>
                </div>
              </Card>
            ) : (
              <Card styles={{ body: { padding: "24px" } }}>
                <div
                  style={{
                    border: `4px solid ${result.tier_color}`,
                    borderRadius: 14,
                    padding: "20px 16px",
                    textAlign: "center",
                    marginBottom: 18,
                  }}
                >
                  <div style={{ fontSize: 22, fontWeight: 800, color: result.tier_color }}>
                    {result.overallLabel}
                  </div>
                  <div style={{ fontSize: 13, color: "var(--text-secondary)", marginTop: 6 }}>
                    {result.overallDescription}
                  </div>
                </div>

                <div
                  style={{
                    fontSize: 12,
                    color: "var(--text-muted)",
                    textTransform: "uppercase",
                    letterSpacing: 0.8,
                    fontWeight: 600,
                    marginBottom: 10,
                  }}
                >
                  {t(lang, "asm_summary")}
                </div>

                <IndicatorRow
                  name={t(lang, "asm_indicator_al")}
                  tier={result.alTier}
                  lang={lang}
                  detail={
                    result.sex === "male"
                      ? `≤ ${result.thresholds.al.safe} / ≤ ${result.thresholds.al.warning} mm`
                      : `≤ ${result.thresholds.al.safe} / ≤ ${result.thresholds.al.warning} mm`
                  }
                />
                <IndicatorRow
                  name={t(lang, "asm_indicator_alcr")}
                  tier={result.alcrTier}
                  lang={lang}
                  detail={
                    result.alCrRatio != null
                      ? `${result.alCrRatio.toFixed(3)} (≤3.00 / >3.035)`
                      : "—"
                  }
                />
                <IndicatorRow
                  name={t(lang, "asm_indicator_growth")}
                  tier={result.growthTier}
                  lang={lang}
                  detail={
                    result.alGrowthPerYear != null
                      ? `${result.alGrowthPerYear.toFixed(2)} mm/yr (≤0.15 / ≥0.30)`
                      : "—"
                  }
                />
                <IndicatorRow
                  name={t(lang, "asm_indicator_ser")}
                  tier={result.serTier}
                  lang={lang}
                  detail=""
                />
                <IndicatorRow
                  name={t(lang, "asm_indicator_env")}
                  tier={
                    result.envRiskScore == null
                      ? null
                      : result.envRiskScore > 0
                      ? "warning"
                      : "safe"
                  }
                  lang={lang}
                  detail={
                    result.envRiskScore != null ? result.envRiskScore.toFixed(2) : "—"
                  }
                />

                <Divider style={{ margin: "16px 0" }} />

                <div
                  style={{
                    fontSize: 12,
                    color: "var(--text-muted)",
                    textTransform: "uppercase",
                    letterSpacing: 0.8,
                    fontWeight: 600,
                    marginBottom: 12,
                  }}
                >
                  {t(lang, "asm_recommendations")}
                </div>
                {result.recommendations.map((rec) => (
                  <div key={rec.key} className="rec-card">
                    <div className="rec-icon-wrap" style={{ color: TIER_COLORS[rec.severity] }}>
                      {rec.severity === "intervention" ? (
                        <AlertOutlined />
                      ) : rec.severity === "warning" ? (
                        <MedicineBoxOutlined />
                      ) : (
                        <SafetyOutlined />
                      )}
                    </div>
                    <div className="rec-text">
                      <strong>{rec.title}</strong>
                      <br />
                      {rec.desc}
                    </div>
                  </div>
                ))}
              </Card>
            )}
          </div>
        </div>

        <footer className="app-footer">
          <p>{t(lang, "footer_note")}</p>
        </footer>

        <AssessmentHistoryModal
          lang={lang}
          open={historyOpen}
          patient={selectedPatient}
          onClose={() => setHistoryOpen(false)}
        />
      </div>
    </ConfigProvider>
  );
}

function IndicatorRow({
  name,
  tier,
  detail,
  lang,
}: {
  name: string;
  tier: Tier | null;
  detail: string;
  lang: "vi" | "en";
}) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "10px 12px",
        background: "var(--bg-elevated, rgba(255,255,255,0.02))",
        borderRadius: 8,
        marginBottom: 6,
        border: "1px solid var(--border-subtle)",
      }}
    >
      <div>
        <div style={{ fontWeight: 600, fontSize: 13 }}>{name}</div>
        {detail && (
          <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 2 }}>{detail}</div>
        )}
      </div>
      <Tag color={tier ? tierTagColor(tier) : "default"} style={{ marginRight: 0 }}>
        {tierLabel(tier, lang)}
      </Tag>
    </div>
  );
}
