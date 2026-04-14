"use client";
import { useRef, useState } from "react";
import { ConfigProvider, Input, Button, message, theme } from "antd";
import { TrophyOutlined } from "@ant-design/icons";
import Link from "next/link";
import SpinWheel, { PRIZES, type SpinWheelHandle } from "@/components/SpinWheel";
import SpinResultModal from "@/components/SpinResultModal";
import WinnersModal from "@/components/WinnersModal";

const antdTheme = {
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
    Modal: { colorBgElevated: "#111d3a" },
  },
};

const SERVICES = [
  { icon: "🔬", title: "Dự Đoán Nguy Cơ", desc: "Đánh giá nguy cơ cận thị bằng mô hình khoa học PreMO được xác thực quốc tế" },
  { icon: "👁", title: "Khám Mắt", desc: "Kiểm tra thị lực và tư vấn bởi bác sĩ chuyên khoa nhãn nhi" },
  { icon: "📊", title: "Theo Dõi Tiến Triển", desc: "Lưu lịch sử khám và theo dõi sự phát triển thị lực của trẻ theo thời gian" },
];

const STATS = [
  { value: "10.000+", label: "Trẻ em được khám" },
  { value: "95%", label: "Độ chính xác dự đoán" },
  { value: "8 năm", label: "Kinh nghiệm hoạt động" },
];

const HIGHLIGHTS = [
  { icon: "🏥", title: "Hệ thống phòng khám", sub: "Trên toàn quốc" },
  { icon: "👨‍⚕️", title: "Bác sĩ chuyên khoa", sub: "Nhãn khoa nhi có kinh nghiệm" },
];

