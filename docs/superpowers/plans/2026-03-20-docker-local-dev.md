# Docker Local Dev Environment Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Complete local dev environment where `docker compose up` starts PostGIS + Express, and `npm run dev` starts Vite pointing at the containerized server.

**Architecture:** Docker Compose manages the DB (PostGIS) and Express API server. Vite runs on the host machine for fast HMR. Express hot-reloads inside Docker via `node --watch`. Services communicate over a Docker bridge network; host accesses them via mapped ports.

**Tech Stack:** Docker Compose, Node 20 Alpine, PostGIS 15, node --watch (Node 18+ built-in)

---

## File Map

| File | Action | What changes |
|---|---|---|
| `docker-compose.yml` | Modify | Add `server` service with volume mount, override DATABASE_URL, fix SSL, fix initdb path |
| `database/initdb/setup.sql` | Create (symlink/copy) | Only safe init files go here — mounted as initdb |
| `database/initdb/mn-setup.sql` | Create (symlink/copy) | |
| `.dockerignore` | Create | Exclude node_modules, dist, .env from build context |
| `.env.example` | Modify | Add all missing vars, update DATABASE_URL comment |

No Dockerfile needed — the server service uses a `node:20-alpine` image with a volume mount, so there's no image to build.

---

## Target Architecture

```
docker compose up
  ├── db      (PostGIS 15)  → localhost:15432
  └── server  (Express)     → localhost:3001

npm run dev (host Vite)     → localhost:5173
  └── VITE_API_URL=http://localhost:3001
```

---

### Task 1: Create `database/initdb/` with only safe init SQL

**Problem:** `docker-compose.yml` mounts `./database` as `docker-entrypoint-initdb.d`, which auto-runs ALL `.sql` files alphabetically — including `supabase-setup.sql` (Supabase-specific, will error). Fix: create a curated subdirectory and update the mount.

**Files:**
- Create: `database/initdb/` directory
- Copy: `database/setup.sql` → `database/initdb/setup.sql`
- Copy: `database/mn-setup.sql` → `database/initdb/mn-setup.sql`

- [ ] **Step 1: Create the initdb directory and copy safe files**

```bash
mkdir -p database/initdb
cp database/setup.sql database/initdb/setup.sql
cp database/mn-setup.sql database/initdb/mn-setup.sql
```

- [ ] **Step 2: Verify only the right files are there**

```bash
ls database/initdb/
```

Expected: `mn-setup.sql  setup.sql` (no supabase-setup.sql, no csv)

---

### Task 2: Add `.dockerignore`

**Files:**
- Create: `.dockerignore`

- [ ] **Step 1: Create `.dockerignore`**

```
node_modules
dist
.env
.env.local
```

- [ ] **Step 2: Verify file exists**

```bash
cat .dockerignore
```

---

### Task 3: Add Express server service to docker-compose

**Files:**
- Modify: `docker-compose.yml`

- [ ] **Step 1: Read current docker-compose.yml to understand existing structure**

Current file only has `db` service and `carefullycare_data` volume.

- [ ] **Step 2: Add `server` service and shared network**

Replace `docker-compose.yml` with:

```yaml
services:
  db:
    image: postgis/postgis:15-3.3
    platform: linux/amd64
    container_name: carefullycare-db
    environment:
      POSTGRES_USER: carefullycare
      POSTGRES_PASSWORD: carefullycare123
      POSTGRES_DB: carefullycare
    ports:
      - "15432:5432"
    volumes:
      - carefullycare_data:/var/lib/postgresql/data
      - ./database/initdb:/docker-entrypoint-initdb.d:ro
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U carefullycare -d carefullycare"]
      interval: 10s
      timeout: 5s
      retries: 5
    networks:
      - carefullycare

  server:
    image: node:20-alpine
    container_name: carefullycare-server
    working_dir: /app
    volumes:
      - .:/app
      - /app/node_modules
    ports:
      - "3001:3001"
    env_file:
      - .env
    environment:
      # Override DATABASE_URL to point at the Docker DB (not Neon)
      DATABASE_URL: postgresql://carefullycare:carefullycare123@db:5432/carefullycare
      # Disable SSL — local PostGIS has no SSL; db.js enables SSL whenever DATABASE_URL is set
      PGSSLMODE: disable
      PORT: 3001
    # npm install on first start (node_modules anonymous volume starts empty)
    command: sh -c "npm install && node --watch server/index.js"
    depends_on:
      db:
        condition: service_healthy
    networks:
      - carefullycare

networks:
  carefullycare:

volumes:
  carefullycare_data:
```

- [ ] **Step 3: Verify the file saved correctly**

```bash
cat docker-compose.yml
```

---

### Task 4: Update `.env.example`

**Files:**
- Modify: `.env.example`

- [ ] **Step 1: Replace `.env.example` with all current vars**

```bash
# Copy this file to .env and fill in your values

# Frontend — Vite dev server points here
VITE_API_URL=http://localhost:3001

# Mapbox token (public — get from mapbox.com)
VITE_MAPBOX_TOKEN=your-mapbox-token-here

# Database — for local Docker dev use the line below
# DATABASE_URL=postgresql://carefullycare:carefullycare123@localhost:15432/carefullycare
# For production (Neon):
DATABASE_URL=postgresql://user:password@host:5432/dbname?sslmode=require

# Google Places API key (needs Places, Geocoding APIs enabled)
GOOGLE_PLACES_API_KEY=your-google-places-key-here

# NewsAPI key — get one at https://newsapi.org
NEWSAPI_KEY=your-newsapi-key-here

# Upstash Redis (rate limiting + caching)
UPSTASH_REDIS_REST_URL=https://your-instance.upstash.io
UPSTASH_REDIS_REST_TOKEN=your-upstash-token-here
```

- [ ] **Step 2: Verify it looks right**

```bash
cat .env.example
```

---

### Task 5: Smoke test the full stack

- [ ] **Step 1: Start Docker services**

```bash
docker compose up
```

Expected: DB starts, becomes healthy, then server starts. You should see:
```
carefullycare-server  | CarefullyCare API running at http://localhost:3001
```

- [ ] **Step 2: Hit the health endpoint**

In a new terminal:
```bash
curl http://localhost:3001/api/health
```

Expected: JSON response with `{ "status": "ok", "count": <number> }`

- [ ] **Step 3: Start Vite on the host**

```bash
npm run dev
```

Expected: Vite starts on `http://localhost:5173`. Open in browser and verify the app loads and search works.

- [ ] **Step 4: Verify hot reload works on server**

Make a trivial change to `server/routes/health.js` (e.g., add a `console.log`). Save.

Expected: `node --watch` restarts the server automatically within 1-2 seconds.

- [ ] **Step 5: Commit**

```bash
git add docker-compose.yml .dockerignore .env.example docs/
git commit -m "feat: add Express server to docker compose for local dev"
```

---

## Notes

- `node --watch` is built into Node 18+ — no nodemon dependency needed
- The `server` service mounts the whole project at `/app` but excludes `node_modules` via the anonymous volume trick (`/app/node_modules`). This means the container uses its own installed modules — run `docker compose run server npm install` if you add packages.
- `DATABASE_URL` in the `environment:` block overrides the value from `.env` (env_file) — so the server always uses the Docker DB, not Neon, in local dev.
- Vite intentionally runs on the host (not in Docker) to avoid HMR websocket issues with containerized dev servers.
- The DB data persists in the `carefullycare_data` named volume. To reset: `docker compose down -v`
