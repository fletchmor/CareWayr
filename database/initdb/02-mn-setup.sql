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
