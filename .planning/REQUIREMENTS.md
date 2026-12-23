# Requirements — VidyaSathi Capacity Connect

## Data & Seed Requirements
- [ ] All 14 Prisma models initialized (`User`, `TraineeProfile`, `TrainerProfile`, `Competency`, `Course`, `Module`, `TrainerLibraryResource`, `Enrollment`, `Assessment`, `Question`, `Submission`, `Certificate`, `Feedback`, `HomepageNotice`) + enums (`Role`, `ApprovalStatus`, `ModuleType`, `LibraryFormat`, `EnrollmentStatus`, `ProctoringStatus`, `NoticeCategory`).
- [ ] Idempotent `prisma/seed.ts` populating approved/pending trainers, admin, 3 trainees, 5 competencies, 3 published + 1 draft courses, static HTML deck (`public/resources/doppler-radar-briefing.html`), 4+ library assets, 6 bilingual notices (2 pinned, all 4 categories), enrollments (33%/66%/100%), certificate `IMD-CERT-2026-8421`, baseline + course-linked MCQ (5 questions), 4 submissions (`CLEAN`/`FLAGGED`/`AUTO_SUBMITTED`), 3 feedback rows with recomputed avgRating/ratingCount.

## Milestone A Requirements
- [ ] `PortalHeader.tsx` with 4px tricolor strip, dual-bar MoES/IMD masthead, EN/HI switcher (`POST /api/locale`), `/verify` shortcut, session-aware nav, and mobile drawer.
- [ ] `PortalFooter.tsx` with institutional MoES/IMD links, `/verify`, bilingual attribution, accessibility note.
- [ ] Signed `HttpOnly`, `SameSite=Lax` cookie auth (`bcryptjs`, `SESSION_SECRET`) with `Permissions-Policy: display-capture=()`.
- [ ] `/login/[role]` (`trainee`, `trainer`, `admin`) with strict `expectedRole` check + 1-click demo buttons.
- [ ] `/signup/[role]` (`trainee`, `trainer` only; `admin` rejected) creating `PENDING` accounts -> `/pending-approval`.
- [ ] `/pending-approval` with Refresh Status (`GET /api/auth/me`) and Logout.
- [ ] Clean placeholder pages for `/trainee` and `/admin`.
- [ ] `GET /api/homepage` and `src/app/page.tsx` (`force-dynamic` + parallel `Promise.all` Prisma aggregation).
- [ ] `HomepageClient.tsx` with workspace-aware CTA, 3 role entry cards, 4 live telemetry cards, filterable/pinned bilingual notice bulletin with strict safe links, featured published-only courses grid with derived module count & duration, and 4-step closed-loop story.
- [ ] `/verify`, `/verify/[code]`, and `GET /api/certificates/[code]` live DB verification.

## Milestone B Requirements
- [ ] Security guardrails on every write route: approved session + role check, owner-only mutations (or ADMIN), <=25 MB upload + extension/MIME whitelist + `READ_ONLY_FS` fallback, strict URL whitelist (`https://`, `/uploads/*`, `/resources/*.html`), baseline delete protection (`403`), single latest-attempt reset (`?resetUserId=`).
- [ ] `/api/trainer/profile` (`GET`, `PATCH`) with normalized `subjectExpertiseTags` and live feedback feed.
- [ ] `/api/courses` CRUD (`GET`, `POST`, `PATCH`, `DELETE`) with modules CRUD, publish toggle, and cohort progress roster + certificate counts.
- [ ] `/api/upload`, `/api/library` (`GET`, `POST`, `DELETE`) with 3-mode publisher and `ResourceViewerModal`.
- [ ] `/api/assessments` CRUD (`GET`, `POST`, `PATCH`, `DELETE`) with bilingual MCQ authoring, baseline protection, integrity rollups, `violationLogsJson` timeline inspector, and latest-attempt reset.
- [ ] Clean `npm run build`, TS strict check, dynamic `/` sync after `/trainer` publish, EN/HI parity, and security verification.
