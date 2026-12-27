const test = require("node:test");
const assert = require("node:assert/strict");
const DB = require("../js/db.js");
const Core = require("../js/core.js");

test("Campaign Manager: create campaign and compare planned vs actual posts and budget", async () => {
  const db = await DB.createDatabase({ forceMemory: true });
  const b = await db.repos.brands.create({ name: "Kora" });
  const camp = await db.repos.campaigns.create({
    brandId: b.id,
    name: "Q1 Awareness",
    objective: "Awareness",
    plannedPosts: 4,
    budget: 20000,
    actualSpend: 12000,
    status: "Active"
  });

  await db.repos.posts.create({ brandId: b.id, title: "Post 1", campaignId: camp.id, status: "Published" });
  await db.repos.posts.create({ brandId: b.id, title: "Post 2", campaignId: camp.id, status: "Draft" });

  const stats = Core.compareCampaignPlannedVsActual(camp, await db.repos.posts.list());
  assert.equal(stats.plannedPosts, 4);
  assert.equal(stats.actualPosts, 2);
  assert.equal(stats.publishedCount, 1);
  assert.equal(stats.postCompletionPct, 50);
  assert.equal(stats.budgetRemaining, 8000);
});

test("Hashtag Manager: normalizes tags and inserts without duplicates", () => {
  const tags = Core.normalizeHashtags("skincare, #d2c  skincare #IndianBeauty");
  assert.deepEqual(tags, ["#skincare", "#d2c", "#IndianBeauty"]);

  const merged = Core.insertHashtagsIntoExisting("#skincare #routine", "d2c skincare");
  assert.equal(merged, "#skincare #routine #d2c");
});

test("Competitor Tracker: groups manual observations chronologically by handle", () => {
  const grouped = Core.groupCompetitorHistory([
    { handle: "@compA", observedDate: "2026-12-20", followers: 12000 },
    { handle: "@compA", observedDate: "2026-12-10", followers: 11200 },
    { handle: "@compB", observedDate: "2026-12-15", followers: 8500 }
  ]);
  assert.equal(grouped["@compA"].length, 2);
  assert.equal(grouped["@compA"][0].observedDate, "2026-12-10");
  assert.equal(grouped["@compB"].length, 1);
});

test("Approval Workflow & Activity History: transitions post status, stores history & logs activity", async () => {
  const db = await DB.createDatabase({ forceMemory: true });
  const b = await db.repos.brands.create({ name: "Kora" });
  const post = await db.repos.posts.create({ brandId: b.id, title: "Sunscreen Carousel", status: "Draft" });

  await Core.processApprovalDecision(db, { brandId: b.id, postId: post.id, decision: "In Review", reviewer: "Abhimanyu", comment: "Ready for check" });
  await Core.processApprovalDecision(db, { brandId: b.id, postId: post.id, decision: "Changes Requested", reviewer: "Lead", comment: "Fix slide 2 CTA" });
  const approved = await Core.processApprovalDecision(db, { brandId: b.id, postId: post.id, decision: "Approved", reviewer: "Lead", comment: "Looks great" });

  const updatedPost = await db.repos.posts.get(post.id);
  assert.equal(updatedPost.status, "Approved");
  assert.equal(approved.history.length, 3);
  assert.ok(approved.timestamp);

  const logs = await db.repos.activityLogs.list();
  assert.equal(logs.length, 3);
});
