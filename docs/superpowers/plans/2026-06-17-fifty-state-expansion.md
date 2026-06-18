# 50-State Expansion Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Generalize CareWayr from 3 states (CA/MN/WA) to all 50 states + DC by normalizing the "active facility" rule into an `is_active` column and removing hardcoded per-state logic from the backend, frontend, and geocoder.

**Architecture:** Add a backfilled `is_active boolean` column so every center query becomes `WHERE is_active AND state_code = $X`. Centralize the supported-state list in a shared `server/states.js`. Replace the geocoder's 3-state fan-out with a single US-scoped Google query validated against the 51-code allowlist. Defer facility-type filtering for new states with graceful degradation (never filter a non-CA/MN/WA result set to zero).

**Tech Stack:** Express 5 (ESM), PostgreSQL + PostGIS (Neon), React + TypeScript + Vite, Redis (Upstash), Google Geocoding/Places APIs.

**Spec:** [docs/superpowers/specs/2026-06-17-fifty-state-expansion-design.md](../specs/2026-06-17-fifty-state-expansion-design.md)

---

## Project Conventions (read before starting)

- **Git:** Per `CLAUDE.md`, **never run `git add` or `git commit`.** Fletcher commits. Each task ends with a "Stage for commit" step that lists files + a suggested message, but does NOT execute git. Leave the working tree changed and ready.
- **No unit-test harness exists** (only Playwright as a devDep, no test files). Verification in this plan uses real `psql` and `curl` checks against the dev database and a running server — this matches the codebase. Do not introduce Jest/Vitest (out of scope).
- **Local verification prerequisite:** The local server reads `DATABASE_URL`. To verify 50-state behavior, point `DATABASE_URL` (in `.env.local`, used by `npm run server`) at the **Neon dev branch** that contains the 50-state data and has the migration applied. The default prod Neon DB only has CA/MN/WA, so it can only verify regression, not new states.

## File Structure

- **Create** `database/migrations/003-add-is-active.sql` — the `is_active` column, backfill, index, junk cleanup.
- **Create** `server/states.js` — single source of truth for supported state codes + names.
- **Modify** `server/routes/daycares.js` — `is_active` query, state validation, cache bump.
- **Modify** `server/routes/commute.js` — `is_active` query, shared state set.
- **Rewrite** `server/routes/geocode.js` — nationwide single-query geocoding.
- **Modify** `src/app/App.tsx` — graceful type-filter degradation, chip gating, non-CA banner.
- **Modify** `src/app/pages/needs-form.tsx` — nationwide copy.
- **Modify** `src/app/pages/landing-page.tsx` — nationwide copy.
- **Modify** `src/app/components/daycare-detail.tsx` — expand `STATE_NAMES`.

---

## Task 1: Database migration (dev branch)

**Files:**
- Create: `database/migrations/003-add-is-active.sql`

- [ ] **Step 1: Write the migration file**

Create `database/migrations/003-add-is-active.sql`:

```sql
-- 003-add-is-active.sql
-- 50-state expansion: normalize the "active facility" rule into a single column.
-- Idempotent and additive. Run on dev branch first, then prod (see plan Task 10).

-- 1. Add the column (metadata-only, instant)
ALTER TABLE app.care_centers ADD COLUMN IF NOT EXISTS is_active boolean;

-- 2. Backfill the active rule:
--    CA     -> LICENSED
--    MN, WA -> Active
--    every other state -> OPEN (the only status those states carry)
--    MN's date-stamped statuses and the 3 junk rows fall to false.
UPDATE app.care_centers
SET is_active = CASE
  WHEN state_code = 'CA'         THEN facility_status = 'LICENSED'
  WHEN state_code IN ('MN','WA') THEN facility_status = 'Active'
  ELSE facility_status = 'OPEN'
END;

-- 3. Index for the new filter
CREATE INDEX IF NOT EXISTS idx_app_care_centers_is_active
  ON app.care_centers (is_active);

-- 4. Optional cleanup: remove the 3 junk rows whose state_code is a zip code.
DELETE FROM app.care_centers
WHERE state_code NOT IN (
  'AL','AK','AZ','AR','CA','CO','CT','DE','DC','FL','GA','HI','ID','IL','IN',
  'IA','KS','KY','LA','ME','MD','MA','MI','MN','MS','MO','MT','NE','NV','NH',
  'NJ','NM','NY','NC','ND','OH','OK','OR','PA','RI','SC','SD','TN','TX','UT',
  'VT','VA','WA','WV','WI','WY','PR'
);
```

