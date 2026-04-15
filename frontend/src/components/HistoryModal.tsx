"use client";

import { useState, useEffect, useCallback } from "react";
import { Modal, Table, Tag, Button, message, Popconfirm, Empty, Divider } from "antd";
import {
  ArrowLeftOutlined,
  DeleteOutlined,
  CalendarOutlined,
  PrinterOutlined,
} from "@ant-design/icons";
import type { Lang, Patient, PredictionRecord } from "@/lib/types";
import { t } from "@/lib/i18n";
import dayjs from "dayjs";

interface HistoryModalProps {
  lang: Lang;
  open: boolean;
  patient: Patient | null;
  onClose: () => void;
}

const RISK_TAG_COLORS: Record<string, string> = {
  no_risk: "green",
  low: "gold",
  moderate: "orange",
  high: "red",
};

export default function HistoryModal({
  lang,
  open,
  patient,
  onClose,
}: HistoryModalProps) {
  const [predictions, setPredictions] = useState<PredictionRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [detail, setDetail] = useState<PredictionRecord | null>(null);

  const fetchHistory = useCallback(async () => {
    if (!patient) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/patients/${patient.patient_id}/predictions`);
      const data = await res.json();
      if (data.success) setPredictions(data.predictions);
    } catch {
      message.error(t(lang, "error_connection"));
    } finally {
      setLoading(false);
    }
  }, [patient, lang]);

  useEffect(() => {
    if (open && patient) {
      fetchHistory();
      setDetail(null);
    }
  }, [open, patient, fetchHistory]);

  const handleDelete = async (id: number) => {
    try {
      const res = await fetch(`/api/predictions/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (data.success) {
        setPredictions((prev) => prev.filter((p) => p.prediction_id !== id));
        if (detail?.prediction_id === id) setDetail(null);
      }
    } catch {
      message.error(t(lang, "error_connection"));
    }
  };

  const parentLabel = (n: number) => {
    if (n === 0) return t(lang, "hist_parents_0");
    if (n === 1) return t(lang, "hist_parents_1");
    return t(lang, "hist_parents_2");
  };

  const riskColor = (level: string) =>
    ({
      no_risk: "var(--risk-green)",
      low: "var(--risk-yellow)",
      moderate: "var(--risk-orange)",
      high: "var(--risk-red)",
    })[level] || "var(--text-primary)";

  const columns = [
    {
      title: t(lang, "hist_date"),
      dataIndex: "created_at",
      key: "date",
      render: (v: string) => dayjs(v).format("DD/MM/YYYY"),
    },
    {
      title: t(lang, "hist_age"),
      dataIndex: "age",
      key: "age",
      width: 70,
    },
    {
      title: t(lang, "hist_score"),
      key: "score",
      width: 90,
      render: (_: unknown, r: PredictionRecord) => (
        <span
          style={{
            fontFamily: "'JetBrains Mono', monospace",
            fontWeight: 700,
            color: riskColor(r.risk_level),
          }}
        >
          {r.total_score}/{r.max_score}
        </span>
      ),
    },
    {
      title: t(lang, "hist_risk"),
      dataIndex: "risk_level",
      key: "risk",
      render: (level: string) => (
        <Tag color={RISK_TAG_COLORS[level] || "default"}>
          {t(lang, level)}
        </Tag>
      ),
    },
    {
      title: "",
      key: "actions",
      width: 50,
      render: (_: unknown, r: PredictionRecord) => (
        <Popconfirm
          title={lang === "vi" ? "Xoá dự đoán này?" : "Delete this prediction?"}
          onConfirm={(e) => {
            e?.stopPropagation();
            handleDelete(r.prediction_id);
          }}
          onCancel={(e) => e?.stopPropagation()}
        >
          <Button
            type="text"
            danger
            size="small"
            icon={<DeleteOutlined />}
            onClick={(e) => e.stopPropagation()}
          />
        </Popconfirm>
      ),
    },
  ];

  const handlePrint = () => {
    if (!detail || !patient) return;
    const html = buildPremoPrintHtml(detail, patient, lang);
    const w = window.open("", "_blank", "width=900,height=1000");
    if (!w) {
      message.error(lang === "en" ? "Popup blocked" : "Popup bị chặn");
      return;
    }
    w.document.open();
    w.document.write(html);
    w.document.close();
    w.focus();
    setTimeout(() => w.print(), 250);
  };

  const renderDetail = () => {
    if (!detail) return null;
    const color = riskColor(detail.risk_level);

    return (
      <>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 12 }}>
          <Button
            type="text"
            icon={<ArrowLeftOutlined />}
            onClick={() => setDetail(null)}
            style={{ color: "var(--accent-cyan)" }}
          >
            {t(lang, "hist_back")}
          </Button>
          <Button type="primary" icon={<PrinterOutlined />} onClick={handlePrint}>
            {t(lang, "asm_print")}
          </Button>
        </div>

        <div
          className="hist-detail-header"
          style={{
            background: `linear-gradient(135deg, ${color}15, ${color}08)`,
            border: `1px solid ${color}30`,
          }}
        >
          <div
            className="result-score-ring"
            style={{
              borderColor: color,
              width: 110,
              height: 110,
              marginBottom: 12,
            }}
          >
            <span className="score-num" style={{ color, fontSize: "2.2rem" }}>
              {detail.total_score}
            </span>
            <span className="score-max">/ {detail.max_score}</span>
          </div>
          <div style={{ fontWeight: 800, fontSize: "1.1rem", color }}>
            {detail.risk_label}
          </div>
          <div
            style={{
              fontSize: "0.85rem",
              color: "var(--text-secondary)",
              marginTop: 4,
            }}
          >
            {detail.risk_description}
          </div>
        </div>

        <div className="hist-info-grid">
          <div className="hist-info-item">
            <div className="hist-info-label">
              <CalendarOutlined style={{ marginRight: 4 }} />
              {t(lang, "hist_exam_date")}
            </div>
            <div className="hist-info-value">
              {dayjs(detail.created_at).format("DD/MM/YYYY HH:mm")}
            </div>
          </div>
          <div className="hist-info-item">
            <div className="hist-info-label">{t(lang, "hist_age_group")}</div>
            <div className="hist-info-value">
              {detail.age} ({lang === "vi" ? "nhóm" : "group"} {detail.age_group})
            </div>
          </div>
          <div className="hist-info-item">
            <div className="hist-info-label">{t(lang, "label_ser")}</div>
            <div className="hist-info-value">{detail.ser} D</div>
          </div>
          <div className="hist-info-item">
            <div className="hist-info-label">{t(lang, "label_al")}</div>
            <div className="hist-info-value">{detail.axial_length} mm</div>
          </div>
          <div className="hist-info-item">
            <div className="hist-info-label">{t(lang, "hist_parents_count")}</div>
            <div className="hist-info-value">
              {parentLabel(detail.num_myopic_parents)}
            </div>
          </div>
          <div className="hist-info-item">
            <div className="hist-info-label">{t(lang, "hist_onset")}</div>
            <div className="hist-info-value" style={{ color, fontSize: "0.9rem" }}>
              {detail.predicted_onset}
            </div>
          </div>
        </div>

        <Divider style={{ borderColor: "var(--border-subtle)" }} />

        <div className="breakdown-grid">
          {[
            {
              label: t(lang, "bd_parents"),
              score: detail.parental_score,
              max: detail.age_group === "6-8" ? 3 : 2,
            },
            {
              label: t(lang, "bd_ser"),
              score: detail.ser_score,
              max: detail.age_group === "6-8" ? 3 : 2,
            },
            {
              label: t(lang, "bd_al"),
              score: detail.al_score,
              max: detail.age_group === "6-8" ? 3 : 2,
            },
          ].map((item) => (
            <div key={item.label} className="breakdown-card">
              <div className="breakdown-label">{item.label}</div>
              <div className="breakdown-value" style={{ color }}>
                {item.score}
                <span
                  style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}
                >
                  {" "}
                  / {item.max}
                </span>
              </div>
            </div>
          ))}
        </div>

        <div className="metrics-grid" style={{ marginTop: 16 }}>
          <div className="metric-card">
            <div className="metric-value">
              {(detail.sensitivity * 100).toFixed(0)}%
            </div>
            <div className="metric-label">{t(lang, "metric_sens")}</div>
          </div>
          <div className="metric-card">
            <div className="metric-value">
              {(detail.specificity * 100).toFixed(0)}%
            </div>
            <div className="metric-label">{t(lang, "metric_spec")}</div>
          </div>
          <div className="metric-card">
            <div className="metric-value">{detail.auc.toFixed(3)}</div>
            <div className="metric-label">AUC</div>
          </div>
        </div>
      </>
    );
  };

  return (
    <Modal
      title={
        detail
          ? t(lang, "hist_detail_title")
          : `${t(lang, "modal_history")} — ${patient?.full_name || ""}`
      }
      open={open}
      onCancel={() => {
        onClose();
        setDetail(null);
      }}
      footer={null}
      width={640}
      destroyOnHidden
    >
      {detail ? (
        renderDetail()
      ) : predictions.length === 0 && !loading ? (
        <Empty
          description={
            <span style={{ color: "var(--text-muted)" }}>
              {t(lang, "hist_no_data")}
            </span>
          }
          image={Empty.PRESENTED_IMAGE_SIMPLE}
        />
      ) : (
        <Table
          dataSource={predictions}
          columns={columns}
          rowKey="prediction_id"
          loading={loading}
          pagination={{ pageSize: 8, size: "small" }}
          size="small"
          onRow={(record) => ({
            onClick: () => setDetail(record),
          })}
        />
      )}
    </Modal>
  );
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

