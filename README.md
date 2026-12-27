# SocialPulse — Local-First Social Media Management & Intelligence Platform

A zero-backend, installable PWA for multi-brand social media planning, content creation, calendar scheduling, media management, campaign tracking, approval workflows, and analytics reporting—built on **IndexedDB** and **`localStorage`**.

- **Live Web App (GitHub Pages):** https://abhimanyu0012.github.io/socialpulse-social-media-manager/
- **GitHub Repository:** https://github.com/Abhimanyu0012/socialpulse-social-media-manager
- **Routing:** Hash-based (`#/dashboard`, `#/brands`, `#/composer`, `#/calendar`, `#/media`, `#/campaigns`, `#/analytics`, `#/hashtags`, `#/competitors`, `#/approvals`, `#/assistant`, `#/integrations`, `#/settings`).

---

## Product Overview

SocialPulse gives digital marketers and agencies a unified workspace to manage multiple brands with full data isolation—without needing a paid SaaS subscription or backend database. It clearly distinguishes **local planning statuses**, **manual competitor observations**, **rule-based content templates**, and **demo/simulated records**.

## Features

1. **Brand Workspaces (`#/brands`):** Multi-brand CRUD with cascade isolation, logo upload to IndexedDB, target audience, voice, pillars, preferred platforms, colors, and guidelines.
2. **Content Studio (`#/composer`):** Multi-version captions (`V1`, `V2`, `+`), platform character guidance, media/carousel attachment preview, hashtags, CTA, campaign linking, and 7-status lifecycle (`Draft`, `In Review`, `Changes Requested`, `Approved`, `Scheduled` [internal], `Published`, `Archived`).
3. **Content Calendar (`#/calendar`):** Month, Week, and Day views with HTML5 drag-and-drop rescheduling, brand/platform/status filters, and click-to-create.
4. **Media Library (`#/media`):** Image (`≤ 5 MB`) and video (`≤ 25 MB`) upload into IndexedDB with folder filtering, tags, search, and lazy-loaded previews.
5. **Campaign Manager (`#/campaigns`):** Objectives (`Awareness`, `Engagement`, `Traffic`, `Leads`, `Sales`, `Community Growth`), budgets, themes, and Planned vs. Actual post/spend comparison.
6. **Hashtag Studio (`#/hashtags`):** Reusable niche/platform collections with 1-click insertion into Content Studio (no invented popularity metrics).
7. **Competitor Tracker (`#/competitors`):** Manual observation log with chronological SVG follower comparison (no scraping or live monitoring).
8. **Approval Workflow & Activity History (`#/approvals`):** Local single-user review queue (`In Review`, `Approved`, `Changes Requested`) with reviewer comments and timestamped audit logs.
9. **Analytics & Reporting (`#/analytics`):** Exact KPIs (`Engagement = Likes+Comments+Shares+Saves`, `ER by Reach`, `ER by Followers`, `Follower Growth`, `Publishing Consistency`), 7 SVG/table visualizations, manual entry, safe non-overwriting CSV import, CSV export, and `@media print` PDF reports.
10. **Content Assistant, Backup/Restore, PWA & Integrations (`#/assistant`, `#/settings`, `#/integrations`):** Rule-based ideation (no API keys), full workspace & media archive JSON backup/restore with conflict detection, storage quota monitor, installable offline PWA shell, and documented API integration readiness.

## Screenshot

![SocialPulse Dashboard](docs/screenshot.png)

## Technology Stack

- **Frontend:** Vanilla HTML5, CSS3 (Dark Navy + Amber `#F4BC68` + Violet `#9275E8` + Emerald `#10b981`, Light/Dark mode, `Inter` + `JetBrains Mono`), Vanilla JS, inline SVG charts.
- **Storage & Offline:** IndexedDB (`js/db.js`, 9 stores) + `localStorage` preferences + Service Worker (`sw.js`) & `manifest.webmanifest`.
- **Testing:** Built-in Node.js (`>=18`) test runner (`node --test`).

## Architecture

- `js/db.js` — Versioned IndexedDB adapter + Memory adapter + 9 repositories (`brands`, `posts`, `media`, `campaigns`, `analytics`, `hashtags`, `competitors`, `approvals`, `activityLogs`).
- `js/core.js` — Pure business logic for brands, posts, calendar grids, media validation, campaigns, hashtags, competitors, approvals, and activity logging.
- `js/analytics-engine.js` — Pure KPI, CSV import/export, and report model engine.
- `js/assistant.js`, `js/backup.js`, `js/integrations.js` — Rule-based assistant provider abstraction, JSON backup/restore, and platform integration registry.
- `js/ui.js`, `js/demo-data.js`, `js/app.js` — XSS-safe UI helpers (`UI.esc`), 2-brand demo seeder, and hash router.

## Installation & Usage

```bash
git clone https://github.com/Abhimanyu0012/socialpulse-social-media-manager.git
cd socialpulse-social-media-manager

# Serve locally
python -m http.server 8769
```

Open `http://localhost:8769/#/dashboard`. Demo Mode seeds *Kora Botanics (Demo)* and *Veloce Coffee Roasters (Demo)* automatically on first run; reset anytime in **Settings & Backup**.

## Data Storage & Privacy

All workspace records, uploaded media, and preferences stay strictly in your browser (`IndexedDB` and `localStorage`). The Service Worker (`sw.js`) caches **only static app-shell files** and never caches user-generated content.

## Limitations

- Single-user local-first architecture: no real-time multi-user sync, OAuth token storage, or live auto-publishing (requires a secure backend as documented in `#/integrations`).
- Demo records and rule-based assistant outputs are simulated/templated for planning and portfolio demonstration.

## Tests

```bash
npm test
```

Runs `node --test` across `test/db.test.js`, `test/phase2.test.js`, `test/phase3.test.js`, `test/phase4.test.js`, `test/phase5.test.js`, and `test/phase6.test.js` (24/24 tests passing).

## Deployment (GitHub Pages)

Push `main` to GitHub and enable **Settings → Pages → Deploy from branch (`main` / `/`)**. No build step is required.

## Future Roadmap

- Secure backend OAuth proxy & scheduled publisher for Instagram Graph, Facebook Pages, LinkedIn, and X APIs.
- Optional user-supplied LLM endpoint adapter in `js/assistant.js`.
