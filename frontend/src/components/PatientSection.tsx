"use client";

import { useState, useCallback } from "react";
import {
  Card,
  Input,
  Button,
  Modal,
  Form,
  Select,
  DatePicker,
  List,
  Tag,
  Space,
  message,
  Empty,
} from "antd";
import {
  UserAddOutlined,
  SearchOutlined,
  UserOutlined,
  PhoneOutlined,
  CloseCircleOutlined,
} from "@ant-design/icons";
import type { Lang, Patient } from "@/lib/types";
import { t } from "@/lib/i18n";
import dayjs from "dayjs";

interface PatientSectionProps {
  lang: Lang;
  selectedPatient: Patient | null;
  onSelectPatient: (patient: Patient | null) => void;
  onOpenHistory: () => void;
}

export default function PatientSection({
  lang,
  selectedPatient,
  onSelectPatient,
  onOpenHistory,
}: PatientSectionProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [patients, setPatients] = useState<Patient[]>([]);
  const [searching, setSearching] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form] = Form.useForm();

  const searchPatients = useCallback(
    async (query: string) => {
      if (!query.trim()) {
        setPatients([]);
        return;
      }
      setSearching(true);
      try {
        const res = await fetch(
          `/api/patients?search=${encodeURIComponent(query)}`
        );
        const data = await res.json();
        if (data.success) setPatients(data.patients);
      } catch {
        message.error(t(lang, "error_connection"));
      } finally {
        setSearching(false);
      }
    },
    [lang]
  );

  const handleAddPatient = async (values: Record<string, unknown>) => {
    setSaving(true);
    try {
      const body = {
        full_name: values.full_name,
        date_of_birth: (values.date_of_birth as dayjs.Dayjs).format(
          "YYYY-MM-DD"
        ),
        gender: values.gender,
        phone: values.phone || null,
        email: values.email || null,
        parent_name: values.parent_name || null,
        notes: values.notes || null,
      };
      const res = await fetch("/api/patients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (data.success) {
        message.success(t(lang, "patient_saved"));
        onSelectPatient(data.patient);
        setShowAddModal(false);
        form.resetFields();
      }
    } catch {
      message.error(t(lang, "error_connection"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Card
        title={
          <span style={{ color: "var(--text-primary)", fontWeight: 700 }}>
            {t(lang, "section_patient")}
          </span>
        }
        styles={{ body: { padding: "16px 20px" } }}
      >
        {selectedPatient ? (
          <div className="patient-selected-card">
            <div>
              <div
                style={{
                  fontWeight: 700,
                  fontSize: "1.05rem",
                  color: "var(--accent-cyan)",
                }}
              >
                {selectedPatient.full_name}
              </div>
              <div
                style={{
                  fontSize: "0.82rem",
                  color: "var(--text-secondary)",
                  marginTop: 4,
                }}
              >
                {t(lang, "dob_short")}:{" "}
                {dayjs(selectedPatient.date_of_birth).format("DD/MM/YYYY")} |{" "}
                {selectedPatient.gender === "male"
                  ? t(lang, "gender_male")
                  : t(lang, "gender_female")}
                {selectedPatient.phone && ` | ${selectedPatient.phone}`}
              </div>
            </div>
            <Space>
              <Button size="small" onClick={onOpenHistory}>
                {t(lang, "btn_history")}
              </Button>
              <Button
                size="small"
                type="text"
                icon={<CloseCircleOutlined />}
                onClick={() => onSelectPatient(null)}
                danger
              />
            </Space>
          </div>
        ) : (
          <>
            <Input
              prefix={<SearchOutlined style={{ color: "var(--text-muted)" }} />}
              placeholder={t(lang, "ph_search_patient")}
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                searchPatients(e.target.value);
              }}
              allowClear
              style={{ marginBottom: 12 }}
            />
            {patients.length > 0 && (
              <List
                size="small"
                dataSource={patients}
                style={{
                  maxHeight: 200,
                  overflow: "auto",
                  marginBottom: 12,
                }}
                renderItem={(p) => (
                  <List.Item
                    style={{
                      cursor: "pointer",
                      padding: "8px 12px",
                      borderRadius: 8,
                    }}
                    onClick={() => {
                      onSelectPatient(p);
                      setSearchQuery("");
                      setPatients([]);
                    }}
                  >
                    <div>
                      <span
                        style={{
                          fontWeight: 600,
                          color: "var(--text-primary)",
                        }}
                      >
                        {p.full_name}
                      </span>
                      <Tag
                        color={p.gender === "male" ? "blue" : "magenta"}
                        style={{ marginLeft: 8 }}
                      >
                        {p.gender === "male"
                          ? t(lang, "opt_male")
                          : t(lang, "opt_female")}
                      </Tag>
                      <div
                        style={{
                          fontSize: "0.78rem",
                          color: "var(--text-muted)",
                        }}
                      >
                        {dayjs(p.date_of_birth).format("DD/MM/YYYY")}
                        {p.phone && ` | ${p.phone}`}
                      </div>
                    </div>
                  </List.Item>
                )}
              />
            )}
            {searchQuery && patients.length === 0 && !searching && (
              <Empty
                description={
                  <span style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}>
                    {lang === "vi"
                      ? "Không tìm thấy bệnh nhân"
                      : "No patients found"}
                  </span>
                }
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                style={{ margin: "8px 0" }}
              />
            )}
            <Button
              icon={<UserAddOutlined />}
              onClick={() => setShowAddModal(true)}
              block
              style={{
                borderStyle: "dashed",
                borderColor: "var(--border-accent)",
                color: "var(--accent-cyan)",
              }}
            >
              {t(lang, "btn_new_patient")}
            </Button>
          </>
        )}
      </Card>

      <Modal
        title={t(lang, "modal_new_patient")}
        open={showAddModal}
        onCancel={() => {
          setShowAddModal(false);
          form.resetFields();
        }}
        footer={null}
        destroyOnHidden
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleAddPatient}
          style={{ marginTop: 16 }}
        >
          <Form.Item
            name="full_name"
            label={t(lang, "lbl_fullname")}
            rules={[{ required: true }]}
          >
            <Input prefix={<UserOutlined />} />
          </Form.Item>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <Form.Item
              name="date_of_birth"
              label={t(lang, "lbl_dob")}
              rules={[{ required: true }]}
            >
              <DatePicker style={{ width: "100%" }} format="DD/MM/YYYY" />
            </Form.Item>
            <Form.Item
              name="gender"
              label={t(lang, "lbl_gender")}
              rules={[{ required: true }]}
            >
              <Select
                options={[
                  { value: "male", label: t(lang, "opt_male") },
                  { value: "female", label: t(lang, "opt_female") },
                ]}
              />
            </Form.Item>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <Form.Item name="phone" label={t(lang, "lbl_phone")}>
              <Input prefix={<PhoneOutlined />} />
            </Form.Item>
            <Form.Item name="parent_name" label={t(lang, "lbl_parent_name")}>
              <Input />
            </Form.Item>
          </div>
          <Form.Item name="notes" label={t(lang, "lbl_notes")}>
            <Input.TextArea rows={2} />
          </Form.Item>
          <Form.Item style={{ marginBottom: 0 }}>
            <Button type="primary" htmlType="submit" loading={saving} block>
              {t(lang, "btn_save_patient")}
            </Button>
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
}
