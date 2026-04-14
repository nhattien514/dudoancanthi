"use client";
import { useEffect, useState } from "react";
import { Modal, Table, Tag, Empty, Button } from "antd";
import { ReloadOutlined, TrophyOutlined } from "@ant-design/icons";
import { PRIZES } from "@/components/SpinWheel";

interface Winner {
  full_name: string | null;
  phone: string;
  prize_name: string;
  prize_index: number;
  spun_at: string;
  registered_at: string | null;
}

interface WinnersModalProps {
  open: boolean;
  onClose: () => void;
}

function maskPhone(phone: string): string {
  if (phone.length < 7) return phone;
  return phone.slice(0, 3) + "****" + phone.slice(-3);
}

export default function WinnersModal({ open, onClose }: WinnersModalProps) {
  const [winners, setWinners] = useState<Winner[]>([]);
  const [loading, setLoading] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const res = await fetch("/api/spin-winners");
      const data = await res.json();
      setWinners(data.winners ?? []);
    } catch {
      // silently ignore
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (open) load();
  }, [open]);

  const columns = [
    {
      title: "#",
      key: "index",
      width: 48,
      render: (_: unknown, __: Winner, i: number) => (
        <span style={{ color: "#8899b8", fontSize: 12 }}>{i + 1}</span>
      ),
    },
    {
      title: "Họ và tên",
      dataIndex: "full_name",
      key: "full_name",
      render: (name: string | null) => name
        ? <span style={{ fontWeight: 600, color: "#e8edf5" }}>{name}</span>
        : <span style={{ color: "#5a6d8e", fontStyle: "italic" }}>Chưa đăng ký</span>,
    },
    {
      title: "Số điện thoại",
      dataIndex: "phone",
      key: "phone",
      render: (p: string) => (
        <span style={{ color: "#8899b8", fontFamily: "monospace" }}>{maskPhone(p)}</span>
      ),
    },
    {
      title: "Giải thưởng",
      dataIndex: "prize_name",
      key: "prize_name",
      render: (name: string, row: Winner) => {
        const prize = PRIZES[row.prize_index];
        return (
          <Tag
            style={{
              background: (prize?.color ?? "#666") + "22",
              border: `1px solid ${prize?.color ?? "#666"}`,
              color: prize?.color ?? "#fff",
              fontWeight: 700,
              fontSize: 12,
            }}
          >
            {prize?.icon} {name}
          </Tag>
        );
      },
    },
    {
      title: "Thời gian quay",
      dataIndex: "spun_at",
      key: "spun_at",
      render: (t: string) => (
        <span style={{ color: "#8899b8", fontSize: 12 }}>
          {new Date(t).toLocaleString("vi-VN")}
        </span>
      ),
    },
  ];

  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={null}
      width={720}
      styles={{ content: { background: "#111d3a", padding: 0 }, header: { background: "#111d3a", padding: "20px 24px 0" } }}
      title={
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", paddingRight: 32 }}>
          <span style={{ fontSize: 17, fontWeight: 800, color: "#fff" }}>
            <TrophyOutlined style={{ color: "#fbbf24", marginRight: 8 }} />
            Danh Sách Trúng Thưởng
          </span>
          <Button
            size="small"
            icon={<ReloadOutlined />}
            onClick={load}
            loading={loading}
            style={{ background: "transparent", borderColor: "#1a2d52", color: "#8899b8" }}
          >
            Làm mới
          </Button>
        </div>
      }
    >
      <div style={{ padding: "16px 24px 24px" }}>
        <Table<Winner>
          dataSource={winners}
          columns={columns}
          rowKey={(r) => r.phone}
          loading={loading}
          pagination={{ pageSize: 10, size: "small" }}
          size="small"
          locale={{
            emptyText: (
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description={<span style={{ color: "#8899b8" }}>Chưa có người đăng ký nhận thưởng</span>}
              />
            ),
          }}
          style={{ background: "transparent" }}
        />
      </div>
    </Modal>
  );
}
