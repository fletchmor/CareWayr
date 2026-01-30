import express from 'express';
import cors from 'cors';
import pg from 'pg';
import 'dotenv/config';

const { Pool } = pg;

const app = express();
const port = process.env.PORT || 3001;

// Database connection - use DATABASE_URL for production (Supabase), fallback to local for development
const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://carefullycare:carefullycare123@localhost:15432/carefullycare',
  ssl: process.env.DATABASE_URL ? { rejectUnauthorized: false } : false,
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
    const { lat, lng, radius = 10, limit = 5000 } = req.query;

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

// Cache for workplace data (persists for server lifetime)
const workplaceCache = new Map();
const CACHE_DURATION = 10 * 60 * 1000; // 10 minutes

// Search workplaces from OpenStreetMap Overpass API
app.get('/api/workplaces', async (req, res) => {
  try {
    const { lat, lng, radius = 15 } = req.query;

    if (!lat || !lng) {
      return res.status(400).json({ error: 'lat and lng are required' });
    }

    // Check cache first
    const cacheKey = `${lat}-${lng}-${radius}`;
    const cached = workplaceCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
      console.log('Returning cached workplaces');
      return res.json(cached.data);
    }

    const radiusMeters = parseFloat(radius) * 1609.34; // miles to meters

    // Overpass API query for offices and commercial buildings
    const overpassQuery = `
      [out:json][timeout:30];
      (
        node["office"](around:${radiusMeters},${lat},${lng});
        way["office"](around:${radiusMeters},${lat},${lng});
        node["building"="office"](around:${radiusMeters},${lat},${lng});
        way["building"="office"](around:${radiusMeters},${lat},${lng});
        node["building"="commercial"](around:${radiusMeters},${lat},${lng});
        way["building"="commercial"](around:${radiusMeters},${lat},${lng});
      );
      out center 100;
    `;

    console.log('Fetching workplaces from Overpass API...');
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 30000); // 30 second timeout

    const response = await fetch('https://overpass-api.de/api/interpreter', {
      method: 'POST',
      body: `data=${encodeURIComponent(overpassQuery)}`,
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error('Failed to fetch from Overpass API');
    }

    const data = await response.json();

    // Transform OSM data to our format
    const workplaces = data.elements
      .map((element) => {
        const elLat = element.lat || element.center?.lat;
        const elLng = element.lon || element.center?.lon;

        if (!elLat || !elLng) return null;

        // Calculate distance from user location
        const R = 3959; // Earth's radius in miles
        const dLat = (elLat - parseFloat(lat)) * Math.PI / 180;
        const dLon = (elLng - parseFloat(lng)) * Math.PI / 180;
        const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
                  Math.cos(parseFloat(lat) * Math.PI / 180) * Math.cos(elLat * Math.PI / 180) *
                  Math.sin(dLon/2) * Math.sin(dLon/2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
        const distance = R * c;

        return {
          id: `osm-${element.id}`,
          name: element.tags?.name || element.tags?.office || 'Office Building',
          type: element.tags?.office || element.tags?.building || 'office',
          address: [
            element.tags?.['addr:housenumber'],
            element.tags?.['addr:street'],
            element.tags?.['addr:city'],
          ].filter(Boolean).join(' ') || 'Address not available',
          lat: elLat,
          lng: elLng,
          distance: Math.round(distance * 100) / 100,
        };
      })
      .filter(Boolean)
      .sort((a, b) => a.distance - b.distance);

    // Cache the results
    workplaceCache.set(cacheKey, {
      data: workplaces,
      timestamp: Date.now(),
    });
    console.log(`Cached ${workplaces.length} workplaces`);

    res.json(workplaces);
  } catch (err) {
    console.error('Error fetching workplaces:', err);

    // Return cached data if available, even if expired
    const cacheKey = `${req.query.lat}-${req.query.lng}-${req.query.radius || 15}`;
    const cached = workplaceCache.get(cacheKey);
    if (cached) {
      console.log('Returning stale cache due to error');
      return res.json(cached.data);
    }

    res.status(500).json({ error: err.message });
  }
});

app.listen(port, () => {
  console.log(`CarefullyCare API running at http://localhost:${port}`);
});
