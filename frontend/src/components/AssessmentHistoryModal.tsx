"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Modal,
  Table,
  Tag,
  Button,
  message,
  Popconfirm,
  Empty,
  Divider,
  Descriptions,
} from "antd";
import {
  ArrowLeftOutlined,
  DeleteOutlined,
  CalendarOutlined,
  AlertOutlined,
  SafetyOutlined,
  MedicineBoxOutlined,
  PrinterOutlined,
} from "@ant-design/icons";
import type { Lang, Patient } from "@/lib/types";
import { t } from "@/lib/i18n";
import dayjs from "dayjs";

type Tier = "safe" | "warning" | "intervention";

interface AssessmentRecord {
  assessment_id: number;
  patient_id: number;
  age: number;
  sex: "male" | "female";
  ser: number;
  axial_length: number;
  corneal_radius: number | null;
  al_cr_ratio: number | null;
  prev_axial_length: number | null;
  months_since_prev: number | null;
  al_growth_per_year: number | null;
  num_myopic_parents: number;
  computer_hours_per_day: number | null;
  outdoor_hours_per_day: number | null;
  env_risk_score: number | null;
  al_tier: Tier;
  alcr_tier: Tier | null;
  growth_tier: Tier | null;
  ser_tier: Tier;
  overall_tier: Tier;
  overall_label: string;
  recommendations: { key: string; title: string; desc: string; severity: Tier }[];
  created_at: string;
}

interface Props {
  lang: Lang;
  open: boolean;
  patient: Patient | null;
  onClose: () => void;
}

const TIER_TAG: Record<Tier, string> = {
  safe: "green",
  warning: "orange",
  intervention: "red",
};

const TIER_COLOR: Record<Tier, string> = {
  safe: "#22c55e",
  warning: "#f97316",
  intervention: "#ef4444",
};

function tierLabel(t_: Tier | null, lang: Lang): string {
  if (!t_) return "—";
  return t(lang, `asm_tier_${t_}`);
}

