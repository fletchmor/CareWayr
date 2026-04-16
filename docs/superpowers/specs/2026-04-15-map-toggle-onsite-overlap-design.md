'# Map Toggle: On-Site Daycare Filter + Popup Overlap Fix

**Date:** 2026-04-15
**Status:** Approved

## Summary

Three UI changes to the map view in `App.tsx`:

1. Add a 4th toggle button "On-Site Daycare" to the map pin controls
2. Move the toggle bar from `top-4 right-4` to `bottom-4 right-4`
3. Add a CSS safeguard to raise Leaflet popup z-index above the toggle bar

---

## Changes

### 1. On-Site Daycare Toggle

**State:** Add `showOnSiteDaycarePins` boolean to `App.tsx` (default `false`).

**Button:** 4th `MapToggleButton` in the toggle bar — amber color (`bg-amber-100 text-amber-700`) to match the existing on-site daycare map icon. Label: "On-Site Daycare". Icon: `/businesses-benefits.png` (or a star icon consistent with the amber pin).

**Data:** Compute the merged set to pass to `DaycareMap`:

```ts
const employerCompaniesToShow = [
  ...(showEmployerBenefitsPins ? employerBenefits : []),
  ...(showOnSiteDaycarePins ? employerBenefits.filter(c => c.benefits.onSiteDaycare) : []),
].filter((c, i, arr) => arr.findIndex(x => x.name === c.name) === i);
```

When only Employer Benefits is on: all companies. When only On-Site Daycare is on: onsite-only companies. When both are on: all companies (union, deduped by name). This avoids duplicate React keys.

**No auto-enable:** Neither toggle activates the other. Both are off by default.

### 2. Reposition Toggle Bar

Change `absolute top-4 right-4` → `absolute bottom-4 right-4` on the toggle bar wrapper div in `App.tsx`.

This moves the controls away from where Leaflet popups appear (above markers), eliminating the overlap. The pinned daycare info box sits at `bottom-4 left-4`, so the two panels occupy opposite bottom corners cleanly.

### 3. Leaflet Popup Z-Index Safeguard

Add to the global CSS (e.g., `src/styles/index.css`):

```css
.leaflet-popup-pane {
  z-index: 1100;
}
```

This ensures popups render above the toggle bar (`z-[1000]`) as a secondary safeguard.

---

## Files Changed

- `src/app/App.tsx` — new state, 4th toggle button, repositioned toggle bar
- `src/styles/index.css` (or equivalent) — Leaflet popup z-index override

## Out of Scope

- No changes to `DaycareMap` props interface (existing `employerCompanies` prop handles both toggles)
- No changes to `employer-benefits.tsx`
- No changes to server routes
