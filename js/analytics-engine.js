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

  return {
    calcEngagement,
    calcErByReach,
    calcErByFollowers,
    calcFollowerGrowth,
    calcPublishingConsistency,
    computeAnalyticsDashboard,
    parseAnalyticsCsv,
    buildReportModel,
    exportAnalyticsCsv
  };
});
