-- Migration 002: Schema cleanup
-- - Drop CDSS-redundant columns (sourced live from /api/facilities/:id/reports)
-- - Rename inspect_typea/b to inspect_subs/unsubs
-- - Add geom_text, date_loaded, email_address

BEGIN;

ALTER TABLE app.care_centers
  ADD COLUMN IF NOT EXISTS state_code TEXT NOT NULL DEFAULT 'CA';

ALTER TABLE app.care_centers
  ADD COLUMN IF NOT EXISTS objectid SERIAL;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'app.care_centers'::regclass
      AND contype = 'p'
  ) THEN
    ALTER TABLE app.care_centers ADD PRIMARY KEY (objectid);
  END IF;
END $$;

ALTER TABLE app.care_centers
  ADD COLUMN IF NOT EXISTS geom_text     TEXT,
  ADD COLUMN IF NOT EXISTS date_loaded   DATE,
  ADD COLUMN IF NOT EXISTS email_address TEXT;



ALTER TABLE app.care_centers
  DROP COLUMN IF EXISTS country;


ALTER TABLE app.care_centers RENAME COLUMN inspect_typea TO inspect_subs;
ALTER TABLE app.care_centers RENAME COLUMN inspect_typeb TO inspect_unsubs;

ALTER TABLE app.care_centers
  DROP COLUMN IF EXISTS closed_date,
  DROP COLUMN IF EXISTS last_visit_date,
  DROP COLUMN IF EXISTS inspection_visits,
  DROP COLUMN IF EXISTS complaint_visits,
  DROP COLUMN IF EXISTS other_visits,
  DROP COLUMN IF EXISTS total_visits,
  DROP COLUMN IF EXISTS citation_numbers,
  DROP COLUMN IF EXISTS poc_dates,
  DROP COLUMN IF EXISTS all_visit_dates,
  DROP COLUMN IF EXISTS inspection_visit_dates,
  DROP COLUMN IF EXISTS other_visit_dates,
  DROP COLUMN IF EXISTS other_typea,
  DROP COLUMN IF EXISTS other_typeb,
  DROP COLUMN IF EXISTS complaint_info;

-- ============================================================
-- 6. Validate
-- ============================================================

DO $$
DECLARE
  col_count INT;
BEGIN
  SELECT COUNT(*) INTO col_count
  FROM information_schema.columns
  WHERE table_schema = 'app' AND table_name = 'care_centers';

  RAISE NOTICE 'app.care_centers now has % columns', col_count;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'app' AND table_name = 'care_centers' AND column_name = 'state_code') THEN
    RAISE EXCEPTION 'state_code is missing';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'app' AND table_name = 'care_centers' AND column_name = 'geom') THEN
    RAISE EXCEPTION 'geom is missing';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'app' AND table_name = 'care_centers' AND column_name = 'inspect_subs') THEN
    RAISE EXCEPTION 'inspect_subs is missing — rename may have failed';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'app' AND table_name = 'care_centers' AND column_name = 'inspect_unsubs') THEN
    RAISE EXCEPTION 'inspect_unsubs is missing — rename may have failed';
  END IF;

  RAISE NOTICE 'Migration 002 complete.';
END $$;

COMMIT;
