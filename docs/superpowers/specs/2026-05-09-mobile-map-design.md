# Mobile Map Design

**Date:** 2026-05-09  
**Status:** Approved

## Problem

On mobile, the map panel (`hidden md:flex`) and the daycare detail panel are both completely invisible. Mobile users only see a scrolling results list with no way to view the map or daycare details.

## Approach

Tab Toggle (List / Map) with a full-screen slide-in detail view. Desktop layout is untouched.

## State Model

Add two pieces of state to `App.tsx`:

```ts
const [mobileView, setMobileView] = useState<"list" | "map">("list");
const mobileReturnTab = useRef<"list" | "map">("list");
```

- `mobileView` — which tab is active on mobile
- `mobileReturnTab` — remembers which tab the user came from before opening detail, so the back button returns correctly

When `selectedDaycare` is set on mobile, the detail view renders full-screen. No separate state variable needed for "detail" — `selectedDaycare !== null` already signals this.

## Tab Bar

Rendered on mobile only (`md:hidden`) between the header and the content area in the search view. Two equal-width tabs: **≡ List** and **🗺 Map**. Active tab has teal background and white text; inactive is gray.

```
[ ≡ List ]  [ 🗺 Map ]
```

Switching tabs clears `selectedDaycare` and `pinnedDaycare` to avoid stale state.

## List View (`mobileView === "list"`)

- Full-screen, same content as today's left column
- Tapping a daycare card: sets `selectedDaycare`, stores `mobileReturnTab.current = "list"`
- Pin toggle button: sets `pinnedDaycare`, does NOT open detail

## Map View (`mobileView === "map"`)

- `DaycareMap` fills the full screen (remove `hidden md:flex` guard, render conditionally based on `mobileView`)
- Pin toggle controls (Childcare / Workplaces / Benefits / On-Site) remain at the top as-is
- Tapping a map pin: sets `pinnedDaycare` and `selectedDaycare`, stores `mobileReturnTab.current = "map"`
- Pinned daycare info box remains visible at the bottom

## Detail View (`selectedDaycare !== null` on mobile)

- Existing `DaycareDetail` component renders full-screen, overlaying everything
- Back button (`← Back`) in the detail header returns to `mobileReturnTab.current` tab by calling `setSelectedDaycare(null)` and `setMobileView(mobileReturnTab.current)`
- `DaycareDetail` already accepts `onClose` — wire it to the same back action
- No changes to `DaycareDetail` internals

## Desktop

No changes. The `w-full md:w-1/2` left column and `hidden md:flex w-1/2` right column remain exactly as-is. The tab bar is `md:hidden`.

## Components Changed

| File | Change |
|---|---|
| `src/app/App.tsx` | Add `mobileView` state, `mobileReturnTab` ref, tab bar JSX, mobile detail render path |
| None else | `DaycareMap` and `DaycareDetail` are used unchanged |

## Out of Scope

- Drag-to-dismiss gestures on the detail view
- Bottom sheet style for detail
- Any changes to desktop layout
- Changes to filter panel (already works as a slide-in overlay on mobile)
