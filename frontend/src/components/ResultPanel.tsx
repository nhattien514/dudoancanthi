"use client";

import { Card, Divider } from "antd";
import {
  SafetyOutlined,
  EyeOutlined,
  AlertOutlined,
  MedicineBoxOutlined,
  ClockCircleOutlined,
  FieldTimeOutlined,
} from "@ant-design/icons";
import type { Lang, PredictResponse } from "@/lib/types";
import { t } from "@/lib/i18n";

interface ResultPanelProps {
  lang: Lang;
  result: PredictResponse | null;
}

const RISK_COLORS: Record<string, string> = {
  no_risk: "var(--risk-green)",
  low: "var(--risk-yellow)",
  moderate: "var(--risk-orange)",
  high: "var(--risk-red)",
};

const RISK_SCALE = [
  { key: "no_risk", label: "scale_no_risk", color: "var(--risk-green)", range: [0, 0] },
  { key: "low", label: "scale_low", color: "var(--risk-yellow)", range: [1, 3] },
  { key: "moderate", label: "scale_moderate", color: "var(--risk-orange)", range: [4, 6] },
  { key: "high", label: "scale_high", color: "var(--risk-red)", range: [7, 9] },
];

function getRecommendations(riskLevel: string, lang: Lang) {
  const recs = [
    {
      icon: <EyeOutlined />,
      title: t(lang, "rec_outdoor_title"),
      desc: t(lang, "rec_outdoor_desc"),
    },
    {
      icon: <SafetyOutlined />,
      title: t(lang, "rec_reading_title"),
      desc: t(lang, "rec_reading_desc"),
    },
  ];

  if (riskLevel !== "no_risk") {
    recs.push({
      icon: <ClockCircleOutlined />,
      title: t(lang, "rec_nearwork_title"),
      desc: t(lang, "rec_nearwork_desc"),
    });
    recs.push({
      icon: <MedicineBoxOutlined />,
      title: t(lang, "rec_checkup_title"),
      desc: t(lang, "rec_checkup_desc"),
    });
  }

  if (riskLevel === "moderate" || riskLevel === "high") {
    recs.push({
      icon: <AlertOutlined />,
      title: t(lang, "rec_intervention_title"),
      desc: t(lang, "rec_intervention_desc"),
    });
  }

  if (riskLevel === "high") {
    recs.push({
      icon: <FieldTimeOutlined />,
      title: t(lang, "rec_monitor_title"),
      desc: t(lang, "rec_monitor_desc"),
    });
  }

  return recs;
}

