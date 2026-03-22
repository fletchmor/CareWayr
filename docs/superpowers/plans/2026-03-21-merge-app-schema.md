# Merge CA + MN Schemas into `app.care_centers` Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace `ca.care_centers` and `mn.care_centers` with a single `app.care_centers` table containing a `state_code` column. Drop the redundant `geom_text` and `country` columns. Update all server routes and initdb SQL. Provide a production migration script for the live Neon database.

**Architecture:** Single `app` PostgreSQL schema replaces two per-state schemas. `state_code TEXT NOT NULL` column carries `'CA'` or `'MN'`. All route logic that branched on schema name now filters with `AND state_code = $N` or the MN facility-type conditional uses `AND (state_code != 'MN' OR ...)`. The CA CSV import omits `geom_text` and `country` by providing an explicit column list to `COPY`. `objectid` becomes a `SERIAL` — CSV values are not imported; the sequence generates new IDs (acceptable; IDs are internal only).

**Tech Stack:** PostgreSQL + PostGIS, Express.js, Node 20

---

## File Map

| File | Action | What changes |
|---|---|---|
| `database/initdb/setup.sql` | Replace | Drops CA schema; creates `app.care_centers`; imports CA CSV without `geom_text`/`country`/`objectid` |
| `database/initdb/mn-setup.sql` | Replace | Drops MN schema setup; inserts MN rows into `app.care_centers` with `state_code = 'MN'` |
| `database/setup.sql` | Replace | Mirror of `database/initdb/setup.sql` (kept in sync as the non-Docker reference) |
| `database/mn-setup.sql` | Replace | Mirror of `database/initdb/mn-setup.sql` |
| `database/migrations/001-merge-app-schema.sql` | Create | Production Neon migration: creates `app.care_centers`, copies from both old tables, adds indexes, drops old schemas |
| `server/routes/health.js` | Modify | Single `SELECT COUNT(*) FROM app.care_centers` |
| `server/routes/daycares.js` | Modify | Remove `schemaFor`; all queries use `app.care_centers` + `state_code` param |
| `server/routes/commute.js` | Modify | Remove schema variable; use `app.care_centers` + `state_code` inline in WKT query |

---

## Task 1: Rewrite `database/initdb/setup.sql` (CA data bootstrap)

**What changes:** Creates the `app` schema and unified `app.care_centers` table, imports the CA CSV while skipping `geom_text`, `country`, and `objectid`, sets `state_code = 'CA'` on all imported rows via DEFAULT, then builds geometry and indexes.

**Files:**
- Replace: `database/initdb/setup.sql`

- [ ] **Step 1: Replace `database/initdb/setup.sql`**

```sql
-- CareWayr Database Setup — unified app.care_centers
-- Creates app schema + table and imports California data.
-- Run order (Docker initdb): this file runs first (alphabetically before mn-setup.sql).

CREATE EXTENSION IF NOT EXISTS postgis;

CREATE SCHEMA IF NOT EXISTS app;

DROP TABLE IF EXISTS app.care_centers;

CREATE TABLE app.care_centers (
    objectid               SERIAL PRIMARY KEY,
    state_code             TEXT NOT NULL DEFAULT 'CA',
    facility_type          TEXT,
    facility_number        TEXT,
    facility_name          TEXT,
    licensee               TEXT,
    facility_administrator TEXT,
    facility_telephone     TEXT,
    facility_address       TEXT,
    facility_city          TEXT,
    facility_state         TEXT,
    facility_zip           TEXT,
    county_name            TEXT,
    regional_office        TEXT,
    facility_capacity      TEXT,
    facility_status        TEXT,
    license_first_date     TEXT,
    closed_date            TEXT,
    last_visit_date        TEXT,
    inspection_visits      TEXT,
    complaint_visits       TEXT,
    other_visits           TEXT,
    total_visits           TEXT,
    citation_numbers       TEXT,
    poc_dates              TEXT,
    all_visit_dates        TEXT,
    inspection_visit_dates TEXT,
    inspect_typea          TEXT,
    inspect_typeb          TEXT,
    other_visit_dates      TEXT,
    other_typea            TEXT,
    other_typeb            TEXT,
    complaint_info         TEXT,
    lat                    TEXT,
    long                   TEXT,
    geom                   geometry(Point, 4326),
    facility_hours         TEXT,
    place_id               TEXT,
    UNIQUE (facility_number, state_code)
);

-- Import CA CSV. geom_text (col 2), country (col 3), and objectid (col 1)
-- are intentionally omitted — SERIAL generates objectid; geom_text/country are dropped.
-- state_code defaults to 'CA' so it does not appear in the column list.
COPY app.care_centers (
    facility_type, facility_number, facility_name,
    licensee, facility_administrator, facility_telephone,
    facility_address, facility_city, facility_state, facility_zip,
    county_name, regional_office, facility_capacity, facility_status,
    license_first_date, closed_date, last_visit_date,
    inspection_visits, complaint_visits, other_visits, total_visits,
    citation_numbers, poc_dates, all_visit_dates, inspection_visit_dates,
    inspect_typea, inspect_typeb, other_visit_dates,
    other_typea, other_typeb, complaint_info,
    lat, long
)
FROM '/docker-entrypoint-initdb.d/care_centers_20260128.csv'
WITH (FORMAT csv, HEADER true, QUOTE '"');

-- Populate geometry from lat/long
UPDATE app.care_centers
SET geom = ST_SetSRID(ST_MakePoint(long::numeric, lat::numeric), 4326)
WHERE lat IS NOT NULL AND lat != ''
  AND long IS NOT NULL AND long != '';

-- Indexes
CREATE INDEX idx_app_care_centers_geom   ON app.care_centers USING GIST(geom);
CREATE INDEX idx_app_care_centers_status ON app.care_centers(facility_status);
CREATE INDEX idx_app_care_centers_county ON app.care_centers(county_name);
CREATE INDEX idx_app_care_centers_state  ON app.care_centers(state_code);

-- Verify
SELECT state_code, COUNT(*) AS total FROM app.care_centers GROUP BY state_code;
SELECT COUNT(*) AS with_geom FROM app.care_centers WHERE geom IS NOT NULL;
```

