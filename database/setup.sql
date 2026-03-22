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
