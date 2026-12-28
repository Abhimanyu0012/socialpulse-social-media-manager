const test = require("node:test");
const assert = require("node:assert/strict");

const V7 = require("../js/analytics-v7.js");
const Analytics = require("../js/analytics-engine.js");
const Agency = require("../js/agency-engine.js");
const Core = require("../js/core.js");

const SAMPLE_CLIENTS = [
  { id: "c1", name: "Kaya Care", status: "Active" },
  { id: "c2", name: "Peak Brew", status: "Active" }
];

const SAMPLE_BRANDS = [
  { id: "b1", clientId: "c1", name: "Kaya Skin", contentPillars: ["Ingredient Education", "Routines"] },
  { id: "b2", clientId: "c2", name: "Peak Coffee", contentPillars: ["Brew Guides"] }
];

const SAMPLE_CAMPAIGNS = [
  { id: "cp1", brandId: "b1", name: "Monsoon Glow", budget: 10000, status: "Active" },
  { id: "cp2", brandId: "b2", name: "Cold Brew Launch", budget: 5000, status: "Active" }
];

const SAMPLE_ANALYTICS = [
  { id: "a1", brandId: "b1", campaignId: "cp1", date: "2026-12-01", platform: "Instagram Reels", format: "Reel", postTitle: "Ceramide Reel", reach: 10000, impressions: 12000, likes: 300, comments: 40, shares: 30, saves: 80, linkClicks: 120, conversions: 6, spend: 2000, revenue: 9000, followers: 10000 },
  { id: "a2", brandId: "b1", campaignId: "cp1", date: "2026-12-08", platform: "Instagram Reels", format: "Carousel", postTitle: "SPF Myth", reach: 8000, impressions: 9500, likes: 200, comments: 20, shares: 15, saves: 45, linkClicks: 80, conversions: 4, spend: 2000, revenue: 5000, followers: 10150 },
  { id: "a3", brandId: "b1", campaignId: "cp1", date: "2026-12-15", platform: "LinkedIn", format: "Carousel", postTitle: "Founder Note", reach: 5000, impressions: 6000, likes: 120, comments: 15, shares: 10, saves: 15, linkClicks: 50, conversions: 2, spend: 1000, revenue: 2000, followers: 10220 },
  { id: "a4", brandId: "b2", campaignId: "cp2", date: "2026-12-22", platform: "Instagram Reels", format: "Reel", postTitle: "Cold Brew Pour", reach: 12000, impressions: 15000, likes: 800, comments: 110, shares: 90, saves: 200, linkClicks: 300, conversions: 0, spend: 1500, followers: 4200, sourceType: "imported" }
];

test("V0.7 Advanced Dashboard computes KPIs and previous-period comparison deltas", () => {
  const res = V7.computeAdvancedDashboard({
    clients: SAMPLE_CLIENTS,
    brands: SAMPLE_BRANDS,
    campaigns: SAMPLE_CAMPAIGNS,
    analytics: SAMPLE_ANALYTICS,
    filters: { brandId: "b1", dateFrom: "2026-12-08", dateTo: "2026-12-15", comparePreset: "auto" }
  });
  assert.equal(res.kpis.totalReach, 13000);
  assert.equal(res.kpis.totalClicks, 130);
  assert.equal(res.kpis.totalConversions, 6);
  assert.equal(res.kpis.followerGrowth, 70);
  assert.equal(res.previousPeriod.available, true);
  assert.equal(res.previousPeriod.kpis.totalReach, 10000);
  assert.ok(Math.abs(res.previousPeriod.deltas.reachPct - 30) < 0.01);
});

test("V0.7 Campaign ROI Intelligence computes CTR, CPC, Conv Rate, CPA, ROAS & handles zero denominators", () => {
  const roi = V7.computeCampaignRoi(SAMPLE_CAMPAIGNS, SAMPLE_ANALYTICS);
  const cp1 = roi.find((c) => c.id === "cp1");
  const cp2 = roi.find((c) => c.id === "cp2");

  // cp1: spend=5000, impr=27500, clicks=250, conv=12, rev=16000, budget=10000
  assert.equal(cp1.spend, 5000);
  assert.ok(Math.abs(cp1.ctr - (250 / 27500) * 100) < 0.001);
  assert.equal(cp1.cpc, 20);
  assert.ok(Math.abs(cp1.conversionRate - (12 / 250) * 100) < 0.001);
  assert.ok(Math.abs(cp1.cpa - (5000 / 12)) < 0.001);
  assert.equal(cp1.roas, 3.2);
  assert.equal(cp1.budgetUtilization, 50);

  // cp2: 0 conversions, no revenue -> cpa & roas must be null (never Infinity/NaN)
  assert.equal(cp2.cpa, null);
  assert.equal(cp2.roas, null);
  assert.equal(cp2.conversionRate, 0);
});

test("V0.7 Cross-Client & Brand Comparison flags incomplete entities honestly", () => {
  const cmp = V7.compareEntities({
    clients: SAMPLE_CLIENTS,
    brands: SAMPLE_BRANDS,
    campaigns: SAMPLE_CAMPAIGNS,
    analytics: SAMPLE_ANALYTICS,
    groupBy: "client"
  });
  const c1 = cmp.find((c) => c.id === "c1");
  const c2 = cmp.find((c) => c.id === "c2");
  assert.equal(c1.comparable, true);
  assert.equal(c2.comparable, false); // only 1 row
  assert.match(c2.comparabilityNote, /Insufficient rows/i);
});