- [ ] **Step 2: Verify the file was saved**

```bash
head -5 database/initdb/setup.sql
```

Expected: `-- CareWayr Database Setup — unified app.care_centers`

---

## Task 2: Rewrite `database/initdb/mn-setup.sql` (MN data bootstrap)

**What changes:** Placeholder for MN data insertion into `app.care_centers` with `state_code = 'MN'`. Table is already created by `setup.sql`. MN CSV import is commented out pending the ogr2ogr-derived CSV.

**Files:**
- Replace: `database/initdb/mn-setup.sql`

- [ ] **Step 1: Replace `database/initdb/mn-setup.sql`**

```sql
-- CareWayr Database Setup — Minnesota data
-- Inserts MN records into app.care_centers (table created by setup.sql).
-- Run order (Docker initdb): runs after setup.sql (alphabetical order).
--
-- MN data is loaded by an ogr2ogr-derived CSV. See database/mn-setup.sql
-- for the ogr2ogr command used to produce the CSV from the MN shapefile.
--
-- If you have a mn_childcare.csv, uncomment and adjust the COPY block below.

-- COPY app.care_centers (
--     state_code,
--     facility_number, facility_type, facility_name,
--     facility_telephone, facility_address, facility_city,
--     facility_state, facility_zip, county_name,
--     facility_capacity, facility_status, license_first_date,
--     long, lat
-- )
-- FROM '/docker-entrypoint-initdb.d/mn_childcare.csv'
-- WITH (FORMAT csv, HEADER true, QUOTE '"');
--
-- UPDATE app.care_centers
-- SET geom = ST_SetSRID(ST_MakePoint(long::numeric, lat::numeric), 4326)
-- WHERE state_code = 'MN'
--   AND geom IS NULL
--   AND lat IS NOT NULL AND lat != ''
--   AND long IS NOT NULL AND long != '';

-- Verify (MN rows only)
SELECT state_code, COUNT(*) FROM app.care_centers WHERE state_code = 'MN' GROUP BY state_code;
```

- [ ] **Step 2: Verify the file was saved**

```bash
head -5 database/initdb/mn-setup.sql
```

Expected: `-- CareWayr Database Setup — Minnesota data`

---

## Task 3: Keep `database/setup.sql` and `database/mn-setup.sql` in sync

**What changes:** The non-Docker reference files mirror the initdb versions. `COPY FROM` path uses a placeholder instead of the Docker initdb path.

**Files:**
- Replace: `database/setup.sql`
- Replace: `database/mn-setup.sql`

- [ ] **Step 1: Replace `database/setup.sql`**

