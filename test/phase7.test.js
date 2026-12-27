const test = require("node:test");
const assert = require("node:assert/strict");

const Intel = require("../js/intelligence.js");
const Assistant = require("../js/assistant.js");
const Analytics = require("../js/analytics-engine.js");
const Core = require("../js/core.js");

test("V0.5 Content Quality Scoring evaluates empty vs well-structured posts deterministically", () => {
  const empty = Intel.scorePostContent({ title: "", caption: "", hashtags: "", cta: "", platform: "Instagram Reels" });
  assert.ok(empty.score < 35, `Expected low score for empty post, got ${empty.score}`);
  assert.ok(empty.weaknesses.length >= 2);

  const brand = {
    name: "Kora Botanics",
    industry: "D2C Skincare India",
    audience: "Oily acne-prone skin buyers",
    pillars: ["Niacinamide Education", "3-Step Routines"]
  };
  const strong = Intel.scorePostContent({
    title: "10% Niacinamide Barrier Routine",
    caption: "Stop layering 4 actives on oily skin — here is the 2-step fix.\n\nUse 10% Niacinamide in the morning and gel SPF before stepping out.\n\nSave this checklist for your next restock.",
    hashtags: "#Niacinamide #OilySkin #IndianSkincare #SkincareRoutine",
    cta: "Save this checklist for your next restock",
    platform: "Instagram Reels",
    brand
  });
  assert.ok(strong.score >= 85, `Expected >= 85 for strong post, got ${strong.score}`);
  assert.equal(strong.categories.length, 6);
});

test("V0.5 Platform Optimization enforces Facebook, LinkedIn, Instagram, and X / Twitter limits", () => {
  assert.equal(Core.PLATFORM_LIMITS["Facebook"], 63206);
  assert.equal(Core.PLATFORM_LIMITS["X / Twitter"], 280);
  const longText = "a".repeat(320);
  const xScore = Intel.scorePostContent({ caption: longText, platform: "X / Twitter" });
  assert.ok(xScore.weaknesses.some((w) => w.includes("Exceeds X / Twitter")));
});

test("V0.5 Content Assistant generates hooks, short/long variations, and rewrites captions honestly", async () => {
  const provider = Assistant.createContentProvider();
  const res = await provider.generate({
    topic: "Niacinamide Serum",
    platform: "Facebook",
    tone: "Warm & Conversational",
    objective: "Leads",
    audience: "First-time buyers",
    brandVoice: "Clinical and transparent",
    brandName: "Kora Botanics"
  });
  assert.equal(res.isRealAi, false);
  assert.ok(res.hooks.length >= 3);
  assert.ok(res.shortVariations.length >= 2);
  assert.ok(res.longVariations.length >= 1);

  const rw = provider.rewriteCaption({
    caption: "Our serum helps reduce oiliness. Try it in your morning routine.",
    tone: "Direct & Contrarian",
    platform: "LinkedIn",
    objective: "Engagement"
  });
  assert.equal(rw.isRealAi, false);
  assert.ok(rw.rewritten.includes("Stop scrolling:"));
});

test("V0.5 Hashtag Intelligence groups Niche/Broad/Branded tags and detects duplicates", () => {
  const brand = { name: "Kora Botanics (Demo)", handle: "@korabotanics", industry: "Skincare India", pillars: ["Barrier Reset"] };
  const res = Intel.suggestHashtags({
    topic: "Niacinamide Routine",
    platform: "Instagram Reels",
    brand,
    existingHashtags: "#NiacinamideRoutine #SkincareIndia"
  });
  assert.ok(res.categories.niche.length >= 2);
  assert.ok(res.categories.broad.length >= 2);
  assert.ok(res.categories.branded.length >= 1);
  assert.ok(res.all.some((t) => t.isDuplicate));
  assert.ok(res.disclaimer.includes("not live search volume"));
});

test("V0.5 Best Time to Post reports Insufficient Data honestly and aggregates timestamped rows", () => {
  const sparse = Analytics.analyzeBestTimeToPost([
    { brandId: "b1", date: "2026-12-28", platform: "Instagram Reels", reach: 1000, likes: 50, comments: 5, shares: 2, saves: 8 }
  ], { brandId: "b1" });
  assert.equal(sparse.hasEnoughTimeData, false);
  assert.equal(sparse.confidence, "Insufficient Data");

  const rows = [
    { brandId: "b1", date: "2026-12-21", postedTime: "18:30", platform: "Instagram Reels", reach: 2000, likes: 90, comments: 10, shares: 10, saves: 20 },
    { brandId: "b1", date: "2026-12-22", postedTime: "19:00", platform: "Instagram Reels", reach: 2500, likes: 110, comments: 15, shares: 15, saves: 25 },
    { brandId: "b1", date: "2026-12-23", postedTime: "09:15", platform: "Instagram Reels", reach: 1500, likes: 40, comments: 5, shares: 2, saves: 8 },
    { brandId: "b1", date: "2026-12-24", postedTime: "18:45", platform: "Instagram Reels", reach: 3000, likes: 150, comments: 20, shares: 20, saves: 40 },
    { brandId: "b1", date: "2026-12-25", postedTime: "13:00", platform: "Instagram Reels", reach: 1800, likes: 55, comments: 6, shares: 4, saves: 10 }
  ];
  const bt = Analytics.analyzeBestTimeToPost(rows, { brandId: "b1", platform: "Instagram Reels" });
  assert.equal(bt.hasEnoughTimeData, true);
  assert.equal(bt.confidence, "Low");
  assert.ok(bt.topSlots.length >= 1);
  assert.equal(bt.heatmap.length, 28);
});
