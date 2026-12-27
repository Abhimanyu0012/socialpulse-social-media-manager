const test = require("node:test");
const assert = require("node:assert/strict");

const DB = require("../js/db.js");
const Agency = require("../js/agency-engine.js");
const Analytics = require("../js/analytics-engine.js");
const Intel = require("../js/intelligence.js");

test("V0.6 Backward-compatible V1 -> V2 migration preserves existing brands, posts, and analytics", async () => {
  const adapter = new DB.MemoryAdapter();
  await adapter.init(1);
  await adapter.put("brands", { id: "legacy_b1", name: "Standalone Legacy Brand" });
  await adapter.put("posts", { id: "legacy_p1", brandId: "legacy_b1", title: "Legacy Post", status: "Draft" });

  const v2 = await adapter.init(2);
  assert.equal(v2.version, 2);
  assert.equal((await adapter.getById("brands", "legacy_b1")).name, "Standalone Legacy Brand");
  assert.equal((await adapter.getById("posts", "legacy_p1")).title, "Legacy Post");
});

test("V0.6 Client CRUD, filtering, and safe client deletion preserving child brands", async () => {
  const db = await DB.createDatabase({ forceMemory: true });
  const cl = await db.repos.clients.create({ name: "Aura Wellness", industry: "Skincare", status: "Active" });
  const br = await db.repos.brands.create({ name: "Aura Face", clientId: cl.id });

  const filtered = Agency.filterClients([cl], { query: "aura", status: "Active" });
  assert.equal(filtered.length, 1);
  assert.equal(Agency.getBrandsForClient([br], cl.id).length, 1);

  await Agency.detachClientSafely(db, cl.id);
  assert.equal((await db.repos.clients.list()).length, 0);
  const preservedBrand = await db.repos.brands.get(br.id);
  assert.equal(preservedBrand.name, "Aura Face");
  assert.equal(preservedBrand.clientId, "");
});

test("V0.6 Agency Dashboard & Advanced Reporting with previous-period comparisons", () => {
  const clients = [{ id: "c1", name: "Client One", status: "Active" }];
  const brands = [{ id: "b1", clientId: "c1", name: "Brand One" }];
  const campaigns = [{ id: "camp1", brandId: "b1", name: "Q4 Push" }];
  const posts = [
    { id: "p1", brandId: "b1", title: "Post 1", status: "Scheduled", scheduledDate: "2026-12-29" },
    { id: "p2", brandId: "b1", title: "Post 2", status: "In Review", scheduledDate: "2026-12-30" }
  ];
  const analytics = [
    { brandId: "b1", date: "2026-12-10", campaignId: "camp1", postTitle: "Prev Post", reach: 1000, impressions: 1200, likes: 30, comments: 5, shares: 5, saves: 10, linkClicks: 12 },
    { brandId: "b1", date: "2026-12-20", campaignId: "camp1", postTitle: "Curr Post", reach: 2000, impressions: 2500, likes: 80, comments: 10, shares: 10, saves: 20, linkClicks: 30 }
  ];
  const tasks = [{ id: "t1", clientId: "c1", brandId: "b1", title: "Review deck", dueDate: "2026-12-29", status: "To Do" }];

  const dash = Agency.computeAgencyDashboard({ clients, brands, campaigns, posts, analytics, tasks });
  assert.equal(dash.kpis.totalClients, 1);
  assert.equal(dash.kpis.scheduledPosts, 1);
  assert.equal(dash.kpis.pendingApprovals, 1);
  assert.equal(dash.kpis.aggregateEngagement, 170);

  const rep = Analytics.buildAdvancedReport({
    reportType: "Monthly Social Media Report",
    client: clients[0],
    brands,
    posts,
    campaigns,
    analyticsRows: analytics,
    dateFrom: "2026-12-15",
    dateTo: "2026-12-24"
  });
  assert.equal(rep.kpis.totalReach, 2000);
  assert.equal(rep.kpis.totalClicks, 30);
  assert.equal(rep.previousPeriod.available, true);
  assert.equal(rep.previousPeriod.reachDelta, 1000);
});

test("V0.6 Marketing Intelligence Recommendation Engine & Tasks Kanban classification", () => {
  const emptyRecs = Agency.generateAgencyRecommendations({ clients: [], brands: [], posts: [], analytics: [] });
  assert.equal(emptyRecs.hasEnoughData, false);

  const brands = [{ id: "b1", clientId: "c1", name: "Brand One" }];
  const clients = [{ id: "c1", name: "Client One" }];
  const posts = [
    { id: "p1", brandId: "b1", title: "Weak post", captions: ["hello"], hashtags: "", cta: "", status: "Draft" },
    { id: "p2", brandId: "b1", title: "Second draft", captions: ["hi"], hashtags: "", cta: "", status: "Draft" }
  ];
  const analytics = [{ brandId: "b1", date: "2026-12-20", reach: 5000, likes: 10, comments: 1, shares: 0, saves: 1 }];
  const recs = Agency.generateAgencyRecommendations({
    clients, brands, posts, campaigns: [], analytics,
    existingRecommendations: [{ recKey: "rec_hook_b1", status: "In Progress" }],
    scorePostFn: Intel.scorePostContent,
    analyzeBestTimeFn: Analytics.analyzeBestTimeToPost
  });
  assert.equal(recs.hasEnoughData, true);
  assert.equal(recs.recommendations.find((r) => r.recKey === "rec_hook_b1").status, "In Progress");

  const classified = Agency.classifyTasks([
    { id: "t1", title: "Overdue", dueDate: "2026-12-20", status: "To Do" },
    { id: "t2", title: "Upcoming", dueDate: "2026-12-30", status: "In Progress" },
    { id: "t3", title: "Done", dueDate: "2026-12-15", status: "Done" }
  ], "2026-12-28");
  assert.equal(classified.overdue.length, 1);
  assert.equal(classified.upcoming.length, 1);
  assert.equal(classified.completed.length, 1);
  assert.equal(classified.kanban["In Progress"].length, 1);
});