export default function ResultPanel({ lang, result }: ResultPanelProps) {
  if (!result) {
    return (
      <Card>
        <div className="placeholder-box">
          <div className="placeholder-icon">
            <EyeOutlined />
          </div>
          <p>{t(lang, "placeholder_text")}</p>
        </div>
      </Card>
    );
  }

  const riskColor = RISK_COLORS[result.risk_level] || "var(--text-primary)";
  const markerPos = (result.total_score / result.max_score) * 100;
  const recommendations = getRecommendations(result.risk_level, lang);

  return (
    <Card styles={{ body: { padding: "24px" } }}>
      {/* Score Ring */}
      <div
        className="result-score-ring"
        style={{ borderColor: riskColor }}
      >
        <span className="score-num" style={{ color: riskColor }}>
          {result.total_score}
        </span>
        <span className="score-max">/ {result.max_score}</span>
      </div>

      <div style={{ textAlign: "center", marginBottom: 20 }}>
        <div
          style={{
            fontSize: "1.2rem",
            fontWeight: 800,
            color: riskColor,
            marginBottom: 4,
          }}
        >
          {result.risk_label}
        </div>
        <div style={{ fontSize: "0.88rem", color: "var(--text-secondary)" }}>
          {result.risk_description}
        </div>
        <div
          style={{
            fontSize: "0.82rem",
            color: "var(--text-muted)",
            marginTop: 4,
            fontStyle: "italic",
          }}
        >
          {t(lang, "hist_age_group")}: {result.age_group} | {result.predicted_onset}
        </div>
      </div>

      {/* Risk Scale */}
      <div style={{ marginBottom: 8 }}>
        <div
          style={{
            fontSize: "0.72rem",
            color: "var(--text-muted)",
            textTransform: "uppercase",
            letterSpacing: "0.8px",
            fontWeight: 600,
            marginBottom: 8,
          }}
        >
          {t(lang, "section_scale")}
        </div>
        <div className="risk-scale-bar">
          {RISK_SCALE.map((seg) => {
            const width =
              seg.key === "no_risk"
                ? "12%"
                : seg.key === "high"
                ? "28%"
                : "30%";
            return (
              <div
                key={seg.key}
                className="risk-scale-segment"
                style={{
                  background: seg.color,
                  width,
                }}
              >
                {t(lang, seg.label)}
              </div>
            );
          })}
          <div
            className="risk-marker"
            style={{ left: `${Math.min(markerPos, 97)}%` }}
          />
        </div>
      </div>

      <Divider style={{ borderColor: "var(--border-subtle)", margin: "16px 0" }} />

      {/* Score Breakdown */}
      <div
        style={{
          fontSize: "0.72rem",
          color: "var(--text-muted)",
          textTransform: "uppercase",
          letterSpacing: "0.8px",
          fontWeight: 600,
          marginBottom: 12,
        }}
      >
        {t(lang, "section_detail")}
      </div>
      <div className="breakdown-grid">
        {[
          {
            label: t(lang, "bd_parents"),
            score: result.score_breakdown.parental.score,
            max: result.score_breakdown.parental.max,
          },
          {
            label: t(lang, "bd_ser"),
            score: result.score_breakdown.ser.score,
            max: result.score_breakdown.ser.max,
          },
          {
            label: t(lang, "bd_al"),
            score: result.score_breakdown.axial_length.score,
            max: result.score_breakdown.axial_length.max,
          },
        ].map((item) => (
          <div key={item.label} className="breakdown-card">
            <div className="breakdown-label">{item.label}</div>
            <div className="breakdown-value" style={{ color: riskColor }}>
              {item.score}
              <span style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}>
                {" "}
                / {item.max}
              </span>
            </div>
          </div>
        ))}
      </div>

      <Divider style={{ borderColor: "var(--border-subtle)", margin: "16px 0" }} />

      {/* Model Accuracy */}
      <div
        style={{
          fontSize: "0.72rem",
          color: "var(--text-muted)",
          textTransform: "uppercase",
          letterSpacing: "0.8px",
          fontWeight: 600,
          marginBottom: 4,
        }}
      >
        {t(lang, "section_accuracy")}
      </div>
      <div style={{ fontSize: "0.78rem", color: "var(--text-muted)", marginBottom: 12 }}>
        {t(lang, "accuracy_desc")} {result.age_group})
      </div>
      <div className="metrics-grid">
        <div className="metric-card">
          <div className="metric-value">
            {(result.sensitivity * 100).toFixed(0)}%
          </div>
          <div className="metric-label">{t(lang, "metric_sens")}</div>
        </div>
        <div className="metric-card">
          <div className="metric-value">
            {(result.specificity * 100).toFixed(0)}%
          </div>
          <div className="metric-label">{t(lang, "metric_spec")}</div>
        </div>
        <div className="metric-card">
          <div className="metric-value">{result.auc.toFixed(3)}</div>
          <div className="metric-label">AUC</div>
        </div>
      </div>

      <Divider style={{ borderColor: "var(--border-subtle)", margin: "16px 0" }} />

      {/* Recommendations */}
      <div
        style={{
          fontSize: "0.72rem",
          color: "var(--text-muted)",
          textTransform: "uppercase",
          letterSpacing: "0.8px",
          fontWeight: 600,
          marginBottom: 12,
        }}
      >
        {t(lang, "section_rec")}
      </div>
      {recommendations.map((rec, i) => (
        <div key={i} className="rec-card">
          <div className="rec-icon-wrap">{rec.icon}</div>
          <div className="rec-text">
            <strong>{rec.title}</strong>
            <br />
            {rec.desc}
          </div>
        </div>
      ))}
    </Card>
  );
}