test("V0.7 Growth Intelligence supports Weekly/Monthly & never infers missing followers", () => {
  const weekly = V7.computeGrowthSeries(SAMPLE_ANALYTICS, { granularity: "weekly", brandId: "b1", brands: SAMPLE_BRANDS, clients: SAMPLE_CLIENTS });
  assert.equal(weekly.series.length, 3);
  assert.equal(weekly.netFollowerChange, 220);
  assert.equal(weekly.trendDirection, "Growing");
  assert.equal(weekly.platformGrowth.length, 2);

  const single = V7.computeGrowthSeries([SAMPLE_ANALYTICS[0]], { granularity: "daily" });
  assert.equal(single.netFollowerChange, null);
  assert.equal(single.trendDirection, "Insufficient Data");

  // Multi-brand Advanced Dashboard should sum per-brand follower growth, never mix Brand A and Brand B counts
  const multi = V7.computeAdvancedDashboard({
    clients: SAMPLE_CLIENTS,
    brands: SAMPLE_BRANDS,
    campaigns: SAMPLE_CAMPAIGNS,
    analytics: SAMPLE_ANALYTICS
  });
  assert.equal(multi.kpis.followerGrowth, 220);
});

test("V0.7 Content Performance Lab computes format, pillar, distribution & correlation note", () => {
  const lab = V7.analyzeContentPerformance({
    analytics: SAMPLE_ANALYTICS,
    posts: [],
    brands: SAMPLE_BRANDS,
    scorePostFn: Core.scorePost
  });
  assert.equal(lab.totalAnalyzed, 4);
  assert.ok(lab.formatComparison.length >= 2);
  assert.ok(lab.pillarComparison.length >= 1);
  assert.ok(lab.explanations.some((e) => /correlation only/i.test(e)));
});

test("V0.7 Anomaly Detection & OLS Linear Forecasting respect insufficient data & detect spikes", () => {
  const lowAnom = V7.detectAnomalies(SAMPLE_ANALYTICS.slice(0, 2));
  assert.equal(lowAnom.hasEnoughData, false);

  const spikeRows = [
    { date: "2026-12-01", reach: 1000, likes: 20, comments: 2, shares: 1, saves: 2 },
    { date: "2026-12-02", reach: 1050, likes: 22, comments: 2, shares: 1, saves: 2 },
    { date: "2026-12-03", reach: 980, likes: 19, comments: 2, shares: 1, saves: 2 },
    { date: "2026-12-04", reach: 1020, likes: 21, comments: 2, shares: 1, saves: 2 },
    { date: "2026-12-05", reach: 1010, likes: 20, comments: 2, shares: 1, saves: 2 },
    { date: "2026-12-06", reach: 9000, likes: 600, comments: 80, shares: 50, saves: 90 }
  ];
  const anom = V7.detectAnomalies(spikeRows);
  assert.equal(anom.hasEnoughData, true);
  assert.ok(anom.anomalies.some((a) => a.date === "2026-12-06" && a.direction === "spike"));

  const noFc = V7.forecastMetricTrend([{ period: "2026-12-01", engagement: 10 }]);
  assert.equal(noFc.canForecast, false);

  const fc = V7.forecastMetricTrend([
    { period: "2026-12-01", engagement: 100 },
    { period: "2026-12-02", engagement: 150 },
    { period: "2026-12-03", engagement: 200 },
    { period: "2026-12-04", engagement: 250 }
  ], { metric: "engagement", horizonPeriods: 2 });
  assert.equal(fc.canForecast, true);
  assert.equal(fc.slope, 50);
  assert.equal(fc.forecast[0].value, 300);
  assert.equal(fc.forecast[1].value, 350);
});

test("V0.7 CSV Import parses Spend/Conversions/Revenue & surfaces invalid rows explicitly", () => {
  const csv = [
    "Date,Platform,Post,Reach,Likes,Spend,Conversions,Revenue",
    "2026-12-25,Instagram Reels,Holiday Reel,5000,200,1000,5,6000",
    "bad-date,Instagram Reels,Bad Row,-10,5,0,0,0"
  ].join("\n");
  const parsed = Analytics.parseAnalyticsCsv(csv, null, []);
  assert.equal(parsed.validRows.length, 1);
  assert.equal(parsed.validRows[0].spend, 1000);
  assert.equal(parsed.validRows[0].conversions, 5);
  assert.equal(parsed.validRows[0].revenue, 6000);
  assert.equal(parsed.validRows[0].sourceType, "imported");
  assert.equal(parsed.invalidRows.length, 1);
  assert.equal(parsed.invalidRows[0].rowNum, 3);
});

test("V0.7 Data Quality Audit classifies sources and missing-value gaps", () => {
  const audit = V7.auditAnalyticsDataQuality(SAMPLE_ANALYTICS);
  assert.equal(audit.totalRows, 4);
  assert.equal(audit.sources.importedCount, 1);
  assert.equal(audit.sources.manualCount, 3);
  assert.equal(audit.gaps.invalidDates, 0);
  assert.equal(audit.latestDate, "2026-12-22");
});
