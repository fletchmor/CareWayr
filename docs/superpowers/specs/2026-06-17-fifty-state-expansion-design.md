# 50-State Expansion — Design

**Date:** 2026-06-17
**Status:** Approved for planning

## Summary

CareWayr currently supports three states (CA, MN, WA) with per-state rules
hardcoded across the backend queries and the frontend. The dev database now
holds licensed childcare data for all 50 states + DC (and some out-of-scope
rows). This project generalizes the platform to serve all 50 states + DC as a
serious nationwide product, without regressing the existing three states.

The central change is to **normalize the "active facility" rule into a single
`is_active` column at import time**, so every query collapses to
`WHERE is_active` instead of a per-state status OR-chain. Facility-type
filtering is **deferred** for the new states with **graceful degradation** so
that requesting a care type never silently returns zero results.

## Goals

- Serve active/licensed childcare centers for all 50 states + DC on the map,
  list, and detail views.
- No regression for CA, MN, or WA (same centers, same type chips, same CA
  inspection reports).
- A clean, scalable model where adding a 51st jurisdiction is a data concern,
  not a code change.
- Safe production rollout with explicit migration/deploy/data sequencing.

## Non-Goals (documented future work)

- Normalizing `facility_type` into a shared `care_category` taxonomy and
  rendering per-type chips nationwide (the type-filter fast-follow).
- Inspection/complaint report sources for non-CA states (no equivalent public
  API today).
- Loading the 50-state dataset into the production database (a data-ops step
  owned by the data pipeline; this project makes the code ready for it).
- Puerto Rico and other US territories.

## Data Findings (dev branch, 2026-06-17)

The dev `app.care_centers` table differs from prod: it had no `state_code`
column (state lives in `facility_state` as clean 2-letter codes) and is missing
`geom_text`. After backfilling `state_code` from `facility_state`:

- **136,391 rows**, **55 distinct `state_code` values** = 50 states + DC + PR +
  **3 junk rows** whose `state_code` is actually a zip code (`90292`, `95351`,
  `96130`) and whose `facility_status` is a date.
- **Status conventions — only 3 states have non-active records:**
  - **CA** (5 statuses): active = `LICENSED`; others `CLOSED`, `PENDING`,
    `INACTIVE`, `ON PROBATION`.
  - **MN** (61 statuses): active = `Active`; closed/pending/revoked use
    **date-stamped free text** (`Closed as of 10/11/2025`, `Pending Reopening
    as of …`, `Revoked as of …`) — effectively unbounded distinct strings.
  - **WA** (2 statuses): active = `Active`.
  - **All other 46 states + DC**: a single status `OPEN` — every row is active,
    no filtering required.
- **Facility types** are state-specific but small: ~20 states have a single
  distinct type; only a handful exceed 5 (UT 11, NV 9, NY 8, GA 7, TX 6).
  ~150 distinct type strings total across all states.
- **WA has duplicate facility numbers** (some appear 2–3×), so prod's UNIQUE
  `(facility_number, state_code)` index cannot be built on the dev data as-is.

## Decisions

1. **Status model — normalize at import.** Add an `is_active boolean` column,
   backfilled via a `CASE`. Queries filter `WHERE is_active`. (Chosen over a
   per-state config map or a minimal SQL OR-chain extension.)
2. **Scope — 50 states + DC.** Exclude Puerto Rico (144 rows) and the 3 junk
   rows.
3. **Type filtering — defer with graceful degradation.** Keep CA/MN/WA type
   chips and care-type filtering exactly as today; for the 47 new states, the
   care-type selection must NOT filter results to zero — show all active
   centers and render no per-type chips.

## Architecture

### 1. Data layer

**New column + backfill** (`database/migrations/003-add-is-active.sql`,
idempotent, run on dev then prod):

```sql
ALTER TABLE app.care_centers ADD COLUMN IF NOT EXISTS is_active boolean;

UPDATE app.care_centers
SET is_active = CASE
  WHEN state_code = 'CA'         THEN facility_status = 'LICENSED'
  WHEN state_code IN ('MN','WA') THEN facility_status = 'Active'
  ELSE facility_status = 'OPEN'
END;

CREATE INDEX IF NOT EXISTS idx_app_care_centers_is_active
  ON app.care_centers (is_active);
```

- The 3 junk rows and MN's date-statuses fall to `is_active = false`.
- **Junk cleanup (optional, separate statement):** hard-delete the 3 rows whose
  `state_code` is a zip code. Not required for correctness (they're never valid
  query params), but tidy.