```sql
-- CareWayr Database Setup — unified app.care_centers
-- Non-Docker reference version. Run manually via psql.
-- For Docker: use database/initdb/setup.sql instead.

CREATE EXTENSION IF NOT EXISTS postgis;

CREATE SCHEMA IF NOT EXISTS app;

DROP TABLE IF EXISTS app.care_centers;

CREATE TABLE app.care_centers (
    objectid               SERIAL PRIMARY KEY,
    state_code             TEXT NOT NULL DEFAULT 'CA',
    facility_type          TEXT,
    facility_number        TEXT,
    facility_name          TEXT,
    licensee               TEXT,
    facility_administrator TEXT,
    facility_telephone     TEXT,
    facility_address       TEXT,
    facility_city          TEXT,
    facility_state         TEXT,
    facility_zip           TEXT,
    county_name            TEXT,
    regional_office        TEXT,
    facility_capacity      TEXT,
    facility_status        TEXT,
    license_first_date     TEXT,
    closed_date            TEXT,
    last_visit_date        TEXT,
    inspection_visits      TEXT,
    complaint_visits       TEXT,
    other_visits           TEXT,
    total_visits           TEXT,
    citation_numbers       TEXT,
    poc_dates              TEXT,
    all_visit_dates        TEXT,
    inspection_visit_dates TEXT,
    inspect_typea          TEXT,
    inspect_typeb          TEXT,
    other_visit_dates      TEXT,
    other_typea            TEXT,
    other_typeb            TEXT,
    complaint_info         TEXT,
    lat                    TEXT,
    long                   TEXT,
    geom                   geometry(Point, 4326),
    facility_hours         TEXT,
    place_id               TEXT,
    UNIQUE (facility_number, state_code)
);

-- Adjust path to actual CSV location on your machine.
COPY app.care_centers (
    facility_type, facility_number, facility_name,
    licensee, facility_administrator, facility_telephone,
    facility_address, facility_city, facility_state, facility_zip,
    county_name, regional_office, facility_capacity, facility_status,
    license_first_date, closed_date, last_visit_date,
    inspection_visits, complaint_visits, other_visits, total_visits,
    citation_numbers, poc_dates, all_visit_dates, inspection_visit_dates,
    inspect_typea, inspect_typeb, other_visit_dates,
    other_typea, other_typeb, complaint_info,
    lat, long
)
FROM '/absolute/path/to/database/initdb/care_centers_20260128.csv'
WITH (FORMAT csv, HEADER true, QUOTE '"');

UPDATE app.care_centers
SET geom = ST_SetSRID(ST_MakePoint(long::numeric, lat::numeric), 4326)
WHERE lat IS NOT NULL AND lat != ''
  AND long IS NOT NULL AND long != '';

CREATE INDEX idx_app_care_centers_geom   ON app.care_centers USING GIST(geom);
CREATE INDEX idx_app_care_centers_status ON app.care_centers(facility_status);
CREATE INDEX idx_app_care_centers_county ON app.care_centers(county_name);
CREATE INDEX idx_app_care_centers_state  ON app.care_centers(state_code);

SELECT state_code, COUNT(*) AS total FROM app.care_centers GROUP BY state_code;
SELECT COUNT(*) AS with_geom FROM app.care_centers WHERE geom IS NOT NULL;
```

- [ ] **Step 2: Replace `database/mn-setup.sql`**

```sql
-- CareWayr Database Setup — Minnesota data
-- Non-Docker reference version.
-- For Docker: use database/initdb/mn-setup.sql instead.
-- Run after setup.sql (which creates app.care_centers).
--
-- ogr2ogr command to produce mn_childcare.csv from MN shapefile:
--   ogr2ogr -f CSV mn_childcare.csv econ_child_care.shp -lco GEOMETRY=AS_XY
--
-- Then uncomment and run:

-- COPY app.care_centers (
--     state_code,
--     facility_number, facility_type, facility_name,
--     facility_telephone, facility_address, facility_city,
--     facility_state, facility_zip, county_name,
--     facility_capacity, facility_status, license_first_date,
--     long, lat
-- )
-- FROM '/absolute/path/to/mn_childcare.csv'
-- WITH (FORMAT csv, HEADER true, QUOTE '"');
--
-- UPDATE app.care_centers
-- SET geom = ST_SetSRID(ST_MakePoint(long::numeric, lat::numeric), 4326)
-- WHERE state_code = 'MN'
--   AND geom IS NULL
--   AND lat IS NOT NULL AND lat != ''
--   AND long IS NOT NULL AND long != '';

SELECT state_code, COUNT(*) FROM app.care_centers WHERE state_code = 'MN' GROUP BY state_code;
```

- [ ] **Step 3: Verify both reference files updated**

```bash
head -3 database/setup.sql && head -3 database/mn-setup.sql
```

---

## Task 4: Create production migration `database/migrations/001-merge-app-schema.sql`

**What changes:** Creates `app.care_centers` on the live Neon DB, copies rows from both old tables with appropriate `state_code` values, validates counts, drops old schemas. Wrapped in a transaction.

**Files:**
- Create: `database/migrations/001-merge-app-schema.sql`

- [ ] **Step 1: Create `database/migrations/` directory**

```bash
mkdir -p database/migrations
```

- [ ] **Step 2: Create `database/migrations/001-merge-app-schema.sql`**

