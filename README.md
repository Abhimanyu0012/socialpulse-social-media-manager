# SocialPulse — Local-First Social Media Management & Agency Intelligence Platform

![Version](https://img.shields.io/badge/version-1.0.0-0f766e)
![Architecture](https://img.shields.io/badge/architecture-Local--First%20IndexedDB-18181b)
![Hosting](https://img.shields.io/badge/hosting-GitHub%20Pages-6d28d9)

A zero-backend, installable PWA for multi-client and multi-brand social media planning, content creation, calendar scheduling, media management, campaign ROI tracking, approval workflows, advanced analytics, and reporting—built on **IndexedDB** and **`localStorage`**.

- **Live Web App (GitHub Pages):** https://abhimanyu0012.github.io/socialpulse-social-media-manager/
- **GitHub Repository:** https://github.com/Abhimanyu0012/socialpulse-social-media-manager
- **Routing:** Hash-based (`#/agency`, `#/clients`, `#/tasks`, `#/dashboard`, `#/brands`, `#/composer`, `#/assistant`, `#/calendar`, `#/media`, `#/campaigns`, `#/analytics`, `#/analytics-pro`, `#/content-lab`, `#/reports`, `#/intelligence`, `#/hashtags`, `#/competitors`, `#/approvals`, `#/integrations`, `#/settings`, `#/help`).

---

## Product Overview

SocialPulse V1.0.0 gives digital marketers and agencies a unified local-first workspace to manage clients and multiple isolated brands—without needing a paid SaaS subscription or backend server. It clearly distinguishes **measured/manually logged metrics**, **imported CSV rows**, **rule-based assistant suggestions**, **local planning statuses**, and **clearly labeled Demo records**.

## Features (V1.0.0)

1. **First-Time Onboarding & Help Center (`#/help`):** Interactive 5-step welcome tour with contextual route tips (skip, complete, or restart anytime), plus built-in About, V1.0.0 Release Notes, Privacy, and Troubleshooting documentation.
2. **Agency Overview, Clients & Tasks (`#/agency`, `#/clients`, `#/tasks`):** Multi-client portfolio KPIs, 360° client profiles, retainer/industry metadata, and List + Kanban task/deadline tracking.
3. **Isolated Brand Workspaces (`#/brands`):** Multi-brand CRUD with client association, logo upload to IndexedDB, target audience, voice, content pillars, preferred platforms, and guidelines.
4. **Content Studio & Content Quality Scoring (`#/composer`):** Multi-version captions (`V1`, `V2`, `+`), real-time 0–100 Content Quality Scoring (hook, readability, CTA, hashtags, platform fit), media/carousel preview, and 7-status lifecycle (`Draft`, `In Review`, `Changes Requested`, `Approved`, `Scheduled` [local planning], `Published`, `Archived`).
5. **Content Calendar (`#/calendar`):** Month, Week, and Day views with HTML5 drag-and-drop rescheduling, filters, and Best-Time slot suggestions.
6. **Media Library (`#/media`):** Image (`≤ 5 MB`) and video (`≤ 25 MB`) storage in IndexedDB with folders, tags, search, and safe URL validation.
7. **Campaign Manager (`#/campaigns`):** Objectives, budgets, themes, and Planned vs. Actual post/spend tracking.
8. **Analytics & Best-Time Heatmap (`#/analytics`):** Exact KPI definitions (`Engagement = Likes+Comments+Shares+Saves`, `ER by Reach`, `ER by Followers`, `Follower Growth`, `Publishing Consistency`), weekday/time-window heatmap, manual entry, and safe non-overwriting CSV import with row-level error diagnostics.
9. **Advanced Analytics & Content Lab (`#/analytics-pro`, `#/content-lab`):** Cross-client/brand/platform/campaign comparisons, Campaign ROI (`CTR`, `CPC`, `Conversion Rate`, `CPA`, `ROAS`, `Budget Utilization` with zero-denominator protection), Daily/Weekly/Monthly audience growth, Mean ± 1.75σ anomaly detection, OLS linear trend projections, and Content Lab format/pillar/correlation analysis.
10. **Reports & Marketing Intelligence (`#/reports`, `#/intelligence`):** 6 report types with PDF (`@media print`) and CSV export, plus evidence-backed recommendations (`New`, `In Progress`, `Completed`, `Dismissed`).
11. **Hashtag Studio, Competitor Radar, Approvals & Assistant (`#/hashtags`, `#/competitors`, `#/approvals`, `#/assistant`):** Reusable hashtag collections, manual competitor observation logs, local single-user approval queue, and provider-independent rule-based ideation.
12. **Backup, Restore, Demo Isolation & PWA (`#/settings`):** Full workspace & media archive JSON backup/restore with pre-validation and automatic rollback on failure, non-destructive Demo Workspace load/removal (`Remove Demo Only`), storage quota monitor, and network-first Service Worker (`sw.js`, `v1.0.0`).

## Getting Started & User Guide

```bash
git clone https://github.com/Abhimanyu0012/socialpulse-social-media-manager.git
cd socialpulse-social-media-manager

# Serve locally
python -m http.server 8769
```

1. Open `http://localhost:8769/#/dashboard`.
2. Complete or skip the 5-step onboarding tour; restart anytime from `#/settings` or `#/help`.
3. Explore the pre-seeded **Demo Workspace** (*Kora Botanics (Demo)* & *Veloce Coffee Roasters (Demo)*), or add your own clients/brands.
4. Use **Remove Demo Only** in `#/settings` to clear sample records while keeping your own work.

## Backup, Restore & Troubleshooting

- **Backup:** Open `#/settings` → **Export Workspace (.json)** (or **Export Media Archive**). Backups store schema version `1` and all 12 IndexedDB repositories.
- **Restore:** Upload a `.json` backup to preview total records and ID conflicts, then choose **Merge (Skip Conflicts)** or **Replace Workspace** (which pre-validates records and rolls back on error).
- **CSV Import Issues:** Verify dates follow `YYYY-MM-DD` and Reach is non-negative. Invalid rows are listed by row number and never silently discarded.

## Data Storage, Privacy & Known Limitations

- **100% Browser Storage:** All workspace records, uploaded media, and preferences stay strictly in your browser (`IndexedDB` and `localStorage`). The Service Worker (`sw.js`) caches only static app-shell assets.
- **No Remote Sync or Server Auth:** SocialPulse does not currently provide cloud synchronization, multi-user login, or remote database hosting.
- **No Live Platform Publishing or Live API Data:** *Scheduled* is an internal planning status; no live social media OAuth tokens or automated publishing are connected (see `#/integrations` for the documented backend adapter architecture).

## Tests & Changelog

```bash
npm test
```

Runs `node --test test/*.test.js` across all 12 test suites (`test/db.test.js` through `test/phase12.test.js`). See [CHANGELOG.md](CHANGELOG.md) for the full `V0.1.0`–`V1.0.0` release history.
