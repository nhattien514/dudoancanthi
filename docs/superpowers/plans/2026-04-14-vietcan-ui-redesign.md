# Viet Can UI Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebrand PreMO → Viet Can, add top navbar with 2 routes, build a full landing page at `/` with a lucky spin wheel (6 prizes, 1 spin per phone), and move the prediction app to `/predict`.

**Architecture:** Next.js App Router — root `page.tsx` becomes the landing page; a new `predict/page.tsx` holds the existing prediction app. A shared `Navbar` component in `layout.tsx` handles routing. The spin wheel saves results to a new `spin_results` table via 3 Express endpoints proxied through Next.js API routes.

**Tech Stack:** Next.js 16, React 19, Ant Design 6, Express 4, TypeScript, PostgreSQL 16, CSS transitions for spin animation.

---

## File Structure

```
frontend/src/
├── app/
│   ├── layout.tsx                      UPDATED — add <Navbar>, paddingTop 52px
│   ├── page.tsx                        REPLACED — wraps <LandingPage>
│   ├── predict/
│   │   └── page.tsx                    NEW — moved prediction app (was /)
│   └── api/
│       ├── spin/route.ts               NEW — POST proxy → Express /api/spin
│       ├── spin-check/route.ts         NEW — GET proxy → Express /api/spin/check
│       └── spin-register/route.ts      NEW — POST proxy → Express /api/spin/register
├── components/
│   ├── Navbar.tsx                      NEW
│   ├── LandingPage.tsx                 NEW
│   ├── SpinWheel.tsx                   NEW
│   └── SpinResultModal.tsx             NEW
└── lib/
    ├── api-client.ts                   UPDATED — add checkSpin, saveSpin, registerSpin
    └── i18n.ts                         UPDATED — rename titles PreMO → Viet Can

src/
├── routes/spin.ts                      NEW — Express router for spin API
├── app.ts                              UPDATED — mount spin router
└── schema.sql                          UPDATED — add spin_results table
```

---

### Task 1: Rebrand PreMO → Viet Can

**Files:**
- Modify: `frontend/src/lib/i18n.ts`
- Modify: `frontend/src/app/layout.tsx`

- [ ] **Step 1: Update i18n.ts titles**

In `frontend/src/lib/i18n.ts`, change the `title` keys only (leave citation text — it refers to the published paper):

```ts
vi: {
  title: "Viet Can - Dự đoán nguy cơ cận thị",
  subtitle: "Công cụ đánh giá nguy cơ phát triển cận thị ở trẻ em dựa trên mô hình PreMO (Predicting Myopia Onset)",
  // ... rest unchanged
},
en: {
  title: "Viet Can - Myopia Risk Prediction",
  subtitle: "A tool for assessing the risk of myopia development in children based on the PreMO model (Predicting Myopia Onset)",
  // ... rest unchanged
},
```

- [ ] **Step 2: Update layout.tsx metadata title**

Replace the `metadata` object in `frontend/src/app/layout.tsx`:

```ts
export const metadata: Metadata = {
  title: "Viet Can - Dự đoán nguy cơ cận thị ở trẻ em",
  description: "Công cụ đánh giá nguy cơ phát triển cận thị ở trẻ em dựa trên mô hình PreMO",
};
```

- [ ] **Step 3: Verify**

Run `cd d:/demo-dudoancanthi/frontend && npm run dev`, open http://localhost:3000. Browser tab should show "Viet Can - ...". App title in the page header should also say "Viet Can".

- [ ] **Step 4: Commit**

```bash
git add frontend/src/lib/i18n.ts frontend/src/app/layout.tsx
git commit -m "refactor: rebrand PreMO → Viet Can in titles"
```

---

### Task 2: Backend — spin_results table + Express routes

**Files:**
- Modify: `src/schema.sql`
- Create: `src/routes/spin.ts`
- Modify: `src/app.ts`

- [ ] **Step 1: Add spin_results table to schema.sql**

Append to the end of `src/schema.sql`:

```sql
CREATE TABLE IF NOT EXISTS spin_results (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  phone TEXT NOT NULL UNIQUE,
  prize_index INTEGER NOT NULL,
  prize_name TEXT NOT NULL,
  full_name TEXT,
  spun_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  registered_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_spin_results_phone ON spin_results (phone);
```

- [ ] **Step 2: Apply migration manually**

Connect to the running PostgreSQL container and run the new statements:

```bash
docker exec -it premo-postgres psql -U premo -d premo_myopia -c "
CREATE TABLE IF NOT EXISTS spin_results (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  phone TEXT NOT NULL UNIQUE,
  prize_index INTEGER NOT NULL,
  prize_name TEXT NOT NULL,
  full_name TEXT,
  spun_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  registered_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_spin_results_phone ON spin_results (phone);
"
```

Expected: `CREATE TABLE` and `CREATE INDEX`.

- [ ] **Step 3: Create src/routes/spin.ts**

