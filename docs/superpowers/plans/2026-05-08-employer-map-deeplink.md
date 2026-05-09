# Employer Benefits Map Deep-Link + Search Bar Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** When a user clicks "View Benefits" on an employer map pin, navigate to the in-app Employer Benefits page with the search bar pre-filled and that company's card auto-expanded; also add a standalone search bar to the Employer Benefits page.

**Architecture:** Callback prop `onEmployerBenefitsClick` threads from `DaycareMap` → `App.tsx` which stores the clicked company name in state and switches views. `EmployerBenefits` gains an `initialSearch` prop that seeds its new `searchQuery` state and auto-expands the matching card. The back button is fixed to return to the view the user came from (search or landing).

**Tech Stack:** React 18, TypeScript, Tailwind CSS, Vite — no test framework present; verification is TypeScript compilation + manual browser testing.

---

## File Map

| File | Change |
|---|---|
| `src/app/components/daycare-map.tsx` | Add `onEmployerBenefitsClick` prop to `DaycareMapProps` and `EmployerMarkerProps`; replace external link with button |
| `src/app/App.tsx` | Add `selectedEmployerName` + `employerBenefitsPreviousView` state; wire callback; fix back button; pass `initialSearch` |
| `src/app/pages/employer-benefits.tsx` | Add `initialSearch` prop, `searchQuery` state, search bar UI, name filter, auto-expand effect |

---

### Task 1: Update `DaycareMap` — replace external link with in-app callback

**Files:**
- Modify: `src/app/components/daycare-map.tsx`

- [ ] **Step 1: Add `onEmployerBenefitsClick` to `EmployerMarkerProps`**

In `daycare-map.tsx`, find the `EmployerMarkerProps` interface (currently lines 365-368) and add the new optional callback:

```typescript
interface EmployerMarkerProps {
  company: EmployerCompany;
  zoomedInRef: MutableRefObject<boolean>;
  onEmployerBenefitsClick?: (company: EmployerCompany) => void;
}
```

- [ ] **Step 2: Update `EmployerMarker` to accept and use the callback**

Find the `EmployerMarker` function signature and destructure the new prop:

```typescript
function EmployerMarker({ company, zoomedInRef, onEmployerBenefitsClick }: EmployerMarkerProps) {
```

Then find the "View Benefits →" anchor tag inside the popup (currently inside the `<div className="flex items-center justify-between mt-2 pt-2 border-t border-gray-100">`):

Replace:
```typescript
<a
  href={company.website}
  target="_blank"
  rel="noopener noreferrer"
  className="text-xs text-teal-600 hover:text-teal-700 font-medium"
>
  View Benefits →
</a>
```

With:
```typescript
{onEmployerBenefitsClick ? (
  <button
    type="button"
    onClick={() => onEmployerBenefitsClick(company)}
    className="text-xs text-teal-600 hover:text-teal-700 font-medium"
  >
    View Benefits →
  </button>
) : (
  <a
    href={company.website}
    target="_blank"
    rel="noopener noreferrer"
    className="text-xs text-teal-600 hover:text-teal-700 font-medium"
  >
    View Benefits →
  </a>
)}
```

- [ ] **Step 3: Add `onEmployerBenefitsClick` to `DaycareMapProps`**

Find the `DaycareMapProps` interface (currently lines 42-56). Add the new optional prop:

```typescript
interface DaycareMapProps {
  daycares: Daycare[];
  workplaces?: Workplace[];
  employerCompanies?: EmployerCompany[];
  userLocation: { lat: number; lng: number };
  userLocations?: Array<{ lat: number; lng: number; name: string }>;
  selectedDaycare: Daycare | null;
  pinnedDaycare: Daycare | null;
  routePolyline?: string | null;
  commutePolyline?: string | null;
  isCommuteMode?: boolean;
  onDaycareClick: (daycare: Daycare) => void;
  onMapClick?: () => void;
  radiusMiles: number;
  onEmployerBenefitsClick?: (company: EmployerCompany) => void;
}
```

