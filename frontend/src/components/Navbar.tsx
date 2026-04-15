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