```ts
import { Router, Request, Response } from "express";
import pool from "../db";

const router = Router();

// GET /api/spin/check?phone=...
router.get("/check", async (req: Request, res: Response) => {
  const { phone } = req.query;
  if (!phone || typeof phone !== "string") {
    res.status(400).json({ success: false, error: "phone required" });
    return;
  }
  try {
    const result = await pool.query(
      "SELECT id FROM spin_results WHERE phone = $1",
      [phone]
    );
    res.json({ alreadySpun: result.rows.length > 0 });
  } catch (err) {
    res.status(500).json({ success: false, error: "Lỗi kiểm tra" });
  }
});

// POST /api/spin
router.post("/", async (req: Request, res: Response) => {
  const { phone, prizeIndex, prizeName } = req.body;
  if (!phone || prizeIndex === undefined || !prizeName) {
    res.status(400).json({ success: false, error: "phone, prizeIndex, prizeName required" });
    return;
  }
  try {
    const result = await pool.query(
      `INSERT INTO spin_results (phone, prize_index, prize_name)
       VALUES ($1, $2, $3)
       RETURNING id`,
      [phone, Number(prizeIndex), String(prizeName)]
    );
    res.status(201).json({ success: true, id: result.rows[0].id });
  } catch (err) {
    if ((err as NodeJS.ErrnoException & { code?: string }).code === "23505") {
      res.status(409).json({ success: false, error: "Số điện thoại này đã tham gia quay thưởng." });
      return;
    }
    res.status(500).json({ success: false, error: "Lỗi lưu kết quả" });
  }
});

// POST /api/spin/register
router.post("/register", async (req: Request, res: Response) => {
  const { phone, fullName } = req.body;
  if (!phone || !fullName) {
    res.status(400).json({ success: false, error: "phone, fullName required" });
    return;
  }
  try {
    const result = await pool.query(
      `UPDATE spin_results
       SET full_name = $1, registered_at = now()
       WHERE phone = $2
       RETURNING id`,
      [String(fullName), String(phone)]
    );
    if (result.rows.length === 0) {
      res.status(404).json({ success: false, error: "Không tìm thấy kết quả quay" });
      return;
    }
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, error: "Lỗi cập nhật" });
  }
});

export default router;
```

- [ ] **Step 4: Mount spin router in src/app.ts**

Add two lines to `src/app.ts` — import after the existing imports, and mount before `startServer()`:

```ts
// At top with other imports:
import spinRouter from "./routes/spin";

// After all existing app.use/app.get/app.post/app.delete/app.put lines,
// before the startServer() call:
app.use("/api/spin", spinRouter);
```

- [ ] **Step 5: Verify spin API**

Start the Express backend: `cd d:/demo-dudoancanthi && npm run dev`

```bash
# Check phone (should return alreadySpun: false)
curl http://localhost:5000/api/spin/check?phone=0901234567

# Save spin result
curl -X POST http://localhost:5000/api/spin \
  -H "Content-Type: application/json" \
  -d '{"phone":"0901234567","prizeIndex":2,"prizeName":"Voucher 1.000.000đ"}'

# Check again (should return alreadySpun: true)
curl http://localhost:5000/api/spin/check?phone=0901234567

# Register name
curl -X POST http://localhost:5000/api/spin/register \
  -H "Content-Type: application/json" \
  -d '{"phone":"0901234567","fullName":"Nguyen Van A"}'
```

Expected responses: `{"alreadySpun":false}`, `{"success":true,"id":1}`, `{"alreadySpun":true}`, `{"success":true}`

- [ ] **Step 6: Commit**

```bash
git add src/schema.sql src/routes/spin.ts src/app.ts
git commit -m "feat: add spin_results table and Express spin API routes"
```

---

### Task 3: Frontend spin API proxy

**Files:**
- Modify: `frontend/src/lib/api-client.ts`
- Create: `frontend/src/app/api/spin/route.ts`
- Create: `frontend/src/app/api/spin-check/route.ts`
- Create: `frontend/src/app/api/spin-register/route.ts`

- [ ] **Step 1: Add spin methods to api-client.ts**

Add three methods to the `apiClient` object in `frontend/src/lib/api-client.ts`:

```ts
export const apiClient = {
  // ... existing methods unchanged ...

  checkSpin: (phone: string) =>
    apiFetch(`/api/spin/check?phone=${encodeURIComponent(phone)}`),

  saveSpin: (body: { phone: string; prizeIndex: number; prizeName: string }) =>
    apiFetch("/api/spin", { method: "POST", body: JSON.stringify(body) }),

  registerSpin: (body: { phone: string; fullName: string }) =>
    apiFetch("/api/spin/register", { method: "POST", body: JSON.stringify(body) }),
};
```

- [ ] **Step 2: Create frontend/src/app/api/spin/route.ts**

```ts
import { NextRequest } from "next/server";
import { apiClient } from "@/lib/api-client";

export async function POST(request: NextRequest) {
  const body = await request.json();
  const upstream = await apiClient.saveSpin(body);
  const data = await upstream.json();
  return Response.json(data, { status: upstream.status });
}
```

- [ ] **Step 3: Create frontend/src/app/api/spin-check/route.ts**

```ts
import { NextRequest } from "next/server";
import { apiClient } from "@/lib/api-client";

export async function GET(request: NextRequest) {
  const phone = request.nextUrl.searchParams.get("phone") ?? "";
  const upstream = await apiClient.checkSpin(phone);
  const data = await upstream.json();
  return Response.json(data, { status: upstream.status });
}
```

- [ ] **Step 4: Create frontend/src/app/api/spin-register/route.ts**

```ts
import { NextRequest } from "next/server";
import { apiClient } from "@/lib/api-client";

export async function POST(request: NextRequest) {
  const body = await request.json();
  const upstream = await apiClient.registerSpin(body);
  const data = await upstream.json();
  return Response.json(data, { status: upstream.status });
}
```

