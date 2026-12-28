# Changelog — SocialPulse

## [1.0.0] — 2026-12-28 (Official Launch)
- Official V1.0.0 release metadata across `package.json`, `index.html`, `sw.js` (`socialpulse-shell-v1.0.0`), `#/help`, and `README.md`.
- Polished V1.0.0 release announcement card and module quick-links in `#/help`.
- Updated `npm test` script to run all test suites (`node --test test/*.test.js`).

## [0.9.0] — 2026-12-28 (Beta Readiness)
- Added persistent 5-step first-time onboarding tour (`socialpulse_onboarding_v09`) and route contextual tips.
- Added non-destructive Demo Workspace load (`preserveExisting: true`) and `Remove Demo Only` (`Demo.removeDemoData`).
- Added `#/help` documentation hub and expanded `README.md`.

## [0.8.0] — 2026-12-28 (Security, Performance & Reliability)
- Hardened `UI.esc`, added `UI.safeUrl` to block `javascript:`/`data:text/html`/`//` URLs, and escaped brand/media previews.
- Added backup pre-validation and automatic snapshot rollback on failed `replace` imports (`js/backup.js`).
- Added IndexedDB transaction abort/error handling (`js/db.js`), `180ms` search debouncing, and `Escape` key dismissal.

## [0.7.0] — 2026-12-28 (Advanced Analytics & Performance Intelligence)
- Added `#/analytics-pro` (cross-entity comparisons, Campaign ROI `CTR`/`CPC`/`Conv Rate`/`CPA`/`ROAS`, daily/weekly/monthly growth, Mean ± 1.75σ anomalies, OLS linear forecasting) and `#/content-lab`.

## [0.6.0] — 2026-12-28 (Agency Intelligence)
- Added `#/agency`, `#/clients`, `#/tasks`, `#/reports`, and `#/intelligence` with backward-compatible IndexedDB `SCHEMA_VERSION = 2`.

## [0.1.0 – 0.5.0]
- Built IndexedDB local-first foundation, Brand Workspaces, Content Studio + Quality Scoring, Calendar drag-and-drop, Media Library, Campaigns, Analytics + Best-Time Heatmap, Hashtag Studio, Competitor Radar, Approvals, Content Assistant, and PWA shell.
