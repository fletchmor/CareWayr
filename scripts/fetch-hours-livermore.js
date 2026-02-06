// Fetch hours specifically for Livermore-area daycares
import 'dotenv/config';
import pg from 'pg';

const { Pool } = pg;
const API_KEY = process.env.GOOGLE_PLACES_API_KEY;
const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://carefullycare:carefullycare123@localhost:15432/carefullycare',
  ssl: process.env.DATABASE_URL ? { rejectUnauthorized: false } : false,
});

const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

async function findPlace(name, city) {
  const searchQuery = encodeURIComponent(`${name} ${city} CA`);
  const url = `https://maps.googleapis.com/maps/api/place/findplacefromtext/json?input=${searchQuery}&inputtype=textquery&fields=place_id&key=${API_KEY}`;
  const response = await fetch(url);
  const data = await response.json();
  return data.candidates?.[0]?.place_id || null;
}

async function getHours(placeId) {
  const url = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${placeId}&fields=opening_hours&key=${API_KEY}`;
  const response = await fetch(url);
  const data = await response.json();
  return data.result?.opening_hours?.weekday_text?.[0]?.replace('Monday: ', '') || null;
}

async function main() {
  console.log('Fetching hours for Livermore-area daycares...\n');

  // Get Livermore-area daycares without hours (within ~25 miles)
  const result = await pool.query(`
    SELECT objectid, facility_name, facility_city
    FROM ca.care_centers
    WHERE facility_status = 'LICENSED'
      AND (facility_hours IS NULL OR facility_hours = '')
      AND ST_DWithin(
        geom::geography,
        ST_SetSRID(ST_MakePoint(-121.76, 37.68), 4326)::geography,
        40000
      )
    LIMIT 50
  `);

  console.log(`Found ${result.rows.length} daycares to update\n`);

  let success = 0;
  let notFound = 0;

  for (let i = 0; i < result.rows.length; i++) {
    const d = result.rows[i];
    console.log(`[${i + 1}/${result.rows.length}] ${d.facility_name}`);

    const placeId = await findPlace(d.facility_name, d.facility_city);
    if (!placeId) {
      console.log('  ❌ Not found on Google\n');
      notFound++;
      await sleep(200);
      continue;
    }

    await sleep(200);
    const hours = await getHours(placeId);

    if (!hours) {
      console.log('  ❌ No hours available\n');
      notFound++;
      await sleep(200);
      continue;
    }

    await pool.query('UPDATE ca.care_centers SET facility_hours = $1 WHERE objectid = $2', [hours, d.objectid]);
    console.log(`  ✅ ${hours}\n`);
    success++;
    await sleep(200);
  }

  console.log('='.repeat(40));
  console.log(`Success: ${success}`);
  console.log(`Not found: ${notFound}`);

  await pool.end();
}

main();
