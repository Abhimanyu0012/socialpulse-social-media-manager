# SocialPulse — Social Media Management & Intelligence Platform (Phase 1)

A local-first Social Media Management & Intelligence SaaS application powered by **IndexedDB** (structured data & media metadata) and **`localStorage`** (theme & active brand preferences), designed for GitHub Pages deployment with zero backend required.

## Architecture (Phase 1 Foundation)
- **Design System (`css/tokens.css`, `css/components.css`):** Dark Navy sidebar (`#0b1120`), Amber (`#F4BC68`) primary accent, Violet (`#9275E8`) secondary accent, Emerald (`#10b981`) success states, Light/Dark theme toggle, `Inter` + `JetBrains Mono`.
- **Database Layer (`js/db.js`):** Pluggable adapter (`IndexedDBAdapter` in browser, `MemoryAdapter` for Node tests/fallback) with versioned schema migrations (`SCHEMA_VERSION = 1`) and 9 repositories: `brands`, `posts`, `media`, `campaigns`, `analytics`, `hashtags`, `competitors`, `approvals`, `activityLogs`.
- **Application Shell (`index.html`, `js/app.js`, `js/ui.js`):** Hash-based router (`#/dashboard`, `#/settings`, and Phase 2–4 module placeholders), responsive mobile drawer, brand selector, search filter, reusable modals, confirmation dialogs, and toast notifications.
- **Demo Mode (`js/demo-data.js`):** Seeds 2 clearly labeled fictional brands (*Kora Botanics (Demo)* and *Veloce Coffee Roasters (Demo)*) with 1-click **Reset Demo Data** in Settings.

## Run Tests
```bash
npm test
```

## Serve Locally
```bash
python -m http.server 8769
```
