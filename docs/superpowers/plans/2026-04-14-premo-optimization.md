# PreMO Optimization Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Tách Next.js khỏi PostgreSQL, chuyển toàn bộ DB access qua Express API, bảo mật credentials bằng .env, sửa migrate.ts path bug, và tích hợp Docker Compose full-stack.

**Architecture:** Express (port 5000) là backend duy nhất kết nối PostgreSQL. Next.js (port 3000) chỉ proxy HTTP sang Express — không còn kết nối DB trực tiếp. Credentials được đọc từ `.env`, không hardcode.

**Tech Stack:** Node.js, Express 4, Next.js 16, React 19, Ant Design 6, PostgreSQL 16, Docker Compose, TypeScript 5

---

## File Map

| File | Action | Lý do |
|------|--------|-------|
| `.env` | Create | Credentials thật, git-ignored |
| `.env.example` | Create | Template để commit |
| `src/db.ts` | Modify | Bỏ hardcode password |
| `src/migrate.ts` | Modify | Sửa path dùng process.cwd() |
| `frontend/src/lib/api-client.ts` | Create | HTTP wrapper gọi Express |
| `frontend/src/lib/db.ts` | Delete | Không còn cần |
| `frontend/src/app/api/predict/route.ts` | Rewrite | Proxy → Express |
| `frontend/src/app/api/patients/route.ts` | Rewrite | Proxy → Express |
| `frontend/src/app/api/patients/[id]/route.ts` | Rewrite | Proxy → Express |
| `frontend/src/app/api/patients/[id]/predictions/route.ts` | Rewrite | Proxy → Express |
| `frontend/src/app/api/predictions/[id]/route.ts` | Rewrite | Proxy → Express |
| `Dockerfile` | Create | Build Express backend |
| `frontend/Dockerfile` | Create | Build Next.js frontend |
| `docker-compose.yml` | Modify | Thêm backend + frontend service |
| `package.json` | Modify | Thêm sync-check script |

---

## Task 1: Tạo `.env` và `.env.example`

**Files:**
- Create: `.env`
- Create: `.env.example`

> `.gitignore` đã có `.env` và `!.env.example` — không cần sửa.

- [ ] **Bước 1: Tạo `.env`**

Tạo file `.env` ở root (`d:/demo-dudoancanthi/.env`):

```env
DB_HOST=localhost
DB_PORT=5433
DB_NAME=premo_myopia
DB_USER=premo
DB_PASSWORD=premo_2026
NEXT_PUBLIC_API_URL=http://localhost:5000
```

- [ ] **Bước 2: Tạo `.env.example`**

Tạo file `.env.example` ở root:

```env
DB_HOST=localhost
DB_PORT=5433
DB_NAME=premo_myopia
DB_USER=premo
DB_PASSWORD=your_password_here
NEXT_PUBLIC_API_URL=http://localhost:5000
```

- [ ] **Bước 3: Xác nhận .gitignore đúng**

Chạy:
```bash
grep -n "\.env" .gitignore
```
Expected output:
```
4:.env
5:.env.*
6:!.env.example
```

- [ ] **Bước 4: Commit**

```bash
git add .env.example
git commit -m "chore: add .env.example template"
```

---

## Task 2: Bỏ hardcode credentials trong `src/db.ts`

**Files:**
- Modify: `src/db.ts`

- [ ] **Bước 1: Sửa `src/db.ts`**

Thay đổi dòng `password`:

```ts
import { Pool } from "pg";

const pool = new Pool({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT) || 5433,
  database: process.env.DB_NAME || "premo_myopia",
  user: process.env.DB_USER || "premo",
  password: process.env.DB_PASSWORD,
});

pool.on("error", (err) => {
  console.error("Unexpected database pool error", err);
});

export default pool;
```

> Chỉ dòng `password` thay đổi — bỏ fallback `|| "premo_2026"`.

- [ ] **Bước 2: Xác nhận không còn hardcode**

```bash
grep -n "premo_2026" src/db.ts
```
Expected output: (không có kết quả)

- [ ] **Bước 3: Commit**

```bash
git add src/db.ts
git commit -m "fix: remove hardcoded DB password, read from env"
```

---

## Task 3: Sửa path bug trong `src/migrate.ts`

**Files:**
- Modify: `src/migrate.ts`

