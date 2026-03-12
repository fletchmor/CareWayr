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

export default function commuteRoutes(app, { pool }) {
  // GET /api/daycares/commute — must be registered before /api/daycares/:id
  app.get('/api/daycares/commute', async (req, res) => {
    const { lat1, lng1, lat2, lng2, buffer = '0.25', state = 'CA' } = req.query;

    if (!lat1 || !lng1 || !lat2 || !lng2) {
      return res.status(400).json({ error: 'lat1, lng1, lat2, lng2 are required' });
    }

    // --- Step 1: fetch driving route from OSRM ---
    let routeGeometry;
    try {
      const osrmCoords = `${lng1},${lat1};${lng2},${lat2}`;
      const osrmRes = await fetch(
        `https://router.project-osrm.org/route/v1/driving/${osrmCoords}?overview=full&geometries=polyline`
      );
      if (!osrmRes.ok) throw new Error(`OSRM returned ${osrmRes.status}`);
      const osrmData = await osrmRes.json();
      const route = osrmData.routes?.[0];
      if (!route?.geometry) {
        return res.status(422).json({ error: 'Could not find a route between these locations' });
      }
      routeGeometry = route.geometry;
    } catch (err) {
      console.error('Commute OSRM error:', err);
      return res.status(500).json({ error: `Routing failed: ${err.message}` });
    }

    // --- Step 2: decode polyline and build WKT ---
    // WKT is server-generated from OSRM float coordinates — safe to inline in SQL
    const routePoints = decodePolyline(routeGeometry);
    if (routePoints.length < 2) {
      return res.status(422).json({ error: 'Route returned too few points' });
    }
    // PostGIS LINESTRING expects (longitude latitude) order
    const wkt = `LINESTRING(${routePoints.map(([lat, lng]) => `${lng} ${lat}`).join(',')})`;

    // --- Step 3: query PostGIS ---
    try {
      const schema = state === 'MN' ? 'mn' : 'ca';
      const bufferMeters = parseFloat(buffer) * 1609.34;

      // WKT is inlined (not parameterized) to avoid type-inference issues with large text params.
      // All route coords are parsed floats from OSRM, so injection is not possible.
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
              ST_GeomFromText('${wkt}', 4326)::geography,
              $3
            )
          ORDER BY COALESCE(facility_number, ''), LOWER(TRIM(facility_name)), LOWER(TRIM(facility_address)), distance
        ) AS unique_daycares
        ORDER BY distance
        LIMIT 5000
      `;

      const result = await pool.query(query, [
        parseFloat(lat1),
        parseFloat(lng1),
        bufferMeters,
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
        lastInspectionDate: row.lastInspectionDate,
        totalInspections: parseInt(row.totalInspections) || 0,
        totalComplaints: parseInt(row.totalComplaints) || 0,
        distance: Math.round(row.distance * 100) / 100,
        lat: parseFloat(row.lat),
        lng: parseFloat(row.lng),
        stateCode: state === 'MN' ? 'MN' : 'CA',
      }));

      res.json({ daycares, routePolyline: routeGeometry });
    } catch (err) {
      console.error('Commute DB error:', err);
      res.status(500).json({ error: `Database query failed: ${err.message}` });
    }
  });
}
