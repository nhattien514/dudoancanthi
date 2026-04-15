# Theme (Sáng/Tối) và Đa ngôn ngữ (VI/EN) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Hoàn thiện chế độ sáng/tối và đa ngôn ngữ VI/EN cho toàn bộ frontend, tái sử dụng hạ tầng `AppContext` và `lib/i18n.ts` có sẵn.

**Architecture:** Giữ `AppContext` làm nguồn sự thật cho `colorMode` và `lang`; persist cả hai vào localStorage; nâng Ant Design `ConfigProvider` lên layout level để theme áp dụng mọi component antd; mở rộng từ điển i18n trong `lib/i18n.ts` cho `LandingPage` và phần còn thiếu của `Navbar`; rà soát màu hardcoded trong `LandingPage` thành CSS variables để hỗ trợ light theme.

**Tech Stack:** Next.js 16 App Router, React 19, Ant Design 6, TypeScript, localStorage, CSS variables trong `globals.css`.

---

## File Structure

**Modify:**
- `frontend/src/contexts/AppContext.tsx` — persist `lang`, đảm bảo `data-theme` set cho SSR-safe init
- `frontend/src/lib/i18n.ts` — thêm keys cho LandingPage + Navbar
- `frontend/src/app/layout.tsx` — bọc app bằng `AntdThemeProvider`
- `frontend/src/components/Navbar.tsx` — thay chuỗi hardcoded bằng `t()`; bỏ ConfigProvider cục bộ
- `frontend/src/components/LandingPage.tsx` — dùng `t()` và CSS variables thay màu hardcoded

**Create:**
- `frontend/src/components/providers/AntdThemeProvider.tsx` — client wrapper `ConfigProvider` đọc `colorMode` từ `AppContext`

---

## Task 1: Persist `lang` trong AppContext

**Files:**
- Modify: `frontend/src/contexts/AppContext.tsx`

- [ ] **Step 1: Cập nhật `AppContext.tsx` để persist `lang`**

Thay toàn bộ nội dung file:

```tsx
"use client";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Lang } from "@/lib/types";

export type ColorMode = "dark" | "light";
export type { Lang };

interface AppContextValue {
  colorMode: ColorMode;
  lang: Lang;
  setColorMode: (v: ColorMode) => void;
  setLang: (v: Lang) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

const COLOR_MODE_KEY = "vietcan-color-mode";
const LANG_KEY = "vietcan-lang";

export function AppProvider({ children }: { children: ReactNode }) {
  const [colorMode, setColorModeState] = useState<ColorMode>("dark");
  const [lang, setLangState] = useState<Lang>("vi");

  useEffect(() => {
    const savedColor = window.localStorage.getItem(COLOR_MODE_KEY);
    const initialColor: ColorMode =
      savedColor === "dark" || savedColor === "light"
        ? savedColor
        : window.matchMedia?.("(prefers-color-scheme: dark)")?.matches
        ? "dark"
        : "light";
    document.documentElement.dataset.theme = initialColor;

    const savedLang = window.localStorage.getItem(LANG_KEY);
    const initialLang: Lang = savedLang === "en" ? "en" : "vi";

    queueMicrotask(() => {
      setColorModeState(initialColor);
      setLangState(initialLang);
    });
  }, []);

  function setColorMode(next: ColorMode) {
    setColorModeState(next);
    window.localStorage.setItem(COLOR_MODE_KEY, next);
    document.documentElement.dataset.theme = next;
  }

  function setLang(next: Lang) {
    setLangState(next);
    window.localStorage.setItem(LANG_KEY, next);
  }

  return (
    <AppContext.Provider value={{ colorMode, lang, setColorMode, setLang }}>
      {children}
    </AppContext.Provider>
  );
}

export function useAppContext() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useAppContext must be used within AppProvider");
  return ctx;
}
```

- [ ] **Step 2: Verify build**

Run: `cd frontend && npm run build`
Expected: build pass, không lỗi TypeScript.

- [ ] **Step 3: Commit**

```bash
git add frontend/src/contexts/AppContext.tsx
git commit -m "feat(i18n): persist lang selection in AppContext"
```

---

## Task 2: Tạo `AntdThemeProvider` dùng chung

**Files:**
- Create: `frontend/src/components/providers/AntdThemeProvider.tsx`

- [ ] **Step 1: Tạo provider file**

