import express from 'express';
import cors from 'cors';
import pg from 'pg';
import 'dotenv/config';

const { Pool } = pg;

const app = express();
const port = process.env.PORT || 3001;

const GOOGLE_PLACES_API_KEY = process.env.GOOGLE_PLACES_API_KEY;

// Database connection - use DATABASE_URL for production (Supabase), fallback to local for development
const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://carefullycare:carefullycare123@localhost:15432/carefullycare',
  ssl: process.env.DATABASE_URL ? { rejectUnauthorized: false } : false,
});

app.use(cors());
app.use(express.json());

// ============================================
// COMPANY CHILDCARE BENEFITS DATABASE
// ============================================
// Curated database of companies known to offer childcare benefits
// Focused on Livermore/Tri-Valley/Bay Area employers

const COMPANIES_WITH_CHILDCARE_BENEFITS = [
  // === LIVERMORE / TRI-VALLEY AREA ===
  {
    name: "Lawrence Livermore National Laboratory",
    shortName: "LLNL",
    location: { lat: 37.6819, lng: -121.7056 },
    city: "Livermore",
    industry: "Research & Science",
    employees: "8000+",
    benefits: {
      backupCare: true,
      childcareSubsidy: true,
      flexibleSchedule: true,
      onSiteDaycare: false,
      dependentCareFSA: true,
      parentalLeave: "12 weeks paid",
    },
    description: "Federal research facility offering comprehensive family benefits including backup childcare through Bright Horizons and dependent care assistance.",
    website: "https://www.llnl.gov/join-our-team/benefits",
  },
  {
    name: "Sandia National Laboratories",
    shortName: "Sandia",
    location: { lat: 37.6762, lng: -121.7095 },
    city: "Livermore",
    industry: "Research & Science",
    employees: "1500+",
    benefits: {
      backupCare: true,
      childcareSubsidy: true,
      flexibleSchedule: true,
      onSiteDaycare: false,
      dependentCareFSA: true,
      parentalLeave: "12 weeks paid",
    },
    description: "National security laboratory with family-friendly policies including backup care services and flexible work arrangements.",
    website: "https://www.sandia.gov/careers/benefits/",
  },
  {
    name: "Kaiser Permanente",
    shortName: "Kaiser",
    location: { lat: 37.6879, lng: -121.7680 },
    city: "Livermore",
    industry: "Healthcare",
    employees: "200000+",
    benefits: {
      backupCare: true,
      childcareSubsidy: false,
      flexibleSchedule: true,
      onSiteDaycare: false,
      dependentCareFSA: true,
      parentalLeave: "12 weeks paid",
    },
    description: "Major healthcare provider offering backup childcare, parental leave, and flexible scheduling for employees.",
    website: "https://jobs.kaiserpermanente.org/benefits",
  },
  {
    name: "Topcon Positioning Systems",
    shortName: "Topcon",
    location: { lat: 37.6583, lng: -121.7617 },
    city: "Livermore",
    industry: "Technology",
    employees: "500+",
    benefits: {
      backupCare: false,
      childcareSubsidy: false,
      flexibleSchedule: true,
      onSiteDaycare: false,
      dependentCareFSA: true,
      parentalLeave: "8 weeks paid",
    },
    description: "Precision technology company with flexible work arrangements and dependent care FSA options.",
    website: "https://www.topconpositioning.com/careers",
  },
  {
    name: "Wente Vineyards",
    shortName: "Wente",
    location: { lat: 37.6285, lng: -121.7542 },
    city: "Livermore",
    industry: "Wine & Hospitality",
    employees: "200+",
    benefits: {
      backupCare: false,
      childcareSubsidy: false,
      flexibleSchedule: true,
      onSiteDaycare: false,
      dependentCareFSA: true,
      parentalLeave: "6 weeks paid",
    },
    description: "Family-owned winery offering flexible scheduling for employees with families.",
    website: "https://wentevineyards.com/careers",
  },
  // === PLEASANTON / DUBLIN ===
  {
    name: "Workday",
    shortName: "Workday",
    location: { lat: 37.6943, lng: -121.9262 },
    city: "Pleasanton",
    industry: "Technology",
    employees: "15000+",
    benefits: {
      backupCare: true,
      childcareSubsidy: true,
      flexibleSchedule: true,
      onSiteDaycare: false,
      dependentCareFSA: true,
      parentalLeave: "12 weeks paid",
    },
    description: "Leading HR software company known for exceptional family benefits including $5,000 annual childcare subsidy and backup care.",
    website: "https://www.workday.com/en-us/company/careers/benefits.html",
  },
  {
    name: "Safeway / Albertsons",
    shortName: "Safeway",
    location: { lat: 37.6604, lng: -121.8758 },
    city: "Pleasanton",
    industry: "Retail",
    employees: "100000+",
    benefits: {
      backupCare: true,
      childcareSubsidy: false,
      flexibleSchedule: true,
      onSiteDaycare: false,
      dependentCareFSA: true,
      parentalLeave: "6 weeks paid",
    },
    description: "Major grocery retailer headquartered in Pleasanton with backup care benefits for corporate employees.",
    website: "https://www.albertsonscompanies.com/careers/benefits.html",
  },
  {
    name: "Ross Stores",
    shortName: "Ross",
    location: { lat: 37.6949, lng: -121.9017 },
    city: "Dublin",
    industry: "Retail",
    employees: "90000+",
    benefits: {
      backupCare: true,
      childcareSubsidy: false,
      flexibleSchedule: true,
      onSiteDaycare: false,
      dependentCareFSA: true,
      parentalLeave: "8 weeks paid",
    },
    description: "Off-price retail corporation offering backup childcare and family-friendly benefits at headquarters.",
    website: "https://jobs.rossstores.com/benefits",
  },
  {
    name: "10x Genomics",
    shortName: "10x Genomics",
    location: { lat: 37.6879, lng: -121.9256 },
    city: "Pleasanton",
    industry: "Biotechnology",
    employees: "1500+",
    benefits: {
      backupCare: true,
      childcareSubsidy: true,
      flexibleSchedule: true,
      onSiteDaycare: false,
      dependentCareFSA: true,
      parentalLeave: "16 weeks paid",
    },
    description: "Innovative biotech company with generous parental leave and childcare assistance programs.",
    website: "https://www.10xgenomics.com/careers",
  },
  // === MAJOR BAY AREA COMPANIES (with regional presence) ===
  {
    name: "Google",
    shortName: "Google",
    location: { lat: 37.4220, lng: -122.0841 },
    city: "Mountain View",
    industry: "Technology",
    employees: "150000+",
    benefits: {
      backupCare: true,
      childcareSubsidy: true,
      flexibleSchedule: true,
      onSiteDaycare: true,
      dependentCareFSA: true,
      parentalLeave: "24 weeks paid",
    },
    description: "Industry-leading family benefits including on-site childcare centers, $5,000 childcare subsidy, and extensive backup care.",
    website: "https://careers.google.com/benefits/",
  },
  {
    name: "Apple",
    shortName: "Apple",
    location: { lat: 37.3349, lng: -122.0090 },
    city: "Cupertino",
    industry: "Technology",
    employees: "160000+",
    benefits: {
      backupCare: true,
      childcareSubsidy: true,
      flexibleSchedule: true,
      onSiteDaycare: false,
      dependentCareFSA: true,
      parentalLeave: "16 weeks paid",
    },
    description: "Comprehensive benefits including childcare subsidies, backup care through Bright Horizons, and fertility benefits.",
    website: "https://www.apple.com/careers/us/benefits.html",
  },
  {
    name: "Meta",
    shortName: "Meta",
    location: { lat: 37.4850, lng: -122.1468 },
    city: "Menlo Park",
    industry: "Technology",
    employees: "70000+",
    benefits: {
      backupCare: true,
      childcareSubsidy: true,
      flexibleSchedule: true,
      onSiteDaycare: true,
      dependentCareFSA: true,
      parentalLeave: "17 weeks paid",
    },
    description: "On-site childcare, $3,000 annual childcare subsidy, and 20 days of backup care per year.",
    website: "https://www.metacareers.com/facebook-life/benefits",
  },
  {
    name: "Salesforce",
    shortName: "Salesforce",
    location: { lat: 37.7897, lng: -122.3972 },
    city: "San Francisco",
    industry: "Technology",
    employees: "70000+",
    benefits: {
      backupCare: true,
      childcareSubsidy: true,
      flexibleSchedule: true,
      onSiteDaycare: false,
      dependentCareFSA: true,
      parentalLeave: "26 weeks paid",
    },
    description: "Industry-leading 26 weeks parental leave, childcare reimbursement, and comprehensive family support programs.",
    website: "https://www.salesforce.com/company/careers/benefits/",
  },
  {
    name: "Cisco",
    shortName: "Cisco",
    location: { lat: 37.4089, lng: -121.9550 },
    city: "San Jose",
    industry: "Technology",
    employees: "80000+",
    benefits: {
      backupCare: true,
      childcareSubsidy: true,
      flexibleSchedule: true,
      onSiteDaycare: true,
      dependentCareFSA: true,
      parentalLeave: "13 weeks paid",
    },
    description: "Two on-site childcare centers in San Jose, backup care, and childcare spending account.",
    website: "https://www.cisco.com/c/en/us/about/careers/we-are-cisco/benefits.html",
  },
  {
    name: "Intel",
    shortName: "Intel",
    location: { lat: 37.3875, lng: -121.9636 },
    city: "Santa Clara",
    industry: "Technology",
    employees: "120000+",
    benefits: {
      backupCare: true,
      childcareSubsidy: true,
      flexibleSchedule: true,
      onSiteDaycare: false,
      dependentCareFSA: true,
      parentalLeave: "12 weeks paid",
    },
    description: "Partnerships with 17+ local childcare centers offering priority enrollment for Intel families and backup care.",
    website: "https://jobs.intel.com/en/benefits",
  },
  {
    name: "Adobe",
    shortName: "Adobe",
    location: { lat: 37.3318, lng: -121.8949 },
    city: "San Jose",
    industry: "Technology",
    employees: "25000+",
    benefits: {
      backupCare: true,
      childcareSubsidy: true,
      flexibleSchedule: true,
      onSiteDaycare: false,
      dependentCareFSA: true,
      parentalLeave: "16 weeks paid",
    },
    description: "20 days of fully-funded backup care through Bright Horizons, plus $100/day stipend for areas without centers.",
    website: "https://www.adobe.com/careers/benefits.html",
  },
  {
    name: "Netflix",
    shortName: "Netflix",
    location: { lat: 37.2563, lng: -121.9640 },
    city: "Los Gatos",
    industry: "Entertainment/Technology",
    employees: "12000+",
    benefits: {
      backupCare: true,
      childcareSubsidy: true,
      flexibleSchedule: true,
      onSiteDaycare: false,
      dependentCareFSA: true,
      parentalLeave: "52 weeks paid",
    },
    description: "Industry-leading unlimited parental leave (typically 1 year), plus childcare stipends.",
    website: "https://jobs.netflix.com/culture",
  },
  {
    name: "LinkedIn",
    shortName: "LinkedIn",
    location: { lat: 37.4238, lng: -122.0709 },
    city: "Sunnyvale",
    industry: "Technology",
    employees: "20000+",
    benefits: {
      backupCare: true,
      childcareSubsidy: true,
      flexibleSchedule: true,
      onSiteDaycare: false,
      dependentCareFSA: true,
      parentalLeave: "20 weeks paid",
    },
    description: "Comprehensive family benefits with backup care, childcare subsidies, and flexible work arrangements.",
    website: "https://careers.linkedin.com/benefits",
  },
  {
    name: "Genentech",
    shortName: "Genentech",
    location: { lat: 37.6282, lng: -122.3942 },
    city: "South San Francisco",
    industry: "Biotechnology",
    employees: "15000+",
    benefits: {
      backupCare: true,
      childcareSubsidy: true,
      flexibleSchedule: true,
      onSiteDaycare: true,
      dependentCareFSA: true,
      parentalLeave: "16 weeks paid",
    },
    description: "On-site childcare center, backup care services, and family-focused culture with flexible work options.",
    website: "https://www.gene.com/careers/benefits",
  },
  {
    name: "Stanford Health Care",
    shortName: "Stanford Health",
    location: { lat: 37.4346, lng: -122.1753 },
    city: "Palo Alto",
    industry: "Healthcare",
    employees: "15000+",
    benefits: {
      backupCare: true,
      childcareSubsidy: true,
      flexibleSchedule: true,
      onSiteDaycare: true,
      dependentCareFSA: true,
      parentalLeave: "12 weeks paid",
    },
    description: "On-campus childcare center, backup care, and comprehensive family support for healthcare workers.",
    website: "https://stanfordhealthcare.org/careers/benefits.html",
  },
  {
    name: "UCSF Medical Center",
    shortName: "UCSF",
    location: { lat: 37.7631, lng: -122.4586 },
    city: "San Francisco",
    industry: "Healthcare",
    employees: "25000+",
    benefits: {
      backupCare: true,
      childcareSubsidy: true,
      flexibleSchedule: true,
      onSiteDaycare: true,
      dependentCareFSA: true,
      parentalLeave: "12 weeks paid",
    },
    description: "Multiple on-site childcare centers, priority enrollment for employees, and backup care services.",
    website: "https://ucsfhealth.org/careers/benefits",
  },
  {
    name: "Chevron",
    shortName: "Chevron",
    location: { lat: 37.7637, lng: -122.2128 },
    city: "San Ramon",
    industry: "Energy",
    employees: "45000+",
    benefits: {
      backupCare: true,
      childcareSubsidy: true,
      flexibleSchedule: true,
      onSiteDaycare: false,
      dependentCareFSA: true,
      parentalLeave: "12 weeks paid",
    },
    description: "Comprehensive family benefits including backup care, childcare reimbursement, and adoption assistance.",
    website: "https://www.chevron.com/careers/why-chevron/benefits",
  },
  {
    name: "Pacific Gas & Electric",
    shortName: "PG&E",
    location: { lat: 37.7944, lng: -122.3982 },
    city: "Oakland",
    industry: "Utilities",
    employees: "25000+",
    benefits: {
      backupCare: true,
      childcareSubsidy: false,
      flexibleSchedule: true,
      onSiteDaycare: false,
      dependentCareFSA: true,
      parentalLeave: "8 weeks paid",
    },
    description: "Utility company offering backup childcare and flexible scheduling options for employees with families.",
    website: "https://www.pge.com/en_US/about-pge/careers/benefits.page",
  },
  {
    name: "Clif Bar",
    shortName: "Clif Bar",
    location: { lat: 37.8326, lng: -122.2866 },
    city: "Emeryville",
    industry: "Food & Beverage",
    employees: "1000+",
    benefits: {
      backupCare: true,
      childcareSubsidy: true,
      flexibleSchedule: true,
      onSiteDaycare: true,
      dependentCareFSA: true,
      parentalLeave: "12 weeks paid",
    },
    description: "On-site childcare center (Clif Base Camp) run by KinderCare, known for exceptional family-friendly culture.",
    website: "https://www.clifbar.com/careers",
  },
  {
    name: "Patagonia",
    shortName: "Patagonia",
    location: { lat: 34.4208, lng: -119.6982 },
    city: "Ventura",
    industry: "Retail/Apparel",
    employees: "3000+",
    benefits: {
      backupCare: false,
      childcareSubsidy: true,
      flexibleSchedule: true,
      onSiteDaycare: true,
      dependentCareFSA: true,
      parentalLeave: "16 weeks paid",
    },
    description: "Pioneer in on-site childcare since 1983. On-site childcare center with subsidized rates for employees.",
    website: "https://www.patagonia.com/our-footprint/on-site-child-care.html",
  },
];

