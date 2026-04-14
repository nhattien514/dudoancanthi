import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Viet Can - Dự đoán nguy cơ cận thị ở trẻ em",
  description: "Công cụ đánh giá nguy cơ phát triển cận thị ở trẻ em dựa trên mô hình PreMO",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi">
      <body>{children}</body>
    </html>
  );
}