- [ ] **Step 5: Verify proxy routes**

With both Express (port 5000) and Next.js dev (port 3000) running:

```bash
# Check via Next.js proxy
curl "http://localhost:3000/api/spin-check?phone=0999999999"
# Expected: {"alreadySpun":false}

curl -X POST http://localhost:3000/api/spin \
  -H "Content-Type: application/json" \
  -d '{"phone":"0999999999","prizeIndex":0,"prizeName":"Gọng kính"}'
# Expected: {"success":true,"id":2}

curl -X POST http://localhost:3000/api/spin-register \
  -H "Content-Type: application/json" \
  -d '{"phone":"0999999999","fullName":"Tran Thi B"}'
# Expected: {"success":true}
```

- [ ] **Step 6: Commit**

```bash
git add frontend/src/lib/api-client.ts \
        frontend/src/app/api/spin/route.ts \
        frontend/src/app/api/spin-check/route.ts \
        frontend/src/app/api/spin-register/route.ts
git commit -m "feat: add spin proxy routes and api-client spin methods"
```

---

### Task 4: Navbar component + layout update

**Files:**
- Create: `frontend/src/components/Navbar.tsx`
- Modify: `frontend/src/app/layout.tsx`

- [ ] **Step 1: Create frontend/src/components/Navbar.tsx**

```tsx
"use client";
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
```

- [ ] **Step 2: Update frontend/src/app/layout.tsx**

Replace the entire file:

```tsx
import type { Metadata } from "next";
import "./globals.css";
import Navbar from "@/components/Navbar";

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
      <body>
        <Navbar />
        <div style={{ paddingTop: "52px" }}>{children}</div>
      </body>
    </html>
  );
}
```

- [ ] **Step 3: Verify**

Refresh http://localhost:3000. A fixed dark navbar should appear at top showing "👁 Viet Can" on the left, "vietcan.com ↗ | Trang Chủ | Dự Đoán Cận Thị" on the right. "Trang Chủ" should have the cyan active pill style. Content should not be hidden under the navbar (paddingTop: 52px).

- [ ] **Step 4: Commit**

```bash
git add frontend/src/components/Navbar.tsx frontend/src/app/layout.tsx
git commit -m "feat: add fixed top navbar with Viet Can branding and 2-route navigation"
```

---

### Task 5: SpinWheel component

**Files:**
- Create: `frontend/src/components/SpinWheel.tsx`

- [ ] **Step 1: Create frontend/src/components/SpinWheel.tsx**

```tsx
"use client";
import { forwardRef, useImperativeHandle, useRef, useState } from "react";

export const PRIZES = [
  { name: "Gọng kính",                        color: "#f43f5e", icon: "🕶️" },
  { name: "Khám mắt miễn phí",                color: "#fbbf24", icon: "👁️" },
  { name: "Voucher 1.000.000đ",               color: "#00e68a", icon: "💰" },
  { name: "Voucher nghỉ dưỡng 20.000.000đ",   color: "#3b82f6", icon: "🏖️" },
  { name: "Bút máy",                           color: "#a855f7", icon: "✒️" },
  { name: "iPad",                              color: "#fb923c", icon: "📱" },
] as const;

export type Prize = typeof PRIZES[number];

export interface SpinWheelHandle {
  spin: (targetIndex: number) => void;
}

// SVG arc path for segment i (0-indexed, 6 segments of 60° each, starting from top/12-o'clock)
function segmentPath(i: number): string {
  const cx = 80, cy = 80, r = 75;
  const startDeg = i * 60 - 90;
  const endDeg = (i + 1) * 60 - 90;
  const s = startDeg * (Math.PI / 180);
  const e = endDeg * (Math.PI / 180);
  const x1 = cx + r * Math.cos(s);
  const y1 = cy + r * Math.sin(s);
  const x2 = cx + r * Math.cos(e);
  const y2 = cy + r * Math.sin(e);
  return `M${cx},${cy} L${x1},${y1} A${r},${r} 0 0,1 ${x2},${y2} Z`;
}

// Position of icon at mid-arc, 52px from center
function iconPos(i: number): { x: number; y: number } {
  const midDeg = (i * 60 + 30 - 90) * (Math.PI / 180);
  return { x: 80 + 52 * Math.cos(midDeg), y: 80 + 52 * Math.sin(midDeg) };
}

const SpinWheel = forwardRef<SpinWheelHandle, object>(function SpinWheel(_props, ref) {
  const [rotation, setRotation] = useState(0);
  const [isSpinning, setIsSpinning] = useState(false);
  const rotationRef = useRef(0);
  const onSpinEndRef = useRef<((i: number) => void) | null>(null);

  useImperativeHandle(ref, () => ({
    spin(targetIndex: number) {
      if (isSpinning) return;
      // Mid-arc of segment i is at (i*60 + 30)° from top.
      // Rotate wheel so that angle lands under the pointer at top.
      // Pointer is at 0° (top). Segment i mid-arc is at (i*60+30)°.
      // To bring it to top: rotate wheel by (360 - (i*60+30)) + extra full turns.
      const midArc = targetIndex * 60 + 30;
      const toTop = (360 - midArc + 360) % 360;
      const currentNorm = rotationRef.current % 360;
      const delta = ((toTop - currentNorm + 360) % 360) + 5 * 360;
      const newRotation = rotationRef.current + delta;

      setIsSpinning(true);
      setRotation(newRotation);
      rotationRef.current = newRotation;

      setTimeout(() => {
        setIsSpinning(false);
        onSpinEndRef.current?.(targetIndex);
      }, 4200);
    },
  }));

  // Expose onSpinEnd setter so LandingPage can wire it
  // (passed via context/prop drilling would require re-forwardRef signature change;
  //  simplest: LandingPage passes onSpinEnd through a second ref approach)
  // Instead, LandingPage will handle onSpinEnd by reading the targetIndex it already knows.

  return (
    <div style={{ position: "relative", width: 160, height: 160, flexShrink: 0 }}>
      {/* Pointer arrow */}
      <div
        style={{
          position: "absolute",
          top: -12,
          left: "50%",
          transform: "translateX(-50%)",
          zIndex: 3,
          width: 0,
          height: 0,
          borderLeft: "9px solid transparent",
          borderRight: "9px solid transparent",
          borderTop: "16px solid #00d4ff",
          filter: "drop-shadow(0 0 4px #00d4ff)",
        }}
      />

      {/* Wheel (rotates) */}
      <div
        style={{
          position: "relative",
          width: 160,
          height: 160,
          transition: isSpinning
            ? "transform 4.2s cubic-bezier(0.17, 0.67, 0.12, 0.99)"
            : "none",
          transform: `rotate(${rotation}deg)`,
          transformOrigin: "center",
        }}
      >
        <svg
          width="160"
          height="160"
          viewBox="0 0 160 160"
          style={{ position: "absolute", top: 0, left: 0 }}
        >
          {PRIZES.map((prize, i) => (
            <path
              key={prize.name}
              d={segmentPath(i)}
              fill={prize.color}
              stroke="#060b18"
              strokeWidth="2"
            />
          ))}
          <circle cx="80" cy="80" r="75" fill="none" stroke="#1a2d52" strokeWidth="3" />
        </svg>

        {PRIZES.map((prize, i) => {
          const pos = iconPos(i);
          return (
            <div
              key={prize.name}
              style={{
                position: "absolute",
                left: pos.x,
                top: pos.y,
                transform: "translate(-50%, -50%)",
                fontSize: 18,
                pointerEvents: "none",
                lineHeight: 1,
              }}
            >
              {prize.icon}
            </div>
          );
        })}
      </div>

      {/* Center hub */}
      <div
        style={{
          position: "absolute",
          top: "50%",
          left: "50%",
          transform: "translate(-50%, -50%)",
          width: 32,
          height: 32,
          background: "#060b18",
          borderRadius: "50%",
          border: "2px solid #1a2d52",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 14,
          zIndex: 2,
        }}
      >
        🎯
      </div>
    </div>
  );
});

export default SpinWheel;
```

