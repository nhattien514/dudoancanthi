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