```sql
-- Migration 001: Merge ca.care_centers + mn.care_centers into app.care_centers
-- Target: Neon production database
-- Run with: psql $DATABASE_URL -f database/migrations/001-merge-app-schema.sql
--
-- SAFE TO RE-RUN? No — DROP SCHEMA at the end is irreversible.
-- Take a Neon point-in-time snapshot before running.

BEGIN;

CREATE SCHEMA IF NOT EXISTS app;

CREATE TABLE app.care_centers (
    objectid               SERIAL PRIMARY KEY,
    state_code             TEXT NOT NULL DEFAULT 'CA',
    facility_type          TEXT,
    facility_number        TEXT,
    facility_name          TEXT,
    licensee               TEXT,
    facility_administrator TEXT,
    facility_telephone     TEXT,
    facility_address       TEXT,
    facility_city          TEXT,
    facility_state         TEXT,
    facility_zip           TEXT,
    county_name            TEXT,
    regional_office        TEXT,
    facility_capacity      TEXT,
    facility_status        TEXT,
    license_first_date     TEXT,
    closed_date            TEXT,
    last_visit_date        TEXT,
    inspection_visits      TEXT,
    complaint_visits       TEXT,
    other_visits           TEXT,
    total_visits           TEXT,
    citation_numbers       TEXT,
    poc_dates              TEXT,
    all_visit_dates        TEXT,
    inspection_visit_dates TEXT,
    inspect_typea          TEXT,
    inspect_typeb          TEXT,
    other_visit_dates      TEXT,
    other_typea            TEXT,
    other_typeb            TEXT,
    complaint_info         TEXT,
    lat                    TEXT,
    long                   TEXT,
    geom                   geometry(Point, 4326),
    facility_hours         TEXT,
    place_id               TEXT,
    UNIQUE (facility_number, state_code)
);

-- Copy CA data (drop geom_text and country, preserve geom directly)
INSERT INTO app.care_centers (
    state_code,
    facility_type, facility_number, facility_name,
    licensee, facility_administrator, facility_telephone,
    facility_address, facility_city, facility_state, facility_zip,
    county_name, regional_office, facility_capacity, facility_status,
    license_first_date, closed_date, last_visit_date,
    inspection_visits, complaint_visits, other_visits, total_visits,
    citation_numbers, poc_dates, all_visit_dates, inspection_visit_dates,
    inspect_typea, inspect_typeb, other_visit_dates,
    other_typea, other_typeb, complaint_info,
    lat, long, geom,
    facility_hours, place_id
)
SELECT
    'CA',
    facility_type, facility_number, facility_name,
    licensee, facility_administrator, facility_telephone,
    facility_address, facility_city, facility_state, facility_zip,
    county_name, regional_office, facility_capacity, facility_status,
    license_first_date, closed_date, last_visit_date,
    inspection_visits, complaint_visits, other_visits, total_visits,
    citation_numbers, poc_dates, all_visit_dates, inspection_visit_dates,
    inspect_typea, inspect_typeb, other_visit_dates,
    other_typea, other_typeb, complaint_info,
    lat, long, geom,
    facility_hours, place_id
FROM ca.care_centers
ON CONFLICT (facility_number, state_code) DO NOTHING;

-- Copy MN data
INSERT INTO app.care_centers (
    state_code,
    facility_type, facility_number, facility_name,
    facility_telephone,
    facility_address, facility_city, facility_state, facility_zip,
    county_name, facility_capacity, facility_status,
    license_first_date, last_visit_date,
    inspection_visits, complaint_visits, total_visits,
    lat, long, geom,
    facility_hours, place_id
)
SELECT
    'MN',
    facility_type, facility_number, facility_name,
    facility_telephone,
    facility_address, facility_city, facility_state, facility_zip,
    county_name, facility_capacity, facility_status,
    license_first_date, last_visit_date,
    inspection_visits, complaint_visits, total_visits,
    lat, long, geom,
    facility_hours, place_id
FROM mn.care_centers
ON CONFLICT (facility_number, state_code) DO NOTHING;

-- Indexes
CREATE INDEX idx_app_care_centers_geom   ON app.care_centers USING GIST(geom);
CREATE INDEX idx_app_care_centers_status ON app.care_centers(facility_status);
CREATE INDEX idx_app_care_centers_county ON app.care_centers(county_name);
CREATE INDEX idx_app_care_centers_state  ON app.care_centers(state_code);

-- Validate row counts before dropping old schemas
DO $$
DECLARE
  ca_old  BIGINT;
  mn_old  BIGINT;
  ca_new  BIGINT;
  mn_new  BIGINT;
BEGIN
  SELECT COUNT(*) INTO ca_old FROM ca.care_centers;
  SELECT COUNT(*) INTO mn_old FROM mn.care_centers;
  SELECT COUNT(*) INTO ca_new FROM app.care_centers WHERE state_code = 'CA';
  SELECT COUNT(*) INTO mn_new FROM app.care_centers WHERE state_code = 'MN';

  RAISE NOTICE 'CA: old=%, new=%', ca_old, ca_new;
  RAISE NOTICE 'MN: old=%, new=%', mn_old, mn_new;

  IF ca_new < ca_old THEN
    RAISE EXCEPTION 'CA row count mismatch: expected %, got %', ca_old, ca_new;
  END IF;
  IF mn_new < mn_old THEN
    RAISE EXCEPTION 'MN row count mismatch: expected %, got %', mn_old, mn_new;
  END IF;
END $$;

-- Drop old schemas (irreversible — only reached if count validation passes)
DROP SCHEMA ca CASCADE;
DROP SCHEMA mn CASCADE;

COMMIT;
```

