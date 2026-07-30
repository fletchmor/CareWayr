-- 003-add-is-active.sql
-- 50-state expansion: normalize the "active facility" rule into a single column.
-- Idempotent and additive. Run on dev branch first, then prod (see plan Task 9).

-- 1. Add the column (metadata-only, instant)
ALTER TABLE app.care_centers ADD COLUMN IF NOT EXISTS is_active boolean;

-- 2. Backfill the active rule:
--    CA -> LICENSED
--    MN -> LICENSED + center types only (production MN is licensing data;
--          Family Child Care stays hidden — exact parity with the
--          pre-50-state visibility rule so a backfill never changes what
--          MN users see)
--    WA -> Active
--    every other state -> OPEN (the only status those states carry)
UPDATE app.care_centers
SET is_active = CASE
  WHEN state_code = 'CA' THEN facility_status = 'LICENSED'
  WHEN state_code = 'MN' THEN facility_status = 'LICENSED'
    AND facility_type IN ('Child Care Center', 'Certified Child Care Center')
  WHEN state_code = 'WA' THEN facility_status = 'Active'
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