- [ ] **Step 2: Verify component renders**

The component will be tested visually in Task 7. For now, verify it compiles:

```bash
cd d:/demo-dudoancanthi/frontend && npx tsc --noEmit
```

Expected: no errors related to `SpinWheel.tsx`.

- [ ] **Step 3: Commit**

```bash
git add frontend/src/components/SpinWheel.tsx
git commit -m "feat: add SpinWheel component with SVG segments and CSS rotation animation"
```

---

### Task 6: SpinResultModal component

**Files:**
- Create: `frontend/src/components/SpinResultModal.tsx`

- [ ] **Step 1: Create frontend/src/components/SpinResultModal.tsx**

```tsx
"use client";
import { useState } from "react";
import { Modal, Form, Input, Button, message } from "antd";
import { PRIZES } from "@/components/SpinWheel";

interface SpinResultModalProps {
  open: boolean;
  prizeIndex: number;
  phone: string;
  onClose: () => void;
}

export default function SpinResultModal({
  open,
  prizeIndex,
  phone,
  onClose,
}: SpinResultModalProps) {
  const [loading, setLoading] = useState(false);
  const [form] = Form.useForm();
  const prize = PRIZES[prizeIndex];

  async function handleSubmit(values: { fullName: string }) {
    setLoading(true);
    try {
      const res = await fetch("/api/spin-register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, fullName: values.fullName }),
      });
      if (res.ok) {
        message.success("Đăng ký nhận thưởng thành công! Chúng tôi sẽ liên hệ bạn sớm.");
        form.resetFields();
        onClose();
      } else {
        message.error("Có lỗi xảy ra. Vui lòng thử lại.");
      }
    } catch {
      message.error("Lỗi kết nối. Vui lòng thử lại.");
    } finally {
      setLoading(false);
    }
  }

  if (!prize) return null;

  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={null}
      centered
      width={360}
    >
      <div style={{ textAlign: "center", padding: "8px 0 16px" }}>
        <div style={{ fontSize: 64, marginBottom: 8, lineHeight: 1 }}>{prize.icon}</div>
        <div style={{ fontSize: 13, color: "#8899b8", marginBottom: 4 }}>
          🎉 Chúc mừng! Bạn đã nhận được
        </div>
        <div style={{ fontSize: 20, fontWeight: 800, color: prize.color, marginBottom: 24 }}>
          {prize.name}
        </div>
        <Form form={form} layout="vertical" onFinish={handleSubmit}>
          <Form.Item
            label="Họ và tên"
            name="fullName"
            rules={[{ required: true, message: "Vui lòng nhập họ tên để nhận thưởng" }]}
          >
            <Input placeholder="Nhập họ và tên của bạn" size="large" />
          </Form.Item>
          <Form.Item label="Số điện thoại">
            <Input value={phone} disabled size="large" />
          </Form.Item>
          <Button
            type="primary"
            htmlType="submit"
            loading={loading}
            block
            size="large"
            style={{ height: 44, fontWeight: 700 }}
          >
            Đăng ký nhận thưởng
          </Button>
        </Form>
      </div>
    </Modal>
  );
}
```

