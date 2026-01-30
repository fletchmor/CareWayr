import pg from 'pg';
import fs from 'fs';
import { parse } from 'csv-parse/sync';
import 'dotenv/config';

const { Pool } = pg;

// Get database URL from environment or command line
const DATABASE_URL = process.env.DATABASE_URL || process.argv[2];

if (!DATABASE_URL) {
  console.error('Error: DATABASE_URL environment variable or connection string argument required');
  console.error('Usage: node import-to-supabase.js "postgresql://user:password@host:5432/database"');
  process.exit(1);
}

const pool = new Pool({
  connectionString: DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

// Map CSV column names (with spaces) to database column names (with underscores)
const columnMapping = {
  'objectid': 'objectid',
  'geom': 'geom_text',
  'country': 'country',
  'facility type': 'facility_type',
  'facility number': 'facility_number',
  'facility name': 'facility_name',
  'licensee': 'licensee',
  'facility administrator': 'facility_administrator',
  'facility telephone number': 'facility_telephone',
  'facility address': 'facility_address',
  'facility city': 'facility_city',
  'facility state': 'facility_state',
  'facility zip': 'facility_zip',
  'county name': 'county_name',
  'regional office': 'regional_office',
  'facility capacity': 'facility_capacity',
  'facility status': 'facility_status',
  'license first date': 'license_first_date',
  'closed date': 'closed_date',
  'last visit date': 'last_visit_date',
  'inspection visits': 'inspection_visits',
  'complaint visits': 'complaint_visits',
  'other visits': 'other_visits',
  'total visits': 'total_visits',
  'citation numbers': 'citation_numbers',
  'poc dates': 'poc_dates',
  'all visit dates': 'all_visit_dates',
  'inspection visit dates': 'inspection_visit_dates',
  'inspect typea': 'inspect_typea',
  'inspect typeb': 'inspect_typeb',
  'other visit dates': 'other_visit_dates',
  'other typea': 'other_typea',
  'other typeb': 'other_typeb',
  'complaint info- date, #sub aleg, # inc aleg, # uns aleg, # type': 'complaint_info',
  'lat': 'lat',
  'long': 'long',
};

const dbColumns = [
  'objectid', 'geom_text', 'country', 'facility_type', 'facility_number',
  'facility_name', 'licensee', 'facility_administrator', 'facility_telephone',
  'facility_address', 'facility_city', 'facility_state', 'facility_zip',
  'county_name', 'regional_office', 'facility_capacity', 'facility_status',
  'license_first_date', 'closed_date', 'last_visit_date', 'inspection_visits',
  'complaint_visits', 'other_visits', 'total_visits', 'citation_numbers',
  'poc_dates', 'all_visit_dates', 'inspection_visit_dates', 'inspect_typea',
  'inspect_typeb', 'other_visit_dates', 'other_typea', 'other_typeb',
  'complaint_info', 'lat', 'long'
];

// Reverse mapping: db column -> csv column
const csvColumnForDb = {};
for (const [csvCol, dbCol] of Object.entries(columnMapping)) {
  csvColumnForDb[dbCol] = csvCol;
}

async function importData() {
  console.log('Starting import to Supabase...');

  try {
    // Clear existing data first
    console.log('Clearing existing data...');
    await pool.query('DELETE FROM ca.care_centers');

    // Read CSV file
    console.log('Reading CSV file...');
    const csvPath = new URL('./care_centers_20260128.csv', import.meta.url);
    const csvContent = fs.readFileSync(csvPath, 'utf-8');

    const records = parse(csvContent, {
      columns: true,
      skip_empty_lines: true,
      relax_quotes: true,
      relax_column_count: true,
    });

    console.log(`Found ${records.length} records in CSV`);
    console.log('CSV columns:', Object.keys(records[0]));

    // Insert in batches of 500
    const batchSize = 500;
    let inserted = 0;

    for (let i = 0; i < records.length; i += batchSize) {
      const batch = records.slice(i, i + batchSize);

      const values = [];
      const placeholders = [];
      let paramIndex = 1;

      for (const row of batch) {
        const rowPlaceholders = [];

        for (const dbCol of dbColumns) {
          const csvCol = csvColumnForDb[dbCol];
          const value = row[csvCol] || null;
          values.push(value);
          rowPlaceholders.push(`$${paramIndex++}`);
        }
        placeholders.push(`(${rowPlaceholders.join(', ')})`);
      }

      const query = `
        INSERT INTO ca.care_centers (${dbColumns.join(', ')})
        VALUES ${placeholders.join(', ')}
        ON CONFLICT (objectid) DO UPDATE SET
          facility_name = EXCLUDED.facility_name,
          facility_status = EXCLUDED.facility_status,
          facility_address = EXCLUDED.facility_address,
          facility_city = EXCLUDED.facility_city,
          facility_state = EXCLUDED.facility_state,
          facility_zip = EXCLUDED.facility_zip,
          facility_telephone = EXCLUDED.facility_telephone,
          facility_capacity = EXCLUDED.facility_capacity,
          license_first_date = EXCLUDED.license_first_date,
          last_visit_date = EXCLUDED.last_visit_date,
          inspection_visits = EXCLUDED.inspection_visits,
          complaint_visits = EXCLUDED.complaint_visits
      `;

      await pool.query(query, values);
      inserted += batch.length;
      console.log(`Inserted ${inserted}/${records.length} records...`);
    }

    // Update geometry column
    console.log('Updating geometry column...');
    await pool.query(`
      UPDATE ca.care_centers
      SET geom = ST_SetSRID(ST_MakePoint(long::numeric, lat::numeric), 4326)
      WHERE lat IS NOT NULL AND lat != '' AND long IS NOT NULL AND long != ''
    `);

    // Verify
    const countResult = await pool.query('SELECT COUNT(*) FROM ca.care_centers');
    const geomResult = await pool.query('SELECT COUNT(*) FROM ca.care_centers WHERE geom IS NOT NULL');
    const statusResult = await pool.query("SELECT COUNT(*) FROM ca.care_centers WHERE facility_status = 'LICENSED'");

    console.log('\nImport complete!');
    console.log(`Total records: ${countResult.rows[0].count}`);
    console.log(`Records with geometry: ${geomResult.rows[0].count}`);
    console.log(`Licensed facilities: ${statusResult.rows[0].count}`);

  } catch (err) {
    console.error('Error during import:', err);
    throw err;
  } finally {
    await pool.end();
  }
}

importData();
