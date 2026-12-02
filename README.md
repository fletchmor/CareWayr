# CareWayr

[![CI](https://github.com/fletchmor/CareWayr/actions/workflows/ci.yml/badge.svg)](https://github.com/fletchmor/CareWayr/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

A nationwide childcare search platform. Families enter their location (or a
home + work commute pair) and care needs, then browse licensed daycare
centers on an interactive map — with inspection/complaint records where
states publish them.

**Live:** [www.carewayr.com](https://www.carewayr.com) · **Coverage:** all 50 states + DC — 142,000+ licensed facilities

![CareWayr map view](public/hero-map.png)

## Why this project exists

Childcare licensing data is public, but every state publishes it differently —
different status vocabularies, different formats, different portals, and in
most states no map at all. CareWayr pulls that data into one normalized
schema and one search experience, so a parent can type an address instead of
learning 51 different government websites. California's data additionally
includes inspection and complaint history, which CareWayr surfaces directly
on each facility so parents don't have to go looking for it separately.

## Architecture

```mermaid
flowchart LR
    User(["Parent's browser"]) -->|HTTPS| FE["React 18 SPA\n(Vercel)"]
    FE -->|REST, JSON| API["Express 5 API\n(Render)"]
    API --> DB[("PostgreSQL 17 + PostGIS\n(Neon)")]
    API --> Cache[("Upstash Redis\n(response cache)")]
    API --> Google["Google Maps Platform\nGeocoding + Places"]
    API --> OSRM["OSRM demo server\n+ openstreetmap.de\n(routing)"]
    API --> CCLD["CA CCLD Transparency API\n(inspection reports)"]
    API --> GNews["Google News RSS\n(negative-news search)"]
```

| Layer | Technology | Hosting |
|---|---|---|
| Frontend | React 18 + TypeScript + Vite + Tailwind CSS 4, Leaflet maps (Mapbox tiles) | Vercel |
| Backend | Express 5 (`server/index.js`), ESM | Render (`carewayr.onrender.com`) |
| Database | PostgreSQL 17 + PostGIS 3.5 | Neon |
| Cache | Upstash Redis (REST) — response caching | Upstash |
| Analytics | Google Analytics (GA4), opt-in via `VITE_GA_MEASUREMENT_ID` — loaded by `src/lib/analytics.ts`, not hardcoded in `index.html` | — |

External services: Google Maps Platform (Geocoding, Places), OSRM demo server
(driving routes), `routing.openstreetmap.de` (walking routes), California
CCLD Transparency API (inspection reports), Google News RSS (negative-news
search — no API key required).

## Why these choices

Short version of the reasoning behind the technical decisions below — not
"best practice by default," but the actual constraint or tradeoff each one
was solving for.

- **Split hosting (Vercel + Render), not one platform.** The frontend is a
  static SPA that benefits from Vercel's edge CDN and zero-config previews;
  the backend is a long-lived Express process that needs a real Node runtime
  and a persistent `pg` connection pool. Running both on the host each is
  best at, rather than forcing one stack to do both jobs, kept each side
  simple. The cost is **deploy ordering**: a frontend change that depends on
  a new API shape can't go live before the API does (see *Deployment*).

- **Postgres + PostGIS, not a generic cloud "location API."** Commute-corridor
  search (`ST_DWithin` against a route linestring) and plain radius search
  both reduce to geometry math the database can index and execute in one
  query. Doing that client-side or with a non-spatial store would mean
  pulling thousands of rows per request just to filter them in application
  code. Neon specifically (vs. a self-managed Postgres) was chosen for
  branching — the dev branch holds a full 50-state copy so schema changes
  and new-state backfills are tested against realistic data before prod.

- **A single normalized `is_active` column, not per-state `if` statements.**
  Every state licenses facilities under a different status vocabulary
  (`LICENSED`, `Active`, `OPEN`, ...). Branching on `state_code` inside every
  query that needs "currently open" facilities would mean touching N call
  sites every time a 51st state's rule is understood better. Instead, a
  boot-time backfill (`server/migrate.js`) computes `is_active` once per row,
  and every search query becomes `WHERE is_active` — one rule, one place,
  reusable regardless of how many states get added later.

- **A boot-time schema guard, not a manual migration step before deploy.**
  `ensureSchema()` runs on every server start and is additive-and-idempotent
  only (add column if missing → backfill NULLs → create index). That means a
  Render deploy can never "forget" to run a migration and crash-loop on a
  missing column — the API self-heals its own schema shape before accepting
  traffic. Destructive changes are deliberately kept **out** of this path and
  done by hand, since idempotent-and-safe is the whole point.

- **Facility-type filtering on the client, not the server.** Only CA, MN, and
  WA currently expose a care-type taxonomy worth filtering on
  (`TYPED_STATES` in `App.tsx`). Rather than build server-side filtering
  logic for three states and leave the other 48 unfiltered by omission, the
  server returns every active facility for a state and the client decides
  whether to show type chips — so a new state with good taxonomy data later
  is a frontend-only change, and no state is ever silently filtered to zero
  results because its data doesn't fit the CA/MN/WA mold.

- **Leaflet + Mapbox tiles, not the Google Maps JS SDK.** Leaflet is a
  lightweight, framework-agnostic renderer; pointing it at Mapbox's tile
  layer (rather than Google's) avoids pulling in Google's much heavier Maps
  JS bundle just to draw pins and a polyline — the map here doesn't need
  Street View or Google's POI layer, just geometry.

- **Upstash Redis over the REST API, not a persistent TCP client.** Render's
  free/hobby tiers and serverless-adjacent environments don't always keep a
  long-lived socket alive cleanly. Upstash's REST interface trades a little
  latency for a connection model that never goes stale, which matters more
  here than shaving milliseconds off a cache hit that's already saving an
  external API call.

- **In-memory rate limiting, not Redis-backed.** `express-rate-limit`'s
  default in-memory store is per-process, which is a real limitation on a
  multi-instance deploy — but CareWayr runs a single Render instance, so a
  shared Redis-backed limiter would add a network round-trip to every single
  request for no behavioral benefit yet. It's one of the first things to
  swap if the backend ever scales horizontally.

- **A CORS allowlist, not `*`.** The API is public-read (no auth), so CORS
  isn't protecting private data — but an open `*` would let any third-party
  site silently piggyback on CareWayr's Google Places/Geocoding quota using
  the visitor's browser as a relay. The allowlist in `server/index.js` scopes
  requests to the actual frontend origins (prod, the Vercel preview pattern,
  and localhost for dev).

- **Google News RSS, not a paid news API.** Negative-news search needs
  recency and broad coverage more than a polished API contract — Google
  News' public RSS feed gives both for free, which matters for a project
  with no ad revenue. (An earlier version of this backend wired up a
  `NEWSAPI_KEY` for this; it was dead code by the time news.js was rewritten
  to scrape RSS directly, and has since been removed — see `SECURITY.md` for
  why that kind of drift is worth watching for.)

- **Analytics loaded conditionally from a TS module, not hardcoded in
  `index.html`.** `src/lib/analytics.ts` only injects `gtag.js` when
  `VITE_GA_MEASUREMENT_ID` is set at build time. A GA measurement ID isn't a
  secret, but hardcoding one in `index.html` means every fork, preview
  deploy, or local build silently reports its traffic into *this* project's
  GA property unless someone remembers to go delete it. Making it opt-in and
  env-driven means the default for anyone else running this code is simply
  no analytics.

- **OSRM's public demo server for routing — a deliberate, documented
  shortcut.** `router.project-osrm.org` and `routing.openstreetmap.de` are
  volunteer-run and explicitly not for production/commercial use. They were
  the fastest way to ship commute-mode search while validating whether
  anyone used the feature at all, with the understanding that real traffic
  requires migrating to Mapbox Directions, Google, or a self-hosted OSRM
  instance before scaling. See *Known Production Caveats* below — this is
  the single biggest scaling risk in the stack, flagged on purpose rather
  than discovered later.

## API Endpoints

All endpoints are `GET`. Global rate limit: 120 req/min/IP; endpoints marked
⏱ share a tighter 20 req/min/IP limit (they call paid or third-party-demo
APIs). Cached responses via Upstash Redis where noted.

| Endpoint | Params | Notes |
|---|---|---|
| `/api/health` | — | Status + total center count |
| `/api/daycares` | `lat`, `lng`, `radius` (mi, default 10, max 50), `limit` (default/max 5000), `state` | PostGIS radius search, active facilities only, deduped. Cache 6 h (coords rounded ~100 m) |
| `/api/daycares/commute` ⏱ | `lat1`, `lng1`, `lat2`, `lng2`, `buffer` (mi, default 0.5, max 1), `state` | Facilities within the buffer of the OSRM driving route (PostGIS corridor). **Mounted before `/api/daycares/:id`** |
| `/api/daycares/:id` | — | Single facility by `objectid` |
| `/api/daycares/:id/hours` | — | Hours: DB → Google Places fallback (persists result; no client POST) |
| `/api/geocode` ⏱ | `address` | Google Geocoding, validated against 50 states + DC; rejects territories/vague results. Cache 1 h |
| `/api/geocode/suggest` ⏱ | `q` | Autocomplete suggestions, filtered to supported states |
| `/api/distance` ⏱ | `originLat/Lng`, `destLat/Lng` | Driving (OSRM, with polyline) + walking (`routing.openstreetmap.de`) in one call. Cache 24 h |
| `/api/workplaces` ⏱ | `lat`, `lng`, `radius` | Nearby offices via **Google Places Nearby Search**. Redis-cached |
| `/api/companies/childcare-benefits` | `lat`, `lng`, `radius` (default 50) | Curated in-code employer list (currently Bay-Area-centric) |
| `/api/facilities/:facilityNumber/reports` | `limit` (default 5) | CCLD inspection/complaint reports (California only). Cache 24 h |
| `/api/news/search` ⏱ | `query` | Negative-news search over Google News' public RSS feed (no API key) |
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
- `docs/superpowers/` holds the spec + task-by-task implementation plan actually used to build the 50-state expansion and a few other features — kept as a record of how the work was scoped and verified, not just what shipped.

## Running Locally

```bash
npm install
cp .env.example .env    # fill in DATABASE_URL, GOOGLE_PLACES_API_KEY, etc.

# Terminal 1 — Express API on :3001
npm run server

# Terminal 2 — Vite dev server on :5173
npm run dev
```

Environment loading (`server/env.js`): `.env` is loaded first, then `.env.local` **overrides** it. Convention: `.env` holds the production Neon URL, `.env.local` the Neon dev-branch URL — so local runs hit the dev branch by default. On Render/Vercel neither file exists; platform env vars are used.

An optional local PostGIS container is available: `docker-compose up db` (postgis/postgis:15-3.3, exposed on port **5550**, user/db `carefullycare` — a local-only, non-secret dev credential, not reachable outside your machine).

## Environment Variables

### Render (API)
| Var | Purpose |
|---|---|
| `DATABASE_URL` | Neon PostgreSQL connection string |
| `GOOGLE_PLACES_API_KEY` | Google key — enable Places, Geocoding APIs |
| `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` | Upstash Redis (response caching) |

### Vercel (Frontend)
| Var | Purpose |
|---|---|
| `VITE_API_URL` | Render API URL (`https://carewayr.onrender.com`); defaults to `http://localhost:3001` in dev |
| `VITE_MAPBOX_TOKEN` | Mapbox public token — map tile layer in `daycare-map.tsx` |
| `VITE_GA_MEASUREMENT_ID` | Optional. Google Analytics (GA4) ID — unset means no analytics at all; never defaults to this project's own property |

See `.env.example` for the local template.

## Testing & CI/CD

```bash
npm run lint       # ESLint (TypeScript + React Hooks + React Refresh rules)
npm run typecheck  # tsc --noEmit
npm test           # Vitest
npm run build      # Production Vite build
```

GitHub Actions (`.github/workflows/`) runs on every push and PR to `master`/`dev`:

- **`ci.yml`** — lint → typecheck → test → build, plus a non-blocking
  `npm audit` and a [Gitleaks](https://github.com/gitleaks/gitleaks) secret
  scan on every push, so a committed credential or a type error surfaces
  before merge, not after a bad deploy.
- **Dependabot** (`.github/dependabot.yml`) opens weekly PRs for outdated npm
  and GitHub Actions dependencies, grouped by production vs. dev deps to keep
  the PR count manageable.
- **`notify-google-chat.yml`** — posts a one-line summary of each push to a
  Google Chat space, mostly so a solo maintainer doesn't have to keep a
  GitHub tab open to notice CI results.

Unit test coverage is currently focused on `src/app/utils/hours.ts`
(`compressHours`) — the one piece of display logic with enough edge cases
(overlapping day ranges, closed days, missing data) to be worth pinning down
with tests. Expanding coverage to the route layer is open work.

Deploys themselves are **not** part of this pipeline — Vercel and Render each
watch the repo directly and auto-deploy on push to `master` (see
*Deployment* below). CI's job is to catch a broken build before it reaches
either platform, not to trigger the deploy.

## Project Structure

```
carefullycare/
├── server/
│   ├── index.js      # Express entry: CORS, rate limits, mounts routes, runs schema guard
│   ├── env.js        # dotenv loader (.env then .env.local override) — imported first
│   ├── db.js         # pg Pool (DATABASE_URL)
│   ├── redis.js      # Upstash Redis REST client (response caching)
│   ├── migrate.js    # ensureSchema(): idempotent boot-time schema guard (is_active)
│   ├── states.js     # SUPPORTED_STATES (50 + DC), STATE_NAMES, normalizeState()
│   └── routes/       # One module per route group; each exports (app, deps) => registers routes
├── src/
│   ├── main.tsx       # Entry — renders App
│   ├── styles/        # Fonts (Figtree), Tailwind, theme
│   └── app/
│       ├── App.tsx        # Routing, search state, data fetching, per-state type filters
│       ├── pages/         # landing, needs-form, about, employer-benefits, news
│       ├── components/    # daycare-card, daycare-detail, daycare-map, daycare-compare, news-search
│       └── utils/         # hours.ts (compressHours), facility.ts (type labels/styles, dates)
├── database/
│   ├── migrations/   # 001 merge → app schema · 002 cleanup · 003 is_active
│   └── backups/      # pg_dump safety nets (gitignored)
├── scripts/           # One-off data scripts (fetch-hours, load-overture-workplaces)
├── archive/           # Shelved features, kept outside the build (see archive/README.md)
├── docs/ops/          # Rollout analyses & runbooks (e.g. 50-state launch)
├── docs/superpowers/  # Specs + implementation plans for past features
└── metadata/          # OG/social metadata assets + source-data provenance
```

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
- CI (above) runs independently of deploys and does not gate them — a red
  Actions run on `master` is a signal to check before the next push, not a
  blocker Vercel/Render themselves respect.

## Troubleshooting

1. **Backend changes not appearing** — restart `npm run server`. If the port is stuck: old process keeps 3001 and the new one exits silently; `kill -9` the old pid.
2. **Frontend stale** — hard refresh; if needed `rm -rf node_modules/.vite` and restart.
3. **Local server hitting the wrong DB** — check `.env.local` (it overrides `.env`; see `server/env.js`).
4. **`/api/daycares/commute` returning 500** — `commute.js` must be mounted before `daycares.js` in `index.js`, or Express matches it as `/:id`.

## Security

No secrets, API keys, or connection strings are committed — see
`.env.example` for the full list of what to configure, and `SECURITY.md` for
how input validation, rate limiting, and dependency scanning are handled,
and how to report a vulnerability.

## Known Production Caveats

- **Routing servers are demo-tier:** `router.project-osrm.org` and `routing.openstreetmap.de` are not for heavy commercial use. Migrate to Mapbox Directions / Google / self-hosted OSRM before scaling traffic.
- **Inspection reports are CA-only** (CCLD Transparency API). Other states show a notice instead.
- **Employer-benefits list is curated and Bay-Area-centric** while the rest of the product is nationwide.
- **Single JS bundle (~565 KB minified)** — no route-based code splitting yet; fine at current traffic, worth revisiting before a large marketing push.

## License

Code is [MIT licensed](LICENSE). Facility data is third-party public open
data with its own per-publisher terms — see `ATTRIBUTIONS.md`.
