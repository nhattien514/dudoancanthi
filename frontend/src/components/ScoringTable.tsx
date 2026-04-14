"use client";

import { Card, Tabs, Table } from "antd";
import { TableOutlined } from "@ant-design/icons";
import type { Lang } from "@/lib/types";
import { t } from "@/lib/i18n";

interface ScoringTableProps {
  lang: Lang;
}

export default function ScoringTable({ lang }: ScoringTableProps) {
  const columns = [
    { title: t(lang, "th_factor"), dataIndex: "factor", key: "factor", width: "30%" },
    { title: t(lang, "th_category"), dataIndex: "category", key: "category" },
    {
      title: t(lang, "th_score"),
      dataIndex: "score",
      key: "score",
      width: 70,
      render: (v: number) => (
        <span
          style={{
            fontFamily: "'JetBrains Mono', monospace",
            fontWeight: 700,
            color: "var(--accent-cyan)",
          }}
        >
          {v}
        </span>
      ),
    },
  ];

  const data68 = [
    { key: "p0", factor: t(lang, "factor_parents"), category: t(lang, "cat_no_parent"), score: 0 },
    { key: "p1", factor: "", category: t(lang, "cat_1_person"), score: 2 },
    { key: "p2", factor: "", category: t(lang, "cat_2_person"), score: 3 },
    { key: "s0", factor: "SER (D)", category: "> 1.00", score: 0 },
    { key: "s1", factor: "", category: `0.75 ${t(lang, "to_word")} 1.00`, score: 2 },
    { key: "s2", factor: "", category: "< 0.75", score: 3 },
    { key: "a0", factor: t(lang, "factor_al") + " (mm)", category: "< 22.94", score: 0 },
    { key: "a1", factor: "", category: `22.94 ${t(lang, "to_word")} 23.11`, score: 1 },
    { key: "a2", factor: "", category: `23.12 ${t(lang, "to_word")} 23.18`, score: 2 },
    { key: "a3", factor: "", category: "> 23.18", score: 3 },
    {
      key: "max",
      factor: t(lang, "max_score"),
      category: "",
      score: 9,
    },
  ];

  const data910 = [
    { key: "p0", factor: t(lang, "factor_parents"), category: t(lang, "cat_no_parent"), score: 0 },
    { key: "p1", factor: "", category: t(lang, "cat_1_person"), score: 1 },
    { key: "p2", factor: "", category: t(lang, "cat_2_person"), score: 2 },
    { key: "s0", factor: "SER (D)", category: "> 0.875", score: 0 },
    { key: "s1", factor: "", category: `0.375 ${t(lang, "to_word")} 0.875`, score: 1 },
    { key: "s2", factor: "", category: "< 0.375", score: 2 },
    { key: "a0", factor: t(lang, "factor_al") + " (mm)", category: "< 23.33", score: 0 },
    { key: "a1", factor: "", category: `23.33 ${t(lang, "to_word")} 23.61`, score: 1 },
    { key: "a2", factor: "", category: "> 23.61", score: 2 },
    {
      key: "max",
      factor: t(lang, "max_score"),
      category: "",
      score: 6,
    },
  ];

  const items = [
    {
      key: "6-8",
      label: t(lang, "tab_age_6_8"),
      children: (
        <Table
          dataSource={data68}
          columns={columns}
          pagination={false}
          size="small"
          bordered
        />
      ),
    },
    {
      key: "9-10",
      label: t(lang, "tab_age_9_10"),
      children: (
        <Table
          dataSource={data910}
          columns={columns}
          pagination={false}
          size="small"
          bordered
        />
      ),
    },
  ];

  return (
    <Card
      title={
        <span style={{ color: "var(--text-primary)", fontWeight: 700 }}>
          <TableOutlined style={{ marginRight: 8, color: "var(--accent-cyan)" }} />
          {t(lang, "section_ref")}
        </span>
      }
    >
      <Tabs items={items} />
    </Card>
  );
}