```tsx
"use client";
import type { ReactNode } from "react";
import { ConfigProvider, theme } from "antd";
import { useAppContext, type ColorMode } from "@/contexts/AppContext";

function buildTheme(colorMode: ColorMode) {
  return colorMode === "dark"
    ? {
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
          fontFamily:
            "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif",
        },
        components: {
          Modal: { colorBgElevated: "#111d3a" },
        },
      }
    : {
        algorithm: theme.defaultAlgorithm,
        token: {
          colorPrimary: "#00a7c7",
          colorBgBase: "#f7f9ff",
          colorBgContainer: "#ffffff",
          colorBgElevated: "#ffffff",
          colorBorder: "#e5e7eb",
          colorText: "#0f172a",
          colorTextSecondary: "#475569",
          borderRadius: 10,
          fontFamily:
            "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif",
        },
        components: {
          Modal: { colorBgElevated: "#ffffff" },
        },
      };
}

export default function AntdThemeProvider({ children }: { children: ReactNode }) {
  const { colorMode } = useAppContext();
  return <ConfigProvider theme={buildTheme(colorMode)}>{children}</ConfigProvider>;
}
```

- [ ] **Step 2: Commit**

```bash
git add frontend/src/components/providers/AntdThemeProvider.tsx
git commit -m "feat(theme): add AntdThemeProvider wrapping ConfigProvider with AppContext"
```

---

## Task 3: Nâng `AntdThemeProvider` lên `layout.tsx`

**Files:**
- Modify: `frontend/src/app/layout.tsx`

- [ ] **Step 1: Cập nhật layout để bọc bằng AntdThemeProvider**

Thay toàn bộ nội dung file:

```tsx
import type { Metadata } from "next";
import "./globals.css";
import Navbar from "@/components/Navbar";
import { AppProvider } from "@/contexts/AppContext";
import AntdThemeProvider from "@/components/providers/AntdThemeProvider";

export const metadata: Metadata = {
  title: "Viet Can - Dự đoán nguy cơ cận thị ở trẻ em",
  description:
    "Công cụ đánh giá nguy cơ phát triển cận thị ở trẻ em dựa trên mô hình PreMO",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" suppressHydrationWarning>
      <body>
        <AppProvider>
          <AntdThemeProvider>
            <Navbar />
            <div style={{ paddingTop: "52px" }}>{children}</div>
          </AntdThemeProvider>
        </AppProvider>
      </body>
    </html>
  );
}
```

- [ ] **Step 2: Verify build**

Run: `cd frontend && npm run build`
Expected: build pass.

- [ ] **Step 3: Commit**

```bash
git add frontend/src/app/layout.tsx
git commit -m "feat(theme): apply AntdThemeProvider at root layout"
```

---

## Task 4: Thêm i18n keys cho LandingPage và Navbar

**Files:**
- Modify: `frontend/src/lib/i18n.ts`

- [ ] **Step 1: Thêm keys vào object `vi`**

Mở `frontend/src/lib/i18n.ts`, bên trong object `vi` (ngay sau key cuối cùng hiện có, trước dấu `},` đóng), chèn khối keys sau:

```ts
    // Navbar
    nav_home: "Trang Chủ",
    nav_predict: "preMO",
    nav_assessment: "VietCan",
    nav_website: "vietcan.com ↗",
    nav_light: "Light",
    nav_dark: "Dark",
    nav_lang_vi: "Tiếng Việt",
    nav_lang_en: "English",

    // Landing hero
    home_eyebrow_care: "Chăm sóc mắt trẻ em",
    home_hero_brand: "Viet Can",
    home_hero_title: "Dự Đoán Nguy Cơ Cận Thị",
    home_hero_desc:
      "Công cụ đánh giá nguy cơ cận thị ở trẻ em 6–10 tuổi, dựa trên mô hình khoa học PreMO được xác thực quốc tế",
    home_btn_start: "Bắt Đầu Dự Đoán →",
    home_btn_spin: "Quay Thưởng 🎰",

    // Landing about
    home_about_eyebrow: "Về chúng tôi",
    home_about_title: "Viet Can — Đồng Hành Cùng Thị Lực Trẻ Việt",
    home_about_desc_pre: "là nền tảng chăm sóc sức khỏe thị lực chuyên biệt dành cho trẻ em Việt Nam. Chúng tôi ứng dụng mô hình dự đoán cận thị",
    home_about_desc_post: "— được xác thực khoa học quốc tế — để phát hiện sớm nguy cơ và can thiệp kịp thời.",
    home_highlight_clinic_title: "Hệ thống phòng khám",
    home_highlight_clinic_sub: "Trên toàn quốc",
    home_highlight_doctor_title: "Bác sĩ chuyên khoa",
    home_highlight_doctor_sub: "Nhãn khoa nhi có kinh nghiệm",
    home_stat_children: "Trẻ em được khám",
    home_stat_accuracy: "Độ chính xác dự đoán",
    home_stat_experience: "Kinh nghiệm hoạt động",
    home_stat_children_value: "10.000+",
    home_stat_accuracy_value: "95%",
    home_stat_experience_value: "8 năm",
    home_visit_site: "🌐 Truy cập vietcan.com ↗",

    // Landing spin
    home_spin_eyebrow: "Sự kiện đặc biệt",
    home_spin_title: "🎰 Vòng Quay May Mắn",
    home_spin_desc: "Nhập số điện thoại để tham gia — mỗi người quay 1 lần",
    home_spin_phone_placeholder: "📱 Nhập số điện thoại (VD: 0901234567)",
    home_spin_btn: "🎰 QUAY NGAY",
    home_spin_winners_btn: "Danh sách trúng thưởng",
    home_spin_prizes_label: "Danh sách giải thưởng",
    home_spin_already_spun: "Số điện thoại này đã tham gia quay thưởng.",
    home_spin_network_error: "Lỗi kết nối. Vui lòng thử lại.",

    // Landing services
    home_services_title: "Dịch Vụ Của Chúng Tôi",
    home_services_desc: "Chăm sóc sức khỏe thị lực toàn diện cho trẻ",
    home_service_predict_title: "Dự Đoán Nguy Cơ",
    home_service_predict_desc: "Đánh giá nguy cơ cận thị bằng mô hình khoa học PreMO được xác thực quốc tế",
    home_service_exam_title: "Khám Mắt",
    home_service_exam_desc: "Kiểm tra thị lực và tư vấn bởi bác sĩ chuyên khoa nhãn nhi",
    home_service_track_title: "Theo Dõi Tiến Triển",
    home_service_track_desc: "Lưu lịch sử khám và theo dõi sự phát triển thị lực của trẻ theo thời gian",

    // Landing footer
    home_footer_copyright: "© 2026 Viet Can · Chăm sóc mắt trẻ em Việt Nam",
    home_footer_email: "info@vietcan.vn",
    home_footer_site_link: "🌐 vietcan.com ↗",
```

- [ ] **Step 2: Thêm keys tương ứng vào object `en`**

Tương tự bên trong object `en`, chèn khối sau trước dấu `},` đóng:

```ts
    // Navbar
    nav_home: "Home",
    nav_predict: "preMO",
    nav_assessment: "VietCan",
    nav_website: "vietcan.com ↗",
    nav_light: "Light",
    nav_dark: "Dark",
    nav_lang_vi: "Tiếng Việt",
    nav_lang_en: "English",

    // Landing hero
    home_eyebrow_care: "Children's Eye Care",
    home_hero_brand: "Viet Can",
    home_hero_title: "Myopia Risk Prediction",
    home_hero_desc:
      "A risk-assessment tool for myopia in children aged 6–10, built on the internationally validated PreMO model",
    home_btn_start: "Start Prediction →",
    home_btn_spin: "Lucky Draw 🎰",

    // Landing about
    home_about_eyebrow: "About us",
    home_about_title: "Viet Can — Caring for Vietnamese Children's Vision",
    home_about_desc_pre: "is a specialized vision care platform for Vietnamese children. We apply the myopia prediction model",
    home_about_desc_post: "— internationally validated — to detect risks early and intervene in time.",
    home_highlight_clinic_title: "Clinic network",
    home_highlight_clinic_sub: "Nationwide",
    home_highlight_doctor_title: "Specialist doctors",
    home_highlight_doctor_sub: "Experienced pediatric ophthalmologists",
    home_stat_children: "Children screened",
    home_stat_accuracy: "Prediction accuracy",
    home_stat_experience: "Years of operation",
    home_stat_children_value: "10,000+",
    home_stat_accuracy_value: "95%",
    home_stat_experience_value: "8 years",
    home_visit_site: "🌐 Visit vietcan.com ↗",

    // Landing spin
    home_spin_eyebrow: "Special event",
    home_spin_title: "🎰 Lucky Spin Wheel",
    home_spin_desc: "Enter your phone number to join — one spin per person",
    home_spin_phone_placeholder: "📱 Enter phone (e.g. 0901234567)",
    home_spin_btn: "🎰 SPIN NOW",
    home_spin_winners_btn: "Winners list",
    home_spin_prizes_label: "Prize list",
    home_spin_already_spun: "This phone number has already joined the draw.",
    home_spin_network_error: "Network error. Please try again.",

    // Landing services
    home_services_title: "Our Services",
    home_services_desc: "Comprehensive vision care for children",
    home_service_predict_title: "Risk Prediction",
    home_service_predict_desc: "Assess myopia risk with the internationally validated PreMO scientific model",
    home_service_exam_title: "Eye Examination",
    home_service_exam_desc: "Vision check-ups and consultation by pediatric ophthalmologists",
    home_service_track_title: "Progress Tracking",
    home_service_track_desc: "Save examination history and track a child's vision development over time",

    // Landing footer
    home_footer_copyright: "© 2026 Viet Can · Children's Eye Care in Vietnam",
    home_footer_email: "info@vietcan.vn",
    home_footer_site_link: "🌐 vietcan.com ↗",
```