- [ ] **Step 2: Apply it to the dev branch**

Run (substitute the Neon dev-branch connection string for `$DEV_DB`):

```bash
psql "$DEV_DB" -f database/migrations/003-add-is-active.sql
```

Expected: `ALTER TABLE`, `UPDATE 136388` (≈, minus junk), `CREATE INDEX`, `DELETE 3`.

- [ ] **Step 3: Verify the backfill is correct**

Run:

```bash
psql "$DEV_DB" -c "
SELECT state_code,
       COUNT(*) FILTER (WHERE is_active) AS active,
       COUNT(*) FILTER (WHERE NOT is_active) AS inactive
FROM app.care_centers
WHERE state_code IN ('CA','MN','WA','TX','GA','NY')
GROUP BY state_code ORDER BY state_code;"
```

Expected: CA active ≈ 13948; MN active ≈ 1787; WA active > 0; TX/GA/NY active = their full counts (9222 / 8072 / 7498), inactive = 0.

Run (confirm junk gone and PR still present but out of allowlist scope):

```bash
psql "$DEV_DB" -c "SELECT COUNT(DISTINCT state_code) FROM app.care_centers;"
```

Expected: `52` (51 supported + PR; the 3 junk codes removed).

- [ ] **Step 4: Stage for commit**

Stage `database/migrations/003-add-is-active.sql`.
Suggested message: `feat(db): add is_active column + backfill for 50-state support`
(Do not run git — Fletcher commits.)

---

## Task 2: Shared supported-states module

**Files:**
- Create: `server/states.js`

- [ ] **Step 1: Create the module**

Create `server/states.js`:

```js
// Single source of truth for the jurisdictions CareWayr supports: 50 states + DC.
// (Puerto Rico exists in the data but is intentionally out of scope.)

export const STATE_NAMES = {
  AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California',
  CO: 'Colorado', CT: 'Connecticut', DE: 'Delaware', DC: 'District of Columbia',
  FL: 'Florida', GA: 'Georgia', HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois',
  IN: 'Indiana', IA: 'Iowa', KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana',
  ME: 'Maine', MD: 'Maryland', MA: 'Massachusetts', MI: 'Michigan',
  MN: 'Minnesota', MS: 'Mississippi', MO: 'Missouri', MT: 'Montana',
  NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire', NJ: 'New Jersey',
  NM: 'New Mexico', NY: 'New York', NC: 'North Carolina', ND: 'North Dakota',
  OH: 'Ohio', OK: 'Oklahoma', OR: 'Oregon', PA: 'Pennsylvania',
  RI: 'Rhode Island', SC: 'South Carolina', SD: 'South Dakota',
  TN: 'Tennessee', TX: 'Texas', UT: 'Utah', VT: 'Vermont', VA: 'Virginia',
  WA: 'Washington', WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming',
};

export const SUPPORTED_STATES = new Set(Object.keys(STATE_NAMES));

// Reverse map: full state name (Google's administrative_area_level_1 long_name) -> code
export const NAME_TO_CODE = Object.fromEntries(
  Object.entries(STATE_NAMES).map(([code, name]) => [name, code])
);

// Normalize + validate a state query param. Returns an uppercase code or null.
export function normalizeState(raw) {
  if (!raw) return null;
  const code = String(raw).trim().toUpperCase();
  return SUPPORTED_STATES.has(code) ? code : null;
}
```