// Helper function to calculate distance between two points
function calculateDistance(lat1, lng1, lat2, lng2) {
  const R = 3959; // Earth's radius in miles
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
}

// API endpoint to get companies with childcare benefits near a location
app.get('/api/companies/childcare-benefits', (req, res) => {
  try {
    const { lat, lng, radius = 50 } = req.query;

    if (!lat || !lng) {
      return res.status(400).json({ error: 'lat and lng are required' });
    }

    const userLat = parseFloat(lat);
    const userLng = parseFloat(lng);
    const maxRadius = parseFloat(radius);

    // Find companies within radius
    const nearbyCompanies = COMPANIES_WITH_CHILDCARE_BENEFITS
      .map(company => {
        const distance = calculateDistance(
          userLat, userLng,
          company.location.lat, company.location.lng
        );
        return {
          ...company,
          distance: Math.round(distance * 10) / 10,
        };
      })
      .filter(company => company.distance <= maxRadius)
      .sort((a, b) => a.distance - b.distance);

    // Calculate summary stats
    const summary = {
      totalCompanies: nearbyCompanies.length,
      withOnSiteDaycare: nearbyCompanies.filter(c => c.benefits.onSiteDaycare).length,
      withBackupCare: nearbyCompanies.filter(c => c.benefits.backupCare).length,
      withChildcareSubsidy: nearbyCompanies.filter(c => c.benefits.childcareSubsidy).length,
    };

    res.json({
      summary,
      companies: nearbyCompanies,
      searchLocation: { lat: userLat, lng: userLng },
      radiusMiles: maxRadius,
    });
  } catch (err) {
    console.error('Error fetching childcare benefits:', err);
    res.status(500).json({ error: err.message });
  }
});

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
        FROM ca.care_centers
        WHERE facility_status = 'LICENSED'
          AND geom IS NOT NULL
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
      facilityNumber: row.facilityNumber,
      facilityType: row.facilityType,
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