- [ ] **Step 3: Verify TypeScript compile**

Run: `cd frontend && npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 4: Commit**

```bash
git add frontend/src/lib/i18n.ts
git commit -m "feat(i18n): add translation keys for landing page and navbar"
```

---

## Task 5: Refactor `Navbar.tsx` dùng `t()` và bỏ ConfigProvider cục bộ

**Files:**
- Modify: `frontend/src/components/Navbar.tsx`

- [ ] **Step 1: Thay toàn bộ nội dung Navbar.tsx**

```tsx
"use client";
import type React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Segmented, Select } from "antd";
import { GlobalOutlined, MoonOutlined, SunOutlined } from "@ant-design/icons";
import { useAppContext } from "@/contexts/AppContext";
import type { ColorMode } from "@/contexts/AppContext";
import { t } from "@/lib/i18n";

export default function Navbar() {
  const pathname = usePathname();
  const { colorMode, lang, setColorMode, setLang } = useAppContext();

  const activeStyle: React.CSSProperties = {
    padding: "5px 14px",
    background: "var(--accent-cyan)",
    color: "#000",
    borderRadius: 20,
    fontWeight: 600,
    fontSize: 13,
    textDecoration: "none",
    whiteSpace: "nowrap",
  };

  const inactiveStyle: React.CSSProperties = {
    padding: "5px 14px",
    color: "var(--text-secondary)",
    fontSize: 13,
    textDecoration: "none",
    whiteSpace: "nowrap",
  };

  return (
    <nav
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        height: 52,
        background: "var(--bg-card)",
        borderBottom: "1px solid var(--border-subtle)",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "0 24px",
        zIndex: 1000,
        fontFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
        <Link
          href="/"
          style={{ display: "flex", alignItems: "center", gap: 8, textDecoration: "none" }}
        >
          <div
            style={{
              width: 28,
              height: 28,
              background: "linear-gradient(135deg, var(--accent-cyan), var(--accent-teal))",
              borderRadius: 6,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 14,
            }}
          >
            👁
          </div>
          <span style={{ color: "var(--text-primary)", fontWeight: 800, fontSize: 15 }}>
            Viet Can
          </span>
        </Link>

        <Link href="/" style={pathname === "/" ? activeStyle : inactiveStyle}>
          {t(lang, "nav_home")}
        </Link>
        <Link href="/predict" style={pathname === "/predict" ? activeStyle : inactiveStyle}>
          {t(lang, "nav_predict")}
        </Link>
        <Link href="/assessment" style={pathname === "/assessment" ? activeStyle : inactiveStyle}>
          {t(lang, "nav_assessment")}
        </Link>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <Segmented
          size="small"
          value={colorMode}
          onChange={(v) => setColorMode(v as ColorMode)}
          options={[
            {
              value: "light",
              label: (
                <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                  <SunOutlined />
                  <span style={{ fontSize: 11 }}>{t(lang, "nav_light")}</span>
                </span>
              ),
            },
            {
              value: "dark",
              label: (
                <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                  <MoonOutlined />
                  <span style={{ fontSize: 11 }}>{t(lang, "nav_dark")}</span>
                </span>
              ),
            },
          ]}
        />
        <Select
          size="small"
          value={lang}
          onChange={(v) => setLang(v)}
          style={{ width: 110 }}
          suffixIcon={<GlobalOutlined style={{ color: "var(--accent-cyan)" }} />}
          options={[
            { value: "vi", label: t(lang, "nav_lang_vi") },
            { value: "en", label: t(lang, "nav_lang_en") },
          ]}
        />

        <a
          href="https://vietcan.com/"
          target="_blank"
          rel="noopener noreferrer"
          style={{ color: "var(--text-secondary)", fontSize: 12, textDecoration: "none" }}
        >
          {t(lang, "nav_website")}
        </a>
      </div>
    </nav>
  );
}
```

- [ ] **Step 2: Verify build**

Run: `cd frontend && npm run build`
Expected: build pass.

- [ ] **Step 3: Commit**

```bash
git add frontend/src/components/Navbar.tsx
git commit -m "feat(i18n): localize Navbar strings and use CSS vars for theme-aware colors"
```

---

## Task 6: Refactor `LandingPage.tsx` dùng `t()` và CSS variables

**Files:**
- Modify: `frontend/src/components/LandingPage.tsx`

- [ ] **Step 1: Thay toàn bộ nội dung LandingPage.tsx**

```tsx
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
```

> Ghi chú: Logic `handleSpinClick` được giữ nguyên (endpoint `/api/spin`, payload camelCase `prizeIndex`/`prizeName`, delay 15300ms, reset `spinTriggered` khi catch). Chỉ 2 chuỗi hard-code tiếng Việt được chuyển thành `t(lang, ...)`.

- [ ] **Step 2: Verify build**

Run: `cd frontend && npm run build`
Expected: build pass.

- [ ] **Step 3: Commit**

```bash
git add frontend/src/components/LandingPage.tsx
git commit -m "feat(i18n,theme): localize LandingPage and use CSS vars for theme support"
```

---

## Task 7: Kiểm thử thủ công toàn bộ

**Files:** (không modify, chỉ xác minh)

- [ ] **Step 1: Khởi động dev server**

Run: `cd frontend && npm run dev`
Expected: server chạy tại `http://localhost:3000`.

