"use client";
import type React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

export default function Navbar() {
  const pathname = usePathname();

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

      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <a
          href="https://vietcan.com/"
          target="_blank"
          rel="noopener noreferrer"
          style={{ color: "#8899b8", fontSize: 12, textDecoration: "none" }}
        >
          vietcan.com ↗
        </a>
        <Link href="/" style={pathname === "/" ? activeStyle : inactiveStyle}>
          Trang Chủ
        </Link>
        <Link href="/predict" style={pathname === "/predict" ? activeStyle : inactiveStyle}>
          Dự Đoán Cận Thị
        </Link>
      </div>
    </nav>
  );
}