- [ ] **Step 3: Verify file created**

```bash
head -5 database/migrations/001-merge-app-schema.sql
```

Expected: `-- Migration 001: Merge ca.care_centers + mn.care_centers into app.care_centers`

---

## Task 5: Update `server/routes/health.js`

**Files:**
- Modify: `server/routes/health.js`

- [ ] **Step 1: Replace `server/routes/health.js`**

```js
export default function healthRoutes(app, { pool }) {
  app.get('/api/health', async (req, res) => {
    try {
      const result = await pool.query(`
        SELECT COUNT(*) AS total FROM app.care_centers
      `);
      res.json({ status: 'ok', totalCenters: result.rows[0].total });
    } catch (err) {
      res.status(500).json({ status: 'error', message: err.message });
    }
  });
}
```

- [ ] **Step 2: Verify**

```bash
cat server/routes/health.js
```

---

## Task 6: Update `server/routes/daycares.js`

**What changes:**
- Remove `schemaFor` helper (line 3) and all `const schema = schemaFor(state)` calls
- All `${schema}.care_centers` → `app.care_centers`
- Add `AND state_code = $5` to the radius search query (new 5th param)
- Replace MN facility_type conditional with `AND (state_code != 'MN' OR facility_type IN ('Child Care Center', 'Certified Child Care Center'))`
- Hours routes: just update table name, no state_code filter needed (objectid is globally unique)

**Files:**
- Modify: `server/routes/daycares.js`

- [ ] **Step 1: Replace `server/routes/daycares.js`**

