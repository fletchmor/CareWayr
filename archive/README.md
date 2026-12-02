# Archive

Features shelved from the live app but kept for possible revival. Nothing here is
imported by the build (`tsconfig` includes `src/` only).

## concierge/ (archived 2026-07-30)

The Concierge service page and everything that pointed to it, removed from the app
pending a decision on the service. To restore:

1. Move `concierge/concierge-page.tsx` back to `src/app/pages/`.
2. Re-add the references removed in the archival commit (search it for "concierge"):
   - `App.tsx` — `ConciergePage` import, `"concierge"` in `AppView`, `conciergePreviousView`
     state, the concierge render block, and `onConcierge` props on `LandingPage`/`DaycareDetail`
   - `landing-page.tsx` — nav link, footer link, `onConcierge` prop + `getFeatures` wiring,
     "Schedule!" feature-card action
   - `daycare-detail.tsx` — `onConcierge` prop and the "Let CareWayr Help You" CTA button
