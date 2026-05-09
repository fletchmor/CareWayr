# Employer Benefits Map Deep-Link + Search Bar

**Date:** 2026-05-08  
**Status:** Approved

## Problem

Clicking "View Benefits →" on an employer map pin opens the company's external website. Instead it should navigate to the in-app Employer Benefits page, pre-filtered to that company, so users stay in the product and see the full benefit details in context.

Additionally, the Employer Benefits page has no search bar, making it hard to find a specific company when the list is long.

## Approach

Callback + React state (Option A). `DaycareMap` gains an `onEmployerBenefitsClick(company)` callback prop. `App.tsx` handles it by storing the clicked company name in state and switching to the `employer-benefits` view. `EmployerBenefits` gets an `initialSearch` prop that pre-fills the search bar and auto-expands the matching card. Consistent with existing patterns — no new abstractions.

## Changes

### 1. `src/app/components/daycare-map.tsx`

- Add `onEmployerBenefitsClick?: (company: EmployerCompany) => void` to `DaycareMapProps`.
- Thread the prop into `EmployerMarker` (new `onEmployerBenefitsClick` prop on `EmployerMarkerProps`).
- Replace `<a href={company.website}>View Benefits →</a>` with a `<button>` that calls `onEmployerBenefitsClick(company)`. If the prop is absent, fall back to the external link (keeps the component defensively reusable).

### 2. `src/app/App.tsx`

- Add `selectedEmployerName: string | null` state (default `null`).
- Add `employerBenefitsPreviousView: "landing" | "search"` state (default `"landing"`).
- Pass `onEmployerBenefitsClick` to `<DaycareMap>`: sets `selectedEmployerName = company.name`, `employerBenefitsPreviousView = "search"`, navigates to `"employer-benefits"`.
- Landing page's `onEmployerBenefits` callback: clears `selectedEmployerName`, sets previous to `"landing"`, navigates to `"employer-benefits"`.
- Pass `initialSearch={selectedEmployerName ?? undefined}` to `<EmployerBenefits>`.
- Back button on employer-benefits view uses `employerBenefitsPreviousView` instead of hardcoded `"landing"`.

### 3. `src/app/pages/employer-benefits.tsx`

- Add `initialSearch?: string` to `EmployerBenefitsProps`.
- Add `searchQuery` state initialized to `initialSearch ?? ""`.
- Add a search bar `<input>` in the filter row (Search icon, placeholder "Search by employer name…").
- Filter `data.companies` by both `filterOnSite` and `searchQuery` (case-insensitive `.includes()` on `company.name`).
- `useEffect([initialSearch])`: when `initialSearch` is set, call `setExpandedCompany(initialSearch)` to auto-expand the matching card.

## Behavior

| Entry point | `selectedEmployerName` | `initialSearch` | Back destination |
|---|---|---|---|
| Landing page "Employer Benefits" nav | `null` | `undefined` | Landing |
| Landing page "Benefit!" feature card | `null` | `undefined` | Landing |
| Map popup "View Benefits" button | `company.name` | `company.name` | Search view |

When arriving with `initialSearch` set:
- Search bar is pre-filled with the company name.
- Only that company appears in the list (others filtered out).
- The company card is auto-expanded.
- User can clear the search bar to see all companies.

## Out of Scope

- Persisting the selected employer across browser refreshes.
- Showing the company's external website link anywhere other than the expanded card's "View Benefits Page" link (already present in `CompanyCard`).
