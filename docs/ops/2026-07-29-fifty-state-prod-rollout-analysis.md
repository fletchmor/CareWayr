# 50-State Production Rollout — DevOps/OpSec Analysis

**Date:** 2026-07-29
**Scope:** Promote the 50-state dataset + `dev` branch code to production without hurting availability.
**Method:** Live comparison of both Neon databases (prod = `.env`, dev branch = `.env.local`), `master` vs `dev` code, and the deploy topology.

---

## 1. Current State

| | Production | Dev branch |
|---|---|---|
| Neon endpoint | `ep-holy-dawn-…-pooler.c-3.us-west-2` | `ep-square-meadow-…-pooler.c-3.us-west-2` |
| DB size | 33 MB | 110 MB |
| `app.care_centers` rows | 30,457 (CA/MN/WA only) | 136,388 (52 codes: 50 states + DC + PR) |
| Serving code | `master` (status OR-chain filters) | `dev` (`WHERE is_active`) |
| PostGIS | 3.5.0 / SRID 4326 everywhere | 3.5.0 / SRID 4326 everywhere ✓ |

**User-visible facilities (the number that matters for availability):**

| State | Prod today (master rules) | Dev (is_active + geom) | Delta |
|---|---|---|---|
| CA | 13,948 | 13,948 | ✅ 0 |
| MN | 2,375 | 1,489 | 🔴 −886 (−37%) |
| WA | 2,482 | 2,491 | ✅ +9 |
| 47 states + DC | 0 | ~112,600 | ✅ all new |

## 2. Discrepancies Found (ranked by disruption risk)

### 🔴 D1 — `is_active` backfill rule deactivates ALL prod MN rows on first boot
`server/migrate.js` (`ensureSchema`, runs at every server start) backfills:
`MN/WA → facility_status = 'Active'`. That rule was written against **dev's** MN data (status `Active`). **Prod's** MN rows all carry `facility_status = 'LICENSED'` (8,571 rows). If dev code is deployed against today's prod data, the boot-time backfill sets `is_active = false` for every MN row, and since all queries now filter `WHERE is_active`, **Minnesota goes from 2,375 visible facilities to 0 the moment the deploy boots.** This is the single biggest availability landmine.
Mitigation: pre-set `is_active` in prod *before* deploying code (the backfill only touches `WHERE is_active IS NULL`, so pre-set values are never overwritten).

### 🔴 D2 — Dev's MN dataset is a regression, prod's is richer
At some point dev's MN data was replaced with a centers-only feed (1,865 rows, statuses like `Active` / `Closed as of 10/11/2025`). Prod still holds the fuller MN dataset: 8,571 rows incl. 6,195 Family Child Care + 566 Certified Child Care Centers (all `LICENSED`). Blind copy of dev→prod would cut visible MN facilities 2,375 → 1,489 (dev also has 298 *active* MN rows with `NULL geom` — invisible to the PostGIS radius search). **Keep prod's MN data; do not import dev's MN rows.**

### 🟠 D3 — Prod's `UNIQUE (facility_number, state_code)` constraint will reject the new data
Dev dropped this constraint because the HIFLD data legitimately reuses facility numbers across sites (e.g. WA `76167` = 3 distinct locations; 7 duplicate keys total, incl. one true dupe row `ENCOMPASS ECEAP, NORTH BEND ×2`). A plain `INSERT … SELECT` into prod fails mid-load. Plan: dedupe exact duplicates, then relax the constraint (e.g. replace with non-unique index, or `UNIQUE (state_code, facility_number, facility_address)`).

### 🟠 D4 — `objectid` spaces overlap but identify different rows
Prod: 1–31,254. Dev: 23,770–160,160. `objectid` is the public `/api/daycares/:id` key. Never copy dev objectids into prod — let prod's sequence assign new ids on insert (keeps existing prod ids/bookmarks/hours stable; avoids PK collisions).

### 🟠 D5 — Prod has enrichment data dev lacks
Prod: 554 rows with `facility_hours`, 338 with `place_id` (accumulated via the hours API). Dev: 337 / 85. Any truncate-and-reload strategy destroys prod enrichment. Another reason for **additive insert, not replace**.

### 🟡 D6 — Column-level drift
- Prod `state_code` is `NOT NULL DEFAULT 'CA'` — any load that forgets to set `state_code` silently mislabels rows as California. Always set it explicitly.
- Prod has unused `geom_text` column (no code references — ignore/drop later); dev has `is_active`.
- `email_address`: `text` (prod) vs `varchar` (dev) — cosmetic.
- Dev dropped indexes `idx_app_care_centers_county` and `idx_app_care_centers_status`; keep them in prod (harmless) or drop after code flip (`facility_status` no longer filtered).

### 🟡 D7 — PR rows exist in data but not in `SUPPORTED_STATES`
144 Puerto Rico rows in dev; `server/states.js` intentionally excludes PR, so geocode never routes to them. Exclude PR from the prod load (dead rows otherwise).

### 🟢 D8 — Legacy Supabase schemas in prod only
`auth.*`, `storage.*`, `realtime.*` exist in prod (Supabase-era leftovers). `auth.users` = 0 rows — empty scaffolding, no data exposure. No rollout impact; schedule cleanup separately.

### OpSec spot-checks (clean)
- `.env` / `.env.local` are gitignored and were never committed (only `.env.example` is tracked). ✓
- Prod/dev use separate Neon roles+passwords; local dev defaults to the dev branch via `server/env.js` override — prod credentials are not in the local hot path. ✓
- Rate limiting (Upstash) already in place on the API. ✓
- Note: CORS allows all Vercel preview URLs (`ec35ee9`) — acceptable for now, revisit before broader launch.

## 3. Deploy-order compatibility matrix

