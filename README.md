# CareWayr

A nationwide childcare search platform. Families enter their location (or a home + work commute pair) and care needs, then browse licensed daycare centers on an interactive map — with inspection/complaint records where states publish them.

**Live:** [www.carewayr.com](https://www.carewayr.com) · **Coverage:** all 50 states + DC — 142,000+ licensed facilities

## Architecture

| Layer | Technology | Hosting |
|---|---|---|
| Frontend | React 18 + TypeScript + Vite + Tailwind CSS 4, Leaflet maps (Mapbox tiles) | Vercel |
| Backend | Express 5 (`server/index.js`), ESM | Render (`carewayr.onrender.com`) |
| Database | PostgreSQL 17 + PostGIS 3.5 | Neon |
| Cache | Upstash Redis (REST) — response caching | Upstash |
| Analytics | Google Analytics (`G-SSH3XKPW1M`, tag in `index.html`) | — |

External services: Google Maps Platform (Geocoding, Places), OSRM demo server (driving routes), `routing.openstreetmap.de` (walking routes), California CCLD Transparency API (inspection reports), NewsAPI.

## Running Locally

```bash
npm install

# Terminal 1 — Express API on :3001
npm run server

# Terminal 2 — Vite dev server on :5173
npm run dev
```

Environment loading (`server/env.js`): `.env` is loaded first, then `.env.local` **overrides** it. Convention: `.env` holds the production Neon URL, `.env.local` the Neon dev-branch URL — so local runs hit the dev branch by default. On Render/Vercel neither file exists; platform env vars are used.

An optional local PostGIS container is available: `docker-compose up db` (postgis/postgis:15-3.3, exposed on port **5550**, user/db `carefullycare`).

## Project Structure

```
carefullycare/
├── server/
│   ├── index.js        # Express entry: CORS, rate limits, mounts routes, runs schema guard
│   ├── env.js          # dotenv loader (.env then .env.local override) — imported first
│   ├── db.js           # pg Pool (DATABASE_URL)
│   ├── redis.js        # Upstash Redis REST client (response caching)
│   ├── migrate.js      # ensureSchema(): idempotent boot-time schema guard (is_active)
│   ├── states.js       # SUPPORTED_STATES (50 + DC), STATE_NAMES, normalizeState()
│   └── routes/         # One module per route group; each exports (app, deps) => registers routes
├── src/
│   ├── main.tsx        # Entry — renders App
│   ├── styles/         # Fonts (Figtree), Tailwind, theme
│   └── app/
│       ├── App.tsx     # Routing, search state, data fetching, per-state type filters
│       ├── pages/      # landing, needs-form, about, employer-benefits, news
│       ├── components/ # daycare-card, daycare-detail, daycare-map, daycare-compare, news-search
│       └── utils/      # hours.ts (compressHours), facility.ts (type labels/styles, dates)
├── database/
│   ├── migrations/     # 001 merge → app schema · 002 cleanup · 003 is_active
│   └── backups/        # pg_dump safety nets (gitignored)
├── scripts/            # One-off data scripts (fetch-hours, load-overture-workplaces)
├── archive/            # Shelved features, kept outside the build (see archive/README.md)
├── docs/ops/           # Rollout analyses & runbooks (e.g. 50-state launch)
└── metadata/           # OG/social metadata assets
```

## API Endpoints

All endpoints are `GET`. Global rate limit: 120 req/min/IP; endpoints marked ⏱ share a tighter 20 req/min/IP limit (they call paid/external APIs). Cached responses via Upstash Redis where noted.

| Endpoint | Params | Notes |
|---|---|---|
| `/api/health` | — | Status + total center count |
| `/api/daycares` | `lat`, `lng`, `radius` (mi, default 10, max 50), `limit` (default/max 5000), `state` | PostGIS radius search, active facilities only, deduped. Cache 6 h (coords rounded ~100 m) |
| `/api/daycares/commute` | `lat1`, `lng1`, `lat2`, `lng2`, `buffer` (mi, default 0.5, max 1), `state` | Facilities within the buffer of the OSRM driving route (PostGIS corridor). **Mounted before `/api/daycares/:id`** |
| `/api/daycares/:id` | — | Single facility by `objectid` |
| `/api/daycares/:id/hours` | — | Hours: DB → Google Places fallback (persists result; no client POST) |
| `/api/geocode` ⏱ | `address` | Google Geocoding, validated against 50 states + DC; rejects territories/vague results. Cache 1 h |
| `/api/geocode/suggest` ⏱ | `q` | Autocomplete suggestions, filtered to supported states |
| `/api/distance` | `originLat/Lng`, `destLat/Lng` | Driving (OSRM, with polyline) + walking (`routing.openstreetmap.de`) in one call. Cache 24 h |
| `/api/workplaces` ⏱ | `lat`, `lng`, `radius` | Nearby offices via **Google Places Nearby Search**. Redis-cached |
| `/api/companies/childcare-benefits` | `lat`, `lng`, `radius` (default 50) | Curated in-code employer list (currently Bay-Area-centric) |
| `/api/facilities/:facilityNumber/reports` | `limit` (default 5) | CCLD inspection/complaint reports (California only). Cache 24 h |
| `/api/news/search` ⏱ | `query` | Negative-news search via NewsAPI |
| `/api/places/find`, `/api/places/details` ⏱ | `name`+`city` / `place_id` | Google Places lookup for hours |

## Database

Single unified table **`app.care_centers`** (PK `objectid`, `UNIQUE (facility_number, state_code)`), with PostGIS `geometry` (SRID 4326, GiST-indexed).

- **51 jurisdictions** (50 states + DC), 142,936 rows as of the July 2026 launch.
- **`is_active`** normalizes each state's "open & licensed" rule at the data layer; every search filters `WHERE is_active`:
  - CA → `facility_status = 'LICENSED'`
  - MN → `LICENSED` **and** center types (`Child Care Center`, `Certified Child Care Center`) — family child care is present in the data but not surfaced
  - WA → `Active`
  - all other states → `OPEN`
- `server/migrate.js` re-applies this schema idempotently at every boot (add column → backfill NULLs → index), so deploys never depend on a manual migration step.
- Migrations history in `database/migrations/`; ops history (incl. the 50-state rollout runbook) in `docs/ops/`.

## Environment Variables

### Render (API)
| Var | Purpose |
|---|---|
| `DATABASE_URL` | Neon PostgreSQL connection string |
| `GOOGLE_PLACES_API_KEY` | Google key — enable Places, Geocoding APIs |
| `NEWSAPI_KEY` | NewsAPI key |
| `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` | Upstash Redis (response caching) |

### Vercel (Frontend)
| Var | Purpose |
|---|---|
| `VITE_API_URL` | Render API URL (`https://carewayr.onrender.com`); defaults to `http://localhost:3001` in dev |
| `VITE_MAPBOX_TOKEN` | Mapbox public token — map tile layer in `daycare-map.tsx` |

See `.env.example` for the local template.

## Common Edits

| Change | File | Where |
|---|---|---|
| Facility-type filter chips (per state) | `src/app/App.tsx` | `CA_/MN_/WA_FACILITY_TYPES`, `TYPED_STATES`, `CARE_TYPE_TO_FACILITY_TYPES` |
| Type badge labels/colors | `src/app/utils/facility.ts` | `FACILITY_TYPE_LABELS`, `getFacilityTypeStyle` |
| Card / detail / map / compare UI | `src/app/components/` | respective component |
| Landing page | `src/app/pages/landing-page.tsx` | |
| Supported states | `server/states.js` | single source of truth |
| Active-facility rule | `server/migrate.js` + `database/migrations/003` | keep both in sync |
| Employer benefits list | `server/routes/companies.js` | `COMPANIES_WITH_CHILDCARE_BENEFITS` |
| API endpoints | `server/routes/` | one module per group |

## Scripts

```bash
node scripts/fetch-hours.js 100          # Backfill facility hours via Google Places
node scripts/fetch-hours-livermore.js    # Livermore-area hours backfill
node scripts/load-overture-workplaces.js # (historical) Overture Maps places loader
```

## Deployment

- Push to `master` → Vercel (frontend) and Render (API) auto-deploy.
- **Order matters for breaking changes:** the API must be live before a frontend that depends on it. Render builds are slower than Vercel's; watch the Render dashboard until **Live**.
- Boot-time schema guard (`ensureSchema`) makes API deploys independent of manual DB migration ordering.
- Rollback: Render/Vercel dashboard → previous deploy. DB safety nets: `database/backups/` dumps + Neon point-in-time restore.

## Troubleshooting

1. **Backend changes not appearing** — restart `npm run server`. If the port is stuck: old process keeps 3001 and the new one exits silently; `kill -9` the old pid.
2. **Frontend stale** — hard refresh; if needed `rm -rf node_modules/.vite` and restart.
3. **Local server hitting the wrong DB** — check `.env.local` (it overrides `.env`; see `server/env.js`).
4. **`/api/daycares/commute` returning 500** — `commute.js` must be mounted before `daycares.js` in `index.js`, or Express matches it as `/:id`.

## Known Production Caveats

- **Routing servers are demo-tier:** `router.project-osrm.org` and `routing.openstreetmap.de` are not for heavy commercial use. Migrate to Mapbox Directions / Google / self-hosted OSRM before scaling traffic.
- **Inspection reports are CA-only** (CCLD Transparency API). Other states show a notice instead.
- **Employer-benefits list is curated and Bay-Area-centric** while the rest of the product is nationwide.
