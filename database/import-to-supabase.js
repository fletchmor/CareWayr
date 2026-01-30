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

async function importData() {
  console.log('Starting import to Supabase...');

  try {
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
        const columns = [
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

        for (const col of columns) {
          values.push(row[col] || null);
          rowPlaceholders.push(`$${paramIndex++}`);
        }
        placeholders.push(`(${rowPlaceholders.join(', ')})`);
      }

      const query = `
        INSERT INTO ca.care_centers (
          objectid, geom_text, country, facility_type, facility_number,
          facility_name, licensee, facility_administrator, facility_telephone,
          facility_address, facility_city, facility_state, facility_zip,
          county_name, regional_office, facility_capacity, facility_status,
          license_first_date, closed_date, last_visit_date, inspection_visits,
          complaint_visits, other_visits, total_visits, citation_numbers,
          poc_dates, all_visit_dates, inspection_visit_dates, inspect_typea,
          inspect_typeb, other_visit_dates, other_typea, other_typeb,
          complaint_info, lat, long
        ) VALUES ${placeholders.join(', ')}
        ON CONFLICT (objectid) DO NOTHING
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
        AND geom IS NULL
    `);

    // Verify
    const countResult = await pool.query('SELECT COUNT(*) FROM ca.care_centers');
    const geomResult = await pool.query('SELECT COUNT(*) FROM ca.care_centers WHERE geom IS NOT NULL');

    console.log('\\nImport complete!');
    console.log(`Total records: ${countResult.rows[0].count}`);
    console.log(`Records with geometry: ${geomResult.rows[0].count}`);

  } catch (err) {
    console.error('Error during import:', err);
    throw err;
  } finally {
    await pool.end();
  }
}

importData();