| Data \ Code | `master` code | `dev` code |
|---|---|---|
| **Prod data today** | ✅ current state | 🔴 MN → 0 (D1) |
| **50-state data loaded, is_active pre-set** | ✅ new rows are *inert* (geocode rejects non-CA/MN/WA; status OR-chain doesn't match `OPEN`) | ✅ target state |

**⇒ The safe order is: prepare data first (invisible under master), then flip code.** The reverse order causes an MN outage.

## 4. Rollout Plan (zero downtime)

### Phase 0 — Preconditions (no user impact)
1. Verify in the Neon console that both endpoints are branches of the same project; confirm PITR/history-retention window covers the rollout day.
2. Confirm which branch each Render service tracks (prod = `carewayr.onrender.com` on `master`; the dev service on `dev`) and the same for Vercel.
3. Take an explicit safety net: create a Neon branch of prod (`pre-50-state-backup`) **and** `pg_dump --table=app.care_centers` to local storage.
4. Use the **direct (non-pooler) endpoint** for all load/DDL work (the app's `-pooler` URL is PgBouncer; keep bulk work off it).

### Phase 1 — Stage & validate in prod (invisible)
5. Create `app.care_centers_staging` in prod; copy from dev the **48 new states + DC only** — `WHERE state_code NOT IN ('CA','MN','WA','PR') AND is_active` (~112.9k rows; ~15 MB via `pg_dump`/`\copy`).
6. Dedupe exact duplicates in staging (D3); validate: row counts per state, `ST_SRID(geom)=4326`, no `NULL geom` actives, no `state_code` anomalies.

### Phase 2 — Prepare prod table (still invisible under master)
7. Add `is_active` to prod and backfill with the **corrected, parity-preserving rule** (this supersedes migration 003's MN line):
   ```sql
   ALTER TABLE app.care_centers ADD COLUMN IF NOT EXISTS is_active boolean;
   UPDATE app.care_centers SET is_active = CASE
     WHEN state_code = 'CA' THEN facility_status = 'LICENSED'
     WHEN state_code = 'MN' THEN facility_status = 'LICENSED'
       AND facility_type IN ('Child Care Center','Certified Child Care Center')
     WHEN state_code = 'WA' THEN facility_status = 'Active'
     ELSE facility_status = 'OPEN' END;
   CREATE INDEX IF NOT EXISTS idx_app_care_centers_is_active ON app.care_centers (is_active);
   ```
   MN visible stays exactly 2,375 — byte-for-byte parity with today. (Product decision for later, not rollout day: whether to surface MN Family Child Care, +6,195 facilities.)
8. Relax the unique constraint (D3):
   `ALTER TABLE app.care_centers DROP CONSTRAINT care_centers_facility_number_state_code_key;`
   `CREATE INDEX idx_app_care_centers_facnum_state ON app.care_centers (facility_number, state_code);`
9. **Also update `server/migrate.js` + `database/migrations/003` on the `dev` branch to the corrected MN rule** — otherwise ensureSchema re-poisons any future MN rows whose `is_active` is NULL.

### Phase 3 — Load (single transaction, still invisible)
10. `INSERT INTO app.care_centers (…explicit column list incl. state_code, is_active…) SELECT … FROM app.care_centers_staging;` — omit `objectid` so prod's sequence assigns fresh ids (D4). One transaction; instant rollback if anything trips.
11. `ANALYZE app.care_centers;` then sanity queries: total ≈ 143k, per-state visible counts, a spot radius search in a new state via SQL.

### Phase 4 — Code flip (the only user-facing change)
12. Merge `dev` → `master` (Fletcher commits/merges). Render prod auto-deploys; `ensureSchema` backfill updates **0 rows** (everything pre-set). Backend deploys **before** frontend — old frontend + new backend is fully compatible; the reverse is not (new frontend expects 50-state geocode).
13. Vercel prod frontend deploys from the same merge (verify VITE_API_URL still targets prod Render).
14. Smoke test: geocode + search in TX/NY/FL, MN parity check (same result count as pre-deploy for a fixed query), CA/WA spot checks, commute mode, `/api/health` total count.

### Phase 5 — Rollback levers (in order of blast radius)
- **Code:** Render "Rollback to previous deploy" (instant; new-state rows become inert again — data needs no touch). Vercel: promote previous deployment.
- **Data only:** `DELETE FROM app.care_centers WHERE state_code NOT IN ('CA','MN','WA');` (new rows are cleanly identifiable by state).
- **Nuclear:** Neon PITR / restore from `pre-50-state-backup` branch.

### Phase 6 — Post-launch watch (first 48h)
- Render logs + memory/CPU; Neon compute autoscale + connection count (pooler headroom); p95 on `/api/daycares` (4.7× rows, but GiST + `state_code` btree + `is_active` indexes all exist in the plan — verified present in both DBs).
- Upstash rate-limit hit rates (new-state traffic).
- **External dependency ceilings — the real scaling risks, not the DB:** OSRM demo server (`router.project-osrm.org`) and `routing.openstreetmap.de` are explicitly not for production load; a 50-state launch multiplies route/commute traffic. Have a Mapbox/self-hosted-OSRM migration queued. Google Geocoding quota/billing alerts; NewsAPI quota.
- Keep the Neon backup branch ≥ 1 week, then delete (branches accrue storage cost).

## 5. Open items to confirm (couldn't verify from local machine)
1. Neon console: dev endpoint is a branch of the prod project (assumed from data lineage — backup table matches prod CA exactly).
2. Render dashboard: branch mapping per service; instance size headroom for launch traffic.
3. Product call on MN Family Child Care visibility (D2/Phase 2 note).
4. Whether the landing-page "all 50 states" copy on `dev` is gated on anything else before merge.
