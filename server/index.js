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
        facility_number as "facilityNumber",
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
        facilityNumber: row.facilityNumber,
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

// Search negative news about a daycare using NewsAPI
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

    // Build query - focus on California incidents at specific daycares
    const searchLower = searchTerm.toLowerCase();
    const hasChildcareInSearch = ['daycare', 'childcare', 'preschool', 'nursery'].some(term => searchLower.includes(term));
    const hasCaliforniaInSearch = ['california', 'alameda', 'oakland', 'san francisco', 'bay area', 'los angeles', 'san diego'].some(term => searchLower.includes(term));

    // Build search query - focus on specific incidents, not policy
    let searchQuery;
    if (hasChildcareInSearch && hasCaliforniaInSearch) {
      // Has both childcare and CA terms
      searchQuery = `${searchTerm} AND (abuse OR neglect OR arrested OR charged OR investigation OR injury OR cited)`;
    } else if (hasChildcareInSearch) {
      // Has childcare, add California
      searchQuery = `${searchTerm} AND California AND (abuse OR neglect OR arrested OR investigation)`;
    } else if (hasCaliforniaInSearch) {
      // Has California, add childcare
      searchQuery = `${searchTerm} AND (daycare OR preschool) AND (abuse OR neglect OR investigation)`;
    } else {
      // Add both childcare and California
      searchQuery = `${searchTerm} AND daycare AND California AND (abuse OR neglect OR investigation)`;
    }

    const url = new URL(NEWSAPI_URL);
    url.searchParams.set('q', searchQuery);
    url.searchParams.set('apiKey', NEWSAPI_KEY);
    url.searchParams.set('language', 'en');
    url.searchParams.set('sortBy', 'relevancy');
    url.searchParams.set('pageSize', '50');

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
    console.log(`NewsAPI returned ${data.articles?.length || 0} articles`);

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
      // MUST have: childcare term + negative keyword + California location, must NOT have exclusion terms
      .filter(article => {
        if (!article.hasChildcareTerm) {
          console.log(`Filtered (no childcare term): ${article.title?.substring(0, 50)}...`);
          return false;
        }
        if (!article.hasCaliforniaLocation) {
          console.log(`Filtered (not California): ${article.title?.substring(0, 50)}...`);
          return false;
        }
        if (article.hasExcludeTerm) {
          console.log(`Filtered (excluded topic): ${article.title?.substring(0, 50)}...`);
          return false;
        }
        if (article.keywordsFound.length === 0) {
          console.log(`Filtered (no negative keywords): ${article.title?.substring(0, 50)}...`);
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

app.listen(port, () => {
  console.log(`CarefullyCare API running at http://localhost:${port}`);
});
