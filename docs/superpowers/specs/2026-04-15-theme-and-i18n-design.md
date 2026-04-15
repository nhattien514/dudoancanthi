# Theme (Sáng/Tối) và Đa ngôn ngữ (VI/EN)

**Ngày:** 2026-04-15
**Phạm vi:** Toàn bộ frontend (trang chủ + Navbar + predict + assessment)

## 1. Mục tiêu

Thêm khả năng chuyển đổi chế độ sáng/tối và chuyển ngôn ngữ VI ↔ EN cho toàn bộ ứng dụng frontend. Lựa chọn của người dùng phải được lưu lại giữa các phiên.

## 2. Bối cảnh

- Next.js 16 App Router, React 19, Ant Design 6 (không dùng Tailwind).
- `globals.css` đã có sẵn bộ CSS variables cho cả dark (mặc định, `:root`) và light (`html[data-theme="light"]`). Đây là cơ sở cho chiến lược theme.
- Chưa có i18n — toàn bộ chuỗi hiển thị đang hard-code tiếng Việt trong các component.
- Có `AppContext` client-side để quản lý state ứng dụng.

## 3. Quyết định thiết kế

| Câu hỏi | Quyết định |
|---|---|
| Phạm vi | Toàn bộ ứng dụng |
| Ngôn ngữ | VI + EN, mặc định VI |
| Chế độ theme | Toggle 2 trạng thái (Sáng / Tối), không có "theo hệ thống" |
| Vị trí điều khiển | Trong Navbar |
| Thư viện i18n | `react-i18next` + `i18next` + `i18next-browser-languagedetector` |
| Quản lý theme | `next-themes` |
| Bảng màu sáng | Tự thiết kế, giữ accent cyan/teal/blue hiện tại |

## 4. Kiến trúc

### 4.1 Theme

- Dùng `next-themes` với `attribute="data-theme"`, `defaultTheme="dark"`, `enableSystem={false}`. Điều này trực tiếp khớp với `html[data-theme="light"]` trong `globals.css`.
- Bọc nội dung app trong Ant Design `ConfigProvider`; component provider đọc `resolvedTheme` và truyền `theme.darkAlgorithm` hoặc `theme.defaultAlgorithm` cho antd → các component antd (Button, Modal, Table, Input…) tự đổi tông.
- `<html>` có `suppressHydrationWarning` để tránh cảnh báo hydrate do `next-themes` chèn script inline.
- Lưu lựa chọn: `next-themes` tự xử lý qua localStorage.

### 4.2 i18n

- Khởi tạo i18next ở `src/lib/i18n.ts` với 2 bundle tĩnh `locales/vi.json` và `locales/en.json`.
- `fallbackLng: 'vi'`, `detection: { order: ['localStorage', 'navigator'], caches: ['localStorage'] }`.
- `I18nProvider` là client wrapper, chỉ render children sau khi `i18n.isInitialized === true` (hoặc dùng `Suspense` với fallback null) để tránh flash chuỗi key.

## 5. Cấu trúc file (thêm mới)

```
frontend/src/
  lib/
    i18n.ts
  locales/
    vi.json
    en.json
  components/
    providers/
      ThemeProvider.tsx
      I18nProvider.tsx
    ThemeToggle.tsx
    LanguageSwitcher.tsx
```

## 6. Điểm tích hợp

- `src/app/layout.tsx`:
  - Thêm `suppressHydrationWarning` trên `<html>`.
  - Bọc `<ThemeProvider><I18nProvider>...{existing AppContext provider}...</I18nProvider></ThemeProvider>`.
- `src/components/Navbar.tsx`: thêm `<LanguageSwitcher />` và `<ThemeToggle />` ở phía phải, cách các nút khác bằng một divider mờ.
- Các component cần dịch chuỗi: `LandingPage`, `Navbar`, `PredictionForm`, `PatientSection`, `ResultPanel`, `ScoringTable`, `AssessmentHistoryModal`, `HistoryModal`, `SpinWheel`, `SpinResultModal`, `WinnersModal`, `app/assessment/page.tsx`, `app/predict/page.tsx` → dùng `useTranslation()`.
- API routes (`app/api/*`) không dịch; giữ nguyên.

## 7. UX nút điều khiển

**ThemeToggle:**
- Icon-only, ~36px, tròn, ghost.
- Dark hiện tại → icon ☀️ → click chuyển sang light. Light hiện tại → icon 🌙.
- Tooltip dịch theo ngôn ngữ: "Chế độ sáng" / "Light mode" và ngược lại.

**LanguageSwitcher:**
- Dropdown nhỏ: cờ + mã (🇻🇳 VI / 🇬🇧 EN).
- Đổi ngay, không reload trang.

## 8. Chiến lược dịch thuật

- Namespace phẳng theo khu vực: `nav.*`, `landing.*`, `predict.*`, `assessment.*`, `common.*`.
- Khoá bằng tiếng Anh gọn (vd `landing.hero.title`).
- Biến dynamic dùng interpolation của i18next (`{{name}}`, `{{score}}`).
- VI giữ y nguyên chuỗi hiện tại. EN dịch tương đương, giữ đúng thuật ngữ y học (antenatal, risk, score…).

## 9. Bảng màu chế độ sáng

- Giữ accent cyan/teal/blue trong `globals.css` để nhất quán thương hiệu.
- Rà soát và tinh chỉnh:
  - Gradient của `.app-title` (cần đủ contrast trên nền trắng).
  - `.ant-btn-primary` (giữ chữ đen trên gradient sáng).
  - Màu hardcoded trong `SpinWheel` canvas, gauge chart, `risk-scale-bar`.
- Ba mức độ risk (green/yellow/orange/red) giữ nguyên ở cả hai theme, nhưng giảm saturation nhẹ trên light theme nếu cần.

## 10. Xử lý lỗi / edge cases

- Flash theme khi load: `next-themes` xử lý sẵn.
- Flash ngôn ngữ / hydrate mismatch: `I18nProvider` chờ `isInitialized` trước khi render children.
- Thiếu key dịch: fallback về `vi`.
- SSR: i18n init ở client only; layout vẫn là server component, chỉ các provider là client.

## 11. Xác nhận hoàn thành

- `npm run build` pass.
- `npm run lint` sạch.
- Kiểm tra thủ công: toggle theme & ngôn ngữ trên home, predict, assessment; reload để xác nhận persistence; kiểm tra modals, tables, forms hiển thị đúng ở cả 2 theme và 2 ngôn ngữ.

## 12. Ngoài phạm vi

- Thêm ngôn ngữ thứ 3.
- Chế độ "theo hệ thống".
- Dịch chuỗi trong API responses hoặc log backend.
- Refactor `AppContext` hoặc các logic nghiệp vụ không liên quan.
