// Decode OSRM polyline5 format into [lat, lng] pairs
function decodePolyline(encoded) {
  const points = [];
  let index = 0, lat = 0, lng = 0;
  while (index < encoded.length) {
    let shift = 0, result = 0, byte;
    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);
    lat += result & 1 ? ~(result >> 1) : result >> 1;
    shift = 0; result = 0;
    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);
    lng += result & 1 ? ~(result >> 1) : result >> 1;
    points.push([lat / 1e5, lng / 1e5]);
  }
  return points;
}

const VALID_STATES = new Set(['CA', 'MN', 'WA']);

export default function commuteRoutes(app, { pool }) {
  // GET /api/daycares/commute — must be registered before /api/daycares/:id
  app.get('/api/daycares/commute', async (req, res) => {
    const { lat1, lng1, lat2, lng2, buffer = '0.5', state = 'CA' } = req.query;

    if (!lat1 || !lng1 || !lat2 || !lng2) {
      return res.status(400).json({ error: 'lat1, lng1, lat2, lng2 are required' });
    }

    // C2: Parse and validate all coordinates before any use (prevents WKT injection in fallback path)
    const pLat1 = parseFloat(lat1), pLng1 = parseFloat(lng1);
    const pLat2 = parseFloat(lat2), pLng2 = parseFloat(lng2);
    if ([pLat1, pLng1, pLat2, pLng2].some(v => !isFinite(v))) {
      return res.status(400).json({ error: 'Invalid coordinates' });
    }
    if (pLat1 < -90 || pLat1 > 90 || pLat2 < -90 || pLat2 > 90) {
      return res.status(400).json({ error: 'Latitude out of range' });
    }
    if (pLng1 < -180 || pLng1 > 180 || pLng2 < -180 || pLng2 > 180) {
      return res.status(400).json({ error: 'Longitude out of range' });
    }

    // C1: Allowlist state before any SQL use
    const stateCode = (state || 'CA').toUpperCase();
    if (!VALID_STATES.has(stateCode)) {
      return res.status(400).json({ error: 'Invalid state' });
    }

    // --- Step 1: fetch driving route from OSRM, fall back to straight line ---
    let routeGeometry = null;
    try {
      const osrmCoords = `${pLng1},${pLat1};${pLng2},${pLat2}`;
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 8000);
      const osrmRes = await fetch(
        `https://router.project-osrm.org/route/v1/driving/${osrmCoords}?overview=full&geometries=polyline`,
        { signal: controller.signal }
      );
      clearTimeout(timeoutId);
      if (!osrmRes.ok) throw new Error(`OSRM returned ${osrmRes.status}`);
      const osrmData = await osrmRes.json();
      const route = osrmData.routes?.[0];
      if (route?.geometry) routeGeometry = route.geometry;
    } catch (err) {
      console.error('Commute OSRM error (using straight-line fallback):', err.message);
    }

    // --- Step 2: build WKT from route or straight line ---
    // Safe to inline: OSRM coords are decoded floats; fallback coords are validated floats above.
    let wkt;
    if (routeGeometry) {
      const routePoints = decodePolyline(routeGeometry);
      wkt = `LINESTRING(${routePoints.map(([lat, lng]) => `${lng} ${lat}`).join(',')})`;
    } else {
      wkt = `LINESTRING(${pLng1} ${pLat1},${pLng2} ${pLat2})`;
    }

    // --- Step 3: query PostGIS ---
    try {
      const bufferMeters = Math.min(parseFloat(buffer) * 1609.34, 1609.34); // cap buffer at 1 mile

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
            AND state_code = $4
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
              ST_GeomFromText('${wkt}', 4326)::geography,
              $3
            )
          ORDER BY COALESCE(facility_number, ''), LOWER(TRIM(facility_name)), LOWER(TRIM(facility_address)), distance
        ) AS unique_daycares
        ORDER BY distance
        LIMIT 5000
      `;

      const result = await pool.query(query, [
        pLat1,
        pLng1,
        bufferMeters,
        stateCode,
      ]);

      const daycares = result.rows.map(row => ({
        id: row.id.toString(),
        name: row.name,
        facilityNumber: row.facilityNumber,
        facilityType: row.facilityType,
        hours: row.hours,
        address: `${row.address}, ${row.city}, ${row.state} ${row.zip}`,
        phone: row.phone,
        capacity: parseInt(row.capacity) || 0,
        status: row.status,
        firstLicensedDate: row.firstLicensedDate,
        distance: Math.round(row.distance * 100) / 100,
        lat: parseFloat(row.lat),
        lng: parseFloat(row.lng),
        stateCode: stateCode === 'MN' ? 'MN' : stateCode === 'WA' ? 'WA' : 'CA',
      }));

      res.json({ daycares, routePolyline: routeGeometry });
    } catch (err) {
      console.error('Commute DB error:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  });
}