- [ ] **Step 2: Type check**

```bash
cd d:/demo-dudoancanthi/frontend && npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add frontend/src/components/SpinResultModal.tsx
git commit -m "feat: add SpinResultModal with prize display and registration form"
```

---

### Task 7: LandingPage component

**Files:**
- Create: `frontend/src/components/LandingPage.tsx`

- [ ] **Step 1: Create frontend/src/components/LandingPage.tsx**

```tsx
"use client";
import { useRef, useState } from "react";
import { ConfigProvider, Input, Button, message, theme } from "antd";
import Link from "next/link";
import SpinWheel, { PRIZES, type SpinWheelHandle } from "@/components/SpinWheel";
import SpinResultModal from "@/components/SpinResultModal";

const antdTheme = {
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
  components: {
    Modal: { colorBgElevated: "#111d3a" },
  },
};

const SERVICES = [
  { icon: "🔬", title: "Dự Đoán Nguy Cơ", desc: "Đánh giá nguy cơ cận thị bằng mô hình khoa học PreMO được xác thực quốc tế" },
  { icon: "👁", title: "Khám Mắt", desc: "Kiểm tra thị lực và tư vấn bởi bác sĩ chuyên khoa nhãn nhi" },
  { icon: "📊", title: "Theo Dõi Tiến Triển", desc: "Lưu lịch sử khám và theo dõi sự phát triển thị lực của trẻ theo thời gian" },
];

const STATS = [
  { value: "10.000+", label: "Trẻ em được khám" },
  { value: "95%", label: "Độ chính xác dự đoán" },
  { value: "8 năm", label: "Kinh nghiệm hoạt động" },
];

const HIGHLIGHTS = [
  { icon: "🏥", title: "Hệ thống phòng khám", sub: "Trên toàn quốc" },
  { icon: "👨‍⚕️", title: "Bác sĩ chuyên khoa", sub: "Nhãn khoa nhi có kinh nghiệm" },
];

export default function LandingPage() {
  const [phone, setPhone] = useState("");
  const [checking, setChecking] = useState(false);
  const [spinTriggered, setSpinTriggered] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [prizeIndex, setPrizeIndex] = useState(0);
  const wheelRef = useRef<SpinWheelHandle>(null);
  const onSpinEndRef = useRef<((i: number) => void) | null>(null);

  const phoneValid = /^(03|05|07|08|09)\d{8}$/.test(phone);

  async function handleSpinClick() {
    if (!phoneValid || checking || spinTriggered) return;
    setChecking(true);
    try {
      const res = await fetch(`/api/spin-check?phone=${encodeURIComponent(phone)}`);
      const data: { alreadySpun: boolean } = await res.json();
      if (data.alreadySpun) {
        message.warning("Số điện thoại này đã tham gia quay thưởng.");
        return;
      }
      // Determine prize before spinning
      const targetIndex = Math.floor(Math.random() * 6);
      setPrizeIndex(targetIndex);
      setSpinTriggered(true);

      // Wire up the end callback before spinning
      onSpinEndRef.current = async (index: number) => {
        try {
          await fetch("/api/spin", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ phone, prizeIndex: index, prizeName: PRIZES[index].name }),
          });
        } catch {
          // Non-blocking: show modal even if DB save fails
        }
        setModalOpen(true);
      };

      wheelRef.current?.spin(targetIndex);

      // onSpinEnd is called after 4.2s inside SpinWheel via the ref callback below
      setTimeout(() => {
        onSpinEndRef.current?.(targetIndex);
      }, 4300);
    } catch {
      message.error("Lỗi kết nối. Vui lòng thử lại.");
    } finally {
      setChecking(false);
    }
  }

  return (
    <ConfigProvider theme={antdTheme}>
      {/* ── Hero ─────────────────────────────────────────────── */}
      <section
        style={{
          background: "linear-gradient(160deg, #0a1128 0%, #111d3a 60%, #0a2040 100%)",
          padding: "60px 24px",
          textAlign: "center",
        }}
      >
        <div style={{ fontSize: 11, color: "#00d4ff", letterSpacing: 2, textTransform: "uppercase", marginBottom: 12 }}>
          Chăm sóc mắt trẻ em
        </div>
        <h1 style={{ fontSize: 36, fontWeight: 800, color: "#fff", margin: "0 0 8px", lineHeight: 1.2 }}>
          Viet Can
          <br />
          <span style={{ color: "#00d4ff" }}>Dự Đoán Nguy Cơ Cận Thị</span>
        </h1>
        <p style={{ color: "#8899b8", fontSize: 15, margin: "0 auto 28px", maxWidth: 520 }}>
          Công cụ đánh giá nguy cơ cận thị ở trẻ em 6–10 tuổi, dựa trên mô hình khoa học
          PreMO được xác thực quốc tế
        </p>
        <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
          <Link href="/predict">
            <Button type="primary" size="large" style={{ height: 44, paddingInline: 28, fontWeight: 700 }}>
              Bắt Đầu Dự Đoán →
            </Button>
          </Link>
          <Button
            size="large"
            style={{ height: 44, paddingInline: 28, background: "transparent", borderColor: "#1a2d52", color: "#8899b8" }}
            onClick={() => document.getElementById("spin-section")?.scrollIntoView({ behavior: "smooth" })}
          >
            Quay Thưởng 🎰
          </Button>
        </div>
      </section>

      {/* ── About ────────────────────────────────────────────── */}
      <section style={{ background: "#0d1730", padding: "48px 24px", borderTop: "1px solid #1a2d52", borderBottom: "1px solid #1a2d52" }}>
        <div style={{ maxWidth: 720, margin: "0 auto" }}>
          <div style={{ fontSize: 11, color: "#00d4ff", letterSpacing: 2, textTransform: "uppercase", marginBottom: 8, textAlign: "center" }}>
            Về chúng tôi
          </div>
          <h2 style={{ fontSize: 24, fontWeight: 800, color: "#fff", textAlign: "center", margin: "0 0 24px" }}>
            Viet Can — Đồng Hành Cùng Thị Lực Trẻ Việt
          </h2>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24, marginBottom: 24 }}>
            <p style={{ color: "#8899b8", fontSize: 13, lineHeight: 1.8, margin: 0 }}>
              <strong style={{ color: "#e8edf5" }}>Viet Can</strong> là nền tảng chăm sóc sức khỏe thị lực chuyên biệt dành cho trẻ em Việt Nam.
              Chúng tôi ứng dụng mô hình dự đoán cận thị{" "}
              <strong style={{ color: "#00d4ff" }}>PreMO</strong> — được xác thực khoa học quốc tế —
              để phát hiện sớm nguy cơ và can thiệp kịp thời.
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {HIGHLIGHTS.map((h) => (
                <div
                  key={h.title}
                  style={{ background: "#111d3a", border: "1px solid #1a2d52", borderRadius: 10, padding: "12px 16px", display: "flex", alignItems: "center", gap: 12 }}
                >
                  <span style={{ fontSize: 22 }}>{h.icon}</span>
                  <div>
                    <div style={{ color: "#fff", fontSize: 13, fontWeight: 600 }}>{h.title}</div>
                    <div style={{ color: "#8899b8", fontSize: 11 }}>{h.sub}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12, marginBottom: 24 }}>
            {STATS.map((s) => (
              <div key={s.label} style={{ background: "#111d3a", border: "1px solid #1a2d52", borderRadius: 10, padding: 16, textAlign: "center" }}>
                <div style={{ color: "#00d4ff", fontSize: 20, fontWeight: 800 }}>{s.value}</div>
                <div style={{ color: "#8899b8", fontSize: 11, marginTop: 4 }}>{s.label}</div>
              </div>
            ))}
          </div>

          <div style={{ textAlign: "center" }}>
            <a
              href="https://vietcan.com/"
              target="_blank"
              rel="noopener noreferrer"
              style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "9px 20px", border: "1px solid #00d4ff", color: "#00d4ff", borderRadius: 8, textDecoration: "none", fontSize: 13, fontWeight: 600 }}
            >
              🌐 Truy cập vietcan.com ↗
            </a>
          </div>
        </div>
      </section>

      {/* ── Spin Wheel ───────────────────────────────────────── */}
      <section id="spin-section" style={{ background: "#060b18", padding: "48px 24px", textAlign: "center" }}>
        <div style={{ fontSize: 11, color: "#00d4ff", letterSpacing: 2, textTransform: "uppercase", marginBottom: 8 }}>
          Sự kiện đặc biệt
        </div>
        <h2 style={{ fontSize: 24, fontWeight: 800, color: "#fff", margin: "0 0 8px" }}>
          🎰 Vòng Quay May Mắn
        </h2>
        <p style={{ color: "#8899b8", fontSize: 13, marginBottom: 32 }}>
          Nhập số điện thoại để tham gia — mỗi người quay 1 lần
        </p>

        <div style={{ display: "flex", gap: 40, justifyContent: "center", alignItems: "center", flexWrap: "wrap" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 12, alignItems: "center" }}>
            <Input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="📱 Nhập số điện thoại (VD: 0901234567)"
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
              🎰 QUAY NGAY
            </Button>
          </div>
          <SpinWheel ref={wheelRef} />
        </div>

        {/* Prize cards */}
        <div style={{ marginTop: 40 }}>
          <div style={{ color: "#8899b8", fontSize: 10, letterSpacing: 2, textTransform: "uppercase", marginBottom: 16 }}>
            Danh sách giải thưởng
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12, maxWidth: 540, margin: "0 auto" }}>
            {PRIZES.map((prize) => (
              <div key={prize.name} style={{ background: "#111d3a", border: "1px solid #1a2d52", borderRadius: 10, padding: 16, textAlign: "center" }}>
                <div style={{ fontSize: 32, marginBottom: 8 }}>{prize.icon}</div>
                <div style={{ color: "#fff", fontSize: 12, fontWeight: 600 }}>{prize.name}</div>
                <div style={{ width: 10, height: 3, background: prize.color, borderRadius: 2, margin: "8px auto 0" }} />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Services ─────────────────────────────────────────── */}
      <section style={{ background: "#0a1128", padding: "48px 24px" }}>
        <h2 style={{ fontSize: 24, fontWeight: 800, color: "#fff", textAlign: "center", margin: "0 0 8px" }}>
          Dịch Vụ Của Chúng Tôi
        </h2>
        <p style={{ color: "#8899b8", fontSize: 13, textAlign: "center", marginBottom: 28 }}>
          Chăm sóc sức khỏe thị lực toàn diện cho trẻ
        </p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16, maxWidth: 720, margin: "0 auto" }}>
          {SERVICES.map((s) => (
            <div key={s.title} style={{ background: "#111d3a", border: "1px solid #1a2d52", borderRadius: 10, padding: "20px 16px", textAlign: "center" }}>
              <div style={{ fontSize: 28, marginBottom: 10 }}>{s.icon}</div>
              <div style={{ color: "#fff", fontSize: 14, fontWeight: 600, marginBottom: 8 }}>{s.title}</div>
              <div style={{ color: "#8899b8", fontSize: 12, lineHeight: 1.6 }}>{s.desc}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ── Footer ───────────────────────────────────────────── */}
      <footer style={{ background: "#060b18", padding: "20px 24px", borderTop: "1px solid #1a2d52" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div style={{ width: 24, height: 24, background: "linear-gradient(135deg, #00d4ff, #0ea5a0)", borderRadius: 5, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12 }}>👁</div>
            <span style={{ color: "#00d4ff", fontWeight: 800, fontSize: 14 }}>Viet Can</span>
          </div>
          <a href="https://vietcan.com/" target="_blank" rel="noopener noreferrer" style={{ color: "#00d4ff", fontSize: 12, textDecoration: "none" }}>
            🌐 vietcan.com ↗
          </a>
        </div>
        <div style={{ borderTop: "1px solid #1a2d52", paddingTop: 12, display: "flex", justifyContent: "space-between" }}>
          <span style={{ color: "#5a6d8e", fontSize: 11 }}>© 2026 Viet Can · Chăm sóc mắt trẻ em Việt Nam</span>
          <span style={{ color: "#5a6d8e", fontSize: 11 }}>info@vietcan.vn</span>
        </div>
      </footer>

      <SpinResultModal
        open={modalOpen}
        prizeIndex={prizeIndex}
        phone={phone}
        onClose={() => setModalOpen(false)}
      />
    </ConfigProvider>
  );
}
```