- [ ] **Step 2: Verify it loads**

Run:

```bash
node -e "import('./server/states.js').then(m => console.log(m.SUPPORTED_STATES.size, m.normalizeState('tx'), m.NAME_TO_CODE['Texas']))"
```

Expected: `51 TX TX`

- [ ] **Step 3: Stage for commit**

Stage `server/states.js`.
Suggested message: `feat(server): add shared supported-states module`

---

## Task 3: Generalize `/api/daycares`

**Files:**
- Modify: `server/routes/daycares.js`

- [ ] **Step 1: Import the shared module**

At the top of `server/routes/daycares.js`, below the existing `import redis from '../redis.js';`, add:

```js
import { normalizeState } from '../states.js';
```

- [ ] **Step 2: Validate state + bump cache key in the search handler**

In `/api/daycares`, replace the destructure + cache key block (currently
`const { lat, lng, radius = 10, limit = 5000, state = 'CA' } = req.query;` through
the `const cacheKey = ...:v2:...` line) with:

```js
      const { lat, lng, radius = 10, limit = 5000 } = req.query;
      const stateCode = normalizeState(req.query.state) ?? 'CA';

      if (!lat || !lng) {
        return res.status(400).json({ error: 'lat and lng are required' });
      }

      const safeRadius = Math.min(Math.abs(parseFloat(radius) || 10), 50);
      const safeLimit = Math.min(Math.abs(parseInt(limit) || 5000), 5000);

      const rLat = parseFloat(parseFloat(lat).toFixed(3));
      const rLng = parseFloat(parseFloat(lng).toFixed(3));
      const cacheKey = `daycares:v3:${rLat}:${rLng}:${safeRadius}:${stateCode}`;
```

- [ ] **Step 3: Replace the WHERE clause**

In the same query, replace the per-state OR-chains:

```sql
          WHERE geom IS NOT NULL
            AND state_code = $5
            AND (
              (state_code IN ('CA', 'MN') AND facility_status = 'LICENSED') OR
              (state_code = 'WA' AND facility_status = 'Active')
            )
            AND (
              state_code = 'CA' OR
              (state_code = 'MN' AND facility_type IN ('Child Care Center', 'Certified Child Care Center')) OR
              state_code = 'WA'
            )
            AND ST_DWithin(
```

with:

```sql
          WHERE geom IS NOT NULL
            AND state_code = $5
            AND is_active
            AND ST_DWithin(
```

- [ ] **Step 4: Use the validated code in the query params and result mapping**

In `pool.query(query, [...])`, change the 5th param from `state.toUpperCase()` to `stateCode`.
In the `.map(row => ...)` return object, change `stateCode: state === 'MN' ? 'MN' : state === 'WA' ? 'WA' : 'CA',` to `stateCode,`.

- [ ] **Step 5: Update the `/:id` and `/:id/hours` handlers**

In `/api/daycares/:id`: replace `const { state = 'CA' } = req.query;` with
`const stateCode = normalizeState(req.query.state) ?? 'CA';` and change the response
`stateCode: state === 'MN' ? ... : 'CA',` to `stateCode,`.

In `/api/daycares/:id/hours`: replace
`const { state = 'CA' } = req.query; const stateAbbr = state === 'MN' ? 'MN' : state === 'WA' ? 'WA' : 'CA';`
with `const stateAbbr = normalizeState(req.query.state) ?? 'CA';` (the rest of the
handler already uses `stateAbbr`).

- [ ] **Step 6: Restart the server and verify a new state returns results**

Run (server on port 3001, `DATABASE_URL` pointed at the dev branch):

```bash
npm run server &  # then in another shell:
curl -s "http://localhost:3001/api/daycares?lat=30.2672&lng=-97.7431&radius=10&state=TX&limit=5" | head -c 400
```

