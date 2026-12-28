(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.SocialPulseAnalytics = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  function n(v) {
    const num = Number(v);
    return Number.isFinite(num) && num >= 0 ? num : 0;
  }

  function calcEngagement(row = {}) {
    return n(row.likes) + n(row.comments) + n(row.shares) + n(row.saves);
  }

  function calcErByReach(engagement, reach) {
    return reach > 0 ? (engagement / reach) * 100 : 0;
  }

  function calcErByFollowers(engagement, followers) {
    return followers > 0 ? (engagement / followers) * 100 : 0;
  }

  function calcFollowerGrowth(rows = []) {
    const withFoll = [...rows]
      .filter((r) => Number.isFinite(Number(r.followers)) && Number(r.followers) > 0)
      .sort((a, b) => String(a.date || "").localeCompare(String(b.date || "")));
    if (withFoll.length < 2) return 0;
    return Number(withFoll[withFoll.length - 1].followers) - Number(withFoll[0].followers);
  }

  function calcPublishingConsistency(publishedPosts, plannedPosts) {
    return plannedPosts > 0 ? Math.min(100, (publishedPosts / plannedPosts) * 100) : 0;
  }

  function computeAnalyticsDashboard(analyticsRows = [], posts = [], campaigns = [], filters = {}) {
    const brandId = filters.brandId || "";
    const platform = filters.platform && filters.platform !== "all" ? filters.platform : null;
    const campaignId = filters.campaignId && filters.campaignId !== "all" ? filters.campaignId : null;
    const dateFrom = filters.dateFrom || "";
    const dateTo = filters.dateTo || "";

    const scopedPosts = (posts || []).filter((p) => {
      if (brandId && p.brandId !== brandId) return false;
      if (platform && p.platform !== platform) return false;
      if (campaignId && p.campaignId !== campaignId) return false;
      const pDate = p.scheduledDate || "";
      if (dateFrom && pDate && pDate < dateFrom) return false;
      if (dateTo && pDate && pDate > dateTo) return false;
      return true;
    });

    const scopedRows = (analyticsRows || []).filter((r) => {
      if (brandId && r.brandId !== brandId) return false;
      if (platform && r.platform !== platform) return false;
      if (campaignId && r.campaignId !== campaignId) return false;
      if (dateFrom && r.date < dateFrom) return false;
      if (dateTo && r.date > dateTo) return false;
      return true;
    });

    const plannedPosts = scopedPosts.length;
    const publishedPosts = scopedPosts.filter((p) => p.status === "Published").length;
    const drafts = scopedPosts.filter((p) => p.status === "Draft").length;
    const pendingApprovals = scopedPosts.filter((p) => p.status === "In Review" || p.status === "Changes Requested").length;

    let totalReach = 0;
    let totalImpressions = 0;
    let totalEngagement = 0;
    let latestFollowers = 0;

    const sortedRows = [...scopedRows].sort((a, b) => String(a.date || "").localeCompare(String(b.date || "")));
    const trendMap = new Map();
    const platMap = new Map();
    const fmtMap = new Map();
    const campMap = new Map();

    sortedRows.forEach((r) => {
      const reach = n(r.reach);
      const impr = n(r.impressions);
      const eng = calcEngagement(r);
      const foll = n(r.followers);
      totalReach += reach;
      totalImpressions += impr;
      totalEngagement += eng;
      if (foll > 0) latestFollowers = foll;

      const dKey = r.date || "Unknown";
      const tCur = trendMap.get(dKey) || { date: dKey, reach: 0, engagement: 0, followers: 0 };
      tCur.reach += reach;
      tCur.engagement += eng;
      if (foll > 0) tCur.followers = foll;
      trendMap.set(dKey, tCur);

      const pKey = r.platform || "Instagram Reels";
      const pCur = platMap.get(pKey) || { label: pKey, reach: 0, engagement: 0, count: 0 };
      pCur.reach += reach;
      pCur.engagement += eng;
      pCur.count += 1;
      platMap.set(pKey, pCur);

      const fKey = r.format || "Reel";
      const fCur = fmtMap.get(fKey) || { label: fKey, reach: 0, engagement: 0, count: 0 };
      fCur.reach += reach;
      fCur.engagement += eng;
      fCur.count += 1;
      fmtMap.set(fKey, fCur);

      if (r.campaignId) {
        const cCur = campMap.get(r.campaignId) || { id: r.campaignId, reach: 0, engagement: 0 };
        cCur.reach += reach;
        cCur.engagement += eng;
        campMap.set(r.campaignId, cCur);
      }
    });

    const followerGrowth = calcFollowerGrowth(sortedRows);
    const avgErByReach = calcErByReach(totalEngagement, totalReach);
    const avgErByFollowers = calcErByFollowers(totalEngagement, latestFollowers);
    const publishingConsistency = calcPublishingConsistency(publishedPosts, plannedPosts);

    const finalizeGroup = (arr) => arr.map((g) => ({
      ...g,
      erByReach: calcErByReach(g.engagement, g.reach)
    }));

    const topPosts = sortedRows
      .map((r) => ({
        title: r.postTitle || `${r.platform || "Social"} (${r.date})`,
        date: r.date,
        platform: r.platform || "—",
        reach: n(r.reach),
        engagement: calcEngagement(r),
        erByReach: calcErByReach(calcEngagement(r), n(r.reach)),
        source: r.source || "Manual"
      }))
      .sort((a, b) => b.engagement - a.engagement)
      .slice(0, 5);

    const campaignComparison = (campaigns || [])
      .filter((c) => !brandId || c.brandId === brandId)
      .map((c) => {
        const hit = campMap.get(c.id) || { reach: 0, engagement: 0 };
        return {
          name: c.name,
          objective: c.objective || c.goal || "Awareness",
          reach: hit.reach,
          engagement: hit.engagement,
          erByReach: calcErByReach(hit.engagement, hit.reach)
        };
      });

    return {
      kpis: {
        plannedPosts,
        publishedPosts,
        drafts,
        pendingApprovals,
        totalReach,
        totalImpressions,
        totalEngagement,
        latestFollowers,
        followerGrowth,
        avgErByReach,
        avgErByFollowers,
        publishingConsistency
      },
      trends: Array.from(trendMap.values()),
      platformBreakdown: finalizeGroup(Array.from(platMap.values())),
      formatBreakdown: finalizeGroup(Array.from(fmtMap.values())),
      topPosts,
      campaignComparison
    };
  }

  function splitCsvLine(line) {
    const out = [];
    let cur = "";
    let inQ = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQ && line[i + 1] === '"') { cur += '"'; i++; }
        else inQ = !inQ;
      } else if (ch === "," && !inQ) {
        out.push(cur.trim());
        cur = "";
      } else {
        cur += ch;
      }
    }
    out.push(cur.trim());
    return out;
  }

  function parseAnalyticsCsv(csvText, columnMap = null, existingRows = []) {
    const text = (csvText || "").trim();
    if (!text) return { headers: [], validRows: [], invalidRows: [], duplicates: [], error: "CSV is empty." };

    const lines = text.split(/\r?\n/).filter((l) => l.trim() !== "");
    if (lines.length < 2) return { headers: [], validRows: [], invalidRows: [], duplicates: [], error: "CSV needs a header row and at least one data row." };

    const headers = splitCsvLine(lines[0]);
    const lower = headers.map((h) => h.toLowerCase());
    const findIdx = (keys) => lower.findIndex((h) => keys.some((k) => h.includes(k)));

    const map = columnMap || {
      date: findIdx(["date", "day"]),
      platform: findIdx(["platform", "channel"]),
      reach: findIdx(["reach"]),
      impressions: findIdx(["impr"]),
      likes: findIdx(["like"]),
      comments: findIdx(["comment"]),
      shares: findIdx(["share"]),
      saves: findIdx(["save"]),
      followers: findIdx(["follower"]),
      linkClicks: findIdx(["click"]),
      videoViews: findIdx(["view"]),
      spend: findIdx(["spend", "cost", "budget"]),
      conversions: findIdx(["conv", "lead", "purchase"]),
      revenue: findIdx(["rev", "sales", "value"]),
      pillar: findIdx(["pillar", "theme"]),
      postTitle: findIdx(["title", "post"]),
      format: findIdx(["format", "type"])
    };

    if (map.date === -1 || map.reach === -1) {
      return { headers, validRows: [], invalidRows: [], duplicates: [], error: "Required columns missing: map at least Date and Reach." };
    }

    const existingKeys = new Set(
      (existingRows || []).map((r) => `${r.date}|${r.platform || ""}|${r.postTitle || ""}`)
    );

    const validRows = [];
    const invalidRows = [];
    const duplicates = [];

    for (let i = 1; i < lines.length; i++) {
      const cols = splitCsvLine(lines[i]);
      const date = (cols[map.date] || "").trim();
      const reachRaw = cols[map.reach];
      const reachNum = Number(String(reachRaw || "").replace(/,/g, ""));

      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(reachNum) || reachNum < 0) {
        invalidRows.push({ rowNum: i + 1, reason: "Invalid YYYY-MM-DD date or negative/non-numeric reach" });
        continue;
      }

      const row = {
        date,
        platform: map.platform >= 0 && cols[map.platform] ? cols[map.platform] : "Instagram Reels",
        format: map.format >= 0 && cols[map.format] ? cols[map.format] : "Reel",
        postTitle: map.postTitle >= 0 ? (cols[map.postTitle] || "") : "",
        reach: reachNum,
        impressions: map.impressions >= 0 ? n(String(cols[map.impressions] || "").replace(/,/g, "")) : 0,
        likes: map.likes >= 0 ? n(cols[map.likes]) : 0,
        comments: map.comments >= 0 ? n(cols[map.comments]) : 0,
        shares: map.shares >= 0 ? n(cols[map.shares]) : 0,
        saves: map.saves >= 0 ? n(cols[map.saves]) : 0,
        followers: map.followers >= 0 ? n(String(cols[map.followers] || "").replace(/,/g, "")) : 0,
        linkClicks: map.linkClicks >= 0 ? n(cols[map.linkClicks]) : 0,
        videoViews: map.videoViews >= 0 ? n(cols[map.videoViews]) : 0,
        spend: map.spend >= 0 ? n(String(cols[map.spend] || "").replace(/,/g, "")) : 0,
        conversions: map.conversions >= 0 ? n(cols[map.conversions]) : 0,
        revenue: map.revenue >= 0 && cols[map.revenue] !== "" ? n(String(cols[map.revenue] || "").replace(/,/g, "")) : undefined,
        pillar: map.pillar >= 0 ? (cols[map.pillar] || "") : "",
        sourceType: "imported",
        source: "CSV Import"
      };

      const dupKey = `${row.date}|${row.platform}|${row.postTitle}`;
      if (existingKeys.has(dupKey)) {
        duplicates.push(row);
      } else {
        existingKeys.add(dupKey);
        validRows.push(row);
      }
    }

    return { headers, map, validRows, invalidRows, duplicates, error: null };
  }

  function buildReportModel(brand, dash, filters = {}, sources = []) {
    const k = dash.kpis;
    const recs = [];
    if (k.publishingConsistency < 70 && k.plannedPosts > 0) {
      recs.push(`Publishing consistency is ${k.publishingConsistency.toFixed(0)}% (${k.publishedPosts}/${k.plannedPosts}). Clear "In Review" drafts in Approvals.`);
    }
    if (k.avgErByReach < 2.5 && k.totalReach > 0) {
      recs.push(`Average ER by Reach is ${k.avgErByReach.toFixed(2)}%. Test stronger 3-second hooks and save-worthy carousels.`);
    }
    if (recs.length === 0) {
      recs.push("Maintain current publishing cadence and continue logging weekly platform snapshots.");
    }

    return {
      brandName: brand?.name || "Workspace",
      brandHandle: brand?.handle || "",
      reportingPeriod: `${filters.dateFrom || "Start"} to ${filters.dateTo || "Present"}`,
      kpis: k,
      platformBreakdown: dash.platformBreakdown,
      topPosts: dash.topPosts,
      recommendations: recs,
      disclosure: `Data Sources: ${sources.length ? sources.join(", ") : "Local IndexedDB entries"}. Demo records are simulated for planning.`
    };
  }

  function exportAnalyticsCsv(rows = []) {
    const headers = ["Date", "Platform", "Format", "Post_Title", "Reach", "Impressions", "Likes", "Comments", "Shares", "Saves", "Total_Engagement", "ER_by_Reach_Pct", "Followers", "Source"];
    const lines = rows.map((r) => {
      const eng = calcEngagement(r);
      const er = calcErByReach(eng, n(r.reach)).toFixed(2);
      return [
        r.date, `"${r.platform || ""}"`, `"${r.format || ""}"`, `"${(r.postTitle || "").replace(/"/g, '""')}"`,
        n(r.reach), n(r.impressions), n(r.likes), n(r.comments), n(r.shares), n(r.saves),
        eng, er, n(r.followers), `"${r.source || "Manual"}"`
      ].join(",");
    });
    return [headers.join(","), ...lines].join("\n");
  }

  const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const TIME_WINDOWS = [
    { key: "morning", label: "Morning (06–11)", short: "06–11", defaultSlot: "09:00" },
    { key: "midday", label: "Midday (11–15)", short: "11–15", defaultSlot: "13:00" },
    { key: "evening", label: "Evening (15–20)", short: "15–20", defaultSlot: "18:30" },
    { key: "night", label: "Night (20–24)", short: "20–24", defaultSlot: "21:00" }
  ];

  function parseHourFromRow(row = {}) {
    if (Number.isFinite(Number(row.hour)) && row.hour !== "" && row.hour !== null) {
      const h = Math.floor(Number(row.hour));
      return h >= 0 && h <= 23 ? h : null;
    }
    const rawTime = String(row.postedTime || row.time || "").trim();
    const m = rawTime.match(/^(\d{1,2}):(\d{2})/);
    if (m) {
      const h = Number(m[1]);
      return h >= 0 && h <= 23 ? h : null;
    }
    const dt = String(row.date || "").match(/T(\d{2}):\d{2}/);
    if (dt) {
      const h = Number(dt[1]);
      return h >= 0 && h <= 23 ? h : null;
    }
    return null;
  }

  function getTimeWindowKey(hour) {
    if (hour === null) return null;
    if (hour >= 6 && hour < 11) return "morning";
    if (hour >= 11 && hour < 15) return "midday";
    if (hour >= 15 && hour < 20) return "evening";
    return "night";
  }

  function getWeekdayLabel(dateStr = "") {
    const m = String(dateStr || "").match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return null;
    const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    if (isNaN(d.getTime())) return null;
    const jsDay = d.getDay(); // 0=Sun..6=Sat
    return WEEKDAYS[jsDay === 0 ? 6 : jsDay - 1];
  }

  /**
   * Deterministic Best-Time-to-Post Analysis from stored/imported analytics rows.
   * Never fabricates performance when timestamps or rows are missing.
   */
  function analyzeBestTimeToPost(analyticsRows = [], { brandId = "", platform = "all" } = {}) {
    const scoped = (analyticsRows || []).filter((r) => {
      if (brandId && r.brandId !== brandId) return false;
      if (platform && platform !== "all" && r.platform !== platform) return false;
      return true;
    });

    const weekdayMap = new Map(WEEKDAYS.map((d) => [d, { day: d, count: 0, reach: 0, engagement: 0, avgEngagement: 0, avgEr: 0 }]));
    const windowMap = new Map(TIME_WINDOWS.map((w) => [w.key, { ...w, count: 0, reach: 0, engagement: 0, avgEngagement: 0, avgEr: 0 }]));
    const heatmap = [];
    const cellMap = new Map();
    WEEKDAYS.forEach((day) => {
      TIME_WINDOWS.forEach((win) => {
        const cell = { day, windowKey: win.key, windowLabel: win.label, defaultSlot: win.defaultSlot, count: 0, reach: 0, engagement: 0, avgEngagement: 0, avgEr: 0 };
        heatmap.push(cell);
        cellMap.set(`${day}_${win.key}`, cell);
      });
    });

    let datedCount = 0;
    let timestampedCount = 0;

    scoped.forEach((r) => {
      const reach = n(r.reach);
      const eng = calcEngagement(r);
      const day = getWeekdayLabel(r.date);
      const hour = parseHourFromRow(r);
      const wKey = getTimeWindowKey(hour);

      if (day) {
        datedCount += 1;
        const wd = weekdayMap.get(day);
        wd.count += 1;
        wd.reach += reach;
        wd.engagement += eng;
      }
      if (wKey) {
        timestampedCount += 1;
        const wm = windowMap.get(wKey);
        wm.count += 1;
        wm.reach += reach;
        wm.engagement += eng;
      }
      if (day && wKey) {
        const c = cellMap.get(`${day}_${wKey}`);
        c.count += 1;
        c.reach += reach;
        c.engagement += eng;
      }
    });

    weekdayMap.forEach((wd) => {
      wd.avgEngagement = wd.count > 0 ? wd.engagement / wd.count : 0;
      wd.avgEr = calcErByReach(wd.engagement, wd.reach);
    });
    windowMap.forEach((wm) => {
      wm.avgEngagement = wm.count > 0 ? wm.engagement / wm.count : 0;
      wm.avgEr = calcErByReach(wm.engagement, wm.reach);
    });
    heatmap.forEach((c) => {
      c.avgEngagement = c.count > 0 ? c.engagement / c.count : 0;
      c.avgEr = calcErByReach(c.engagement, c.reach);
    });

    const weekdayStats = Array.from(weekdayMap.values());
    const windowStats = Array.from(windowMap.values());
    const topSlots = heatmap
      .filter((c) => c.count > 0)
      .sort((a, b) => b.avgEr - a.avgEr || b.avgEngagement - a.avgEngagement)
      .slice(0, 4);

    const bestDays = weekdayStats
      .filter((d) => d.count > 0)
      .sort((a, b) => b.avgEr - a.avgEr || b.avgEngagement - a.avgEngagement)
      .slice(0, 3);

    let confidence = "Insufficient Data";
    let confidenceReason = "";
    if (timestampedCount >= 25) {
      confidence = "High";
      confidenceReason = `Based on ${timestampedCount} timestamped analytics entries.`;
    } else if (timestampedCount >= 12) {
      confidence = "Moderate";
      confidenceReason = `Based on ${timestampedCount} timestamped entries (25+ needed for High confidence).`;
    } else if (timestampedCount >= 5) {
      confidence = "Low";
      confidenceReason = `Based on ${timestampedCount} timestamped entries (12+ needed for Moderate confidence).`;
    } else {
      confidence = "Insufficient Data";
      confidenceReason = datedCount > 0
        ? `Found ${datedCount} dated row(s), but only ${timestampedCount} include posting time (HH:MM). Log or import rows with posting time (at least 5) to generate reliable time-slot recommendations.`
        : "No stored or imported performance records yet. Add Manual Analytics entries with date and posting time (HH:MM) or import a CSV.";
    }

    return {
      platform,
      totalRows: scoped.length,
      datedCount,
      timestampedCount,
      confidence,
      confidenceReason,
      hasEnoughTimeData: timestampedCount >= 5,
      weekdayStats,
      windowStats,
      heatmap,
      topSlots,
      bestDays
    };
  }

  function shiftDate(dateStr, deltaDays) {
    const m = String(dateStr || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return "";
    const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]) + deltaDays);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  function buildAdvancedReport({
    reportType = "Monthly Social Media Report",
    client = null,
    brands = [],
    posts = [],
    campaigns = [],
    analyticsRows = [],
    dateFrom = "",
    dateTo = ""
  } = {}) {
    const brandIds = new Set((brands || []).map((b) => b.id));
    const inPeriod = (analyticsRows || []).filter((r) => {
      if (brandIds.size > 0 && !brandIds.has(r.brandId)) return false;
      if (dateFrom && r.date < dateFrom) return false;
      if (dateTo && r.date > dateTo) return false;
      return true;
    });

    const dash = computeAnalyticsDashboard(inPeriod, posts.filter((p) => brandIds.size === 0 || brandIds.has(p.brandId)), campaigns.filter((c) => brandIds.size === 0 || brandIds.has(c.brandId)), { dateFrom, dateTo });
    const totalClicks = inPeriod.reduce((s, r) => s + n(r.linkClicks), 0);

    const postPerf = [...inPeriod].map((r) => {
      const reach = n(r.reach);
      const eng = calcEngagement(r);
      return {
        title: r.postTitle || r.format || r.date,
        platform: r.platform || "Instagram Reels",
        date: r.date,
        reach,
        engagement: eng,
        erByReach: calcErByReach(eng, reach),
        clicks: n(r.linkClicks)
      };
    });
    const topPosts = [...postPerf].sort((a, b) => b.engagement - a.engagement).slice(0, 5);
    const underperformingPosts = [...postPerf].sort((a, b) => a.erByReach - b.erByReach || a.engagement - b.engagement).slice(0, 5);

    // Previous-period comparison when dateFrom & dateTo are provided
    let previousPeriod = null;
    if (dateFrom && dateTo && dateFrom <= dateTo) {
      const d1 = new Date(dateFrom);
      const d2 = new Date(dateTo);
      const spanDays = Math.max(1, Math.round((d2 - d1) / 86400000) + 1);
      const prevTo = shiftDate(dateFrom, -1);
      const prevFrom = shiftDate(prevTo, -(spanDays - 1));
      const prevRows = (analyticsRows || []).filter((r) => {
        if (brandIds.size > 0 && !brandIds.has(r.brandId)) return false;
        return r.date >= prevFrom && r.date <= prevTo;
      });
      if (prevRows.length > 0) {
        const pReach = prevRows.reduce((s, r) => s + n(r.reach), 0);
        const pEng = prevRows.reduce((s, r) => s + calcEngagement(r), 0);
        const pEr = calcErByReach(pEng, pReach);
        previousPeriod = {
          available: true,
          range: `${prevFrom} to ${prevTo}`,
          reachDelta: dash.kpis.totalReach - pReach,
          engagementDelta: dash.kpis.totalEngagement - pEng,
          erDelta: dash.kpis.avgErByReach - pEr
        };
      } else {
        previousPeriod = { available: false, range: `${prevFrom} to ${prevTo}`, reason: "No analytics records in preceding period." };
      }
    }

    const missingMetrics = [];
    if (inPeriod.length === 0) missingMetrics.push("No analytics records found in selected scope/period.");
    if (inPeriod.length > 0 && dash.kpis.totalImpressions === 0) missingMetrics.push("Impressions missing or 0 across selected rows.");
    if (inPeriod.length > 0 && totalClicks === 0) missingMetrics.push("Link clicks missing or 0 across selected rows.");
    if (inPeriod.length > 0 && dash.kpis.latestFollowers === 0) missingMetrics.push("Follower count missing across selected rows.");

    return {
      reportType,
      clientName: client?.name || "All / Standalone",
      brandNames: (brands || []).map((b) => b.name),
      period: dateFrom || dateTo ? `${dateFrom || "Start"} to ${dateTo || "Present"}` : "All Recorded Dates",
      isDemo: Boolean(client?.isDemo || (brands || []).some((b) => b.isDemo)),
      kpis: {
        ...dash.kpis,
        totalClicks
      },
      topPosts,
      underperformingPosts,
      campaignComparison: dash.campaignComparison,
      platformBreakdown: dash.platformBreakdown,
      trends: dash.trends,
      previousPeriod,
      missingMetrics,
      rawRows: inPeriod
    };
  }

  return {
    WEEKDAYS,
    TIME_WINDOWS,
    calcEngagement,
    calcErByReach,
    calcErByFollowers,
    calcFollowerGrowth,
    calcPublishingConsistency,
    computeAnalyticsDashboard,
    parseAnalyticsCsv,
    buildReportModel,
    exportAnalyticsCsv,
    analyzeBestTimeToPost,
    buildAdvancedReport
  };
});
