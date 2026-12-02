# Security Policy

CareWayr is a public-data search tool (licensed childcare facility records). It
doesn't hold user accounts, payments, or personal data beyond what a visitor
types into a search box, but the usual web-app risks — injection, abuse of
third-party API quotas, leaked credentials — still apply, and reports are
welcome.

## Reporting a vulnerability

Please **don't open a public GitHub issue** for a security report. Instead,
email the maintainer (see the profile linked from the
[GitHub repo](https://github.com/fletchmor/CareWayr)) with:

- A description of the issue and its potential impact
- Steps to reproduce (a minimal `curl`/request is ideal)
- Any logs or screenshots that help

A best-effort response can be expected within a few days. This is a personal
project, not a funded security program, so there's no bug bounty — but real
findings will be credited (with permission) once fixed.

## Scope

In scope:
- The Express API in `server/` (`carewayr.onrender.com`)
- The frontend in `src/` (`www.carewayr.com`)
- CI/CD and dependency configuration in `.github/`

Out of scope:
- The underlying government open-data sources (CCLD, state DHS/licensing
  portals) — report data-accuracy issues to the originating agency, listed in
  `ATTRIBUTIONS.md` and `metadata/`
- Third-party services the app calls (Google Maps Platform, OSRM, Upstash) —
  report those directly to the provider

## What this project already does

- No secrets are committed; all keys/tokens are environment variables (see
  `.env.example`). CI runs a secret scan (`gitleaks`) on every push.
- All SQL is parameterized (`pg` placeholders) except one documented,
  validated-float-only WKT interpolation in `server/routes/commute.js`.
- Every state-code and facility-number input is checked against an allowlist
  or pattern before it reaches a query or an outbound URL.
- Rate limiting (`express-rate-limit`) on all routes, with a tighter limit on
  routes that call paid or third-party-demo APIs.
- Dependabot keeps npm and GitHub Actions dependencies current; CI runs
  `npm audit` on every push (non-blocking, since some advisories are in
  transitive deps with no fix yet available).
