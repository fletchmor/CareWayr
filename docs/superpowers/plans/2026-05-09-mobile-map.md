# Mobile Map Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give mobile users a tab-toggled List/Map experience with a full-screen detail slide-in, while leaving the desktop split layout untouched.

**Architecture:** All changes are in `src/app/App.tsx`. Add a `mobileView` state (`"list" | "map"`) and a `mobileReturnTab` ref. A mobile-only tab bar switches between views. The list column hides on mobile when the map tab is active. A new mobile map panel renders the existing `DaycareMap` full-screen. The existing mobile detail modal (already present) is updated to return to the correct tab.

**Tech Stack:** React, TypeScript, Tailwind CSS. No new dependencies.

---

## File Map

| File | Change |
|---|---|
| `src/app/App.tsx` | All changes — state, ref, tab bar JSX, list visibility, mobile map panel, detail close wiring |

---

### Task 1: Add `mobileView` state and `mobileReturnTab` ref

**Files:**
- Modify: `src/app/App.tsx` (near line 99, alongside other state declarations)

- [ ] **Step 1: Add state and ref**

Find this block in `App.tsx`:
```tsx
  const [inspectionDisclaimerDismissed, setInspectionDisclaimerDismissed] = useState(false);
```

Add directly below it:
```tsx
  const [mobileView, setMobileView] = useState<"list" | "map">("list");
  const mobileReturnTab = useRef<"list" | "map">("list");
```

- [ ] **Step 2: Verify it compiles**

```bash
npx tsc --noEmit
```
Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/app/App.tsx
git commit -m "feat: add mobileView state and mobileReturnTab ref"
```

---

### Task 2: Add mobile tab bar

**Files:**
- Modify: `src/app/App.tsx` (inside the search view return, after the `</header>` closing tag, around line 668)

- [ ] **Step 1: Insert the tab bar**

Find this comment in the search view:
```tsx
      {/* Main Content - 50/50 Split Screen */}
      <div className="flex-1 flex overflow-hidden relative">
```

Insert the tab bar between the `</header>` and the Main Content div:
```tsx
      {/* Mobile Tab Bar */}
      <div className="md:hidden flex shrink-0 border-b border-gray-200 bg-white">
        <button
          onClick={() => {
            setMobileView("list");
            setSelectedDaycare(null);
            setPinnedDaycare(null);
          }}
          className={`flex-1 flex items-center justify-center gap-2 py-3 text-sm font-semibold transition-colors ${
            mobileView === "list"
              ? "bg-teal-600 text-white"
              : "text-gray-500 hover:bg-gray-50"
          }`}
        >
          <Search className="size-4" />
          List
        </button>
        <button
          onClick={() => {
            setMobileView("map");
            setSelectedDaycare(null);
            setPinnedDaycare(null);
          }}
          className={`flex-1 flex items-center justify-center gap-2 py-3 text-sm font-semibold transition-colors ${
            mobileView === "map"
              ? "bg-teal-600 text-white"
              : "text-gray-500 hover:bg-gray-50"
          }`}
        >
          <MapPin className="size-4" />
          Map
        </button>
      </div>
```

- [ ] **Step 2: Verify it compiles**

```bash
npx tsc --noEmit
```
Expected: no errors.

- [ ] **Step 3: Start dev server and check the tab bar appears on mobile**

```bash
npm run dev
```

Open `http://localhost:5173` in the browser. Use DevTools device emulation (iPhone size). Navigate to the search results view. Confirm:
- Two tabs visible: "List" and "Map"
- "List" tab is teal/active by default
- Tab bar is hidden on desktop (>= 768px wide)

- [ ] **Step 4: Commit**

```bash
git add src/app/App.tsx
git commit -m "feat: add mobile List/Map tab bar to search view"
```

---

### Task 3: Hide list column on mobile when map tab is active + wire card click

**Files:**
- Modify: `src/app/App.tsx` (left column div, ~line 773; DaycareCard onClick, ~line 898)

- [ ] **Step 1: Update left column visibility**

Find:
```tsx
        {/* Left Half - Results */}
        <div className="w-full md:w-1/2 flex flex-col border-r border-gray-200 bg-white">
```

