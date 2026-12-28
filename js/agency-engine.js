(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.SocialPulseAgency = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const CLIENT_STATUSES = ["Active", "Onboarding", "Paused", "Archived"];
  const TASK_STATUSES = ["To Do", "In Progress", "Review", "Done"];
  const TASK_PRIORITIES = ["High", "Medium", "Low"];
  const REC_STATUSES = ["New", "In Progress", "Completed", "Dismissed"];

  function n(v) {
    const num = Number(v);
    return Number.isFinite(num) && num >= 0 ? num : 0;
  }

  function calcRowEng(r = {}) {
    return n(r.likes) + n(r.comments) + n(r.shares) + n(r.saves);
  }

  function getBrandsForClient(brands = [], clientId = "") {
    if (!clientId) return brands || [];
    return (brands || []).filter((b) => b.clientId === clientId);
  }

  function filterClients(clients = [], { query = "", status = "all", sort = "name" } = {}) {
    const q = String(query || "").trim().toLowerCase();
    const list = (clients || []).filter((c) => {
      if (status && status !== "all" && (c.status || "Active") !== status) return false;
      if (q) {
        const hay = `${c.name || ""} ${c.contactName || ""} ${c.industry || ""} ${c.audience || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return list.sort((a, b) => {
      if (sort === "newest") return String(b.createdAt || b.startDate || "").localeCompare(String(a.createdAt || a.startDate || ""));
      if (sort === "status") return String(a.status || "Active").localeCompare(String(b.status || "Active"));
      return String(a.name || "").localeCompare(String(b.name || ""));
    });
  }

  async function detachClientSafely(db, clientId) {
    const brands = await db.repos.brands.list();
    for (const b of brands) {
      if (b.clientId === clientId) {
        await db.repos.brands.update(b.id, { clientId: "" });
      }
    }
    const tasks = await db.repos.tasks.list();
    for (const t of tasks) {
      if (t.clientId === clientId) {
        await db.repos.tasks.update(t.id, { clientId: "" });
      }
    }
    return db.repos.clients.delete(clientId);
  }

  function computeAgencyDashboard({
    clients = [],
    brands = [],
    campaigns = [],
    posts = [],
    analytics = [],
    tasks = [],
    activityLogs = []
  } = {}, filters = {}) {
    const fClient = filters.clientId && filters.clientId !== "all" ? filters.clientId : "";
    const fBrand = filters.brandId && filters.brandId !== "all" ? filters.brandId : "";
    const dateFrom = filters.dateFrom || "";
    const dateTo = filters.dateTo || "";

    const scopedBrands = (brands || []).filter((b) => {
      if (fClient && b.clientId !== fClient) return false;
      if (fBrand && b.id !== fBrand) return false;
      return true;
    });
    const brandIds = new Set(scopedBrands.map((b) => b.id));

    const scopedClients = (clients || []).filter((c) => {
      if (fClient && c.id !== fClient) return false;
      if (fBrand) {
        const br = brands.find((b) => b.id === fBrand);
        return br ? br.clientId === c.id : false;
      }
      return true;
    });

    const scopedCampaigns = (campaigns || []).filter((c) => brandIds.has(c.brandId));
    const scopedPosts = (posts || []).filter((p) => {
      if (!brandIds.has(p.brandId)) return false;
      const d = p.scheduledDate || "";
      if (dateFrom && d && d < dateFrom) return false;
      if (dateTo && d && d > dateTo) return false;
      return true;
    });
    const scopedAnalytics = (analytics || []).filter((r) => {
      if (!brandIds.has(r.brandId)) return false;
      if (dateFrom && r.date < dateFrom) return false;
      if (dateTo && r.date > dateTo) return false;
      return true;
    });
    const scopedTasks = (tasks || []).filter((t) => {
      if (fClient && t.clientId !== fClient) return false;
      if (fBrand && t.brandId !== fBrand) return false;
      if (!fClient && !fBrand && t.brandId && !brandIds.has(t.brandId)) return false;
      return true;
    });

    const totalReach = scopedAnalytics.reduce((s, r) => s + n(r.reach), 0);
    const aggregateEngagement = scopedAnalytics.reduce((s, r) => s + calcRowEng(r), 0);
    const avgErByReach = totalReach > 0 ? (aggregateEngagement / totalReach) * 100 : 0;
    const scheduledPosts = scopedPosts.filter((p) => p.status === "Scheduled").length;
    const pendingApprovals = scopedPosts.filter((p) => p.status === "In Review" || p.status === "Changes Requested").length;

    const demoBrands = scopedBrands.filter((b) => b.isDemo).length;
    const userBrands = scopedBrands.length - demoBrands;

    const clientPerformance = scopedClients.map((cl) => {
      const cBrands = scopedBrands.filter((b) => b.clientId === cl.id);
      const cIds = new Set(cBrands.map((b) => b.id));
      const cPosts = scopedPosts.filter((p) => cIds.has(p.brandId));
      const cAn = scopedAnalytics.filter((r) => cIds.has(r.brandId));
      const cReach = cAn.reduce((s, r) => s + n(r.reach), 0);
      const cEng = cAn.reduce((s, r) => s + calcRowEng(r), 0);
      return {
        clientId: cl.id,
        clientName: cl.name,
        status: cl.status || "Active",
        isDemo: Boolean(cl.isDemo),
        brandCount: cBrands.length,
        postCount: cPosts.length,
        scheduledCount: cPosts.filter((p) => p.status === "Scheduled").length,
        pendingApprovals: cPosts.filter((p) => p.status === "In Review" || p.status === "Changes Requested").length,
        reach: cReach,
        engagement: cEng,
        erByReach: cReach > 0 ? (cEng / cReach) * 100 : 0
      };
    });

    const upcomingDeadlines = [
      ...scopedTasks
        .filter((t) => t.status !== "Done" && t.dueDate)
        .map((t) => ({ kind: "Task", id: t.id, title: t.title, dueDate: t.dueDate, priority: t.priority || "Medium", status: t.status, brandId: t.brandId || "" })),
      ...scopedPosts
        .filter((p) => p.status !== "Published" && p.status !== "Archived" && p.scheduledDate)
        .map((p) => ({ kind: "Post", id: p.id, title: p.title, dueDate: p.scheduledDate, priority: "Scheduled", status: p.status, brandId: p.brandId }))
    ].sort((a, b) => String(a.dueDate).localeCompare(String(b.dueDate))).slice(0, 8);

    const recentActivity = (activityLogs || [])
      .filter((l) => !l.brandId || brandIds.has(l.brandId))
      .slice(-8)
      .reverse();

    return {
      kpis: {
        totalClients: scopedClients.length,
        activeBrands: scopedBrands.length,
        totalCampaigns: scopedCampaigns.length,
        scheduledPosts,
        pendingApprovals,
        aggregateEngagement,
        totalReach,
        avgErByReach,
        openTasks: scopedTasks.filter((t) => t.status !== "Done").length
      },
      dataMix: { demoBrands, userBrands },
      clientPerformance,
      upcomingDeadlines,
      recentActivity
    };
  }

  function classifyTasks(tasks = [], todayKey = "2026-12-28") {
    const list = tasks || [];
    const overdue = list.filter((t) => t.status !== "Done" && t.dueDate && t.dueDate < todayKey);
    const upcoming = list.filter((t) => t.status !== "Done" && (!t.dueDate || t.dueDate >= todayKey));
    const completed = list.filter((t) => t.status === "Done");
    const kanban = {};
    TASK_STATUSES.forEach((st) => {
      kanban[st] = list.filter((t) => (t.status || "To Do") === st);
    });
    return { overdue, upcoming, completed, kanban };
  }

  /**
   * Evidence-backed Marketing Intelligence Recommendation Engine.
   * Never invents recommendations without underlying stored data.
   */
  function generateAgencyRecommendations({
    clients = [],
    brands = [],
    posts = [],
    campaigns = [],
    analytics = [],
    existingRecommendations = [],
    scorePostFn = null,
    analyzeBestTimeFn = null
  } = {}) {
    const statusMap = new Map((existingRecommendations || []).map((r) => [r.recKey || r.id, r]));
    const generated = [];

      const addRec = (rec) => {
      const saved = statusMap.get(rec.recKey);
      generated.push({
        confidence: "Moderate",
        comparisonPeriod: rec.comparisonPeriod || "Current recorded window",
        ...rec,
        id: saved?.id || rec.recKey,
        status: saved?.status && REC_STATUSES.includes(saved.status) ? saved.status : "New"
      });
    };

    if (!brands.length || (!posts.length && !analytics.length)) {
      return {
        hasEnoughData: false,
        insufficientReason: "Add at least one brand with posts or analytics records to generate evidence-backed recommendations.",
        recommendations: []
      };
    }

    brands.forEach((brand) => {
      const client = clients.find((c) => c.id === brand.clientId) || null;
      const bPosts = posts.filter((p) => p.brandId === brand.id);
      const bAn = analytics.filter((a) => a.brandId === brand.id);
      const bCamps = campaigns.filter((c) => c.brandId === brand.id);

      // 1. Weak Content Hooks / Quality Score
      if (scorePostFn && bPosts.length > 0) {
        const scored = bPosts.map((p) => ({
          post: p,
          res: scorePostFn({
            title: p.title,
            caption: (p.captions && p.captions[0]) || p.caption || "",
            hashtags: p.hashtags || "",
            cta: p.cta || "",
            platform: p.platform || "Instagram Reels",
            format: p.format || "Reel",
            brand
          })
        }));
        const lowHooks = scored.filter((x) => {
          const hookCat = x.res.categories.find((c) => c.key === "hook");
          return hookCat && hookCat.score <= 12;
        });
        if (lowHooks.length > 0) {
          addRec({
            recKey: `rec_hook_${brand.id}`,
            title: "Improve weak content hooks",
            reason: `${lowHooks.length} post(s) in ${brand.name} scored <= 12/20 on opening hook strength.`,
            evidence: `Lowest hook post: "${lowHooks[0].post.title}" (${lowHooks[0].res.score}/100 total score).`,
            priority: "High",
            suggestedAction: "Rewrite the first line under 95 chars using a concrete number, question, or customer pain point in Content Studio.",
            brandId: brand.id,
            brandName: brand.name,
            clientId: client?.id || "",
            clientName: client?.name || "Standalone Brand"
          });
        }

        const weakCta = scored.filter((x) => {
          const ctaCat = x.res.categories.find((c) => c.key === "cta");
          return ctaCat && ctaCat.score < 12;
        });
        if (weakCta.length > 0) {
          addRec({
            recKey: `rec_cta_${brand.id}`,
            title: "Improve CTA clarity",
            reason: `${weakCta.length} post(s) lack an explicit action-oriented CTA.`,
            evidence: `Affected draft: "${weakCta[0].post.title}".`,
            priority: "Medium",
            suggestedAction: "Add an explicit CTA (e.g., 'Save this checklist' or 'Comment GUIDE') in Content Studio.",
            brandId: brand.id,
            brandName: brand.name,
            clientId: client?.id || "",
            clientName: client?.name || "Standalone Brand"
          });
        }
      }

      // 2. Publishing consistency
      if (bPosts.length >= 2) {
        const pubCount = bPosts.filter((p) => p.status === "Published").length;
        const consistency = (pubCount / bPosts.length) * 100;
        if (consistency < 50) {
          addRec({
            recKey: `rec_consistency_${brand.id}`,
            title: "Increase publishing consistency",
            reason: `Only ${pubCount} of ${bPosts.length} planned posts (${consistency.toFixed(0)}%) are marked Published.`,
            evidence: `${bPosts.filter((p) => p.status === "Draft" || p.status === "In Review").length} posts remain in Draft or In Review.`,
            priority: "High",
            suggestedAction: "Clear pending approvals in Approvals & Logs and lock dates on the Content Calendar.",
            brandId: brand.id,
            brandName: brand.name,
            clientId: client?.id || "",
            clientName: client?.name || "Standalone Brand"
          });
        }
      }

      // 3. Historical engagement, period comparison & format performance
      if (bAn.length > 0) {
        const reach = bAn.reduce((s, r) => s + n(r.reach), 0);
        const eng = bAn.reduce((s, r) => s + calcRowEng(r), 0);
        const er = reach > 0 ? (eng / reach) * 100 : 0;
        if (bAn.length >= 4) {
          const sorted = [...bAn].sort((a, b) => String(a.date || "").localeCompare(String(b.date || "")));
          const mid = Math.floor(sorted.length / 2);
          const early = sorted.slice(0, mid);
          const late = sorted.slice(mid);
          const eReach = early.reduce((s, r) => s + n(r.reach), 0);
          const eEng = early.reduce((s, r) => s + calcRowEng(r), 0);
          const lReach = late.reduce((s, r) => s + n(r.reach), 0);
          const lEng = late.reduce((s, r) => s + calcRowEng(r), 0);
          const eEr = eReach > 0 ? (eEng / eReach) * 100 : 0;
          const lEr = lReach > 0 ? (lEng / lReach) * 100 : 0;
          if (eEr > 0 && lEr < eEr * 0.8) {
            addRec({
              recKey: `rec_eng_drop_${brand.id}`,
              title: "Engagement rate declined vs earlier window",
              reason: `${brand.name} ER dropped from ${eEr.toFixed(2)}% to ${lEr.toFixed(2)}% in the more recent half of logged rows.`,
              evidence: `Earlier ${early.length} rows (${eEr.toFixed(2)}% ER) vs Recent ${late.length} rows (${lEr.toFixed(2)}% ER).`,
              comparisonPeriod: `${early[0].date}..${early[early.length - 1].date} vs ${late[0].date}..${late[late.length - 1].date}`,
              priority: "High",
              confidence: bAn.length >= 6 ? "High" : "Moderate",
              suggestedAction: "Inspect recent hooks and formats in Content Lab and refresh top-performing pillars.",
              brandId: brand.id,
              brandName: brand.name,
              clientId: client?.id || "",
              clientName: client?.name || "Standalone Brand"
            });
          } else if (eEr > 0 && lEr > eEr * 1.2) {
            addRec({
              recKey: `rec_eng_gain_${brand.id}`,
              title: "Engagement rate improved vs earlier window",
              reason: `${brand.name} ER rose from ${eEr.toFixed(2)}% to ${lEr.toFixed(2)}% in the more recent half of logged rows.`,
              evidence: `Earlier ${early.length} rows (${eEr.toFixed(2)}% ER) vs Recent ${late.length} rows (${lEr.toFixed(2)}% ER).`,
              comparisonPeriod: `${early[0].date}..${early[early.length - 1].date} vs ${late[0].date}..${late[late.length - 1].date}`,
              priority: "Low",
              confidence: bAn.length >= 6 ? "High" : "Moderate",
              suggestedAction: "Document winning hook/format patterns from recent posts and replicate across the calendar.",
              brandId: brand.id,
              brandName: brand.name,
              clientId: client?.id || "",
              clientName: client?.name || "Standalone Brand"
            });
          }
        }
        if (reach > 0 && er < 2.5) {
          addRec({
            recKey: `rec_format_${brand.id}`,
            title: "Test different content formats",
            reason: `Overall Engagement Rate by Reach for ${brand.name} is ${er.toFixed(2)}% (below 2.5% target).`,
            evidence: `${eng.toLocaleString("en-IN")} total engagements across ${reach.toLocaleString("en-IN")} reach (${bAn.length} rows).`,
            priority: "High",
            suggestedAction: "Split upcoming calendar slots between Reels and high-save Carousels to lift engagement rate.",
            brandId: brand.id,
            brandName: brand.name,
            clientId: client?.id || "",
            clientName: client?.name || "Standalone Brand"
          });
        }

        const topRow = [...bAn].sort((a, b) => calcRowEng(b) - calcRowEng(a))[0];
        if (topRow && calcRowEng(topRow) > 0) {
          addRec({
            recKey: `rec_reuse_${brand.id}`,
            title: "Reuse successful content themes",
            reason: `"${topRow.postTitle || topRow.format || "Top post"}" delivered the highest recorded engagement for ${brand.name}.`,
            evidence: `${calcRowEng(topRow).toLocaleString("en-IN")} engagements on ${topRow.platform || "social"} (${topRow.date}).`,
            priority: "Medium",
            suggestedAction: "Create 2 follow-up variations around this winning angle in Content Assistant.",
            brandId: brand.id,
            brandName: brand.name,
            clientId: client?.id || "",
            clientName: client?.name || "Standalone Brand"
          });
        }
      }

      // 4. Campaign review
      if (bCamps.length > 0 && bAn.length > 0) {
        bCamps.forEach((camp) => {
          const cRows = bAn.filter((r) => r.campaignId === camp.id);
          const cReach = cRows.reduce((s, r) => s + n(r.reach), 0);
          const cEng = cRows.reduce((s, r) => s + calcRowEng(r), 0);
          const cEr = cReach > 0 ? (cEng / cReach) * 100 : 0;
          if (cRows.length > 0 && cReach > 0 && cEr < 2.0) {
            addRec({
              recKey: `rec_camp_${camp.id}`,
              title: "Review underperforming campaign",
              reason: `Campaign "${camp.name}" recorded ${cEr.toFixed(2)}% ER across ${cRows.length} tracked row(s).`,
              evidence: `${cEng} engagements / ${cReach.toLocaleString("en-IN")} reach.`,
              priority: "High",
              confidence: cRows.length >= 3 ? "High" : "Low",
              suggestedAction: "Audit creative hooks and target audience alignment inside Campaign Manager.",
              brandId: brand.id,
              brandName: brand.name,
              clientId: client?.id || "",
              clientName: client?.name || "Standalone Brand"
            });
          }
          const cClicks = cRows.reduce((s, r) => s + n(r.linkClicks), 0);
          const cConv = cRows.reduce((s, r) => s + n(r.conversions), 0);
          if (cClicks >= 20 && cConv === 0 && cRows.some((r) => n(r.spend) > 0)) {
            addRec({
              recKey: `rec_conv_${camp.id}`,
              title: "High clicks but zero logged conversions",
              reason: `Campaign "${camp.name}" generated ${cClicks} clicks with 0 recorded conversions.`,
              evidence: `${cClicks} clicks across ${cRows.length} campaign row(s).`,
              priority: "High",
              confidence: "Moderate",
              suggestedAction: "Verify landing page speed, offer match, and conversion tracking.",
              brandId: brand.id,
              brandName: brand.name,
              clientId: client?.id || "",
              clientName: client?.name || "Standalone Brand"
            });
          }
        });
      }

      // 5. Best-time data check
      if (analyzeBestTimeFn && bAn.length > 0) {
        const bt = analyzeBestTimeFn(bAn, { brandId: brand.id });
        if (!bt.hasEnoughTimeData) {
          addRec({
            recKey: `rec_time_${brand.id}`,
            title: "Log posting times for Best-Time intelligence",
            reason: `${bt.timestampedCount} of ${bt.totalRows} analytics rows for ${brand.name} include a posting timestamp.`,
            evidence: bt.confidenceReason,
            priority: "Low",
            suggestedAction: "Include Posting Time (HH:MM) when logging manual analytics or importing CSVs.",
            brandId: brand.id,
            brandName: brand.name,
            clientId: client?.id || "",
            clientName: client?.name || "Standalone Brand"
          });
        }
      }
    });

    return {
      hasEnoughData: generated.length > 0,
      insufficientReason: generated.length === 0 ? "All checked metrics are healthy or require more logged posts/analytics." : "",
      recommendations: generated
    };
  }

  return {
    CLIENT_STATUSES,
    TASK_STATUSES,
    TASK_PRIORITIES,
    REC_STATUSES,
    getBrandsForClient,
    filterClients,
    detachClientSafely,
    computeAgencyDashboard,
    classifyTasks,
    generateAgencyRecommendations
  };
});
