// Script to fetch hours for daycares from Google Places API
// Usage: node scripts/fetch-hours.js [limit]
// Example: node scripts/fetch-hours.js 10  (process 10 daycares)

import 'dotenv/config';
import pg from 'pg';

const { Pool } = pg;

// Configuration
const API_KEY = process.env.GOOGLE_PLACES_API_KEY;
const DELAY_MS = 200; // Delay between API calls to avoid rate limits

// Database connection
const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://carefullycare:carefullycare123@localhost:15432/carefullycare',
  ssl: process.env.DATABASE_URL ? { rejectUnauthorized: false } : false,
});

// Helper: Sleep function for rate limiting
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// Step 1: Find place_id from Google
async function findPlace(name, city) {
  const searchQuery = encodeURIComponent(`${name} ${city} CA`);
  const url = `https://maps.googleapis.com/maps/api/place/findplacefromtext/json?input=${searchQuery}&inputtype=textquery&fields=place_id,name&key=${API_KEY}`;

  const response = await fetch(url);
  const data = await response.json();

  if (data.status === 'OK' && data.candidates?.length > 0) {
    return data.candidates[0].place_id;
  }
  return null;
}

// Step 2: Get hours from place_id
async function getHours(placeId) {
  const url = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${placeId}&fields=opening_hours&key=${API_KEY}`;

  const response = await fetch(url);
  const data = await response.json();

  if (data.status === 'OK' && data.result?.opening_hours?.weekday_text) {
    // Return first day's hours as simple string, or join all days
    const hours = data.result.opening_hours.weekday_text;
    // Get Monday's hours as the display string (e.g., "8:00 AM – 6:00 PM")
    const mondayHours = hours[0]?.replace('Monday: ', '') || null;
    return mondayHours;
  }
  return null;
}

// Step 3: Update database
async function updateHours(objectId, hours) {
  const result = await pool.query(
    'UPDATE ca.care_centers SET facility_hours = $1 WHERE objectid = $2',
    [hours, objectId]
  );
  return result.rowCount > 0;
}

// Main function
async function main() {
  // Get limit from command line argument (default: 10)
  const limit = parseInt(process.argv[2]) || 10;

  console.log('='.repeat(50));
  console.log('Fetching hours for daycares from Google Places API');
  console.log(`Processing up to ${limit} daycares without hours`);
  console.log('='.repeat(50));

  if (!API_KEY) {
    console.error('Error: GOOGLE_PLACES_API_KEY not set in .env');
    process.exit(1);
  }

  try {
    // Get daycares that don't have hours yet
    const query = `
      SELECT objectid, facility_name, facility_city
      FROM ca.care_centers
      WHERE facility_status = 'LICENSED'
        AND (facility_hours IS NULL OR facility_hours = '')
      LIMIT $1
    `;
    const result = await pool.query(query, [limit]);
    const daycares = result.rows;

    console.log(`Found ${daycares.length} daycares to process\n`);

    let success = 0;
    let failed = 0;
    let notFound = 0;

    for (let i = 0; i < daycares.length; i++) {
      const daycare = daycares[i];
      const progress = `[${i + 1}/${daycares.length}]`;

      console.log(`${progress} Processing: ${daycare.facility_name}`);

      try {
        // Step 1: Find place
        const placeId = await findPlace(daycare.facility_name, daycare.facility_city);

        if (!placeId) {
          console.log(`  ❌ Place not found on Google\n`);
          notFound++;
          await sleep(DELAY_MS);
          continue;
        }

        // Step 2: Get hours
        await sleep(DELAY_MS); // Rate limit between calls
        const hours = await getHours(placeId);

        if (!hours) {
          console.log(`  ❌ No hours available\n`);
          notFound++;
          await sleep(DELAY_MS);
          continue;
        }

        // Step 3: Save to database
        await updateHours(daycare.objectid, hours);
        console.log(`  ✅ Hours saved: ${hours}\n`);
        success++;

      } catch (err) {
        console.log(`  ❌ Error: ${err.message}\n`);
        failed++;
      }

      await sleep(DELAY_MS);
    }

    // Summary
    console.log('='.repeat(50));
    console.log('Summary:');
    console.log(`  ✅ Success: ${success}`);
    console.log(`  ❌ Not found: ${notFound}`);
    console.log(`  ❌ Errors: ${failed}`);
    console.log('='.repeat(50));

  } catch (err) {
    console.error('Database error:', err.message);
  } finally {
    await pool.end();
  }
}

main();
