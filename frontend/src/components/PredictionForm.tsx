"use client";

import { Card, Form, InputNumber, Select, Button, message } from "antd";
import { ExperimentOutlined } from "@ant-design/icons";
import type { Lang, Patient, PredictResponse } from "@/lib/types";
import { t } from "@/lib/i18n";

interface PredictionFormProps {
  lang: Lang;
  selectedPatient: Patient | null;
  onResult: (result: PredictResponse) => void;
}

export default function PredictionForm({
  lang,
  selectedPatient,
  onResult,
}: PredictionFormProps) {
  const [form] = Form.useForm();

  const handlePredict = async (values: Record<string, number>) => {
    try {
      const body: Record<string, unknown> = {
        age: values.age,
        ser: values.ser,
        axial_length: values.axial_length,
        num_myopic_parents: values.num_myopic_parents,
        lang,
      };
      if (selectedPatient) {
        body.patient_id = selectedPatient.patient_id;
      }

      const res = await fetch("/api/predict", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data: PredictResponse = await res.json();
      if (data.success) {
        onResult(data);
        if (selectedPatient && data.prediction_id) {
          message.success(t(lang, "prediction_saved"));
        }
      } else {
        message.error(data.error || t(lang, "error_connection"));
      }
    } catch {
      message.error(t(lang, "error_connection"));
    }
  };

  return (
    <Card
      title={
        <span style={{ color: "var(--text-primary)", fontWeight: 700 }}>
          <ExperimentOutlined style={{ marginRight: 8, color: "var(--accent-cyan)" }} />
          {t(lang, "section_info")}
        </span>
      }
      styles={{ body: { padding: "20px" } }}
    >
      <Form
        form={form}
        layout="vertical"
        onFinish={handlePredict}
        requiredMark={false}
      >
        <Form.Item
          name="age"
          label={t(lang, "label_age")}
          rules={[{ required: true }]}
          extra={
            <span style={{ color: "var(--text-muted)", fontSize: "0.78rem" }}>
              {t(lang, "hint_age")}
            </span>
          }
        >
          <InputNumber min={6} max={10} precision={0} style={{ width: "100%" }} />
        </Form.Item>

        <Form.Item
          name="ser"
          label={t(lang, "label_ser")}
          rules={[{ required: true }]}
          extra={
            <span style={{ color: "var(--text-muted)", fontSize: "0.78rem" }}>
              {t(lang, "hint_ser")}
            </span>
          }
        >
          <InputNumber step={0.125} precision={3} style={{ width: "100%" }} />
        </Form.Item>

        <Form.Item
          name="axial_length"
          label={t(lang, "label_al")}
          rules={[{ required: true }]}
          extra={
            <span style={{ color: "var(--text-muted)", fontSize: "0.78rem" }}>
              {t(lang, "hint_al")}
            </span>
          }
        >
          <InputNumber
            min={19}
            max={28}
            step={0.01}
            precision={2}
            style={{ width: "100%" }}
          />
        </Form.Item>

        <Form.Item
          name="num_myopic_parents"
          label={t(lang, "label_parents")}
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

        <Form.Item style={{ marginBottom: 0, marginTop: 24 }}>
          <Button
            type="primary"
            htmlType="submit"
            icon={<ExperimentOutlined />}
            block
            size="large"
          >
            {t(lang, "btn_predict")}
          </Button>
        </Form.Item>
      </Form>
    </Card>
  );
}
