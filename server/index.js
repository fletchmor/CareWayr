import express from 'express';
import cors from 'cors';
import pg from 'pg';

const { Pool } = pg;

const app = express();
const port = 3001;

// Database connection
const pool = new Pool({
  host: 'localhost',
  port: 15432,
  database: 'carefullycare',
  user: 'carefullycare',
  password: 'carefullycare123',
});

app.use(cors());
app.use(express.json());

// Health check
app.get('/api/health', async (req, res) => {
  try {
    const result = await pool.query('SELECT COUNT(*) FROM ca.care_centers');
    res.json({ status: 'ok', totalCenters: result.rows[0].count });
  } catch (err) {
    res.status(500).json({ status: 'error', message: err.message });
  }
});

// Search daycares by location
app.get('/api/daycares', async (req, res) => {
  try {
    const { lat, lng, radius = 10, limit = 50 } = req.query;

    if (!lat || !lng) {
      return res.status(400).json({ error: 'lat and lng are required' });
    }

    const radiusMeters = parseFloat(radius) * 1609.34; // miles to meters

    const query = `
      SELECT
        objectid as id,
        facility_name as name,
        facility_number as "licenseNumber",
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
      FROM ca.care_centers
      WHERE facility_status = 'LICENSED'
        AND geom IS NOT NULL
        AND ST_DWithin(
          geom::geography,
          ST_SetSRID(ST_MakePoint($2, $1), 4326)::geography,
          $3
        )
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
        licenseNumber: row.licenseNumber,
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

    const query = `
      SELECT
        objectid as id,
        facility_name as name,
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
        lat,
        long as lng
      FROM ca.care_centers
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
    });
  } catch (err) {
    console.error('Error fetching daycare:', err);
    res.status(500).json({ error: err.message });
  }
});

app.listen(port, () => {
  console.log(`CarefullyCare API running at http://localhost:${port}`);
});
