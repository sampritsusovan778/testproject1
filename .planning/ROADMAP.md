# Roadmap — VidyaSathi Capacity Connect

## Milestone A — Public Landing Page & Core Shell (Verify FIRST)
- **Phase 1: Foundation, 14-Model Schema, Seed & Auth Gateway**
  - Scaffold Next.js 16 (App Router, TS strict), Tailwind v4, Prisma + Neon PostgreSQL
  - Implement all 14 Prisma models, push schema, run idempotent seed + static HTML deck
  - Signed HttpOnly session auth, `POST /api/locale`, `i18n.ts`, security headers
  - `/login/[role]`, `/signup/[role]`, `/pending-approval`, `/trainee` & `/admin` placeholders
  - `PortalHeader.tsx` & `PortalFooter.tsx`
- **Phase 2: Public Landing Page & QR Verification**
  - `GET /api/homepage` & `src/app/page.tsx` (`force-dynamic`, `Promise.all`)
  - `HomepageClient.tsx` (Hero, Role Entry, Live Telemetry, Notice Bulletin, Featured Published Courses, 4-Step Story)
  - `/verify`, `/verify/[code]`, `GET /api/certificates/[code]`
  - **STOP & VERIFY CHECKPOINT:** Verify live Neon telemetry, EN/HI toggle, notice filtering, pinned sorting, safe links, published-only courses, session-aware header/CTA, and `/verify/IMD-CERT-2026-8421`

## Milestone B — Trainer / Faculty Studio
- **Phase 3: Trainer Profile, Feedback Loop & Course/Module Builder**
- **Phase 4: 25 MB Upload Pipeline, Shared Library & In-App Preview**
- **Phase 5: Timed Proctored MCQ Builder & Integrity Audit/Reset**
- **Phase 6: End-to-End Hardening & Verification**
