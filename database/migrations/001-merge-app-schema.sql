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
