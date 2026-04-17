import 'dotenv/config';
import express from 'express';
import cors from 'cors';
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

const app = express();
const port = process.env.PORT || 3001;
const GOOGLE_PLACES_API_KEY = process.env.GOOGLE_PLACES_API_KEY;

app.use(cors());
app.use(express.json());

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
newsRoutes(app, { NEWSAPI_KEY: process.env.NEWSAPI_KEY });

app.listen(port, () => {
  console.log(`CarefullyCare API running at http://localhost:${port}`);
});
