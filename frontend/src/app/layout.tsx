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
