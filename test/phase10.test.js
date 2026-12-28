const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

// Minimal global window shim so js/ui.js can be loaded in Node
global.window = global.window || {};
require("../js/ui.js");
const UI = global.window.SocialPulseUI;
const DB = require("../js/db.js");
const Backup = require("../js/backup.js");
const V7 = require("../js/analytics-v7.js");

test("V0.8 Security: UI.esc & UI.renderEmptyState escape HTML/event-handler payloads", () => {
  const xss = `<img src=x onerror="alert(1)">`;
  const out = UI.renderEmptyState({ badge: "Err", title: xss, description: `<script>steal()</script>` });
  assert.equal(out.includes("<script>"), false);
  assert.equal(out.includes("<img src=x"), false);
  assert.ok(out.includes("&lt;img src=x onerror=&quot;alert(1)&quot;&gt;"));
});

test("V0.8 Security: UI.safeUrl blocks javascript:/data:text/html/protocol-relative URLs", () => {
  assert.equal(UI.safeUrl("javascript:alert(1)"), "");
  assert.equal(UI.safeUrl("  JaVaScRiPt:alert(1)"), "");
  assert.equal(UI.safeUrl("data:text/html,<script>alert(1)</script>", true), "");
  assert.equal(UI.safeUrl("//evil.example/x"), "");
  assert.equal(UI.safeUrl("https://abhimanyu.dev/"), "https://abhimanyu.dev/");
  assert.equal(UI.safeUrl("#/analytics-pro"), "#/analytics-pro");
  assert.equal(UI.safeUrl("data:image/png;base64,AAAA", false), "");
  assert.equal(UI.safeUrl("data:image/png;base64,AAAA", true), "data:image/png;base64,AAAA");
});

test("V0.8 Reliability: Backup replace mode pre-validates and rolls back on failure without data loss", async () => {
  const db = await DB.createDatabase({ forceMemory: true });
  await db.repos.brands.create({ id: "b_keep", name: "Existing Brand" });

  // Malformed payload missing brand name must throw before clearing existing brand
  await assert.rejects(
    () => Backup.importWorkspace(db, {
      app: "SocialPulse",
      schemaVersion: 1,
      stores: { brands: [{ id: "b_bad", name: "" }] }
    }, "replace"),
    /missing required 'name'/i
  );

  const stillThere = await db.repos.brands.list();
  assert.equal(stillThere.length, 1);
  assert.equal(stillThere[0].id, "b_keep");
});

test("V0.8 Performance: V7 analytics handles 1,000+ rows cleanly without NaN or slowdowns", () => {
  const brands = [{ id: "b1", clientId: "c1", name: "Scale Brand" }];
  const clients = [{ id: "c1", name: "Scale Client" }];
  const bigRows = [];
  for (let i = 0; i < 1000; i++) {
    const day = String((i % 28) + 1).padStart(2, "0");
    bigRows.push({
      id: `r_${i}`,
      brandId: "b1",
      date: `2026-12-${day}`,
      platform: i % 2 === 0 ? "Instagram Reels" : "LinkedIn",
      reach: 1000 + i,
      impressions: 1200 + i,
      likes: 40,
      comments: 5,
      shares: 3,
      saves: 7,
      linkClicks: 12,
      followers: 5000 + i
    });
  }
  const t0 = Date.now();
  const dash = V7.computeAdvancedDashboard({ clients, brands, analytics: bigRows });
  const audit = V7.auditAnalyticsDataQuality(bigRows);
  const elapsed = Date.now() - t0;

  assert.equal(dash.kpis.rowCount, 1000);
  assert.equal(audit.totalRows, 1000);
  assert.ok(Number.isFinite(dash.kpis.avgErByReach));
  assert.ok(elapsed < 500, `Expected <500ms for 1,000 rows, got ${elapsed}ms`);
});

test("V0.8 Deployment: sw.js uses versioned cache name, network-first, and relative GitHub Pages paths", () => {
  const swPath = path.join(__dirname, "..", "sw.js");
  const sw = fs.readFileSync(swPath, "utf8");
  assert.ok(/socialpulse-shell-v\d+\.\d+\.\d+/.test(sw));
  assert.ok(sw.includes("./js/analytics-v7.js"));
  assert.ok(sw.includes("fetch(event.request)"));
  assert.ok(sw.includes("caches.match(event.request)"));
});
