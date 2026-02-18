# Carefullycare

A childcare discovery platform for California families.

## Deployment

- **Frontend**: Vercel
- **Backend**: Render (https://carefully-care.onrender.com)
- **Database**: Supabase (PostgreSQL with PostGIS)

## Running Locally

```bash
# Install dependencies
npm install

# Terminal 1 - Backend API
npm run server

# Terminal 2 - Frontend
npm run dev
```

The frontend runs on `http://localhost:5173` and the backend on `http://localhost:3001`.

## Project Structure

```
carefullycare/
├── server/
│   ├── index.js                     # Express entry (setup, middleware, mount routes)
│   ├── db.js                        # PostgreSQL Pool creation
│   ├── utils.js                     # Shared helpers (calculateDistance)
│   └── routes/
│       ├── health.js                # GET /api/health
│       ├── daycares.js              # GET /api/daycares, GET /api/daycares/:id, POST hours
│       ├── geocode.js               # GET /api/geocode
│       ├── distance.js              # GET /api/distance
│       ├── places.js                # GET /api/places/find, /api/places/details
│       ├── workplaces.js            # GET /api/workplaces (Overpass API)
│       ├── companies.js             # GET /api/companies/childcare-benefits
│       ├── facilities.js            # GET /api/facilities/:facilityNumber/reports
│       └── news.js                  # GET /api/news/search
├── src/app/
│   ├── App.tsx                      # Main app - routing, state, filters
│   ├── pages/
│   │   ├── landing-page.tsx         # Home page
│   │   ├── needs-form.tsx           # Initial preferences form
│   │   ├── about-page.tsx           # About page
│   │   ├── concierge-page.tsx       # Concierge service page
│   │   ├── coming-soon.tsx          # Coming soon page (www domain)
│   │   └── employer-benefits.tsx    # Employer childcare benefits page
│   └── components/
│       ├── daycare-card.tsx         # Individual daycare card in list
│       ├── daycare-detail.tsx       # Detail view when you click a daycare
│       ├── daycare-map.tsx          # Map component with markers
│       └── news-search.tsx          # News monitoring component
├── scripts/
│   ├── fetch-hours.js               # Fetch hours from Google Places API
│   └── fetch-hours-livermore.js     # Fetch hours for Livermore area
├── database/
│   ├── setup.sql                    # Local PostgreSQL setup
│   └── supabase-setup.sql           # Supabase setup
└── public/
    └── logo.png                     # App logo
```

## Environment Variables

Create a `.env` file in the root:

```bash
# Database (Supabase connection string)
DATABASE_URL=postgresql://postgres:PASSWORD@db.PROJECT.supabase.co:5432/postgres

# Google Places API (for fetching facility hours)
GOOGLE_PLACES_API_KEY=your_google_api_key

# Frontend API URL (for local development)
VITE_API_URL=http://localhost:3001
```

**Vercel Environment Variables:**
- `VITE_API_URL` = Your Render URL (https://carefully-care.onrender.com)

**Render Environment Variables:**
- `DATABASE_URL` = Your Supabase connection string
- `GOOGLE_PLACES_API_KEY` = Your Google API key

## Common Edits

| What you want to change | File | Location |
|------------------------|------|----------|
| Filter options | `src/app/App.tsx` | `FACILITY_TYPES` array |
| Card labels | `src/app/components/daycare-card.tsx` | `formatFacilityType` function |
| Card layout | `src/app/components/daycare-card.tsx` | |
| Detail page | `src/app/components/daycare-detail.tsx` | |
| Map markers | `src/app/components/daycare-map.tsx` | |
| Landing page | `src/app/pages/landing-page.tsx` | |
| API endpoints | `server/routes/` | Individual route files |
| Employer benefits | `server/routes/companies.js` | `COMPANIES_WITH_CHILDCARE_BENEFITS` array |

## Editing Labels

### Filter Button Labels (App.tsx)

```typescript
const FACILITY_TYPES = [
  { id: "INFANT CENTER", label: "Infant Center", color: "pink" },
  { id: "DAY CARE CENTER", label: "Childcare Center", color: "teal" },
  { id: "PRESCHOOL", label: "Preschool", color: "purple" },
  { id: "SCHOOL AGE DAY CARE CENTER", label: "School Age Center", color: "blue" },
];
```

- `id` = must match database value exactly
- `label` = display text (change freely)
- `color` = button color when selected

### Card Badge Labels (daycare-card.tsx)

```typescript
const formatFacilityType = (type: string): string => {
  const typeMap: Record<string, string> = {
    "INFANT CENTER": "Infant Center",
    "DAY CARE CENTER": "Childcare Center",
    "PRESCHOOL": "Preschool",
    "SCHOOL AGE DAY CARE CENTER": "School Age Center",
  };
  return typeMap[type] || type;
};
```

## Scripts

### Fetch Hours from Google Places

```bash
# Fetch hours for daycares (general)
node scripts/fetch-hours.js 100

# Fetch hours for Livermore area specifically
node scripts/fetch-hours-livermore.js
```

## Troubleshooting

### Changes not appearing?

1. **Backend**: Restart `npm run server`
2. **Frontend**: Hard refresh (Cmd+Shift+R)
3. **Cache issues**: `rm -rf node_modules/.vite` then restart

### Production not updating?

1. Push changes to git
2. Vercel auto-deploys on push
3. Render may need manual redeploy

## Database

PostgreSQL with PostGIS for geographic queries.

Key table: `ca.care_centers` - California childcare facility data from CDSS.

To add a new column:
```sql
ALTER TABLE ca.care_centers ADD COLUMN column_name TEXT;
```