const PREMO_COLORS: Record<string, string> = {
  no_risk: "#22c55e",
  low: "#eab308",
  moderate: "#f97316",
  high: "#ef4444",
};

function buildPremoPrintHtml(detail: PredictionRecord, patient: Patient, lang: Lang): string {
  const color = PREMO_COLORS[detail.risk_level] || "#64748b";
  const sexLabel =
    lang === "vi"
      ? patient.gender === "male"
        ? "Nam"
        : "Nữ"
      : patient.gender === "male"
      ? "Male"
      : "Female";
  const parentText =
    detail.num_myopic_parents === 0
      ? t(lang, "hist_parents_0")
      : detail.num_myopic_parents === 1
      ? t(lang, "hist_parents_1")
      : t(lang, "hist_parents_2");

  const dob = patient.date_of_birth
    ? new Date(patient.date_of_birth).toLocaleDateString(lang === "en" ? "en-GB" : "vi-VN")
    : "—";
  const assessedAt = new Date(detail.created_at).toLocaleString(
    lang === "en" ? "en-GB" : "vi-VN"
  );

  const maxPart = detail.age_group === "6-8" ? 3 : 2;
  const biometryRows: [string, string][] = [
    [t(lang, "hist_age"), `${detail.age} (${detail.age_group})`],
    ["SER", `${detail.ser} D`],
    ["AL", `${detail.axial_length} mm`],
    [t(lang, "hist_parents_count"), parentText],
  ];

  const breakdownRows: [string, number, number][] = [
    [t(lang, "bd_parents"), detail.parental_score, maxPart],
    [t(lang, "bd_ser"), detail.ser_score, maxPart],
    [t(lang, "bd_al"), detail.al_score, maxPart],
  ];

  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(t(lang, "premo_print_title"))} — ${escapeHtml(patient.full_name)}</title>