- [ ] **Step 2: Chạy checklist kiểm thử**

Mở trình duyệt tới `http://localhost:3000` và kiểm:

1. **Trang chủ (`/`):**
   - Toggle Dark ↔ Light trên Navbar: toàn trang đổi tông (hero, about, spin, services, footer) — không còn vùng tối cứng trên nền sáng.
   - Toggle ngôn ngữ VI ↔ EN: toàn bộ text trên trang chủ đổi ngôn ngữ (hero title, subtitle, CTA buttons, about, stats, services, footer).
   - Các icon emoji giữ nguyên ở cả 2 ngôn ngữ.

2. **Trang `/predict`:**
   - Toggle theme: các component antd (Card, Input, Select, Button, Table, Modal) đổi tông đúng.
   - Toggle ngôn ngữ: các chuỗi đã có sẵn (form labels, buttons, history modal) đổi theo.

3. **Trang `/assessment`:**
   - Tương tự `/predict`.

4. **Persistence:**
   - Chọn Light + EN, reload trang: trạng thái phải được giữ nguyên (không nhảy về Dark/VI).
   - Mở tab mới: state kế thừa từ localStorage.

5. **Hydration:**
   - Mở DevTools Console khi reload: không có warning về hydration mismatch.

- [ ] **Step 3: Chạy lint & build cuối**

Run: `cd frontend && npm run lint && npm run build`
Expected: lint sạch, build pass.

- [ ] **Step 4: Commit final (nếu có fix)**

Nếu checklist phát hiện lỗi, fix và commit riêng với message mô tả sự cố. Nếu tất cả pass thì không cần commit thêm.

---

## Verification Summary

Khi hoàn tất cả 7 task, các tiêu chí sau phải đúng:

- Toggle theme trong Navbar đổi tông cho mọi trang (home/predict/assessment) và mọi component antd.
- Toggle ngôn ngữ trong Navbar đổi mọi chuỗi text trên 3 trang chính + Navbar + footer.
- Cả `colorMode` và `lang` persist qua reload và qua tab mới (localStorage).
- `npm run build` và `npm run lint` pass.
- Không còn màu hex hardcoded cho nền/viền/chữ trên `LandingPage` và `Navbar` (emoji/brand gradient được phép giữ).
