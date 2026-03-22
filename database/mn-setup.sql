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
