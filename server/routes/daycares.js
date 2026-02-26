export default function daycareRoutes(app, { pool, GOOGLE_PLACES_API_KEY }) {
  // Resolve DB schema from state abbreviation
  const schemaFor = (state) => (state === 'MN' ? 'mn' : 'ca');

  // Search daycares by location
  app.get('/api/daycares', async (req, res) => {
    try {
      const { lat, lng, radius = 10, limit = 5000, state = 'CA' } = req.query;

      if (!lat || !lng) {
        return res.status(400).json({ error: 'lat and lng are required' });
      }

      const schema = schemaFor(state);
      const radiusMeters = parseFloat(radius) * 1609.34; // miles to meters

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
            last_visit_date as "lastInspectionDate",
            inspection_visits as "totalInspections",
            complaint_visits as "totalComplaints",
            lat,
            long as lng,
            ST_Distance(
              geom::geography,
              ST_SetSRID(ST_MakePoint($2, $1), 4326)::geography
            ) / 1609.34 AS distance
          FROM ${schema}.care_centers
          WHERE facility_status = 'LICENSED'
            AND geom IS NOT NULL
            ${schema === 'mn' ? "AND facility_type IN ('Child Care Center', 'Certified Child Care Center')" : ''}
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
        parseInt(limit),
      ]);

      // Format the response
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
          lastInspectionDate: row.lastInspectionDate,
          totalInspections: parseInt(row.totalInspections) || 0,
          totalComplaints: parseInt(row.totalComplaints) || 0,
          distance: Math.round(row.distance * 100) / 100,
          lat: parseFloat(row.lat),
          lng: parseFloat(row.lng),
          stateCode: state === 'MN' ? 'MN' : 'CA',
        };
      });

      res.json(daycares);
    } catch (err) {
      console.error('Error fetching daycares:', err);
      res.status(500).json({ error: err.message });
    }
  });

  // Get single daycare by ID
  app.get('/api/daycares/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const { state = 'CA' } = req.query;
      const schema = schemaFor(state);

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
          last_visit_date as "lastInspectionDate",
          inspection_visits as "totalInspections",
          complaint_visits as "totalComplaints",
          total_visits as "totalVisits",
          county_name as county,
          facility_hours as hours,
          lat,
          long as lng
        FROM ${schema}.care_centers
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
        lastInspectionDate: row.lastInspectionDate,
        totalInspections: parseInt(row.totalInspections) || 0,
        totalComplaints: parseInt(row.totalComplaints) || 0,
        totalVisits: parseInt(row.totalVisits) || 0,
        county: row.county,
        lat: parseFloat(row.lat),
        lng: parseFloat(row.lng),
        stateCode: state === 'MN' ? 'MN' : 'CA',
      });
    } catch (err) {
      console.error('Error fetching daycare:', err);
      res.status(500).json({ error: err.message });
    }
  });

  // Fetch hours from DB or Google Places, storing result for next time
  app.get('/api/daycares/:id/hours', async (req, res) => {
    try {
      const { id } = req.params;
      const { state = 'CA' } = req.query;
      const schema = schemaFor(state);
      const stateAbbr = state === 'MN' ? 'MN' : 'CA';

      const dbResult = await pool.query(
        `SELECT facility_name, facility_city, facility_hours, place_id FROM ${schema}.care_centers WHERE objectid = $1`,
        [parseInt(id)]
      );

      if (dbResult.rows.length === 0) {
        return res.status(404).json({ error: 'Daycare not found' });
      }

      const row = dbResult.rows[0];

      // Return hours if already cached in DB
      if (row.facility_hours) {
        return res.json({ hours: row.facility_hours });
      }

      if (!GOOGLE_PLACES_API_KEY) {
        return res.json({ hours: null });
      }

      // Get or fetch place_id (place_id caching is ToS-compliant)
      let placeId = row.place_id;
      if (!placeId) {
        const searchQuery = encodeURIComponent(`${row.facility_name} ${row.facility_city} ${stateAbbr}`);
        const findRes = await fetch(
          `https://maps.googleapis.com/maps/api/place/findplacefromtext/json?input=${searchQuery}&inputtype=textquery&fields=place_id&key=${GOOGLE_PLACES_API_KEY}`
        );
        const findData = await findRes.json();

        if (findData.status !== 'OK' || !findData.candidates?.length) {
          return res.json({ hours: null });
        }

        placeId = findData.candidates[0].place_id;
        await pool.query(
          `UPDATE ${schema}.care_centers SET place_id = $1 WHERE objectid = $2`,
          [placeId, parseInt(id)]
        );
      }

      // Fetch hours from Places Details
      const detailsRes = await fetch(
        `https://maps.googleapis.com/maps/api/place/details/json?place_id=${placeId}&fields=opening_hours&key=${GOOGLE_PLACES_API_KEY}`
      );
      const detailsData = await detailsRes.json();

      const weekdayText = detailsData.result?.opening_hours?.weekday_text;
      const hours = weekdayText?.length ? weekdayText.join('\n') : null;

      if (hours) {
        await pool.query(
          `UPDATE ${schema}.care_centers SET facility_hours = $1 WHERE objectid = $2`,
          [hours, parseInt(id)]
        );
      }

      res.json({ hours });
    } catch (err) {
      console.error('Error fetching hours:', err);
      res.status(500).json({ error: err.message });
    }
  });

  // Update facility hours in database
  app.post('/api/daycares/:id/hours', async (req, res) => {
    try {
      const { id } = req.params;
      const { hours, state = 'CA' } = req.body;
      const schema = schemaFor(state);

      if (!hours) {
        return res.status(400).json({ error: 'hours are required' });
      }

      const result = await pool.query(
        `UPDATE ${schema}.care_centers SET facility_hours = $1 WHERE objectid = $2`,
        [hours, parseInt(id)]
      );

      if (result.rowCount === 0) {
        return res.status(404).json({ error: 'Daycare not found' });
      }

      res.json({
        success: true,
        message: 'Hours updated',
        id: id,
        hours: hours
      });
    } catch (err) {
      console.error('Error updating hours:', err);
      res.status(500).json({ error: err.message });
    }
  });
}
