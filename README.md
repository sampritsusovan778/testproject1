# VidyaSathi — Capacity Connect (MoES / IMD)

Institutional, bilingual (EN/HI) capacity-building, proctored assessment, and QR credential verification portal built with **Next.js 16 (App Router, TypeScript, Tailwind CSS v4)**, **Prisma 6**, and **PostgreSQL (Neon or local Docker)**.

---

## 1. Switching `DATABASE_URL` (Neon vs. Local PostgreSQL)

Prisma throws **`P1001`** when `DATABASE_URL` points to an unreachable host—for example, a placeholder host (`HOST-pooler.REGION.aws.neon.tech` / `ep-xxxx-pooler`), a paused Neon instance, or a stale shell-level `DATABASE_URL` overriding `.env`.

### Option A — Local PostgreSQL via Docker (offline dev)
1. Start PostgreSQL 16 on `localhost:5432` (database `vidyasathi`, user `postgres`, password `password`):
   ```powershell
   docker compose up -d
   ```
2. Set this in `.env`:
   ```env
   DATABASE_URL="postgresql://postgres:password@localhost:5432/vidyasathi?schema=public"
   ```
3. Push schema, seed, and start:
   ```powershell
   Remove-Item Env:DATABASE_URL -ErrorAction SilentlyContinue
   npm run db:check
   npx prisma db push
   npm run db:seed
   npm run dev
   ```

### Option B — Neon PostgreSQL (cloud)
1. Copy the template if needed:
   ```powershell
   Copy-Item .env.example .env
   ```
2. Open `.env` and paste your **real** pooled Neon connection string (must include `?sslmode=require`):
   ```env
   DATABASE_URL="postgresql://neondb_owner:<PASSWORD>@ep-xxxx-pooler.<region>.aws.neon.tech/neondb?sslmode=require"
   ```
3. Set a 64-character `SESSION_SECRET`:
   ```powershell
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```
4. Clear any stale shell override, check, push schema, seed, and start:
   ```powershell
   Remove-Item Env:DATABASE_URL -ErrorAction SilentlyContinue
   npm run db:check
   npx prisma db push
   npm run db:seed
   npm run dev
   ```

---

## 2. Health Check & Useful Scripts

- `GET /api/health` — Returns `200` when PostgreSQL is reachable or `503` with `code: "DB_UNREACHABLE"` on `P1001`/connectivity errors.
- If the database is temporarily unreachable, the public homepage (`/`) degrades gracefully with a status banner instead of crashing with HTTP `500`.
- `npm run db:check` — Secret-safe `.env` format check (never prints secrets)
- `npm run db:generate` — Regenerate Prisma Client
- `npm run db:push` — Push Prisma schema to PostgreSQL
- `npm run db:seed` — Populate demo users, courses, notices, assessments, and sample certificate
- `npm run db:reset` — **Destructive** schema reset + re-seed
- `npm run typecheck` — Run `tsc --noEmit`
- `npm run build` — Generate Prisma Client and run production Next.js build

---

## 3. Demo Accounts (After `npm run db:seed`)

| Role | Email | Password | Note |
| :--- | :--- | :--- | :--- |
| Trainer (Approved) | `trainer@imd.gov.in` | `Trainer@123` | Opens `/trainer` |
| Trainer (Pending) | `pending.trainer@imd.gov.in` | `Trainer@123` | Tests `/pending-approval` gate |
| Trainee (Approved) | `trainee@imd.gov.in` | `Trainee@123` | Opens `/trainee` (cert: `IMD-CERT-2026-8421`) |
| Admin | `admin@imd.gov.in` | `Admin@123` | Opens `/admin` |

> **Security:** Never commit `.env` or share real `DATABASE_URL` / `SESSION_SECRET` values.
