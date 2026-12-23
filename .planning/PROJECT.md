# VidyaSathi — Capacity Connect

## Project Identity
- **Code / Problem Statement:** SIH PS 26075
- **Organization:** Ministry of Earth Sciences (MoES) & India Meteorological Department (IMD)
- **Workspace:** `d:\VidyaSathiNew`
- **Build Sequence:** Strict Milestone A (Public Landing Page & Core Shell + Verification) -> Milestone B (Trainer / Faculty Studio)

## Mission
Build an institutional, bilingual (EN/HI), zero-mock-data capacity-building portal for MoES & IMD personnel with:
1. Full 14-model Prisma schema backed by Neon PostgreSQL so Trainee and Admin portals plug in later without destructive migrations.
2. Authoritative government portal shell with 4px Indian tricolor identity strip, dual-bar MoES/IMD masthead, live EN/HI switching (`vs_locale`), session-aware navigation, and public QR certificate verification.
3. DB-backed Public Landing Page with live telemetry, filterable/pinned bilingual notice bulletin, featured published courses with derived module/duration metadata, and 4-step closed-loop story.
4. Approval-gated Trainer / Faculty Studio covering profile/expertise tags, live feedback-to-rating loop, bilingual course & multi-format module authoring, cohort progress roster, 25 MB upload pipeline & shared library with in-app viewer, timed proctored MCQ authoring with baseline protection, and integrity audit/attempt-reset loop.

## Explicitly Out of Scope (v1)
- Full Trainee LMS UI & MediaPipe Edge ML proctoring player (clean placeholder page at `/trainee` only)
- Full Admin Nodal Command UI (clean placeholder page at `/admin` only)
- Cloud object storage (S3/R2) for large video lectures
- Collaborative co-authoring, rubric-based subjective grading, automated cohort risk alerts

## Tech Stack
- Next.js 16 (App Router, TypeScript strict mode)
- Tailwind CSS v4 (MoES/IMD institutional navy `#0B2545`, IMD teal/blue accents, tricolor `#FF9933 / #FFFFFF / #138808`)
- Prisma ORM + Neon PostgreSQL (`src/lib/prisma.ts`)
- Signed `HttpOnly`, `SameSite=Lax` session cookie (`SESSION_SECRET`), `bcryptjs` hashing
- `Permissions-Policy: display-capture=()` security header in `next.config.ts`
- Cookie-persisted bilingual EN/HI (`vs_locale` via `POST /api/locale`, `src/lib/i18n.ts`)
