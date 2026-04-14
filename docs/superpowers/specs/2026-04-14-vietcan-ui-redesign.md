# Viet Can UI Redesign Design

**Date:** 2026-04-14
**Project:** PreMO → Viet Can — Myopia Risk Prediction Tool
**Scope:** Rebrand, navigation menu, landing page with lucky spin wheel

---

## Goals

1. Rename all "PreMO" references to "Viet Can" across frontend
2. Add fixed top navbar with 2 routes: Trang Chủ (`/`) and Dự Đoán Cận Thị (`/predict`)
3. Build a full landing page at `/` with:
   - Hero section
   - About company section (link to https://vietcan.com/)
   - Lucky spin wheel section (6 prizes, 1 spin per phone number)
   - Services section
   - Footer with vietcan.com link
4. Move existing prediction app to `/predict`
5. Add backend Express endpoint + DB table for storing spin results

## Out of Scope

- Authentication/login system
- Admin panel for viewing spin results
- Email/SMS prize notifications
- Multi-language support for landing page (landing page is Vietnamese-only)

---

## Architecture

### Routing

```
/ → LandingPage (new)
/predict → PredictPage (existing app, moved from /)
```

Next.js App Router: create `frontend/src/app/predict/page.tsx` by moving current `page.tsx` content. Root `page.tsx` becomes the landing page.

### Shared Layout

`frontend/src/app/layout.tsx` renders `<Navbar>` above `{children}`. Navbar uses `next/link` for client-side navigation.

### Data Flow — Spin Wheel

```
User enters phone → POST /api/spin/check (check if already spun)
  → not spun: wheel spins, result determined client-side
  → POST /api/spin (save phone + prize to DB)
  → Show result modal + registration form (name + phone)
  → POST /api/spin/register (save name to existing spin record)
  → already spun: show "Bạn đã tham gia rồi" message
```

---

## Directory Layout (changes only)

```
frontend/src/
├── app/
│   ├── layout.tsx                  UPDATED — add <Navbar> + AntD ConfigProvider
│   ├── page.tsx                    REPLACED — becomes LandingPage
│   ├── predict/
│   │   └── page.tsx                NEW — moved prediction app content
│   └── api/
│       ├── spin/
│       │   └── route.ts            NEW — POST /api/spin (save spin result)
│       ├── spin-check/
│       │   └── route.ts            NEW — GET /api/spin/check?phone=...
│       └── spin-register/
│           └── route.ts            NEW — POST /api/spin/register (save name)
├── components/
│   ├── Navbar.tsx                  NEW — fixed top navbar
│   ├── LandingPage.tsx             NEW — full landing page
│   ├── SpinWheel.tsx               NEW — animated spin wheel component
│   ├── SpinResultModal.tsx         NEW — prize result popup + registration form
│   └── [existing components unchanged]
└── lib/
    ├── api-client.ts               UPDATED — add spin endpoints
    └── i18n.ts                     UPDATED — rename PreMO → Viet Can in strings

src/
├── routes/
│   └── spin.ts                     NEW — Express routes for spin API
└── app.ts                          UPDATED — register spin routes

src/schema.sql                      UPDATED — add spin_results table
```

---

## Section 1: Rebranding

### Strings to change

| File | Old | New |
|------|-----|-----|
| `frontend/src/lib/i18n.ts` | `"PreMO - Dự đoán nguy cơ cận thị"` | `"Viet Can - Dự đoán nguy cơ cận thị"` |
| `frontend/src/lib/i18n.ts` | `"PreMO - Myopia Risk Prediction"` | `"Viet Can - Myopia Risk Prediction"` |
| `frontend/src/lib/i18n.ts` | all `"PreMO"` in subtitle/citation | keep model name "PreMO" in citation only |
| `frontend/src/app/layout.tsx` | `title: "PreMO - ..."` | `title: "Viet Can - ..."` |
| `frontend/src/app/page.tsx` | `COLOR_MODE_STORAGE_KEY = "premo-color-mode"` | `"vietcan-color-mode"` |

The scientific model name "PreMO (Predicting Myopia Onset)" in the citation line is **kept as-is** — it refers to the published research paper, not the product.

---

## Section 2: Navbar Component

### `frontend/src/components/Navbar.tsx`

```tsx
"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export default function Navbar() {
  const pathname = usePathname();
  return (
    <nav style={{ /* fixed top, dark bg, flex row */ }}>
      <Link href="/" style={{ /* logo + Viet Can text */ }}>
        <div>👁</div>
        <span>Viet Can</span>
      </Link>
      <div>
        <a href="https://vietcan.com/" target="_blank" rel="noopener noreferrer">vietcan.com ↗</a>
        <Link href="/" className={pathname === "/" ? "active" : ""}>Trang Chủ</Link>
        <Link href="/predict" className={pathname === "/predict" ? "active" : ""}>Dự Đoán Cận Thị</Link>
      </div>
    </nav>
  );
}
```

Active tab gets `background: #00d4ff; color: #000; border-radius: 20px` style. Uses `usePathname()` for active detection.

### `frontend/src/app/layout.tsx` update

```tsx
import Navbar from "@/components/Navbar";

export default function RootLayout({ children }) {
  return (
    <html lang="vi">
      <body>
        <Navbar />
        <div style={{ paddingTop: "52px" }}>{children}</div>
      </body>
    </html>
  );
}
```

AntD `ConfigProvider` and theme state move into each page (predict page keeps its own dark/light toggle).

---

## Section 3: Landing Page

### `frontend/src/components/LandingPage.tsx`

Five visual sections rendered in order:

#### 3.1 Hero Section
- Dark gradient background (`#0a1128 → #111d3a`)
- Tag line: "Chăm sóc mắt trẻ em"
- H1: "Viet Can" + "Dự Đoán Nguy Cơ Cận Thị" (cyan accent)
- Subtitle text
- Two CTA buttons: "Bắt Đầu Dự Đoán →" (links to `/predict`) and "Quay Thưởng 🎰" (scrolls to spin wheel)

#### 3.2 About Company Section
- Tag: "Về chúng tôi"
- H2: "Viet Can — Đồng Hành Cùng Thị Lực Trẻ Việt"
- Two-column: description text (left) + 2 highlight cards (right: hệ thống phòng khám, bác sĩ chuyên khoa)
- Three stat cards: "10.000+ trẻ em được khám", "95% độ chính xác", "8 năm kinh nghiệm"
- CTA button: "🌐 Truy cập vietcan.com ↗" linking to `https://vietcan.com/`

#### 3.3 Spin Wheel Section
See Section 4 below.

#### 3.4 Services Section
Three cards: Dự Đoán Nguy Cơ (🔬), Khám Mắt (👁), Theo Dõi Tiến Triển (📊).

#### 3.5 Footer
- Logo + "Viet Can" text (left)
- Link "🌐 vietcan.com ↗" → `https://vietcan.com/` (right)
- Bottom row: "© 2026 Viet Can" + "info@vietcan.vn"

### `frontend/src/app/page.tsx`

```tsx
import LandingPage from "@/components/LandingPage";
export default function HomePage() {
  return <LandingPage />;
}
```

---

## Section 4: Spin Wheel

### Prizes (6 segments)

| # | Prize | Color | Icon |
|---|-------|-------|------|
| 1 | Gọng kính | `#f43f5e` | 🕶️ |
| 2 | Khám mắt miễn phí | `#fbbf24` | 👁️ |
| 3 | Voucher 1.000.000đ | `#00e68a` | 💰 |
| 4 | Voucher nghỉ dưỡng 20.000.000đ | `#3b82f6` | 🏖️ |
| 5 | Bút máy | `#a855f7` | ✒️ |
| 6 | iPad | `#fb923c` | 📱 |

### `frontend/src/components/SpinWheel.tsx`

- SVG wheel: 6 equal segments (60° each) using `conic-gradient` or SVG `<path>` arcs
- Each segment has icon (emoji) rendered as absolutely-positioned `<div>` at mid-arc radius
- Arrow pointer at top (cyan triangle, glowing)
- Center circle with 🎯
- Animation: CSS `transform: rotate()` transition with `cubic-bezier(0.17, 0.67, 0.12, 0.99)` over 4s
- Result determined before animation starts (random equally-weighted index — each prize has 1/6 probability), wheel rotates to land on it
- Props: `onSpinEnd(prizeIndex: number) => void`, `disabled: boolean`

### Phone verification flow

Before spin button activates:
1. User types phone number (Vietnamese format, 10 digits starting with 03/05/07/08/09)
2. Click "QUAY NGAY" → POST `/api/spin-check?phone=...`
3. If already spun → show Ant Design `message.warning("Số điện thoại này đã tham gia quay thưởng.")`
4. If not spun → wheel animates, calls `onSpinEnd`

### `frontend/src/components/SpinResultModal.tsx`

Ant Design `Modal` shown after wheel stops:
- Prize icon (large emoji) + prize name
- Congratulation message
- Form fields: Họ và tên (required), Số điện thoại (pre-filled, read-only)
- Submit button: "Đăng ký nhận thưởng" → POST `/api/spin-register`
- On success: success message, modal closes

---

## Section 5: Backend — Spin API

### Database table (add to `src/schema.sql`)

```sql
CREATE TABLE IF NOT EXISTS spin_results (
  id SERIAL PRIMARY KEY,
  phone VARCHAR(15) NOT NULL UNIQUE,
  prize_index INTEGER NOT NULL,         -- 0-5
  prize_name VARCHAR(100) NOT NULL,
  full_name VARCHAR(200),               -- filled after registration
  spun_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  registered_at TIMESTAMPTZ             -- filled when name submitted
);
```

### Express routes (`src/routes/spin.ts`)

```ts
// GET /api/spin/check?phone=0901234567
// Returns: { alreadySpun: boolean }

// POST /api/spin
// Body: { phone: string, prizeIndex: number, prizeName: string }
// Returns: { id: number }

// POST /api/spin/register
// Body: { phone: string, fullName: string }
// Returns: { success: boolean }
```

### Next.js proxy routes

- `frontend/src/app/api/spin/route.ts` → proxies to Express `POST /api/spin`
- `frontend/src/app/api/spin-check/route.ts` → proxies to Express `GET /api/spin/check`
- `frontend/src/app/api/spin-register/route.ts` → proxies to Express `POST /api/spin/register`

### `frontend/src/lib/api-client.ts` additions

```ts
checkSpin: (phone: string) =>
  apiFetch(`/api/spin/check?phone=${encodeURIComponent(phone)}`),
saveSpin: (body: { phone: string; prizeIndex: number; prizeName: string }) =>
  apiFetch("/api/spin", { method: "POST", body: JSON.stringify(body) }),
registerSpin: (body: { phone: string; fullName: string }) =>
  apiFetch("/api/spin/register", { method: "POST", body: JSON.stringify(body) }),
```

---

## Section 6: Predict Page

### `frontend/src/app/predict/page.tsx`

Move all content from current `frontend/src/app/page.tsx` into this file. No functional changes — only file location changes. Update `COLOR_MODE_STORAGE_KEY` from `"premo-color-mode"` to `"vietcan-color-mode"`.

---

## Files Changed Summary

| File | Action |
|------|--------|
| `frontend/src/app/layout.tsx` | Update — add Navbar, paddingTop |
| `frontend/src/app/page.tsx` | Replace — becomes LandingPage wrapper |
| `frontend/src/app/predict/page.tsx` | Create — moved prediction app |
| `frontend/src/app/api/spin/route.ts` | Create — proxy |
| `frontend/src/app/api/spin-check/route.ts` | Create — proxy |
| `frontend/src/app/api/spin-register/route.ts` | Create — proxy |
| `frontend/src/components/Navbar.tsx` | Create |
| `frontend/src/components/LandingPage.tsx` | Create |
| `frontend/src/components/SpinWheel.tsx` | Create |
| `frontend/src/components/SpinResultModal.tsx` | Create |
| `frontend/src/lib/api-client.ts` | Update — add spin methods |
| `frontend/src/lib/i18n.ts` | Update — rebrand PreMO → Viet Can |
| `src/routes/spin.ts` | Create — Express spin routes |
| `src/app.ts` | Update — register spin routes |
| `src/schema.sql` | Update — add spin_results table |
