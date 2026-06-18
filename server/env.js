import dotenv from 'dotenv';

// Load base .env first, then let .env.local override it (the Vite/Next convention).
// This lets local dev point at the dev database via .env.local while .env holds the
// shared/prod defaults. In deployed environments (e.g. Render) neither file exists and
// the platform's real environment variables are used as-is.
dotenv.config();
dotenv.config({ path: '.env.local', override: true });
