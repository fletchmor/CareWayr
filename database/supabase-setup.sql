-- CarefullyCare Supabase Setup Script
-- Run this in the Supabase SQL Editor (Dashboard > SQL Editor)

-- Step 1: Enable PostGIS extension (should already be available)
CREATE EXTENSION IF NOT EXISTS postgis;

-- Step 2: Create schema
CREATE SCHEMA IF NOT EXISTS ca;

-- Step 3: Create the care_centers table
-- Note: Remove the DROP TABLE line below if you want to preserve existing data
-- DROP TABLE IF EXISTS ca.care_centers;

CREATE TABLE IF NOT EXISTS ca.care_centers (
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
    long TEXT,
    geom geometry(Point, 4326)
);

-- Step 4: Create indexes
CREATE INDEX IF NOT EXISTS idx_care_centers_geom ON ca.care_centers USING GIST(geom);
CREATE INDEX IF NOT EXISTS idx_care_centers_status ON ca.care_centers(facility_status);
CREATE INDEX IF NOT EXISTS idx_care_centers_county ON ca.care_centers(county_name);
