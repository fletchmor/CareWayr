import redis from '../redis.js';

export default function daycareRoutes(app, { pool, GOOGLE_PLACES_API_KEY }) {

  // Search daycares by location
  app.get('/api/daycares', async (req, res) => {
    try {
      const { lat, lng, radius = 10, limit = 5000, state = 'CA' } = req.query;

      if (!lat || !lng) {
        return res.status(400).json({ error: 'lat and lng are required' });
      }

      const safeRadius = Math.min(Math.abs(parseFloat(radius) || 10), 50);
      const safeLimit = Math.min(Math.abs(parseInt(limit) || 5000), 5000);

      // Round to 3 decimal places (~100m) for cache key so nearby searches share results
      const rLat = parseFloat(parseFloat(lat).toFixed(3));
      const rLng = parseFloat(parseFloat(lng).toFixed(3));
      const cacheKey = `daycares:v2:${rLat}:${rLng}:${safeRadius}:${state.toUpperCase()}`;
      const cached = await redis.get(cacheKey);
      if (cached) {
        return res.json(cached);
      }

      const radiusMeters = safeRadius * 1609.34;

      const query = `
        SELECT * FROM (
          SELECT DISTINCT ON (COALESCE(facility_number, ''), LOWER(TRIM(facility_name)), LOWER(TRIM(facility_address)))
            objectid as id,
            facility_name as name,
            facility_number as "facilityNumber",
            facility_type as "facilityType",
            facility_hours as "hours",
            facility_address as address,
            facility_city as city,
            facility_state as state,
            facility_zip as zip,
            facility_telephone as phone,
            facility_capacity as capacity,
            facility_status as status,
            license_first_date as "firstLicensedDate",
            ST_Y(geom) as lat,
            ST_X(geom) as lng,
            ST_Distance(
              geom::geography,
              ST_SetSRID(ST_MakePoint($2, $1), 4326)::geography
            ) / 1609.34 AS distance
          FROM app.care_centers
          WHERE geom IS NOT NULL
            AND state_code = $5
            AND (
              (state_code IN ('CA', 'MN') AND facility_status = 'LICENSED') OR
              (state_code = 'WA' AND facility_status = 'Active')
            )
            AND (
              state_code = 'CA' OR
              (state_code = 'MN' AND facility_type IN ('Child Care Center', 'Certified Child Care Center')) OR
              state_code = 'WA'
            )
            AND ST_DWithin(
              geom::geography,
              ST_SetSRID(ST_MakePoint($2, $1), 4326)::geography,
              $3
            )
          ORDER BY COALESCE(facility_number, ''), LOWER(TRIM(facility_name)), LOWER(TRIM(facility_address)), distance
        ) AS unique_daycares
        ORDER BY distance
        LIMIT $4
      `;

      const result = await pool.query(query, [
        parseFloat(lat),
        parseFloat(lng),
        radiusMeters,
        safeLimit,
        state.toUpperCase(),
      ]);

      const daycares = result.rows.map(row => {
        const capacity = parseInt(row.capacity) || 0;
        return {
          id: row.id.toString(),
          name: row.name,
          facilityNumber: row.facilityNumber,
          facilityType: row.facilityType,
          hours: row.hours,
          address: `${row.address}, ${row.city}, ${row.state} ${row.zip}`,
          phone: row.phone,
          capacity: capacity,
          status: row.status,
          firstLicensedDate: row.firstLicensedDate,
          distance: Math.round(row.distance * 100) / 100,
          lat: parseFloat(row.lat),
          lng: parseFloat(row.lng),
          stateCode: state === 'MN' ? 'MN' : state === 'WA' ? 'WA' : 'CA',
        };
      });

      // Cache for 6 hours — daycare data changes infrequently
      await redis.set(cacheKey, daycares, { ex: 60 * 60 * 6 });

      res.json(daycares);
    } catch (err) {
      console.error('Error fetching daycares:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Get single daycare by ID
  app.get('/api/daycares/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const { state = 'CA' } = req.query;

      const query = `
        SELECT
          objectid as id,
          facility_name as name,
          facility_number as "facilityNumber",
          facility_type as "facilityType",
          facility_address as address,
          facility_city as city,
          facility_state as state,
          facility_zip as zip,
          facility_telephone as phone,
          facility_capacity as capacity,
          facility_status as status,
          licensee,
          facility_administrator as administrator,
          license_first_date as "firstLicensedDate",
          county_name as county,
          facility_hours as hours,
          COALESCE(lat::float, ST_Y(geom)) as lat,
          COALESCE(long::float, ST_X(geom)) as lng
        FROM app.care_centers
        WHERE objectid = $1
      `;

      const result = await pool.query(query, [parseInt(id)]);

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Daycare not found' });
      }

      const row = result.rows[0];
      res.json({
        id: row.id.toString(),
        name: row.name,
        facilityNumber: row.facilityNumber,
        facilityType: row.facilityType,
        hours: row.hours || null,
        address: `${row.address}, ${row.city}, ${row.state} ${row.zip}`,
        phone: row.phone,
        capacity: parseInt(row.capacity) || 0,
        status: row.status,
        licensee: row.licensee,
        administrator: row.administrator,
        firstLicensedDate: row.firstLicensedDate,
        county: row.county,
        lat: parseFloat(row.lat),
        lng: parseFloat(row.lng),
        stateCode: state === 'MN' ? 'MN' : state === 'WA' ? 'WA' : 'CA',
      });
    } catch (err) {
      console.error('Error fetching daycare:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Fetch hours from DB or Google Places, storing result for next time
  app.get('/api/daycares/:id/hours', async (req, res) => {
    try {
      const { id } = req.params;
      const { state = 'CA' } = req.query;
      const stateAbbr = state === 'MN' ? 'MN' : state === 'WA' ? 'WA' : 'CA';

      const dbResult = await pool.query(
        `SELECT facility_name, facility_city, facility_hours, facility_telephone, place_id FROM app.care_centers WHERE objectid = $1`,
        [parseInt(id)]
      );

      if (dbResult.rows.length === 0) {
        return res.status(404).json({ error: 'Daycare not found' });
      }

      const row = dbResult.rows[0];

      if (row.facility_hours && row.facility_telephone) {
        return res.json({ hours: row.facility_hours, phone: row.facility_telephone });
      }

      if (!GOOGLE_PLACES_API_KEY) {
        return res.json({ hours: row.facility_hours || null, phone: row.facility_telephone || null });
      }

      let placeId = row.place_id;
      if (!placeId) {
        const searchQuery = encodeURIComponent(`${row.facility_name} ${row.facility_city} ${stateAbbr}`);
        const findRes = await fetch(
          `https://maps.googleapis.com/maps/api/place/findplacefromtext/json?input=${searchQuery}&inputtype=textquery&fields=place_id&key=${GOOGLE_PLACES_API_KEY}`
        );
        const findData = await findRes.json();

        if (findData.status !== 'OK' || !findData.candidates?.length) {
          return res.json({ hours: row.facility_hours || null, phone: row.facility_telephone || null });
        }

        placeId = findData.candidates[0].place_id;
        await pool.query(
          `UPDATE app.care_centers SET place_id = $1 WHERE objectid = $2`,
          [placeId, parseInt(id)]
        );
      }

      const detailsRes = await fetch(
        `https://maps.googleapis.com/maps/api/place/details/json?place_id=${placeId}&fields=opening_hours,formatted_phone_number&key=${GOOGLE_PLACES_API_KEY}`
      );
      const detailsData = await detailsRes.json();

      const weekdayText = detailsData.result?.opening_hours?.weekday_text;
      const hours = weekdayText?.length ? weekdayText.join('\n') : null;
      const phone = detailsData.result?.formatted_phone_number || null;

      const updates = [];
      const values = [];
      if (hours && !row.facility_hours) {
        updates.push(`facility_hours = $${updates.length + 1}`);
        values.push(hours);
      }
      if (phone && !row.facility_telephone) {
        updates.push(`facility_telephone = $${updates.length + 1}`);
        values.push(phone);
      }
      if (updates.length > 0) {
        values.push(parseInt(id));
        await pool.query(
          `UPDATE app.care_centers SET ${updates.join(', ')} WHERE objectid = $${values.length}`,
          values
        );
      }

      res.json({ hours: hours || row.facility_hours || null, phone: phone || row.facility_telephone || null });
    } catch (err) {
      console.error('Error fetching hours:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

}