Expected: a JSON array of Texas centers, each with `"stateCode":"TX"` and `"status":"OPEN"`.

- [ ] **Step 7: Verify CA regression**

Run:

```bash
curl -s "http://localhost:3001/api/daycares?lat=37.6819&lng=-121.7680&radius=10&state=CA&limit=5" | head -c 400
```

Expected: CA centers with `"stateCode":"CA"` (Livermore area), same as before.

Also confirm an unsupported param defaults safely:

```bash
curl -s "http://localhost:3001/api/daycares?lat=30.2672&lng=-97.7431&radius=10&state=ZZ&limit=1" | head -c 120
```

Expected: results for `CA` (the default) — no 500.

- [ ] **Step 8: Stage for commit**

Stage `server/routes/daycares.js`.
Suggested message: `feat(api): query centers by is_active across all states`

---

## Task 4: Generalize `/api/daycares/commute`

**Files:**
- Modify: `server/routes/commute.js`

- [ ] **Step 1: Replace the local VALID_STATES with the shared set**

At the top of `server/routes/commute.js`, add this import (the file currently has no
imports — add it as the first line):

```js
import { normalizeState } from '../states.js';
```

Then remove the line `const VALID_STATES = new Set(['CA', 'MN', 'WA']);`.

- [ ] **Step 2: Replace the state validation block**

Replace:

```js
    const stateCode = (state || 'CA').toUpperCase();
    if (!VALID_STATES.has(stateCode)) {
      return res.status(400).json({ error: 'Invalid state' });
    }
```

with:

```js
    const stateCode = normalizeState(state);
    if (!stateCode) {
      return res.status(400).json({ error: 'Invalid state' });
    }
```

(Leave the `const { ..., state = 'CA' } = req.query;` destructure as-is; `normalizeState`
handles the default/validation. A missing state now 400s, which is correct for commute —
it always passes an explicit state.)

- [ ] **Step 3: Replace the WHERE clause**

Replace the per-state OR-chains (the block identical to daycares.js, lines ~113-121):

```sql
            AND state_code = $4
            AND (
              (state_code IN ('CA', 'MN') AND facility_status = 'LICENSED') OR
              (state_code = 'WA' AND facility_status = 'Active')
            )
            AND (
              state_code = 'CA' OR
              (state_code = 'MN' AND facility_type IN ('Child Care Center', 'Certified Child Care Center')) OR
              state_code = 'WA'
            )
            AND ST_DWithin(
```

with:

```sql
            AND state_code = $4
            AND is_active
            AND ST_DWithin(
```

- [ ] **Step 4: Use the validated code in result mapping**

In the `.map(row => ({...}))`, change
`stateCode: stateCode === 'MN' ? 'MN' : stateCode === 'WA' ? 'WA' : 'CA',`
to `stateCode,`.

- [ ] **Step 5: Restart and verify a commute search in a new state**

Run (two points within Austin, TX):

```bash
curl -s "http://localhost:3001/api/daycares/commute?lat1=30.2672&lng1=-97.7431&lat2=30.4&lng2=-97.7&state=TX" | head -c 300
```

Expected: `{"daycares":[...],"routePolyline":"..."}` with TX centers.

- [ ] **Step 6: Stage for commit**

Stage `server/routes/commute.js`.
Suggested message: `feat(api): commute corridor search by is_active across all states`

---

## Task 5: Nationwide geocoding

**Files:**
- Rewrite: `server/routes/geocode.js`

- [ ] **Step 1: Replace the file contents**

Replace the entirety of `server/routes/geocode.js` with:

