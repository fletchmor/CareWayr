# 50-State Rollout — Runbook & Status

**Date:** 2026-07-29 · Companion to `2026-07-29-fifty-state-prod-rollout-analysis.md`

## ✅ Completed (database side — done, verified, live-safe)

| # | Step | Result |
|---|---|---|
| 1 | Corrected MN `is_active` rule in `server/migrate.js` + `database/migrations/003-add-is-active.sql` (MN → `LICENSED` + center types, matching prod's MN dataset) | code on `dev`, uncommitted |
| 2 | Backup: `pg_dump --schema=app` of prod → `database/backups/prod-app-schema-pre50state-20260729.dump` (2.6 MB, restore-verified, gitignored). Neon PITR also available. | ✔ |
| 3 | Exported 48 states + DC from dev branch (active, geom NOT NULL, PR excluded): **112,479 rows** | ✔ |
| 4 | Staged into prod `app.care_centers_staging`; validated: SRID 4326 ✓, 0 dup keys, 0 collisions with prod's `UNIQUE(facility_number,state_code)` (constraint **kept**), per-state counts identical to source | ✔ |
| 5 | Added `is_active` to prod + backfilled with corrected rule, in a transaction with a hard parity assertion. Visible counts: **CA 13,948 / MN 2,375 / WA 2,482** — exact parity with master's rules | ✔ committed |
| 6 | Inserted 112,479 staged rows (fresh sequence `objectid`s 31,255–143,733, `is_active=true`), count-asserted **142,936** total, `ANALYZE` run | ✔ committed |
| 7 | Post-load verification: TX radius search 172 rows / 88 ms via indexes; **0 new rows match master's filters** (site behavior unchanged); live API healthy; CA search normal | ✔ |

**Recorded baseline for post-deploy parity:** MN search, Minneapolis (44.9778, −93.2650), radius 3 mi → **153 results** via live API (master) and via SQL under the new `is_active` rule. Must still be 153 after deploy.

## ▶ Remaining steps (Fletcher — git/deploy)

1. **Review & commit the pending changes on `dev`:**
   - `server/migrate.js`, `database/migrations/003-add-is-active.sql` (corrected MN rule — REQUIRED before merge; the old rule would deactivate all prod MN rows at boot)
   - `.gitignore` (adds `database/backups/`)
   - `docs/ops/*.md` (analysis + this runbook)
2. **Merge `dev` → `master` and push.** Backend must go live before (or with) the frontend:
   - Render (`carewayr.onrender.com`) auto-deploys `master` → watch the deploy until **Live**. Boot runs `ensureSchema`; it will backfill **0 rows** (everything pre-set).
   - Vercel prod also builds from `master` and will likely finish first. That window is benign: existing CA/MN/WA users are unaffected; a user searching a new state during those ~2–5 min gets the polite "unsupported state" geocode message from the old backend. If you want zero window, pause Vercel auto-deploy, let Render finish, then deploy Vercel.
3. **Smoke tests** (or ask Claude to run them once deployed):
   ```bash
   curl -s "https://carewayr.onrender.com/api/health"        # totalCenters: 142936
   # MN parity — MUST equal 153:
   curl -s "https://carewayr.onrender.com/api/daycares?lat=44.9778&lng=-93.2650&radius=3&limit=500&state=MN" | python3 -c "import json,sys;print(len(json.load(sys.stdin)))"
   # New states return results:
   curl -s "https://carewayr.onrender.com/api/daycares?lat=30.2672&lng=-97.7431&radius=5&limit=5&state=TX" | head -c 400   # Austin
   curl -s "https://carewayr.onrender.com/api/daycares?lat=40.7128&lng=-74.0060&radius=3&limit=5&state=NY" | head -c 400   # NYC
   # Geocode accepts a new state:
   curl -s "https://carewayr.onrender.com/api/geocode?address=Austin,%20TX"
   ```
   In the browser: search Austin TX end-to-end (map pins, detail panel — no CCLD section, amber banner shown), one CA search (CCLD reports still load), one commute-mode search.
4. **Cleanup (after 24–48 h of healthy operation):**
   - `DROP TABLE app.care_centers_staging;` (prod)
   - Keep `database/backups/*.dump` ≥ 1 week
   - Optional later: drop unused prod columns/indexes (`geom_text`, `idx_app_care_centers_status`), delete Supabase legacy schemas (`auth`, `storage`, `realtime` — all empty)

## ⏪ Rollback levers (in escalation order)

1. **Code:** Render → Rollback to previous deploy (instant; the 112k new rows become inert again — no data touch needed). Vercel → promote previous deployment.
2. **Data:** `DELETE FROM app.care_centers WHERE state_code NOT IN ('CA','MN','WA');` and optionally `ALTER TABLE app.care_centers DROP COLUMN is_active;` (master code never reads it, so even leaving it is safe).
3. **Nuclear:** restore `database/backups/prod-app-schema-pre50state-20260729.dump` via `pg_restore`, or Neon PITR to before 2026-07-29 22:40 PT.

## 👀 First-48-hours watch

- Render: memory/CPU, error rate in logs. Neon: compute autoscale, connection count.
- p95 latency on `/api/daycares` (4.7× rows; spot-checked at 88 ms for a dense metro).
- Upstash rate-limit hit rates.
- **External ceilings (the real scaling risk):** OSRM demo server + `routing.openstreetmap.de` are not for production load — 50-state traffic multiplies usage; prioritize the Mapbox/self-hosted-OSRM migration. Google Geocoding quota/billing alerts; NewsAPI quota.

## Product decision queued (not rollout-blocking)

Prod MN holds 6,195 licensed **Family Child Care** facilities that stay hidden (parity). Surfacing them later = flip their `is_active` + decide type-chip UX (`TYPED_STATES` in App.tsx).
