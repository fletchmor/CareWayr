-- CarefullyCare Database Setup Script
-- California Child Care Center Data

-- Create schema if it doesn't exist
CREATE SCHEMA IF NOT EXISTS ca;

-- Create PostGIS extension if you haven't already
CREATE EXTENSION IF NOT EXISTS postgis;

-- Drop table if it exists (for clean re-imports)
DROP TABLE IF EXISTS ca.care_centers;

-- Create the care_centers table matching the CSV structure
-- Using TEXT for most fields to handle inconsistent data
CREATE TABLE ca.care_centers (
    objectid INTEGER PRIMARY KEY,
    geom_text TEXT,
    country TEXT,
    facility_type TEXT,
    facility_number TEXT,
    facility_name TEXT,
    licensee TEXT,
    facility_administrator TEXT,
    facility_telephone TEXT,
    facility_address TEXT,
    facility_city TEXT,
    facility_state TEXT,
    facility_zip TEXT,
    county_name TEXT,
    regional_office TEXT,
    facility_capacity TEXT,
    facility_status TEXT,
    license_first_date TEXT,
    closed_date TEXT,
    last_visit_date TEXT,
    inspection_visits TEXT,
    complaint_visits TEXT,
    other_visits TEXT,
    total_visits TEXT,
    citation_numbers TEXT,
    poc_dates TEXT,
    all_visit_dates TEXT,
    inspection_visit_dates TEXT,
    inspect_typea TEXT,
    inspect_typeb TEXT,
    other_visit_dates TEXT,
    other_typea TEXT,
    other_typeb TEXT,
    complaint_info TEXT,
    lat TEXT,
    long TEXT
);

-- Import CSV data (adjust path as needed)
-- Run this from psql or adjust the path to your CSV location
COPY ca.care_centers(
    objectid, geom_text, country, facility_type, facility_number, facility_name,
    licensee, facility_administrator, facility_telephone, facility_address,
    facility_city, facility_state, facility_zip, county_name, regional_office,
    facility_capacity, facility_status, license_first_date, closed_date,
    last_visit_date, inspection_visits, complaint_visits, other_visits,
    total_visits, citation_numbers, poc_dates, all_visit_dates,
    inspection_visit_dates, inspect_typea, inspect_typeb, other_visit_dates,
    other_typea, other_typeb, complaint_info, lat, long
)
FROM '/docker-entrypoint-initdb.d/care_centers_20260128.csv'
WITH (FORMAT csv, HEADER true, QUOTE '"');

-- Add geometry column in WGS84 (EPSG: 4326)
ALTER TABLE ca.care_centers ADD COLUMN geom geometry(Point, 4326);

-- Populate geometry from lat/long columns (cast TEXT to numeric)
UPDATE ca.care_centers
SET geom = ST_SetSRID(ST_MakePoint(long::numeric, lat::numeric), 4326)
WHERE lat IS NOT NULL AND lat != '' AND long IS NOT NULL AND long != '';

-- Create spatial index for fast geographic queries
CREATE INDEX idx_care_centers_geom ON ca.care_centers USING GIST(geom);

-- Create index on facility_status for filtering
CREATE INDEX idx_care_centers_status ON ca.care_centers(facility_status);

-- Create index on county for regional filtering
CREATE INDEX idx_care_centers_county ON ca.care_centers(county_name);

-- Verify import: count total records
SELECT COUNT(*) AS total_centers FROM ca.care_centers;

-- Verify spatial data: count records with valid geometry
SELECT COUNT(*) AS centers_with_geom FROM ca.care_centers WHERE geom IS NOT NULL;

-- Count by status
SELECT facility_status, COUNT(*)
FROM ca.care_centers
GROUP BY facility_status
ORDER BY COUNT(*) DESC;

-- Test query: Find daycares within 10 miles of Sadhana's house (447 McLeod St, Livermore)
-- Coordinates: -121.76437, 37.68053
SELECT
    facility_name,
    facility_address,
    facility_city,
    facility_capacity,
    facility_status,
    license_first_date,
    last_visit_date,
    inspection_visits,
    complaint_visits,
    ST_Distance(
        geom::geography,
        ST_SetSRID(ST_MakePoint(-121.76437, 37.68053), 4326)::geography
    ) / 1609.34 AS distance_miles
FROM ca.care_centers
WHERE facility_status = 'LICENSED'
  AND ST_DWithin(
        geom::geography,
        ST_SetSRID(ST_MakePoint(-121.76437, 37.68053), 4326)::geography,
        16093.4  -- 10 miles in meters
    )
ORDER BY distance_miles
LIMIT 25;