// Cache for CCLD reports
const reportsCache = new Map();
const REPORTS_CACHE_DURATION = 60 * 60 * 1000; // 1 hour

// Helper to clean HTML and extract text
function cleanHtml(html) {
  return html
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<p[^>]*>/gi, ' ')
    .replace(/<\/p>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ')
    .trim();
}

// Parse HTML report from CCLD Transparency API
function parseReport(html) {
  const report = {
    type: null,
    date: null,
    outcome: null,
    allegations: [],
    findings: null,
    findingsTruncated: false,
    deficiencies: [],
    narrative: null,
    narrativeTruncated: false,
  };

  // Determine report type
  if (html.includes('COMPLAINT INVESTIGATION REPORT')) {
    report.type = 'complaint';
  } else if (html.includes('FACILITY EVALUATION REPORT')) {
    report.type = 'inspection';
  }

  // Extract report date
  const dateMatch = html.match(/Report Date:<\/font><\/b>.*?<font[^>]*>(\d{2}\/\d{2}\/\d{4})<\/font>/);
  if (dateMatch) {
    report.date = dateMatch[1];
  }

  // Extract outcome for complaint reports
  if (report.type === 'complaint') {
    if (html.includes('>Substantiated<')) {
      report.outcome = 'Substantiated';
    } else if (html.includes('>Unsubstantiated<')) {
      report.outcome = 'Unsubstantiated';
    } else if (html.includes('>Inconclusive<')) {
      report.outcome = 'Inconclusive';
    }
  }

  // Extract allegations - look for table after ALLEGATION(S):
  // Structure: <td width="19">line numbers</td><td width="605">allegation text</td>
  const allegationsMatch = html.match(/ALLEGATION\(S\):[\s\S]*?<td width="605">([\s\S]*?)<\/td>/i);
  if (allegationsMatch) {
    const allegationText = cleanHtml(allegationsMatch[1]);
    if (allegationText && allegationText.length > 5) {
      report.allegations.push(allegationText);
    }
  }

  // Extract investigation findings
  const findingsMatch = html.match(/INVESTIGATION FINDINGS:[\s\S]*?<td width="605">([\s\S]*?)<\/td>/i);
  if (findingsMatch) {
    const fullFindings = cleanHtml(findingsMatch[1]);
    report.findings = fullFindings.substring(0, 2000);
    report.findingsTruncated = fullFindings.length > 2000;
  }

  // Extract narrative (for inspection reports)
  const narrativeMatch = html.match(/NARRATIVE[\s\S]*?<td width="600" colspan="2">([\s\S]*?)<\/td>/i);
  if (narrativeMatch) {
    const fullNarrative = cleanHtml(narrativeMatch[1]);
    report.narrative = fullNarrative.substring(0, 2000);
    report.narrativeTruncated = fullNarrative.length > 2000;
  }

  // Extract deficiencies - look for DEFICIENCY section with Type A/B
  // Structure: Type A/B, due date, section cited, description, POC
  const deficiencySection = html.match(/DEFICIENCIES[\s\S]*?PLAN OF CORRECTIONS/i);
  if (deficiencySection) {
    // Match pattern: Type A or B, date, citation code, description
    const defRegex = /Type ([AB])[\s\S]*?(\d{2}\/\d{2}\/\d{4})[\s\S]*?Section Cited[\s\S]*?<font[^>]*>([^<]+)<\/font>[\s\S]*?<\/div><\/td><td[^>]*>[\s\S]*?<\/td><td[^>]*>([\s\S]*?)<\/td>/gi;
    let match;
    while ((match = defRegex.exec(deficiencySection[0])) !== null) {
      const description = cleanHtml(match[4]);
      if (description.length > 10) {
        report.deficiencies.push({
          type: `Type ${match[1]}`,
          dueDate: match[2],
          citation: match[3].trim(),
          description: description.substring(0, 500),
        });
      }
    }
  }

  // Alternative deficiency extraction - simpler pattern
  if (report.deficiencies.length === 0) {
    const simpleDefRegex = /<div align="center"><font[^>]*>Type ([AB])<\/font>[\s\S]*?<font[^>]*>(\d{2}\/\d{2}\/\d{4})<\/font>[\s\S]*?<font[^>]*>(\d+[^<]*)<\/font>/gi;
    let match;
    while ((match = simpleDefRegex.exec(html)) !== null) {
      report.deficiencies.push({
        type: `Type ${match[1]}`,
        dueDate: match[2],
        citation: match[3].trim(),
        description: '',
      });
    }
  }

  return report;
}