- [ ] **Step 4: Destructure and thread the prop in the `DaycareMap` main component**

Find the `DaycareMap` function signature (currently around line 416) and add the new prop:

```typescript
export function DaycareMap({
  daycares,
  workplaces = [],
  employerCompanies = [],
  userLocation,
  userLocations,
  pinnedDaycare,
  routePolyline,
  commutePolyline,
  isCommuteMode = false,
  onDaycareClick,
  onMapClick,
  radiusMiles,
  onEmployerBenefitsClick,
}: DaycareMapProps) {
```

Find where `EmployerMarker` is rendered (currently around line 509-511) and pass the callback:

```typescript
{employerCompanies.map((company) => (
  <EmployerMarker
    key={company.name}
    company={company}
    zoomedInRef={zoomedInRef}
    onEmployerBenefitsClick={onEmployerBenefitsClick}
  />
))}
```

- [ ] **Step 5: Verify TypeScript compiles cleanly**

```bash
cd /Users/fletcher/carefullycare && npx tsc --noEmit
```

Expected: no errors related to `daycare-map.tsx`.

---

### Task 2: Update `App.tsx` — state, callback wiring, back button fix

**Files:**
- Modify: `src/app/App.tsx`

- [ ] **Step 1: Add `selectedEmployerName` and `employerBenefitsPreviousView` state**

Find the block of `useState` declarations at the top of the `App` function (around line 77). Add these two after the existing state declarations:

```typescript
const [selectedEmployerName, setSelectedEmployerName] = useState<string | null>(null);
const [employerBenefitsPreviousView, setEmployerBenefitsPreviousView] = useState<AppView>("landing");
```

- [ ] **Step 2: Fix the landing page's `onEmployerBenefits` callback**

Find the `LandingPage` render block (around lines 340-350):

```typescript
if (currentView === "landing") {
  return (
    <LandingPage
      onGetStarted={() => setCurrentView("needs-form")}
      onAbout={() => setCurrentView("about")}
      onEmployerBenefits={() => setCurrentView("employer-benefits")}
      onTrust={() => setCurrentView("news")}
      onConcierge={() => setCurrentView("concierge")}
    />
  );
}
```

Replace `onEmployerBenefits` with:

```typescript
onEmployerBenefits={() => {
  setSelectedEmployerName(null);
  setEmployerBenefitsPreviousView("landing");
  setCurrentView("employer-benefits");
}}
```

- [ ] **Step 3: Fix the back button and pass `initialSearch` in the employer-benefits view**

Find the employer-benefits view render block (around lines 358-403). It currently has:

```typescript
<button
  onClick={() => setCurrentView("landing")}
  className="flex items-center gap-2 text-gray-600 hover:text-gray-900 transition-colors"
>
```

Change to use `employerBenefitsPreviousView`:

```typescript
<button
  onClick={() => setCurrentView(employerBenefitsPreviousView)}
  className="flex items-center gap-2 text-gray-600 hover:text-gray-900 transition-colors"
>
```

Also find the `<EmployerBenefits>` component call (currently around line 399):

```typescript
<EmployerBenefits lat={userLocation.lat} lng={userLocation.lng} radius={50} />
```

Replace with:

```typescript
<EmployerBenefits
  lat={userLocation.lat}
  lng={userLocation.lng}
  radius={50}
  initialSearch={selectedEmployerName ?? undefined}
/>
```

- [ ] **Step 4: Pass `onEmployerBenefitsClick` to `DaycareMap`**

Find the `<DaycareMap>` render (around line 722). Add the callback prop:

```typescript
<DaycareMap
  daycares={showDaycarePins ? mapDaycares : []}
  workplaces={showWorkplacePins ? workplaces : []}
  employerCompanies={employerCompaniesToShow}
  userLocation={userLocation}
  userLocations={userLocations}
  selectedDaycare={selectedDaycare}
  pinnedDaycare={pinnedDaycare}
  routePolyline={routePolyline}
  commutePolyline={commutePolyline}
  isCommuteMode={isCommuteMode}
  onDaycareClick={(daycare) => {
    setPinnedDaycare(daycare);
  }}
  onMapClick={() => {
    setPinnedDaycare(null);
    setSelectedDaycare(null);
  }}
  radiusMiles={filters.maxDistance}
  onEmployerBenefitsClick={(company) => {
    setSelectedEmployerName(company.name);
    setEmployerBenefitsPreviousView("search");
    setCurrentView("employer-benefits");
  }}
/>
```

- [ ] **Step 5: Verify TypeScript compiles cleanly**

```bash
cd /Users/fletcher/carefullycare && npx tsc --noEmit
```

Expected: no errors.

---

### Task 3: Add search bar and `initialSearch` support to `EmployerBenefits`

**Files:**
- Modify: `src/app/pages/employer-benefits.tsx`

- [ ] **Step 1: Add `Search` to the lucide-react import**

Find the existing import at the top of the file:

```typescript
import {
  Building2,
  Baby,
  Clock,
  DollarSign,
  Calendar,
  MapPin,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Loader2,
  Briefcase,
  Heart,
  CheckCircle,
  XCircle,
} from "lucide-react";
```

Replace with:

```typescript
import {
  Building2,
  Baby,
  Clock,
  DollarSign,
  Calendar,
  MapPin,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Loader2,
  Briefcase,
  Heart,
  CheckCircle,
  XCircle,
  Search,
} from "lucide-react";
```

- [ ] **Step 2: Add `initialSearch` to `EmployerBenefitsProps`**

Find the `EmployerBenefitsProps` interface (currently lines 57-61):

```typescript
interface EmployerBenefitsProps {
  lat: number;
  lng: number;
  radius?: number;
}
```

Replace with:

```typescript
interface EmployerBenefitsProps {
  lat: number;
  lng: number;
  radius?: number;
  initialSearch?: string;
}
```

- [ ] **Step 3: Add `searchQuery` state and auto-expand effect to the main component**

Find the `EmployerBenefits` function signature and its state block (around lines 304-310):

```typescript
export function EmployerBenefits({ lat, lng, radius = 50 }: EmployerBenefitsProps) {
  const [data, setData] = useState<CompanyBenefitsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedCompany, setExpandedCompany] = useState<string | null>(null);
  const [filterOnSite, setFilterOnSite] = useState(false);
```

Replace with:

```typescript
export function EmployerBenefits({ lat, lng, radius = 50, initialSearch }: EmployerBenefitsProps) {
  const [data, setData] = useState<CompanyBenefitsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedCompany, setExpandedCompany] = useState<string | null>(null);
  const [filterOnSite, setFilterOnSite] = useState(false);
  const [searchQuery, setSearchQuery] = useState(initialSearch ?? "");

  useEffect(() => {
    if (initialSearch) {
      setExpandedCompany(initialSearch);
    }
  }, [initialSearch]);
```

- [ ] **Step 4: Update `filteredCompanies` to include name search**

Find the `filteredCompanies` derived value (currently around lines 335-337):

```typescript
const filteredCompanies = data?.companies.filter(
  (c) => !filterOnSite || c.benefits.onSiteDaycare
);
```

Replace with:

```typescript
const filteredCompanies = data?.companies.filter((c) => {
  if (filterOnSite && !c.benefits.onSiteDaycare) return false;
  if (searchQuery && !c.name.toLowerCase().includes(searchQuery.toLowerCase())) return false;
  return true;
});
```

- [ ] **Step 5: Add the search bar to the filter row in the JSX**

Find the filter section in the return JSX (currently around lines 359-367):