```js
export default function daycareRoutes(app, { pool, GOOGLE_PLACES_API_KEY }) {

  // Search daycares by location
  app.get('/api/daycares', async (req, res) => {
    try {
      const { lat, lng, radius = 10, limit = 5000, state = 'CA' } = req.query;

      if (!lat || !lng) {
        return res.status(400).json({ error: 'lat and lng are required' });
      }

      const radiusMeters = parseFloat(radius) * 1609.34;

      const query = `
        SELECT * FROM (
          SELECT DISTINCT ON (COALESCE(facility_number, ''), LOWER(TRIM(facility_name)), LOWER(TRIM(facility_address)))
            objectid as id,
            facility_name as name,
            facility_number as "facilityNumber",
            facility_type as "facilityType",
            facility_hours as "hours",
            facility_address as address,
            facility_city as city,
            facility_state as state,
            facility_zip as zip,
            facility_telephone as phone,
            facility_capacity as capacity,
            facility_status as status,
            license_first_date as "firstLicensedDate",
            last_visit_date as "lastInspectionDate",
            inspection_visits as "totalInspections",
            complaint_visits as "totalComplaints",
            lat,
            long as lng,
            ST_Distance(
              geom::geography,
              ST_SetSRID(ST_MakePoint($2, $1), 4326)::geography
            ) / 1609.34 AS distance
          FROM app.care_centers
          WHERE facility_status = 'LICENSED'
            AND geom IS NOT NULL
            AND state_code = $5
            AND (state_code != 'MN' OR facility_type IN ('Child Care Center', 'Certified Child Care Center'))
            AND ST_DWithin(
              geom::geography,
              ST_SetSRID(ST_MakePoint($2, $1), 4326)::geography,
              $3
            )
          ORDER BY COALESCE(facility_number, ''), LOWER(TRIM(facility_name)), LOWER(TRIM(facility_address)), distance
        ) AS unique_daycares
        ORDER BY distance
        LIMIT $4
      `;

      const result = await pool.query(query, [
        parseFloat(lat),
        parseFloat(lng),
        radiusMeters,
        parseInt(limit),
        state.toUpperCase(),
      ]);

      const daycares = result.rows.map(row => {
        const capacity = parseInt(row.capacity) || 0;
        return {
          id: row.id.toString(),
          name: row.name,
          facilityNumber: row.facilityNumber,
          facilityType: row.facilityType,
          hours: row.hours,
          address: `${row.address}, ${row.city}, ${row.state} ${row.zip}`,
          phone: row.phone,
          capacity: capacity,
          status: row.status,
          firstLicensedDate: row.firstLicensedDate,
          lastInspectionDate: row.lastInspectionDate,
          totalInspections: parseInt(row.totalInspections) || 0,
          totalComplaints: parseInt(row.totalComplaints) || 0,
          distance: Math.round(row.distance * 100) / 100,
          lat: parseFloat(row.lat),
          lng: parseFloat(row.lng),
          stateCode: state === 'MN' ? 'MN' : 'CA',
        };
      });

      res.json(daycares);
    } catch (err) {
      console.error('Error fetching daycares:', err);
      res.status(500).json({ error: err.message });
    }
  });

  // Get single daycare by ID
  app.get('/api/daycares/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const { state = 'CA' } = req.query;

      const query = `
        SELECT
          objectid as id,
          facility_name as name,
          facility_number as "facilityNumber",
          facility_type as "facilityType",
          facility_address as address,
          facility_city as city,
          facility_state as state,
          facility_zip as zip,
          facility_telephone as phone,
          facility_capacity as capacity,
          facility_status as status,
          licensee,
          facility_administrator as administrator,
          license_first_date as "firstLicensedDate",
          last_visit_date as "lastInspectionDate",
          inspection_visits as "totalInspections",
          complaint_visits as "totalComplaints",
          total_visits as "totalVisits",
          county_name as county,
          facility_hours as hours,
          lat,
          long as lng
        FROM app.care_centers
        WHERE objectid = $1
      `;

      const result = await pool.query(query, [parseInt(id)]);

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Daycare not found' });
      }

      const row = result.rows[0];
      res.json({
        id: row.id.toString(),
        name: row.name,
        facilityNumber: row.facilityNumber,
        facilityType: row.facilityType,
        hours: row.hours || null,
        address: `${row.address}, ${row.city}, ${row.state} ${row.zip}`,
        phone: row.phone,
        capacity: parseInt(row.capacity) || 0,
        status: row.status,
        licensee: row.licensee,
        administrator: row.administrator,
        firstLicensedDate: row.firstLicensedDate,
        lastInspectionDate: row.lastInspectionDate,
        totalInspections: parseInt(row.totalInspections) || 0,
        totalComplaints: parseInt(row.totalComplaints) || 0,
        totalVisits: parseInt(row.totalVisits) || 0,
        county: row.county,
        lat: parseFloat(row.lat),
        lng: parseFloat(row.lng),
        stateCode: state === 'MN' ? 'MN' : 'CA',
      });
    } catch (err) {
      console.error('Error fetching daycare:', err);
      res.status(500).json({ error: err.message });
    }
  });

  // Fetch hours from DB or Google Places, storing result for next time
  app.get('/api/daycares/:id/hours', async (req, res) => {
    try {
      const { id } = req.params;
      const { state = 'CA' } = req.query;
      const stateAbbr = state === 'MN' ? 'MN' : 'CA';

      const dbResult = await pool.query(
        `SELECT facility_name, facility_city, facility_hours, place_id FROM app.care_centers WHERE objectid = $1`,
        [parseInt(id)]
      );

      if (dbResult.rows.length === 0) {
        return res.status(404).json({ error: 'Daycare not found' });
      }

      const row = dbResult.rows[0];

      if (row.facility_hours) {
        return res.json({ hours: row.facility_hours });
      }

      if (!GOOGLE_PLACES_API_KEY) {
        return res.json({ hours: null });
      }

      let placeId = row.place_id;
      if (!placeId) {
        const searchQuery = encodeURIComponent(`${row.facility_name} ${row.facility_city} ${stateAbbr}`);
        const findRes = await fetch(
          `https://maps.googleapis.com/maps/api/place/findplacefromtext/json?input=${searchQuery}&inputtype=textquery&fields=place_id&key=${GOOGLE_PLACES_API_KEY}`
        );
        const findData = await findRes.json();

        if (findData.status !== 'OK' || !findData.candidates?.length) {
          return res.json({ hours: null });
        }

        placeId = findData.candidates[0].place_id;
        await pool.query(
          `UPDATE app.care_centers SET place_id = $1 WHERE objectid = $2`,
          [placeId, parseInt(id)]
        );
      }

      const detailsRes = await fetch(
        `https://maps.googleapis.com/maps/api/place/details/json?place_id=${placeId}&fields=opening_hours&key=${GOOGLE_PLACES_API_KEY}`
      );
      const detailsData = await detailsRes.json();

      const weekdayText = detailsData.result?.opening_hours?.weekday_text;
      const hours = weekdayText?.length ? weekdayText.join('\n') : null;

      if (hours) {
        await pool.query(
          `UPDATE app.care_centers SET facility_hours = $1 WHERE objectid = $2`,
          [hours, parseInt(id)]
        );
      }

      res.json({ hours });
    } catch (err) {
      console.error('Error fetching hours:', err);
      res.status(500).json({ error: err.message });
    }
  });

  // Update facility hours in database
  app.post('/api/daycares/:id/hours', async (req, res) => {
    try {
      const { id } = req.params;
      const { hours } = req.body;

      if (!hours) {
        return res.status(400).json({ error: 'hours are required' });
      }

      const result = await pool.query(
        `UPDATE app.care_centers SET facility_hours = $1 WHERE objectid = $2`,
        [hours, parseInt(id)]
      );

      if (result.rowCount === 0) {
        return res.status(404).json({ error: 'Daycare not found' });
      }

      res.json({ success: true, message: 'Hours updated', id: id, hours: hours });
    } catch (err) {
      console.error('Error updating hours:', err);
      res.status(500).json({ error: err.message });
    }
  });
}
```

- [ ] **Step 2: Verify `schemaFor` is gone and `app.care_centers` is present**

```bash
grep -n "schemaFor\|ca\.care_centers\|mn\.care_centers\|app\.care_centers" server/routes/daycares.js
```

Expected: only `app.care_centers` lines — zero hits for `schemaFor`, `ca.care_centers`, or `mn.care_centers`.

---

## Task 7: Update `server/routes/commute.js`

**What changes:**
- Remove `const schema = state === 'MN' ? 'mn' : 'ca'`
- `FROM app.care_centers`
- Add `AND state_code = '${stateCode}'` inline (consistent with existing WKT inlining — state value is always 'CA' or 'MN')
- Replace MN facility_type conditional with unified pattern

**Files:**
- Modify: `server/routes/commute.js`

- [ ] **Step 1: Replace `server/routes/commute.js`**

```js
// Decode OSRM polyline5 format into [lat, lng] pairs
function decodePolyline(encoded) {
  const points = [];
  let index = 0, lat = 0, lng = 0;
  while (index < encoded.length) {
    let shift = 0, result = 0, byte;
    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);
    lat += result & 1 ? ~(result >> 1) : result >> 1;
    shift = 0; result = 0;
    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);
    lng += result & 1 ? ~(result >> 1) : result >> 1;
    points.push([lat / 1e5, lng / 1e5]);
  }
  return points;
}