// Fetch facility reports from CCLD Transparency API
app.get('/api/facilities/:facilityNumber/reports', async (req, res) => {
  try {
    const { facilityNumber } = req.params;
    const { limit = 5 } = req.query;

    if (!facilityNumber) {
      return res.status(400).json({ error: 'facilityNumber is required' });
    }

    // Check cache
    const cacheKey = `reports-${facilityNumber}`;
    const cached = reportsCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < REPORTS_CACHE_DURATION) {
      console.log(`Returning cached reports for facility ${facilityNumber}`);
      return res.json(cached.data);
    }

    console.log(`Fetching reports for facility ${facilityNumber} from CCLD...`);

    const reports = [];
    const maxReports = Math.min(parseInt(limit), 10);

    for (let i = 0; i < maxReports; i++) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 10000);

        const response = await fetch(
          `https://www.ccld.dss.ca.gov/transparencyapi/api/FacilityReports?facNum=${facilityNumber}&inx=${i}`,
          { signal: controller.signal }
        );

        clearTimeout(timeoutId);

        if (!response.ok) {
          break;
        }

        const text = await response.text();

        // Check if we've run out of reports
        if (text.includes('Index out of range') || text.includes('"Message"')) {
          break;
        }

        const parsed = parseReport(text);
        if (parsed.type) {
          reports.push({
            index: i,
            ...parsed,
          });
        }
      } catch (fetchErr) {
        console.error(`Error fetching report ${i}:`, fetchErr.message);
        break;
      }
    }

    // Cache the results
    reportsCache.set(cacheKey, {
      data: reports,
      timestamp: Date.now(),
    });

    console.log(`Fetched ${reports.length} reports for facility ${facilityNumber}`);
    res.json(reports);
  } catch (err) {
    console.error('Error fetching facility reports:', err);
    res.status(500).json({ error: err.message });
  }
});

