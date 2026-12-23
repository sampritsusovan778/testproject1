# Project State

- **Current Milestone:** Milestones A, B & C Complete
- **Current Branch:** `trainee` (branched from `trainer` -> `main`)
  - `main` (`200ac1f`): Milestone A — Public Landing Page & Core Shell + `/verify/[code]`
  - `trainer` (`359b33d`): Milestone B — Trainer / Faculty Studio (`/trainer`)
  - `trainee` (local HEAD): Milestone C — Portal 2: Trainee Closed-Loop LMS (`/trainee`, `/courses/[id]`, `/assessments/[id]`, `/certificates/[code]`)
- **Build Status:** `tsc --noEmit` PASS, `next build` PASS (zero errors)
- **Last Verified Checkpoint:** Milestone C Definition of Done verified live against Neon PostgreSQL `VidyaSathiNew` (pending-trainee `403` gates, zero `correctIndex` leak, raw frame `400` rejection, baseline submit `100%` + `AUTO_SUBMITTED` + `competencyUpdated: true` + Trainer integrity audit visibility + latest-attempt reset cleanup, cert API `valid: true` with `traineeCadre`, local MediaPipe model & WASM `200`, Hindi `/trainee` parity).