Replace with:
```tsx
        {/* Left Half - Results */}
        <div className={`${mobileView === "map" ? "hidden md:flex" : "flex"} w-full md:w-1/2 flex-col border-r border-gray-200 bg-white`}>
```

- [ ] **Step 2: Wire card click to track return tab**

Find the DaycareCard `onClick` handler:
```tsx
                    onClick={() => {
                      setPinnedDaycare(daycare);
                      setSelectedDaycare(daycare);
                    }}
```

Replace with:
```tsx
                    onClick={() => {
                      mobileReturnTab.current = "list";
                      setPinnedDaycare(daycare);
                      setSelectedDaycare(daycare);
                    }}
```

- [ ] **Step 3: Verify it compiles**

```bash
npx tsc --noEmit
```
Expected: no errors.

- [ ] **Step 4: Check in browser (mobile emulation)**

- Confirm the list fills full screen when "List" tab is active
- Confirm the list disappears when "Map" tab is tapped
- Desktop split layout still shows both columns

- [ ] **Step 5: Commit**

```bash
git add src/app/App.tsx
git commit -m "feat: hide list on mobile map tab, track return tab on card click"
```

---

### Task 4: Add mobile map panel

**Files:**
- Modify: `src/app/App.tsx` (after the left column closing `</div>`, before the right column `hidden md:flex` div, ~line 918)

- [ ] **Step 1: Insert mobile map panel**

Find:
```tsx
        {/* Right Half - Map or Detail View */}
        <div className="hidden md:flex w-1/2 flex-col">
```

Insert a new block directly before it:
```tsx
        {/* Mobile Map Panel */}
        {mobileView === "map" && (
          <div className="md:hidden flex-1 relative">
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
                mobileReturnTab.current = "map";
                setPinnedDaycare(daycare);
                setSelectedDaycare(daycare);
              }}
              onMapClick={() => {
                setPinnedDaycare(null);
                setSelectedDaycare(null);
              }}
              onEmployerBenefitsClick={(company) => {
                setSelectedEmployerName(company.name);
                setEmployerBenefitsPreviousView("search");
                setCurrentView("employer-benefits");
              }}
              radiusMiles={filters.maxDistance}
            />
            {/* Map Pin Toggle Controls */}
            <div className="absolute top-0 inset-x-0 bg-white border-b border-gray-200 shadow-sm px-3 py-2 z-[1000] flex gap-2">
              <MapToggleButton active={showDaycarePins} activeClass="bg-purple-100 text-purple-700" icon={<img src="/updated-baby.png" alt="" aria-hidden="true" className="size-4 object-contain mix-blend-multiply" />} label="Childcare Centers" title="Toggle daycare pins" onClick={() => setShowDaycarePins(!showDaycarePins)} />
              <MapToggleButton active={showWorkplacePins} activeClass="bg-gray-200 text-gray-600" icon={<img src="/businesses.png" alt="" aria-hidden="true" className="size-4 object-contain mix-blend-multiply" />} label="Workplaces" title="Toggle workplace pins" onClick={() => setShowWorkplacePins(!showWorkplacePins)} />
              <MapToggleButton active={showEmployerBenefitsPins} activeClass="bg-teal-100 text-teal-700" icon={<img src="/businesses-benefits.png" alt="" aria-hidden="true" className="size-4 object-contain mix-blend-multiply" />} label="Employer Benefits" title="Toggle employer childcare benefits" onClick={() => setShowEmployerBenefitsPins(!showEmployerBenefitsPins)} />
              <MapToggleButton active={showOnSiteDaycarePins} activeClass="bg-amber-100 text-amber-700" icon={<Star className="size-4 text-amber-500" aria-hidden="true" />} label="On-Site Daycare" title="Toggle on-site daycare employers" onClick={() => setShowOnSiteDaycarePins(!showOnSiteDaycarePins)} />
            </div>
            {/* Pinned daycare info box */}
            {pinnedDaycare && (
              <div className="absolute bottom-4 left-4 right-4 bg-white rounded-xl shadow-lg p-4 z-[1000]">
                <div className="flex items-start gap-3">
                  <div className="bg-teal-100 p-2 rounded-lg shrink-0">
                    <MapPin className="size-5 text-teal-600" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-semibold text-gray-900 truncate">{pinnedDaycare.name}</h3>
                    <p className="text-sm text-gray-500 truncate">{pinnedDaycare.address}</p>
                    <p className="text-sm text-teal-600 font-medium mt-1">{pinnedDaycare.distance} mi away</p>
                  </div>
                </div>
                {pinnedTravelLoading && (
                  <div className="flex items-center gap-2 mt-2 text-xs text-gray-400">
                    <Loader2 className="size-3 animate-spin" />
                    <span>Calculating travel time...</span>
                  </div>
                )}
                {!pinnedTravelLoading && pinnedTravel && (
                  <div className="flex gap-4 mt-2 pt-2 border-t border-gray-100">
                    {pinnedTravel.driving && (
                      <div className="flex items-center gap-1.5 text-sm text-gray-700">
                        <Car className="size-4 text-teal-600" />
                        <span className="font-medium">{pinnedTravel.driving}</span>
                      </div>
                    )}
                    {pinnedTravel.walking && (
                      <div className="flex items-center gap-1.5 text-sm text-gray-700">
                        <Footprints className="size-4 text-teal-600" />
                        <span className="font-medium">{pinnedTravel.walking}</span>
                      </div>
                    )}
                  </div>
                )}
                <button
                  onClick={() => {
                    mobileReturnTab.current = "map";
                    setSelectedDaycare(pinnedDaycare);
                  }}
                  className="w-full mt-3 bg-teal-600 text-white py-2 px-4 rounded-lg font-medium hover:bg-teal-700 transition-colors text-sm"
                >
                  View Details
                </button>
              </div>
            )}
          </div>
        )}
```

