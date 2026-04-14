# PreMO Optimization Design

**Date:** 2026-04-14
**Project:** PreMO — Myopia Risk Prediction Tool
**Scope:** Architecture cleanup, security hardening, Docker full-stack integration

---

## Goals

1. Fix Next.js connecting directly to PostgreSQL — route all DB access through Express
2. Remove hardcoded credentials — use `.env`
3. Fix `migrate.ts` path bug in production build
4. Add Docker Compose full-stack support (one command to run everything)
5. Add sync-check script to detect drift between duplicate `premo-engine.ts` files

## Out of Scope

- Code deduplication of `premo-engine.ts` (kept as two copies with sync-check)
- Input validation with Zod
- Unit tests
- Production deployment (cloud/VPS)

---

## Architecture

### Final Data Flow

```
Browser → Next.js :3000 → Express API :5000 → PostgreSQL :5433
```

Next.js no longer connects to PostgreSQL directly. All queries and mutations go through Express.

### Directory Layout (changes only)

```
d:/demo-dudoancanthi/
├── .env                          NEW — real credentials, git-ignored
├── .env.example                  NEW — template, committed to git
├── Dockerfile                    NEW — builds Express backend
├── docker-compose.yml            UPDATED — adds backend + frontend services
├── package.json                  UPDATED — adds sync-check script
├── src/
│   ├── db.ts                     UPDATED — remove hardcoded password fallback
│   └── migrate.ts                FIXED — use process.cwd() for schema path
└── frontend/
    ├── Dockerfile                NEW — builds Next.js frontend
    └── src/
        ├── app/api/
        │   ├── predict/route.ts          UPDATED — proxy to Express
        │   ├── patients/route.ts         UPDATED — proxy to Express
        │   ├── patients/[id]/route.ts    UPDATED — proxy to Express
        │   ├── patients/[id]/predictions/route.ts  UPDATED — proxy to Express
        │   └── predictions/[id]/route.ts UPDATED — proxy to Express
        └── lib/
            ├── api-client.ts     NEW — HTTP wrapper for Express endpoints
            └── db.ts             DELETED — no longer needed
```

---

## Section 1: Environment & Credentials

### `.env` (git-ignored)

```env
DB_HOST=localhost
DB_PORT=5433
DB_NAME=premo_myopia
DB_USER=premo
DB_PASSWORD=premo_2026
NEXT_PUBLIC_API_URL=http://localhost:5000
```

### `.env.example` (committed)

```env
DB_HOST=localhost
DB_PORT=5433
DB_NAME=premo_myopia
DB_USER=premo
DB_PASSWORD=your_password_here
NEXT_PUBLIC_API_URL=http://localhost:5000
```

### `src/db.ts` change

Remove the hardcoded `"premo_2026"` fallback:

```ts
password: process.env.DB_PASSWORD, // no fallback — must be set via .env
```

### `.gitignore`

Ensure `.env` is listed (already present, verify).

---

## Section 2: Docker Compose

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

### `Dockerfile` (root — Express backend)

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

### `frontend/Dockerfile` (Next.js)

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

---

## Section 3: Next.js API Proxy

### `frontend/src/lib/api-client.ts` (new)

Centralizes all HTTP calls to Express. Used internally by Next.js API routes.

```ts
const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

async function apiFetch(path: string, init?: RequestInit) {
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
  });
  return res;
}

export const apiClient = {
  predict: (body: unknown) =>
    apiFetch("/predict", { method: "POST", body: JSON.stringify(body) }),
  getPatients: (search?: string) =>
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

### Next.js API routes — proxy pattern

Each route becomes a thin proxy. Example for `/api/predict/route.ts`:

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

All 5 route files follow the same pattern — forward request body, return upstream response with status.

### Delete `frontend/src/lib/db.ts`

No imports reference this file after the proxy migration.

---

## Section 4: Bug Fixes

### `src/migrate.ts` — path fix

```ts
// Before (breaks when running from dist/):
const schemaPath = path.join(__dirname, "..", "src", "schema.sql");

// After (works from both src/ and dist/):
const schemaPath = path.resolve(process.cwd(), "src", "schema.sql");
```

### `src/db.ts` — remove hardcoded password

```ts
// Before:
password: process.env.DB_PASSWORD || "premo_2026",

// After:
password: process.env.DB_PASSWORD,
```

---

## Section 5: Sync-Check Script

Add to root `package.json`:

```json
"scripts": {
  "sync-check": "diff src/premo-engine.ts frontend/src/lib/premo-engine.ts && echo 'premo-engine: in sync' || echo 'WARNING: premo-engine files differ'"
}
```

Run anytime with `npm run sync-check`.

---

## Files Changed Summary

| File | Action |
|------|--------|
| `.env` | Create |
| `.env.example` | Create |
| `.gitignore` | Verify `.env` is ignored |
| `Dockerfile` | Create |
| `frontend/Dockerfile` | Create |
| `docker-compose.yml` | Update |
| `package.json` | Add sync-check script |
| `src/db.ts` | Remove hardcoded password |
| `src/migrate.ts` | Fix schema path |
| `frontend/src/lib/api-client.ts` | Create |
| `frontend/src/lib/db.ts` | Delete |
| `frontend/src/app/api/predict/route.ts` | Proxy |
| `frontend/src/app/api/patients/route.ts` | Proxy |
| `frontend/src/app/api/patients/[id]/route.ts` | Proxy |
| `frontend/src/app/api/patients/[id]/predictions/route.ts` | Proxy |
| `frontend/src/app/api/predictions/[id]/route.ts` | Proxy |
