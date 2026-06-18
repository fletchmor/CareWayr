// Idempotent schema guard run at server startup so a deploy never depends on a
// separate, manually-sequenced migration step. Every statement here MUST be
// additive and idempotent — never destructive. This guarantees that the columns
// the app queries exist before it serves traffic, on any environment (local,
// Render, etc.), regardless of deploy ordering.
//
// The canonical migration lives in database/migrations/; this mirrors only the
// additive parts the running app depends on (it intentionally does NOT delete
// rows — data cleanup stays an explicit, manual operation).

export async function ensureSchema(pool) {
  // 1. The `is_active` column the daycare/commute queries filter on.
  await pool.query(
    `ALTER TABLE app.care_centers ADD COLUMN IF NOT EXISTS is_active boolean;`
  );

  // 2. Backfill any rows that don't have it set yet. After the first run this
  //    updates 0 rows, so it's cheap to run on every boot. It also self-heals
  //    rows added later by a data load that forgot to set is_active.
  await pool.query(`
    UPDATE app.care_centers
    SET is_active = CASE
      WHEN state_code = 'CA'         THEN facility_status = 'LICENSED'
      WHEN state_code IN ('MN','WA') THEN facility_status = 'Active'
      ELSE facility_status = 'OPEN'
    END
    WHERE is_active IS NULL;
  `);

  // 3. Index supporting the is_active filter.
  await pool.query(
    `CREATE INDEX IF NOT EXISTS idx_app_care_centers_is_active ON app.care_centers (is_active);`
  );
}
