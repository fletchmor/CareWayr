import './env.js';
import express from 'express';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import pool from './db.js';
import healthRoutes from './routes/health.js';
import commuteRoutes from './routes/commute.js';
import daycareRoutes from './routes/daycares.js';
import geocodeRoutes from './routes/geocode.js';
import distanceRoutes from './routes/distance.js';
import placesRoutes from './routes/places.js';
import workplaceRoutes from './routes/workplaces.js';
import companyRoutes from './routes/companies.js';
import facilityRoutes from './routes/facilities.js';
import newsRoutes from './routes/news.js';
import { ensureSchema } from './migrate.js';

const app = express();
const port = process.env.PORT || 3001;
const GOOGLE_PLACES_API_KEY = process.env.GOOGLE_PLACES_API_KEY;

app.use(cors({ origin: ['https://carewayr.vercel.app', 'https://www.carewayr.com', 'https://carewayr.com', 'http://localhost:5173', /\.vercel\.app$/] }));
app.use(express.json());

// Global rate limit — 120 req/min per IP
app.use(rateLimit({ windowMs: 60_000, max: 120, standardHeaders: true, legacyHeaders: false }));

// Tighter limit on endpoints that hit Google APIs or third-party demo routing
// servers — both to control paid-API spend and to avoid getting the app's
// outbound IP rate-limited or banned by OSRM's/OpenStreetMap's free tier.
const externalApiLimit = rateLimit({ windowMs: 60_000, max: 20, standardHeaders: true, legacyHeaders: false });
app.use('/api/geocode', externalApiLimit);
app.use('/api/workplaces', externalApiLimit);
app.use('/api/places', externalApiLimit);
app.use('/api/news', externalApiLimit);
app.use('/api/distance', externalApiLimit);
app.use('/api/daycares/commute', externalApiLimit);

// Mount route modules
healthRoutes(app, { pool });
commuteRoutes(app, { pool });
daycareRoutes(app, { pool, GOOGLE_PLACES_API_KEY });
geocodeRoutes(app, { googleApiKey: GOOGLE_PLACES_API_KEY });
distanceRoutes(app);
placesRoutes(app, { GOOGLE_PLACES_API_KEY });
workplaceRoutes(app, { GOOGLE_PLACES_API_KEY });
companyRoutes(app);
facilityRoutes(app);
newsRoutes(app); // Google News RSS — no API key required

// Ensure required schema (e.g. the is_active column) exists before serving, so a
// deploy never breaks on a missing migration. Failures are logged but non-fatal —
// the server still starts (avoids a crash loop), and per-request error handling
// surfaces any genuinely broken queries.
try {
  await ensureSchema(pool);
  console.log('Schema guard: ensured is_active column is present');
} catch (err) {
  console.error('Schema guard failed (continuing to start anyway):', err.message);
}

app.listen(port, () => {
  console.log(`CarefullyCare API running at http://localhost:${port}`);
});