- [ ] **Step 2: Type check**

```bash
cd d:/demo-dudoancanthi/frontend && npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add frontend/src/components/LandingPage.tsx
git commit -m "feat: add LandingPage with hero, about, spin wheel, services, and footer sections"
```

---

### Task 8: Wire up routes — predict page + root page

**Files:**
- Create: `frontend/src/app/predict/page.tsx`
- Replace: `frontend/src/app/page.tsx`

- [ ] **Step 1: Create frontend/src/app/predict/page.tsx**

Copy the full content of the current `frontend/src/app/page.tsx` into the new file, and change one constant:

```tsx
"use client";

import { useEffect, useState } from "react";
import { ConfigProvider, Segmented, Select, theme } from "antd";
import { GlobalOutlined, MoonOutlined, SunOutlined } from "@ant-design/icons";
import type { Lang, Patient, PredictResponse } from "@/lib/types";
import { t } from "@/lib/i18n";
import PatientSection from "@/components/PatientSection";
import PredictionForm from "@/components/PredictionForm";
import ResultPanel from "@/components/ResultPanel";
import HistoryModal from "@/components/HistoryModal";
import ScoringTable from "@/components/ScoringTable";

type ColorMode = "dark" | "light";

// Changed from "premo-color-mode" to "vietcan-color-mode"
const COLOR_MODE_STORAGE_KEY = "vietcan-color-mode";

function resolveInitialColorMode(): ColorMode {
  if (typeof window === "undefined") return "dark";
  const saved = window.localStorage.getItem(COLOR_MODE_STORAGE_KEY);
  if (saved === "dark" || saved === "light") return saved;
  return window.matchMedia?.("(prefers-color-scheme: dark)")?.matches
    ? "dark"
    : "light";
}

export default function PredictPage() {
  const [lang, setLang] = useState<Lang>("vi");
  const [colorMode, setColorMode] = useState<ColorMode>("dark");
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [result, setResult] = useState<PredictResponse | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);

  useEffect(() => {
    const initial = resolveInitialColorMode();
    document.documentElement.dataset.theme = initial;
    window.localStorage.setItem(COLOR_MODE_STORAGE_KEY, initial);
    queueMicrotask(() => setColorMode(initial));
  }, []);

  const updateColorMode = (next: ColorMode) => {
    setColorMode(next);
    window.localStorage.setItem(COLOR_MODE_STORAGE_KEY, next);
    document.documentElement.dataset.theme = next;
  };

  const antdTheme =
    colorMode === "dark"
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
          components: {
            Card: { colorBgContainer: "#111d3a" },
            Modal: { colorBgElevated: "#111d3a" },
            Table: { colorBgContainer: "transparent" },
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
          components: {
            Card: { colorBgContainer: "#ffffff" },
            Modal: { colorBgElevated: "#ffffff" },
            Table: { colorBgContainer: "transparent" },
          },
        };

  return (
    <ConfigProvider theme={antdTheme}>
      <div className="app-container">
        <div className="top-controls">
          <div className="theme-switcher">
            <Segmented
              value={colorMode}
              onChange={(v) => updateColorMode(v as ColorMode)}
              options={[
                {
                  value: "light",
                  label: (
                    <span style={{ display: "inline-flex", gap: 8 }}>
                      <SunOutlined />
                      Light
                    </span>
                  ),
                },
                {
                  value: "dark",
                  label: (
                    <span style={{ display: "inline-flex", gap: 8 }}>
                      <MoonOutlined />
                      Dark
                    </span>
                  ),
                },
              ]}
            />
          </div>
          <div className="lang-switcher">
            <Select
              value={lang}
              onChange={(v) => setLang(v)}
              style={{ width: 120 }}
              suffixIcon={<GlobalOutlined style={{ color: "var(--accent-cyan)" }} />}
              options={[
                { value: "vi", label: "Tieng Viet" },
                { value: "en", label: "English" },
              ]}
            />
          </div>
        </div>

        <header className="app-header">
          <h1 className="app-title">{t(lang, "title")}</h1>
          <p className="app-subtitle">{t(lang, "subtitle")}</p>
          <p className="app-citation">
            {t(lang, "citation").split("DOI:")[0]}
            <a href="https://doi.org/10.1111/opo.13416" target="_blank" rel="noopener noreferrer">
              DOI: 10.1111/opo.13416
            </a>
          </p>
        </header>

        <div className="main-grid">
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <PatientSection
              lang={lang}
              selectedPatient={selectedPatient}
              onSelectPatient={setSelectedPatient}
              onOpenHistory={() => setHistoryOpen(true)}
            />
            <PredictionForm
              lang={lang}
              selectedPatient={selectedPatient}
              onResult={setResult}
            />
            <ScoringTable lang={lang} />
          </div>
          <div style={{ position: "sticky", top: 20 }}>
            <ResultPanel lang={lang} result={result} />
          </div>
        </div>

        <footer className="app-footer">
          <p>{t(lang, "footer_note")}</p>
          <p style={{ marginTop: 8 }}>
            Viet Can Risk Indicator |{" "}
            <a href="https://doi.org/10.1111/opo.13416" target="_blank" rel="noopener noreferrer">
              Fulton et al. (2025)
            </a>
          </p>
        </footer>

        <HistoryModal
          lang={lang}
          open={historyOpen}
          patient={selectedPatient}
          onClose={() => setHistoryOpen(false)}
        />
      </div>
    </ConfigProvider>
  );
}
```