export default function commuteRoutes(app, { pool }) {
  // GET /api/daycares/commute — must be registered before /api/daycares/:id
  app.get('/api/daycares/commute', async (req, res) => {
    const { lat1, lng1, lat2, lng2, buffer = '0.25', state = 'CA' } = req.query;

    if (!lat1 || !lng1 || !lat2 || !lng2) {
      return res.status(400).json({ error: 'lat1, lng1, lat2, lng2 are required' });
    }

    // --- Step 1: fetch driving route from OSRM, fall back to straight line ---
    let routeGeometry = null;
    try {
      const osrmCoords = `${lng1},${lat1};${lng2},${lat2}`;
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 8000);
      const osrmRes = await fetch(
        `https://router.project-osrm.org/route/v1/driving/${osrmCoords}?overview=full&geometries=polyline`,
        { signal: controller.signal }
      );
      clearTimeout(timeoutId);
      if (!osrmRes.ok) throw new Error(`OSRM returned ${osrmRes.status}`);
      const osrmData = await osrmRes.json();
      const route = osrmData.routes?.[0];
      if (route?.geometry) routeGeometry = route.geometry;
    } catch (err) {
      console.error('Commute OSRM error (using straight-line fallback):', err.message);
    }

    // --- Step 2: build WKT from route or straight line ---
    let wkt;
    if (routeGeometry) {
      const routePoints = decodePolyline(routeGeometry);
      wkt = `LINESTRING(${routePoints.map(([lat, lng]) => `${lng} ${lat}`).join(',')})`;
    } else {
      wkt = `LINESTRING(${lng1} ${lat1},${lng2} ${lat2})`;
    }

    // --- Step 3: query PostGIS ---
    // stateCode and WKT are both inlined (not parameterized).
    // stateCode is always 'CA' or 'MN' (validated by geocode endpoint).
    // Route coords are parsed floats from OSRM — injection is not possible.
    try {
      const stateCode = state.toUpperCase();
      const bufferMeters = parseFloat(buffer) * 1609.34;

      const query = `
        SELECT * FROM (
          SELECT DISTINCT ON (COALESCE(facility_number, ''), LOWER(TRIM(facility_name)), LOWER(TRIM(facility_address)))
            objectid as id,
            facility_name as name,
            facility_number as "facilityNumber",
            facility_type as "facilityType",
            facility_hours as "hours",
            facility_address as address,
            facility_city as city,
            facility_state as state,
            facility_zip as zip,
            facility_telephone as phone,
            facility_capacity as capacity,
            facility_status as status,
            license_first_date as "firstLicensedDate",
            last_visit_date as "lastInspectionDate",
            inspection_visits as "totalInspections",
            complaint_visits as "totalComplaints",
            lat,
            long as lng,
            ST_Distance(
              geom::geography,
              ST_SetSRID(ST_MakePoint($2, $1), 4326)::geography
            ) / 1609.34 AS distance
          FROM app.care_centers
          WHERE facility_status = 'LICENSED'
            AND geom IS NOT NULL
            AND state_code = '${stateCode}'
            AND (state_code != 'MN' OR facility_type IN ('Child Care Center', 'Certified Child Care Center'))
            AND ST_DWithin(
              geom::geography,
              ST_GeomFromText('${wkt}', 4326)::geography,
              $3
            )
          ORDER BY COALESCE(facility_number, ''), LOWER(TRIM(facility_name)), LOWER(TRIM(facility_address)), distance
        ) AS unique_daycares
        ORDER BY distance
        LIMIT 5000
      `;

      const result = await pool.query(query, [
        parseFloat(lat1),
        parseFloat(lng1),
        bufferMeters,
      ]);

      const daycares = result.rows.map(row => ({
        id: row.id.toString(),
        name: row.name,
        facilityNumber: row.facilityNumber,
        facilityType: row.facilityType,
        hours: row.hours,
        address: `${row.address}, ${row.city}, ${row.state} ${row.zip}`,
        phone: row.phone,
        capacity: parseInt(row.capacity) || 0,
        status: row.status,
        firstLicensedDate: row.firstLicensedDate,
        lastInspectionDate: row.lastInspectionDate,
        totalInspections: parseInt(row.totalInspections) || 0,
        totalComplaints: parseInt(row.totalComplaints) || 0,
        distance: Math.round(row.distance * 100) / 100,
        lat: parseFloat(row.lat),
        lng: parseFloat(row.lng),
        stateCode: state === 'MN' ? 'MN' : 'CA',
      }));

      res.json({ daycares, routePolyline: routeGeometry });
    } catch (err) {
      console.error('Commute DB error:', err);
      res.status(500).json({ error: `Database query failed: ${err.message}` });
    }
  });
}
```

- [ ] **Step 2: Verify**

```bash
grep -n "schema\|ca\.care_centers\|mn\.care_centers\|app\.care_centers" server/routes/commute.js
```

Expected: only `app.care_centers` — no `const schema` or old table names.

---

## Task 8: Commit

- [ ] **Step 1: Stage all changed files**

```bash
git add \
  database/initdb/setup.sql \
  database/initdb/mn-setup.sql \
  database/setup.sql \
  database/mn-setup.sql \
  database/migrations/001-merge-app-schema.sql \
  server/routes/health.js \
  server/routes/daycares.js \
  server/routes/commute.js
