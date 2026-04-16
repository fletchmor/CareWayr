# Map Toggle: On-Site Daycare Filter + Popup Overlap Fix

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a 4th "On-Site Daycare" toggle to the map pin controls, move the toggle bar to the bottom-right so it no longer overlaps Leaflet popups, and add a CSS safeguard to keep popups above the bar.

**Architecture:** All state lives in `App.tsx`. The map receives a pre-merged, deduped `employerCompaniesToShow` array derived from the two employer toggles. The toggle bar div moves from `top-4 right-4` to `bottom-4 right-4`. A single CSS rule raises Leaflet popup z-index above the overlay.

**Tech Stack:** React, TypeScript, Tailwind CSS, Leaflet via react-leaflet

---

### Task 1: Add Leaflet popup z-index override

**Files:**
- Modify: `src/styles/index.css`

- [ ] **Step 1: Add the CSS rule**

At the bottom of `src/styles/index.css`, add:

```css
/* Keep Leaflet popups above map overlay controls (toggle bar z-index: 1000) */
.leaflet-popup-pane {
  z-index: 1100 !important;
}
```

- [ ] **Step 2: Verify visually**

Run the dev server (`npm run dev`) and open the map. Click any employer marker — confirm the popup renders on top of any overlay elements. No automated test needed for a z-index rule.

- [ ] **Step 3: Commit**

```bash
git add src/styles/index.css
git commit -m "fix: raise Leaflet popup z-index above map overlay controls"
```

---

### Task 2: Add `showOnSiteDaycarePins` state and computed companies array

**Files:**
- Modify: `src/app/App.tsx`

- [ ] **Step 1: Add state**

In `App.tsx`, find the existing employer pins state (around line 82):

```ts
const [showEmployerBenefitsPins, setShowEmployerBenefitsPins] = useState(false);
```

Add the new state directly below it:

```ts
const [showOnSiteDaycarePins, setShowOnSiteDaycarePins] = useState(false);
```

- [ ] **Step 2: Add the merged companies computation**

Find the `mapDaycares` line (around line 317):

```ts
const mapDaycares = comparedDaycares.length > 0 ? comparedDaycares : filteredDaycares;
```

Add the merged employer companies computation directly below it:

```ts
const employerCompaniesToShow = [
  ...(showEmployerBenefitsPins ? employerBenefits : []),
  ...(showOnSiteDaycarePins ? employerBenefits.filter(c => c.benefits.onSiteDaycare) : []),
].filter((c, i, arr) => arr.findIndex(x => x.name === c.name) === i);
```

- [ ] **Step 3: Update the DaycareMap prop to use the merged array**

Find the `DaycareMap` usage (around line 699–702). Change:

```tsx
employerCompanies={showEmployerBenefitsPins ? employerBenefits : []}
```

to:

```tsx
employerCompanies={employerCompaniesToShow}
```

- [ ] **Step 4: Commit**

```bash
git add src/app/App.tsx
git commit -m "feat: add showOnSiteDaycarePins state and merged employer companies array"
```

---

### Task 3: Add the On-Site Daycare toggle button and reposition the bar

**Files:**
- Modify: `src/app/App.tsx`

- [ ] **Step 1: Add the 4th toggle button**

Find the toggle bar block (around line 720–724):

```tsx
{/* Map Pin Toggle Controls */}
<div className="absolute top-4 right-4 bg-white rounded-xl shadow-lg p-2 z-[1000] flex gap-2">
  <MapToggleButton active={showDaycarePins} activeClass="bg-teal-100 text-teal-700" icon={<img src="/updated-baby.png" alt="" aria-hidden="true" className="size-4 object-contain mix-blend-multiply" />} label="Childcare Centers" title="Toggle daycare pins" onClick={() => setShowDaycarePins(!showDaycarePins)} />
  <MapToggleButton active={showWorkplacePins} activeClass="bg-purple-100 text-purple-700" icon={<img src="/businesses.png" alt="" aria-hidden="true" className="size-4 object-contain mix-blend-multiply" />} label="Workplaces" title="Toggle workplace pins" onClick={() => setShowWorkplacePins(!showWorkplacePins)} />
  <MapToggleButton active={showEmployerBenefitsPins} activeClass="bg-green-100 text-green-700" icon={<img src="/businesses-benefits.png" alt="" aria-hidden="true" className="size-4 object-contain mix-blend-multiply" />} label="Employer Benefits" title="Toggle employer childcare benefits" onClick={() => setShowEmployerBenefitsPins(!showEmployerBenefitsPins)} />
</div>
```

Replace with:

```tsx
{/* Map Pin Toggle Controls */}
<div className="absolute bottom-4 right-4 bg-white rounded-xl shadow-lg p-2 z-[1000] flex gap-2">
  <MapToggleButton active={showDaycarePins} activeClass="bg-teal-100 text-teal-700" icon={<img src="/updated-baby.png" alt="" aria-hidden="true" className="size-4 object-contain mix-blend-multiply" />} label="Childcare Centers" title="Toggle daycare pins" onClick={() => setShowDaycarePins(!showDaycarePins)} />
  <MapToggleButton active={showWorkplacePins} activeClass="bg-purple-100 text-purple-700" icon={<img src="/businesses.png" alt="" aria-hidden="true" className="size-4 object-contain mix-blend-multiply" />} label="Workplaces" title="Toggle workplace pins" onClick={() => setShowWorkplacePins(!showWorkplacePins)} />
  <MapToggleButton active={showEmployerBenefitsPins} activeClass="bg-green-100 text-green-700" icon={<img src="/businesses-benefits.png" alt="" aria-hidden="true" className="size-4 object-contain mix-blend-multiply" />} label="Employer Benefits" title="Toggle employer childcare benefits" onClick={() => setShowEmployerBenefitsPins(!showEmployerBenefitsPins)} />
  <MapToggleButton active={showOnSiteDaycarePins} activeClass="bg-amber-100 text-amber-700" icon={<img src="/businesses-benefits.png" alt="" aria-hidden="true" className="size-4 object-contain mix-blend-multiply" />} label="On-Site Daycare" title="Toggle on-site daycare employers" onClick={() => setShowOnSiteDaycarePins(!showOnSiteDaycarePins)} />
</div>
```

- [ ] **Step 2: Verify in browser**

Run `npm run dev`. Open the map view. Confirm:
- Toggle bar now sits at the bottom-right
- 4 toggle buttons are visible
- "On-Site Daycare" toggle (amber when active) appears as the 4th button
- Clicking it shows only employers with on-site daycare pins on the map
- Clicking an employer marker opens a popup that is not obscured by the toggle bar
- Employer Benefits and On-Site Daycare toggles are independent (both can be active, no duplicates on map)

- [ ] **Step 3: Commit**

```bash
git add src/app/App.tsx
git commit -m "feat: add On-Site Daycare map toggle and move toggle bar to bottom-right"
```