```typescript
{/* Filter */}
<div className="flex items-center gap-4">
  <FilterButton active={filterOnSite} onClick={() => setFilterOnSite(!filterOnSite)}>
    <Baby className="size-4 inline mr-2" aria-hidden="true" />
    On-Site Daycare Only
  </FilterButton>
  <span className="text-sm text-gray-500">
    Showing {filteredCompanies?.length} of {data.companies.length} companies
  </span>
</div>
```

Replace with:

```typescript
{/* Search + Filter */}
<div className="space-y-3">
  <div className="relative">
    <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-gray-400" aria-hidden="true" />
    <input
      type="text"
      placeholder="Search by employer name..."
      value={searchQuery}
      onChange={(e) => setSearchQuery(e.target.value)}
      className="w-full pl-9 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 placeholder-gray-400 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent"
    />
  </div>
  <div className="flex items-center gap-4">
    <FilterButton active={filterOnSite} onClick={() => setFilterOnSite(!filterOnSite)}>
      <Baby className="size-4 inline mr-2" aria-hidden="true" />
      On-Site Daycare Only
    </FilterButton>
    <span className="text-sm text-gray-500">
      Showing {filteredCompanies?.length} of {data.companies.length} companies
    </span>
  </div>
</div>
```

- [ ] **Step 6: Verify TypeScript compiles cleanly**

```bash
cd /Users/fletcher/carefullycare && npx tsc --noEmit
```

Expected: no errors.

---

### Task 4: Manual browser verification

- [ ] **Step 1: Start dev servers**

```bash
# Terminal 1
cd /Users/fletcher/carefullycare && npm run server

# Terminal 2
cd /Users/fletcher/carefullycare && npm run dev
```

- [ ] **Step 2: Test search bar on standalone employer benefits page**

1. Open `http://localhost:5173`
2. Click "Employer Benefits" in the nav
3. Confirm a search bar appears above the filter buttons with placeholder "Search by employer name..."
4. Type a partial company name — confirm list filters live as you type
5. Clear the input — confirm all companies reappear
6. Back button returns to the landing page ✓

- [ ] **Step 3: Test deep-link from map pin**

1. Click "Find Childcare" and submit the needs form
2. In the map view, enable the "Employer Benefits" or "On-Site Daycare" toggle to show orange/amber pins
3. Click an employer pin — confirm popup opens
4. Click "View Benefits →" in the popup
5. Confirm the app navigates to the Employer Benefits page
6. Confirm the search bar is pre-filled with the employer's name
7. Confirm only that employer appears in the list
8. Confirm that employer's card is expanded
9. Clear the search bar — confirm all companies reappear
10. Click Back — confirm it returns to the search/map view (not landing) ✓

- [ ] **Step 4: Test landing page still works**

1. Click "Employer Benefits" from the landing nav
2. Confirm search bar is empty, all companies shown, back goes to landing ✓

---

## Self-Review

**Spec coverage:**
- ✅ "View Benefits →" button navigates in-app → Task 1 + 2
- ✅ Pre-filled search bar with company name → Task 2 (initialSearch) + Task 3 (searchQuery state)
- ✅ Auto-expand company card → Task 3 (useEffect sets expandedCompany)
- ✅ Search bar added to employer benefits page → Task 3 (step 5)
- ✅ Back button returns to correct previous view → Task 2 (step 3)
- ✅ Landing page entry still works (no pre-filter) → Task 2 (step 2)

**Placeholder scan:** No TBDs, no "implement later", all code blocks present.

**Type consistency:**
- `onEmployerBenefitsClick?: (company: EmployerCompany) => void` — defined in Task 1, used in Task 1 and Task 2 consistently.
- `initialSearch?: string` — defined in Task 3, passed in Task 2 as `initialSearch={selectedEmployerName ?? undefined}` ✓
- `selectedEmployerName: string | null` — `?? undefined` correctly converts `null` to `undefined` for the optional prop ✓
- `employerBenefitsPreviousView: AppView` — used as `setCurrentView(employerBenefitsPreviousView)` which matches `AppView` type ✓