// Cache for news searches
const newsCache = new Map();
const NEWS_CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

// NewsAPI configuration
const NEWSAPI_KEY = '56bdd4e85cf043f69d95e300f6455d56';
const NEWSAPI_URL = 'https://newsapi.org/v2/everything';

// Negative news keywords for filtering
const NEGATIVE_KEYWORDS = [
  'abuse', 'neglect', 'assault', 'investigation', 'lawsuit',
  'arrested', 'charged', 'violation', 'injury', 'death',
  'allegations', 'accused', 'closed', 'revoked', 'incident',
  'unsafe', 'danger', 'warning', 'complaint', 'cited'
];

// Childcare-related terms - article MUST contain at least one
const CHILDCARE_TERMS = [
  'daycare', 'day care', 'childcare', 'child care', 'preschool', 'pre-school',
  'nursery', 'toddler', 'infant', 'kindergarten', 'early childhood',
  'child development', 'learning center', 'kids center', 'children center',
  'babysitter', 'nanny', 'caregiver', 'child welfare', 'foster'
];

// California locations for filtering
const CA_LOCATIONS = [
  'california', 'alameda', 'oakland', 'berkeley', 'fremont', 'hayward', 'livermore',
  'san francisco', 'san jose', 'san diego', 'los angeles', 'sacramento',
  'bay area', 'east bay', 'south bay', 'peninsula', 'silicon valley',
  'fresno', 'bakersfield', 'riverside', 'anaheim', 'long beach', 'pasadena',
  'santa clara', 'sunnyvale', 'palo alto', 'mountain view', 'redwood city'
];