```js
import redis from '../redis.js';
import { SUPPORTED_STATES, NAME_TO_CODE } from '../states.js';

const GEOCODE_URL = 'https://maps.googleapis.com/maps/api/geocode/json';

function stateCodeFromComponents(components = []) {
  const c = components.find(c => c.types.includes('administrative_area_level_1'));
  return c ? NAME_TO_CODE[c.long_name] ?? null : null;
}

async function googleGeocode(params, apiKey) {
  const url = new URL(GEOCODE_URL);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  url.searchParams.set('key', apiKey);
  const res = await fetch(url.toString());
  if (!res.ok) return [];
  const data = await res.json();
  return data.status === 'OK' ? data.results : [];
}

export default function geocodeRoutes(app, { googleApiKey }) {
  app.get('/api/geocode/suggest', async (req, res) => {
    try {
      const { q: rawQ } = req.query;
      if (!rawQ || rawQ.trim().length < 2) return res.json([]);

      const q = rawQ.trim().replace(/,\s*/g, ', ');
      const cacheKey = `suggest:v2:${q.toLowerCase()}`;
      const cached = await redis.get(cacheKey);
      if (cached) return res.json(cached);

      const results = await googleGeocode({ address: q, components: 'country:US' }, googleApiKey);

      const seen = new Set();
      const suggestions = results
        .map(r => ({ r, code: stateCodeFromComponents(r.address_components) }))
        .filter(({ code }) => code && SUPPORTED_STATES.has(code))
        .filter(({ r }) => {
          if (seen.has(r.formatted_address)) return false;
          seen.add(r.formatted_address);
          return true;
        })
        .slice(0, 5)
        .map(({ r, code }) => ({
          label: r.formatted_address,
          lat: r.geometry.location.lat,
          lng: r.geometry.location.lng,
          state: code,
        }));

      await redis.set(cacheKey, suggestions, { ex: 60 * 60 });
      res.json(suggestions);
    } catch {
      res.json([]);
    }
  });

  app.get('/api/geocode', async (req, res) => {
    try {
      const { address: rawAddress } = req.query;
      if (!rawAddress) return res.status(400).json({ error: 'address is required' });

      const address = rawAddress.trim().replace(/,\s*/g, ', ');
      const cacheKey = `geocode:v2:${address.toLowerCase()}`;
      const cached = await redis.get(cacheKey);
      if (cached) return res.json(cached);

      const coordMatch = address.match(/^(-?\d+\.?\d*),\s*(-?\d+\.?\d*)$/);

      let results;
      if (coordMatch) {
        const [, rawLat, rawLng] = coordMatch;
        results = await googleGeocode({ latlng: `${rawLat},${rawLng}` }, googleApiKey);
      } else {
        results = await googleGeocode({ address, components: 'country:US' }, googleApiKey);
      }

      const match = results
        .map(r => ({ r, code: stateCodeFromComponents(r.address_components) }))
        .find(({ code }) => code && SUPPORTED_STATES.has(code));

      if (!match) {
        return res.status(results.length === 0 ? 404 : 400).json({
          error: results.length === 0
            ? 'Location not found. Try including a city or zip code (e.g. "Austin, TX" or "78701").'
            : 'This location is outside the United States or not in an area we currently support.',
        });
      }

      // Reject results that are just a whole state (too vague)
      if (match.r.types?.includes('administrative_area_level_1') && !match.r.types?.includes('locality')) {
        return res.status(404).json({ error: 'Location not found. Please enter a specific city, address, or zip code.' });
      }

      const cacheResult = {
        lat: match.r.geometry.location.lat,
        lng: match.r.geometry.location.lng,
        formattedAddress: match.r.formatted_address,
        state: match.code,
      };
      await redis.set(cacheKey, cacheResult, { ex: 2592000 });
      res.json(cacheResult);
    } catch (err) {
      console.error('Geocode error:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  });
}
```

- [ ] **Step 2: Verify nationwide geocoding**

Run:

```bash
curl -s "http://localhost:3001/api/geocode?address=Austin,%20TX" 
echo
curl -s "http://localhost:3001/api/geocode?address=78701"
echo
curl -s "http://localhost:3001/api/geocode?address=Livermore,%20CA"
```