export default function AssessmentHistoryModal({ lang, open, patient, onClose }: Props) {
  const [records, setRecords] = useState<AssessmentRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [detail, setDetail] = useState<AssessmentRecord | null>(null);

  const fetchHistory = useCallback(async () => {
    if (!patient) return;
    setLoading(true);
    try {
      const res = await fetch(
        `/api/patients/${patient.patient_id}/clinical-assessments`
      );
      const data = await res.json();
      if (data.success) setRecords(data.assessments);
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
      const res = await fetch(`/api/clinical-assessments/${id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (data.success) {
        setRecords((prev) => prev.filter((r) => r.assessment_id !== id));
        if (detail?.assessment_id === id) setDetail(null);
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

  const columns = [
    {
      title: t(lang, "asm_history_date"),
      dataIndex: "created_at",
      key: "date",
      render: (v: string) => dayjs(v).format("DD/MM/YYYY"),
    },
    {
      title: t(lang, "hist_age"),
      dataIndex: "age",
      key: "age",
      width: 60,
    },
    {
      title: t(lang, "asm_history_al"),
      dataIndex: "axial_length",
      key: "al",
      width: 80,
      render: (v: number) => v.toFixed(2),
    },
    {
      title: t(lang, "asm_history_alcr"),
      dataIndex: "al_cr_ratio",
      key: "alcr",
      width: 70,
      render: (v: number | null) => (v == null ? "—" : v.toFixed(3)),
    },
    {
      title: t(lang, "asm_history_growth"),
      dataIndex: "al_growth_per_year",
      key: "growth",
      width: 85,
      render: (v: number | null) => (v == null ? "—" : `${v.toFixed(2)}`),
    },
    {
      title: t(lang, "asm_history_tier"),
      dataIndex: "overall_tier",
      key: "tier",
      render: (tier: Tier) => <Tag color={TIER_TAG[tier]}>{tierLabel(tier, lang)}</Tag>,
    },
    {
      title: "",
      key: "actions",
      width: 50,
      render: (_: unknown, r: AssessmentRecord) => (
        <Popconfirm
          title={t(lang, "asm_history_delete_confirm")}
          onConfirm={(e) => {
            e?.stopPropagation();
            handleDelete(r.assessment_id);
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
    const html = buildPrintHtml(detail, patient, lang);
    const w = window.open("", "_blank", "width=900,height=1000");
    if (!w) {
      message.error(lang === "en" ? "Popup blocked" : "Popup bị chặn");
      return;
    }
    w.document.open();
    w.document.write(html);
    w.document.close();
    w.focus();
    setTimeout(() => {
      w.print();
    }, 250);
  };

  const renderDetail = () => {
    if (!detail) return null;
    const color = TIER_COLOR[detail.overall_tier];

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
          <Button
            type="primary"
            icon={<PrinterOutlined />}
            onClick={handlePrint}
          >
            {t(lang, "asm_print")}
          </Button>
        </div>

        <div
          style={{
            background: `linear-gradient(135deg, ${color}15, ${color}08)`,
            border: `1px solid ${color}30`,
            padding: 18,
            borderRadius: 12,
            textAlign: "center",
            marginBottom: 16,
          }}
        >
          <div style={{ fontSize: 20, fontWeight: 800, color }}>
            {detail.overall_label}
          </div>
          <div style={{ fontSize: 12, color: "var(--text-secondary)", marginTop: 4 }}>
            <CalendarOutlined style={{ marginRight: 4 }} />
            {dayjs(detail.created_at).format("DD/MM/YYYY HH:mm")}
          </div>
        </div>

        <Descriptions
          size="small"
          column={2}
          bordered
          title={t(lang, "asm_history_biometric")}
          styles={{ label: { fontWeight: 600, width: 130 } }}
        >
          <Descriptions.Item label={t(lang, "hist_age")}>
            {detail.age} ({lang === "vi" ? (detail.sex === "male" ? "Nam" : "Nữ") : detail.sex})
          </Descriptions.Item>
          <Descriptions.Item label="SER">{detail.ser} D</Descriptions.Item>
          <Descriptions.Item label="AL">{detail.axial_length.toFixed(2)} mm</Descriptions.Item>
          <Descriptions.Item label="CR">
            {detail.corneal_radius != null ? `${detail.corneal_radius.toFixed(2)} mm` : "—"}
          </Descriptions.Item>
          <Descriptions.Item label="AL/CR">
            {detail.al_cr_ratio != null ? detail.al_cr_ratio.toFixed(3) : "—"}
          </Descriptions.Item>
          <Descriptions.Item label={t(lang, "asm_history_growth")}>
            {detail.al_growth_per_year != null
              ? `${detail.al_growth_per_year.toFixed(2)} mm/yr`
              : "—"}
          </Descriptions.Item>
          <Descriptions.Item label={t(lang, "asm_history_parents")}>
            {parentLabel(detail.num_myopic_parents)}
          </Descriptions.Item>
          <Descriptions.Item label={t(lang, "asm_history_env")}>
            {detail.env_risk_score != null ? detail.env_risk_score.toFixed(2) : "—"}
          </Descriptions.Item>
        </Descriptions>

        <Divider style={{ margin: "16px 0 10px" }} />

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 16 }}>
          <TierChip label={t(lang, "asm_history_al_tier")} tier={detail.al_tier} lang={lang} />
          <TierChip label="AL/CR" tier={detail.alcr_tier} lang={lang} />
          <TierChip label={t(lang, "asm_history_growth")} tier={detail.growth_tier} lang={lang} />
          <TierChip label={t(lang, "asm_history_ser_tier")} tier={detail.ser_tier} lang={lang} />
        </div>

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
        {(detail.recommendations || []).map((rec) => (
          <div key={rec.key} className="rec-card">
            <div className="rec-icon-wrap" style={{ color: TIER_COLOR[rec.severity] }}>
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
      </>
    );
  };

  return (
    <Modal
      title={
        detail
          ? t(lang, "asm_history_detail")
          : `${t(lang, "asm_history_title")} — ${patient?.full_name || ""}`
      }
      open={open}
      onCancel={() => {
        onClose();
        setDetail(null);
      }}
      footer={null}
      width={720}
      destroyOnHidden
    >
      {!patient ? (
        <Empty
          description={
            <span style={{ color: "var(--text-muted)" }}>
              {t(lang, "asm_history_select_patient")}
            </span>
          }
          image={Empty.PRESENTED_IMAGE_SIMPLE}
        />
      ) : detail ? (
        renderDetail()
      ) : records.length === 0 && !loading ? (
        <Empty
          description={
            <span style={{ color: "var(--text-muted)" }}>
              {t(lang, "asm_history_no_data")}
            </span>
          }
          image={Empty.PRESENTED_IMAGE_SIMPLE}
        />
      ) : (
        <Table
          dataSource={records}
          columns={columns}
          rowKey="assessment_id"
          loading={loading}
          pagination={{ pageSize: 8, size: "small" }}
          size="small"
          onRow={(record) => ({ onClick: () => setDetail(record) })}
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

function buildPrintHtml(detail: AssessmentRecord, patient: Patient, lang: Lang): string {
  const color = TIER_COLOR[detail.overall_tier];
  const sexLabel =
    lang === "vi"
      ? detail.sex === "male"
        ? "Nam"
        : "Nữ"
      : detail.sex === "male"
      ? "Male"
      : "Female";
  const parentText =
    detail.num_myopic_parents === 0
      ? t(lang, "hist_parents_0")
      : detail.num_myopic_parents === 1
      ? t(lang, "hist_parents_1")
      : t(lang, "hist_parents_2");

  const tierName = (tr: Tier | null) => (tr ? t(lang, `asm_tier_${tr}`) : "—");

  const dob = patient.date_of_birth
    ? new Date(patient.date_of_birth).toLocaleDateString(lang === "en" ? "en-GB" : "vi-VN")
    : "—";
  const assessedAt = new Date(detail.created_at).toLocaleString(
    lang === "en" ? "en-GB" : "vi-VN"
  );

  const biometryRows: [string, string][] = [
    [t(lang, "hist_age"), `${detail.age}`],
    ["SER", `${detail.ser} D`],
    ["AL", `${detail.axial_length.toFixed(2)} mm`],
    ["CR", detail.corneal_radius != null ? `${detail.corneal_radius.toFixed(2)} mm` : "—"],
    ["AL/CR", detail.al_cr_ratio != null ? detail.al_cr_ratio.toFixed(3) : "—"],
    [
      t(lang, "asm_history_growth"),
      detail.al_growth_per_year != null ? `${detail.al_growth_per_year.toFixed(2)} mm/yr` : "—",
    ],
    [t(lang, "asm_history_parents"), parentText],
    [
      t(lang, "asm_history_env"),
      detail.env_risk_score != null ? detail.env_risk_score.toFixed(2) : "—",
    ],
  ];

  const indicatorRows: [string, Tier | null][] = [
    [t(lang, "asm_history_al_tier"), detail.al_tier],
    ["AL/CR", detail.alcr_tier],
    [t(lang, "asm_history_growth"), detail.growth_tier],
    [t(lang, "asm_history_ser_tier"), detail.ser_tier],
  ];

  const recsHtml = (detail.recommendations || [])
    .map(
      (r) => `
        <div class="rec">
          <div class="rec-bar" style="background:${TIER_COLOR[r.severity]}"></div>
          <div>
            <div class="rec-title">${escapeHtml(r.title)}</div>
            <div class="rec-desc">${escapeHtml(r.desc)}</div>
          </div>
        </div>`
    )
    .join("");

  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(t(lang, "asm_print_title"))} — ${escapeHtml(patient.full_name)}</title>
<style>
  * { box-sizing: border-box; }
  body { font-family: 'Plus Jakarta Sans', -apple-system, Segoe UI, sans-serif; color: #0f172a; margin: 0; padding: 24px; }
  h1 { font-size: 22px; margin: 0 0 4px; }
  .meta { font-size: 12px; color: #64748b; margin-bottom: 16px; }
  .hero { border: 2px solid ${color}; border-radius: 12px; padding: 16px; text-align: center; margin-bottom: 18px; background: ${color}10; }
  .hero .label { font-size: 22px; font-weight: 800; color: ${color}; }
  .hero .desc { font-size: 13px; color: #475569; margin-top: 4px; }
  .grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 8px 16px; }
  .row { display: flex; justify-content: space-between; padding: 6px 10px; border: 1px solid #e2e8f0; border-radius: 6px; font-size: 13px; }
  .row b { color: #0f172a; }
  h2 { font-size: 14px; text-transform: uppercase; letter-spacing: 0.8px; color: #475569; margin: 22px 0 10px; border-bottom: 1px solid #e2e8f0; padding-bottom: 4px; }
  .tag { display: inline-block; padding: 2px 10px; border-radius: 999px; font-size: 11px; font-weight: 700; color: #fff; }
  .rec { display: flex; gap: 10px; padding: 10px 12px; border: 1px solid #e2e8f0; border-radius: 8px; margin-bottom: 8px; }
  .rec-bar { width: 4px; border-radius: 4px; flex-shrink: 0; }
  .rec-title { font-weight: 700; font-size: 13px; }
  .rec-desc { font-size: 12px; color: #475569; margin-top: 2px; }
  .footer { margin-top: 30px; font-size: 11px; color: #94a3b8; border-top: 1px solid #e2e8f0; padding-top: 10px; display: flex; justify-content: space-between; }
  .sig { margin-top: 60px; text-align: right; font-size: 12px; color: #475569; }
  .sig-line { display: inline-block; border-bottom: 1px solid #475569; min-width: 220px; height: 1px; margin-top: 28px; }
  @media print { body { padding: 12mm; } button { display: none; } }
</style>
</head>
<body>
  <h1>${escapeHtml(t(lang, "asm_print_title"))}</h1>
  <div class="meta">${escapeHtml(t(lang, "asm_print_assessed_at"))}: ${escapeHtml(assessedAt)}</div>

  <div class="grid2" style="margin-bottom:16px">
    <div class="row"><b>${escapeHtml(t(lang, "asm_print_patient"))}</b><span>${escapeHtml(patient.full_name)}</span></div>
    <div class="row"><b>${escapeHtml(t(lang, "asm_print_dob"))}</b><span>${escapeHtml(dob)}</span></div>
    <div class="row"><b>${escapeHtml(t(lang, "asm_print_sex"))}</b><span>${escapeHtml(sexLabel)}</span></div>
    <div class="row"><b>ID</b><span>#${patient.patient_id}</span></div>
  </div>

  <div class="hero">
    <div class="label">${escapeHtml(detail.overall_label)}</div>
    <div class="desc">${escapeHtml(t(lang, "asm_print_tier"))}</div>
  </div>

  <h2>${escapeHtml(t(lang, "asm_print_biometric"))}</h2>
  <div class="grid2">
    ${biometryRows
      .map(
        ([k, v]) =>
          `<div class="row"><b>${escapeHtml(k)}</b><span>${escapeHtml(v)}</span></div>`
      )
      .join("")}
  </div>

  <h2>${escapeHtml(t(lang, "asm_print_indicators"))}</h2>
  <div class="grid2">
    ${indicatorRows
      .map(
        ([k, tr]) =>
          `<div class="row"><b>${escapeHtml(k)}</b><span class="tag" style="background:${
            tr ? TIER_COLOR[tr] : "#94a3b8"
          }">${escapeHtml(tierName(tr))}</span></div>`
      )
      .join("")}
  </div>

  <h2>${escapeHtml(t(lang, "asm_print_recs"))}</h2>
  ${recsHtml}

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

function TierChip({ label, tier, lang }: { label: string; tier: Tier | null; lang: Lang }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "8px 12px",
        border: "1px solid var(--border-subtle)",
        borderRadius: 8,
      }}
    >
      <span style={{ fontSize: 12, fontWeight: 600 }}>{label}</span>
      <Tag color={tier ? TIER_TAG[tier] : "default"} style={{ margin: 0 }}>
        {tierLabel(tier, lang)}
      </Tag>
    </div>
  );
}
