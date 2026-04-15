"use client";
import { useRef, useState } from "react";
import { Input, Button, message } from "antd";
import { TrophyOutlined } from "@ant-design/icons";
import Link from "next/link";
import SpinWheel, { PRIZES, type SpinWheelHandle } from "@/components/SpinWheel";
import SpinResultModal from "@/components/SpinResultModal";
import WinnersModal from "@/components/WinnersModal";
import { useAppContext } from "@/contexts/AppContext";
import { t } from "@/lib/i18n";

export default function LandingPage() {
  const { lang } = useAppContext();
  const [phone, setPhone] = useState("");
  const [checking, setChecking] = useState(false);
  const [spinTriggered, setSpinTriggered] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [prizeIndex, setPrizeIndex] = useState(0);
  const [winnersOpen, setWinnersOpen] = useState(false);
  const wheelRef = useRef<SpinWheelHandle>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const phoneValid = /^(03|05|07|08|09)\d{8}$/.test(phone);

  const SERVICES = [
    { icon: "🔬", title: t(lang, "home_service_predict_title"), desc: t(lang, "home_service_predict_desc") },
    { icon: "👁", title: t(lang, "home_service_exam_title"), desc: t(lang, "home_service_exam_desc") },
    { icon: "📊", title: t(lang, "home_service_track_title"), desc: t(lang, "home_service_track_desc") },
  ];

  const STATS = [
    { value: t(lang, "home_stat_children_value"), label: t(lang, "home_stat_children") },
    { value: t(lang, "home_stat_accuracy_value"), label: t(lang, "home_stat_accuracy") },
    { value: t(lang, "home_stat_experience_value"), label: t(lang, "home_stat_experience") },
  ];

  const HIGHLIGHTS = [
    { icon: "🏥", title: t(lang, "home_highlight_clinic_title"), sub: t(lang, "home_highlight_clinic_sub") },
    { icon: "👨‍⚕️", title: t(lang, "home_highlight_doctor_title"), sub: t(lang, "home_highlight_doctor_sub") },
  ];

  async function handleSpinClick() {
    if (!phoneValid || checking || spinTriggered) return;
    setChecking(true);
    try {
      const res = await fetch(`/api/spin-check?phone=${encodeURIComponent(phone)}`);
      const data: { alreadySpun: boolean } = await res.json();
      if (data.alreadySpun) {
        message.warning(t(lang, "home_spin_already_spun"));
        return;
      }
      const targetIndex = Math.floor(Math.random() * PRIZES.length);
      setPrizeIndex(targetIndex);
      setSpinTriggered(true);

      const audio = new Audio("/audio/melodia-dla-zuzi.mp3");
      audioRef.current = audio;
      audio.play().catch(() => {});

      wheelRef.current?.spin(targetIndex);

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
      message.error(t(lang, "home_spin_network_error"));
      setSpinTriggered(false);
    } finally {
      setChecking(false);
    }
  }

  return (
    <>
      {/* ── Hero ─────────────────────────────────────────────── */}
      <section
        style={{
          background:
            "linear-gradient(160deg, var(--bg-main) 0%, var(--bg-card) 60%, var(--bg-deep) 100%)",
          padding: "60px 24px",
          textAlign: "center",
        }}
      >
        <div style={{ fontSize: 11, color: "var(--accent-cyan)", letterSpacing: 2, textTransform: "uppercase", marginBottom: 12 }}>
          {t(lang, "home_eyebrow_care")}
        </div>
        <h1 style={{ fontSize: 36, fontWeight: 800, color: "var(--text-primary)", margin: "0 0 8px", lineHeight: 1.2 }}>
          {t(lang, "home_hero_brand")}
          <br />
          <span style={{ color: "var(--accent-cyan)" }}>{t(lang, "home_hero_title")}</span>
        </h1>
        <p style={{ color: "var(--text-secondary)", fontSize: 15, margin: "0 auto 28px", maxWidth: 520 }}>
          {t(lang, "home_hero_desc")}
        </p>
        <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
          <Link href="/predict">
            <Button type="primary" size="large" style={{ height: 44, paddingInline: 28, fontWeight: 700 }}>
              {t(lang, "home_btn_start")}
            </Button>
          </Link>
          <Button
            size="large"
            style={{ height: 44, paddingInline: 28, background: "transparent", borderColor: "var(--border-subtle)", color: "var(--text-secondary)" }}
            onClick={() => document.getElementById("spin-section")?.scrollIntoView({ behavior: "smooth" })}
          >
            {t(lang, "home_btn_spin")}
          </Button>
        </div>
      </section>

      {/* ── About ────────────────────────────────────────────── */}
      <section style={{ background: "var(--bg-main)", padding: "48px 24px", borderTop: "1px solid var(--border-subtle)", borderBottom: "1px solid var(--border-subtle)" }}>
        <div style={{ maxWidth: 720, margin: "0 auto" }}>
          <div style={{ fontSize: 11, color: "var(--accent-cyan)", letterSpacing: 2, textTransform: "uppercase", marginBottom: 8, textAlign: "center" }}>
            {t(lang, "home_about_eyebrow")}
          </div>
          <h2 style={{ fontSize: 24, fontWeight: 800, color: "var(--text-primary)", textAlign: "center", margin: "0 0 24px" }}>
            {t(lang, "home_about_title")}
          </h2>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24, marginBottom: 24 }}>
            <p style={{ color: "var(--text-secondary)", fontSize: 13, lineHeight: 1.8, margin: 0 }}>
              <strong style={{ color: "var(--text-primary)" }}>Viet Can</strong>{" "}
              {t(lang, "home_about_desc_pre")}{" "}
              <strong style={{ color: "var(--accent-cyan)" }}>PreMO</strong>{" "}
              {t(lang, "home_about_desc_post")}
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {HIGHLIGHTS.map((h) => (
                <div
                  key={h.title}
                  style={{ background: "var(--bg-card)", border: "1px solid var(--border-subtle)", borderRadius: 10, padding: "12px 16px", display: "flex", alignItems: "center", gap: 12 }}
                >
                  <span style={{ fontSize: 22 }}>{h.icon}</span>
                  <div>
                    <div style={{ color: "var(--text-primary)", fontSize: 13, fontWeight: 600 }}>{h.title}</div>
                    <div style={{ color: "var(--text-secondary)", fontSize: 11 }}>{h.sub}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12, marginBottom: 24 }}>
            {STATS.map((s) => (
              <div key={s.label} style={{ background: "var(--bg-card)", border: "1px solid var(--border-subtle)", borderRadius: 10, padding: 16, textAlign: "center" }}>
                <div style={{ color: "var(--accent-cyan)", fontSize: 20, fontWeight: 800 }}>{s.value}</div>
                <div style={{ color: "var(--text-secondary)", fontSize: 11, marginTop: 4 }}>{s.label}</div>
              </div>
            ))}
          </div>

          <div style={{ textAlign: "center" }}>
            <a
              href="https://vietcan.com/"
              target="_blank"
              rel="noopener noreferrer"
              style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "9px 20px", border: "1px solid var(--accent-cyan)", color: "var(--accent-cyan)", borderRadius: 8, textDecoration: "none", fontSize: 13, fontWeight: 600 }}
            >
              {t(lang, "home_visit_site")}
            </a>
          </div>
        </div>
      </section>

      {/* ── Spin Wheel ───────────────────────────────────────── */}
      <section id="spin-section" style={{ background: "var(--bg-deep)", padding: "48px 24px", textAlign: "center" }}>
        <div style={{ fontSize: 11, color: "var(--accent-cyan)", letterSpacing: 2, textTransform: "uppercase", marginBottom: 8 }}>
          {t(lang, "home_spin_eyebrow")}
        </div>
        <h2 style={{ fontSize: 24, fontWeight: 800, color: "var(--text-primary)", margin: "0 0 8px" }}>
          {t(lang, "home_spin_title")}
        </h2>
        <p style={{ color: "var(--text-secondary)", fontSize: 13, marginBottom: 32 }}>
          {t(lang, "home_spin_desc")}
        </p>

        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 28 }}>
          <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap", justifyContent: "center" }}>
            <Input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder={t(lang, "home_spin_phone_placeholder")}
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
              {t(lang, "home_spin_btn")}
            </Button>
          </div>
          <SpinWheel ref={wheelRef} />
        </div>

        <div style={{ marginTop: 24 }}>
          <Button
            icon={<TrophyOutlined />}
            onClick={() => setWinnersOpen(true)}
            style={{ background: "transparent", borderColor: "var(--border-subtle)", color: "var(--text-secondary)" }}
          >
            {t(lang, "home_spin_winners_btn")}
          </Button>
        </div>

        <div style={{ marginTop: 32 }}>
          <div style={{ color: "var(--text-secondary)", fontSize: 10, letterSpacing: 2, textTransform: "uppercase", marginBottom: 16 }}>
            {t(lang, "home_spin_prizes_label")}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12, maxWidth: 540, margin: "0 auto" }}>
            {PRIZES.map((prize) => (
              <div key={prize.name} style={{ background: "var(--bg-card)", border: "1px solid var(--border-subtle)", borderRadius: 10, padding: 16, textAlign: "center" }}>
                <div style={{ fontSize: 32, marginBottom: 8 }}>{prize.icon}</div>
                <div style={{ color: "var(--text-primary)", fontSize: 12, fontWeight: 600 }}>{prize.name}</div>
                <div style={{ width: 10, height: 3, background: prize.color, borderRadius: 2, margin: "8px auto 0" }} />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Services ─────────────────────────────────────────── */}
      <section style={{ background: "var(--bg-main)", padding: "48px 24px" }}>
        <h2 style={{ fontSize: 24, fontWeight: 800, color: "var(--text-primary)", textAlign: "center", margin: "0 0 8px" }}>
          {t(lang, "home_services_title")}
        </h2>
        <p style={{ color: "var(--text-secondary)", fontSize: 13, textAlign: "center", marginBottom: 28 }}>
          {t(lang, "home_services_desc")}
        </p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16, maxWidth: 720, margin: "0 auto" }}>
          {SERVICES.map((s) => (
            <div key={s.title} style={{ background: "var(--bg-card)", border: "1px solid var(--border-subtle)", borderRadius: 10, padding: "20px 16px", textAlign: "center" }}>
              <div style={{ fontSize: 28, marginBottom: 10 }}>{s.icon}</div>
              <div style={{ color: "var(--text-primary)", fontSize: 14, fontWeight: 600, marginBottom: 8 }}>{s.title}</div>
              <div style={{ color: "var(--text-secondary)", fontSize: 12, lineHeight: 1.6 }}>{s.desc}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ── Footer ───────────────────────────────────────────── */}
      <footer style={{ background: "var(--bg-deep)", padding: "20px 24px", borderTop: "1px solid var(--border-subtle)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div style={{ width: 24, height: 24, background: "linear-gradient(135deg, var(--accent-cyan), var(--accent-teal))", borderRadius: 5, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12 }}>👁</div>
            <span style={{ color: "var(--accent-cyan)", fontWeight: 800, fontSize: 14 }}>Viet Can</span>
          </div>
          <a href="https://vietcan.com/" target="_blank" rel="noopener noreferrer" style={{ color: "var(--accent-cyan)", fontSize: 12, textDecoration: "none" }}>
            {t(lang, "home_footer_site_link")}
          </a>
        </div>
        <div style={{ borderTop: "1px solid var(--border-subtle)", paddingTop: 12, display: "flex", justifyContent: "space-between" }}>
          <span style={{ color: "var(--text-muted)", fontSize: 11 }}>{t(lang, "home_footer_copyright")}</span>
          <span style={{ color: "var(--text-muted)", fontSize: 11 }}>{t(lang, "home_footer_email")}</span>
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
    </>
  );
}