Expected: TX result with `"state":"TX"`; zip 78701 → TX; Livermore → `"state":"CA"`.

- [ ] **Step 3: Verify out-of-scope rejection**

Run:

```bash
curl -s "http://localhost:3001/api/geocode?address=Toronto,%20Canada"
echo
curl -s "http://localhost:3001/api/geocode?address=San%20Juan,%20PR"
```

Expected: both return a 400 with the "outside the United States or not in an area we currently support" error (PR is intentionally unsupported).

- [ ] **Step 4: Verify suggest endpoint**

Run:

```bash
curl -s "http://localhost:3001/api/geocode/suggest?q=Seattle" | head -c 300
```

Expected: suggestions including a `"state":"WA"` entry.

- [ ] **Step 5: Stage for commit**

Stage `server/routes/geocode.js`.
Suggested message: `feat(api): nationwide geocoding with 50-state validation`

---

## Task 6: Frontend — graceful type-filter degradation

**Files:**
- Modify: `src/app/App.tsx`

- [ ] **Step 1: Add a typed-states constant**

In `src/app/App.tsx`, directly after the `WA_FACILITY_TYPES` array (ends at the line
with `];` around line 73), add:

```ts
// States where we have curated facility-type chips + care-type → facility-type mapping.
// For all other states, type filtering is disabled (show all active centers).
const TYPED_STATES = new Set(["CA", "MN", "WA"]);
```

- [ ] **Step 2: Gate the care-type → filter pre-population (the zero-results fix)**

Replace the pre-population block in the `onSubmit` handler (currently lines ~660-667):

```ts
          // Pre-populate facility type filter from selected care types
          const mapped = new Set<string>();
          for (const ct of needs.careTypes) {
            for (const ft of CARE_TYPE_TO_FACILITY_TYPES[ct] ?? []) {
              mapped.add(ft);
            }
          }
          setFilters((prev) => ({ ...prev, facilityTypes: [...mapped] }));
```

with:

```ts
          // Pre-populate facility type filter from selected care types — only for
          // states with a curated type taxonomy. Elsewhere, leave the filter empty
          // so results are never silently narrowed to zero (graceful degradation).
          const submittedState = needs.locations?.[0]?.state ?? "CA";
          const mapped = new Set<string>();
          if (TYPED_STATES.has(submittedState)) {
            for (const ct of needs.careTypes) {
              for (const ft of CARE_TYPE_TO_FACILITY_TYPES[ct] ?? []) {
                mapped.add(ft);
              }
            }
          }
          setFilters((prev) => ({ ...prev, facilityTypes: [...mapped] }));
```

- [ ] **Step 3: Gate the facility-type chip UI**

Wrap the "Facility Type Filter" section. Replace the opening of that block (lines ~793-794):

```tsx
                {/* Facility Type Filter */}
                <div className="mb-6">
```

with:

```tsx
                {/* Facility Type Filter — only shown for states with curated types */}
                {TYPED_STATES.has(locationState) && (
                <div className="mb-6">
```

and replace the closing of that section (line ~823, the `</div>` that closes the
`mb-6` div, immediately before the blank line and `</div>` that closes the filters body):

```tsx
                  </div>
                </div>

              </div>
```

with:

```tsx
                  </div>
                </div>
                )}

              </div>
```

(The `)}` closes the new `TYPED_STATES.has(locationState) && (` conditional. Verify
brace/paren balance after editing.)

- [ ] **Step 4: Generalize the inspection-data banner to all non-CA states**

Replace the banner condition + text (lines ~888-892):

```tsx
          {(primaryLocation?.state === 'MN' || primaryLocation?.state === 'WA') && !inspectionDisclaimerDismissed && (
            <div className="px-4 py-3 bg-amber-50 border-b border-amber-200 shrink-0 flex items-start gap-3">
              <AlertTriangle className="size-4 text-amber-600 mt-0.5 shrink-0" />
              <p className="text-sm text-amber-800 flex-1">
                Inspection and complaint report data is only available for California centers. This information isn't shown for {primaryLocation?.state === 'WA' ? 'Washington' : 'Minnesota'} locations.
              </p>
```