- [ ] **Step 2: Verify it compiles**

```bash
npx tsc --noEmit
```
Expected: no errors.

- [ ] **Step 3: Check in browser (mobile emulation)**

- Tap "Map" tab → full-screen map appears
- Pin toggles at top work
- Tap a map pin → pinned daycare info box appears at bottom
- "View Details" button is visible in the info box
- Tap "List" tab → map disappears, list returns
- Desktop layout unchanged

- [ ] **Step 4: Commit**

```bash
git add src/app/App.tsx
git commit -m "feat: add mobile full-screen map panel with pin toggles and info box"
```

---

### Task 5: Fix mobile detail close to return to correct tab

**Files:**
- Modify: `src/app/App.tsx` (mobile detail modal, ~line 1012)

- [ ] **Step 1: Update mobile detail onClose to restore tab**

Find the existing mobile detail modal:
```tsx
      {/* Mobile Detail Modal */}
      {selectedDaycare && (
        <div className="md:hidden fixed inset-0 z-50 bg-white">
          <DaycareDetail
            daycare={selectedDaycare}
            userLocation={userLocation}
            onClose={() => {
              setSelectedDaycare(null);
            }}
            onConcierge={() => { setConciergePreviousView("search"); setCurrentView("concierge"); }}
          />
        </div>
```

Replace the `onClose` handler:
```tsx
      {/* Mobile Detail Modal */}
      {selectedDaycare && (
        <div className="md:hidden fixed inset-0 z-50 bg-white">
          <DaycareDetail
            daycare={selectedDaycare}
            userLocation={userLocation}
            onClose={() => {
              setSelectedDaycare(null);
              setMobileView(mobileReturnTab.current);
            }}
            onConcierge={() => { setConciergePreviousView("search"); setCurrentView("concierge"); }}
          />
        </div>
```

- [ ] **Step 2: Verify it compiles**

```bash
npx tsc --noEmit
```
Expected: no errors.

- [ ] **Step 3: Full flow verification in browser (mobile emulation)**

**Flow A — List → Detail → Back:**
1. Open search results on mobile
2. "List" tab is active (default)
3. Tap a daycare card → detail slides in full-screen
4. Tap back/close → returns to List tab ✓

**Flow B — Map → Pin → Detail → Back:**
1. Tap "Map" tab → full-screen map
2. Tap a map pin → info box appears
3. Tap "View Details" → detail slides in full-screen
4. Tap back/close → returns to Map tab ✓

**Flow C — Desktop unchanged:**
1. Resize browser to > 768px
2. Tab bar is invisible
3. Split layout works exactly as before ✓

- [ ] **Step 4: Commit**

```bash
git add src/app/App.tsx
git commit -m "feat: restore correct mobile tab on detail close"
```