// Terms that indicate article is NOT about a specific daycare incident (exclude these)
const EXCLUDE_TERMS = [
  // Business/finance
  'stock', 'shares', 'investor', 'earnings', 'quarterly', 'market',
  // Politics
  'election', 'campaign', 'senate', 'congress', 'republican', 'democrat', 'biden', 'trump', 'governor',
  // Policy/funding (not specific incidents)
  'funding', 'budget', 'subsidy', 'subsidies', 'legislation', 'bill passes', 'proposed bill',
  'tax credit', 'government program', 'federal program', 'state program', 'policy',
  'affordable childcare', 'childcare crisis', 'childcare shortage', 'workforce',
  // Entertainment/sports
  'sports', 'game', 'season', 'playoff', 'championship',
  'movie', 'film', 'album', 'concert', 'celebrity', 'netflix', 'streaming',
  // Food
  'recipe', 'restaurant', 'dining',
  // General parenting articles (not incidents)
  'tips for parents', 'how to choose', 'what to look for', 'parenting advice'
];

// Search news about a daycare using NewsAPI
app.get('/api/news/search', async (req, res) => {
  try {
    const { query, daycare } = req.query;

    if (!query && !daycare) {
      return res.status(400).json({ error: 'query or daycare name is required' });
    }

    const searchTerm = query || daycare;
    const cacheKey = `news-${searchTerm.toLowerCase().trim()}`;

    // Check cache
    const cached = newsCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < NEWS_CACHE_DURATION) {
      console.log(`Returning cached news for: ${searchTerm}`);
      return res.json(cached.data);
    }

    console.log(`Searching NewsAPI for: "${searchTerm}"`);

    // Build query - search for negative news specifically about this daycare center
    // Use exact name match to find articles mentioning this specific facility
    const searchQuery = `"${searchTerm}"`;
    const searchLower = searchTerm.toLowerCase();

    const url = new URL(NEWSAPI_URL);
    url.searchParams.set('q', searchQuery);
    url.searchParams.set('apiKey', NEWSAPI_KEY);
    url.searchParams.set('language', 'en');
    url.searchParams.set('sortBy', 'publishedAt'); // Get most recent first
    url.searchParams.set('pageSize', '100'); // Get more results to filter from

    // Set date range - go back as far as API allows (free tier = 30 days)
    const fromDate = new Date();
    fromDate.setDate(fromDate.getDate() - 30);
    url.searchParams.set('from', fromDate.toISOString().split('T')[0]);

    console.log(`NewsAPI query: ${searchQuery}`);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);

    const response = await fetch(url.toString(), {
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error('NewsAPI error:', errorData);
      throw new Error(errorData.message || `NewsAPI error: ${response.status}`);
    }

    const data = await response.json();
    console.log(`NewsAPI returned ${data.articles?.length || 0} raw articles`);

    // Log first few article titles for debugging
    if (data.articles?.length > 0) {
      console.log('Sample titles:', data.articles.slice(0, 3).map(a => a.title?.substring(0, 60)));
    }

    // Helper to normalize title for deduplication
    const normalizeTitle = (title) => {
      return title
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, '')
        .replace(/\s+/g, ' ')
        .trim();
    };

    // Helper to check if two titles are similar
    const areTitlesSimilar = (title1, title2) => {
      const norm1 = normalizeTitle(title1);
      const norm2 = normalizeTitle(title2);
      if (norm1 === norm2) return true;

      const words1 = norm1.split(' ').filter(w => w.length > 3);
      const words2 = norm2.split(' ').filter(w => w.length > 3);
      if (words1.length === 0 || words2.length === 0) return false;

      const commonWords = words1.filter(w => words2.includes(w));
      const overlapRatio = commonWords.length / Math.min(words1.length, words2.length);
      return overlapRatio >= 0.8;
    };

    // Process and filter articles
    const articles = (data.articles || [])
      .filter(article => article.title && article.title !== '[Removed]')
      .map(article => {
        const titleLower = (article.title || '').toLowerCase();
        const descLower = (article.description || '').toLowerCase();
        const contentLower = titleLower + ' ' + descLower;

        // Check for childcare-related terms
        const childcareTermsFound = CHILDCARE_TERMS.filter(term => contentLower.includes(term));
        const hasChildcareTerm = childcareTermsFound.length > 0;

        // Check for California location
        const hasCaliforniaLocation = CA_LOCATIONS.some(loc => contentLower.includes(loc));

        // Check for exclusion terms (not relevant to childcare incidents)
        const hasExcludeTerm = EXCLUDE_TERMS.some(term => contentLower.includes(term));

        // Find negative keywords in the article
        const keywordsFound = NEGATIVE_KEYWORDS.filter(kw => contentLower.includes(kw));

        // Calculate relevance score - prioritize specific incidents in California
        let relevanceScore = keywordsFound.length;
        relevanceScore += childcareTermsFound.length * 2; // Bonus for childcare terms
        if (hasCaliforniaLocation) {
          relevanceScore += 5; // Strong bonus for California
        }
        if (titleLower.includes('daycare') || titleLower.includes('childcare') || titleLower.includes('preschool')) {
          relevanceScore += 3; // Big bonus if childcare is in title
        }
        // Bonus for specific incident keywords in title (not just general news)
        if (titleLower.includes('arrested') || titleLower.includes('charged') || titleLower.includes('abuse') || titleLower.includes('neglect')) {
          relevanceScore += 4; // Incident-specific bonus
        }

        return {
          title: article.title,
          description: article.description,
          url: article.url,
          source: article.source?.name || 'Unknown',
          date: article.publishedAt ? article.publishedAt.split('T')[0] : null,
          imageUrl: article.urlToImage,
          keywordsFound,
          relevanceScore,
          hasChildcareTerm,
          hasCaliforniaLocation,
          hasExcludeTerm,
        };
      })
      // Filter: MUST mention the specific daycare + have negative keywords
      .filter(article => {
        // Check if article mentions the specific daycare name
        const titleLower = (article.title || '').toLowerCase();
        const descLower = (article.description || '').toLowerCase();
        const contentLower = titleLower + ' ' + descLower;

        // Check if the daycare name appears in the article
        const searchWords = searchLower.split(' ').filter(w => w.length > 2);
        const hasExactMatch = contentLower.includes(searchLower);
        const hasMostWords = searchWords.length > 0 &&
          searchWords.filter(word => contentLower.includes(word)).length >= Math.ceil(searchWords.length * 0.7);
        const mentionsDaycare = hasExactMatch || hasMostWords;

        if (!mentionsDaycare) {
          console.log(`Filtered (doesn't mention daycare): ${article.title?.substring(0, 50)}...`);
          return false;
        }
        if (article.keywordsFound.length === 0) {
          console.log(`Filtered (no negative keywords): ${article.title?.substring(0, 50)}...`);
          return false;
        }
        if (article.hasExcludeTerm) {
          console.log(`Filtered (excluded topic): ${article.title?.substring(0, 50)}...`);
          return false;
        }
        return true;
      })
      // Sort by relevance
      .sort((a, b) => b.relevanceScore - a.relevanceScore)
      // Deduplicate similar titles
      .filter((article, index, self) => {
        return !self.slice(0, index).some(earlier => areTitlesSimilar(earlier.title, article.title));
      })
      // Clean up internal fields before returning
      .map(({ hasChildcareTerm, hasCaliforniaLocation, hasExcludeTerm, ...article }) => article)
      .slice(0, 15);

    const result = {
      query: searchTerm,
      totalResults: articles.length,
      articles,
      searchedAt: new Date().toISOString(),
      note: articles.length === 0 ? 'No negative news found about this center in the last 30 days.' : undefined,
    };

    // Cache results
    newsCache.set(cacheKey, {
      data: result,
      timestamp: Date.now(),
    });

    console.log(`Found ${articles.length} relevant news articles for: ${searchTerm}`);
    res.json(result);
  } catch (err) {
    console.error('Error searching news:', err);

    if (err.name === 'AbortError') {
      return res.json({
        query: req.query.query || req.query.daycare,
        totalResults: 0,
        articles: [],
        error: 'Search timed out',
        searchedAt: new Date().toISOString(),
      });
    }

    res.status(500).json({ error: err.message });
  }
});

