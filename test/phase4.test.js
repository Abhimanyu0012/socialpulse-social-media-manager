const test = require("node:test");
const assert = require("node:assert/strict");
const A = require("../js/analytics-engine.js");

test("Exact analytics definitions: Engagement, ER by Reach, ER by Followers, Follower Growth & Consistency", () => {
  const row1 = { date: "2026-12-20", platform: "Instagram Reels", reach: 10000, impressions: 12500, likes: 300, comments: 40, shares: 60, saves: 100, followers: 5000 };
  const row2 = { date: "2026-12-27", platform: "Instagram Reels", reach: 10000, impressions: 13000, likes: 250, comments: 50, shares: 50, saves: 150, followers: 5400 };

  assert.equal(A.calcEngagement(row1), 500);
  assert.ok(Math.abs(A.calcErByReach(500, 10000) - 5.0) < 1e-6);
  assert.ok(Math.abs(A.calcErByFollowers(500, 5000) - 10.0) < 1e-6);
  assert.equal(A.calcFollowerGrowth([row2, row1]), 400);
  assert.ok(Math.abs(A.calcPublishingConsistency(3, 4) - 75.0) < 1e-6);
});

test("Zero denominators and missing/negative values return safe 0 without NaN", () => {
  assert.equal(A.calcEngagement({ likes: -10, comments: null, shares: undefined, saves: "abc" }), 0);
  assert.equal(A.calcErByReach(100, 0), 0);
  assert.equal(A.calcErByFollowers(100, 0), 0);
  assert.equal(A.calcPublishingConsistency(2, 0), 0);
  assert.equal(A.calcFollowerGrowth([{ date: "2026-12-20", followers: 1000 }]), 0);
});

test("CSV Import validates headers, detects invalid rows & duplicates without silent overwrite", () => {
  const existing = [{ date: "2026-12-27", platform: "Instagram Reels", postTitle: "Hook A" }];
  const csv = [
    "Date,Platform,Post,Reach,Impressions,Likes,Comments,Shares,Saves,Followers",
    "2026-12-27,Instagram Reels,Hook A,12000,14000,400,20,30,50,12450",
    "2026-12-28,LinkedIn,Carousel B,8000,9500,200,15,25,40,12600",
    "bad-date,LinkedIn,Broken,-500,100,0,0,0,0,0"
  ].join("\n");

  const parsed = A.parseAnalyticsCsv(csv, null, existing);
  assert.equal(parsed.error, null);
  assert.equal(parsed.duplicates.length, 1);
  assert.equal(parsed.validRows.length, 1);
  assert.equal(parsed.invalidRows.length, 1);
  assert.equal(parsed.validRows[0].platform, "LinkedIn");
});

test("Dashboard metrics match Report Model and CSV Export verbatim", () => {
  const rows = [
    { brandId: "b1", date: "2026-12-26", platform: "Instagram Reels", format: "Reel", postTitle: "Reel 1", reach: 10000, impressions: 12000, likes: 300, comments: 50, shares: 50, saves: 100, followers: 5000, source: "Manual" },
    { brandId: "b1", date: "2026-12-27", platform: "LinkedIn", format: "Carousel", postTitle: "Post 2", reach: 5000, impressions: 6000, likes: 100, comments: 20, shares: 10, saves: 20, followers: 5200, source: "CSV Import" }
  ];
  const posts = [
    { brandId: "b1", status: "Published", scheduledDate: "2026-12-26" },
    { brandId: "b1", status: "Draft", scheduledDate: "2026-12-27" }
  ];

  const dash = A.computeAnalyticsDashboard(rows, posts, [], { brandId: "b1" });
  assert.equal(dash.kpis.totalReach, 15000);
  assert.equal(dash.kpis.totalEngagement, 650);
  assert.equal(dash.kpis.followerGrowth, 200);
  assert.equal(dash.kpis.publishingConsistency, 50);

  const report = A.buildReportModel({ name: "Kora", handle: "@kora" }, dash, {}, ["Manual", "CSV Import"]);
  assert.equal(report.kpis.totalEngagement, dash.kpis.totalEngagement);
  assert.equal(report.platformBreakdown.length, 2);

  const csvOut = A.exportAnalyticsCsv(rows);
  assert.ok(csvOut.includes("Total_Engagement"));
  assert.ok(csvOut.includes("500"));
});