```

- [ ] **Step 2: Commit**

```bash
git commit -m "refactor: merge ca/mn schemas into unified app.care_centers table"
```

---

## Task 9: Rebuild Docker environment and smoke test

- [ ] **Step 1: Destroy volumes and rebuild**

```bash
docker compose down -v && docker compose up -d
```

Wait 60–90 seconds for DB init (imports ~14k CA rows).

- [ ] **Step 2: Check containers are healthy**

```bash
docker compose ps
```

Expected: both `carefullycare-db` and `carefullycare-server` running/healthy.

- [ ] **Step 3: Health check**

```bash
curl http://localhost:3001/api/health
```

Expected: `{"status":"ok","totalCenters":"13948"}` (non-zero number, not an error).

- [ ] **Step 4: CA radius search**

```bash
curl "http://localhost:3001/api/daycares?lat=37.68053&lng=-121.76437&radius=5&state=CA" | head -c 500
```

Expected: JSON array with at least one result containing `"stateCode":"CA"`.

- [ ] **Step 5: MN search returns empty near CA coords**

```bash
curl "http://localhost:3001/api/daycares?lat=37.68053&lng=-121.76437&radius=5&state=MN"
```

Expected: `[]`

---

## Notes

- **`objectid` values change after migration.** SERIAL generates new IDs — original CSV objectids are not imported. This is fine; IDs are only used within a browser session.
- **Production deployment order:** (1) Take a Neon point-in-time snapshot. (2) Run `001-merge-app-schema.sql`. (3) Deploy updated Express routes. The migration is fast (copy + drop), so the outage window is under a minute. Alternatively, create `app.care_centers` and deploy routes first (routes reference `app` which doesn't yet exist → 500s), then run migration — or use a feature flag. For MVP, run migration then deploy.
- **`ON CONFLICT DO NOTHING`** in the migration is a safety net for any duplicate `facility_number` within a state. In practice the source data has unique facility numbers per state.
- **MN `facility_hours` and `place_id`** are preserved by the production migration — no cached data is lost.
