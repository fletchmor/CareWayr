# Carefullycare

A childcare discovery platform for California families.

## Running the App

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
carefullycare-poc/
├── server/
│   └── index.js              # Backend API - all endpoints live here
├── src/app/
│   ├── App.tsx               # Main app - routing, state, filters
│   └── components/
│       ├── daycare-card.tsx      # Individual daycare card in list
│       ├── daycare-detail.tsx    # Detail view when you click a daycare
│       ├── daycare-map.tsx       # Map component with markers
│       ├── employer-benefits.tsx # Employer benefits page
│       ├── landing-page.tsx      # Home page
│       ├── needs-form.tsx        # Initial preferences form
│       └── about-page.tsx        # About page
└── database/
    └── setup.sql             # Database schema
```

## Common Edits & Where to Make Them

| What you want to change | File | Location |
|------------------------|------|----------|
| Filter options (facility types, distance) | `src/app/App.tsx` | Lines 24-29 (`FACILITY_TYPES` array) |
| Card labels (badge text like "Childcare Center") | `src/app/components/daycare-card.tsx` | Lines 4-10 (`formatFacilityType` function) |
| Card layout (what info shows on each card) | `src/app/components/daycare-card.tsx` | |
| Detail page (info when clicking a daycare) | `src/app/components/daycare-detail.tsx` | |
| Map markers & popups | `src/app/components/daycare-map.tsx` | |
| Landing page text/layout | `src/app/components/landing-page.tsx` | |
| API endpoints (what data is fetched) | `server/index.js` | |
| Employer benefits data | `server/index.js` | Lines 20-480 (`COMPANIES_WITH_CHILDCARE_BENEFITS` array) |
| News filtering keywords | `server/index.js` | Lines 1020-1050 |

## Editing Labels & Display Text

### Filter Button Labels (App.tsx)

```typescript
const FACILITY_TYPES = [
  { id: "INFANT CENTER", label: "Infant Center", color: "pink" },
  { id: "DAY CARE CENTER", label: "Childcare Center", color: "teal" },
  { id: "PRESCHOOL", label: "Preschool", color: "purple" },
  { id: "SCHOOL AGE DAY CARE CENTER", label: "School Age Center", color: "blue" },
];
```

- `id` = must match database value exactly (don't change unless database changes)
- `label` = what users see in the filter buttons (change this freely)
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

- Left side (key) = database value (don't change)
- Right side (value) = display text (change this freely)

## Changing Colors

Colors use Tailwind CSS classes. Common patterns:

- `bg-teal-600` = background color
- `text-pink-700` = text color
- `border-gray-200` = border color

Color scale: 50 (lightest) → 950 (darkest)

Available colors: `slate`, `gray`, `red`, `orange`, `amber`, `yellow`, `lime`, `green`, `emerald`, `teal`, `cyan`, `sky`, `blue`, `indigo`, `violet`, `purple`, `fuchsia`, `pink`, `rose`

## Adding New Data Fields

1. Add the field to the SQL query in `server/index.js`
2. Add it to the response mapping in the same endpoint
3. Update the TypeScript interface in the component (e.g., `Daycare` in `daycare-card.tsx`)
4. Use the field in the component JSX

## Troubleshooting

### Changes not appearing?

1. **Backend changes**: Restart `npm run server`
2. **Frontend changes**: Usually hot-reloads automatically
3. **Still not working**: Hard refresh browser (Cmd+Shift+R on Mac)
4. **Cache issues**: Run `rm -rf node_modules/.vite` then restart `npm run dev`

### API not working?

- Make sure PostgreSQL is running
- Check the server terminal for error messages
- Verify database connection settings in `server/index.js`

## Environment Variables

Create a `.env` file in the root:

```
VITE_API_URL=http://localhost:3001
```

For production, set this to your deployed API URL.

## Database

The app uses PostgreSQL with PostGIS for geographic queries. See `database/setup.sql` for the schema.

Key table: `ca.care_centers` - California childcare facility data from CDSS.