**Vấn đề:** `__dirname` khi build = `dist/`, nên `path.join(__dirname, "..", "src", "schema.sql")` trỏ đến `dist/../src/schema.sql` = `src/schema.sql` — đúng khi dev, nhưng sai khi chạy `npm start` từ thư mục khác. Dùng `process.cwd()` để luôn resolve từ project root.

- [ ] **Bước 1: Sửa `src/migrate.ts`**

```ts
import fs from "fs";
import path from "path";
import pool from "./db";

export async function runMigrations(): Promise<void> {
  const schemaPath = path.resolve(process.cwd(), "src", "schema.sql");
  const sql = fs.readFileSync(schemaPath, "utf-8");
  await pool.query(sql);
  console.log("Database migrations completed successfully.");
}
```

- [ ] **Bước 2: Xác nhận**

```bash
grep -n "schemaPath" src/migrate.ts
```
Expected:
```
5:  const schemaPath = path.resolve(process.cwd(), "src", "schema.sql");
```

- [ ] **Bước 3: Commit**

```bash
git add src/migrate.ts
git commit -m "fix: use process.cwd() for schema path in migrate.ts"
```

---

## Task 4: Tạo `frontend/src/lib/api-client.ts`

**Files:**
- Create: `frontend/src/lib/api-client.ts`

Đây là wrapper duy nhất để Next.js API routes gọi Express. Tất cả route files đều import từ đây.

- [ ] **Bước 1: Tạo `frontend/src/lib/api-client.ts`**

```ts
const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

async function apiFetch(path: string, init?: RequestInit): Promise<Response> {
  return fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...init?.headers,
    },
  });
}

export const apiClient = {
  predict: (body: unknown) =>
    apiFetch("/predict", { method: "POST", body: JSON.stringify(body) }),

  getPatients: (search?: string | null) =>
    apiFetch(`/api/patients${search ? `?search=${encodeURIComponent(search)}` : ""}`),

  createPatient: (body: unknown) =>
    apiFetch("/api/patients", { method: "POST", body: JSON.stringify(body) }),

  getPatient: (id: string) =>
    apiFetch(`/api/patients/${id}`),

  updatePatient: (id: string, body: unknown) =>
    apiFetch(`/api/patients/${id}`, { method: "PUT", body: JSON.stringify(body) }),

  deletePatient: (id: string) =>
    apiFetch(`/api/patients/${id}`, { method: "DELETE" }),

  getPatientPredictions: (id: string) =>
    apiFetch(`/api/patients/${id}/predictions`),

  deletePrediction: (id: string) =>
    apiFetch(`/api/predictions/${id}`, { method: "DELETE" }),
};
```

- [ ] **Bước 2: Commit**

```bash
git add frontend/src/lib/api-client.ts
git commit -m "feat: add api-client.ts HTTP wrapper for Express endpoints"
```

---

## Task 5: Proxy `frontend/src/app/api/predict/route.ts`

**Files:**
- Rewrite: `frontend/src/app/api/predict/route.ts`

- [ ] **Bước 1: Rewrite file**

```ts
import { NextRequest } from "next/server";
import { apiClient } from "@/lib/api-client";

export async function POST(request: NextRequest) {
  const body = await request.json();
  const upstream = await apiClient.predict(body);
  const data = await upstream.json();
  return Response.json(data, { status: upstream.status });
}
```

- [ ] **Bước 2: Xác nhận không còn import pool**

```bash
grep -n "pool\|pg\|db" frontend/src/app/api/predict/route.ts
```
Expected output: (không có kết quả)

- [ ] **Bước 3: Commit**

```bash
git add frontend/src/app/api/predict/route.ts
git commit -m "refactor: proxy /api/predict to Express backend"
```

---

## Task 6: Proxy `frontend/src/app/api/patients/route.ts`

**Files:**
- Rewrite: `frontend/src/app/api/patients/route.ts`

- [ ] **Bước 1: Rewrite file**

```ts
import { NextRequest } from "next/server";
import { apiClient } from "@/lib/api-client";

export async function GET(request: NextRequest) {
  const search = request.nextUrl.searchParams.get("search");
  const upstream = await apiClient.getPatients(search);
  const data = await upstream.json();
  return Response.json(data, { status: upstream.status });
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const upstream = await apiClient.createPatient(body);
  const data = await upstream.json();
  return Response.json(data, { status: upstream.status });
}
```

- [ ] **Bước 2: Xác nhận không còn import pool**

```bash
grep -n "pool\|pg\|db" frontend/src/app/api/patients/route.ts
```
Expected output: (không có kết quả)

