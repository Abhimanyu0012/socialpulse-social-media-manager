(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.SocialPulseCore = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const STATUSES = [
    "Draft",
    "In Review",
    "Changes Requested",
    "Approved",
    "Scheduled",
    "Published",
    "Archived"
  ];

  const CAMPAIGN_OBJECTIVES = [
    "Awareness",
    "Engagement",
    "Traffic",
    "Leads",
    "Sales",
    "Community Growth"
  ];

  const PLATFORM_LIMITS = {
    "Instagram Reels": 2200,
    "Instagram Carousel": 2200,
    "Instagram Post": 2200,
    "Facebook": 63206,
    "LinkedIn": 3000,
    "X / Twitter": 280,
    "YouTube Shorts": 100
  };

  const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
  const MAX_VIDEO_BYTES = 25 * 1024 * 1024;

  function isValidStatus(status) {
    return STATUSES.includes(status);
  }

  function statusBadgeClass(status) {
    if (status === "Approved" || status === "Published") return "badge-emerald";
    if (status === "Scheduled" || status === "In Review") return "badge-amber";
    if (status === "Changes Requested") return "badge-rose";
    return "badge-violet";
  }

  function getCharGuidance(platform, caption = "") {
    const limit = PLATFORM_LIMITS[platform] || 2200;
    const len = (caption || "").length;
    const remaining = limit - len;
    const state = len === 0 ? "empty" : remaining < 0 ? "over" : remaining < limit * 0.12 ? "near" : "ok";
    return { limit, len, remaining, state };
  }

  function validateMediaFile(file) {
    if (!file || !file.name) return { valid: false, error: "No file selected." };
    const type = (file.type || "").toLowerCase();
    const isImg = type.startsWith("image/") || /\.(png|jpe?g|webp|gif|svg)$/i.test(file.name);
    const isVid = type.startsWith("video/") || /\.(mp4|webm|mov)$/i.test(file.name);
    if (!isImg && !isVid) {
      return { valid: false, error: "Unsupported file type. Upload an image (PNG, JPG, WebP) or video (MP4, WebM)." };
    }
    const size = Number(file.size) || 0;
    if (isImg && size > MAX_IMAGE_BYTES) {
      return { valid: false, error: `Image "${file.name}" exceeds the 5 MB limit.` };
    }
    if (isVid && size > MAX_VIDEO_BYTES) {
      return { valid: false, error: `Video "${file.name}" exceeds the 25 MB limit.` };
    }
    return { valid: true, kind: isVid ? "video" : "image", error: null };
  }

  function toDateKey(dateLike) {
    if (!dateLike) return "";
    const str = String(dateLike).trim();
    const m = str.match(/^(\d{4}-\d{2}-\d{2})/);
    if (m) return m[1];
    const d = new Date(str);
    if (isNaN(d.getTime())) return "";
    const y = d.getFullYear();
    const mo = String(d.getMonth() + 1).padStart(2, "0");
    const da = String(d.getDate()).padStart(2, "0");
    return `${y}-${mo}-${da}`;
  }

  function getMonthGrid(year, monthIndex) {
    const first = new Date(year, monthIndex, 1);
    const startOffset = first.getDay();
    const startDate = new Date(year, monthIndex, 1 - startOffset);
    const cells = [];
    for (let i = 0; i < 42; i++) {
      const d = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate() + i);
      cells.push({
        dateKey: toDateKey(d),
        day: d.getDate(),
        inMonth: d.getMonth() === monthIndex
      });
    }
    return cells;
  }

  function getWeekDays(anchorDateKey) {
    const key = toDateKey(anchorDateKey) || toDateKey(new Date());
    const [y, m, d] = key.split("-").map(Number);
    const anchor = new Date(y, m - 1, d);
    const start = new Date(y, m - 1, d - anchor.getDay());
    const days = [];
    for (let i = 0; i < 7; i++) {
      const cur = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
      days.push({
        dateKey: toDateKey(cur),
        label: cur.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })
      });
    }
    return days;
  }

  function filterByBrand(items, brandId) {
    if (!brandId) return [];
    return (items || []).filter((item) => item.brandId === brandId);
  }

  async function deleteBrandCascade(db, brandId) {
    const scopedStores = ["posts", "media", "campaigns", "analytics", "hashtags", "competitors", "approvals", "activityLogs"];
    for (const store of scopedStores) {
      const rows = await db.repos[store].list((r) => r.brandId === brandId);
      for (const r of rows) await db.repos[store].delete(r.id);
    }
    return db.repos.brands.delete(brandId);
  }

  async function transitionPostStatus(db, postId, nextStatus) {
    if (!isValidStatus(nextStatus)) {
      throw new Error(`Invalid post status: ${nextStatus}`);
    }
    return db.repos.posts.update(postId, { status: nextStatus });
  }

  async function reschedulePost(db, postId, newDateKey, newTime = "10:00") {
    const dateKey = toDateKey(newDateKey);
    if (!dateKey) throw new Error("Invalid target date.");
    const post = await db.repos.posts.get(postId);
    if (!post) throw new Error("Post not found.");
    const existingTime = (post.scheduledFor && post.scheduledFor.split(" ")[1]) || newTime;
    return db.repos.posts.update(postId, {
      scheduledDate: dateKey,
      scheduledFor: `${dateKey} ${existingTime}`
    });
  }

  async function duplicatePost(db, postId) {
    const orig = await db.repos.posts.get(postId);
    if (!orig) throw new Error("Post not found.");
    const copy = {
      ...orig,
      id: undefined,
      createdAt: undefined,
      updatedAt: undefined,
      title: `${orig.title} (Copy)`,
      status: "Draft"
    };
    return db.repos.posts.create(copy);
  }

  function compareCampaignPlannedVsActual(campaign, posts = []) {
    const linked = (posts || []).filter((p) => p.campaignId === campaign.id);
    const plannedPosts = Math.max(0, Number(campaign.plannedPosts) || 0);
    const actualPosts = linked.length;
    const publishedCount = linked.filter((p) => p.status === "Published").length;
    const budget = Math.max(0, Number(campaign.budget) || 0);
    const actualSpend = Math.max(0, Number(campaign.actualSpend) || 0);
    return {
      plannedPosts,
      actualPosts,
      publishedCount,
      postCompletionPct: plannedPosts > 0 ? Math.min(100, Math.round((actualPosts / plannedPosts) * 100)) : 0,
      budget,
      actualSpend,
      budgetRemaining: budget - actualSpend
    };
  }

  function normalizeHashtags(raw) {
    const tokens = String(raw || "")
      .split(/[\s,]+/)
      .map((t) => t.trim())
      .filter(Boolean)
      .map((t) => (t.startsWith("#") ? t : `#${t}`));
    return Array.from(new Set(tokens));
  }

  function insertHashtagsIntoExisting(existingRaw, addRaw) {
    const cur = normalizeHashtags(existingRaw);
    const add = normalizeHashtags(addRaw);
    return Array.from(new Set([...cur, ...add])).join(" ");
  }

  function groupCompetitorHistory(observations = []) {
    const sorted = [...observations].sort((a, b) => String(a.observedDate || "").localeCompare(String(b.observedDate || "")));
    const byHandle = {};
    sorted.forEach((o) => {
      const key = o.handle || o.name || "Competitor";
      if (!byHandle[key]) byHandle[key] = [];
      byHandle[key].push(o);
    });
    return byHandle;
  }

  async function logActivity(db, { brandId, action, actor = "User", category = "general" }) {
    return db.repos.activityLogs.create({
      brandId,
      action,
      actor,
      category,
      timestamp: new Date().toISOString()
    });
  }

  async function processApprovalDecision(db, { brandId, postId, decision, reviewer = "Reviewer", comment = "" }) {
    const allowed = ["In Review", "Approved", "Changes Requested"];
    if (!allowed.includes(decision)) {
      throw new Error(`Invalid approval decision: ${decision}`);
    }
    const post = await db.repos.posts.get(postId);
    if (!post) throw new Error("Post not found.");

    await db.repos.posts.update(postId, { status: decision });
    const ts = new Date().toISOString();

    const existingApprovals = await db.repos.approvals.list((a) => a.postId === postId);
    let record;
    const entry = { decision, reviewer, comment, timestamp: ts };

    if (existingApprovals.length > 0) {
      const cur = existingApprovals[0];
      const history = Array.isArray(cur.history) ? [...cur.history, entry] : [entry];
      record = await db.repos.approvals.update(cur.id, { state: decision, reviewer, comment, timestamp: ts, history });
    } else {
      record = await db.repos.approvals.create({
        brandId,
        postId,
        state: decision,
        reviewer,
        comment,
        timestamp: ts,
        history: [entry]
      });
    }

    await logActivity(db, {
      brandId,
      action: `Approval [${decision}] on "${post.title}"${comment ? `: ${comment}` : ""}`,
      actor: reviewer,
      category: "approval"
    });

    return record;
  }

  return {
    STATUSES,
    CAMPAIGN_OBJECTIVES,
    PLATFORM_LIMITS,
    MAX_IMAGE_BYTES,
    MAX_VIDEO_BYTES,
    isValidStatus,
    statusBadgeClass,
    getCharGuidance,
    validateMediaFile,
    toDateKey,
    getMonthGrid,
    getWeekDays,
    filterByBrand,
    deleteBrandCascade,
    transitionPostStatus,
    reschedulePost,
    duplicatePost,
    compareCampaignPlannedVsActual,
    normalizeHashtags,
    insertHashtagsIntoExisting,
    groupCompetitorHistory,
    logActivity,
    processApprovalDecision
  };
});