// ===========================================
// DISTANCE / TRAVEL TIME ENDPOINT
// ===========================================

app.get('/api/distance', async (req, res) => {
  try {
    const { originLat, originLng, destLat, destLng } = req.query;
    if (!originLat || !originLng || !destLat || !destLng) {
      return res.status(400).json({ error: 'originLat, originLng, destLat, destLng are required' });
    }
    if (!GOOGLE_PLACES_API_KEY) {
      return res.status(500).json({ error: 'Google API key not configured' });
    }

    const origin = `${originLat},${originLng}`;
    const dest = `${destLat},${destLng}`;

    // Use Directions API for driving (gives route polyline + duration in one call)
    // Use Distance Matrix for walking (no polyline needed)
    const [dirRes, walkRes] = await Promise.all([
      fetch(`https://maps.googleapis.com/maps/api/directions/json?origin=${origin}&destination=${dest}&mode=driving&key=${GOOGLE_PLACES_API_KEY}`),
      fetch(`https://maps.googleapis.com/maps/api/distancematrix/json?origins=${origin}&destinations=${dest}&mode=walking&key=${GOOGLE_PLACES_API_KEY}`),
    ]);

    const [dirData, walkData] = await Promise.all([dirRes.json(), walkRes.json()]);

    const route = dirData.routes?.[0];
    const leg = route?.legs?.[0];
    const walk = walkData.rows?.[0]?.elements?.[0];

    res.json({
      driving: leg ? { duration: leg.duration.text, distance: leg.distance.text } : null,
      walking: walk?.status === 'OK' ? { duration: walk.duration.text, distance: walk.distance.text } : null,
      routePolyline: route?.overview_polyline?.points || null,
    });
  } catch (err) {
    console.error('Distance error:', err);
    res.status(500).json({ error: err.message });
  }
});