- [ ] **Bước 3: Commit**

```bash
git add frontend/src/app/api/patients/route.ts
git commit -m "refactor: proxy /api/patients to Express backend"
```

---

## Task 7: Proxy `frontend/src/app/api/patients/[id]/route.ts`

**Files:**
- Rewrite: `frontend/src/app/api/patients/[id]/route.ts`

- [ ] **Bước 1: Rewrite file**

```ts
import { NextRequest } from "next/server";
import { apiClient } from "@/lib/api-client";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const upstream = await apiClient.getPatient(id);
  const data = await upstream.json();
  return Response.json(data, { status: upstream.status });
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await request.json();
  const upstream = await apiClient.updatePatient(id, body);
  const data = await upstream.json();
  return Response.json(data, { status: upstream.status });
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const upstream = await apiClient.deletePatient(id);
  const data = await upstream.json();
  return Response.json(data, { status: upstream.status });
}
```

- [ ] **Bước 2: Xác nhận không còn import pool**

```bash
grep -n "pool\|pg\|db" "frontend/src/app/api/patients/[id]/route.ts"
```
Expected output: (không có kết quả)

- [ ] **Bước 3: Commit**

```bash
git add "frontend/src/app/api/patients/[id]/route.ts"
git commit -m "refactor: proxy /api/patients/[id] to Express backend"
```

---

## Task 8: Proxy `frontend/src/app/api/patients/[id]/predictions/route.ts`

**Files:**
- Rewrite: `frontend/src/app/api/patients/[id]/predictions/route.ts`

- [ ] **Bước 1: Rewrite file**

```ts
import { NextRequest } from "next/server";
import { apiClient } from "@/lib/api-client";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const upstream = await apiClient.getPatientPredictions(id);
  const data = await upstream.json();
  return Response.json(data, { status: upstream.status });
}
```

- [ ] **Bước 2: Commit**

```bash
git add "frontend/src/app/api/patients/[id]/predictions/route.ts"
git commit -m "refactor: proxy /api/patients/[id]/predictions to Express backend"
```

---

## Task 9: Proxy `frontend/src/app/api/predictions/[id]/route.ts`

**Files:**
- Rewrite: `frontend/src/app/api/predictions/[id]/route.ts`

- [ ] **Bước 1: Rewrite file**

```ts
import { NextRequest } from "next/server";
import { apiClient } from "@/lib/api-client";

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const upstream = await apiClient.deletePrediction(id);
  const data = await upstream.json();
  return Response.json(data, { status: upstream.status });
}
```

- [ ] **Bước 2: Commit**

```bash
git add "frontend/src/app/api/predictions/[id]/route.ts"
git commit -m "refactor: proxy /api/predictions/[id] to Express backend"
```

---

## Task 10: Xóa `frontend/src/lib/db.ts`

**Files:**
- Delete: `frontend/src/lib/db.ts`

- [ ] **Bước 1: Xác nhận không còn import nào trỏ tới db.ts**

```bash
grep -rn "from.*@/lib/db\|from.*lib/db" frontend/src/
```
Expected output: (không có kết quả — tất cả route files đã được thay thế ở Task 5-9)

- [ ] **Bước 2: Xóa file**

```bash
git rm frontend/src/lib/db.ts
```

- [ ] **Bước 3: Commit**

```bash
git commit -m "chore: remove frontend/src/lib/db.ts (no longer used)"
```

---

## Task 11: Tạo `Dockerfile` cho Express backend

**Files:**
- Create: `Dockerfile`

- [ ] **Bước 1: Tạo `Dockerfile` ở root**

```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build
EXPOSE 5000
CMD ["npm", "start"]
```

- [ ] **Bước 2: Commit**

```bash
git add Dockerfile
git commit -m "chore: add Dockerfile for Express backend"
```

---

## Task 12: Tạo `frontend/Dockerfile` cho Next.js

**Files:**
- Create: `frontend/Dockerfile`

- [ ] **Bước 1: Tạo `frontend/Dockerfile`**

```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build
EXPOSE 3000
CMD ["npm", "start"]
```

- [ ] **Bước 2: Commit**

```bash
git add frontend/Dockerfile
git commit -m "chore: add Dockerfile for Next.js frontend"
```

---

## Task 13: Cập nhật `docker-compose.yml`

**Files:**
- Modify: `docker-compose.yml`

- [ ] **Bước 1: Thay toàn bộ nội dung `docker-compose.yml`**