- **Import script** updated to compute `is_active` on every future load, so the
  rule has a single owner going forward. (Identify the script under `scripts/`
  or `database/` during implementation; if no programmatic importer exists, the
  migration's `CASE` is the canonical definition to replicate.)
- **WA dedup** is logged as a data-quality follow-up; the query-time
  `DISTINCT ON` already prevents duplicate display, so it does not block launch
  and the UNIQUE index stays deferred.

### 2. Supported-states source of truth

**New `server/states.js`** exports:
- `SUPPORTED_STATES` — a `Set` of the 51 codes (50 states + `DC`).
- `STATE_NAMES` — `{ CA: 'California', … }` for all 51.
- `isSupported(code)` helper.

This replaces the scattered `VALID_STATES` sets in `commute.js` and the
3-state arrays in `geocode.js`. The frontend keeps its own small `STATE_NAMES`
constant (expanded to 51) since the server (ESM) and frontend (TS/Vite) don't
share a module; both are low-churn.

### 3. Backend routes

- **`daycares.js`** (`/api/daycares`, `/api/daycares/:id`, `/hours`):
  - Replace the status/type OR-chains
    ([daycares.js:53-61](../../../server/routes/daycares.js#L53-L61)) with
    `WHERE is_active AND state_code = $X`.
  - Validate `state` against `SUPPORTED_STATES`; default `CA`.
  - Remove the `state === 'MN' ? 'MN' : …` ternaries
    ([daycares.js:97](../../../server/routes/daycares.js#L97),
    [164](../../../server/routes/daycares.js#L164),
    [177](../../../server/routes/daycares.js#L177)) → use the validated code.
  - Drop the broad `facility_type IN (...)` constraint for general search.
- **`commute.js`**: same status change; swap the local `VALID_STATES`
  ([commute.js:25](../../../server/routes/commute.js#L25)) for the shared set.
- **`geocode.js`**: delete the per-state fan-out
  ([geocode.js:42-47](../../../server/routes/geocode.js#L42-L47),
  [114-119](../../../server/routes/geocode.js#L114-L119)). Use a single
  US-scoped Google query (`components: country:US`); resolve
  `administrative_area_level_1` → code; accept if in `SUPPORTED_STATES`, else
  reject with nationwide copy ("This location is outside the United States" /
  "outside our supported areas"). Update suggest + geocode + reverse-geocode
  paths.
- **Cache key version bump**: `daycares:v2:` → `daycares:v3:`
  ([daycares.js:20](../../../server/routes/daycares.js#L20)) and any commute
  cache, so changed query semantics don't serve stale 3-state results.
- **`facilities.js`** (CCLD reports): unchanged — CA-only.
- **`places.js`**: `state` param passes through any validated code.

### 4. Frontend

- **`App.tsx`**:
  - Render type chips only when the location's state ∈ {CA, MN, WA}; hide for
    the other states ([App.tsx:799](../../../src/app/App.tsx#L799)).
  - **Graceful degradation:** apply `CARE_TYPE_TO_FACILITY_TYPES`
    ([App.tsx:76-85](../../../src/app/App.tsx#L76-L85)) only when state ∈
    {CA, MN, WA}; otherwise do not constrain results by facility type (show all
    active centers in range).
  - Inspection-disclaimer banner: show for **any non-CA** state, not just MN/WA
    ([App.tsx:888-892](../../../src/app/App.tsx#L888-L892)). Generalize the
    state-name text via the expanded `STATE_NAMES`.
- **`needs-form.tsx`**: nationwide placeholder
  ([needs-form.tsx:504](../../../src/app/pages/needs-form.tsx#L504)) and error
  copy ([695](../../../src/app/pages/needs-form.tsx#L695),
  [702](../../../src/app/pages/needs-form.tsx#L702)) — remove "California and
  Minnesota" phrasing.
- **`daycare-detail.tsx`**: expand `STATE_NAMES`
  ([daycare-detail.tsx:304](../../../src/app/components/daycare-detail.tsx#L304))
  to all 51; reports stay CA-gated
  ([568](../../../src/app/components/daycare-detail.tsx#L568)).
- **`landing-page.tsx`** + any stray copy: "California or Minnesota" → "all 50
  states" ([landing-page.tsx:411](../../../src/app/pages/landing-page.tsx#L411)).

## Production Rollout & Sequencing

The new code has a hard dependency on the `is_active` column. The migration is
additive and non-breaking on its own, but deploying the code before the column
exists in prod causes `column "is_active" does not exist` errors on every
query. Required order:

1. **Run the migration on prod first** — `ADD COLUMN` + backfill + index. Safe,
   additive, seconds on a ~30k-row table. After backfill, prod's CA/MN/WA data
   behaves identically to today.
2. **Deploy the code** (Render server + Vercel frontend).
3. **Load the 50-state dataset into prod** when ready. Until then prod simply
   continues to show the 3 states it has — no breakage.
4. **Copy timing:** the "all 50 states" frontend copy should land with (or
   gated until) the prod data load, so users in not-yet-loaded states don't see
   "all 50 states" then zero results. Options: land copy changes last, or
   feature-flag the nationwide wording.

## Verification

- **API:** sample new states (TX, NY, GA) return active centers via
  `/api/daycares`; nationwide addresses geocode and validate; commute search
  works for a new state.
- **Graceful degradation:** a "daycare" care-type search in TX returns results
  (not zero).
- **CA/MN/WA regression:** same centers returned; type chips still render; CA
  inspection reports still load; MN/WA non-CA banner still shows.
- **Geocode regression:** CA/MN/WA city/zip/address inputs still resolve
  correctly after fan-out removal.
- **Manual:** run the app (server + Vite) and confirm map/list/detail across a
  few states before declaring done.

## Risks & Mitigations

- **Deploy-before-migrate → prod outage.** Mitigation: the sequencing section
  above; treat the migration as a release prerequisite.
- **Stale Redis cache serving old 3-state semantics.** Mitigation: cache key
  version bump.
- **Geocode fan-out removal changes resolution for ambiguous CA/MN/WA inputs.**
  Mitigation: explicit geocode regression checks.
- **WA duplicate facility numbers.** Mitigation: rely on existing query-time
  `DISTINCT ON`; defer dedup + UNIQUE index to a data-quality follow-up.