with:

```tsx
          {primaryLocation?.state && primaryLocation.state !== 'CA' && !inspectionDisclaimerDismissed && (
            <div className="px-4 py-3 bg-amber-50 border-b border-amber-200 shrink-0 flex items-start gap-3">
              <AlertTriangle className="size-4 text-amber-600 mt-0.5 shrink-0" />
              <p className="text-sm text-amber-800 flex-1">
                Inspection and complaint report data is currently only available for California centers. This information isn't shown for centers in other states yet.
              </p>
```

- [ ] **Step 5: Typecheck and build**

Run:

```bash
npx tsc --noEmit
```

Expected: no errors. (If `tsc` is not configured for `--noEmit`, run `npm run build` and expect a successful Vite build.)

- [ ] **Step 6: Manually verify degradation**

Start `npm run dev`, search a Texas city, select "Daycare" as the care type.
Expected: Texas centers appear on the map/list (NOT zero), and the Facility Type
filter section is hidden. Then search a CA city: type chips still appear and filtering
works as before.

- [ ] **Step 7: Stage for commit**

Stage `src/app/App.tsx`.
Suggested message: `feat(web): graceful facility-type degradation for non-curated states`

---

## Task 7: Frontend — nationwide copy

**Files:**
- Modify: `src/app/pages/needs-form.tsx`
- Modify: `src/app/pages/landing-page.tsx`
- Modify: `src/app/components/daycare-detail.tsx`

- [ ] **Step 1: Update needs-form placeholder + error copy**

In `src/app/pages/needs-form.tsx`:

Replace line ~504:

```tsx
            placeholder="e.g. San Diego, CA · 94102 · Minneapolis, MN"
```

with:

```tsx
            placeholder="e.g. Austin, TX · 60601 · Seattle, WA"
```

Replace line ~695:

```tsx
              error: data.error || "Your location appears to be outside California and Minnesota. Please enter a California or Minnesota address manually.",
```

with:

```tsx
              error: data.error || "We couldn't verify that location. Please enter a city, ZIP code, or address in the United States.",
```

Replace line ~702:

```tsx
            error: "Unable to verify your location. Please enter a California or Minnesota address manually.",
```

with:

```tsx
            error: "Unable to verify your location. Please enter a U.S. city, ZIP code, or address.",
```

- [ ] **Step 2: Update landing-page copy**

In `src/app/pages/landing-page.tsx`, replace line ~411:

```tsx
            Enter your home address, workplace, or any location in California or Minnesota.
```

with:

```tsx
            Enter your home address, workplace, or any location in the United States.
```

- [ ] **Step 3: Expand daycare-detail STATE_NAMES**

In `src/app/components/daycare-detail.tsx`, replace line ~304:

```ts
const STATE_NAMES: Record<string, string> = { CA: 'California', MN: 'Minnesota', WA: 'Washington' };
```

with:

```ts
const STATE_NAMES: Record<string, string> = {
  AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California',
  CO: 'Colorado', CT: 'Connecticut', DE: 'Delaware', DC: 'District of Columbia',
  FL: 'Florida', GA: 'Georgia', HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois',
  IN: 'Indiana', IA: 'Iowa', KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana',
  ME: 'Maine', MD: 'Maryland', MA: 'Massachusetts', MI: 'Michigan',
  MN: 'Minnesota', MS: 'Mississippi', MO: 'Missouri', MT: 'Montana',
  NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire', NJ: 'New Jersey',
  NM: 'New Mexico', NY: 'New York', NC: 'North Carolina', ND: 'North Dakota',
  OH: 'Ohio', OK: 'Oklahoma', OR: 'Oregon', PA: 'Pennsylvania',
  RI: 'Rhode Island', SC: 'South Carolina', SD: 'South Dakota',
  TN: 'Tennessee', TX: 'Texas', UT: 'Utah', VT: 'Vermont', VA: 'Virginia',
  WA: 'Washington', WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming',
};
```