```yaml
services:
  postgres:
    image: postgres:16-alpine
    container_name: premo-postgres
    restart: unless-stopped
    environment:
      POSTGRES_DB: premo_myopia
      POSTGRES_USER: premo
      POSTGRES_PASSWORD: premo_2026
    ports:
      - "5433:5432"
    volumes:
      - premo_data:/var/lib/postgresql/data
      - ./src/schema.sql:/docker-entrypoint-initdb.d/01-schema.sql:ro
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U premo -d premo_myopia"]
      interval: 5s
      timeout: 3s
      retries: 5

  backend:
    build: .
    container_name: premo-backend
    restart: unless-stopped
    ports:
      - "5000:5000"
    environment:
      DB_HOST: postgres
      DB_PORT: 5432
      DB_NAME: premo_myopia
      DB_USER: premo
      DB_PASSWORD: premo_2026
    depends_on:
      postgres:
        condition: service_healthy

  frontend:
    build: ./frontend
    container_name: premo-frontend
    restart: unless-stopped
    ports:
      - "3000:3000"
    environment:
      NEXT_PUBLIC_API_URL: http://backend:5000
    depends_on:
      - backend

volumes:
  premo_data:
```

- [ ] **Bước 2: Xác nhận cấu trúc**

```bash
grep -n "container_name" docker-compose.yml
```
Expected:
```
4:    container_name: premo-postgres
19:    container_name: premo-backend
30:    container_name: premo-frontend
```

- [ ] **Bước 3: Commit**

```bash
git add docker-compose.yml
git commit -m "feat: add backend and frontend services to docker-compose"
```

---

## Task 14: Thêm `sync-check` script vào `package.json`

**Files:**
- Modify: `package.json`

- [ ] **Bước 1: Thêm script vào `package.json`**

Thêm `"sync-check"` vào phần `"scripts"`:

```json
{
  "name": "premo-myopia-prediction",
  "version": "1.0.0",
  "description": "PreMO - Myopia Risk Prediction Tool for Children",
  "main": "dist/app.js",
  "scripts": {
    "build": "tsc",
    "start": "node dist/app.js",
    "dev": "ts-node src/app.ts",
    "sync-check": "diff src/premo-engine.ts frontend/src/lib/premo-engine.ts && echo 'premo-engine: in sync' || echo 'WARNING: premo-engine.ts files differ - sync manually'"
  },
  "dependencies": {
    "@types/pg": "^8.20.0",
    "express": "^4.21.0",
    "pg": "^8.20.0"
  },
  "devDependencies": {
    "@types/express": "^5.0.0",
    "@types/node": "^22.0.0",
    "ts-node": "^10.9.2",
    "typescript": "^5.7.0"
  }
}
```

- [ ] **Bước 2: Chạy thử sync-check**

```bash
npm run sync-check
```
Expected (vì 2 file đang giống nhau):
```
premo-engine: in sync
```

- [ ] **Bước 3: Commit**

```bash
git add package.json
git commit -m "chore: add sync-check script to detect premo-engine drift"
```

---

## Task 15: Kiểm tra toàn bộ hệ thống

- [ ] **Bước 1: Khởi động DB**

```bash
docker-compose up postgres -d
```
Expected: container `premo-postgres` running

- [ ] **Bước 2: Khởi động Express backend**

```bash
npm run dev
```
Expected:
```
Database connected and migrations applied.
PreMO server running at http://localhost:5000
```

- [ ] **Bước 3: Test Express API trực tiếp**

```bash
curl -s -X POST http://localhost:5000/predict \
  -H "Content-Type: application/json" \
  -d '{"age":7,"ser":0.5,"axial_length":23.0,"num_myopic_parents":1}' | grep "risk_level"
```
Expected: `"risk_level":"low"` hoặc tương tự

- [ ] **Bước 4: Khởi động Next.js frontend**

Mở terminal mới:
```bash
cd frontend
npm run dev
```
Expected: `Ready on http://localhost:3000`

- [ ] **Bước 5: Test Next.js proxy**

```bash
curl -s -X POST http://localhost:3000/api/predict \
  -H "Content-Type: application/json" \
  -d '{"age":7,"ser":0.5,"axial_length":23.0,"num_myopic_parents":1}' | grep "risk_level"
```
Expected: cùng kết quả như Bước 3 (Next.js proxy sang Express thành công)

- [ ] **Bước 6: Commit final**

```bash
git add .
git commit -m "chore: verify full-stack proxy architecture working"
```
