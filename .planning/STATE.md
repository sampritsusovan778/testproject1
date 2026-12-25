# Project State

- **Status:** Complete — All 3 Portals (Landing + Trainer + Trainee + Admin Nodal Command) Built & Verified
- **Current Branch:** `trainee` (ready to commit/push or merge into `main`)
- **Build & Schema:** `prisma db push` (unique `[traineeId, courseId]` certs verified 0 duplicates), `prisma generate`, `npm run db:seed`, `tsc --noEmit`, `npm run build` — **ALL PASS (0 errors across 37 routes)**
- **Interactive Briefing Decks (4/4):** `doppler-radar-briefing.html`, `cyclone-warning-briefing.html`, `nwp-verification-briefing.html`, `agromet-aviation-briefing.html`
- **Last Verified Checkpoint:** Admin RBAC (`401`/`403`), `/admin` single-mount shell (`header=1 footer=1`), self-lock (`403`), course-reassignment delete guard (`409`), AI mapping rankings, Recharts analytics payloads, Notice CMS unsafe link block (`400`), soft-revocation loop (`revoked=true -> valid=true`), owner-gated `/certificates/[code]`, and all 4 `/resources/*.html` decks (`200`).