export default function LandingPage() {
  const [phone, setPhone] = useState("");
  const [checking, setChecking] = useState(false);
  const [spinTriggered, setSpinTriggered] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [prizeIndex, setPrizeIndex] = useState(0);
  const [winnersOpen, setWinnersOpen] = useState(false);
  const wheelRef = useRef<SpinWheelHandle>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const phoneValid = /^(03|05|07|08|09)\d{8}$/.test(phone);

  async function handleSpinClick() {
    if (!phoneValid || checking || spinTriggered) return;
    setChecking(true);
    try {
      const res = await fetch(`/api/spin-check?phone=${encodeURIComponent(phone)}`);
      const data: { alreadySpun: boolean } = await res.json();
      if (data.alreadySpun) {
        message.warning("Số điện thoại này đã tham gia quay thưởng.");
        return;
      }
      // Determine prize before spinning
      const targetIndex = Math.floor(Math.random() * PRIZES.length);
      setPrizeIndex(targetIndex);
      setSpinTriggered(true);

      // Phát nhạc khi bắt đầu quay
      const audio = new Audio("/audio/melodia-dla-zuzi.mp3");
      audioRef.current = audio;
      audio.play().catch(() => {}); // bỏ qua lỗi autoplay policy

      // Spin the wheel
      wheelRef.current?.spin(targetIndex);

      // Sau khi animation kết thúc (15s): tắt nhạc, lưu DB, hiện modal
      setTimeout(async () => {
        audioRef.current?.pause();
        audioRef.current = null;
        try {
          await fetch("/api/spin", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ phone, prizeIndex: targetIndex, prizeName: PRIZES[targetIndex].name }),
          });
        } catch {
          // Non-blocking: show modal even if DB save fails
        }
        setModalOpen(true);
      }, 15300);
    } catch {
      message.error("Lỗi kết nối. Vui lòng thử lại.");
      setSpinTriggered(false);
    } finally {
      setChecking(false);
    }
  }

  return (
    <ConfigProvider theme={antdTheme}>
      {/* ── Hero ─────────────────────────────────────────────── */}
      <section
        style={{
          background: "linear-gradient(160deg, #0a1128 0%, #111d3a 60%, #0a2040 100%)",
          padding: "60px 24px",
          textAlign: "center",
        }}
      >
        <div style={{ fontSize: 11, color: "#00d4ff", letterSpacing: 2, textTransform: "uppercase", marginBottom: 12 }}>
          Chăm sóc mắt trẻ em
        </div>
        <h1 style={{ fontSize: 36, fontWeight: 800, color: "#fff", margin: "0 0 8px", lineHeight: 1.2 }}>
          Viet Can
          <br />
          <span style={{ color: "#00d4ff" }}>Dự Đoán Nguy Cơ Cận Thị</span>
        </h1>
        <p style={{ color: "#8899b8", fontSize: 15, margin: "0 auto 28px", maxWidth: 520 }}>
          Công cụ đánh giá nguy cơ cận thị ở trẻ em 6–10 tuổi, dựa trên mô hình khoa học
          PreMO được xác thực quốc tế
        </p>
        <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
          <Link href="/predict">
            <Button type="primary" size="large" style={{ height: 44, paddingInline: 28, fontWeight: 700 }}>
              Bắt Đầu Dự Đoán →
            </Button>
          </Link>
          <Button
            size="large"
            style={{ height: 44, paddingInline: 28, background: "transparent", borderColor: "#1a2d52", color: "#8899b8" }}
            onClick={() => document.getElementById("spin-section")?.scrollIntoView({ behavior: "smooth" })}
          >
            Quay Thưởng 🎰
          </Button>
        </div>
      </section>

      {/* ── About ────────────────────────────────────────────── */}
      <section style={{ background: "#0d1730", padding: "48px 24px", borderTop: "1px solid #1a2d52", borderBottom: "1px solid #1a2d52" }}>
        <div style={{ maxWidth: 720, margin: "0 auto" }}>
          <div style={{ fontSize: 11, color: "#00d4ff", letterSpacing: 2, textTransform: "uppercase", marginBottom: 8, textAlign: "center" }}>
            Về chúng tôi
          </div>
          <h2 style={{ fontSize: 24, fontWeight: 800, color: "#fff", textAlign: "center", margin: "0 0 24px" }}>
            Viet Can — Đồng Hành Cùng Thị Lực Trẻ Việt
          </h2>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24, marginBottom: 24 }}>
            <p style={{ color: "#8899b8", fontSize: 13, lineHeight: 1.8, margin: 0 }}>
              <strong style={{ color: "#e8edf5" }}>Viet Can</strong> là nền tảng chăm sóc sức khỏe thị lực chuyên biệt dành cho trẻ em Việt Nam.
              Chúng tôi ứng dụng mô hình dự đoán cận thị{" "}
              <strong style={{ color: "#00d4ff" }}>PreMO</strong> — được xác thực khoa học quốc tế —
              để phát hiện sớm nguy cơ và can thiệp kịp thời.
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {HIGHLIGHTS.map((h) => (
                <div
                  key={h.title}
                  style={{ background: "#111d3a", border: "1px solid #1a2d52", borderRadius: 10, padding: "12px 16px", display: "flex", alignItems: "center", gap: 12 }}
                >
                  <span style={{ fontSize: 22 }}>{h.icon}</span>
                  <div>
                    <div style={{ color: "#fff", fontSize: 13, fontWeight: 600 }}>{h.title}</div>
                    <div style={{ color: "#8899b8", fontSize: 11 }}>{h.sub}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12, marginBottom: 24 }}>
            {STATS.map((s) => (
              <div key={s.label} style={{ background: "#111d3a", border: "1px solid #1a2d52", borderRadius: 10, padding: 16, textAlign: "center" }}>
                <div style={{ color: "#00d4ff", fontSize: 20, fontWeight: 800 }}>{s.value}</div>
                <div style={{ color: "#8899b8", fontSize: 11, marginTop: 4 }}>{s.label}</div>
              </div>
            ))}
          </div>

          <div style={{ textAlign: "center" }}>
            <a
              href="https://vietcan.com/"
              target="_blank"
              rel="noopener noreferrer"
              style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "9px 20px", border: "1px solid #00d4ff", color: "#00d4ff", borderRadius: 8, textDecoration: "none", fontSize: 13, fontWeight: 600 }}
            >
              🌐 Truy cập vietcan.com ↗
            </a>
          </div>
        </div>
      </section>

      {/* ── Spin Wheel ───────────────────────────────────────── */}
      <section id="spin-section" style={{ background: "#060b18", padding: "48px 24px", textAlign: "center" }}>
        <div style={{ fontSize: 11, color: "#00d4ff", letterSpacing: 2, textTransform: "uppercase", marginBottom: 8 }}>
          Sự kiện đặc biệt
        </div>
        <h2 style={{ fontSize: 24, fontWeight: 800, color: "#fff", margin: "0 0 8px" }}>
          🎰 Vòng Quay May Mắn
        </h2>
        <p style={{ color: "#8899b8", fontSize: 13, marginBottom: 32 }}>
          Nhập số điện thoại để tham gia — mỗi người quay 1 lần
        </p>

        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 28 }}>
          <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap", justifyContent: "center" }}>
            <Input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="📱 Nhập số điện thoại (VD: 0901234567)"
              style={{ width: 260 }}
              disabled={spinTriggered}
              maxLength={10}
            />
            <Button
              type="primary"
              size="large"
              onClick={handleSpinClick}
              loading={checking}
              disabled={!phoneValid || spinTriggered}
              style={{ paddingInline: 32, fontWeight: 800, letterSpacing: 1, height: 44 }}
            >
              🎰 QUAY NGAY
            </Button>
          </div>
          <SpinWheel ref={wheelRef} />
        </div>

        {/* Nút xem danh sách trúng thưởng */}
        <div style={{ marginTop: 24 }}>
          <Button
            icon={<TrophyOutlined />}
            onClick={() => setWinnersOpen(true)}
            style={{ background: "transparent", borderColor: "#1a2d52", color: "#8899b8" }}
          >
            Danh sách trúng thưởng
          </Button>
        </div>

        {/* Prize cards */}
        <div style={{ marginTop: 32 }}>
          <div style={{ color: "#8899b8", fontSize: 10, letterSpacing: 2, textTransform: "uppercase", marginBottom: 16 }}>
            Danh sách giải thưởng
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12, maxWidth: 540, margin: "0 auto" }}>
            {PRIZES.map((prize) => (
              <div key={prize.name} style={{ background: "#111d3a", border: "1px solid #1a2d52", borderRadius: 10, padding: 16, textAlign: "center" }}>
                <div style={{ fontSize: 32, marginBottom: 8 }}>{prize.icon}</div>
                <div style={{ color: "#fff", fontSize: 12, fontWeight: 600 }}>{prize.name}</div>
                <div style={{ width: 10, height: 3, background: prize.color, borderRadius: 2, margin: "8px auto 0" }} />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Services ─────────────────────────────────────────── */}
      <section style={{ background: "#0a1128", padding: "48px 24px" }}>
        <h2 style={{ fontSize: 24, fontWeight: 800, color: "#fff", textAlign: "center", margin: "0 0 8px" }}>
          Dịch Vụ Của Chúng Tôi
        </h2>
        <p style={{ color: "#8899b8", fontSize: 13, textAlign: "center", marginBottom: 28 }}>
          Chăm sóc sức khỏe thị lực toàn diện cho trẻ
        </p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16, maxWidth: 720, margin: "0 auto" }}>
          {SERVICES.map((s) => (
            <div key={s.title} style={{ background: "#111d3a", border: "1px solid #1a2d52", borderRadius: 10, padding: "20px 16px", textAlign: "center" }}>
              <div style={{ fontSize: 28, marginBottom: 10 }}>{s.icon}</div>
              <div style={{ color: "#fff", fontSize: 14, fontWeight: 600, marginBottom: 8 }}>{s.title}</div>
              <div style={{ color: "#8899b8", fontSize: 12, lineHeight: 1.6 }}>{s.desc}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ── Footer ───────────────────────────────────────────── */}
      <footer style={{ background: "#060b18", padding: "20px 24px", borderTop: "1px solid #1a2d52" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div style={{ width: 24, height: 24, background: "linear-gradient(135deg, #00d4ff, #0ea5a0)", borderRadius: 5, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12 }}>👁</div>
            <span style={{ color: "#00d4ff", fontWeight: 800, fontSize: 14 }}>Viet Can</span>
          </div>
          <a href="https://vietcan.com/" target="_blank" rel="noopener noreferrer" style={{ color: "#00d4ff", fontSize: 12, textDecoration: "none" }}>
            🌐 vietcan.com ↗
          </a>
        </div>
        <div style={{ borderTop: "1px solid #1a2d52", paddingTop: 12, display: "flex", justifyContent: "space-between" }}>
          <span style={{ color: "#5a6d8e", fontSize: 11 }}>© 2026 Viet Can · Chăm sóc mắt trẻ em Việt Nam</span>
          <span style={{ color: "#5a6d8e", fontSize: 11 }}>info@vietcan.vn</span>
        </div>
      </footer>

      <SpinResultModal
        open={modalOpen}
        prizeIndex={prizeIndex}
        phone={phone}
        onClose={() => setModalOpen(false)}
      />

      <WinnersModal
        open={winnersOpen}
        onClose={() => setWinnersOpen(false)}
      />
    </ConfigProvider>
  );
}
