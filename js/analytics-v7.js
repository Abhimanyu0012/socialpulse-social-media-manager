(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.SocialPulseAnalyticsV7 = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  function n(v) {
    const num = Number(v);
    return Number.isFinite(num) && num >= 0 ? num : 0;
  }

  function optN(v) {
    if (v === undefined || v === null || v === "") return null;
    const num = Number(v);
    return Number.isFinite(num) && num >= 0 ? num : null;
  }

  function calcEng(r = {}) {
    return n(r.likes) + n(r.comments) + n(r.shares) + n(r.saves);
  }

  function classifySource(row = {}) {
    if (row.isDemo || /demo/i.test(row.source || "")) return "Estimated / Demo";
    if (row.sourceType === "imported" || /csv|import/i.test(row.source || "")) return "Imported";
    return "Manually Entered";
  }

  function shiftDate(dateStr, deltaDays) {
    const m = String(dateStr || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return "";
    const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]) + deltaDays);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  function getWeekBucket(dateStr = "") {
    const m = String(dateStr || "").match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return "Unknown";
    const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    if (isNaN(d.getTime())) return "Unknown";
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    const mon = new Date(d.getFullYear(), d.getMonth(), diff);
    return `${mon.getFullYear()}-${String(mon.getMonth() + 1).padStart(2, "0")}-${String(mon.getDate()).padStart(2, "0")}`;
  }

  function getMonthBucket(dateStr = "") {
    const m = String(dateStr || "").match(/^(\d{4}-\d{2})/);
    return m ? m[1] : "Unknown";
  }

  function pctDelta(cur, prev) {
    if (prev === null || prev === undefined || prev === 0) return null;
    return ((cur - prev) / prev) * 100;
  }

  /**
   * Phase 1: Advanced Analytics Dashboard with Comparison Periods
   */
  function computeAdvancedDashboard({
    clients = [],
    brands = [],
    campaigns = [],
    analytics = [],
    filters = {}
  } = {}) {
    const fClient = filters.clientId && filters.clientId !== "all" ? filters.clientId : "";
    const fBrand = filters.brandId && filters.brandId !== "all" ? filters.brandId : "";
    const fPlat = filters.platform && filters.platform !== "all" ? filters.platform : "";
    const fCamp = filters.campaignId && filters.campaignId !== "all" ? filters.campaignId : "";
    const dateFrom = filters.dateFrom || "";
    const dateTo = filters.dateTo || "";
    const comparePreset = filters.comparePreset || "auto";

    const scopedBrands = (brands || []).filter((b) => {
      if (fClient && b.clientId !== fClient) return false;
      if (fBrand && b.id !== fBrand) return false;
      return true;
    });
    const brandIds = new Set(scopedBrands.map((b) => b.id));

    const matchScope = (r) => {
      if (brandIds.size > 0 && !brandIds.has(r.brandId)) return false;
      if (fClient && brandIds.size === 0) return false;
      if (fBrand && r.brandId !== fBrand) return false;
      if (fPlat && r.platform !== fPlat) return false;
      if (fCamp && r.campaignId !== fCamp) return false;
      return true;
    };

    const scoped = (analytics || [])
      .filter((r) => {
        if (!matchScope(r)) return false;
        if (dateFrom && r.date < dateFrom) return false;
        if (dateTo && r.date > dateTo) return false;
        return true;
      })
      .sort((a, b) => String(a.date || "").localeCompare(String(b.date || "")));

    const summarize = (rows) => {
      let totalReach = 0;
      let totalImpressions = 0;
      let totalEngagement = 0;
      let totalClicks = 0;
      let totalConversions = 0;
      let totalSpend = 0;
      let totalRevenue = 0;
      let hasRevenue = false;
      const follByBrand = new Map();
      rows.forEach((r) => {
        totalReach += n(r.reach);
        totalImpressions += n(r.impressions);
        totalEngagement += calcEng(r);
        totalClicks += n(r.linkClicks);
        totalConversions += n(r.conversions);
        totalSpend += n(r.spend);
        if (optN(r.revenue) !== null) {
          hasRevenue = true;
          totalRevenue += n(r.revenue);
        }
        if (Number(r.followers) > 0) {
          const bKey = r.brandId || "_single";
          if (!follByBrand.has(bKey)) follByBrand.set(bKey, []);
          follByBrand.get(bKey).push({ date: r.date || "", val: Number(r.followers) });
        }
      });
      let followerGrowth = null;
      follByBrand.forEach((pts) => {
        if (pts.length >= 2) {
          pts.sort((a, b) => a.date.localeCompare(b.date));
          followerGrowth = (followerGrowth === null ? 0 : followerGrowth) + (pts[pts.length - 1].val - pts[0].val);
        }
      });
      const avgErByReach = totalReach > 0 ? (totalEngagement / totalReach) * 100 : 0;
      return {
        rowCount: rows.length,
        totalReach,
        totalImpressions,
        totalEngagement,
        avgErByReach,
        totalClicks,
        totalConversions,
        totalSpend,
        totalRevenue: hasRevenue ? totalRevenue : null,
        followerGrowth
      };
    };

    const kpis = summarize(scoped);

    // Trend series & platform breakdown
    const trendMap = new Map();
    const platMap = new Map();
    scoped.forEach((r) => {
      const dKey = r.date || "Unknown";
      const t = trendMap.get(dKey) || { date: dKey, reach: 0, impressions: 0, engagement: 0, clicks: 0, conversions: 0, spend: 0 };
      t.reach += n(r.reach);
      t.impressions += n(r.impressions);
      t.engagement += calcEng(r);
      t.clicks += n(r.linkClicks);
      t.conversions += n(r.conversions);
      t.spend += n(r.spend);
      trendMap.set(dKey, t);

      const pKey = r.platform || "Instagram Reels";
      const p = platMap.get(pKey) || { platform: pKey, count: 0, reach: 0, impressions: 0, engagement: 0, clicks: 0, conversions: 0 };
      p.count += 1;
      p.reach += n(r.reach);
      p.impressions += n(r.impressions);
      p.engagement += calcEng(r);
      p.clicks += n(r.linkClicks);
      p.conversions += n(r.conversions);
      platMap.set(pKey, p);
    });

    const trendSeries = Array.from(trendMap.values()).sort((a, b) => a.date.localeCompare(b.date));
    const platformBreakdown = Array.from(platMap.values())
      .map((p) => ({ ...p, erByReach: p.reach > 0 ? (p.engagement / p.reach) * 100 : 0 }))
      .sort((a, b) => b.engagement - a.engagement);

    // Comparison period calculation
    let previousPeriod = null;
    let prevFrom = "";
    let prevTo = "";
    if (comparePreset === "custom" && filters.prevFrom && filters.prevTo) {
      prevFrom = filters.prevFrom;
      prevTo = filters.prevTo;
    } else if (dateFrom && dateTo && dateFrom <= dateTo) {
      const presetDays = comparePreset === "prev7" ? 7 : comparePreset === "prev30" ? 30 : comparePreset === "prev90" ? 90 : null;
      const span = presetDays || Math.max(1, Math.round((new Date(dateTo) - new Date(dateFrom)) / 86400000) + 1);
      prevTo = shiftDate(dateFrom, -1);
      prevFrom = shiftDate(prevTo, -(span - 1));
    } else if (scoped.length > 0 && (comparePreset === "prev7" || comparePreset === "prev30" || comparePreset === "prev90")) {
      const span = comparePreset === "prev7" ? 7 : comparePreset === "prev30" ? 30 : 90;
      const maxD = scoped[scoped.length - 1].date;
      const minD = shiftDate(maxD, -(span - 1));
      prevTo = shiftDate(minD, -1);
      prevFrom = shiftDate(prevTo, -(span - 1));
    }

    if (prevFrom && prevTo && prevFrom <= prevTo) {
      const prevRows = (analytics || []).filter((r) => matchScope(r) && r.date >= prevFrom && r.date <= prevTo);
      if (prevRows.length > 0) {
        const pk = summarize(prevRows);
        previousPeriod = {
          available: true,
          range: `${prevFrom} to ${prevTo}`,
          kpis: pk,
          deltas: {
            reachPct: pctDelta(kpis.totalReach, pk.totalReach),
            impressionsPct: pctDelta(kpis.totalImpressions, pk.totalImpressions),
            engagementPct: pctDelta(kpis.totalEngagement, pk.totalEngagement),
            erDelta: kpis.avgErByReach - pk.avgErByReach,
            clicksPct: pctDelta(kpis.totalClicks, pk.totalClicks),
            conversionsPct: pctDelta(kpis.totalConversions, pk.totalConversions)
          }
        };
      } else {
        previousPeriod = {
          available: false,
          range: `${prevFrom} to ${prevTo}`,
          reason: "No analytics records exist in the comparison period."
        };
      }
    }

    return {
      kpis,
      trendSeries,
      platformBreakdown,
      previousPeriod,
      scopedRows: scoped
    };
  }

  /**
   * Phase 2: Cross-Client, Cross-Brand, Platform & Campaign Comparison
   */
  function compareEntities({
    clients = [],
    brands = [],
    campaigns = [],
    analytics = [],
    groupBy = "brand", // "client" | "brand" | "platform" | "campaign"
    dateFrom = "",
    dateTo = ""
  } = {}) {
    const scoped = (analytics || []).filter((r) => {
      if (dateFrom && r.date < dateFrom) return false;
      if (dateTo && r.date > dateTo) return false;
      return true;
    });

    const buckets = new Map();
    const ensure = (id, label, extra = {}) => {
      if (!buckets.has(id)) {
        buckets.set(id, {
          id, label, ...extra,
          rows: [], reach: 0, impressions: 0, engagement: 0, clicks: 0, conversions: 0, spend: 0,
          followersList: [], erByReach: 0, followerGrowth: null, comparable: false, missingFields: []
        });
      }
      return buckets.get(id);
    };

    if (groupBy === "client") {
      clients.forEach((c) => ensure(c.id, c.name, { isDemo: Boolean(c.isDemo) }));
    } else if (groupBy === "brand") {
      brands.forEach((b) => ensure(b.id, b.name, { isDemo: Boolean(b.isDemo) }));
    } else if (groupBy === "campaign") {
      campaigns.forEach((c) => ensure(c.id, c.name, { isDemo: Boolean(c.isDemo) }));
    }

    scoped.forEach((r) => {
      let key = "";
      let label = "";
      let extra = {};
      if (groupBy === "client") {
        const br = brands.find((b) => b.id === r.brandId);
        const cl = br ? clients.find((c) => c.id === br.clientId) : null;
        key = cl ? cl.id : "standalone";
        label = cl ? cl.name : "Standalone Brands";
        extra = { isDemo: Boolean(cl?.isDemo || br?.isDemo) };
      } else if (groupBy === "brand") {
        const br = brands.find((b) => b.id === r.brandId);
        key = r.brandId || "unknown";
        label = br ? br.name : "Unknown Brand";
        extra = { isDemo: Boolean(br?.isDemo) };
      } else if (groupBy === "platform") {
        key = r.platform || "Instagram Reels";
        label = key;
      } else {
        const cp = campaigns.find((c) => c.id === r.campaignId);
        key = r.campaignId || "unassigned";
        label = cp ? cp.name : "Unassigned";
      }
      const b = ensure(key, label, extra);
      b.rows.push(r);
      b.reach += n(r.reach);
      b.impressions += n(r.impressions);
      b.engagement += calcEng(r);
      b.clicks += n(r.linkClicks);
      b.conversions += n(r.conversions);
      b.spend += n(r.spend);
      if (Number(r.followers) > 0) {
        b.followersList.push({ date: r.date || "", val: Number(r.followers) });
      }
    });

    const list = Array.from(buckets.values()).map((b) => {
      b.erByReach = b.reach > 0 ? (b.engagement / b.reach) * 100 : 0;
      const sortedF = b.followersList.sort((x, y) => String(x.date).localeCompare(String(y.date)));
      b.followerGrowth = sortedF.length >= 2 ? sortedF[sortedF.length - 1].val - sortedF[0].val : null;
      b.comparable = b.rows.length >= 2 && b.reach > 0;

      const missing = [];
      if (b.rows.length > 0 && b.impressions === 0) missing.push("Impressions");
      if (b.rows.length > 0 && b.clicks === 0) missing.push("Clicks");
      if (b.rows.length > 0 && b.followerGrowth === null) missing.push("Follower Growth");
      b.missingFields = missing;

      b.comparabilityNote = b.rows.length === 0
        ? "No data in period"
        : b.rows.length < 2
          ? "Insufficient rows (<2) for direct ranking"
          : missing.length > 0
            ? `Incomplete: missing ${missing.join(", ")}`
            : "Comparable";
      return b;
    });

    return list.sort((a, b) => (b.comparable - a.comparable) || (b.erByReach - a.erByReach) || (b.engagement - a.engagement));
  }

  /**
   * Phase 3: Campaign ROI Intelligence (Zero-denominator safe)
   */
  function computeCampaignRoi(campaigns = [], analytics = [], { brandId = "", dateFrom = "", dateTo = "" } = {}) {
    const scopedCamps = (campaigns || []).filter((c) => !brandId || c.brandId === brandId);
    const scopedRows = (analytics || []).filter((r) => {
      if (brandId && r.brandId !== brandId) return false;
      if (dateFrom && r.date < dateFrom) return false;
      if (dateTo && r.date > dateTo) return false;
      return true;
    });

    return scopedCamps.map((c) => {
      const rows = scopedRows.filter((r) => r.campaignId === c.id);
      const budget = optN(c.budget);
      const spend = rows.reduce((s, r) => s + n(r.spend), 0);
      const impressions = rows.reduce((s, r) => s + n(r.impressions), 0);
      const reach = rows.reduce((s, r) => s + n(r.reach), 0);
      const clicks = rows.reduce((s, r) => s + n(r.linkClicks), 0);
      const conversions = rows.reduce((s, r) => s + n(r.conversions), 0);
      const revenue = rows.some((r) => optN(r.revenue) !== null)
        ? rows.reduce((s, r) => s + n(r.revenue), 0)
        : null;

      const ctr = impressions > 0 ? (clicks / impressions) * 100 : null;
      const cpc = clicks > 0 && spend > 0 ? spend / clicks : null;
      const conversionRate = clicks > 0 ? (conversions / clicks) * 100 : null;
      const cpa = conversions > 0 && spend > 0 ? spend / conversions : null;
      const roas = spend > 0 && revenue !== null ? revenue / spend : null;
      const budgetUtilization = budget && budget > 0 ? (spend / budget) * 100 : null;

      const sources = rows.map(classifySource);
      const dataSourceLabel = rows.length === 0
        ? "Planned Only"
        : sources.every((s) => s === "Estimated / Demo")
          ? "Estimated / Demo"
          : sources.includes("Imported")
            ? "Imported / Manual Mix"
            : "Manually Entered";

      return {
        id: c.id,
        name: c.name,
        brandId: c.brandId,
        objective: c.objective || "Awareness",
        status: c.status || "Active",
        isDemo: Boolean(c.isDemo),
        rowCount: rows.length,
        budget,
        spend,
        impressions,
        reach,
        clicks,
        conversions,
        revenue,
        ctr,
        cpc,
        conversionRate,
        cpa,
        roas,
        budgetUtilization,
        dataSourceLabel,
        dataStatus: rows.length === 0
          ? "Planned Only (No Spend/Delivery Rows)"
          : (spend === 0 ? "Organic / Unpaid Rows Only" : "Measured Spend & Delivery")
      };
    }).sort((a, b) => (b.roas || -1) - (a.roas || -1) || b.conversions - a.conversions || b.clicks - a.clicks);
  }

  /**
   * Phase 5: Growth Intelligence (Daily / Weekly / Monthly + Platform & Client breakdown)
   */
  function computeGrowthSeries(analytics = [], {
    granularity = "daily",
    brandId = "",
    clientId = "",
    platform = "all",
    dateFrom = "",
    dateTo = "",
    brands = [],
    clients = []
  } = {}) {
    const clientBrandIds = clientId && brands.length
      ? new Set(brands.filter((b) => b.clientId === clientId).map((b) => b.id))
      : null;

    const scoped = (analytics || []).filter((r) => {
      if (brandId && r.brandId !== brandId) return false;
      if (clientBrandIds && !clientBrandIds.has(r.brandId)) return false;
      if (platform && platform !== "all" && r.platform !== platform) return false;
      if (dateFrom && r.date < dateFrom) return false;
      if (dateTo && r.date > dateTo) return false;
      return true;
    }).sort((a, b) => String(a.date || "").localeCompare(String(b.date || "")));

    const map = new Map();
    scoped.forEach((r) => {
      const key = granularity === "monthly" ? getMonthBucket(r.date) : granularity === "weekly" ? getWeekBucket(r.date) : (r.date || "Unknown");
      const cur = map.get(key) || { period: key, reach: 0, impressions: 0, engagement: 0, clicks: 0, followers: null };
      cur.reach += n(r.reach);
      cur.impressions += n(r.impressions);
      cur.engagement += calcEng(r);
      cur.clicks += n(r.linkClicks);
      if (Number(r.followers) > 0) cur.followers = Number(r.followers);
      map.set(key, cur);
    });

    const series = Array.from(map.values()).sort((a, b) => a.period.localeCompare(b.period));
    const withFoll = series.filter((s) => s.followers !== null);
    const netFollowerChange = withFoll.length >= 2 ? withFoll[withFoll.length - 1].followers - withFoll[0].followers : null;
    const followerGrowthRate = withFoll.length >= 2 && withFoll[0].followers > 0
      ? ((withFoll[withFoll.length - 1].followers - withFoll[0].followers) / withFoll[0].followers) * 100
      : null;

    let engGrowthRate = null;
    if (series.length >= 2 && series[0].engagement > 0) {
      engGrowthRate = ((series[series.length - 1].engagement - series[0].engagement) / series[0].engagement) * 100;
    }

    const trendDirection = netFollowerChange === null
      ? "Insufficient Data"
      : netFollowerChange > 0
        ? "Growing"
        : netFollowerChange < 0
          ? "Declining"
          : "Flat";

    // Platform-wise follower growth
    const platMap = new Map();
    scoped.forEach((r) => {
      if (Number(r.followers) > 0) {
        const p = r.platform || "Instagram Reels";
        if (!platMap.has(p)) platMap.set(p, []);
        platMap.get(p).push({ date: r.date || "", val: Number(r.followers) });
      }
    });
    const platformGrowth = Array.from(platMap.entries()).map(([plat, pts]) => {
      pts.sort((a, b) => a.date.localeCompare(b.date));
      const net = pts.length >= 2 ? pts[pts.length - 1].val - pts[0].val : null;
      const pct = pts.length >= 2 && pts[0].val > 0 ? (net / pts[0].val) * 100 : null;
      return { platform: plat, snapshots: pts.length, latestFollowers: pts[pts.length - 1].val, netChange: net, growthPct: pct };
    });

    // Client-wise follower growth
    const clientMap = new Map();
    if (brands.length) {
      scoped.forEach((r) => {
        if (Number(r.followers) > 0) {
          const br = brands.find((b) => b.id === r.brandId);
          const cl = br ? clients.find((c) => c.id === br.clientId) : null;
          const key = cl ? cl.id : "standalone";
          const name = cl ? cl.name : "Standalone Brands";
          if (!clientMap.has(key)) clientMap.set(key, { clientId: key, clientName: name, pts: [] });
          clientMap.get(key).pts.push({ date: r.date || "", val: Number(r.followers) });
        }
      });
    }
    const clientGrowth = Array.from(clientMap.values()).map((c) => {
      c.pts.sort((a, b) => a.date.localeCompare(b.date));
      const net = c.pts.length >= 2 ? c.pts[c.pts.length - 1].val - c.pts[0].val : null;
      const pct = c.pts.length >= 2 && c.pts[0].val > 0 ? (net / c.pts[0].val) * 100 : null;
      return { clientId: c.clientId, clientName: c.clientName, snapshots: c.pts.length, latestFollowers: c.pts[c.pts.length - 1].val, netChange: net, growthPct: pct };
    });

    const explanation = series.length < 2
      ? "Need at least 2 time buckets to calculate period-over-period growth trends."
      : `Tracked ${series.length} ${granularity} bucket(s). ${netFollowerChange !== null ? `Net follower change: ${netFollowerChange >= 0 ? "+" : ""}${netFollowerChange}.` : "Follower count missing in >= 2 buckets (never inferred)."}`;

    return {
      granularity,
      series,
      netFollowerChange,
      followerGrowthRate,
      engGrowthRate,
      trendDirection,
      platformGrowth,
      clientGrowth,
      explanation
    };
  }

  /**
   * Phase 4: Content Performance Lab (with Pillars, Distribution, Consistency & Correlation Notes)
   */
  function analyzeContentPerformance({
    analytics = [],
    posts = [],
    brands = [],
    scorePostFn = null,
    filters = {}
  } = {}) {
    const fClient = filters.clientId && filters.clientId !== "all" ? filters.clientId : "";
    const fBrand = filters.brandId && filters.brandId !== "all" ? filters.brandId : "";
    const fPlat = filters.platform && filters.platform !== "all" ? filters.platform : "";
    const fCamp = filters.campaignId && filters.campaignId !== "all" ? filters.campaignId : "";
    const fFmt = filters.format && filters.format !== "all" ? filters.format : "";
    const dFrom = filters.dateFrom || "";
    const dTo = filters.dateTo || "";

    const clientBrandIds = fClient
      ? new Set(brands.filter((b) => b.clientId === fClient).map((b) => b.id))
      : null;

    const rows = (analytics || []).filter((r) => {
      if (clientBrandIds && !clientBrandIds.has(r.brandId)) return false;
      if (fBrand && r.brandId !== fBrand) return false;
      if (fPlat && r.platform !== fPlat) return false;
      if (fCamp && r.campaignId !== fCamp) return false;
      if (fFmt && r.format !== fFmt) return false;
      if (dFrom && r.date < dFrom) return false;
      if (dTo && r.date > dTo) return false;
      return true;
    });

    const enriched = rows.map((r) => {
      const reach = n(r.reach);
      const impr = n(r.impressions);
      const eng = calcEng(r);
      const er = reach > 0 ? (eng / reach) * 100 : 0;
      const matchedPost = posts.find((p) => p.brandId === r.brandId && (p.title === r.postTitle || (r.postId && p.id === r.postId)));
      const br = brands.find((b) => b.id === r.brandId) || null;
      const caption = matchedPost ? ((matchedPost.captions && matchedPost.captions[0]) || matchedPost.caption || "") : "";
      const pillar = r.pillar || matchedPost?.pillar || (br?.contentPillars?.[0] ? `${br.contentPillars[0]} (Brand Default)` : "Unassigned");
      const quality = matchedPost && scorePostFn
        ? scorePostFn({ title: matchedPost.title, caption, hashtags: matchedPost.hashtags || "", cta: matchedPost.cta || "", platform: matchedPost.platform || r.platform, format: matchedPost.format || r.format, brand: br })
        : null;
      const hookScore = quality ? (quality.categories.find((c) => c.key === "hook")?.score || 0) : null;
      return {
        title: r.postTitle || r.format || r.date,
        platform: r.platform || "Instagram Reels",
        format: r.format || "Reel",
        pillar,
        date: r.date,
        reach,
        impressions: impr,
        engagement: eng,
        erByReach: er,
        clicks: n(r.linkClicks),
        captionLen: caption ? caption.length : null,
        hasCta: matchedPost ? Boolean((matchedPost.cta || "").trim()) : null,
        hashtagCount: matchedPost && matchedPost.hashtags ? String(matchedPost.hashtags).trim().split(/\s+/).filter(Boolean).length : null,
        hookScore,
        qualityScore: quality ? quality.score : null,
        sourceLabel: classifySource(r)
      };
    });

    const byEr = [...enriched].sort((a, b) => b.erByReach - a.erByReach || b.engagement - a.engagement);

    const groupStats = (items, keyFn, keyName) => {
      const m = new Map();
      items.forEach((e) => {
        const k = keyFn(e);
        const cur = m.get(k) || { [keyName]: k, count: 0, reach: 0, engagement: 0, clicks: 0, avgEr: 0 };
        cur.count += 1;
        cur.reach += e.reach;
        cur.engagement += e.engagement;
        cur.clicks += e.clicks;
        m.set(k, cur);
      });
      return Array.from(m.values())
        .map((g) => ({ ...g, avgEr: g.reach > 0 ? (g.engagement / g.reach) * 100 : 0 }))
        .sort((a, b) => b.avgEr - a.avgEr);
    };

    const formatComparison = groupStats(enriched, (e) => e.format, "format");
    const pillarComparison = groupStats(enriched, (e) => e.pillar, "pillar");
    const platformComparison = groupStats(enriched, (e) => e.platform, "platform");

    // Engagement distribution buckets
    const distribution = {
      low: enriched.filter((e) => e.erByReach < 1).length,
      moderate: enriched.filter((e) => e.erByReach >= 1 && e.erByReach < 3).length,
      high: enriched.filter((e) => e.erByReach >= 3 && e.erByReach < 6).length,
      standout: enriched.filter((e) => e.erByReach >= 6).length
    };

    // Consistency analysis
    const dated = enriched.map((e) => e.date).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)).sort();
    let consistency = { totalEntries: enriched.length, activeDays: 0, spanDays: 0, entriesPerWeek: 0 };
    if (dated.length > 0) {
      const uniq = new Set(dated);
      const span = Math.max(1, Math.round((new Date(dated[dated.length - 1]) - new Date(dated[0])) / 86400000) + 1);
      consistency = {
        totalEntries: enriched.length,
        activeDays: uniq.size,
        spanDays: span,
        entriesPerWeek: Number(((enriched.length / span) * 7).toFixed(2))
      };
    }

    // Correlation-vs-causation explanations
    const explanations = [];
    if (formatComparison.length >= 2) {
      const best = formatComparison[0];
      const overallReach = enriched.reduce((s, e) => s + e.reach, 0);
      const overallEng = enriched.reduce((s, e) => s + e.engagement, 0);
      const overallEr = overallReach > 0 ? (overallEng / overallReach) * 100 : 0;
      explanations.push(
        `Observation (correlation only, not causation): "${best.format}" posts averaged ${best.avgEr.toFixed(2)}% ER across ${best.count} entry(s) vs ${overallEr.toFixed(2)}% overall average.`
      );
    }
    const ctaWith = enriched.filter((e) => e.hasCta === true);
    const ctaWithout = enriched.filter((e) => e.hasCta === false);
    if (ctaWith.length > 0 && ctaWithout.length > 0) {
      const avgWith = ctaWith.reduce((s, e) => s + e.erByReach, 0) / ctaWith.length;
      const avgWithout = ctaWithout.reduce((s, e) => s + e.erByReach, 0) / ctaWithout.length;
      explanations.push(
        `Observation (correlation only): Linked posts with an explicit CTA averaged ${avgWith.toFixed(2)}% ER (n=${ctaWith.length}) vs ${avgWithout.toFixed(2)}% without CTA (n=${ctaWithout.length}).`
      );
    }

    const hookPairs = enriched.filter((e) => e.hookScore !== null);
    const ctaRows = enriched.filter((e) => e.hasCta !== null);

    return {
      totalAnalyzed: enriched.length,
      topPosts: byEr.slice(0, 5),
      lowestPosts: [...byEr].reverse().slice(0, 5),
      formatComparison,
      pillarComparison,
      platformComparison,
      distribution,
      consistency,
      explanations,
      hookCorrelationCount: hookPairs.length,
      ctaAvailableCount: ctaRows.length
    };
  }

  /**
   * Phase 7: Statistical Anomaly Detection (Mean + StdDev Z-score)
   */
  function detectAnomalies(analytics = [], { brandId = "", platform = "all", campaignId = "", dateFrom = "", dateTo = "", zThreshold = 1.75 } = {}) {
    const scoped = (analytics || [])
      .filter((r) => {
        if (brandId && r.brandId !== brandId) return false;
        if (platform && platform !== "all" && r.platform !== platform) return false;
        if (campaignId && campaignId !== "all" && r.campaignId !== campaignId) return false;
        if (dateFrom && r.date < dateFrom) return false;
        if (dateTo && r.date > dateTo) return false;
        return true;
      })
      .sort((a, b) => String(a.date || "").localeCompare(String(b.date || "")));

    if (scoped.length < 4) {
      return {
        hasEnoughData: false,
        reason: `Need at least 4 analytics entries to detect statistical anomalies (currently ${scoped.length}).`,
        anomalies: []
      };
    }

    const metrics = [
      { key: "engagement", label: "Engagement", getter: (r) => calcEng(r) },
      { key: "linkClicks", label: "Link Clicks", getter: (r) => n(r.linkClicks) },
      { key: "spend", label: "Ad Spend", getter: (r) => n(r.spend) }
    ];

    const anomalies = [];
    metrics.forEach((m) => {
      const vals = scoped.map((r) => ({ row: r, val: m.getter(r) }));
      const nonZeroCount = vals.filter((v) => v.val > 0).length;
      if (nonZeroCount < 3) return;
      const mean = vals.reduce((s, v) => s + v.val, 0) / vals.length;
      const variance = vals.reduce((s, v) => s + Math.pow(v.val - mean, 2), 0) / vals.length;
      const std = Math.sqrt(variance);
      if (std <= 0) return;

      vals.forEach(({ row, val }) => {
        const z = (val - mean) / std;
        if (Math.abs(z) >= zThreshold) {
          const devPct = mean > 0 ? ((val - mean) / mean) * 100 : 0;
          anomalies.push({
            date: row.date || "Unknown",
            platform: row.platform || "",
            postTitle: row.postTitle || "",
            metric: m.key,
            label: m.label,
            value: val,
            baselineMean: Number(mean.toFixed(2)),
            deviationPct: Number(devPct.toFixed(1)),
            zScore: Number(z.toFixed(2)),
            direction: z > 0 ? "spike" : "drop",
            severity: Math.abs(z) >= 2.25 ? "High" : "Moderate",
            explanation: `${m.label} on ${row.date || "entry"} (${val.toLocaleString("en-IN")}) was ${Math.abs(devPct).toFixed(0)}% ${z > 0 ? "above" : "below"} the baseline mean of ${mean.toFixed(1)} (z=${z.toFixed(2)}).`
          });
        }
      });
    });

    // Follower step jumps
    const follRows = scoped.filter((r) => Number(r.followers) > 0);
    if (follRows.length >= 4) {
      const deltas = [];
      for (let i = 1; i < follRows.length; i++) {
        deltas.push({
          row: follRows[i],
          val: Number(follRows[i].followers) - Number(follRows[i - 1].followers)
        });
      }
      const meanD = deltas.reduce((s, d) => s + d.val, 0) / deltas.length;
      const stdD = Math.sqrt(deltas.reduce((s, d) => s + Math.pow(d.val - meanD, 2), 0) / deltas.length);
      if (stdD > 0) {
        deltas.forEach(({ row, val }) => {
          const z = (val - meanD) / stdD;
          if (Math.abs(z) >= zThreshold) {
            anomalies.push({
              date: row.date || "Unknown",
              platform: row.platform || "",
              postTitle: row.postTitle || "",
              metric: "followerDelta",
              label: "Follower Change",
              value: val,
              baselineMean: Number(meanD.toFixed(1)),
              deviationPct: meanD !== 0 ? Number((((val - meanD) / Math.abs(meanD)) * 100).toFixed(1)) : 0,
              zScore: Number(z.toFixed(2)),
              direction: z > 0 ? "spike" : "drop",
              severity: Math.abs(z) >= 2.25 ? "High" : "Moderate",
              explanation: `Net follower shift (${val >= 0 ? "+" : ""}${val}) on ${row.date} deviated sharply from average step change (${meanD.toFixed(1)}).`
            });
          }
        });
      }
    }

    anomalies.sort((a, b) => Math.abs(b.zScore) - Math.abs(a.zScore));

    return {
      hasEnoughData: true,
      analyzedRows: scoped.length,
      anomalies
    };
  }

  /**
   * Phase 7: Transparent Linear Trend Forecasting (OLS Regression)
   */
  function forecastMetricTrend(series = [], { metric = "engagement", horizonPeriods = 3 } = {}) {
    const clean = (series || []).map((pt, idx) => ({
      x: idx,
      label: pt.period || pt.date || `P${idx + 1}`,
      value: n(pt[metric])
    }));

    if (clean.length < 4) {
      return {
        canForecast: false,
        metric,
        reason: `Insufficient historical data (${clean.length} periods). At least 4 time periods are required for a linear trend projection.`,
        methodology: "Ordinary Least Squares (OLS) linear trend regression",
        historical: clean,
        forecast: []
      };
    }

    const len = clean.length;
    const sumX = clean.reduce((s, p) => s + p.x, 0);
    const sumY = clean.reduce((s, p) => s + p.value, 0);
    const meanX = sumX / len;
    const meanY = sumY / len;

    let num = 0;
    let den = 0;
    clean.forEach((p) => {
      num += (p.x - meanX) * (p.value - meanY);
      den += Math.pow(p.x - meanX, 2);
    });

    const slope = den > 0 ? num / den : 0;
    const intercept = meanY - slope * meanX;

    let ssTot = 0;
    let ssRes = 0;
    clean.forEach((p) => {
      const pred = intercept + slope * p.x;
      ssTot += Math.pow(p.value - meanY, 2);
      ssRes += Math.pow(p.value - pred, 2);
    });
    const rSquared = ssTot > 0 ? Math.max(0, 1 - ssRes / ssTot) : 0;

    const forecast = [];
    for (let h = 1; h <= horizonPeriods; h++) {
      const x = len - 1 + h;
      const projected = Math.max(0, Math.round(intercept + slope * x));
      forecast.push({
        x,
        label: `+${h} Period`,
        value: projected,
        isForecast: true
      });
    }

    const confidenceLabel = rSquared >= 0.6 ? "Moderate Linear Fit" : "Low Linear Fit (High Variance)";

    return {
      canForecast: true,
      metric,
      slope: Number(slope.toFixed(2)),
      rSquared: Number(rSquared.toFixed(2)),
      confidenceLabel,
      methodology: "Ordinary Least Squares (OLS) linear trend on historical buckets. Assumes linear continuation; does not model seasonality, ad spend changes, or platform algorithm shifts.",
      historical: clean.map((p) => ({ ...p, isForecast: false })),
      forecast
    };
  }

  /**
   * Phase 8: Data Quality & Transparency Audit
   */
  function auditAnalyticsDataQuality(analytics = []) {
    let manualCount = 0;
    let importedCount = 0;
    let demoCount = 0;
    let missingReach = 0;
    let missingClicks = 0;
    let missingFollowers = 0;
    let invalidDates = 0;
    const seenKeys = new Set();
    let duplicateCount = 0;
    let latestDate = "";

    (analytics || []).forEach((r) => {
      const cls = classifySource(r);
      if (cls === "Estimated / Demo") demoCount++;
      else if (cls === "Imported") importedCount++;
      else manualCount++;

      if (!r.reach || Number(r.reach) <= 0) missingReach++;
      if (r.linkClicks === undefined || r.linkClicks === null || r.linkClicks === "") missingClicks++;
      if (!r.followers || Number(r.followers) <= 0) missingFollowers++;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(String(r.date || ""))) invalidDates++;
      else if (!latestDate || r.date > latestDate) latestDate = r.date;

      const key = `${r.brandId}|${r.date}|${r.platform}|${r.postTitle || ""}`;
      if (seenKeys.has(key)) duplicateCount++;
      else seenKeys.add(key);
    });

    return {
      totalRows: (analytics || []).length,
      sources: { manualCount, importedCount, demoCount },
      gaps: { missingReach, missingClicks, missingFollowers, invalidDates, duplicateCount },
      latestDate: latestDate || "None"
    };
  }

  return {
    classifySource,
    computeAdvancedDashboard,
    compareEntities,
    computeCampaignRoi,
    computeGrowthSeries,
    analyzeContentPerformance,
    detectAnomalies,
    forecastMetricTrend,
    auditAnalyticsDataQuality
  };
});
