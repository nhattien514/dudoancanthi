"use client";

import { useState, useEffect, useCallback } from "react";
import { Modal, Table, Tag, Button, message, Popconfirm, Empty, Divider } from "antd";
import {
  ArrowLeftOutlined,
  DeleteOutlined,
  CalendarOutlined,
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

  const renderDetail = () => {
    if (!detail) return null;
    const color = riskColor(detail.risk_level);

    return (
      <>
        <Button
          type="text"
          icon={<ArrowLeftOutlined />}
          onClick={() => setDetail(null)}
          style={{ marginBottom: 12, color: "var(--accent-cyan)" }}
        >
          {t(lang, "hist_back")}
        </Button>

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
