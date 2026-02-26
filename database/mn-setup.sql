-- CarefullyCare Database Setup Script
-- Minnesota Child Care Center Data
-- Source: MN Geospatial Commons shp_econ_child_care shapefile

-- Create schema
CREATE SCHEMA IF NOT EXISTS mn;

-- Enable PostGIS (if not already enabled)
CREATE EXTENSION IF NOT EXISTS postgis;

-- Drop table if re-importing
DROP TABLE IF EXISTS mn.care_centers;

-- Create the care_centers table mirroring ca.care_centers schema.
-- MN shapefile column mappings:
--   License_Number  → facility_number
--   License_Type    → facility_type
--   Name_of_Program → facility_name
--   AddressLine1    → facility_address
--   City            → facility_city
--   State           → facility_state  (always 'MN')
--   Zip             → facility_zip
--   X (longitude)   → long
--   Y (latitude)    → lat
-- Columns with no MN equivalent default to 0 / NULL.
CREATE TABLE mn.care_centers (
    objectid SERIAL PRIMARY KEY,
    facility_type TEXT,
    facility_number TEXT,
    facility_name TEXT,
    facility_telephone TEXT,
    facility_address TEXT,
    facility_city TEXT,
    facility_state TEXT DEFAULT 'MN',
    facility_zip TEXT,
    county_name TEXT,
    facility_capacity TEXT,
    facility_status TEXT,
    license_first_date TEXT,
    last_visit_date TEXT,
    inspection_visits TEXT DEFAULT '0',
    complaint_visits TEXT DEFAULT '0',
    total_visits TEXT DEFAULT '0',
    lat TEXT,
    long TEXT,
    facility_hours TEXT,
    place_id TEXT
);

-- -------------------------------------------------------------------------
-- After converting the shapefile with ogr2ogr, load the CSV:
--
--   ogr2ogr -f CSV mn_childcare.csv econ_child_care.shp -lco GEOMETRY=AS_XY
--
-- Then run (adjust column mapping as needed for the actual CSV headers):
--
-- COPY mn.care_centers (
--     facility_number, facility_type, facility_name,
--     facility_telephone, facility_address, facility_city, facility_zip,
--     county_name, facility_capacity, facility_status, license_first_date,
--     long, lat
-- )
-- FROM '/path/to/mn_childcare.csv'
-- WITH (FORMAT csv, HEADER true, QUOTE '"');
--
-- Verify column names match exactly against the actual CSV headers after
-- running ogr2ogr.  The MN shapefile field names may differ slightly.
-- -------------------------------------------------------------------------

-- Add PostGIS geometry column (WGS84 / EPSG:4326)
ALTER TABLE mn.care_centers ADD COLUMN geom geometry(Point, 4326);

-- Populate geometry from lat/long columns
UPDATE mn.care_centers
SET geom = ST_SetSRID(ST_MakePoint(long::numeric, lat::numeric), 4326)
WHERE lat IS NOT NULL AND lat != '' AND long IS NOT NULL AND long != '';

-- Spatial index for geographic queries
CREATE INDEX idx_mn_care_centers_geom ON mn.care_centers USING GIST(geom);

-- Status index for filtering
CREATE INDEX idx_mn_care_centers_status ON mn.care_centers(facility_status);

-- Verify
SELECT COUNT(*) AS total_mn_centers FROM mn.care_centers;
SELECT COUNT(*) AS mn_centers_with_geom FROM mn.care_centers WHERE geom IS NOT NULL;
SELECT facility_status, COUNT(*) FROM mn.care_centers GROUP BY facility_status ORDER BY COUNT(*) DESC;
