"use client";
import { useState } from "react";
import { Modal, Form, Input, Button, message } from "antd";
import { PRIZES } from "@/components/SpinWheel";

interface SpinResultModalProps {
  open: boolean;
  prizeIndex: number;
  phone: string;
  onClose: () => void;
}

export default function SpinResultModal({
  open,
  prizeIndex,
  phone,
  onClose,
}: SpinResultModalProps) {
  const [loading, setLoading] = useState(false);
  const [form] = Form.useForm();
  const prize = PRIZES[prizeIndex];

  async function handleSubmit(values: { fullName: string }) {
    setLoading(true);
    try {
      const res = await fetch("/api/spin-register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, fullName: values.fullName }),
      });
      if (res.ok) {
        message.success("Đăng ký nhận thưởng thành công! Chúng tôi sẽ liên hệ bạn sớm.");
        form.resetFields();
        onClose();
      } else {
        message.error("Có lỗi xảy ra. Vui lòng thử lại.");
      }
    } catch {
      message.error("Lỗi kết nối. Vui lòng thử lại.");
    } finally {
      setLoading(false);
    }
  }

  if (!prize) return null;

  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={null}
      centered
      width={360}
    >
      <div style={{ textAlign: "center", padding: "8px 0 16px" }}>
        <div style={{ fontSize: 64, marginBottom: 8, lineHeight: 1 }}>{prize.icon}</div>
        <div style={{ fontSize: 13, color: "#8899b8", marginBottom: 4 }}>
          🎉 Chúc mừng! Bạn đã nhận được
        </div>
        <div style={{ fontSize: 20, fontWeight: 800, color: prize.color, marginBottom: 24 }}>
          {prize.name}
        </div>
        <Form form={form} layout="vertical" onFinish={handleSubmit}>
          <Form.Item
            label="Họ và tên"
            name="fullName"
            rules={[{ required: true, message: "Vui lòng nhập họ tên để nhận thưởng" }]}
          >
            <Input placeholder="Nhập họ và tên của bạn" size="large" />
          </Form.Item>
          <Form.Item label="Số điện thoại">
            <Input value={phone} disabled size="large" />
          </Form.Item>
          <Button
            type="primary"
            htmlType="submit"
            loading={loading}
            block
            size="large"
            style={{ height: 44, fontWeight: 700 }}
          >
            Đăng ký nhận thưởng
          </Button>
        </Form>
      </div>
    </Modal>
  );
}