// ===========================================
// GEOCODING ENDPOINT
// ===========================================

app.get('/api/geocode', async (req, res) => {
  try {
    const { address } = req.query;
    if (!address) {
      return res.status(400).json({ error: 'address is required' });
    }
    if (!GOOGLE_PLACES_API_KEY) {
      return res.status(500).json({ error: 'Google API key not configured' });
    }

    const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(address)}&components=administrative_area:CA|country:US&key=${GOOGLE_PLACES_API_KEY}`;
    const response = await fetch(url);
    const data = await response.json();

    if (data.status !== 'OK' || !data.results?.length) {
      return res.status(404).json({ error: 'Location not found. Please enter a California city, address, or zip code.' });
    }

    const result = data.results[0];

    // Verify the result is actually in California
    const isInCalifornia = result.address_components?.some(
      (c) => c.types.includes('administrative_area_level_1') && c.short_name === 'CA'
    );
    if (!isInCalifornia) {
      return res.status(400).json({ error: 'This location is outside California. We currently only support California locations.' });
    }

    // Reject results that are just the state itself (too vague)
    const resultTypes = result.types || [];
    const isTooVague = resultTypes.includes('administrative_area_level_1') && !resultTypes.includes('locality') && !resultTypes.includes('postal_code') && !resultTypes.includes('sublocality');
    if (isTooVague) {
      return res.status(404).json({ error: 'Location not found. Please enter a specific California city, address, or zip code.' });
    }

    res.json({
      lat: result.geometry.location.lat,
      lng: result.geometry.location.lng,
      formattedAddress: result.formatted_address,
    });
  } catch (err) {
    console.error('Geocode error:', err);
    res.status(500).json({ error: err.message });
  }
});

// ===========================================
// GOOGLE PLACES API ENDPOINTS
// ===========================================

// Endpoint 1: Find a place and get its place_id
// Usage: GET /api/places/find?name=Little Stars Daycare&city=Livermore
app.get('/api/places/find', async (req, res) => {
  try {
    // 1. Get parameters from the request
    const { name, city } = req.query;

    // 2. Validate that required parameters exist
    if (!name || !city) {
      return res.status(400).json({ error: 'name and city are required' });
    }

    // 3. Check that API key is configured
    if (!GOOGLE_PLACES_API_KEY) {
      return res.status(500).json({ error: 'Google Places API key not configured' });
    }

    // 4. Build the Google Places API URL
    const searchQuery = encodeURIComponent(`${name} ${city} CA`);
    const url = `https://maps.googleapis.com/maps/api/place/findplacefromtext/json?input=${searchQuery}&inputtype=textquery&fields=place_id,name,formatted_address&key=${GOOGLE_PLACES_API_KEY}`;

    // 5. Call the Google Places API
    const response = await fetch(url);
    const data = await response.json();

    // 6. Check if Google returned an error
    if (data.status !== 'OK' && data.status !== 'ZERO_RESULTS') {
      return res.status(500).json({ error: `Google API error: ${data.status}` });
    }

    // 7. Return the results (or empty array if none found)
    res.json({
      results: data.candidates || [],
      status: data.status
    });

  } catch (err) {
    console.error('Error finding place:', err);
    res.status(500).json({ error: err.message });
  }
});

// Get place details (hours) from Google Places API
app.get('/api/places/details', async (req, res) => {
  try {
    const { place_id } = req.query

    if (!place_id) {
      return res.status(400).json({ error: "place_id required" });
    }

    const url = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${place_id}&fields=opening_hours&key=${GOOGLE_PLACES_API_KEY}`;

    const response = await fetch(url);
    const data = await response.json();

    res.json({
      hours: data.result?.opening_hours?.weekday_text || null
    });
  } catch (err) {
    console.error('Error getting place details:', err);
    res.status(500).json({ error: err.message });
  }
});

// Update facility hours in database
app.post('/api/daycares/:id/hours', async (req, res) => {
  try {
    const { id } = req.params;
    const { hours } = req.body;

    if (!hours) {
      return res.status(400).json({ error: 'hours are required' });
    }

    const result = await pool.query(
      'UPDATE ca.care_centers SET facility_hours = $1 WHERE objectid = $2',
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
})


app.listen(port, () => {
  console.log(`CarefullyCare API running at http://localhost:${port}`);
});