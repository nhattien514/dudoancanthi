"use client";
import type React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ConfigProvider, Segmented, Select, theme } from "antd";
import { GlobalOutlined, MoonOutlined, SunOutlined } from "@ant-design/icons";
import { useAppContext } from "@/contexts/AppContext";
import type { ColorMode } from "@/contexts/AppContext";

function navAntdTheme(colorMode: ColorMode) {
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
          fontFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif",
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
          fontFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif",
        },
      };
}

export default function Navbar() {
  const pathname = usePathname();
  const { colorMode, lang, setColorMode, setLang } = useAppContext();

  const activeStyle: React.CSSProperties = {
    padding: "5px 14px",
    background: "#00d4ff",
    color: "#000",
    borderRadius: 20,
    fontWeight: 600,
    fontSize: 13,
    textDecoration: "none",
    whiteSpace: "nowrap",
  };

  const inactiveStyle: React.CSSProperties = {
    padding: "5px 14px",
    color: "#8899b8",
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
        background: "#111d3a",
        borderBottom: "1px solid #1a2d52",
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
              background: "linear-gradient(135deg, #00d4ff, #0ea5a0)",
              borderRadius: 6,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 14,
            }}
          >
            👁
          </div>
          <span style={{ color: "#fff", fontWeight: 800, fontSize: 15 }}>Viet Can</span>
        </Link>

        <Link href="/" style={pathname === "/" ? activeStyle : inactiveStyle}>
          {lang === "en" ? "Home" : "Trang Chủ"}
        </Link>
        <Link href="/predict" style={pathname === "/predict" ? activeStyle : inactiveStyle}>
          preMO
        </Link>
        <Link href="/assessment" style={pathname === "/assessment" ? activeStyle : inactiveStyle}>
          VietCan
        </Link>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <ConfigProvider theme={navAntdTheme(colorMode)}>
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
                    <span style={{ fontSize: 11 }}>Light</span>
                  </span>
                ),
              },
              {
                value: "dark",
                label: (
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                    <MoonOutlined />
                    <span style={{ fontSize: 11 }}>Dark</span>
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
            suffixIcon={<GlobalOutlined style={{ color: "#00d4ff" }} />}
            options={[
              { value: "vi", label: "Tiếng Việt" },
              { value: "en", label: "English" },
            ]}
          />
        </ConfigProvider>

        <a
          href="https://vietcan.com/"
          target="_blank"
          rel="noopener noreferrer"
          style={{ color: "#8899b8", fontSize: 12, textDecoration: "none" }}
        >
          vietcan.com ↗
        </a>
      </div>
    </nav>
  );
}