<style>
  * { box-sizing: border-box; }
  body { font-family: 'Plus Jakarta Sans', -apple-system, Segoe UI, sans-serif; color: #0f172a; margin: 0; padding: 24px; }
  h1 { font-size: 22px; margin: 0 0 4px; }
  .meta { font-size: 12px; color: #64748b; margin-bottom: 16px; }
  .hero { border: 2px solid ${color}; border-radius: 12px; padding: 16px; text-align: center; margin-bottom: 18px; background: ${color}10; }
  .hero .score { font-size: 34px; font-weight: 800; color: ${color}; line-height: 1; }
  .hero .score small { font-size: 18px; color: #64748b; font-weight: 500; }
  .hero .label { font-size: 18px; font-weight: 800; color: ${color}; margin-top: 6px; }
  .hero .desc { font-size: 13px; color: #475569; margin-top: 4px; }
  .grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 8px 16px; }
  .grid3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
  .row { display: flex; justify-content: space-between; padding: 6px 10px; border: 1px solid #e2e8f0; border-radius: 6px; font-size: 13px; }
  .row b { color: #0f172a; }
  h2 { font-size: 14px; text-transform: uppercase; letter-spacing: 0.8px; color: #475569; margin: 22px 0 10px; border-bottom: 1px solid #e2e8f0; padding-bottom: 4px; }
  .card { border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px; text-align: center; }
  .card .v { font-size: 22px; font-weight: 800; color: ${color}; }
  .card .l { font-size: 11px; color: #64748b; text-transform: uppercase; letter-spacing: 0.6px; margin-top: 4px; }
  .footer { margin-top: 30px; font-size: 11px; color: #94a3b8; border-top: 1px solid #e2e8f0; padding-top: 10px; display: flex; justify-content: space-between; }
  .sig { margin-top: 60px; text-align: right; font-size: 12px; color: #475569; }
  .sig-line { display: inline-block; border-bottom: 1px solid #475569; min-width: 220px; height: 1px; margin-top: 28px; }
  @media print { body { padding: 12mm; } button { display: none; } }
</style>
</head>
<body>
  <h1>${escapeHtml(t(lang, "premo_print_title"))}</h1>
  <div class="meta">${escapeHtml(t(lang, "asm_print_assessed_at"))}: ${escapeHtml(assessedAt)}</div>

  <div class="grid2" style="margin-bottom:16px">
    <div class="row"><b>${escapeHtml(t(lang, "asm_print_patient"))}</b><span>${escapeHtml(patient.full_name)}</span></div>
    <div class="row"><b>${escapeHtml(t(lang, "asm_print_dob"))}</b><span>${escapeHtml(dob)}</span></div>
    <div class="row"><b>${escapeHtml(t(lang, "asm_print_sex"))}</b><span>${escapeHtml(sexLabel)}</span></div>
    <div class="row"><b>ID</b><span>#${patient.patient_id}</span></div>
  </div>

  <div class="hero">
    <div class="score">${detail.total_score}<small> / ${detail.max_score}</small></div>
    <div class="label">${escapeHtml(detail.risk_label)}</div>
    <div class="desc">${escapeHtml(detail.risk_description)}</div>
    <div class="desc" style="margin-top:6px;font-style:italic">${escapeHtml(t(lang, "premo_print_onset"))}: ${escapeHtml(detail.predicted_onset)}</div>
  </div>

  <h2>${escapeHtml(t(lang, "asm_print_biometric"))}</h2>
  <div class="grid2">
    ${biometryRows
      .map(([k, v]) => `<div class="row"><b>${escapeHtml(k)}</b><span>${escapeHtml(v)}</span></div>`)
      .join("")}
  </div>

  <h2>${escapeHtml(t(lang, "premo_print_breakdown"))}</h2>
  <div class="grid3">
    ${breakdownRows
      .map(
        ([k, s, m]) =>
          `<div class="card"><div class="v">${s}<small style="font-size:13px;color:#64748b;font-weight:500"> / ${m}</small></div><div class="l">${escapeHtml(k)}</div></div>`
      )
      .join("")}
  </div>

  <h2>${escapeHtml(t(lang, "premo_print_accuracy"))}</h2>
  <div class="grid3">
    <div class="card"><div class="v">${(detail.sensitivity * 100).toFixed(0)}%</div><div class="l">${escapeHtml(t(lang, "metric_sens"))}</div></div>
    <div class="card"><div class="v">${(detail.specificity * 100).toFixed(0)}%</div><div class="l">${escapeHtml(t(lang, "metric_spec"))}</div></div>
    <div class="card"><div class="v">${detail.auc.toFixed(3)}</div><div class="l">AUC</div></div>
  </div>

  <div class="sig">
    <div>${escapeHtml(t(lang, "asm_print_signature"))}</div>
    <div class="sig-line"></div>
  </div>

  <div class="footer">
    <span>${escapeHtml(t(lang, "asm_print_footer"))}</span>
    <span>Viet Can • ${new Date().getFullYear()}</span>
  </div>
</body>
</html>`;
}