- [ ] **Step 4: Search for any remaining 3-state copy**

Run:

```bash
grep -rn "California or Minnesota\|California and Minnesota\|California, Minnesota" src/
```

Expected: no remaining matches (fix any that appear using nationwide phrasing).

- [ ] **Step 5: Build**

Run:

```bash
npm run build
```

Expected: successful Vite build, no TypeScript errors.

- [ ] **Step 6: Stage for commit**

Stage `src/app/pages/needs-form.tsx`, `src/app/pages/landing-page.tsx`, `src/app/components/daycare-detail.tsx`.
Suggested message: `feat(web): nationwide copy for 50-state support`

---

## Task 8: End-to-end verification

**Files:** none (verification only)

- [ ] **Step 1: Multi-state API sweep**

With the server running against the dev branch:

```bash
for s in TX NY GA FL OH; do
  echo "=== $s ===";
  curl -s "http://localhost:3001/api/daycares?lat=39.0&lng=-95.0&radius=50&state=$s&limit=2" | head -c 200; echo;
done
```

Expected: each returns centers with the matching `stateCode` and `"status":"OPEN"`
(coords are illustrative; use a real city per state if a state returns empty).

- [ ] **Step 2: CA regression — reports still load**

Start `npm run dev`, open a California center's detail panel.
Expected: the inspection/complaint reports section loads (CCLD), and the non-CA banner
does NOT appear.

- [ ] **Step 3: Non-CA detail — banner shows, no reports**

Open a Texas center's detail panel.
Expected: the amber "only available for California centers" banner appears once;
no reports section; the state name renders as "Texas".

- [ ] **Step 4: Commute mode in a new state**

In the needs-form, set Home + Work in the same metro of a new state (e.g. two Atlanta, GA
addresses). Expected: corridor search returns GA centers along the route.

- [ ] **Step 5: Confirm no console/server errors**

Review the server log and browser console during the above.
Expected: no `column ... does not exist`, no 500s.

---

## Task 9: Production rollout (manual, gated — do NOT run as part of code merge)

**Files:** none (operational checklist)

> This task is a runbook for Fletcher, executed at release time. The migration must
> run on prod BEFORE the code deploys, or every query 500s on the missing column.

- [ ] **Step 1: Apply the migration to prod**

```bash
psql "$PROD_DATABASE_URL" -f database/migrations/003-add-is-active.sql
```

Verify: `SELECT COUNT(*) FILTER (WHERE is_active) FROM app.care_centers WHERE state_code='CA';`
returns ≈ 13948 (prod still has only CA/MN/WA until the data load).

- [ ] **Step 2: Deploy the code** (Render server + Vercel frontend) via the normal pipeline.

- [ ] **Step 3: Smoke-test prod** — `GET /api/health` and a CA `/api/daycares` query both succeed.

- [ ] **Step 4: Load the 50-state dataset into prod** when the data pipeline is ready
(separate data-ops effort; until then prod shows only its 3 states with no breakage).

- [ ] **Step 5: Copy timing** — the "all 50 states" wording (Task 7) is already live in
the code; confirm it reads acceptably given prod's loaded states, or hold the copy commit
until the prod data load if a mismatch is a concern.

---

## Notes / Deferred (per spec Non-Goals)

- Normalizing `facility_type` into a shared `care_category` taxonomy + nationwide type chips — separate future spec.
- Inspection-report sources for non-CA states.
- WA duplicate-facility-number dedup + UNIQUE `(facility_number, state_code)` index — data-quality follow-up (query-time `DISTINCT ON` already prevents UI dupes).