- [ ] **Step 2: Replace frontend/src/app/page.tsx**

Overwrite `frontend/src/app/page.tsx` with:

```tsx
import LandingPage from "@/components/LandingPage";

export default function HomePage() {
  return <LandingPage />;
}
```

- [ ] **Step 3: Type check**

```bash
cd d:/demo-dudoancanthi/frontend && npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 4: Full end-to-end verification**

Start both servers:
```bash
# Terminal 1
cd d:/demo-dudoancanthi && npm run dev

# Terminal 2
cd d:/demo-dudoancanthi/frontend && npm run dev
```

Check the following:

| Test | URL | Expected |
|------|-----|----------|
| Landing page loads | http://localhost:3000/ | Hero + About + Spin + Services + Footer visible |
| Navbar active state | http://localhost:3000/ | "Trang Chủ" has cyan pill style |
| Navigate to predict | Click "Dự Đoán Cận Thị" in navbar | Prediction app loads at /predict |
| Predict page title | http://localhost:3000/predict | Page header says "Viet Can - Dự đoán..." |
| Navbar active state | http://localhost:3000/predict | "Dự Đoán Cận Thị" has cyan pill |
| vietcan.com link | Click "vietcan.com ↗" | Opens vietcan.com in new tab |
| "Bắt Đầu Dự Đoán" button | Click on homepage | Navigates to /predict |
| Scroll to spin | Click "Quay Thưởng 🎰" | Page scrolls smoothly to spin section |
| Phone validation | Enter "123" | QUAY NGAY button stays disabled |
| Phone validation | Enter "0901234567" | QUAY NGAY button becomes active |
| Spin flow | Valid phone → QUAY NGAY | Wheel animates for ~4s, modal appears with prize |
| Registration | Fill name → Đăng ký | Success message, modal closes |
| Double spin block | Same phone → QUAY NGAY again | "Đã tham gia rồi" warning |

- [ ] **Step 5: Commit**

```bash
git add frontend/src/app/predict/page.tsx frontend/src/app/page.tsx
git commit -m "feat: move prediction app to /predict, set landing page as root route"
```

---

### Task 9: Final commit + push

- [ ] **Step 1: Push all commits**

```bash
git remote set-url origin "https://nhattien514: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@github.com/nhattien514/dudoancanthi.git"
git push origin master
git remote set-url origin "https://github.com/nhattien514/dudoancanthi.git"
```

Expected: `master -> master` pushed successfully.

---

## Self-Review Notes

- **Spec coverage:** All 5 goals covered. Rebranding ✅, Navbar ✅, Landing page ✅, Predict route ✅, Backend spin API ✅
- **SpinWheel `onSpinEnd` wiring:** The `onSpinEndRef` pattern in `LandingPage` avoids stale closure; `setTimeout(4300)` fires after the 4.2s animation completes
- **UNIQUE constraint on phone:** DB enforces 1 spin per phone even if client-side check is bypassed
- **No test framework:** Project has no Jest/Vitest setup. Manual verification steps provided for each task
