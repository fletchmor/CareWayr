/**
 * Load Overture Maps places data into ca.workplaces table.
 *
 * Usage:
 *   DATABASE_URL=... node scripts/load-overture-workplaces.js ca_places.geojsonseq
 *
 * Download data first:
 *   overturemaps download --bbox="-124.48,32.53,-114.13,42.01" -f geojsonseq --type=place -o ca_places.geojsonseq
 */

import fs from 'fs';
import readline from 'readline';
import pg from 'pg';

const { Pool } = pg;

// Top-level taxonomy categories to include as "workplaces"
const INCLUDE_TOP_LEVEL = new Set([
  'services_and_business',
  'health_and_medical',
  'retail',
  'public_service_and_government',
]);

const BATCH_SIZE = 1000;

async function main() {
  const filePath = process.argv[2];
  if (!filePath) {
    console.error('Usage: node load-overture-workplaces.js <path-to-geojsonseq-file>');
    process.exit(1);
  }

  if (!fs.existsSync(filePath)) {
    console.error(`File not found: ${filePath}`);
    process.exit(1);
  }

  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const client = await pool.connect();

  try {
    console.log('Creating table if not exists...');
    await client.query(`
      CREATE TABLE IF NOT EXISTS ca.workplaces (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        category TEXT,
        address TEXT,
        lat DOUBLE PRECISION NOT NULL,
        lng DOUBLE PRECISION NOT NULL,
        geom GEOMETRY(Point, 4326)
      )
    `);
    await client.query(`
      CREATE INDEX IF NOT EXISTS ca_workplaces_geom_idx ON ca.workplaces USING GIST(geom)
    `);
    console.log('Table ready. Loading data...');

    const rl = readline.createInterface({
      input: fs.createReadStream(filePath),
      crlfDelay: Infinity,
    });

    let batch = [];
    let inserted = 0;
    let skipped = 0;

    const flushBatch = async () => {
      if (batch.length === 0) return;

      const placeholders = batch.map((_, i) => {
        const b = i * 6;
        return `($${b + 1}, $${b + 2}, $${b + 3}, $${b + 4}, $${b + 5}, $${b + 6}, ST_SetSRID(ST_MakePoint($${b + 6}, $${b + 5}), 4326))`;
      }).join(', ');

      const params = batch.flatMap(r => [r.id, r.name, r.category, r.address, r.lat, r.lng]);

      await client.query(
        `INSERT INTO ca.workplaces (id, name, category, address, lat, lng, geom)
         VALUES ${placeholders}
         ON CONFLICT (id) DO NOTHING`,
        params
      );

      inserted += batch.length;
      batch = [];

      if (inserted % 10000 === 0) {
        console.log(`  Inserted ${inserted.toLocaleString()} workplaces...`);
      }
    };

    for await (const line of rl) {
      if (!line.trim()) continue;

      let feature;
      try {
        feature = JSON.parse(line);
      } catch {
        skipped++;
        continue;
      }

      const props = feature.properties;

      // Skip closed/inactive places
      if (props.operating_status && props.operating_status !== 'open') {
        skipped++;
        continue;
      }

      // Filter by top-level taxonomy category
      const topLevel = props.taxonomy?.hierarchy?.[0];
      if (!topLevel || !INCLUDE_TOP_LEVEL.has(topLevel)) {
        skipped++;
        continue;
      }

      const name = props.names?.primary;
      if (!name) {
        skipped++;
        continue;
      }

      const [lng, lat] = feature.geometry.coordinates;
      const id = props.id;
      const category = props.categories?.primary || props.taxonomy?.primary || 'business';

      // Address: prefer freeform, fall back to locality
      const addrObj = props.addresses?.[0];
      const address = addrObj?.freeform || addrObj?.locality || null;

      batch.push({ id, name, category, address, lat, lng });

      if (batch.length >= BATCH_SIZE) {
        await flushBatch();
      }
    }

    await flushBatch();

    console.log(`\nDone.`);
    console.log(`  Inserted: ${inserted.toLocaleString()}`);
    console.log(`  Skipped:  ${skipped.toLocaleString()}`);
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
