(() => {
  "use strict";

  const DB = window.SocialPulseDB;
  const Core = window.SocialPulseCore;
  const Analytics = window.SocialPulseAnalytics;
  const AnalyticsV7 = window.SocialPulseAnalyticsV7;
  const Assistant = window.SocialPulseAssistant;
  const Backup = window.SocialPulseBackup;
  const Integrations = window.SocialPulseIntegrations;
  const Intel = window.SocialPulseIntelligence;
  const Agency = window.SocialPulseAgency;
  const UI = window.SocialPulseUI;
  const Demo = window.SocialPulseDemo;

  const ROUTES = {
    agency: { title: "Agency Overview", sub: "Multi-client portfolio KPIs, deadlines & performance" },
    clients: { title: "Client Management", sub: "Client profiles, brand portfolios & retainers" },
    tasks: { title: "Agency Tasks & Deadlines", sub: "List & Kanban task tracking linked to clients and brands" },
    dashboard: { title: "Dashboard", sub: "Workspace overview & recent activity" },
    brands: { title: "Brand Workspaces", sub: "Create, edit & isolate multi-brand identities" },
    composer: { title: "Content Studio", sub: "Multi-version captions, media & status planning" },
    assistant: { title: "Content Assistant", sub: "Provider-independent rule-based ideation & templates" },
    calendar: { title: "Content Calendar", sub: "Month, Week & Day views with drag-and-drop rescheduling" },
    media: { title: "Media Library", sub: "IndexedDB asset vault with tags, folders & previews" },
    campaigns: { title: "Campaign Manager", sub: "Objectives, budgets, themes & planned vs. actual performance" },
    analytics: { title: "Analytics & Reporting", sub: "Verified KPI definitions, manual entry, CSV import & branded PDF/CSV reports" },
    "analytics-pro": { title: "Advanced Analytics", sub: "Cross-client comparisons, campaign ROI, growth trends, anomalies & forecasting" },
    "content-lab": { title: "Content Performance Lab", sub: "Format, pillar, platform & correlation analysis from logged metrics" },
    reports: { title: "Agency Reports", sub: "Client, brand, monthly, campaign & content reports with PDF/CSV export" },
    intelligence: { title: "Marketing Intelligence", sub: "Evidence-backed optimization recommendations" },
    hashtags: { title: "Hashtag Studio", sub: "Reusable niche & platform hashtag collections (no invented popularity)" },
    competitors: { title: "Competitor Tracker", sub: "Manual observation log & historical SVG comparison" },
    approvals: { title: "Approvals & Activity History", sub: "Local single-user review queue, comments & audit trail" },
    integrations: { title: "Platform Integration Readiness", sub: "API adapter architecture & backend OAuth requirements" },
    settings: { title: "Settings, Backup & Storage", sub: "Theme, JSON backup/restore, storage quota & demo reset" },
    help: { title: "Help, Docs & About", sub: "Getting started, local-first privacy, release notes & troubleshooting" }
  };

  let db = null;
  let activeClientId = localStorage.getItem("socialpulse_active_client") || "all";
  let activeBrandId = localStorage.getItem("socialpulse_active_brand") || "";
  let searchQuery = "";

  // V0.6 Agency UI state
  let editingClientId = null;
  let viewingClientId = null;
  let clientProfileTab = "overview";
  let clientFilterStatus = "all";
  let clientSortBy = "name";
  let agencyFilterClient = "all";
  let agencyFilterBrand = "all";
  let agencyDateFrom = "";
  let agencyDateTo = "";
  let editingTaskId = null;
  let taskViewMode = "list";
  let repType = "Monthly Social Media Report";
  let repClientId = "all";
  let repBrandId = "all";
  let repFrom = "";
  let repTo = "";
  let intelFilterBrand = "all";

  // Editor & Calendar local state
  let editingBrandId = null;
  let editingPostId = null;
  let editingCampaignId = null;
  let pendingInsertHashtags = "";
  let pendingAssistantDraft = null;
  let backupPreviewState = null;
  let editorCaptions = [""];
  let activeCaptionIdx = 0;
  let editorMediaIds = [];
  let previewSlideIdx = 0;
  let pendingScheduleDate = "";
  let calMode = "month"; // month | week | day
  let calAnchor = "2026-12-28";
  let calFilterPlatform = "all";
  let calFilterStatus = "all";
  let calFilterBrand = "active";
  let mediaFolderFilter = "All";
  let anFilterPlatform = "all";
  let anFilterCampaign = "all";
  let anDateFrom = "";
  let anDateTo = "";
  let csvPreviewState = null;

  // V0.7 Advanced Analytics & Content Lab state
  let anProTab = "overview";
  let anProClient = "all";
  let anProBrand = "all";
  let anProPlatform = "all";
  let anProCampaign = "all";
  let anProFrom = "";
  let anProTo = "";
  let anProCompare = "auto";
  let anProGroupBy = "brand";
  let anProGranularity = "daily";
  let anProForecastMetric = "engagement";
  let labClient = "all";
  let labBrand = "all";
  let labPlatform = "all";
  let labCampaign = "all";
  let labFormat = "all";
  let labFrom = "";
  let labTo = "";

  // V0.9 Onboarding state
  const ONBOARDING_KEY = "socialpulse_onboarding_v09";
  let onboardingStepIdx = 0;
  const ONBOARDING_STEPS = [
    {
      title: "1. Agency & Workspace Overview",
      route: "#/agency",
      body: "Monitor all clients, brands, scheduled posts, pending approvals, and upcoming deadlines from one local-first command center."
    },
    {
      title: "2. Clients & Isolated Brands",
      route: "#/clients",
      body: "Create clients and link multiple brand workspaces. Each brand keeps its own voice, audience, content pillars, media, and analytics."
    },
    {
      title: "3. Content Studio & Calendar",
      route: "#/composer",
      body: "Draft multi-version captions with live Content Quality Scoring, attach media, and drag-and-drop posts across Month, Week, or Day views."
    },
    {
      title: "4. Advanced Analytics & Reports",
      route: "#/analytics-pro",
      body: "Track Reach, Engagement, Campaign ROI (CTR/CPC/CPA/ROAS), Content Lab comparisons, statistical anomalies, and export PDF/CSV reports."
    },
    {
      title: "5. Local-First Privacy & Backups",
      route: "#/settings",
      body: "All data stays in your browser's IndexedDB. Export JSON backups anytime, or load/remove clearly labeled Demo records without touching your own work."
    }
  ];
  const CONTEXT_TIPS = {
    dashboard: "Tip: Use the top Client and Brand selectors to switch isolated workspaces.",
    agency: "Tip: Demo records are tagged with DEMO badges and can be removed in Settings without affecting your own clients.",
    clients: "Tip: Click any client to open their full 360° profile (brands, campaigns, calendar, reports).",
    brands: "Tip: Define target audience and voice here—Content Studio and Content Quality Scoring use them automatically.",
    composer: "Tip: Save multiple caption versions (V1, V2) and check the live 0–100 Quality Score before scheduling.",
    calendar: "Tip: Drag any post chip to another date to reschedule it—Scheduled is a local planning status, not live auto-publishing.",
    analytics: "Tip: Upload or paste CSVs to preview valid rows, duplicate skips, and invalid rows before saving.",
    "analytics-pro": "Tip: Switch tabs to inspect Cross-Entity Comparisons, Campaign ROI, Growth, and OLS Trend Projections.",
    reports: "Tip: Export print-ready PDFs or raw CSVs for any of the 6 report types."
  };
  function getOnboardingState() {
    try { return localStorage.getItem(ONBOARDING_KEY) || "pending"; } catch { return "pending"; }
  }
  function setOnboardingState(val) {
    try { localStorage.setItem(ONBOARDING_KEY, val); } catch {}
  }

  const $ = (id) => document.getElementById(id);

  function getRoute() {
    const raw = (location.hash || "#/dashboard").replace(/^#\/?/, "").split("?")[0].split("/")[0].trim().toLowerCase();
    return ROUTES[raw] ? raw : "dashboard";
  }

  function applyTheme(theme) {
    if (theme === "light") document.documentElement.setAttribute("data-theme", "light");
    else document.documentElement.removeAttribute("data-theme");
    const btn = $("btnThemeToggle");
    if (btn) btn.textContent = theme === "light" ? "Theme: Light" : "Theme: Dark";
  }

  function readFileAsDataUrl(file) {
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result || ""));
      r.onerror = () => reject(new Error("File read failed"));
      r.readAsDataURL(file);
    });
  }

  async function renderBrandSelector() {
    const clients = db.repos.clients ? await db.repos.clients.list() : [];
    const allBrands = await db.repos.brands.list();
    const cSel = $("clientSelector");
    if (cSel) {
      if (activeClientId !== "all" && !clients.some((c) => c.id === activeClientId)) {
        activeClientId = "all";
        localStorage.setItem("socialpulse_active_client", "all");
      }
      cSel.innerHTML = `<option value="all">All Clients (${clients.length})</option>` +
        clients.map((c) => `<option value="${UI.esc(c.id)}">${UI.esc(c.name)}</option>`).join("");
      cSel.value = activeClientId;
    }

    const scopedBrands = activeClientId !== "all" && Agency
      ? Agency.getBrandsForClient(allBrands, activeClientId)
      : allBrands;
    const brands = scopedBrands.length ? scopedBrands : allBrands;
    const sel = $("brandSelector");
    if (!brands.length) {
      sel.innerHTML = `<option value="">No brands</option>`;
      activeBrandId = "";
      return brands;
    }
    if (!brands.some((b) => b.id === activeBrandId)) {
      activeBrandId = brands[0].id;
      localStorage.setItem("socialpulse_active_brand", activeBrandId);
    }
    sel.innerHTML = brands.map((b) => `<option value="${UI.esc(b.id)}">${UI.esc(b.name)}</option>`).join("");
    sel.value = activeBrandId;
    return allBrands;
  }

  // --- DASHBOARD ---
  async function renderDashboard() {
    const brands = await db.repos.brands.list();
    const brand = brands.find((b) => b.id === activeBrandId);
    if (!brand) {
      $("appContent").innerHTML = UI.renderEmptyState({
        badge: "No Brand Selected",
        title: "No brands in local IndexedDB",
        description: "Create a brand in Brand Workspaces or load Demo Data.",
        actionHtml: `<a href="#/brands" class="btn btn-primary btn-sm">Create Brand</a>`
      });
      return;
    }

    const q = searchQuery.toLowerCase();
    const posts = Core.filterByBrand(await db.repos.posts.list(), brand.id)
      .filter((p) => !q || p.title.toLowerCase().includes(q) || (p.platform || "").toLowerCase().includes(q));
    const media = Core.filterByBrand(await db.repos.media.list(), brand.id);
    const campaigns = Core.filterByBrand(await db.repos.campaigns.list(), brand.id);
    const analytics = Core.filterByBrand(await db.repos.analytics.list(), brand.id);
    const logs = Core.filterByBrand(await db.repos.activityLogs.list(), brand.id).slice(-6).reverse();
    const latestStat = analytics[analytics.length - 1] || { reach: 0, followers: 0 };
    const latestEr = latestStat.reach > 0
      ? Analytics.calcErByReach(Analytics.calcEngagement(latestStat), latestStat.reach).toFixed(2)
      : (latestStat.engagementRate || 0);

    $("appContent").innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:14px;">
        <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
          ${brand.isDemo ? `<span class="badge badge-amber">DEMO DATA</span>` : `<span class="badge badge-emerald">LOCAL BRAND</span>`}
          <span class="muted">${brand.handle || ""} · ${brand.industry || ""}</span>
        </div>
        <div style="display:flex; gap:8px;">
          <a href="#/composer" class="btn btn-primary btn-xs">+ New Post</a>
          <a href="#/calendar" class="btn btn-secondary btn-xs">Open Calendar</a>
        </div>
      </div>

      <div class="grid-4">
        <div class="kpi-card"><span class="kpi-label">30d Reach ${brand.isDemo ? "(Demo)" : ""}</span><span class="kpi-val">${latestStat.reach.toLocaleString("en-IN")}</span><span class="kpi-sub">Snapshot</span></div>
        <div class="kpi-card"><span class="kpi-label">Engagement Rate (Reach)</span><span class="kpi-val" style="color:var(--emerald);">${latestEr}%</span><span class="kpi-sub">${campaigns.length} campaigns</span></div>
        <div class="kpi-card"><span class="kpi-label">Content Pipeline</span><span class="kpi-val" style="color:var(--amber);">${posts.length}</span><span class="kpi-sub">Internal planning queue</span></div>
        <div class="kpi-card"><span class="kpi-label">Media Assets</span><span class="kpi-val" style="color:var(--violet);">${media.length}</span><span class="kpi-sub">Stored in IndexedDB</span></div>
      </div>

      <div class="grid-2 mt-16">
        <div class="card">
          <div class="card-head">
            <h2 class="card-title">Brand Content Queue</h2>
            <a href="#/composer" class="btn btn-secondary btn-xs">Open Studio →</a>
          </div>
          ${posts.length === 0
            ? UI.renderEmptyState({ badge: "Empty", title: "No posts found", description: "Create a post in Content Studio." })
            : `<div class="table-wrap"><table><thead><tr><th>Title</th><th>Platform</th><th>Status</th><th>Planned</th><th></th></tr></thead><tbody>
                ${posts.map((p) => `
                  <tr>
                    <td><strong>${UI.esc(p.title)}</strong></td>
                    <td>${UI.esc(p.platform || "—")}</td>
                    <td><span class="badge ${Core.statusBadgeClass(p.status)}">${UI.esc(p.status)}</span></td>
                    <td style="font-family:var(--font-mono); font-size:12px;">${UI.esc(p.scheduledFor || p.scheduledDate || "—")}</td>
                    <td><button type="button" class="btn btn-secondary btn-xs" data-dash-edit="${UI.esc(p.id)}">Edit</button></td>
                  </tr>
                `).join("")}
              </tbody></table></div>`
          }
        </div>
        <div class="card">
          <div class="card-head"><h2 class="card-title">Activity Log</h2><span class="badge badge-emerald">Local Audit</span></div>
          ${logs.length === 0
            ? UI.renderEmptyState({ badge: "No Activity", title: "No recent actions", description: "Actions on posts, media, and approvals will show here." })
            : `<div class="table-wrap"><table><thead><tr><th>Action</th><th>Actor</th></tr></thead><tbody>
                ${logs.map((l) => `<tr><td>${UI.esc(l.action)}</td><td class="muted">${UI.esc(l.actor || "User")}</td></tr>`).join("")}
              </tbody></table></div>`
          }
        </div>
      </div>
    `;

    document.querySelectorAll("[data-dash-edit]").forEach((b) => b.addEventListener("click", () => {
      editingPostId = b.dataset.dashEdit;
      editorCaptions = [""];
      activeCaptionIdx = 0;
      editorMediaIds = [];
      location.hash = "#/composer";
    }));
  }

  // --- 1. BRAND WORKSPACES ---
  async function renderBrands() {
    const brands = await db.repos.brands.list();
    const clients = db.repos.clients ? await db.repos.clients.list() : [];
    const editing = editingBrandId ? brands.find((b) => b.id === editingBrandId) : null;
    const platOpts = ["Instagram Reels", "Instagram Carousel", "Facebook", "LinkedIn", "YouTube Shorts", "X / Twitter"];
    const selPlats = editing?.platforms || ["Instagram Reels"];

    $("appContent").innerHTML = `
      <div class="grid-2">
        <div class="card">
          <div class="card-head">
            <h2 class="card-title">${editing ? "Edit Brand Workspace" : "Create Brand Workspace"}</h2>
            ${editing ? `<button type="button" id="btnCancelBrandEdit" class="btn btn-secondary btn-xs">New Brand</button>` : ""}
          </div>
          <form id="brandForm" class="form-grid">
            <div class="field"><label for="brName">Brand Name *</label><input type="text" id="brName" required value="${UI.esc(editing?.name || "")}" placeholder="e.g. PureForm Labs" /></div>
            <div class="field">
              <label for="brClient">Client Account (Optional)</label>
              <select id="brClient">
                <option value="">Standalone Brand</option>
                ${clients.map((c) => `<option value="${UI.esc(c.id)}" ${editing?.clientId === c.id ? "selected" : ""}>${UI.esc(c.name)}</option>`).join("")}
              </select>
            </div>
            <div class="field"><label for="brHandle">Social Handle</label><input type="text" id="brHandle" value="${UI.esc(editing?.handle || "")}" placeholder="@pureform.in" /></div>
            <div class="field"><label for="brWebsite">Website URL</label><input type="url" id="brWebsite" value="${UI.esc(editing?.website || "")}" placeholder="https://example.in" /></div>
            <div class="field full"><label for="brIndustry">Industry / Niche</label><input type="text" id="brIndustry" value="${UI.esc(editing?.industry || "")}" placeholder="D2C Skincare" /></div>
            <div class="field full"><label for="brAudience">Target Audience</label><input type="text" id="brAudience" value="${editing?.audience || ""}" placeholder="Urban Indian shoppers 20-35..." /></div>
            <div class="field full"><label for="brVoice">Brand Voice &amp; Tone</label><input type="text" id="brVoice" value="${editing?.voice || ""}" placeholder="Direct, clinical, proof-led..." /></div>
            <div class="field full"><label for="brPillars">Content Pillars (comma-separated)</label><input type="text" id="brPillars" value="${(editing?.pillars || []).join(", ")}" placeholder="Education, Routines, Social Proof" /></div>
            <div class="field full">
              <label>Preferred Platforms</label>
              <div class="check-row">
                ${platOpts.map((pl) => `<label class="check-pill"><input type="checkbox" name="brPlats" value="${pl}" ${selPlats.includes(pl) ? "checked" : ""} /> ${pl}</label>`).join("")}
              </div>
            </div>
            <div class="field"><label for="brColor1">Primary Brand Color</label><input type="color" id="brColor1" value="${editing?.primaryColor || "#f4bc68"}" /></div>
            <div class="field"><label for="brColor2">Secondary Brand Color</label><input type="color" id="brColor2" value="${editing?.secondaryColor || "#9275e8"}" /></div>
            <div class="field full"><label for="brLogo">Upload Brand Logo (PNG/JPG/SVG, stored in IndexedDB)</label><input type="file" id="brLogo" accept="image/*" /></div>
            <div class="field full"><label for="brGuidelines">Brand Guidelines</label><textarea id="brGuidelines" rows="3">${editing?.guidelines || ""}</textarea></div>
            <div class="field full"><button type="submit" class="btn btn-primary">${editing ? "Save Brand Changes" : "Create Brand"}</button></div>
          </form>
        </div>

        <div class="card">
          <div class="card-head"><h2 class="card-title">Isolated Brand Workspaces (${brands.length})</h2></div>
          <div style="display:flex; flex-direction:column; gap:10px;">
            ${brands.map((b) => `
              <div class="card" style="padding:14px; background:var(--surface-2); border-left:4px solid ${b.primaryColor || "#f4bc68"};">
                <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:10px; flex-wrap:wrap;">
                  <div style="display:flex; gap:10px; align-items:center;">
                    <div class="brand-avatar">${UI.safeUrl(b.logoDataUrl, true) ? `<img src="${UI.esc(UI.safeUrl(b.logoDataUrl, true))}" alt="${UI.esc(b.name)}" />` : UI.esc((b.name || "SP").slice(0, 2).toUpperCase())}</div>
                    <div>
                      <strong>${UI.esc(b.name)}</strong> ${b.isDemo ? `<span class="badge badge-amber">DEMO</span>` : ""}
                      <div class="muted small">${UI.esc(b.handle || "No handle")} · ${UI.esc(b.industry || "General")}</div>
                    </div>
                  </div>
                  <div style="display:flex; gap:6px;">
                    <button type="button" class="btn btn-secondary btn-xs" data-select-brand="${b.id}">${b.id === activeBrandId ? "Active" : "Switch"}</button>
                    <button type="button" class="btn btn-secondary btn-xs" data-edit-brand="${b.id}">Edit</button>
                    <button type="button" class="btn btn-danger btn-xs" data-del-brand="${b.id}">Delete</button>
                  </div>
                </div>
                <div class="muted small mt-8"><strong>Voice:</strong> ${UI.esc(b.voice || "—")} · <strong>Pillars:</strong> ${UI.esc((b.pillars || []).join(", ") || "—")}</div>
                <div class="muted small mt-8"><strong>Audience:</strong> ${UI.esc(b.audience || "—")} · <strong>Guidelines:</strong> ${UI.esc(b.guidelines || "—")}</div>
              </div>
            `).join("")}
          </div>
        </div>
      </div>
    `;

    $("btnCancelBrandEdit")?.addEventListener("click", () => { editingBrandId = null; renderBrands(); });

    $("brandForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const file = $("brLogo").files?.[0];
      let logoDataUrl = editing?.logoDataUrl || "";
      if (file) {
        const chk = Core.validateMediaFile(file);
        if (!chk.valid || chk.kind !== "image") { UI.toast(chk.error || "Logo must be an image <= 5 MB"); return; }
        logoDataUrl = await readFileAsDataUrl(file);
      }
      const platforms = Array.from(document.querySelectorAll('input[name="brPlats"]:checked')).map((el) => el.value);
      const payload = {
        clientId: $("brClient")?.value || "",
        name: $("brName").value.trim(),
        handle: $("brHandle").value.trim(),
        website: $("brWebsite").value.trim(),
        industry: $("brIndustry").value.trim(),
        audience: $("brAudience").value.trim(),
        voice: $("brVoice").value.trim(),
        pillars: $("brPillars").value.split(",").map((s) => s.trim()).filter(Boolean),
        platforms,
        primaryColor: $("brColor1").value,
        secondaryColor: $("brColor2").value,
        guidelines: $("brGuidelines").value.trim(),
        logoDataUrl,
        isDemo: editing ? Boolean(editing.isDemo) : false
      };
      if (editing) {
        await db.repos.brands.update(editing.id, payload);
        UI.toast("Brand updated");
        editingBrandId = null;
      } else {
        const created = await db.repos.brands.create(payload);
        activeBrandId = created.id;
        localStorage.setItem("socialpulse_active_brand", activeBrandId);
        UI.toast("Brand created");
      }
      await renderBrandSelector();
      renderBrands();
    });

    document.querySelectorAll("[data-select-brand]").forEach((b) => b.addEventListener("click", async () => {
      activeBrandId = b.dataset.selectBrand;
      localStorage.setItem("socialpulse_active_brand", activeBrandId);
      await renderBrandSelector();
      renderBrands();
      UI.toast("Switched active brand");
    }));

    document.querySelectorAll("[data-edit-brand]").forEach((b) => b.addEventListener("click", () => {
      editingBrandId = b.dataset.editBrand;
      renderBrands();
    }));

    document.querySelectorAll("[data-del-brand]").forEach((b) => b.addEventListener("click", async () => {
      const ok = await UI.confirmDialog({
        title: "Delete Brand Workspace?",
        message: "This permanently deletes this brand and all its isolated posts, media, and logs from IndexedDB.",
        confirmLabel: "Delete Brand",
        danger: true
      });
      if (!ok) return;
      await Core.deleteBrandCascade(db, b.dataset.delBrand);
      if (editingBrandId === b.dataset.delBrand) editingBrandId = null;
      await renderBrandSelector();
      renderBrands();
      UI.toast("Brand deleted");
    }));
  }

  // --- 2. CONTENT STUDIO ---
  async function renderComposer() {
    const brands = await db.repos.brands.list();
    if (!brands.length) {
      $("appContent").innerHTML = UI.renderEmptyState({ badge: "No Brand", title: "Create a brand first", description: "Brand isolation requires an active brand workspace.", actionHtml: `<a href="#/brands" class="btn btn-primary btn-sm">Go to Brands</a>` });
      return;
    }

    const brand = brands.find((b) => b.id === activeBrandId) || brands[0];
    const posts = Core.filterByBrand(await db.repos.posts.list(), brand.id);
    const mediaList = Core.filterByBrand(await db.repos.media.list(), brand.id);
    const campaigns = Core.filterByBrand(await db.repos.campaigns.list(), brand.id);

    const activePost = editingPostId ? posts.find((p) => p.id === editingPostId) : null;
    if (pendingAssistantDraft) {
      editorCaptions = [...pendingAssistantDraft.captions];
      activeCaptionIdx = 0;
    } else if (activePost && editorCaptions.length === 1 && editorCaptions[0] === "" && !pendingScheduleDate) {
      editorCaptions = activePost.captions?.length ? [...activePost.captions] : [activePost.caption || ""];
      editorMediaIds = activePost.mediaIds ? [...activePost.mediaIds] : [];
      activeCaptionIdx = 0;
    }
    const defTitle = pendingAssistantDraft?.title || activePost?.title || "";
    const defPlatform = pendingAssistantDraft?.platform || activePost?.platform || "Instagram Reels";
    pendingAssistantDraft = null;

    const defHashtags = pendingInsertHashtags
      ? Core.insertHashtagsIntoExisting(activePost?.hashtags || "", pendingInsertHashtags)
      : (activePost?.hashtags || "");
    pendingInsertHashtags = "";

    const defDate = pendingScheduleDate || activePost?.scheduledDate || Core.toDateKey(activePost?.scheduledFor) || "2026-12-28";
    const defTime = (activePost?.scheduledFor && activePost.scheduledFor.split(" ")[1]) || "18:00";
    const curPlatform = defPlatform;
    const curCaption = editorCaptions[activeCaptionIdx] || "";
    const charInfo = Core.getCharGuidance(curPlatform, curCaption);

    const attachedMedia = editorMediaIds.map((id) => mediaList.find((m) => m.id === id)).filter(Boolean);
    if (previewSlideIdx >= attachedMedia.length) previewSlideIdx = 0;
    const previewItem = attachedMedia[previewSlideIdx] || null;

    $("appContent").innerHTML = `
      <div class="grid-2">
        <div class="card">
          <div class="card-head">
            <h2 class="card-title">${activePost ? "Edit Post" : "New Post"} — ${UI.esc(brand.name)}</h2>
            <div style="display:flex; gap:6px;">
              ${activePost ? `<button type="button" id="btnNewPost" class="btn btn-secondary btn-xs">+ New</button>` : ""}
              ${activePost ? `<button type="button" id="btnDupPost" class="btn btn-secondary btn-xs">Duplicate</button>` : ""}
              ${activePost ? `<button type="button" id="btnDelPost" class="btn btn-danger btn-xs">Delete</button>` : ""}
            </div>
          </div>

          <div class="brand-guide-strip" style="border-left:3px solid ${brand.primaryColor || "#f4bc68"};">
            <div style="display:flex; justify-content:space-between; gap:8px; flex-wrap:wrap;">
              <strong>Brand Brief (${UI.esc(brand.name)})</strong>
              <span class="muted small">${UI.esc(brand.handle || "")}</span>
            </div>
            <div class="muted small mt-8"><strong>Voice:</strong> ${UI.esc(brand.voice || "Not set")} · <strong>Pillars:</strong> ${UI.esc((brand.pillars || []).join(" · ") || "None")}</div>
            ${brand.guidelines ? `<div class="muted small"><strong>Guideline:</strong> ${UI.esc(brand.guidelines)}</div>` : ""}
          </div>

          <form id="postForm" class="form-grid">
            <div class="field full"><label for="poTitle">Post Title *</label><input type="text" id="poTitle" required value="${UI.esc(defTitle)}" placeholder="e.g. 10% Niacinamide Hook Test" /></div>
            <div class="field">
              <label for="poPlatform">Platform</label>
              <select id="poPlatform">
                ${Object.keys(Core.PLATFORM_LIMITS).map((pl) => `<option value="${pl}" ${pl === curPlatform ? "selected" : ""}>${pl}</option>`).join("")}
              </select>
            </div>
            <div class="field">
              <label for="poFormat">Format</label>
              <select id="poFormat">
                ${["Reel", "Carousel", "Static Post", "Story", "Text / Thread"].map((f) => `<option value="${f}" ${f === (activePost?.format || "Reel") ? "selected" : ""}>${f}</option>`).join("")}
              </select>
            </div>

            <div class="field full">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
                <label>Caption Versions</label>
                <div style="display:flex; gap:5px; flex-wrap:wrap;">
                  ${editorCaptions.map((_, idx) => `<button type="button" class="btn btn-xs btn-secondary ${idx === activeCaptionIdx ? "active" : ""}" data-cap-idx="${idx}">V${idx + 1}</button>`).join("")}
                  <button type="button" id="btnAddCapVer" class="btn btn-xs btn-secondary">+ Version</button>
                </div>
              </div>
              <textarea id="poCaption" rows="4" placeholder="Write caption version ${activeCaptionIdx + 1}...">${UI.esc(curCaption)}</textarea>
              <div class="char-meter">
                <span class="muted">Platform Guidance (${curPlatform})</span>
                <span id="poCharCount" class="char-${charInfo.state}">${charInfo.len} / ${charInfo.limit} chars</span>
              </div>
            </div>

            <div class="field"><label for="poHashtags">Hashtags</label><input type="text" id="poHashtags" value="${UI.esc(defHashtags)}" placeholder="#SkincareIndia #D2C" /></div>
            <div class="field"><label for="poCta">CTA</label><input type="text" id="poCta" value="${UI.esc(activePost?.cta || "")}" placeholder="Comment ROUTINE..." /></div>

            <div class="field">
              <label for="poDate">Planned Publishing Date</label>
              <input type="date" id="poDate" value="${defDate}" />
            </div>
            <div class="field">
              <label for="poTime">Planned Time</label>
              <input type="time" id="poTime" value="${defTime}" />
            </div>

            <div class="field">
              <label for="poStatus">Content Status (Internal Planning)</label>
              <select id="poStatus">
                ${Core.STATUSES.map((st) => `<option value="${st}" ${st === (activePost?.status || "Draft") ? "selected" : ""}>${st}</option>`).join("")}
              </select>
            </div>
            <div class="field">
              <label for="poCampaign">Campaign</label>
              <select id="poCampaign">
                <option value="">None</option>
                ${campaigns.map((c) => `<option value="${UI.esc(c.id)}" ${c.id === activePost?.campaignId ? "selected" : ""}>${UI.esc(c.name)}</option>`).join("")}
              </select>
            </div>

            <div class="field full">
              <label>Attach Media from ${brand.name} Library</label>
              <div class="check-row">
                ${mediaList.length === 0
                  ? `<span class="muted small">No media uploaded for this brand yet (<a href="#/media" style="color:var(--amber);">upload in Media Library</a>).</span>`
                  : mediaList.map((m) => `<label class="check-pill"><input type="checkbox" class="po-media-chk" value="${m.id}" ${editorMediaIds.includes(m.id) ? "checked" : ""} /> ${m.name}</label>`).join("")
                }
              </div>
            </div>

            <div class="field full"><label for="poNotes">Internal Notes</label><input type="text" id="poNotes" value="${activePost?.notes || ""}" placeholder="Reviewer notes or hook hypothesis..." /></div>

            <div class="field full" style="display:flex; flex-direction:row; gap:10px; flex-wrap:wrap;">
              <button type="submit" class="btn btn-primary">Save Post</button>
              <button type="button" id="btnSaveDraft" class="btn btn-secondary">Save as Draft</button>
              <span class="muted small" style="align-self:center;">Note: "Scheduled" is an internal planning status only (no external auto-publishing).</span>
            </div>
          </form>
        </div>

        <div style="display:flex; flex-direction:column; gap:16px;">
          <div class="card">
            <div class="card-head">
              <h2 class="card-title">Live Post &amp; Carousel Preview</h2>
              <span class="badge badge-violet">V${activeCaptionIdx + 1} · ${curPlatform}</span>
            </div>
            <div class="feed-preview">
              <div class="fp-head">
                <strong>${UI.esc(brand.handle || brand.name)}</strong>
                <span class="badge ${Core.statusBadgeClass($("poStatus")?.value || activePost?.status || "Draft")}" id="fpStatusBadge">${UI.esc(activePost?.status || "Draft")}</span>
              </div>
              <div class="fp-media" id="fpMediaBox">
                ${previewItem && UI.safeUrl(previewItem.dataUrl, true)
                  ? (previewItem.kind === "video"
                      ? `<video src="${UI.esc(UI.safeUrl(previewItem.dataUrl, true))}" controls></video>`
                      : `<img src="${UI.esc(UI.safeUrl(previewItem.dataUrl, true))}" alt="${UI.esc(previewItem.name)}" />`)
                  : `<span class="muted small">Attach media to preview image / carousel</span>`
                }
                ${attachedMedia.length > 1
                  ? `<div class="fp-carousel-nav">
                      <button type="button" id="btnSlidePrev" class="btn btn-xs btn-secondary">‹</button>
                      <span>${previewSlideIdx + 1}/${attachedMedia.length}</span>
                      <button type="button" id="btnSlideNext" class="btn btn-xs btn-secondary">›</button>
                    </div>`
                  : ""
                }
              </div>
              <div class="fp-body">
                <p id="fpCaptionText" style="margin:0 0 6px; white-space:pre-wrap;">${UI.esc(curCaption || "Caption preview appears here...")}</p>
                <div id="fpCtaText" style="color:var(--amber); font-weight:600; font-size:12px;">${UI.esc(activePost?.cta || "")}</div>
                <div id="fpHashText" style="color:var(--violet); font-size:11.5px; margin-top:4px;">${UI.esc(activePost?.hashtags || "")}</div>
              </div>
            </div>
          </div>

          <div class="card" id="qualityScoreCard"></div>

          <div class="card">
            <div class="card-head"><h2 class="card-title">${brand.name} Posts (${posts.length})</h2></div>
            <div class="table-wrap">
              <table>
                <thead><tr><th>Title</th><th>Status</th><th>Date</th><th>Actions</th></tr></thead>
                <tbody>
                  ${posts.map((p) => `
                    <tr>
                      <td><strong>${p.title}</strong><div class="muted small">${p.platform}</div></td>
                      <td><span class="badge ${Core.statusBadgeClass(p.status)}">${p.status}</span></td>
                      <td style="font-family:var(--font-mono); font-size:11.5px;">${p.scheduledDate || Core.toDateKey(p.scheduledFor) || "—"}</td>
                      <td style="display:flex; gap:4px; flex-wrap:wrap;">
                        <button type="button" class="btn btn-secondary btn-xs" data-edit-post="${p.id}">Edit</button>
                        <button type="button" class="btn btn-secondary btn-xs" data-dup-post="${p.id}">Dup</button>
                      </td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    `;

    // Live sync handlers + Content Quality Scoring
    const renderQualityScoreCard = () => {
      const box = $("qualityScoreCard");
      if (!box || !Intel) return;
      const res = Intel.scorePostContent({
        title: $("poTitle").value,
        caption: $("poCaption").value,
        hashtags: $("poHashtags").value,
        cta: $("poCta").value,
        platform: $("poPlatform").value,
        format: $("poFormat").value,
        brand
      });
      const cls = res.score >= 75 ? "good" : res.score >= 50 ? "warn" : "bad";
      const rule = Intel.getPlatformRule(res.platform);
      box.innerHTML = `
        <div class="score-header">
          <div>
            <h3 class="card-title">Content Quality Score · ${UI.esc(res.platform)}</h3>
            <div class="muted small">${UI.esc(res.grade)} · ${UI.esc(rule.note)}</div>
          </div>
          <div class="score-circle ${cls}" title="${UI.esc(res.methodology)}">${res.score}</div>
        </div>
        <div class="score-bars">
          ${res.categories.map((c) => `
            <div class="score-row">
              <span>${UI.esc(c.label)}</span>
              <div class="score-track"><div class="score-fill" style="width:${Math.round((c.score / c.max) * 100)}%;"></div></div>
              <span style="text-align:right; font-variant-numeric:tabular-nums;">${c.score}/${c.max}</span>
            </div>
          `).join("")}
        </div>
        ${res.strengths.length ? `<div class="muted small mt-12"><strong>Strengths:</strong> ${UI.esc(res.strengths.join(" · "))}</div>` : ""}
        ${res.recommendations.length ? `<div class="muted small mt-8"><strong>Next Fixes:</strong> ${UI.esc(res.recommendations.join(" · "))}</div>` : ""}
      `;
    };

    const syncPreview = () => {
      editorCaptions[activeCaptionIdx] = $("poCaption").value;
      const g = Core.getCharGuidance($("poPlatform").value, editorCaptions[activeCaptionIdx]);
      const cnt = $("poCharCount");
      cnt.textContent = `${g.len} / ${g.limit} chars`;
      cnt.className = "char-" + g.state;
      $("fpCaptionText").textContent = editorCaptions[activeCaptionIdx] || "Caption preview appears here...";
      $("fpCtaText").textContent = $("poCta").value;
      $("fpHashText").textContent = $("poHashtags").value;
      $("fpStatusBadge").textContent = $("poStatus").value;
      renderQualityScoreCard();
    };

    renderQualityScoreCard();
    ["poTitle", "poCaption", "poPlatform", "poFormat", "poCta", "poHashtags", "poStatus"].forEach((id) => $(id).addEventListener("input", syncPreview));

    document.querySelectorAll("[data-cap-idx]").forEach((b) => b.addEventListener("click", () => {
      editorCaptions[activeCaptionIdx] = $("poCaption").value;
      activeCaptionIdx = +b.dataset.capIdx;
      renderComposer();
    }));

    $("btnAddCapVer").addEventListener("click", () => {
      editorCaptions[activeCaptionIdx] = $("poCaption").value;
      editorCaptions.push("");
      activeCaptionIdx = editorCaptions.length - 1;
      renderComposer();
    });

    document.querySelectorAll(".po-media-chk").forEach((chk) => chk.addEventListener("change", () => {
      editorMediaIds = Array.from(document.querySelectorAll(".po-media-chk:checked")).map((c) => c.value);
      previewSlideIdx = 0;
      renderComposer();
    }));

    $("btnSlidePrev")?.addEventListener("click", () => {
      previewSlideIdx = (previewSlideIdx - 1 + attachedMedia.length) % attachedMedia.length;
      renderComposer();
    });
    $("btnSlideNext")?.addEventListener("click", () => {
      previewSlideIdx = (previewSlideIdx + 1) % attachedMedia.length;
      renderComposer();
    });

    const savePost = async (forcedStatus) => {
      editorCaptions[activeCaptionIdx] = $("poCaption").value;
      const dateKey = Core.toDateKey($("poDate").value);
      const timeVal = $("poTime").value || "10:00";
      const status = forcedStatus || $("poStatus").value;
      const payload = {
        brandId: brand.id,
        title: $("poTitle").value.trim(),
        platform: $("poPlatform").value,
        format: $("poFormat").value,
        captions: [...editorCaptions],
        hashtags: $("poHashtags").value.trim(),
        cta: $("poCta").value.trim(),
        mediaIds: [...editorMediaIds],
        campaignId: $("poCampaign").value,
        notes: $("poNotes").value.trim(),
        status,
        scheduledDate: dateKey,
        scheduledFor: dateKey ? `${dateKey} ${timeVal}` : "",
        isDemo: Boolean(brand.isDemo)
      };
      if (!payload.title) { UI.toast("Post title is required"); return; }

      if (activePost) {
        await db.repos.posts.update(activePost.id, payload);
        await db.repos.activityLogs.create({ brandId: brand.id, action: `Updated "${payload.title}" (${status})`, actor: "User" });
        UI.toast("Post saved");
      } else {
        const created = await db.repos.posts.create(payload);
        editingPostId = created.id;
        await db.repos.activityLogs.create({ brandId: brand.id, action: `Created "${payload.title}" (${status})`, actor: "User" });
        UI.toast("Post created");
      }
      pendingScheduleDate = "";
      renderComposer();
    };

    $("postForm").addEventListener("submit", (e) => { e.preventDefault(); savePost(); });
    $("btnSaveDraft").addEventListener("click", () => savePost("Draft"));

    $("btnNewPost")?.addEventListener("click", () => {
      editingPostId = null; editorCaptions = [""]; activeCaptionIdx = 0; editorMediaIds = []; pendingScheduleDate = "";
      renderComposer();
    });

    $("btnDupPost")?.addEventListener("click", async () => {
      const dup = await Core.duplicatePost(db, activePost.id);
      editingPostId = dup.id; editorCaptions = [...(dup.captions || [""])]; activeCaptionIdx = 0;
      UI.toast("Post duplicated as Draft");
      renderComposer();
    });

    $("btnDelPost")?.addEventListener("click", async () => {
      const ok = await UI.confirmDialog({ title: "Delete Post?", message: `Delete "${activePost.title}"?`, confirmLabel: "Delete", danger: true });
      if (!ok) return;
      await db.repos.posts.delete(activePost.id);
      editingPostId = null; editorCaptions = [""]; editorMediaIds = [];
      UI.toast("Post deleted");
      renderComposer();
    });

    document.querySelectorAll("[data-edit-post]").forEach((b) => b.addEventListener("click", () => {
      editingPostId = b.dataset.editPost;
      editorCaptions = [""];
      activeCaptionIdx = 0;
      editorMediaIds = [];
      pendingScheduleDate = "";
      renderComposer();
    }));

    document.querySelectorAll("[data-dup-post]").forEach((b) => b.addEventListener("click", async () => {
      await Core.duplicatePost(db, b.dataset.dupPost);
      UI.toast("Duplicated post as Draft");
      renderComposer();
    }));
  }

  // --- 3. CONTENT CALENDAR ---
  async function renderCalendar() {
    const allPosts = await db.repos.posts.list();
    const brands = await db.repos.brands.list();
    const q = searchQuery.toLowerCase();

    const filtered = allPosts.filter((p) => {
      if (calFilterBrand === "active" && activeBrandId && p.brandId !== activeBrandId) return false;
      if (calFilterPlatform !== "all" && p.platform !== calFilterPlatform) return false;
      if (calFilterStatus !== "all" && p.status !== calFilterStatus) return false;
      if (q && !p.title.toLowerCase().includes(q)) return false;
      return true;
    });

    const [y, m, d] = calAnchor.split("-").map(Number);
    const monthLabel = new Date(y, m - 1, 1).toLocaleDateString("en-US", { month: "long", year: "numeric" });
    const allAnalytics = await db.repos.analytics.list();
    const btScope = calFilterBrand === "active" ? activeBrandId : "";
    const bt = Analytics.analyzeBestTimeToPost(allAnalytics, { brandId: btScope, platform: calFilterPlatform });
    const btText = bt.hasEnoughTimeData && bt.topSlots[0]
      ? `Suggested Window (${bt.confidence} Confidence): ${bt.topSlots[0].day} · ${bt.topSlots[0].windowLabel} (${bt.topSlots[0].avgEr.toFixed(2)}% avg ER)`
      : `Best Time to Post: ${bt.confidence} — ${bt.confidenceReason}`;

    let bodyHtml = "";
    if (calMode === "month") {
      const cells = Core.getMonthGrid(y, m - 1);
      bodyHtml = `
        <div class="cal-grid-7">
          ${["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((w) => `<div class="cal-head-cell">${w}</div>`).join("")}
          ${cells.map((c) => {
            const dayPosts = filtered.filter((p) => (p.scheduledDate || Core.toDateKey(p.scheduledFor)) === c.dateKey);
            return `
            <div class="cal-cell ${c.inMonth ? "" : "out"} ${c.dateKey === "2026-12-28" ? "today" : ""}" data-drop-date="${c.dateKey}">
                <div class="cal-date-row">
                  <span>${c.day}</span>
                  <button type="button" class="btn btn-xs btn-secondary" data-create-date="${c.dateKey}" title="Create post on ${c.dateKey}">+</button>
                </div>
                ${dayPosts.map((p) => {
                  const pBrand = brands.find((b) => b.id === p.brandId);
                  const bColor = pBrand?.primaryColor || "#f4bc68";
                  return `
                    <div class="cal-post-chip" style="border-left-color:${bColor};" draggable="true" data-drag-post="${p.id}" data-cal-open="${p.id}" title="${UI.esc(p.title)} (${p.status}) — Click to edit or drag to reschedule">
                      <strong>${UI.esc(p.title)}</strong>
                      <span class="muted" style="font-size:10px;">${pBrand ? UI.esc(pBrand.name.split(" ")[0]) + " · " : ""}${p.status}</span>
                    </div>
                  `;
                }).join("")}
              </div>
            `;
          }).join("")}
        </div>
      `;
    } else if (calMode === "week") {
      const days = Core.getWeekDays(calAnchor);
      bodyHtml = `
        <div class="cal-grid-7">
          ${days.map((day) => {
            const dayPosts = filtered.filter((p) => (p.scheduledDate || Core.toDateKey(p.scheduledFor)) === day.dateKey);
            return `
              <div class="cal-cell" data-drop-date="${day.dateKey}">
                <div class="cal-date-row"><strong>${day.label}</strong><button type="button" class="btn btn-xs btn-secondary" data-create-date="${day.dateKey}">+</button></div>
                ${dayPosts.map((p) => `
                  <div class="cal-post-chip" draggable="true" data-drag-post="${UI.esc(p.id)}" data-cal-open="${UI.esc(p.id)}" title="Click to edit or drag to reschedule">
                    <strong>${UI.esc(p.title)}</strong>
                    <span class="muted" style="font-size:10px;">${UI.esc(p.platform)} · ${UI.esc(p.status)}</span>
                  </div>
                `).join("")}
              </div>
            `;
          }).join("")}
        </div>
      `;
    } else {
      const dayPosts = filtered.filter((p) => (p.scheduledDate || Core.toDateKey(p.scheduledFor)) === calAnchor);
      bodyHtml = `
        <div class="card">
          <div class="card-head">
            <h3 class="card-title">Day View: ${calAnchor}</h3>
            <button type="button" class="btn btn-primary btn-xs" data-create-date="${calAnchor}">+ Create Post for ${calAnchor}</button>
          </div>
          ${dayPosts.length === 0
            ? UI.renderEmptyState({ badge: "Free Slot", title: "No posts planned for " + calAnchor, description: "Click + Create Post above or switch to Month view to drag a post here." })
            : `<div class="table-wrap"><table><thead><tr><th>Title</th><th>Brand</th><th>Platform</th><th>Status</th><th>Reschedule / Actions</th></tr></thead><tbody>
                ${dayPosts.map((p) => {
                  const bName = brands.find((b) => b.id === p.brandId)?.name || "—";
                  return `
                    <tr>
                      <td><strong>${p.title}</strong></td>
                      <td>${bName}</td>
                      <td>${p.platform}</td>
                      <td><span class="badge ${Core.statusBadgeClass(p.status)}">${p.status}</span></td>
                      <td style="display:flex; gap:6px; flex-wrap:wrap;">
                        <input type="date" value="${calAnchor}" style="width:140px;" data-resched-input="${p.id}" />
                        <button type="button" class="btn btn-secondary btn-xs" data-cal-dup="${p.id}">Duplicate</button>
                      </td>
                    </tr>
                  `;
                }).join("")}
              </tbody></table></div>`
          }
        </div>
      `;
    }

    $("appContent").innerHTML = `
      <div class="brand-guide-strip" style="display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap;">
        <span>${UI.esc(btText)}</span>
        <a href="#/analytics" class="btn btn-secondary btn-xs">View Best-Time Heatmap →</a>
      </div>
      <div class="cal-toolbar">
        <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
          <button type="button" class="btn btn-secondary btn-xs ${calMode === "month" ? "active" : ""}" data-cal-mode="month">Month</button>
          <button type="button" class="btn btn-secondary btn-xs ${calMode === "week" ? "active" : ""}" data-cal-mode="week">Week</button>
          <button type="button" class="btn btn-secondary btn-xs ${calMode === "day" ? "active" : ""}" data-cal-mode="day">Day</button>
          <button type="button" id="btnCalPrev" class="btn btn-secondary btn-xs" title="Previous Month">‹</button>
          <input type="date" id="calAnchorInput" value="${calAnchor}" style="width:145px;" aria-label="Calendar anchor date" />
          <button type="button" id="btnCalNext" class="btn btn-secondary btn-xs" title="Next Month">›</button>
          <span class="muted small">${monthLabel}</span>
        </div>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <select id="calBrandFilter" style="width:150px;">
            <option value="active" ${calFilterBrand === "active" ? "selected" : ""}>Active Brand</option>
            <option value="all" ${calFilterBrand === "all" ? "selected" : ""}>All Brands</option>
          </select>
          <select id="calPlatFilter" style="width:155px;">
            <option value="all">All Platforms</option>
            ${Object.keys(Core.PLATFORM_LIMITS).map((pl) => `<option value="${pl}" ${calFilterPlatform === pl ? "selected" : ""}>${pl}</option>`).join("")}
          </select>
          <select id="calStatusFilter" style="width:145px;">
            <option value="all">All Statuses</option>
            ${Core.STATUSES.map((st) => `<option value="${st}" ${calFilterStatus === st ? "selected" : ""}>${st}</option>`).join("")}
          </select>
        </div>
      </div>
      <p class="muted small" style="margin:0 0 12px;">Tip: Drag and drop any post card onto another date to reschedule. ("Scheduled" is an internal planning status only.)</p>
      ${bodyHtml}
    `;

    document.querySelectorAll("[data-cal-mode]").forEach((b) => b.addEventListener("click", () => { calMode = b.dataset.calMode; renderCalendar(); }));
    $("btnCalPrev")?.addEventListener("click", () => {
      const dt = new Date(y, m - 2, 1);
      calAnchor = Core.toDateKey(dt);
      renderCalendar();
    });
    $("btnCalNext")?.addEventListener("click", () => {
      const dt = new Date(y, m, 1);
      calAnchor = Core.toDateKey(dt);
      renderCalendar();
    });
    document.querySelectorAll("[data-cal-open]").forEach((chip) => chip.addEventListener("click", () => {
      editingPostId = chip.dataset.calOpen;
      editorCaptions = [""]; activeCaptionIdx = 0; editorMediaIds = []; pendingScheduleDate = "";
      location.hash = "#/composer";
    }));
    $("calAnchorInput").addEventListener("change", (e) => { if (e.target.value) { calAnchor = e.target.value; renderCalendar(); } });
    $("calBrandFilter").addEventListener("change", (e) => { calFilterBrand = e.target.value; renderCalendar(); });
    $("calPlatFilter").addEventListener("change", (e) => { calFilterPlatform = e.target.value; renderCalendar(); });
    $("calStatusFilter").addEventListener("change", (e) => { calFilterStatus = e.target.value; renderCalendar(); });

    document.querySelectorAll("[data-create-date]").forEach((b) => b.addEventListener("click", () => {
      editingPostId = null;
      editorCaptions = [""];
      editorMediaIds = [];
      pendingScheduleDate = b.dataset.createDate;
      location.hash = "#/composer";
    }));

    document.querySelectorAll("[data-resched-input]").forEach((inp) => inp.addEventListener("change", async () => {
      await Core.reschedulePost(db, inp.dataset.reschedInput, inp.value);
      calAnchor = inp.value;
      UI.toast("Post rescheduled to " + inp.value);
      renderCalendar();
    }));

    document.querySelectorAll("[data-cal-dup]").forEach((b) => b.addEventListener("click", async () => {
      await Core.duplicatePost(db, b.dataset.calDup);
      UI.toast("Duplicated post as Draft");
      renderCalendar();
    }));

    // Drag and drop
    document.querySelectorAll("[data-drag-post]").forEach((chip) => {
      chip.addEventListener("dragstart", (e) => {
        e.dataTransfer.setData("text/plain", chip.dataset.dragPost);
      });
    });
    document.querySelectorAll("[data-drop-date]").forEach((cell) => {
      cell.addEventListener("dragover", (e) => { e.preventDefault(); cell.classList.add("drag-over"); });
      cell.addEventListener("dragleave", () => cell.classList.remove("drag-over"));
      cell.addEventListener("drop", async (e) => {
        e.preventDefault();
        cell.classList.remove("drag-over");
        const postId = e.dataTransfer.getData("text/plain");
        const targetDate = cell.dataset.dropDate;
        if (postId && targetDate) {
          await Core.reschedulePost(db, postId, targetDate);
          UI.toast("Rescheduled to " + targetDate);
          renderCalendar();
        }
      });
    });
  }

  // --- 4. MEDIA LIBRARY ---
  async function renderMedia() {
    const brands = await db.repos.brands.list();
    const brand = brands.find((b) => b.id === activeBrandId) || brands[0];
    if (!brand) {
      $("appContent").innerHTML = UI.renderEmptyState({ badge: "No Brand", title: "Create a brand first", description: "Media assets are isolated per brand.", actionHtml: `<a href="#/brands" class="btn btn-primary btn-sm">Go to Brands</a>` });
      return;
    }

    const allMedia = Core.filterByBrand(await db.repos.media.list(), brand.id);
    const q = searchQuery.toLowerCase();
    const visible = allMedia.filter((m) => {
      if (mediaFolderFilter !== "All" && (m.folder || "General") !== mediaFolderFilter) return false;
      if (q && !m.name.toLowerCase().includes(q) && !(m.tags || []).join(" ").toLowerCase().includes(q)) return false;
      return true;
    });

    const folders = ["All", "Reels", "Carousels", "Brand Assets", "UGC", "General"];

    $("appContent").innerHTML = `
      <div class="card">
        <div class="card-head">
          <h2 class="card-title">Upload Media to ${UI.esc(brand.name)} (IndexedDB)</h2>
          <span class="muted small">Images ≤ 5 MB · Videos ≤ 25 MB</span>
        </div>
        <form id="mediaForm" class="form-grid">
          <div class="field"><label for="medFile">Select Image or Video *</label><input type="file" id="medFile" accept="image/*,video/*" required /></div>
          <div class="field">
            <label for="medFolder">Folder</label>
            <select id="medFolder">
              ${folders.filter((f) => f !== "All").map((f) => `<option value="${f}">${f}</option>`).join("")}
            </select>
          </div>
          <div class="field full"><label for="medTags">Tags (comma-separated)</label><input type="text" id="medTags" placeholder="hook, product, ugc" /></div>
          <div class="field full"><button type="submit" class="btn btn-primary btn-sm">Upload to IndexedDB</button></div>
        </form>
      </div>

      <div style="display:flex; gap:8px; flex-wrap:wrap; margin:16px 0;">
        ${folders.map((f) => `<button type="button" class="btn btn-xs btn-secondary ${mediaFolderFilter === f ? "active" : ""}" data-med-folder="${f}">${f}</button>`).join("")}
      </div>

      ${visible.length === 0
        ? UI.renderEmptyState({ badge: "Empty Folder", title: "No media assets found", description: "Upload an image or video above or switch folders." })
        : `<div class="grid-3">
            ${visible.map((m) => `
              <div class="media-card">
                <div class="media-thumb">
                  ${m.kind === "video"
                    ? `<video src="${m.dataUrl}" controls></video>`
                    : `<img src="${m.dataUrl}" alt="${UI.esc(m.name)}" loading="lazy" decoding="async" />`
                  }
                </div>
                <div class="media-meta">
                  <strong style="font-size:13px; word-break:break-all;">${UI.esc(m.name)}</strong>
                  <div class="muted small">${UI.esc(m.folder || "General")} · ${m.sizeKb || 0} KB</div>
                  <div style="display:flex; gap:4px; flex-wrap:wrap;">
                    ${(m.tags || []).map((t) => `<span class="badge badge-violet">#${UI.esc(t)}</span>`).join("")}
                  </div>
                  <button type="button" class="btn btn-danger btn-xs mt-8" data-del-media="${m.id}">Delete Asset</button>
                </div>
              </div>
            `).join("")}
          </div>`
      }
    `;

    document.querySelectorAll("[data-med-folder]").forEach((b) => b.addEventListener("click", () => {
      mediaFolderFilter = b.dataset.medFolder;
      renderMedia();
    }));

    $("mediaForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const file = $("medFile").files?.[0];
      const check = Core.validateMediaFile(file);
      if (!check.valid) { UI.toast(check.error); return; }
      const dataUrl = await readFileAsDataUrl(file);
      await db.repos.media.create({
        brandId: brand.id,
        name: file.name,
        kind: check.kind,
        folder: $("medFolder").value,
        tags: $("medTags").value.split(",").map((s) => s.trim()).filter(Boolean),
        sizeKb: Math.max(1, Math.round(file.size / 1024)),
        dataUrl
      });
      await db.repos.activityLogs.create({ brandId: brand.id, action: `Uploaded media "${file.name}"`, actor: "User" });
      UI.toast("Uploaded to IndexedDB");
      renderMedia();
    });

    document.querySelectorAll("[data-del-media]").forEach((b) => b.addEventListener("click", async () => {
      const ok = await UI.confirmDialog({ title: "Delete Media Asset?", message: "Remove this asset from IndexedDB?", confirmLabel: "Delete", danger: true });
      if (!ok) return;
      await db.repos.media.delete(b.dataset.delMedia);
      UI.toast("Asset deleted");
      renderMedia();
    }));
  }

  // --- 5. CAMPAIGN MANAGER ---
  async function renderCampaigns() {
    const brands = await db.repos.brands.list();
    const brand = brands.find((b) => b.id === activeBrandId) || brands[0];
    if (!brand) { $("appContent").innerHTML = UI.renderEmptyState({ badge: "No Brand", title: "Create a brand first", description: "Campaigns belong to a brand workspace." }); return; }

    const campaigns = Core.filterByBrand(await db.repos.campaigns.list(), brand.id);
    const posts = Core.filterByBrand(await db.repos.posts.list(), brand.id);
    const editing = editingCampaignId ? campaigns.find((c) => c.id === editingCampaignId) : null;
    const platOpts = Object.keys(Core.PLATFORM_LIMITS);
    const selPlats = editing?.platforms || ["Instagram Reels"];

    $("appContent").innerHTML = `
      <div class="grid-2">
        <div class="card">
          <div class="card-head">
            <h2 class="card-title">${editing ? "Edit Campaign" : "New Campaign"} — ${brand.name}</h2>
            ${editing ? `<button type="button" id="btnNewCamp" class="btn btn-secondary btn-xs">+ New</button>` : ""}
          </div>
          <form id="campForm" class="form-grid">
            <div class="field full"><label for="caName">Campaign Name *</label><input type="text" id="caName" required value="${editing?.name || ""}" placeholder="e.g. Summer Sunscreen Launch" /></div>
            <div class="field">
              <label for="caObj">Objective</label>
              <select id="caObj">
                ${Core.CAMPAIGN_OBJECTIVES.map((o) => `<option value="${o}" ${o === (editing?.objective || "Awareness") ? "selected" : ""}>${o}</option>`).join("")}
              </select>
            </div>
            <div class="field">
              <label for="caStatus">Status</label>
              <select id="caStatus">
                ${["Planned", "Active", "Paused", "Completed"].map((s) => `<option value="${s}" ${s === (editing?.status || "Planned") ? "selected" : ""}>${s}</option>`).join("")}
              </select>
            </div>
            <div class="field"><label for="caStart">Start Date</label><input type="date" id="caStart" value="${editing?.startDate || "2026-12-28"}" /></div>
            <div class="field"><label for="caEnd">End Date</label><input type="date" id="caEnd" value="${editing?.endDate || "2027-01-28"}" /></div>
            <div class="field"><label for="caPlannedPosts">Planned Posts</label><input type="text" id="caPlannedPosts" value="${editing?.plannedPosts ?? 8}" /></div>
            <div class="field"><label for="caBudget">Optional Budget (₹)</label><input type="text" id="caBudget" value="${editing?.budget ?? 15000}" /></div>
            <div class="field"><label for="caActualSpend">Actual Spend (₹)</label><input type="text" id="caActualSpend" value="${editing?.actualSpend ?? 0}" /></div>
            <div class="field"><label for="caAudience">Target Audience</label><input type="text" id="caAudience" value="${editing?.audience || ""}" placeholder="Tier-1 skincare buyers" /></div>
            <div class="field full"><label for="caThemes">Content Themes (comma-separated)</label><input type="text" id="caThemes" value="${(editing?.themes || []).join(", ")}" placeholder="Myth-busting, UGC, Offer" /></div>
            <div class="field full">
              <label>Platforms</label>
              <div class="check-row">
                ${platOpts.map((pl) => `<label class="check-pill"><input type="checkbox" name="caPlats" value="${pl}" ${selPlats.includes(pl) ? "checked" : ""} /> ${pl}</label>`).join("")}
              </div>
            </div>
            <div class="field full"><button type="submit" class="btn btn-primary">${editing ? "Save Campaign" : "Create Campaign"}</button></div>
          </form>
        </div>

        <div class="card">
          <div class="card-head"><h2 class="card-title">Planned vs. Actual Performance (${campaigns.length})</h2></div>
          <div style="display:flex; flex-direction:column; gap:12px;">
            ${campaigns.length === 0
              ? UI.renderEmptyState({ badge: "Empty", title: "No campaigns yet", description: "Create a campaign on the left and assign posts to it in Content Studio." })
              : campaigns.map((c) => {
                  const st = Core.compareCampaignPlannedVsActual(c, posts);
                  return `
                    <div class="card" style="padding:14px; background:var(--surface-2);">
                      <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px; flex-wrap:wrap;">
                        <div>
                          <strong>${c.name}</strong> <span class="badge badge-violet">${c.objective || c.goal || "Awareness"}</span>
                          <div class="muted small">${c.startDate || "—"} → ${c.endDate || "—"} · Status: <strong>${c.status}</strong></div>
                        </div>
                        <div style="display:flex; gap:6px;">
                          <button type="button" class="btn btn-secondary btn-xs" data-edit-camp="${c.id}">Edit</button>
                          <button type="button" class="btn btn-danger btn-xs" data-del-camp="${c.id}">Delete</button>
                        </div>
                      </div>
                      <div class="muted small mt-8">
                        <strong>Posts:</strong> ${st.actualPosts} created / ${st.plannedPosts} planned (${st.postCompletionPct}% · ${st.publishedCount} Published) ·
                        <strong>Budget:</strong> ₹${st.actualSpend.toLocaleString("en-IN")} / ₹${st.budget.toLocaleString("en-IN")}
                      </div>
                    </div>
                  `;
                }).join("")
            }
          </div>
        </div>
      </div>
    `;

    $("btnNewCamp")?.addEventListener("click", () => { editingCampaignId = null; renderCampaigns(); });
    $("campForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const payload = {
        brandId: brand.id,
        name: $("caName").value.trim(),
        objective: $("caObj").value,
        status: $("caStatus").value,
        startDate: $("caStart").value,
        endDate: $("caEnd").value,
        plannedPosts: Number($("caPlannedPosts").value) || 0,
        budget: Number($("caBudget").value) || 0,
        actualSpend: Number($("caActualSpend").value) || 0,
        audience: $("caAudience").value.trim(),
        themes: $("caThemes").value.split(",").map((s) => s.trim()).filter(Boolean),
        platforms: Array.from(document.querySelectorAll('input[name="caPlats"]:checked')).map((x) => x.value)
      };
      if (editing) {
        await db.repos.campaigns.update(editing.id, payload);
        await Core.logActivity(db, { brandId: brand.id, action: `Updated campaign "${payload.name}"`, category: "campaign" });
        editingCampaignId = null;
        UI.toast("Campaign updated");
      } else {
        await db.repos.campaigns.create(payload);
        await Core.logActivity(db, { brandId: brand.id, action: `Created campaign "${payload.name}"`, category: "campaign" });
        UI.toast("Campaign created");
      }
      renderCampaigns();
    });

    document.querySelectorAll("[data-edit-camp]").forEach((b) => b.addEventListener("click", () => { editingCampaignId = b.dataset.editCamp; renderCampaigns(); }));
    document.querySelectorAll("[data-del-camp]").forEach((b) => b.addEventListener("click", async () => {
      const ok = await UI.confirmDialog({ title: "Delete Campaign?", message: "Remove this campaign from IndexedDB?", confirmLabel: "Delete", danger: true });
      if (!ok) return;
      await db.repos.campaigns.delete(b.dataset.delCamp);
      await Core.logActivity(db, { brandId: brand.id, action: `Deleted campaign`, category: "campaign" });
      if (editingCampaignId === b.dataset.delCamp) editingCampaignId = null;
      UI.toast("Campaign deleted");
      renderCampaigns();
    }));
  }

  // --- 6. HASHTAG MANAGER ---
  async function renderHashtags() {
    const brands = await db.repos.brands.list();
    const brand = brands.find((b) => b.id === activeBrandId) || brands[0];
    if (!brand) return;

    const q = searchQuery.toLowerCase();
    const collections = Core.filterByBrand(await db.repos.hashtags.list(), brand.id)
      .filter((h) => !q || (h.tag || "").toLowerCase().includes(q) || (h.niche || "").toLowerCase().includes(q));
    const posts = Core.filterByBrand(await db.repos.posts.list(), brand.id);
    const existingTagString = [
      ...collections.map((c) => c.tag || ""),
      ...posts.map((p) => p.hashtags || "")
    ].join(" ");
    const defaultTopic = (brand.pillars && brand.pillars[0]) || brand.industry || "Product Growth";
    const initSuggest = Intel ? Intel.suggestHashtags({ topic: defaultTopic, platform: "Instagram Reels", brand, existingHashtags: existingTagString }) : null;

    $("appContent").innerHTML = `
      <div class="card mb-12" style="margin-bottom:16px;">
        <div class="card-head">
          <h2 class="card-title">Hashtag Intelligence Generator</h2>
          <span class="badge badge-violet">${UI.esc(brand.name)}</span>
        </div>
        <p class="muted small">Topic-based Niche, Broad &amp; Branded hashtag suggestions with duplicate detection and alignment scoring (not live popularity or search volume).</p>
        <div class="form-grid mt-12">
          <div class="field"><label for="hsGenTopic">Topic / Campaign Focus</label><input type="text" id="hsGenTopic" value="${UI.esc(defaultTopic)}" placeholder="e.g. Niacinamide Barrier Routine" /></div>
          <div class="field">
            <label for="hsGenPlat">Target Platform</label>
            <select id="hsGenPlat">
              ${Object.keys(Core.PLATFORM_LIMITS).map((pl) => `<option value="${UI.esc(pl)}">${UI.esc(pl)}</option>`).join("")}
            </select>
          </div>
        </div>
        <div id="hsIntelBox" class="mt-12"></div>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-head"><h2 class="card-title">Create Hashtag Collection</h2><span class="badge badge-violet">${UI.esc(brand.name)}</span></div>
          <p class="muted small">Save reusable tag sets by niche and platform. No live hashtag popularity data is invented.</p>
          <form id="hashForm" class="form-grid mt-12">
            <div class="field"><label for="hsNiche">Collection / Niche Name *</label><input type="text" id="hsNiche" required placeholder="e.g. Acne Barrier Reels" /></div>
            <div class="field">
              <label for="hsPlatform">Platform</label>
              <select id="hsPlatform">
                ${Object.keys(Core.PLATFORM_LIMITS).map((pl) => `<option value="${UI.esc(pl)}">${UI.esc(pl)}</option>`).join("")}
              </select>
            </div>
            <div class="field full"><label for="hsTags">Hashtags (space or comma separated) *</label><textarea id="hsTags" rows="3" required placeholder="#IndianSkincare #Niacinamide #OilySkin"></textarea></div>
            <div class="field full"><button type="submit" class="btn btn-primary btn-sm">Save Collection</button></div>
          </form>
        </div>

        <div class="card">
          <div class="card-head"><h2 class="card-title">Saved Collections (${collections.length})</h2></div>
          ${collections.length === 0
            ? UI.renderEmptyState({ badge: "Empty", title: "No saved hashtag collections", description: "Save a collection on the left or copy suggested tags above." })
            : `<div style="display:flex; flex-direction:column; gap:10px;">
                ${collections.map((h) => `
                  <div class="card" style="padding:12px; background:var(--surface-2);">
                    <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
                      <div><strong>${UI.esc(h.niche || h.tier || "Collection")}</strong> <span class="badge badge-amber">${UI.esc(h.platform || "Instagram")}</span></div>
                      <div style="display:flex; gap:6px; flex-wrap:wrap;">
                        <button type="button" class="btn btn-secondary btn-xs" data-copy-col="${UI.esc(h.id)}">Copy</button>
                        <button type="button" class="btn btn-primary btn-xs" data-insert-hash="${UI.esc(h.id)}">Insert into Composer</button>
                        <button type="button" class="btn btn-danger btn-xs" data-del-hash="${UI.esc(h.id)}">Delete</button>
                      </div>
                    </div>
                    <div class="muted small mt-8" style="font-family:var(--font-mono); word-break:break-word;">${UI.esc(h.tag)}</div>
                  </div>
                `).join("")}
              </div>`
          }
        </div>
      </div>
    `;

    const renderIntelBox = () => {
      if (!Intel || !$("hsIntelBox")) return;
      const s = Intel.suggestHashtags({
        topic: $("hsGenTopic").value,
        platform: $("hsGenPlat").value,
        brand,
        existingHashtags: existingTagString
      });
      const renderGroup = (title, items) => `
        <div class="mt-12">
          <strong class="small">${title}</strong>
          <div class="tag-chip-row">
            ${items.map((it) => `
              <button type="button" class="tag-chip ${it.isDuplicate ? "dup" : ""}" data-pick-tag="${UI.esc(it.tag)}" title="${it.isDuplicate ? "Already used in workspace" : "Click to copy or append"}">
                <span>${UI.esc(it.tag)}</span>
                <span class="muted" style="font-size:10.5px;">${it.relevanceScore}%${it.isDuplicate ? " · dup" : ""}</span>
              </button>
            `).join("")}
          </div>
        </div>
      `;
      const recommendedLine = s.all.filter((x) => !x.isDuplicate).slice(0, 5).map((x) => x.tag).join(" ");
      $("hsIntelBox").innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; padding:10px 12px; border-radius:8px; background:var(--surface-2); border:1px solid var(--border);">
          <span class="small"><strong>${UI.esc(s.platform)} Target:</strong> ${UI.esc(s.recommendedRange)} · ${UI.esc(s.guidance)}</span>
          <div style="display:flex; gap:6px; flex-wrap:wrap;">
            <button type="button" id="btnCopyRecTags" class="btn btn-secondary btn-xs">Copy Top Set</button>
            <button type="button" id="btnSendRecTags" class="btn btn-primary btn-xs">Insert into Content Studio →</button>
          </div>
        </div>
        ${renderGroup("Niche Tags (High Intent)", s.categories.niche)}
        ${renderGroup("Broad Category Tags", s.categories.broad)}
        ${renderGroup("Branded Tags", s.categories.branded)}
        <div class="muted small mt-8">${UI.esc(s.disclaimer)}</div>
      `;

      document.querySelectorAll("[data-pick-tag]").forEach((b) => b.addEventListener("click", async () => {
        const tag = b.dataset.pickTag;
        $("hsTags").value = Core.insertHashtagsIntoExisting($("hsTags").value, tag);
        try { await navigator.clipboard.writeText(tag); UI.toast(`Copied & queued ${tag}`); }
        catch { UI.toast(`Added ${tag} to collection box`); }
      }));

      $("btnCopyRecTags")?.addEventListener("click", async () => {
        try { await navigator.clipboard.writeText(recommendedLine); UI.toast("Copied recommended hashtag set"); }
        catch { UI.toast("Clipboard unavailable"); }
      });

      $("btnSendRecTags")?.addEventListener("click", () => {
        pendingInsertHashtags = recommendedLine;
        location.hash = "#/composer";
        UI.toast("Inserted recommended hashtags into Content Studio");
      });
    };

    if (initSuggest) renderIntelBox();
    $("hsGenTopic")?.addEventListener("input", renderIntelBox);
    $("hsGenPlat")?.addEventListener("change", renderIntelBox);

    document.querySelectorAll("[data-copy-col]").forEach((b) => b.addEventListener("click", async () => {
      const col = await db.repos.hashtags.get(b.dataset.copyCol);
      if (!col) return;
      try { await navigator.clipboard.writeText(col.tag || ""); UI.toast("Copied collection hashtags"); }
      catch { UI.toast("Clipboard unavailable"); }
    }));

    $("hashForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const normalized = Core.normalizeHashtags($("hsTags").value).join(" ");
      await db.repos.hashtags.create({
        brandId: brand.id,
        niche: $("hsNiche").value.trim(),
        platform: $("hsPlatform").value,
        tag: normalized
      });
      UI.toast("Saved hashtag collection");
      renderHashtags();
    });

    document.querySelectorAll("[data-insert-hash]").forEach((b) => b.addEventListener("click", async () => {
      const col = await db.repos.hashtags.get(b.dataset.insertHash);
      if (!col) return;
      pendingInsertHashtags = col.tag;
      location.hash = "#/composer";
      UI.toast("Inserted hashtags into Content Studio");
    }));

    document.querySelectorAll("[data-del-hash]").forEach((b) => b.addEventListener("click", async () => {
      await db.repos.hashtags.delete(b.dataset.delHash);
      UI.toast("Deleted collection");
      renderHashtags();
    }));
  }

  // --- 7. COMPETITOR TRACKER ---
  async function renderCompetitors() {
    const brands = await db.repos.brands.list();
    const brand = brands.find((b) => b.id === activeBrandId) || brands[0];
    if (!brand) return;

    const q = searchQuery.toLowerCase();
    const obs = Core.filterByBrand(await db.repos.competitors.list(), brand.id)
      .filter((o) => !q || (o.name || "").toLowerCase().includes(q) || (o.handle || "").toLowerCase().includes(q) || (o.notes || "").toLowerCase().includes(q));
    const grouped = Core.groupCompetitorHistory(obs);

    // Build SVG follower comparison from recorded observations
    const maxFoll = Math.max(1000, ...obs.map((o) => Number(o.followers) || 0));
    const chartRows = obs.slice(-6);

    $("appContent").innerHTML = `
      <div class="grid-2">
        <div class="card">
          <div class="card-head"><h2 class="card-title">Log Competitor Observation</h2><span class="badge badge-amber">Manual Log Only</span></div>
          <p class="muted small">Record manual competitor snapshots over time. SocialPulse does not scrape platforms or claim real-time monitoring.</p>
          <form id="compForm" class="form-grid mt-12">
            <div class="field"><label for="coName">Competitor Name *</label><input type="text" id="coName" required placeholder="e.g. Minimalist" /></div>
            <div class="field"><label for="coHandle">Handle *</label><input type="text" id="coHandle" required placeholder="@beminimalist" /></div>
            <div class="field"><label for="coUrl">Profile URL</label><input type="url" id="coUrl" placeholder="https://instagram.com/..." /></div>
            <div class="field">
              <label for="coPlat">Platform</label>
              <select id="coPlat">
                ${Object.keys(Core.PLATFORM_LIMITS).map((pl) => `<option value="${pl}">${pl}</option>`).join("")}
              </select>
            </div>
            <div class="field"><label for="coFollowers">Followers (Observed)</label><input type="text" id="coFollowers" placeholder="125000" /></div>
            <div class="field"><label for="coFreq">Posting Frequency</label><input type="text" id="coFreq" placeholder="5 Reels/week" /></div>
            <div class="field"><label for="coFormats">Content Formats</label><input type="text" id="coFormats" placeholder="Reels, Carousels" /></div>
            <div class="field"><label for="coDate">Date of Observation</label><input type="date" id="coDate" value="2026-12-28" /></div>
            <div class="field full"><label for="coNotes">Engagement Observations &amp; Notes</label><textarea id="coNotes" rows="2" placeholder="High saves on ingredient breakdowns..."></textarea></div>
            <div class="field full"><button type="submit" class="btn btn-primary btn-sm">Record Observation</button></div>
          </form>
        </div>

        <div style="display:flex; flex-direction:column; gap:16px;">
          <div class="card">
            <div class="card-head"><h2 class="card-title">Recorded Observations Chart</h2><span class="badge badge-violet">${Object.keys(grouped).length} Handles</span></div>
            ${obs.length === 0
              ? UI.renderEmptyState({ badge: "No Data", title: "No competitor observations yet", description: "Record an observation on the left to plot manual follower snapshots." })
              : `<svg viewBox="0 0 430 175" width="100%" role="img" aria-label="Manual competitor follower observations">
                  ${chartRows.map((o, idx) => {
                    const y = 20 + idx * 26;
                    const foll = Number(o.followers) || 0;
                    const w = Math.max(8, (foll / maxFoll) * 190);
                    return `
                      <text x="4" y="${y + 4}" fill="currentColor" font-size="11">${UI.esc((o.handle || o.name || "").slice(0, 16))} (${UI.esc(o.observedDate || "—")})</text>
                      <rect x="180" y="${y - 7}" width="190" height="13" rx="4" fill="rgba(148,163,184,0.14)" />
                      <rect x="180" y="${y - 7}" width="${w}" height="13" rx="4" fill="#18181B" />
                      <text x="376" y="${y + 4}" fill="#52525B" font-size="11" font-family="Inter, sans-serif" font-weight="600">${foll ? foll.toLocaleString("en-IN") : "—"}</text>
                    `;
                  }).join("")}
                </svg>`
            }
          </div>

          <div class="card">
            <div class="card-head"><h2 class="card-title">Observation Log (${obs.length})</h2></div>
            ${obs.length === 0
              ? UI.renderEmptyState({ badge: "Empty", title: "No logged competitors", description: "Observations added for this brand will appear here." })
              : `<div class="table-wrap">
                  <table>
                    <thead><tr><th>Competitor</th><th>Observed</th><th>Freq &amp; Notes</th><th>Action</th></tr></thead>
                    <tbody>
                      ${obs.map((o) => `
                        <tr>
                          <td><strong>${UI.esc(o.name || o.handle)}</strong><div class="muted small">${UI.esc(o.handle)} · ${UI.esc(o.platform || "")}</div></td>
                          <td style="font-family:var(--font-mono); font-size:11.5px;">${UI.esc(o.observedDate || "—")}<div class="muted small">${o.followers ? Number(o.followers).toLocaleString("en-IN") : "—"}</div></td>
                          <td class="muted small">${UI.esc(o.frequency || "")} ${UI.esc(o.notes || "")}</td>
                          <td><button type="button" class="btn btn-danger btn-xs" data-del-comp="${UI.esc(o.id)}">Del</button></td>
                        </tr>
                      `).join("")}
                    </tbody>
                  </table>
                </div>`
            }
          </div>
        </div>
      </div>
    `;

    $("compForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      await db.repos.competitors.create({
        brandId: brand.id,
        name: $("coName").value.trim(),
        handle: $("coHandle").value.trim(),
        profileUrl: $("coUrl").value.trim(),
        platform: $("coPlat").value,
        followers: Number($("coFollowers").value) || 0,
        frequency: $("coFreq").value.trim(),
        formats: $("coFormats").value.trim(),
        observedDate: $("coDate").value,
        notes: $("coNotes").value.trim()
      });
      UI.toast("Recorded competitor observation");
      renderCompetitors();
    });

    document.querySelectorAll("[data-del-comp]").forEach((b) => b.addEventListener("click", async () => {
      await db.repos.competitors.delete(b.dataset.delComp);
      UI.toast("Deleted observation");
      renderCompetitors();
    }));
  }

  // --- 8. APPROVAL WORKFLOW & ACTIVITY HISTORY ---
  async function renderApprovals() {
    const brands = await db.repos.brands.list();
    const brand = brands.find((b) => b.id === activeBrandId) || brands[0];
    if (!brand) return;

    const posts = Core.filterByBrand(await db.repos.posts.list(), brand.id);
    const approvals = Core.filterByBrand(await db.repos.approvals.list(), brand.id);
    const logs = Core.filterByBrand(await db.repos.activityLogs.list(), brand.id).reverse();

    $("appContent").innerHTML = `
      <p class="muted small" style="margin:0 0 14px;">Local single-user approval workflow for client sign-off simulation (not real-time team collaboration).</p>
      <div class="grid-2">
        <div class="card">
          <div class="card-head"><h2 class="card-title">Review Queue (${posts.length} Posts)</h2></div>
          ${posts.length === 0
            ? UI.renderEmptyState({ badge: "Empty Queue", title: "No posts to review", description: "Create a post in Content Studio to submit it for review." })
            : `<div style="display:flex; flex-direction:column; gap:12px;">
                ${posts.map((p) => {
                  const ap = approvals.find((a) => a.postId === p.id);
                  const hist = ap?.history || [];
                  return `
                    <div class="card" style="padding:13px; background:var(--surface-2);">
                      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
                        <strong>${UI.esc(p.title)}</strong>
                        <span class="badge ${Core.statusBadgeClass(p.status)}">${UI.esc(p.status)}</span>
                      </div>
                      <div class="muted small mt-8">${UI.esc(p.platform)} · Planned: ${UI.esc(p.scheduledDate || "Unscheduled")}</div>
                      <div class="form-grid mt-8">
                        <input type="text" placeholder="Reviewer name" value="Brand Lead" id="revName_${UI.esc(p.id)}" />
                        <input type="text" placeholder="Reviewer comment..." id="revComment_${UI.esc(p.id)}" />
                      </div>
                      <div style="display:flex; gap:6px; flex-wrap:wrap; margin-top:8px;">
                        <button type="button" class="btn btn-secondary btn-xs" data-app-act="In Review" data-post="${UI.esc(p.id)}">Submit for Review</button>
                        <button type="button" class="btn btn-primary btn-xs" data-app-act="Approved" data-post="${UI.esc(p.id)}">Approve</button>
                        <button type="button" class="btn btn-danger btn-xs" data-app-act="Changes Requested" data-post="${UI.esc(p.id)}">Request Changes</button>
                      </div>
                      ${hist.length > 0 ? `<div class="muted small mt-8">History (${hist.length}): ${hist.map((h) => `${UI.esc(h.decision)} (${UI.esc(h.reviewer)} · ${UI.esc((h.timestamp || "").slice(0, 10))}${h.comment ? ` — "${UI.esc(h.comment)}"` : ""})`).join(" → ")}</div>` : ""}
                    </div>
                  `;
                }).join("")}
              </div>`
          }
        </div>

        <div class="card">
          <div class="card-head"><h2 class="card-title">Full Activity History (${logs.length})</h2><span class="badge badge-emerald">Timestamped</span></div>
          ${logs.length === 0
            ? UI.renderEmptyState({ badge: "No Logs", title: "No activity recorded yet", description: "Creates, edits, approvals, and media uploads appear here." })
            : `<div class="table-wrap">
                <table>
                  <thead><tr><th>Action</th><th>Actor</th><th>Time</th></tr></thead>
                  <tbody>
                    ${logs.map((l) => `
                      <tr>
                        <td>${UI.esc(l.action)}</td>
                        <td class="muted">${UI.esc(l.actor || "User")}</td>
                        <td style="font-family:var(--font-mono); font-size:11px;">${UI.esc((l.timestamp || l.createdAt || "").slice(0, 16).replace("T", " "))}</td>
                      </tr>
                    `).join("")}
                  </tbody>
                </table>
              </div>`
          }
        </div>
      </div>
    `;

    document.querySelectorAll("[data-app-act]").forEach((b) => b.addEventListener("click", async () => {
      const postId = b.dataset.post;
      const decision = b.dataset.appAct;
      const reviewer = $(`revName_${postId}`)?.value.trim() || "Reviewer";
      const comment = $(`revComment_${postId}`)?.value.trim() || "";
      await Core.processApprovalDecision(db, { brandId: brand.id, postId, decision, reviewer, comment });
      UI.toast(`Status updated: ${decision}`);
      renderApprovals();
    }));
  }

  // --- 9. ANALYTICS & REPORTING ---
  function renderTrendSvg(items, key, color, label) {
    if (!items.length) return `<p class="muted small">No data in range.</p>`;
    const maxV = Math.max(1, ...items.map((x) => Number(x[key]) || 0));
    const w = 380;
    const h = 114;
    const pts = items.map((x, i) => {
      const px = items.length === 1 ? w / 2 : 22 + (i / (items.length - 1)) * (w - 44);
      const py = h - 24 - ((Number(x[key]) || 0) / maxV) * (h - 42);
      return { px, py, val: Number(x[key]) || 0, date: x.date };
    });
    const poly = pts.map((p) => `${p.px.toFixed(1)},${p.py.toFixed(1)}`).join(" ");
    return `
      <svg viewBox="0 0 ${w} ${h}" width="100%" role="img" aria-label="${UI.esc(label)}">
        <line x1="16" y1="${h - 24}" x2="${w - 16}" y2="${h - 24}" stroke="currentColor" stroke-opacity="0.12" />
        <line x1="16" y1="${(h - 24) / 2 + 8}" x2="${w - 16}" y2="${(h - 24) / 2 + 8}" stroke="currentColor" stroke-opacity="0.08" stroke-dasharray="3 3" />
        <polyline fill="none" stroke="${color}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" points="${poly}" />
        ${pts.map((p) => `
          <g>
            <title>${UI.esc(p.date || "")}: ${p.val.toLocaleString("en-IN")}</title>
            <circle cx="${p.px}" cy="${p.py}" r="4.5" fill="${color}" />
          </g>
          <text x="${p.px}" y="${h - 6}" text-anchor="middle" fill="#71717A" font-size="9.5" font-family="Inter, sans-serif">${UI.esc((p.date || "").slice(5))}</text>
        `).join("")}
      </svg>
    `;
  }

  function renderBarSvg(groups, color) {
    if (!groups.length) return `<p class="muted small">No rows to compare.</p>`;
    const maxE = Math.max(1, ...groups.map((g) => g.engagement));
    return `
      <svg viewBox="0 0 400 ${Math.max(70, groups.length * 32 + 12)}" width="100%">
        ${groups.map((g, i) => {
          const y = 18 + i * 30;
          const bw = Math.max(6, (g.engagement / maxE) * 180);
          return `
            <g>
              <title>${UI.esc(g.label)}: ${g.engagement.toLocaleString("en-IN")} eng (${g.erByReach.toFixed(2)}% ER)</title>
              <text x="4" y="${y + 4}" fill="currentColor" font-size="11" font-family="Inter, sans-serif">${UI.esc(g.label.slice(0, 18))}</text>
              <rect x="145" y="${y - 7}" width="180" height="13" rx="4" fill="rgba(113,113,122,0.14)" />
              <rect x="145" y="${y - 7}" width="${bw}" height="13" rx="4" fill="${color}" />
              <text x="332" y="${y + 4}" fill="${color}" font-size="11" font-family="Inter, sans-serif" font-weight="600">${g.engagement} (${g.erByReach.toFixed(1)}%)</text>
            </g>
          `;
        }).join("")}
      </svg>
    `;
  }

  async function renderAnalytics() {
    const brands = await db.repos.brands.list();
    const brand = brands.find((b) => b.id === activeBrandId) || brands[0];
    if (!brand) { $("appContent").innerHTML = UI.renderEmptyState({ badge: "No Brand", title: "Create a brand first", description: "Analytics are isolated per brand." }); return; }

    const allAnalytics = Core.filterByBrand(await db.repos.analytics.list(), brand.id);
    const posts = Core.filterByBrand(await db.repos.posts.list(), brand.id);
    const campaigns = Core.filterByBrand(await db.repos.campaigns.list(), brand.id);

    const filters = { brandId: brand.id, platform: anFilterPlatform, campaignId: anFilterCampaign, dateFrom: anDateFrom, dateTo: anDateTo };
    const dash = Analytics.computeAnalyticsDashboard(allAnalytics, posts, campaigns, filters);
    const bestTime = Analytics.analyzeBestTimeToPost(allAnalytics, { brandId: brand.id, platform: anFilterPlatform });
    const k = dash.kpis;
    const sources = Array.from(new Set(allAnalytics.map((r) => r.source || "Manual")));
    const report = Analytics.buildReportModel(brand, dash, filters, sources);

    $("appContent").innerHTML = `
      <!-- Filter & Export Bar -->
      <div class="card no-print" style="margin-bottom:16px;">
        <div style="display:flex; justify-content:space-between; align-items:flex-end; gap:10px; flex-wrap:wrap;">
          <div style="display:flex; gap:10px; flex-wrap:wrap;">
            <div class="field"><label>Platform</label><select id="anPlat" style="width:155px;"><option value="all">All Platforms</option>${Object.keys(Core.PLATFORM_LIMITS).map((pl) => `<option value="${pl}" ${anFilterPlatform === pl ? "selected" : ""}>${pl}</option>`).join("")}</select></div>
            <div class="field"><label>Campaign</label><select id="anCamp" style="width:165px;"><option value="all">All Campaigns</option>${campaigns.map((c) => `<option value="${c.id}" ${anFilterCampaign === c.id ? "selected" : ""}>${c.name}</option>`).join("")}</select></div>
            <div class="field"><label>From</label><input type="date" id="anFrom" value="${anDateFrom}" style="width:140px;" /></div>
            <div class="field"><label>To</label><input type="date" id="anTo" value="${anDateTo}" style="width:140px;" /></div>
          </div>
          <div style="display:flex; gap:8px;">
            <button type="button" id="btnExportAnCsv" class="btn btn-secondary btn-sm">Export CSV</button>
            <button type="button" id="btnPrintAnPdf" class="btn btn-primary btn-sm">Print / Save PDF Report</button>
          </div>
        </div>
      </div>

      <!-- Branded Print Report Header -->
      <div class="card" style="margin-bottom:16px; border-left:4px solid var(--amber);">
        <div class="card-head">
          <div>
            <h2 class="card-title">${UI.esc(report.brandName)} (${UI.esc(report.brandHandle)}) — Performance Report</h2>
            <div class="muted small">Reporting Period: ${UI.esc(report.reportingPeriod)} · ${UI.esc(report.disclosure)}</div>
          </div>
          ${brand.isDemo ? `<span class="badge badge-amber">DEMO / SIMULATED</span>` : `<span class="badge badge-emerald">LOCAL DATA</span>`}
        </div>
        <div class="grid-4">
          <div class="kpi-card"><span class="kpi-label">Planned / Published</span><span class="kpi-val">${k.plannedPosts} / ${k.publishedPosts}</span><span class="kpi-sub">Consistency: ${k.publishingConsistency.toFixed(0)}%</span></div>
          <div class="kpi-card"><span class="kpi-label">Drafts / Pending Appr.</span><span class="kpi-val">${k.drafts} / ${k.pendingApprovals}</span><span class="kpi-sub">Workflow queue</span></div>
          <div class="kpi-card"><span class="kpi-label">Total Reach / Impr.</span><span class="kpi-val">${k.totalReach.toLocaleString("en-IN")}</span><span class="kpi-sub">Impr: ${k.totalImpressions.toLocaleString("en-IN")}</span></div>
          <div class="kpi-card"><span class="kpi-label">Total Engagement</span><span class="kpi-val" style="color:var(--amber);">${k.totalEngagement.toLocaleString("en-IN")}</span><span class="kpi-sub">Likes+Comm+Shares+Saves</span></div>
          <div class="kpi-card"><span class="kpi-label">Avg ER (By Reach)</span><span class="kpi-val" style="color:var(--emerald);">${k.avgErByReach.toFixed(2)}%</span><span class="kpi-sub">Engagement / Reach</span></div>
          <div class="kpi-card"><span class="kpi-label">Avg ER (By Followers)</span><span class="kpi-val">${k.avgErByFollowers.toFixed(2)}%</span><span class="kpi-sub">Followers: ${k.latestFollowers.toLocaleString("en-IN")}</span></div>
          <div class="kpi-card"><span class="kpi-label">Follower Growth</span><span class="kpi-val" style="color:var(--violet);">${k.followerGrowth >= 0 ? "+" : ""}${k.followerGrowth.toLocaleString("en-IN")}</span><span class="kpi-sub">Current − Previous</span></div>
          <div class="kpi-card"><span class="kpi-label">Publishing Consistency</span><span class="kpi-val">${k.publishingConsistency.toFixed(0)}%</span><span class="kpi-sub">Published / Planned</span></div>
        </div>
      </div>

      <!-- 7 Visualizations -->
      <div class="grid-3" style="margin-bottom:16px;">
        <div class="card"><h3 class="card-title">Reach Trend</h3>${renderTrendSvg(dash.trends, "reach", "#18181B", "Reach trend")}</div>
        <div class="card"><h3 class="card-title">Engagement Trend</h3>${renderTrendSvg(dash.trends, "engagement", "#52525B", "Engagement trend")}</div>
        <div class="card"><h3 class="card-title">Follower Growth</h3>${renderTrendSvg(dash.trends, "followers", "#71717A", "Follower growth")}</div>
      </div>

      <div class="grid-2" style="margin-bottom:16px;">
        <div class="card"><h3 class="card-title">Platform Comparison (Eng &amp; ER%)</h3>${renderBarSvg(dash.platformBreakdown, "#18181B")}</div>
        <div class="card"><h3 class="card-title">Content Format Comparison (Eng &amp; ER%)</h3>${renderBarSvg(dash.formatBreakdown, "#52525B")}</div>
      </div>

      <div class="grid-2" style="margin-bottom:16px;">
        <div class="card">
          <h3 class="card-title">Top-Performing Posts</h3>
          <div class="table-wrap"><table><thead><tr><th>Post / Date</th><th>Platform</th><th>Reach</th><th>Eng.</th><th>ER%</th></tr></thead><tbody>
            ${dash.topPosts.map((p) => `<tr><td><strong>${UI.esc(p.title)}</strong><div class="muted small">${UI.esc(p.source)}</div></td><td>${UI.esc(p.platform)}</td><td>${p.reach.toLocaleString("en-IN")}</td><td>${p.engagement}</td><td>${p.erByReach.toFixed(2)}%</td></tr>`).join("")}
          </tbody></table></div>
        </div>
        <div class="card">
          <h3 class="card-title">Campaign Comparison &amp; Recommendations</h3>
          <div class="table-wrap"><table><thead><tr><th>Campaign</th><th>Objective</th><th>Reach</th><th>Eng.</th><th>ER%</th></tr></thead><tbody>
            ${dash.campaignComparison.map((c) => `<tr><td><strong>${UI.esc(c.name)}</strong></td><td>${UI.esc(c.objective)}</td><td>${c.reach.toLocaleString("en-IN")}</td><td>${c.engagement}</td><td>${c.erByReach.toFixed(2)}%</td></tr>`).join("")}
          </tbody></table></div>
          <div class="muted small mt-12"><strong>Recommendations:</strong> ${report.recommendations.join(" ")}</div>
        </div>
      </div>

      <!-- Best Time to Post & Publishing Heatmap -->
      <div class="card" style="margin-bottom:16px;">
        <div class="card-head">
          <div>
            <h3 class="card-title">Best Time to Post &amp; Publishing Heatmap</h3>
            <div class="muted small">${UI.esc(bestTime.confidenceReason)}</div>
          </div>
          <span class="badge ${bestTime.hasEnoughTimeData ? "badge-emerald" : "badge-amber"}">Confidence: ${UI.esc(bestTime.confidence)}</span>
        </div>
        <div class="grid-2">
          <div>
            <strong class="small">Weekday × Time-of-Day Heatmap (Avg ER%)</strong>
            <div class="heatmap-grid">
              <div class="hm-head">Day</div>
              ${Analytics.TIME_WINDOWS.map((w) => `<div class="hm-head">${UI.esc(w.short)}</div>`).join("")}
              ${Analytics.WEEKDAYS.map((day) => `
                <div class="hm-day">${day}</div>
                ${Analytics.TIME_WINDOWS.map((w) => {
                  const cell = bestTime.heatmap.find((c) => c.day === day && c.windowKey === w.key);
                  const cls = !cell || cell.count === 0 ? "" : cell.avgEr >= 3 ? "lv2" : "lv1";
                  const txt = cell && cell.count > 0 ? `${cell.avgEr.toFixed(1)}%` : "—";
                  return `<div class="hm-cell ${cls}" title="${day} ${w.label}: ${cell?.count || 0} post(s), ${cell ? cell.avgEngagement.toFixed(0) : 0} avg eng">${txt}</div>`;
                }).join("")}
              `).join("")}
            </div>
          </div>
          <div>
            <strong class="small">Engagement by Weekday &amp; Top Windows</strong>
            <div class="score-bars">
              ${(() => {
                const maxWdEng = Math.max(1, ...bestTime.weekdayStats.map((d) => d.avgEngagement));
                return bestTime.weekdayStats.map((d) => `
                  <div class="score-row">
                    <span>${d.day} (${d.count})</span>
                    <div class="score-track"><div class="score-fill" style="width:${d.count ? Math.round((d.avgEngagement / maxWdEng) * 100) : 0}%;"></div></div>
                    <span style="text-align:right;">${d.count ? d.avgEngagement.toFixed(0) : "—"}</span>
                  </div>
                `).join("");
              })()}
            </div>
            ${bestTime.topSlots.length
              ? `<div class="muted small mt-12"><strong>Top Recorded Slots:</strong> ${bestTime.topSlots.slice(0, 3).map((s) => `${s.day} ${s.windowLabel} (${s.avgEr.toFixed(2)}% ER)`).join(" · ")}</div>`
              : `<div class="muted small mt-12">Log manual analytics entries with Posting Time below to unlock time-window rankings.</div>`
            }
          </div>
        </div>
      </div>

      <!-- Manual Entry + CSV Import -->
      <div class="grid-2 no-print">
        <div class="card">
          <div class="card-head"><h3 class="card-title">Manual Analytics Entry</h3><span class="badge badge-emerald">IndexedDB</span></div>
          <form id="anManualForm" class="form-grid">
            <div class="field"><label>Date *</label><input type="date" id="amDate" required value="2026-12-28" /></div>
            <div class="field"><label>Posting Time (for Best-Time)</label><input type="time" id="amTime" value="18:30" /></div>
            <div class="field"><label>Source</label><input type="text" id="amSource" value="Manual (Instagram Insights)" /></div>
            <div class="field"><label>Platform</label><select id="amPlat">${Object.keys(Core.PLATFORM_LIMITS).map((pl) => `<option value="${pl}">${pl}</option>`).join("")}</select></div>
            <div class="field"><label>Format</label><select id="amFmt">${["Reel", "Carousel", "Static Post", "Story"].map((f) => `<option value="${f}">${f}</option>`).join("")}</select></div>
            <div class="field full"><label>Post Title / Label</label><input type="text" id="amTitle" placeholder="e.g. Year-End Routine Reel" /></div>
            <div class="field"><label>Reach *</label><input type="text" id="amReach" required value="5000" /></div>
            <div class="field"><label>Impressions</label><input type="text" id="amImpr" value="6200" /></div>
            <div class="field"><label>Likes</label><input type="text" id="amLikes" value="180" /></div>
            <div class="field"><label>Comments</label><input type="text" id="amComm" value="20" /></div>
            <div class="field"><label>Shares</label><input type="text" id="amShares" value="15" /></div>
            <div class="field"><label>Saves</label><input type="text" id="amSaves" value="45" /></div>
            <div class="field"><label>Followers</label><input type="text" id="amFoll" value="12520" /></div>
            <div class="field"><label>Link Clicks / Video Views</label><input type="text" id="amClicks" value="40" /></div>
            <div class="field"><label>Campaign (Optional)</label><select id="amCamp"><option value="">Unassigned</option>${campaigns.map((c) => `<option value="${UI.esc(c.id)}">${UI.esc(c.name)}</option>`).join("")}</select></div>
            <div class="field"><label>Ad Spend (Optional ₹)</label><input type="text" id="amSpend" value="0" /></div>
            <div class="field"><label>Conversions (Optional)</label><input type="text" id="amConv" value="0" /></div>
            <div class="field"><label>Revenue (Optional ₹)</label><input type="text" id="amRev" placeholder="Leave blank if N/A" /></div>
            <div class="field full"><button type="submit" class="btn btn-primary btn-sm">Add Analytics Record</button></div>
          </form>
        </div>

        <div class="card">
          <div class="card-head"><h3 class="card-title">Structured CSV Import (Safe Non-Overwrite)</h3><span class="badge badge-violet">Preview &amp; Map</span></div>
          <p class="muted small">Upload or paste CSV (<code>Date,Platform,Post,Reach,Impressions,Likes,Comments,Shares,Saves,Followers,Clicks,Spend,Conversions,Revenue</code>).</p>
          <div class="field mt-8"><label>Associate Imported Rows With Campaign (Optional)</label><select id="anCsvCamp"><option value="">None / Unassigned</option>${campaigns.map((c) => `<option value="${UI.esc(c.id)}">${UI.esc(c.name)}</option>`).join("")}</select></div>
          <input type="file" id="anCsvFile" accept=".csv,text/csv" class="mt-8" />
          <textarea id="anCsvText" rows="4" class="mt-8" placeholder="Date,Platform,Post,Reach,Impressions,Likes,Comments,Shares,Saves,Followers&#10;2026-12-28,Instagram Reels,Year End Reel,14000,16500,450,35,60,120,12580"></textarea>
          <div style="display:flex; gap:8px; margin-top:8px;">
            <button type="button" id="btnPreviewAnCsv" class="btn btn-secondary btn-sm">Preview &amp; Validate CSV</button>
            ${csvPreviewState && csvPreviewState.validRows.length > 0 ? `<button type="button" id="btnCommitAnCsv" class="btn btn-primary btn-sm">Import ${csvPreviewState.validRows.length} Valid Row(s)</button>` : ""}
          </div>
          <div id="anCsvSummary" class="muted small mt-8">
            ${csvPreviewState
              ? (csvPreviewState.error
                  ? `<span style="color:var(--rose);">${UI.esc(csvPreviewState.error)}</span>`
                  : `Valid: <strong>${csvPreviewState.validRows.length}</strong> · Duplicates skipped: <strong>${csvPreviewState.duplicates.length}</strong> · Invalid rows: <strong>${csvPreviewState.invalidRows.length}</strong>${csvPreviewState.invalidRows.length ? `<div class="mt-8" style="color:var(--rose);">${csvPreviewState.invalidRows.slice(0, 4).map((ir) => `Row ${ir.rowNum}: ${UI.esc(ir.reason)}`).join("<br>")}</div>` : ""}`)
              : ""}
          </div>
        </div>
      </div>
    `;

    $("anPlat").addEventListener("change", (e) => { anFilterPlatform = e.target.value; renderAnalytics(); });
    $("anCamp").addEventListener("change", (e) => { anFilterCampaign = e.target.value; renderAnalytics(); });
    $("anFrom").addEventListener("change", (e) => { anDateFrom = e.target.value; renderAnalytics(); });
    $("anTo").addEventListener("change", (e) => { anDateTo = e.target.value; renderAnalytics(); });

    $("btnExportAnCsv").addEventListener("click", () => {
      const csv = Analytics.exportAnalyticsCsv(allAnalytics);
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
      a.download = `socialpulse-${brand.name.toLowerCase().replace(/[^a-z0-9]/g, "-")}-analytics.csv`;
      a.click();
      UI.toast("Exported analytics CSV");
    });

    $("btnPrintAnPdf").addEventListener("click", () => window.print());

    $("anManualForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      await db.repos.analytics.create({
        brandId: brand.id,
        date: $("amDate").value,
        postedTime: $("amTime")?.value || "",
        source: $("amSource").value.trim() || "Manual",
        platform: $("amPlat").value,
        format: $("amFmt").value,
        postTitle: $("amTitle").value.trim(),
        reach: Number($("amReach").value) || 0,
        impressions: Number($("amImpr").value) || 0,
        likes: Number($("amLikes").value) || 0,
        comments: Number($("amComm").value) || 0,
        shares: Number($("amShares").value) || 0,
        saves: Number($("amSaves").value) || 0,
        followers: Number($("amFoll").value) || 0,
        linkClicks: Number($("amClicks").value) || 0,
        campaignId: $("amCamp")?.value || "",
        spend: Number($("amSpend")?.value) || 0,
        conversions: Number($("amConv")?.value) || 0,
        revenue: $("amRev")?.value !== "" && $("amRev")?.value !== undefined ? Number($("amRev").value) : undefined
      });
      await Core.logActivity(db, { brandId: brand.id, action: `Logged manual analytics (${$("amDate").value})`, category: "analytics" });
      UI.toast("Added analytics record");
      renderAnalytics();
    });

    $("anCsvFile").addEventListener("change", (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      const r = new FileReader();
      r.onload = () => {
        $("anCsvText").value = String(r.result || "");
        csvPreviewState = Analytics.parseAnalyticsCsv($("anCsvText").value, null, allAnalytics);
        renderAnalytics();
      };
      r.readAsText(f);
    });

    $("btnPreviewAnCsv").addEventListener("click", () => {
      csvPreviewState = Analytics.parseAnalyticsCsv($("anCsvText").value, null, allAnalytics);
      renderAnalytics();
    });

    $("btnCommitAnCsv")?.addEventListener("click", async () => {
      if (!csvPreviewState || !csvPreviewState.validRows.length) return;
      const campId = $("anCsvCamp")?.value || "";
      let savedCount = 0;
      try {
        for (const row of csvPreviewState.validRows) {
          await db.repos.analytics.create({ ...row, brandId: brand.id, campaignId: campId || row.campaignId || "" });
          savedCount++;
        }
        await Core.logActivity(db, { brandId: brand.id, action: `Imported ${savedCount} analytics CSV rows`, category: "analytics" });
        UI.toast(`Imported ${savedCount} rows (skipped ${csvPreviewState.duplicates.length} duplicates)`);
        csvPreviewState = null;
        renderAnalytics();
      } catch (err) {
        UI.toast(`Import interrupted after ${savedCount} row(s): ${err?.message || "Storage error"}`);
      }
    });
  }

  function renderForecastSvg(fc) {
    if (!fc || !fc.canForecast) {
      return UI.renderEmptyState({
        badge: "Insufficient History",
        title: "Forecast Unavailable",
        description: fc?.reason || "At least 4 historical time periods are required."
      });
    }
    const allPts = [...fc.historical, ...fc.forecast];
    const w = 520;
    const h = 150;
    const pad = 22;
    const maxV = Math.max(1, ...allPts.map((p) => p.value));
    const stepX = allPts.length > 1 ? (w - pad * 2) / (allPts.length - 1) : 0;
    const coords = allPts.map((p, i) => ({
      x: pad + i * stepX,
      y: h - pad - (p.value / maxV) * (h - pad * 2),
      ...p
    }));
    const histCoords = coords.filter((c) => !c.isForecast);
    const fcCoords = [histCoords[histCoords.length - 1], ...coords.filter((c) => c.isForecast)];
    const histPath = histCoords.map((c, i) => `${i === 0 ? "M" : "L"}${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(" ");
    const fcPath = fcCoords.map((c, i) => `${i === 0 ? "M" : "L"}${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(" ");
    return `
      <svg viewBox="0 0 ${w} ${h}" style="width:100%; height:auto; display:block;" role="img" aria-label="Historical vs forecast trend">
        <path d="${histPath}" fill="none" stroke="var(--amber)" stroke-width="2.5" stroke-linecap="round" />
        <path d="${fcPath}" fill="none" stroke="var(--violet)" stroke-width="2.5" stroke-dasharray="6 4" stroke-linecap="round" />
        ${coords.map((c) => `<circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="3.5" fill="${c.isForecast ? "var(--violet)" : "var(--amber)"}"><title>${UI.esc(c.label)}: ${c.value}</title></circle>`).join("")}
      </svg>
      <div class="muted small mt-8">
        <span class="badge badge-amber">Historical (${fc.historical.length})</span>
        <span class="badge badge-violet">Projected (${fc.forecast.length})</span>
        Slope: <strong>${fc.slope >= 0 ? "+" : ""}${fc.slope}/period</strong> · R²: <strong>${fc.rSquared}</strong> (${UI.esc(fc.confidenceLabel)})
      </div>
      <div class="muted small mt-8">${UI.esc(fc.methodology)}</div>
    `;
  }

  // --- V0.7: ADVANCED ANALYTICS DASHBOARD ---
  async function renderAnalyticsPro() {
    const [clients, brands, campaigns, analytics] = await Promise.all([
      db.repos.clients.list(),
      db.repos.brands.list(),
      db.repos.campaigns.list(),
      db.repos.analytics.list()
    ]);

    const scopedBrandsForSelect = anProClient !== "all" ? Agency.getBrandsForClient(brands, anProClient) : brands;
    const dash = AnalyticsV7.computeAdvancedDashboard({
      clients,
      brands,
      campaigns,
      analytics,
      filters: {
        clientId: anProClient,
        brandId: anProBrand,
        platform: anProPlatform,
        campaignId: anProCampaign,
        dateFrom: anProFrom,
        dateTo: anProTo,
        comparePreset: anProCompare
      }
    });
    const quality = AnalyticsV7.auditAnalyticsDataQuality(dash.scopedRows);
    const k = dash.kpis;
    const cmpList = AnalyticsV7.compareEntities({ clients, brands, campaigns, analytics: dash.scopedRows, groupBy: anProGroupBy, dateFrom: anProFrom, dateTo: anProTo });
    const roiList = AnalyticsV7.computeCampaignRoi(campaigns, analytics, { brandId: anProBrand !== "all" ? anProBrand : "", dateFrom: anProFrom, dateTo: anProTo });
    const growth = AnalyticsV7.computeGrowthSeries(analytics, {
      granularity: anProGranularity,
      brandId: anProBrand !== "all" ? anProBrand : "",
      clientId: anProClient !== "all" ? anProClient : "",
      platform: anProPlatform,
      dateFrom: anProFrom,
      dateTo: anProTo,
      brands,
      clients
    });
    const anomalies = AnalyticsV7.detectAnomalies(analytics, {
      brandId: anProBrand !== "all" ? anProBrand : "",
      platform: anProPlatform,
      campaignId: anProCampaign,
      dateFrom: anProFrom,
      dateTo: anProTo
    });
    const forecast = AnalyticsV7.forecastMetricTrend(growth.series, { metric: anProForecastMetric, horizonPeriods: 3 });

    const fmtDelta = (val, suffix = "%") => {
      if (val === null || val === undefined) return "N/A";
      return `${val >= 0 ? "+" : ""}${val.toFixed(1)}${suffix}`;
    };

    const tabs = [
      { id: "overview", label: "Overview & Trends" },
      { id: "compare", label: "Client / Brand Compare" },
      { id: "roi", label: "Campaign ROI" },
      { id: "growth", label: "Audience & Growth" },
      { id: "anomalies", label: "Anomalies & Forecast" }
    ];

    $("appContent").innerHTML = `
      <div class="card" style="margin-bottom:14px;">
        <div style="display:flex; justify-content:space-between; align-items:flex-end; gap:10px; flex-wrap:wrap;">
          <div style="display:flex; gap:10px; flex-wrap:wrap;">
            <div class="field"><label>Client</label><select id="apClient" style="width:155px;"><option value="all">All Clients</option>${clients.map((c) => `<option value="${UI.esc(c.id)}" ${anProClient === c.id ? "selected" : ""}>${UI.esc(c.name)}</option>`).join("")}</select></div>
            <div class="field"><label>Brand</label><select id="apBrand" style="width:155px;"><option value="all">All Brands</option>${scopedBrandsForSelect.map((b) => `<option value="${UI.esc(b.id)}" ${anProBrand === b.id ? "selected" : ""}>${UI.esc(b.name)}</option>`).join("")}</select></div>
            <div class="field"><label>Platform</label><select id="apPlat" style="width:145px;"><option value="all">All Platforms</option>${Object.keys(Core.PLATFORM_LIMITS).map((pl) => `<option value="${pl}" ${anProPlatform === pl ? "selected" : ""}>${pl}</option>`).join("")}</select></div>
            <div class="field"><label>Campaign</label><select id="apCamp" style="width:155px;"><option value="all">All Campaigns</option>${campaigns.map((c) => `<option value="${UI.esc(c.id)}" ${anProCampaign === c.id ? "selected" : ""}>${UI.esc(c.name)}</option>`).join("")}</select></div>
            <div class="field"><label>From</label><input type="date" id="apFrom" value="${UI.esc(anProFrom)}" style="width:134px;" /></div>
            <div class="field"><label>To</label><input type="date" id="apTo" value="${UI.esc(anProTo)}" style="width:134px;" /></div>
            <div class="field"><label>Compare</label><select id="apCmp" style="width:135px;">
              <option value="auto" ${anProCompare === "auto" ? "selected" : ""}>Matching Period</option>
              <option value="prev7" ${anProCompare === "prev7" ? "selected" : ""}>Prev 7 Days</option>
              <option value="prev30" ${anProCompare === "prev30" ? "selected" : ""}>Prev 30 Days</option>
              <option value="prev90" ${anProCompare === "prev90" ? "selected" : ""}>Prev 90 Days</option>
            </select></div>
          </div>
          <div style="display:flex; gap:8px;">
            <a href="#/analytics" class="btn btn-secondary btn-sm">Log / Import Data</a>
            <a href="#/reports" class="btn btn-primary btn-sm">Open Reports</a>
          </div>
        </div>
        <div class="muted small mt-12" style="display:flex; gap:10px; flex-wrap:wrap; align-items:center;">
          <strong>Source Transparency (${quality.totalRows} rows):</strong>
          <span class="badge badge-emerald">Manual: ${quality.sources.manualCount}</span>
          <span class="badge badge-violet">Imported: ${quality.sources.importedCount}</span>
          <span class="badge badge-amber">Demo/Estimated: ${quality.sources.demoCount}</span>
          <span>Latest snapshot: <strong>${UI.esc(quality.latestDate)}</strong></span>
          <span>Missing clicks: <strong>${quality.gaps.missingClicks}</strong> · Missing followers: <strong>${quality.gaps.missingFollowers}</strong></span>
        </div>
      </div>

      <div style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:14px;">
        ${tabs.map((t) => `<button type="button" class="btn btn-sm ${anProTab === t.id ? "btn-primary" : "btn-secondary"}" data-ap-tab="${t.id}">${t.label}</button>`).join("")}
      </div>

      <div class="grid-4" style="margin-bottom:14px;">
        <div class="kpi-card"><span class="kpi-label">Total Reach</span><span class="kpi-val">${k.totalReach.toLocaleString("en-IN")}</span><span class="kpi-sub">Impr: ${k.totalImpressions.toLocaleString("en-IN")}${dash.previousPeriod?.available ? ` · Δ ${fmtDelta(dash.previousPeriod.deltas.reachPct)}` : ""}</span></div>
        <div class="kpi-card"><span class="kpi-label">Engagement &amp; ER</span><span class="kpi-val">${k.totalEngagement.toLocaleString("en-IN")}</span><span class="kpi-sub">ER by Reach: ${k.avgErByReach.toFixed(2)}%${dash.previousPeriod?.available ? ` · Δ ${fmtDelta(dash.previousPeriod.deltas.erDelta, " pts")}` : ""}</span></div>
        <div class="kpi-card"><span class="kpi-label">Clicks &amp; Conversions</span><span class="kpi-val">${k.totalClicks.toLocaleString("en-IN")}</span><span class="kpi-sub">Conv: ${k.totalConversions} · Spend: ₹${k.totalSpend.toLocaleString("en-IN")}</span></div>
        <div class="kpi-card"><span class="kpi-label">Follower Growth</span><span class="kpi-val">${k.followerGrowth === null ? "N/A" : `${k.followerGrowth >= 0 ? "+" : ""}${k.followerGrowth.toLocaleString("en-IN")}`}</span><span class="kpi-sub">${dash.previousPeriod ? (dash.previousPeriod.available ? `vs ${dash.previousPeriod.range}` : dash.previousPeriod.reason) : "Select dates for period Δ"}</span></div>
      </div>

      ${anProTab === "overview" ? `
        <div class="grid-2" style="margin-bottom:14px;">
          <div class="card"><div class="card-head"><h3 class="card-title">Reach Trend</h3><span class="badge badge-amber">Measured / Logged</span></div>${renderTrendSvg(dash.trendSeries, "reach", "#18181B", "Advanced reach trend")}</div>
          <div class="card"><div class="card-head"><h3 class="card-title">Engagement Trend</h3><span class="badge badge-violet">Likes + Comm + Shares + Saves</span></div>${renderTrendSvg(dash.trendSeries, "engagement", "#6D28D9", "Advanced engagement trend")}</div>
        </div>
        <div class="card">
          <div class="card-head"><h3 class="card-title">Platform Breakdown</h3><span class="muted small">Consistent ER = Engagement / Reach × 100</span></div>
          ${dash.platformBreakdown.length === 0 ? UI.renderEmptyState({ badge: "Empty", title: "No analytics rows in scope", description: "Adjust filters or log analytics records." }) : `
            <div class="table-wrap"><table><thead><tr><th>Platform</th><th>Rows</th><th>Reach</th><th>Impressions</th><th>Engagement</th><th>ER%</th><th>Clicks</th><th>Conversions</th></tr></thead><tbody>
              ${dash.platformBreakdown.map((p) => `<tr><td><strong>${UI.esc(p.platform)}</strong></td><td>${p.count}</td><td>${p.reach.toLocaleString("en-IN")}</td><td>${p.impressions.toLocaleString("en-IN")}</td><td>${p.engagement.toLocaleString("en-IN")}</td><td>${p.erByReach.toFixed(2)}%</td><td>${p.clicks.toLocaleString("en-IN")}</td><td>${p.conversions}</td></tr>`).join("")}
            </tbody></table></div>
          `}
        </div>
      ` : ""}

      ${anProTab === "compare" ? `
        <div class="card">
          <div class="card-head">
            <h3 class="card-title">Cross-Entity Comparison</h3>
            <select id="apGroupBy" style="width:165px;">
              <option value="brand" ${anProGroupBy === "brand" ? "selected" : ""}>Compare Brands</option>
              <option value="client" ${anProGroupBy === "client" ? "selected" : ""}>Compare Clients</option>
              <option value="platform" ${anProGroupBy === "platform" ? "selected" : ""}>Compare Platforms</option>
              <option value="campaign" ${anProGroupBy === "campaign" ? "selected" : ""}>Compare Campaigns</option>
            </select>
          </div>
          ${cmpList.length === 0 ? UI.renderEmptyState({ badge: "Empty", title: "No entities to compare", description: "Log or import analytics rows first." }) : `
            <div class="table-wrap"><table><thead><tr><th>Entity</th><th>Rows</th><th>Reach</th><th>Impr.</th><th>Eng.</th><th>ER%</th><th>Clicks</th><th>Conv.</th><th>Follower Δ</th><th>Comparability</th></tr></thead><tbody>
              ${cmpList.map((e) => `<tr><td><strong>${UI.esc(e.label)}</strong> ${e.isDemo ? `<span class="badge badge-amber">DEMO</span>` : ""}</td><td>${e.rows.length}</td><td>${e.reach.toLocaleString("en-IN")}</td><td>${e.impressions.toLocaleString("en-IN")}</td><td>${e.engagement.toLocaleString("en-IN")}</td><td>${e.erByReach.toFixed(2)}%</td><td>${e.clicks}</td><td>${e.conversions}</td><td>${e.followerGrowth === null ? "N/A" : `${e.followerGrowth >= 0 ? "+" : ""}${e.followerGrowth}`}</td><td><span class="badge ${e.comparable && e.missingFields.length === 0 ? "badge-emerald" : "badge-amber"}">${UI.esc(e.comparabilityNote)}</span></td></tr>`).join("")}
            </tbody></table></div>
          `}
        </div>
      ` : ""}

      ${anProTab === "roi" ? `
        <div class="card">
          <div class="card-head"><h3 class="card-title">Campaign ROI Intelligence</h3><span class="muted small">Zero-denominator protected · CTR, CPC, Conv Rate, CPA, ROAS</span></div>
          ${roiList.length === 0 ? UI.renderEmptyState({ badge: "Empty", title: "No campaigns found", description: "Create a campaign in Campaign Manager and associate analytics rows." }) : `
            <div class="table-wrap"><table><thead><tr><th>Campaign</th><th>Budget</th><th>Spend</th><th>Util%</th><th>Impr.</th><th>Clicks</th><th>CTR%</th><th>CPC</th><th>Conv.</th><th>Conv Rate</th><th>CPA</th><th>ROAS</th><th>Source</th></tr></thead><tbody>
              ${roiList.map((c) => `<tr>
                <td><strong>${UI.esc(c.name)}</strong><div class="muted small">${UI.esc(c.status)}</div></td>
                <td>${c.budget !== null ? `₹${c.budget.toLocaleString("en-IN")}` : "N/A"}</td>
                <td>₹${c.spend.toLocaleString("en-IN")}</td>
                <td>${c.budgetUtilization !== null ? `${c.budgetUtilization.toFixed(1)}%` : "N/A"}</td>
                <td>${c.impressions.toLocaleString("en-IN")}</td>
                <td>${c.clicks.toLocaleString("en-IN")}</td>
                <td>${c.ctr !== null ? `${c.ctr.toFixed(2)}%` : "N/A"}</td>
                <td>${c.cpc !== null ? `₹${c.cpc.toFixed(2)}` : "N/A"}</td>
                <td>${c.conversions}</td>
                <td>${c.conversionRate !== null ? `${c.conversionRate.toFixed(2)}%` : "N/A"}</td>
                <td>${c.cpa !== null ? `₹${c.cpa.toFixed(2)}` : "N/A"}</td>
                <td>${c.roas !== null ? `${c.roas.toFixed(2)}x` : "N/A"}</td>
                <td><span class="badge ${c.isDemo ? "badge-amber" : "badge-emerald"}">${UI.esc(c.dataSourceLabel)}</span></td>
              </tr>`).join("")}
            </tbody></table></div>
          `}
        </div>
      ` : ""}

      ${anProTab === "growth" ? `
        <div class="card" style="margin-bottom:14px;">
          <div class="card-head">
            <div><h3 class="card-title">Audience &amp; Follower Growth (${UI.esc(growth.trendDirection)})</h3><div class="muted small">${UI.esc(growth.explanation)}</div></div>
            <select id="apGran" style="width:130px;">
              <option value="daily" ${anProGranularity === "daily" ? "selected" : ""}>Daily</option>
              <option value="weekly" ${anProGranularity === "weekly" ? "selected" : ""}>Weekly</option>
              <option value="monthly" ${anProGranularity === "monthly" ? "selected" : ""}>Monthly</option>
            </select>
          </div>
          <div class="grid-3" style="margin-bottom:12px;">
            <div class="kpi-card"><span class="kpi-label">Net Follower Change</span><span class="kpi-val">${growth.netFollowerChange === null ? "N/A" : `${growth.netFollowerChange >= 0 ? "+" : ""}${growth.netFollowerChange}`}</span><span class="kpi-sub">Never inferred when missing</span></div>
            <div class="kpi-card"><span class="kpi-label">Follower Growth %</span><span class="kpi-val">${growth.followerGrowthRate === null ? "N/A" : `${growth.followerGrowthRate >= 0 ? "+" : ""}${growth.followerGrowthRate.toFixed(2)}%`}</span><span class="kpi-sub">First to latest snapshot</span></div>
            <div class="kpi-card"><span class="kpi-label">Engagement Growth %</span><span class="kpi-val">${growth.engGrowthRate === null ? "N/A" : `${growth.engGrowthRate >= 0 ? "+" : ""}${growth.engGrowthRate.toFixed(1)}%`}</span><span class="kpi-sub">First vs latest bucket</span></div>
          </div>
          ${renderTrendSvg(growth.series.map((s) => ({ date: s.period, followers: s.followers || 0 })), "followers", "#10B981", "Follower growth trend")}
          <div class="muted small mt-8">Honesty note: Demographic &amp; audience-interest breakdowns are intentionally omitted because no live platform audience API is connected.</div>
        </div>
        <div class="grid-2">
          <div class="card">
            <h3 class="card-title">Platform Audience Growth</h3>
            ${growth.platformGrowth.length === 0 ? UI.renderEmptyState({ badge: "Empty", title: "No follower snapshots", description: "Log follower counts in Manual Analytics Entry." }) : `<div class="table-wrap"><table><thead><tr><th>Platform</th><th>Snapshots</th><th>Latest</th><th>Net Δ</th><th>Growth %</th></tr></thead><tbody>${growth.platformGrowth.map((p) => `<tr><td><strong>${UI.esc(p.platform)}</strong></td><td>${p.snapshots}</td><td>${p.latestFollowers.toLocaleString("en-IN")}</td><td>${p.netChange === null ? "N/A" : `${p.netChange >= 0 ? "+" : ""}${p.netChange}`}</td><td>${p.growthPct === null ? "N/A" : `${p.growthPct.toFixed(2)}%`}</td></tr>`).join("")}</tbody></table></div>`}
          </div>
          <div class="card">
            <h3 class="card-title">Client Audience Growth</h3>
            ${growth.clientGrowth.length === 0 ? UI.renderEmptyState({ badge: "Empty", title: "No client snapshots", description: "Associate brands with clients and log follower counts." }) : `<div class="table-wrap"><table><thead><tr><th>Client</th><th>Snapshots</th><th>Latest</th><th>Net Δ</th><th>Growth %</th></tr></thead><tbody>${growth.clientGrowth.map((c) => `<tr><td><strong>${UI.esc(c.clientName)}</strong></td><td>${c.snapshots}</td><td>${c.latestFollowers.toLocaleString("en-IN")}</td><td>${c.netChange === null ? "N/A" : `${c.netChange >= 0 ? "+" : ""}${c.netChange}`}</td><td>${c.growthPct === null ? "N/A" : `${c.growthPct.toFixed(2)}%`}</td></tr>`).join("")}</tbody></table></div>`}
          </div>
        </div>
      ` : ""}

      ${anProTab === "anomalies" ? `
        <div class="grid-2">
          <div class="card">
            <div class="card-head"><h3 class="card-title">Statistical Anomaly Detection</h3><span class="badge badge-violet">Mean ± 1.75σ</span></div>
            ${!anomalies.hasEnoughData
              ? UI.renderEmptyState({ badge: "Baseline Needed", title: "Insufficient Data", description: anomalies.reason })
              : anomalies.anomalies.length === 0
                ? UI.renderEmptyState({ badge: "Normal", title: "No anomalies detected", description: `All ${anomalies.analyzedRows} analyzed rows fall within ±1.75 standard deviations.` })
                : `<div class="list-stack">${anomalies.anomalies.map((a) => `<div class="list-item" style="border-left:3px solid ${a.direction === "spike" ? "var(--emerald)" : "var(--rose)"};"><div><strong>${UI.esc(a.label)} (${UI.esc(a.direction.toUpperCase())})</strong><div class="muted small">${UI.esc(a.explanation)}</div></div><span class="badge ${a.severity === "High" ? "badge-rose" : "badge-amber"}">${UI.esc(a.severity)}</span></div>`).join("")}</div>`
            }
          </div>
          <div class="card">
            <div class="card-head">
              <h3 class="card-title">Linear Trend Projection (OLS)</h3>
              <select id="apFcMetric" style="width:140px;">
                <option value="engagement" ${anProForecastMetric === "engagement" ? "selected" : ""}>Engagement</option>
                <option value="reach" ${anProForecastMetric === "reach" ? "selected" : ""}>Reach</option>
                <option value="clicks" ${anProForecastMetric === "clicks" ? "selected" : ""}>Clicks</option>
              </select>
            </div>
            ${renderForecastSvg(forecast)}
          </div>
        </div>
      ` : ""}
    `;

    $("apClient").addEventListener("change", (e) => { anProClient = e.target.value; anProBrand = "all"; renderAnalyticsPro(); });
    $("apBrand").addEventListener("change", (e) => { anProBrand = e.target.value; renderAnalyticsPro(); });
    $("apPlat").addEventListener("change", (e) => { anProPlatform = e.target.value; renderAnalyticsPro(); });
    $("apCamp").addEventListener("change", (e) => { anProCampaign = e.target.value; renderAnalyticsPro(); });
    $("apFrom").addEventListener("change", (e) => { anProFrom = e.target.value; renderAnalyticsPro(); });
    $("apTo").addEventListener("change", (e) => { anProTo = e.target.value; renderAnalyticsPro(); });
    $("apCmp").addEventListener("change", (e) => { anProCompare = e.target.value; renderAnalyticsPro(); });
    $("apGroupBy")?.addEventListener("change", (e) => { anProGroupBy = e.target.value; renderAnalyticsPro(); });
    $("apGran")?.addEventListener("change", (e) => { anProGranularity = e.target.value; renderAnalyticsPro(); });
    $("apFcMetric")?.addEventListener("change", (e) => { anProForecastMetric = e.target.value; renderAnalyticsPro(); });
    document.querySelectorAll("[data-ap-tab]").forEach((b) => b.addEventListener("click", () => { anProTab = b.dataset.apTab; renderAnalyticsPro(); }));
  }

  // --- V0.7: CONTENT PERFORMANCE LAB ---
  async function renderContentLab() {
    const [clients, brands, campaigns, posts, analytics] = await Promise.all([
      db.repos.clients.list(),
      db.repos.brands.list(),
      db.repos.campaigns.list(),
      db.repos.posts.list(),
      db.repos.analytics.list()
    ]);

    const res = AnalyticsV7.analyzeContentPerformance({
      analytics,
      posts,
      brands,
      scorePostFn: Core.scorePost,
      filters: {
        clientId: labClient,
        brandId: labBrand,
        platform: labPlatform,
        campaignId: labCampaign,
        format: labFormat,
        dateFrom: labFrom,
        dateTo: labTo
      }
    });

    const formats = Array.from(new Set(["Reel", "Carousel", "Static Post", "Story", ...analytics.map((r) => r.format).filter(Boolean)]));

    $("appContent").innerHTML = `
      <div class="card" style="margin-bottom:14px;">
        <div style="display:flex; gap:10px; flex-wrap:wrap;">
          <div class="field"><label>Client</label><select id="lbClient" style="width:155px;"><option value="all">All Clients</option>${clients.map((c) => `<option value="${UI.esc(c.id)}" ${labClient === c.id ? "selected" : ""}>${UI.esc(c.name)}</option>`).join("")}</select></div>
          <div class="field"><label>Brand</label><select id="lbBrand" style="width:155px;"><option value="all">All Brands</option>${brands.map((b) => `<option value="${UI.esc(b.id)}" ${labBrand === b.id ? "selected" : ""}>${UI.esc(b.name)}</option>`).join("")}</select></div>
          <div class="field"><label>Platform</label><select id="lbPlat" style="width:145px;"><option value="all">All Platforms</option>${Object.keys(Core.PLATFORM_LIMITS).map((pl) => `<option value="${pl}" ${labPlatform === pl ? "selected" : ""}>${pl}</option>`).join("")}</select></div>
          <div class="field"><label>Format</label><select id="lbFmt" style="width:130px;"><option value="all">All Formats</option>${formats.map((f) => `<option value="${UI.esc(f)}" ${labFormat === f ? "selected" : ""}>${UI.esc(f)}</option>`).join("")}</select></div>
          <div class="field"><label>Campaign</label><select id="lbCamp" style="width:150px;"><option value="all">All Campaigns</option>${campaigns.map((c) => `<option value="${UI.esc(c.id)}" ${labCampaign === c.id ? "selected" : ""}>${UI.esc(c.name)}</option>`).join("")}</select></div>
          <div class="field"><label>From</label><input type="date" id="lbFrom" value="${UI.esc(labFrom)}" style="width:134px;" /></div>
          <div class="field"><label>To</label><input type="date" id="lbTo" value="${UI.esc(labTo)}" style="width:134px;" /></div>
        </div>
      </div>

      <div class="grid-4" style="margin-bottom:14px;">
        <div class="kpi-card"><span class="kpi-label">Analyzed Entries</span><span class="kpi-val">${res.totalAnalyzed}</span><span class="kpi-sub">Active days: ${res.consistency.activeDays}</span></div>
        <div class="kpi-card"><span class="kpi-label">Cadence / Week</span><span class="kpi-val">${res.consistency.entriesPerWeek}</span><span class="kpi-sub">Span: ${res.consistency.spanDays} day(s)</span></div>
        <div class="kpi-card"><span class="kpi-label">High + Standout (&ge;3% ER)</span><span class="kpi-val">${res.distribution.high + res.distribution.standout}</span><span class="kpi-sub">Standout (&ge;6%): ${res.distribution.standout}</span></div>
        <div class="kpi-card"><span class="kpi-label">Matched Quality Posts</span><span class="kpi-val">${res.hookCorrelationCount}</span><span class="kpi-sub">With CTA flag: ${res.ctaAvailableCount}</span></div>
      </div>

      <div class="grid-2" style="margin-bottom:14px;">
        <div class="card">
          <h3 class="card-title">Top-Performing Posts (by ER%)</h3>
          ${res.topPosts.length === 0 ? UI.renderEmptyState({ badge: "Empty", title: "No content metrics", description: "Log or import analytics entries." }) : `<div class="table-wrap"><table><thead><tr><th>Title</th><th>Platform</th><th>Format</th><th>ER%</th><th>Eng.</th><th>Quality</th></tr></thead><tbody>${res.topPosts.map((p) => `<tr><td><strong>${UI.esc(p.title)}</strong></td><td>${UI.esc(p.platform)}</td><td>${UI.esc(p.format)}</td><td>${p.erByReach.toFixed(2)}%</td><td>${p.engagement}</td><td>${p.qualityScore !== null ? `${p.qualityScore}/100` : "—"}</td></tr>`).join("")}</tbody></table></div>`}
        </div>
        <div class="card">
          <h3 class="card-title">Lowest-Performing Posts (by ER%)</h3>
          ${res.lowestPosts.length === 0 ? UI.renderEmptyState({ badge: "Empty", title: "No content metrics", description: "Log or import analytics entries." }) : `<div class="table-wrap"><table><thead><tr><th>Title</th><th>Platform</th><th>Format</th><th>ER%</th><th>Eng.</th><th>Source</th></tr></thead><tbody>${res.lowestPosts.map((p) => `<tr><td><strong>${UI.esc(p.title)}</strong></td><td>${UI.esc(p.platform)}</td><td>${UI.esc(p.format)}</td><td>${p.erByReach.toFixed(2)}%</td><td>${p.engagement}</td><td><span class="badge badge-amber">${UI.esc(p.sourceLabel)}</span></td></tr>`).join("")}</tbody></table></div>`}
        </div>
      </div>

      <div class="grid-3" style="margin-bottom:14px;">
        <div class="card">
          <h3 class="card-title">Format Comparison</h3>
          ${res.formatComparison.length === 0 ? `<p class="muted small">No data.</p>` : `<div class="table-wrap"><table><thead><tr><th>Format</th><th>Count</th><th>Avg ER%</th></tr></thead><tbody>${res.formatComparison.map((f) => `<tr><td><strong>${UI.esc(f.format)}</strong></td><td>${f.count}</td><td>${f.avgEr.toFixed(2)}%</td></tr>`).join("")}</tbody></table></div>`}
        </div>
        <div class="card">
          <h3 class="card-title">Content Pillar Comparison</h3>
          ${res.pillarComparison.length === 0 ? `<p class="muted small">No data.</p>` : `<div class="table-wrap"><table><thead><tr><th>Pillar</th><th>Count</th><th>Avg ER%</th></tr></thead><tbody>${res.pillarComparison.map((p) => `<tr><td><strong>${UI.esc(p.pillar)}</strong></td><td>${p.count}</td><td>${p.avgEr.toFixed(2)}%</td></tr>`).join("")}</tbody></table></div>`}
        </div>
        <div class="card">
          <h3 class="card-title">ER Distribution</h3>
          <div class="list-stack mt-8">
            <div class="list-item"><span>Standout (&ge; 6% ER)</span><strong>${res.distribution.standout}</strong></div>
            <div class="list-item"><span>High (3% – 6% ER)</span><strong>${res.distribution.high}</strong></div>
            <div class="list-item"><span>Moderate (1% – 3% ER)</span><strong>${res.distribution.moderate}</strong></div>
            <div class="list-item"><span>Low (&lt; 1% ER)</span><strong>${res.distribution.low}</strong></div>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-head"><h3 class="card-title">Observed Patterns (Correlation vs. Causation)</h3><span class="badge badge-violet">Analytical Guardrail</span></div>
        ${res.explanations.length === 0
          ? `<p class="muted small">Log at least 2 formats or linked Content Studio posts to surface observed correlation patterns.</p>`
          : `<ul class="muted small" style="padding-left:18px; margin:0;">${res.explanations.map((e) => `<li style="margin-bottom:6px;">${UI.esc(e)}</li>`).join("")}</ul>`
        }
      </div>
    `;

    $("lbClient").addEventListener("change", (e) => { labClient = e.target.value; renderContentLab(); });
    $("lbBrand").addEventListener("change", (e) => { labBrand = e.target.value; renderContentLab(); });
    $("lbPlat").addEventListener("change", (e) => { labPlatform = e.target.value; renderContentLab(); });
    $("lbFmt").addEventListener("change", (e) => { labFormat = e.target.value; renderContentLab(); });
    $("lbCamp").addEventListener("change", (e) => { labCampaign = e.target.value; renderContentLab(); });
    $("lbFrom").addEventListener("change", (e) => { labFrom = e.target.value; renderContentLab(); });
    $("lbTo").addEventListener("change", (e) => { labTo = e.target.value; renderContentLab(); });
  }

  // --- 10. CONTENT ASSISTANT ---
  async function renderAssistant() {
    const brands = await db.repos.brands.list();
    const brand = brands.find((b) => b.id === activeBrandId) || brands[0];
    const provider = Assistant.createContentProvider();

    const topicDefault = brand ? `${brand.industry || "Product"} Hero Offer` : "Product Launch";
    const out = await provider.generate({
      topic: topicDefault,
      platform: "Instagram Reels",
      tone: Assistant.TONE_SUGGESTIONS[0],
      pillar: Assistant.PILLAR_SUGGESTIONS[0],
      audience: brand?.audience || "Target buyers",
      objective: Assistant.OBJECTIVES[1],
      brandVoice: brand?.voice || "",
      brandName: brand?.name || ""
    });

    const renderResults = (res, platform) => {
      $("asstOutput").innerHTML = `
        <div class="card">
          <div class="card-head">
            <h3 class="card-title">Content Intelligence Output</h3>
            <span class="badge badge-amber">${UI.esc(res.providerLabel)}</span>
          </div>
          <p class="muted small"><strong>Platform Guidance (${UI.esc(platform)} · Limit ${res.platformGuidance.limit} chars):</strong> ${UI.esc(res.platformGuidance.guidance)}</p>

          <div class="mt-12">
            <strong>Hook Ideas</strong>
            <ul style="margin:6px 0 0; padding-left:18px; font-size:13px;">${(res.hooks || res.ideas).map((i) => `<li>${UI.esc(i)}</li>`).join("")}</ul>
          </div>

          <div class="mt-12">
            <strong>Short-Form &amp; Long-Form Variations</strong>
            <div style="display:flex; flex-direction:column; gap:8px; margin-top:6px;">
              ${[...(res.shortVariations || []).map((v, i) => ({ label: `Short-Form V${i + 1}`, text: v })), ...(res.longVariations || []).map((v, i) => ({ label: `Long-Form V${i + 1}`, text: v }))].map((item, idx) => `
                <div class="card" style="padding:10px; background:var(--surface-2);">
                  <div class="muted small" style="font-weight:600; margin-bottom:4px;">${UI.esc(item.label)}</div>
                  <div style="font-size:12.5px; white-space:pre-wrap;">${UI.esc(item.text)}</div>
                  <div style="display:flex; gap:6px; flex-wrap:wrap; margin-top:8px;">
                    <button type="button" class="btn btn-primary btn-xs" data-send-var="${idx}">Use in Content Studio →</button>
                    <button type="button" class="btn btn-secondary btn-xs" data-copy-var="${idx}">Copy</button>
                  </div>
                </div>
              `).join("")}
            </div>
          </div>

          <div class="mt-12">
            <strong>Recommended CTAs &amp; Pillars</strong>
            <div class="muted small mt-8">CTAs: ${res.ctas.map((c) => UI.esc(c)).join(" · ")}</div>
            <div class="muted small mt-8">Pillars: ${res.pillars.map((p) => UI.esc(p)).join(" · ")}</div>
          </div>
        </div>
      `;

      const allVarTexts = [...(res.shortVariations || []), ...(res.longVariations || [])];
      document.querySelectorAll("[data-copy-var]").forEach((b) => b.addEventListener("click", async () => {
        const txt = allVarTexts[Number(b.dataset.copyVar)] || "";
        try { await navigator.clipboard.writeText(txt); UI.toast("Copied caption variation"); }
        catch { UI.toast("Clipboard unavailable"); }
      }));

      document.querySelectorAll("[data-send-var]").forEach((b) => b.addEventListener("click", () => {
        const picked = allVarTexts[Number(b.dataset.sendVar)] || "";
        pendingAssistantDraft = {
          title: $("asTopic").value.trim() || "Assistant Draft",
          platform: $("asPlat").value,
          captions: picked ? [picked, ...allVarTexts.filter((x) => x !== picked).slice(0, 2)] : res.variations
        };
        editingPostId = null;
        location.hash = "#/composer";
        UI.toast("Loaded caption variations into Content Studio");
      }));
    };

    $("appContent").innerHTML = `
      <div class="grid-2">
        <div style="display:flex; flex-direction:column; gap:16px;">
          <div class="card">
            <div class="card-head"><h2 class="card-title">Brief &amp; Assistant Controls</h2><span class="badge badge-violet">${UI.esc(brand?.name || "Workspace")}</span></div>
            <p class="muted small">Provider abstraction ready for future LLM endpoints. Currently running local rule-based templates using your active brand voice (zero fake AI claims).</p>
            <form id="asstForm" class="form-grid mt-12">
              <div class="field full"><label>Topic / Offer *</label><input type="text" id="asTopic" value="${UI.esc(topicDefault)}" required /></div>
              <div class="field"><label>Platform</label><select id="asPlat">${Object.keys(Assistant.PLATFORM_GUIDANCE).map((p) => `<option value="${UI.esc(p)}">${UI.esc(p)}</option>`).join("")}</select></div>
              <div class="field"><label>Objective</label><select id="asObj">${(Assistant.OBJECTIVES || ["Engagement"]).map((o) => `<option value="${UI.esc(o)}">${UI.esc(o)}</option>`).join("")}</select></div>
              <div class="field"><label>Tone</label><select id="asTone">${Assistant.TONE_SUGGESTIONS.map((t) => `<option value="${UI.esc(t)}">${UI.esc(t)}</option>`).join("")}</select></div>
              <div class="field"><label>Content Pillar</label><select id="asPillar">${Assistant.PILLAR_SUGGESTIONS.map((p) => `<option value="${UI.esc(p)}">${UI.esc(p)}</option>`).join("")}</select></div>
              <div class="field full"><label>Target Audience</label><input type="text" id="asAud" value="${UI.esc(brand?.audience || "D2C shoppers")}" /></div>
              <div class="field full"><label>Brand Voice (from Brand Workspace)</label><input type="text" id="asVoice" value="${UI.esc(brand?.voice || "")}" placeholder="e.g. Clinical, transparent, zero hype" /></div>
              <div class="field full"><button type="submit" class="btn btn-primary btn-sm">Generate Hooks &amp; Variations</button></div>
            </form>
          </div>

          <div class="card">
            <div class="card-head"><h3 class="card-title">Caption Rewriter &amp; Tone Adjuster</h3><span class="badge badge-emerald">Rule-Based</span></div>
            <div class="field"><label for="rwInput">Paste Existing Draft</label><textarea id="rwInput" rows="3" placeholder="Paste any rough caption to adjust tone, line breaks, and CTA..."></textarea></div>
            <div style="display:flex; gap:8px; margin-top:8px; flex-wrap:wrap;">
              <button type="button" id="btnRewriteCap" class="btn btn-secondary btn-sm">Rewrite for Selected Tone &amp; Platform</button>
              <button type="button" id="btnSendRewrite" class="btn btn-primary btn-xs" style="display:none;">Send Rewrite to Studio →</button>
            </div>
            <div id="rwOutput" class="mt-8"></div>
          </div>
        </div>
        <div id="asstOutput"></div>
      </div>
    `;

    renderResults(out, "Instagram Reels");

    $("asstForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const res = await provider.generate({
        topic: $("asTopic").value,
        platform: $("asPlat").value,
        tone: $("asTone").value,
        pillar: $("asPillar").value,
        audience: $("asAud").value,
        objective: $("asObj").value,
        brandVoice: $("asVoice").value,
        brandName: brand?.name || ""
      });
      renderResults(res, $("asPlat").value);
    });

    let lastRewritten = "";
    $("btnRewriteCap")?.addEventListener("click", () => {
      const rw = provider.rewriteCaption({
        caption: $("rwInput").value,
        tone: $("asTone").value,
        platform: $("asPlat").value,
        objective: $("asObj").value,
        brandVoice: $("asVoice").value
      });
      lastRewritten = rw.rewritten;
      $("rwOutput").innerHTML = rw.rewritten
        ? `<div class="card" style="padding:10px; background:var(--surface-2); font-size:12.5px; white-space:pre-wrap;">${UI.esc(rw.rewritten)}</div><div class="muted small mt-8">${rw.notes.map((n) => UI.esc(n)).join(" ")}</div>`
        : `<div class="muted small">${UI.esc(rw.notes[0])}</div>`;
      $("btnSendRewrite").style.display = rw.rewritten ? "inline-flex" : "none";
    });

    $("btnSendRewrite")?.addEventListener("click", () => {
      if (!lastRewritten) return;
      pendingAssistantDraft = { title: $("asTopic").value.trim() || "Rewritten Post", platform: $("asPlat").value, captions: [lastRewritten] };
      editingPostId = null;
      location.hash = "#/composer";
      UI.toast("Loaded rewritten caption into Content Studio");
    });
  }

  // --- 11. PLATFORM INTEGRATION READINESS ---
  function renderIntegrations() {
    const adapters = Integrations.getAdapters();
    $("appContent").innerHTML = `
      <div class="card" style="margin-bottom:16px; border-left:4px solid var(--violet);">
        <h2 class="card-title">Integration Architecture Disclosure</h2>
        <p class="muted small" style="margin-top:6px;">
          SocialPulse runs 100% client-side on GitHub Pages. Real OAuth flows, token vaults, scheduled auto-publishing, and live Insights sync require a secure backend server—never store app secrets in browser code.
        </p>
      </div>
      <div class="grid-2">
        ${adapters.map((a) => `
          <div class="card">
            <div class="card-head">
              <h3 class="card-title">${a.name}</h3>
              <span class="badge badge-amber">${a.status}</span>
            </div>
            <div class="muted small"><strong>Capabilities:</strong> ${a.capabilities.join(" · ")}</div>
            <div class="muted small mt-8"><strong>Required Scopes:</strong> <code>${a.requiredPermissions.join("</code> <code>")}</code></div>
            <div class="muted small mt-8"><strong>Backend Requirement:</strong> ${a.backendRequirements}</div>
          </div>
        `).join("")}
      </div>
    `;
  }

  // --- SETTINGS, BACKUP & STORAGE ---
  async function renderSettings() {
    const counts = {};
    for (const s of db.stores) counts[s] = (await db.repos[s].list()).length;
    const theme = document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";

    const mediaItems = await db.repos.media.list();
    const mediaKb = mediaItems.reduce((sum, m) => sum + (Number(m.sizeKb) || 0), 0);
    let quotaText = "Unavailable in this browser";
    let warnHtml = "";
    if (navigator.storage && navigator.storage.estimate) {
      try {
        const est = await navigator.storage.estimate();
        const usedMb = ((est.usage || 0) / (1024 * 1024)).toFixed(2);
        const quotaMb = ((est.quota || 0) / (1024 * 1024)).toFixed(0);
        const pct = est.quota ? ((est.usage / est.quota) * 100).toFixed(2) : "0";
        quotaText = `${usedMb} MB used of ${quotaMb} MB (${pct}%)`;
        if (Number(pct) > 80 || mediaKb > 15360) {
          warnHtml = `<div class="badge badge-rose mt-8">Storage Warning: Consider exporting Media Archive &amp; pruning unused assets.</div>`;
        }
      } catch {}
    }
    const lastBackup = localStorage.getItem("socialpulse_last_backup") || "Never";

    $("appContent").innerHTML = `
      <div class="grid-2">
        <div class="card">
          <div class="card-head"><h2 class="card-title">Backup &amp; Restore (JSON)</h2><span class="badge badge-emerald">Last Backup: ${lastBackup}</span></div>
          <p class="muted small">Export full workspace JSON or a separate Media Archive. Imports validate schema and detect ID conflicts before writing.</p>
          <div style="display:flex; gap:8px; flex-wrap:wrap; margin-top:12px;">
            <button type="button" id="btnExportFull" class="btn btn-primary btn-sm">Export Workspace (.json)</button>
            <button type="button" id="btnExportMedia" class="btn btn-secondary btn-sm">Export Media Archive</button>
          </div>
          <div class="mt-12">
            <label class="muted small" for="bkImportFile">Import Workspace Backup (.json)</label>
            <input type="file" id="bkImportFile" accept=".json,application/json" class="mt-8" />
          </div>
          <div id="bkPreviewBox" class="mt-12">
            ${backupPreviewState
              ? (backupPreviewState.valid
                  ? `<div class="card" style="padding:12px; background:var(--surface-2);">
                      <div class="small"><strong>Backup Valid:</strong> ${backupPreviewState.totalIncoming} records · <strong>${backupPreviewState.conflicts}</strong> ID conflict(s)</div>
                      <div style="display:flex; gap:8px; margin-top:8px;">
                        <button type="button" id="btnImportMerge" class="btn btn-secondary btn-xs">Merge (Skip Conflicts)</button>
                        <button type="button" id="btnImportReplace" class="btn btn-danger btn-xs">Replace Workspace</button>
                      </div>
                    </div>`
                  : `<div class="badge badge-rose">${UI.esc(backupPreviewState.error)}</div>`)
              : ""}
          </div>
        </div>

        <div class="card">
          <div class="card-head"><h2 class="card-title">Storage Management &amp; Cleanup</h2><span class="badge badge-violet">IndexedDB v${db.meta.version}</span></div>
          <div class="muted small"><strong>Browser Quota:</strong> ${quotaText}</div>
          <div class="muted small mt-8"><strong>Uploaded Media Size:</strong> ${(mediaKb / 1024).toFixed(2)} MB (${mediaItems.length} files)</div>
          ${warnHtml}
          <div style="display:flex; gap:8px; flex-wrap:wrap; margin-top:14px;">
            <button type="button" id="btnSettingsTheme" class="btn btn-secondary btn-sm">Theme: ${theme === "dark" ? "Dark" : "Light"}</button>
            <button type="button" id="btnRestartOnboarding" class="btn btn-secondary btn-sm">Restart Onboarding</button>
            <button type="button" id="btnLoadDemoSafe" class="btn btn-secondary btn-sm">Load Demo Data (Safe)</button>
            <button type="button" id="btnRemoveDemoOnly" class="btn btn-secondary btn-sm">Remove Demo Only</button>
            <button type="button" id="btnClearLogs" class="btn btn-secondary btn-sm">Clear Activity Logs</button>
            <button type="button" id="btnResetDemo" class="btn btn-danger btn-sm">Full Reset to Demo</button>
          </div>
          <div class="table-wrap mt-12"><table><thead><tr><th>Repository</th><th>Records</th></tr></thead><tbody>
            ${db.stores.map((s) => `<tr><td><code>${s}</code></td><td style="font-family:var(--font-mono);">${counts[s]}</td></tr>`).join("")}
          </tbody></table></div>
        </div>
      </div>
    `;

    $("btnExportFull").addEventListener("click", async () => {
      const data = await Backup.exportWorkspace(db);
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
      a.download = `socialpulse-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      localStorage.setItem("socialpulse_last_backup", new Date().toLocaleDateString("en-IN"));
      UI.toast("Exported full workspace backup");
      renderSettings();
    });

    $("btnExportMedia").addEventListener("click", async () => {
      const data = await Backup.exportMediaArchive(db);
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
      a.download = `socialpulse-media-archive-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      UI.toast("Exported media archive");
    });

    $("bkImportFile").addEventListener("change", (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      const r = new FileReader();
      r.onload = async () => {
        try {
          const parsed = JSON.parse(String(r.result || "{}"));
          const preview = await Backup.previewBackupImport(db, parsed);
          backupPreviewState = { ...preview, payload: parsed };
        } catch {
          backupPreviewState = { valid: false, error: "Invalid JSON file." };
        }
        renderSettings();
      };
      r.readAsText(f);
    });

    $("btnImportMerge")?.addEventListener("click", async () => {
      const res = await Backup.importWorkspace(db, backupPreviewState.payload, "merge");
      backupPreviewState = null;
      await renderBrandSelector();
      UI.toast(`Merged ${res.imported} records (skipped ${res.skipped} conflicts)`);
      renderSettings();
    });

    $("btnImportReplace")?.addEventListener("click", async () => {
      const ok = await UI.confirmDialog({ title: "Replace Entire Workspace?", message: "This overwrites all existing IndexedDB records with the backup.", confirmLabel: "Replace Workspace", danger: true });
      if (!ok) return;
      const res = await Backup.importWorkspace(db, backupPreviewState.payload, "replace");
      backupPreviewState = null;
      await renderBrandSelector();
      UI.toast(`Restored ${res.imported} records`);
      renderSettings();
    });

    $("btnClearLogs").addEventListener("click", async () => {
      const ok = await UI.confirmDialog({ title: "Clear Activity Logs?", message: "Remove all activity log entries to free space?", confirmLabel: "Clear Logs", danger: true });
      if (!ok) return;
      await db.repos.activityLogs.clear();
      UI.toast("Activity logs cleared");
      renderSettings();
    });

    $("btnSettingsTheme").addEventListener("click", () => {
      const isLight = document.documentElement.getAttribute("data-theme") === "light";
      const next = DB.setThemePreference(isLight ? "dark" : "light");
      applyTheme(next);
      renderSettings();
      UI.toast(`Switched to ${next} mode`);
    });
    $("btnRestartOnboarding")?.addEventListener("click", () => {
      onboardingStepIdx = 0;
      setOnboardingState("pending");
      location.hash = "#/dashboard";
      UI.toast("Onboarding tour restarted");
    });

    $("btnLoadDemoSafe")?.addEventListener("click", async () => {
      await Demo.seedDemoData(db, { preserveExisting: true });
      await renderBrandSelector();
      UI.toast("Demo records loaded without removing your existing data");
      renderSettings();
    });

    $("btnRemoveDemoOnly")?.addEventListener("click", async () => {
      const ok = await UI.confirmDialog({
        title: "Remove Demo Records Only?",
        message: "Deletes only records marked as Demo while preserving all your own clients, brands, posts, campaigns, and analytics.",
        confirmLabel: "Remove Demo Only",
        danger: true
      });
      if (!ok) return;
      const count = await Demo.removeDemoData(db);
      await renderBrandSelector();
      UI.toast(`Removed ${count} demo record(s); your data was preserved`);
      renderSettings();
    });

    $("btnResetDemo").addEventListener("click", handleResetDemo);
  }

  // --- V0.9: HELP, DOCS & ABOUT ---
  async function renderHelp() {
    const obState = getOnboardingState();
    $("appContent").innerHTML = `
      <div class="card" style="margin-bottom:16px; border-left:4px solid var(--amber);">
        <div class="card-head">
          <div>
            <span class="badge badge-amber">Official Release · V1.0.0</span>
            <h2 class="card-title mt-8">About SocialPulse (V1.0.0)</h2>
            <div class="muted small">Local-First Social Media Management &amp; Agency Intelligence Platform</div>
          </div>
          <span class="badge badge-emerald">Local-First · GitHub Pages</span>
        </div>
        <p class="small">
          SocialPulse V1.0.0 brings agency-grade social media planning, multi-brand isolation, content quality scoring, campaign ROI analytics, statistical anomaly detection, and client-ready PDF/CSV reporting into a zero-backend browser workspace.
        </p>
        <div style="display:flex; gap:8px; flex-wrap:wrap; margin-top:10px;">
          <button type="button" id="btnHelpStartTour" class="btn btn-primary btn-sm">${obState === "pending" ? "Open Onboarding Tour" : "Restart Onboarding Tour"}</button>
          <a href="#/agency" class="btn btn-secondary btn-sm">Agency Overview</a>
          <a href="#/analytics-pro" class="btn btn-secondary btn-sm">Advanced Analytics</a>
          <a href="#/settings" class="btn btn-secondary btn-sm">Backup &amp; Demo Controls</a>
        </div>
      </div>

      <div class="grid-2" style="margin-bottom:16px;">
        <div class="card">
          <h3 class="card-title">Getting Started &amp; Workflows</h3>
          <ul class="small" style="padding-left:18px; margin:8px 0 0;">
            <li><strong>1. Agency &amp; Clients:</strong> Use <code>#/agency</code> and <code>#/clients</code> to organize retainers and tasks.</li>
            <li><strong>2. Brand Workspaces:</strong> Define voice, target audience, and content pillars in <code>#/brands</code>.</li>
            <li><strong>3. Content Studio &amp; Calendar:</strong> Draft multi-version captions with live 0–100 quality scoring in <code>#/composer</code> and schedule visually in <code>#/calendar</code>.</li>
            <li><strong>4. Analytics &amp; Reports:</strong> Log manual metrics or import CSVs in <code>#/analytics</code>, inspect ROI/anomalies/forecasts in <code>#/analytics-pro</code>, and export PDF/CSV reports in <code>#/reports</code>.</li>
          </ul>
        </div>
        <div class="card">
          <h3 class="card-title">Data Storage, Privacy &amp; Limitations</h3>
          <ul class="small" style="padding-left:18px; margin:8px 0 0;">
            <li><strong>100% Browser Storage:</strong> All records and uploaded media stay in your browser's <code>IndexedDB</code> and <code>localStorage</code>.</li>
            <li><strong>No Cloud Sync or Server Auth:</strong> SocialPulse is local-first and does not currently provide remote synchronization or multi-user authentication.</li>
            <li><strong>No Live Platform Publishing:</strong> <em>Scheduled</em> is a local planning status; no live social API tokens or auto-publishing are active.</li>
            <li><strong>Demo Workspace Isolation:</strong> Demo records are tagged <code>DEMO</code> and can be safely loaded or removed in <code>#/settings</code> without affecting your own records.</li>
          </ul>
        </div>
      </div>

      <div class="card">
        <div class="card-head"><h3 class="card-title">Release Notes &amp; Troubleshooting</h3><span class="badge badge-violet">v1.0.0</span></div>
        <div class="grid-2">
          <div>
            <strong class="small">Version History</strong>
            <ul class="muted small" style="padding-left:18px; margin:6px 0 0;">
              <li><strong>V0.1–V0.4:</strong> IndexedDB core, Content Studio, Calendar, Media, Campaigns, Analytics, PWA.</li>
              <li><strong>V0.5–V0.6:</strong> Content Quality Scoring, Best-Time Heatmap, Agency Clients, Tasks &amp; Reports.</li>
              <li><strong>V0.7–V0.8:</strong> Cross-entity comparisons, ROI engine, OLS Forecasting, Security &amp; Rollback hardening.</li>
              <li><strong>V0.9–V1.0.0:</strong> First-time onboarding, safe Demo Workspace isolation, Help/Docs hub &amp; Official V1.0.0 launch.</li>
            </ul>
          </div>
          <div>
            <strong class="small">Troubleshooting Tips</strong>
            <ul class="muted small" style="padding-left:18px; margin:6px 0 0;">
              <li>If a CSV import flags invalid rows, verify dates use <code>YYYY-MM-DD</code> and Reach is non-negative.</li>
              <li>Always export a <code>.json</code> backup in <code>#/settings</code> before clearing browser site data.</li>
              <li>To clear only sample records while keeping your work, use <strong>Remove Demo Only</strong> in <code>#/settings</code>.</li>
            </ul>
          </div>
        </div>
      </div>
    `;

    $("btnHelpStartTour")?.addEventListener("click", () => {
      onboardingStepIdx = 0;
      setOnboardingState("pending");
      location.hash = "#/dashboard";
    });
  }

  // --- V0.6: 13. AGENCY DASHBOARD ---
  async function renderAgencyDashboard() {
    const [clients, brands, campaigns, posts, analytics, tasks, activityLogs] = await Promise.all([
      db.repos.clients.list(),
      db.repos.brands.list(),
      db.repos.campaigns.list(),
      db.repos.posts.list(),
      db.repos.analytics.list(),
      db.repos.tasks.list(),
      db.repos.activityLogs.list()
    ]);

    const data = Agency.computeAgencyDashboard(
      { clients, brands, campaigns, posts, analytics, tasks, activityLogs },
      { clientId: agencyFilterClient, brandId: agencyFilterBrand, dateFrom: agencyDateFrom, dateTo: agencyDateTo }
    );
    const k = data.kpis;

    $("appContent").innerHTML = `
      <div class="card mb-12" style="margin-bottom:16px;">
        <div style="display:flex; justify-content:space-between; align-items:flex-end; gap:10px; flex-wrap:wrap;">
          <div style="display:flex; gap:10px; flex-wrap:wrap;">
            <div class="field"><label>Client</label><select id="agClient" style="width:185px;"><option value="all">All Clients</option>${clients.map((c) => `<option value="${UI.esc(c.id)}" ${agencyFilterClient === c.id ? "selected" : ""}>${UI.esc(c.name)}</option>`).join("")}</select></div>
            <div class="field"><label>Brand</label><select id="agBrand" style="width:185px;"><option value="all">All Brands</option>${brands.map((b) => `<option value="${UI.esc(b.id)}" ${agencyFilterBrand === b.id ? "selected" : ""}>${UI.esc(b.name)}</option>`).join("")}</select></div>
            <div class="field"><label>From</label><input type="date" id="agFrom" value="${UI.esc(agencyDateFrom)}" style="width:140px;" /></div>
            <div class="field"><label>To</label><input type="date" id="agTo" value="${UI.esc(agencyDateTo)}" style="width:140px;" /></div>
          </div>
          <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
            <span class="badge ${data.dataMix.userBrands > 0 ? "badge-emerald" : "badge-amber"}">${data.dataMix.userBrands} User · ${data.dataMix.demoBrands} Demo Brand(s)</span>
            <a href="#/clients" class="btn btn-primary btn-xs">+ Manage Clients</a>
          </div>
        </div>
      </div>

      <div class="grid-3" style="margin-bottom:16px;">
        <div class="kpi-card"><span class="kpi-label">Total Clients</span><span class="kpi-val">${k.totalClients}</span><span class="kpi-sub">${k.activeBrands} active brand(s)</span></div>
        <div class="kpi-card"><span class="kpi-label">Total Campaigns</span><span class="kpi-val">${k.totalCampaigns}</span><span class="kpi-sub">${k.openTasks} open task(s)</span></div>
        <div class="kpi-card"><span class="kpi-label">Scheduled / Pending Appr.</span><span class="kpi-val">${k.scheduledPosts} / ${k.pendingApprovals}</span><span class="kpi-sub">Internal planning queue</span></div>
      </div>
      <div class="grid-3" style="margin-bottom:16px;">
        <div class="kpi-card"><span class="kpi-label">Aggregate Engagement</span><span class="kpi-val">${k.aggregateEngagement.toLocaleString("en-IN")}</span><span class="kpi-sub">Likes+Comm+Shares+Saves</span></div>
        <div class="kpi-card"><span class="kpi-label">Total Reach</span><span class="kpi-val">${k.totalReach.toLocaleString("en-IN")}</span><span class="kpi-sub">Across scoped records</span></div>
        <div class="kpi-card"><span class="kpi-label">Avg ER (By Reach)</span><span class="kpi-val">${k.avgErByReach.toFixed(2)}%</span><span class="kpi-sub">Computed from stored rows</span></div>
      </div>

      <div class="card" style="margin-bottom:16px;">
        <div class="card-head"><h2 class="card-title">Client Performance Overview</h2><a href="#/reports" class="btn btn-secondary btn-xs">Open Agency Reports →</a></div>
        ${data.clientPerformance.length === 0
          ? UI.renderEmptyState({ badge: "No Clients", title: "No client accounts match filter", description: "Create a client in Client Management or clear filters." })
          : `<div class="table-wrap"><table><thead><tr><th>Client</th><th>Status</th><th>Brands</th><th>Posts (Sched.)</th><th>Pending Appr.</th><th>Reach</th><th>Eng.</th><th>ER%</th><th></th></tr></thead><tbody>
              ${data.clientPerformance.map((c) => `
                <tr>
                  <td><strong>${UI.esc(c.clientName)}</strong> ${c.isDemo ? `<span class="badge badge-amber">DEMO</span>` : ""}</td>
                  <td><span class="badge badge-emerald">${UI.esc(c.status)}</span></td>
                  <td>${c.brandCount}</td>
                  <td>${c.postCount} (${c.scheduledCount})</td>
                  <td>${c.pendingApprovals}</td>
                  <td>${c.reach.toLocaleString("en-IN")}</td>
                  <td>${c.engagement.toLocaleString("en-IN")}</td>
                  <td>${c.erByReach.toFixed(2)}%</td>
                  <td><button type="button" class="btn btn-secondary btn-xs" data-open-client="${UI.esc(c.clientId)}">Profile →</button></td>
                </tr>
              `).join("")}
            </tbody></table></div>`
        }
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-head"><h2 class="card-title">Upcoming Deadlines</h2><a href="#/tasks" class="btn btn-secondary btn-xs">All Tasks →</a></div>
          ${data.upcomingDeadlines.length === 0
            ? UI.renderEmptyState({ badge: "Clear", title: "No upcoming deadlines", description: "Tasks and scheduled posts appear here." })
            : `<div class="table-wrap"><table><thead><tr><th>Item</th><th>Type</th><th>Due Date</th><th>Status</th></tr></thead><tbody>
                ${data.upcomingDeadlines.map((d) => `<tr><td><strong>${UI.esc(d.title)}</strong></td><td>${UI.esc(d.kind)}</td><td style="font-family:var(--font-mono); font-size:12px;">${UI.esc(d.dueDate)}</td><td><span class="badge badge-amber">${UI.esc(d.status)}</span></td></tr>`).join("")}
              </tbody></table></div>`
          }
        </div>
        <div class="card">
          <div class="card-head"><h2 class="card-title">Recent Agency Activity</h2><a href="#/approvals" class="btn btn-secondary btn-xs">Full Logs →</a></div>
          ${data.recentActivity.length === 0
            ? UI.renderEmptyState({ badge: "No Logs", title: "No recent activity", description: "Actions across clients and brands appear here." })
            : `<div class="table-wrap"><table><thead><tr><th>Action</th><th>Actor</th></tr></thead><tbody>
                ${data.recentActivity.map((l) => `<tr><td>${UI.esc(l.action)}</td><td class="muted">${UI.esc(l.actor || "User")}</td></tr>`).join("")}
              </tbody></table></div>`
          }
        </div>
      </div>
    `;

    $("agClient").addEventListener("change", (e) => { agencyFilterClient = e.target.value; renderAgencyDashboard(); });
    $("agBrand").addEventListener("change", (e) => { agencyFilterBrand = e.target.value; renderAgencyDashboard(); });
    $("agFrom").addEventListener("change", (e) => { agencyDateFrom = e.target.value; renderAgencyDashboard(); });
    $("agTo").addEventListener("change", (e) => { agencyDateTo = e.target.value; renderAgencyDashboard(); });
    document.querySelectorAll("[data-open-client]").forEach((b) => b.addEventListener("click", () => {
      viewingClientId = b.dataset.openClient;
      clientProfileTab = "overview";
      location.hash = `#/clients/${viewingClientId}`;
    }));
  }

  // --- V0.6: 14. CLIENT MANAGEMENT & CLIENT PROFILE ---
  async function renderClients() {
    const [clients, brands, campaigns, posts, analytics, approvals, logs] = await Promise.all([
      db.repos.clients.list(),
      db.repos.brands.list(),
      db.repos.campaigns.list(),
      db.repos.posts.list(),
      db.repos.analytics.list(),
      db.repos.approvals.list(),
      db.repos.activityLogs.list()
    ]);

    const hashMatch = (location.hash || "").match(/^#\/clients\/([^/?]+)/);
    if (hashMatch && clients.some((c) => c.id === hashMatch[1])) {
      viewingClientId = hashMatch[1];
    } else if (!hashMatch) {
      viewingClientId = null;
    }

    if (viewingClientId) {
      const client = clients.find((c) => c.id === viewingClientId);
      if (!client) { viewingClientId = null; location.hash = "#/clients"; return; }
      const cBrands = Agency.getBrandsForClient(brands, client.id);
      const bIds = new Set(cBrands.map((b) => b.id));
      const cCampaigns = campaigns.filter((c) => bIds.has(c.brandId));
      const cPosts = posts.filter((p) => bIds.has(p.brandId));
      const cAn = analytics.filter((a) => bIds.has(a.brandId));
      const cLogs = logs.filter((l) => bIds.has(l.brandId)).reverse();
      const cReach = cAn.reduce((s, r) => s + (Number(r.reach) || 0), 0);
      const cEng = cAn.reduce((s, r) => s + Analytics.calcEngagement(r), 0);

      const tabs = [
        { key: "overview", label: "Overview" },
        { key: "brands", label: `Brands (${cBrands.length})` },
        { key: "campaigns", label: `Campaigns (${cCampaigns.length})` },
        { key: "calendar", label: `Calendar (${cPosts.length})` },
        { key: "analytics", label: `Analytics (${cAn.length})` },
        { key: "reports", label: "Reports" },
        { key: "approvals", label: `Approvals (${cPosts.filter((p) => p.status === "In Review" || p.status === "Changes Requested").length})` },
        { key: "logs", label: `Activity (${cLogs.length})` }
      ];

      let tabBody = "";
      if (clientProfileTab === "overview") {
        tabBody = `
          <div class="grid-2">
            <div class="card">
              <h3 class="card-title">Client Brief &amp; Contact</h3>
              <div class="muted small mt-8"><strong>Contact:</strong> ${UI.esc(client.contactName || "—")} · ${UI.esc(client.contactEmail || "—")} · ${UI.esc(client.contactPhone || "—")}</div>
              <div class="muted small mt-8"><strong>Industry:</strong> ${UI.esc(client.industry || "—")} · <strong>Start Date:</strong> ${UI.esc(client.startDate || "—")}</div>
              <div class="muted small mt-8"><strong>Description:</strong> ${UI.esc(client.description || "—")}</div>
              <div class="muted small mt-8"><strong>Target Audience:</strong> ${UI.esc(client.audience || "—")}</div>
              <div class="muted small mt-8"><strong>Objectives:</strong> ${UI.esc(client.objectives || "—")}</div>
              <div class="muted small mt-8"><strong>Notes:</strong> ${UI.esc(client.notes || "—")}</div>
            </div>
            <div class="card">
              <h3 class="card-title">Account Summary</h3>
              <div class="grid-2 mt-8">
                <div class="kpi-card"><span class="kpi-label">Brands</span><span class="kpi-val">${cBrands.length}</span></div>
                <div class="kpi-card"><span class="kpi-label">Posts</span><span class="kpi-val">${cPosts.length}</span></div>
                <div class="kpi-card"><span class="kpi-label">Total Reach</span><span class="kpi-val">${cReach.toLocaleString("en-IN")}</span></div>
                <div class="kpi-card"><span class="kpi-label">Total Eng.</span><span class="kpi-val">${cEng.toLocaleString("en-IN")}</span></div>
              </div>
            </div>
          </div>
        `;
      } else if (clientProfileTab === "brands") {
        tabBody = `<div class="card"><h3 class="card-title">Associated Brand Workspaces</h3>${cBrands.length === 0 ? UI.renderEmptyState({ badge: "None", title: "No linked brands", description: "Link a brand in Brand Workspaces." }) : `<div class="table-wrap"><table><thead><tr><th>Brand</th><th>Handle</th><th>Industry</th><th>Action</th></tr></thead><tbody>${cBrands.map((b) => `<tr><td><strong>${UI.esc(b.name)}</strong></td><td>${UI.esc(b.handle || "—")}</td><td>${UI.esc(b.industry || "—")}</td><td><button type="button" class="btn btn-secondary btn-xs" data-switch-br="${UI.esc(b.id)}">Open Workspace →</button></td></tr>`).join("")}</tbody></table></div>`}</div>`;
      } else if (clientProfileTab === "campaigns") {
        tabBody = `<div class="card"><h3 class="card-title">Client Campaigns</h3>${cCampaigns.length === 0 ? UI.renderEmptyState({ badge: "None", title: "No campaigns", description: "Create a campaign for one of this client's brands." }) : `<div class="table-wrap"><table><thead><tr><th>Campaign</th><th>Objective</th><th>Status</th><th>Budget</th></tr></thead><tbody>${cCampaigns.map((c) => `<tr><td><strong>${UI.esc(c.name)}</strong></td><td>${UI.esc(c.objective || "—")}</td><td>${UI.esc(c.status || "Active")}</td><td>${c.budget ? "₹" + Number(c.budget).toLocaleString("en-IN") : "—"}</td></tr>`).join("")}</tbody></table></div>`}</div>`;
      } else if (clientProfileTab === "calendar") {
        tabBody = `<div class="card"><div class="card-head"><h3 class="card-title">Client Content Schedule</h3><a href="#/calendar" class="btn btn-secondary btn-xs">Open Full Calendar →</a></div>${cPosts.length === 0 ? UI.renderEmptyState({ badge: "Empty", title: "No posts scheduled", description: "Plan posts in Content Studio." }) : `<div class="table-wrap"><table><thead><tr><th>Post</th><th>Platform</th><th>Status</th><th>Planned</th></tr></thead><tbody>${cPosts.map((p) => `<tr><td><strong>${UI.esc(p.title)}</strong></td><td>${UI.esc(p.platform)}</td><td><span class="badge ${Core.statusBadgeClass(p.status)}">${UI.esc(p.status)}</span></td><td>${UI.esc(p.scheduledDate || "—")}</td></tr>`).join("")}</tbody></table></div>`}</div>`;
      } else if (clientProfileTab === "analytics") {
        tabBody = `<div class="card"><h3 class="card-title">Client Analytics Log</h3>${cAn.length === 0 ? UI.renderEmptyState({ badge: "Empty", title: "No analytics records", description: "Log or import analytics in Analytics." }) : `<div class="table-wrap"><table><thead><tr><th>Date</th><th>Platform</th><th>Post</th><th>Reach</th><th>Eng.</th></tr></thead><tbody>${cAn.map((a) => `<tr><td>${UI.esc(a.date)}</td><td>${UI.esc(a.platform)}</td><td>${UI.esc(a.postTitle || a.format || "—")}</td><td>${(Number(a.reach) || 0).toLocaleString("en-IN")}</td><td>${Analytics.calcEngagement(a)}</td></tr>`).join("")}</tbody></table></div>`}</div>`;
      } else if (clientProfileTab === "reports") {
        const rep = Analytics.buildAdvancedReport({ reportType: "Client Performance Report", client, brands: cBrands, posts: cPosts, campaigns: cCampaigns, analyticsRows: cAn });
        tabBody = `<div class="card"><div class="card-head"><h3 class="card-title">${UI.esc(rep.reportType)}</h3><a href="#/reports" class="btn btn-primary btn-xs">Customize &amp; Export PDF/CSV →</a></div><div class="muted small">Reach: <strong>${rep.kpis.totalReach.toLocaleString("en-IN")}</strong> · Engagement: <strong>${rep.kpis.totalEngagement.toLocaleString("en-IN")}</strong> · Avg ER: <strong>${rep.kpis.avgErByReach.toFixed(2)}%</strong> · Clicks: <strong>${rep.kpis.totalClicks}</strong></div></div>`;
      } else if (clientProfileTab === "approvals") {
        const pending = cPosts.filter((p) => p.status === "In Review" || p.status === "Changes Requested");
        tabBody = `<div class="card"><div class="card-head"><h3 class="card-title">Pending Client Approvals</h3><a href="#/approvals" class="btn btn-secondary btn-xs">Open Review Queue →</a></div>${pending.length === 0 ? UI.renderEmptyState({ badge: "Clear", title: "No pending approvals", description: "All client posts are approved or in draft." }) : `<div class="table-wrap"><table><thead><tr><th>Post</th><th>Platform</th><th>Status</th></tr></thead><tbody>${pending.map((p) => `<tr><td><strong>${UI.esc(p.title)}</strong></td><td>${UI.esc(p.platform)}</td><td><span class="badge ${Core.statusBadgeClass(p.status)}">${UI.esc(p.status)}</span></td></tr>`).join("")}</tbody></table></div>`}</div>`;
      } else {
        tabBody = `<div class="card"><h3 class="card-title">Client Activity History</h3>${cLogs.length === 0 ? UI.renderEmptyState({ badge: "Empty", title: "No activity logs", description: "Actions on linked brands appear here." }) : `<div class="table-wrap"><table><thead><tr><th>Action</th><th>Actor</th><th>Time</th></tr></thead><tbody>${cLogs.map((l) => `<tr><td>${UI.esc(l.action)}</td><td>${UI.esc(l.actor || "User")}</td><td class="muted small">${UI.esc((l.timestamp || l.createdAt || "").slice(0, 16).replace("T", " "))}</td></tr>`).join("")}</tbody></table></div>`}</div>`;
      }

      $("appContent").innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap; margin-bottom:14px;">
          <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
            <button type="button" id="btnBackClients" class="btn btn-secondary btn-xs">← All Clients</button>
            <h2 style="margin:0; font-size:18px;">${UI.esc(client.name)}</h2>
            <span class="badge badge-emerald">${UI.esc(client.status || "Active")}</span>
            ${client.isDemo ? `<span class="badge badge-amber">DEMO</span>` : ""}
          </div>
          <button type="button" id="btnEditThisClient" class="btn btn-secondary btn-xs">Edit Client</button>
        </div>
        <div class="tab-row">
          ${tabs.map((t) => `<button type="button" class="btn btn-xs ${clientProfileTab === t.key ? "btn-primary" : "btn-secondary"}" data-cp-tab="${t.key}">${UI.esc(t.label)}</button>`).join("")}
        </div>
        ${tabBody}
      `;

      $("btnBackClients").addEventListener("click", () => { viewingClientId = null; location.hash = "#/clients"; });
      $("btnEditThisClient").addEventListener("click", () => { editingClientId = client.id; viewingClientId = null; location.hash = "#/clients"; });
      document.querySelectorAll("[data-cp-tab]").forEach((b) => b.addEventListener("click", () => { clientProfileTab = b.dataset.cpTab; renderClients(); }));
      document.querySelectorAll("[data-switch-br]").forEach((b) => b.addEventListener("click", async () => {
        activeBrandId = b.dataset.switchBr;
        localStorage.setItem("socialpulse_active_brand", activeBrandId);
        await renderBrandSelector();
        location.hash = "#/dashboard";
      }));
      return;
    }

    const editing = editingClientId ? clients.find((c) => c.id === editingClientId) : null;
    const filteredClients = Agency.filterClients(clients, { query: searchQuery, status: clientFilterStatus, sort: clientSortBy });

    $("appContent").innerHTML = `
      <div class="grid-2">
        <div class="card">
          <div class="card-head">
            <h2 class="card-title">${editing ? "Edit Client" : "Create Client Account"}</h2>
            ${editing ? `<button type="button" id="btnCancelClientEdit" class="btn btn-secondary btn-xs">New Client</button>` : ""}
          </div>
          <form id="clientForm" class="form-grid">
            <div class="field full"><label for="clName">Client / Business Name *</label><input type="text" id="clName" required value="${UI.esc(editing?.name || "")}" placeholder="e.g. Aura Wellness Pvt Ltd" /></div>
            <div class="field"><label for="clContact">Contact Person</label><input type="text" id="clContact" value="${UI.esc(editing?.contactName || "")}" placeholder="Riya Sharma" /></div>
            <div class="field"><label for="clEmail">Contact Email</label><input type="text" id="clEmail" value="${UI.esc(editing?.contactEmail || "")}" placeholder="riya@aurawellness.in" /></div>
            <div class="field"><label for="clPhone">Phone</label><input type="text" id="clPhone" value="${UI.esc(editing?.contactPhone || "")}" placeholder="+91 98..." /></div>
            <div class="field"><label for="clIndustry">Industry / Category</label><input type="text" id="clIndustry" value="${UI.esc(editing?.industry || "")}" placeholder="D2C Skincare" /></div>
            <div class="field"><label for="clStart">Start Date</label><input type="date" id="clStart" value="${UI.esc(editing?.startDate || "2026-12-28")}" /></div>
            <div class="field">
              <label for="clStatus">Status</label>
              <select id="clStatus">
                ${Agency.CLIENT_STATUSES.map((st) => `<option value="${st}" ${(editing?.status || "Active") === st ? "selected" : ""}>${st}</option>`).join("")}
              </select>
            </div>
            <div class="field full"><label for="clDesc">Business Description</label><textarea id="clDesc" rows="2">${UI.esc(editing?.description || "")}</textarea></div>
            <div class="field full"><label for="clAud">Target Audience</label><input type="text" id="clAud" value="${UI.esc(editing?.audience || "")}" /></div>
            <div class="field full"><label for="clObj">Marketing Objectives</label><input type="text" id="clObj" value="${UI.esc(editing?.objectives || "")}" /></div>
            <div class="field full"><label for="clNotes">Internal Notes</label><textarea id="clNotes" rows="2">${UI.esc(editing?.notes || "")}</textarea></div>
            <div class="field full"><button type="submit" class="btn btn-primary btn-sm">${editing ? "Save Client Changes" : "Create Client"}</button></div>
          </form>
        </div>

        <div class="card">
          <div class="card-head">
            <h2 class="card-title">Clients (${filteredClients.length})</h2>
            <div style="display:flex; gap:6px; flex-wrap:wrap;">
              <select id="clFilterStatus" style="width:120px;"><option value="all">All Status</option>${Agency.CLIENT_STATUSES.map((s) => `<option value="${s}" ${clientFilterStatus === s ? "selected" : ""}>${s}</option>`).join("")}</select>
              <select id="clSortBy" style="width:110px;"><option value="name" ${clientSortBy === "name" ? "selected" : ""}>Sort: Name</option><option value="newest" ${clientSortBy === "newest" ? "selected" : ""}>Sort: Newest</option><option value="status" ${clientSortBy === "status" ? "selected" : ""}>Sort: Status</option></select>
            </div>
          </div>
          ${filteredClients.length === 0
            ? UI.renderEmptyState({ badge: "Empty", title: "No clients found", description: "Create a client account on the left or reset filters." })
            : `<div style="display:flex; flex-direction:column; gap:10px;">
                ${filteredClients.map((cl) => {
                  const bCount = Agency.getBrandsForClient(brands, cl.id).length;
                  return `
                    <div class="card" style="padding:13px; background:var(--surface-2);">
                      <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px; flex-wrap:wrap;">
                        <div>
                          <strong>${UI.esc(cl.name)}</strong>
                          <span class="badge ${cl.status === "Archived" ? "badge-rose" : "badge-emerald"}">${UI.esc(cl.status || "Active")}</span>
                          ${cl.isDemo ? `<span class="badge badge-amber">DEMO</span>` : ""}
                          <div class="muted small">${UI.esc(cl.industry || "General")} · ${bCount} brand(s) · ${UI.esc(cl.contactName || "")}</div>
                        </div>
                        <div style="display:flex; gap:5px; flex-wrap:wrap;">
                          <button type="button" class="btn btn-primary btn-xs" data-view-cl="${UI.esc(cl.id)}">Profile</button>
                          <button type="button" class="btn btn-secondary btn-xs" data-edit-cl="${UI.esc(cl.id)}">Edit</button>
                          ${cl.status !== "Archived" ? `<button type="button" class="btn btn-secondary btn-xs" data-arch-cl="${UI.esc(cl.id)}">Archive</button>` : ""}
                          <button type="button" class="btn btn-danger btn-xs" data-del-cl="${UI.esc(cl.id)}">Delete</button>
                        </div>
                      </div>
                    </div>
                  `;
                }).join("")}
              </div>`
          }
        </div>
      </div>
    `;

    $("btnCancelClientEdit")?.addEventListener("click", () => { editingClientId = null; renderClients(); });
    $("clFilterStatus").addEventListener("change", (e) => { clientFilterStatus = e.target.value; renderClients(); });
    $("clSortBy").addEventListener("change", (e) => { clientSortBy = e.target.value; renderClients(); });

    $("clientForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const payload = {
        name: $("clName").value.trim(),
        contactName: $("clContact").value.trim(),
        contactEmail: $("clEmail").value.trim(),
        contactPhone: $("clPhone").value.trim(),
        industry: $("clIndustry").value.trim(),
        startDate: $("clStart").value,
        status: $("clStatus").value,
        description: $("clDesc").value.trim(),
        audience: $("clAud").value.trim(),
        objectives: $("clObj").value.trim(),
        notes: $("clNotes").value.trim(),
        isDemo: editing ? Boolean(editing.isDemo) : false
      };
      if (editing) {
        await db.repos.clients.update(editing.id, payload);
        editingClientId = null;
        UI.toast("Client updated");
      } else {
        await db.repos.clients.create(payload);
        UI.toast("Client created");
      }
      await renderBrandSelector();
      renderClients();
    });

    document.querySelectorAll("[data-view-cl]").forEach((b) => b.addEventListener("click", () => {
      viewingClientId = b.dataset.viewCl;
      clientProfileTab = "overview";
      location.hash = `#/clients/${viewingClientId}`;
    }));
    document.querySelectorAll("[data-edit-cl]").forEach((b) => b.addEventListener("click", () => {
      editingClientId = b.dataset.editCl;
      renderClients();
    }));
    document.querySelectorAll("[data-arch-cl]").forEach((b) => b.addEventListener("click", async () => {
      await db.repos.clients.update(b.dataset.archCl, { status: "Archived" });
      UI.toast("Client archived");
      renderClients();
    }));
    document.querySelectorAll("[data-del-cl]").forEach((b) => b.addEventListener("click", async () => {
      const ok = await UI.confirmDialog({
        title: "Delete Client?",
        message: "Deletes the client record while preserving linked brands as standalone workspaces.",
        confirmLabel: "Delete Client",
        danger: true
      });
      if (!ok) return;
      await Agency.detachClientSafely(db, b.dataset.delCl);
      if (editingClientId === b.dataset.delCl) editingClientId = null;
      await renderBrandSelector();
      UI.toast("Client deleted (brands preserved)");
      renderClients();
    }));
  }

  // --- V0.6: 15. ADVANCED REPORTING ---
  async function renderReports() {
    const [clients, brands, campaigns, posts, analytics] = await Promise.all([
      db.repos.clients.list(),
      db.repos.brands.list(),
      db.repos.campaigns.list(),
      db.repos.posts.list(),
      db.repos.analytics.list()
    ]);

    const selClient = repClientId !== "all" ? clients.find((c) => c.id === repClientId) || null : null;
    let scopedBrands = selClient ? Agency.getBrandsForClient(brands, selClient.id) : brands;
    if (repBrandId !== "all") scopedBrands = scopedBrands.filter((b) => b.id === repBrandId);

    const rep = Analytics.buildAdvancedReport({
      reportType: repType,
      client: selClient,
      brands: scopedBrands,
      posts,
      campaigns,
      analyticsRows: analytics,
      dateFrom: repFrom,
      dateTo: repTo
    });

    const reportTypes = [
      "Monthly Social Media Report",
      "Client Performance Report",
      "Brand Performance Report",
      "Campaign Report",
      "Content Performance Report",
      "Monthly Marketing Intelligence Report"
    ];

    $("appContent").innerHTML = `
      <div class="card no-print" style="margin-bottom:16px;">
        <div style="display:flex; justify-content:space-between; align-items:flex-end; gap:10px; flex-wrap:wrap;">
          <div style="display:flex; gap:10px; flex-wrap:wrap;">
            <div class="field"><label>Report Type</label><select id="rpType" style="width:210px;">${reportTypes.map((t) => `<option value="${UI.esc(t)}" ${repType === t ? "selected" : ""}>${UI.esc(t)}</option>`).join("")}</select></div>
            <div class="field"><label>Client</label><select id="rpClient" style="width:170px;"><option value="all">All Clients</option>${clients.map((c) => `<option value="${UI.esc(c.id)}" ${repClientId === c.id ? "selected" : ""}>${UI.esc(c.name)}</option>`).join("")}</select></div>
            <div class="field"><label>Brand</label><select id="rpBrand" style="width:170px;"><option value="all">All Scoped Brands</option>${brands.map((b) => `<option value="${UI.esc(b.id)}" ${repBrandId === b.id ? "selected" : ""}>${UI.esc(b.name)}</option>`).join("")}</select></div>
            <div class="field"><label>From</label><input type="date" id="rpFrom" value="${UI.esc(repFrom)}" style="width:138px;" /></div>
            <div class="field"><label>To</label><input type="date" id="rpTo" value="${UI.esc(repTo)}" style="width:138px;" /></div>
          </div>
          <div style="display:flex; gap:8px;">
            <button type="button" id="btnRepCsv" class="btn btn-secondary btn-sm">Export CSV</button>
            <button type="button" id="btnRepPdf" class="btn btn-primary btn-sm">Export PDF</button>
          </div>
        </div>
      </div>

      <div class="card" style="margin-bottom:16px; border-left:4px solid var(--amber);">
        <div class="card-head">
          <div>
            <h2 class="card-title">${UI.esc(rep.reportType)} — ${UI.esc(rep.clientName)}</h2>
            <div class="muted small">Period: ${UI.esc(rep.period)} · Brands: ${UI.esc(rep.brandNames.join(", ") || "None")}</div>
          </div>
          <span class="badge ${rep.isDemo ? "badge-amber" : "badge-emerald"}">${rep.isDemo ? "INCLUDES DEMO DATA" : "LOCAL DATA"}</span>
        </div>

        <div class="grid-3">
          <div class="kpi-card"><span class="kpi-label">Reach / Impressions</span><span class="kpi-val">${rep.kpis.totalReach.toLocaleString("en-IN")}</span><span class="kpi-sub">Impr: ${rep.kpis.totalImpressions.toLocaleString("en-IN")}</span></div>
          <div class="kpi-card"><span class="kpi-label">Engagement &amp; Rate</span><span class="kpi-val">${rep.kpis.totalEngagement.toLocaleString("en-IN")}</span><span class="kpi-sub">ER by Reach: ${rep.kpis.avgErByReach.toFixed(2)}%</span></div>
          <div class="kpi-card"><span class="kpi-label">Clicks / Follower Growth</span><span class="kpi-val">${rep.kpis.totalClicks.toLocaleString("en-IN")}</span><span class="kpi-sub">Growth: ${rep.kpis.followerGrowth >= 0 ? "+" : ""}${rep.kpis.followerGrowth}</span></div>
        </div>

        ${rep.previousPeriod
          ? `<div class="muted small mt-12"><strong>Previous Period (${UI.esc(rep.previousPeriod.range)}):</strong> ${rep.previousPeriod.available ? `Reach Δ ${rep.previousPeriod.reachDelta >= 0 ? "+" : ""}${rep.previousPeriod.reachDelta.toLocaleString("en-IN")} · Engagement Δ ${rep.previousPeriod.engagementDelta >= 0 ? "+" : ""}${rep.previousPeriod.engagementDelta.toLocaleString("en-IN")} · ER Δ ${rep.previousPeriod.erDelta >= 0 ? "+" : ""}${rep.previousPeriod.erDelta.toFixed(2)}%` : UI.esc(rep.previousPeriod.reason)}</div>`
          : ""
        }
        ${rep.missingMetrics.length ? `<div class="muted small mt-8"><strong>Data Disclosure:</strong> ${UI.esc(rep.missingMetrics.join(" "))}</div>` : ""}
      </div>

      <div class="grid-2" style="margin-bottom:16px;">
        <div class="card">
          <h3 class="card-title">Top-Performing Posts</h3>
          ${rep.topPosts.length === 0 ? UI.renderEmptyState({ badge: "Empty", title: "No post metrics", description: "Log or import analytics to rank posts." }) : `<div class="table-wrap"><table><thead><tr><th>Post</th><th>Platform</th><th>Reach</th><th>Eng.</th><th>ER%</th></tr></thead><tbody>${rep.topPosts.map((p) => `<tr><td><strong>${UI.esc(p.title)}</strong></td><td>${UI.esc(p.platform)}</td><td>${p.reach.toLocaleString("en-IN")}</td><td>${p.engagement}</td><td>${p.erByReach.toFixed(2)}%</td></tr>`).join("")}</tbody></table></div>`}
        </div>
        <div class="card">
          <h3 class="card-title">Underperforming Posts (Review Hooks / Format)</h3>
          ${rep.underperformingPosts.length === 0 ? UI.renderEmptyState({ badge: "Empty", title: "No post metrics", description: "Log or import analytics to spot low-ER posts." }) : `<div class="table-wrap"><table><thead><tr><th>Post</th><th>Platform</th><th>Reach</th><th>Eng.</th><th>ER%</th></tr></thead><tbody>${rep.underperformingPosts.map((p) => `<tr><td><strong>${UI.esc(p.title)}</strong></td><td>${UI.esc(p.platform)}</td><td>${p.reach.toLocaleString("en-IN")}</td><td>${p.engagement}</td><td>${p.erByReach.toFixed(2)}%</td></tr>`).join("")}</tbody></table></div>`}
        </div>
      </div>

      <div class="grid-2">
        <div class="card"><h3 class="card-title">Reach Trend</h3>${renderTrendSvg(rep.trends, "reach", "#18181B", "Report reach trend")}</div>
        <div class="card">
          <h3 class="card-title">Campaign Comparison</h3>
          ${rep.campaignComparison.length === 0 ? UI.renderEmptyState({ badge: "Empty", title: "No campaign analytics", description: "Associate analytics entries with campaigns." }) : `<div class="table-wrap"><table><thead><tr><th>Campaign</th><th>Reach</th><th>Eng.</th><th>ER%</th></tr></thead><tbody>${rep.campaignComparison.map((c) => `<tr><td><strong>${UI.esc(c.name)}</strong></td><td>${c.reach.toLocaleString("en-IN")}</td><td>${c.engagement}</td><td>${c.erByReach.toFixed(2)}%</td></tr>`).join("")}</tbody></table></div>`}
        </div>
      </div>
    `;

    $("rpType").addEventListener("change", (e) => { repType = e.target.value; renderReports(); });
    $("rpClient").addEventListener("change", (e) => { repClientId = e.target.value; renderReports(); });
    $("rpBrand").addEventListener("change", (e) => { repBrandId = e.target.value; renderReports(); });
    $("rpFrom").addEventListener("change", (e) => { repFrom = e.target.value; renderReports(); });
    $("rpTo").addEventListener("change", (e) => { repTo = e.target.value; renderReports(); });
    $("btnRepPdf").addEventListener("click", () => window.print());
    $("btnRepCsv").addEventListener("click", () => {
      const csv = Analytics.exportAnalyticsCsv(rep.rawRows);
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
      a.download = `socialpulse-report-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      UI.toast("Exported report CSV");
    });
  }

  // --- V0.6: 16. MARKETING INTELLIGENCE ---
  async function renderIntelligence() {
    const [clients, brands, posts, campaigns, analytics, savedRecs] = await Promise.all([
      db.repos.clients.list(),
      db.repos.brands.list(),
      db.repos.posts.list(),
      db.repos.campaigns.list(),
      db.repos.analytics.list(),
      db.repos.recommendations.list()
    ]);

    const scopedBrands = intelFilterBrand === "all" ? brands : brands.filter((b) => b.id === intelFilterBrand);
    const out = Agency.generateAgencyRecommendations({
      clients,
      brands: scopedBrands,
      posts,
      campaigns,
      analytics,
      existingRecommendations: savedRecs,
      scorePostFn: Intel ? Intel.scorePostContent : null,
      analyzeBestTimeFn: Analytics.analyzeBestTimeToPost
    });

    $("appContent").innerHTML = `
      <div class="card" style="margin-bottom:16px;">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap;">
          <div>
            <h2 class="card-title">Actionable Marketing Intelligence</h2>
            <div class="muted small">Evidence-backed recommendations from quality scores, engagement, consistency &amp; timestamps (never fabricated).</div>
          </div>
          <select id="inBrandFilter" style="width:200px;"><option value="all">All Brands (${brands.length})</option>${brands.map((b) => `<option value="${UI.esc(b.id)}" ${intelFilterBrand === b.id ? "selected" : ""}>${UI.esc(b.name)}</option>`).join("")}</select>
        </div>
      </div>

      ${!out.hasEnoughData
        ? UI.renderEmptyState({ badge: "Insufficient Data", title: "Not enough stored data yet", description: out.insufficientReason })
        : `<div style="display:flex; flex-direction:column; gap:12px;">
            ${out.recommendations.map((r) => `
              <div class="card">
                <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:10px; flex-wrap:wrap;">
                  <div>
                    <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
                      <strong>${UI.esc(r.title)}</strong>
                      <span class="badge ${r.priority === "High" ? "badge-rose" : r.priority === "Medium" ? "badge-amber" : "badge-violet"}">${UI.esc(r.priority)} Priority</span>
                      <span class="badge badge-emerald">${UI.esc(r.status)}</span>
                    </div>
                    <div class="muted small mt-8"><strong>Scope:</strong> ${UI.esc(r.clientName)} → ${UI.esc(r.brandName)}</div>
                    <div class="small mt-8"><strong>Why:</strong> ${UI.esc(r.reason)}</div>
                    <div class="muted small mt-8"><strong>Evidence:</strong> ${UI.esc(r.evidence)}</div>
                    <div class="small mt-8"><strong>Suggested Action:</strong> ${UI.esc(r.suggestedAction)}</div>
                  </div>
                  <div style="display:flex; gap:5px; flex-wrap:wrap;">
                    ${Agency.REC_STATUSES.map((st) => `<button type="button" class="btn btn-xs ${r.status === st ? "btn-primary" : "btn-secondary"}" data-rec-key="${UI.esc(r.recKey)}" data-rec-title="${UI.esc(r.title)}" data-rec-brand="${UI.esc(r.brandId)}" data-rec-status="${st}">${st}</button>`).join("")}
                  </div>
                </div>
              </div>
            `).join("")}
          </div>`
      }
    `;

    $("inBrandFilter").addEventListener("change", (e) => { intelFilterBrand = e.target.value; renderIntelligence(); });
    document.querySelectorAll("[data-rec-status]").forEach((b) => b.addEventListener("click", async () => {
      const recKey = b.dataset.recKey;
      const status = b.dataset.recStatus;
      const existing = savedRecs.find((x) => (x.recKey || x.id) === recKey);
      if (existing) {
        await db.repos.recommendations.update(existing.id, { status });
      } else {
        await db.repos.recommendations.create({
          recKey,
          title: b.dataset.recTitle,
          brandId: b.dataset.recBrand || "",
          status
        });
      }
      UI.toast(`Recommendation marked ${status}`);
      renderIntelligence();
    }));
  }

  // --- V0.6: 17. AGENCY TASKS & DEADLINES ---
  async function renderTasks() {
    const [clients, brands, campaigns, posts, tasks] = await Promise.all([
      db.repos.clients.list(),
      db.repos.brands.list(),
      db.repos.campaigns.list(),
      db.repos.posts.list(),
      db.repos.tasks.list()
    ]);

    const editing = editingTaskId ? tasks.find((t) => t.id === editingTaskId) : null;
    const grouped = Agency.classifyTasks(tasks, "2026-12-28");

    const renderTaskCard = (t) => {
      const b = brands.find((x) => x.id === t.brandId);
      const c = clients.find((x) => x.id === t.clientId);
      return `
        <div class="kanban-card">
          <div style="display:flex; justify-content:space-between; gap:6px; align-items:flex-start;">
            <strong style="font-size:12.5px;">${UI.esc(t.title)}</strong>
            <span class="badge ${t.priority === "High" ? "badge-rose" : t.priority === "Medium" ? "badge-amber" : "badge-violet"}">${UI.esc(t.priority || "Medium")}</span>
          </div>
          <div class="muted" style="font-size:11.5px;">${UI.esc(c?.name || "Agency")} · ${UI.esc(b?.name || "General")}</div>
          <div class="muted" style="font-size:11.5px; font-family:var(--font-mono);">Due: ${UI.esc(t.dueDate || "None")}</div>
          ${t.notes ? `<div class="muted small">${UI.esc(t.notes)}</div>` : ""}
          <div style="display:flex; gap:4px; flex-wrap:wrap; margin-top:4px;">
            <select data-task-move="${UI.esc(t.id)}" style="width:auto; padding:3px 6px; font-size:11px;">
              ${Agency.TASK_STATUSES.map((st) => `<option value="${st}" ${(t.status || "To Do") === st ? "selected" : ""}>${st}</option>`).join("")}
            </select>
            <button type="button" class="btn btn-secondary btn-xs" data-edit-task="${UI.esc(t.id)}">Edit</button>
            <button type="button" class="btn btn-danger btn-xs" data-del-task="${UI.esc(t.id)}">Del</button>
          </div>
        </div>
      `;
    };

    $("appContent").innerHTML = `
      <div class="grid-2" style="margin-bottom:16px;">
        <div class="card">
          <div class="card-head">
            <h2 class="card-title">${editing ? "Edit Task" : "Create Agency Task"}</h2>
            ${editing ? `<button type="button" id="btnCancelTaskEdit" class="btn btn-secondary btn-xs">New Task</button>` : ""}
          </div>
          <form id="taskForm" class="form-grid">
            <div class="field full"><label for="tkTitle">Task Title *</label><input type="text" id="tkTitle" required value="${UI.esc(editing?.title || "")}" placeholder="e.g. Finalize Q1 carousel copy" /></div>
            <div class="field"><label for="tkClient">Client</label><select id="tkClient"><option value="">Agency Internal</option>${clients.map((c) => `<option value="${UI.esc(c.id)}" ${editing?.clientId === c.id ? "selected" : ""}>${UI.esc(c.name)}</option>`).join("")}</select></div>
            <div class="field"><label for="tkBrand">Brand</label><select id="tkBrand"><option value="">All / General</option>${brands.map((b) => `<option value="${UI.esc(b.id)}" ${editing?.brandId === b.id ? "selected" : ""}>${UI.esc(b.name)}</option>`).join("")}</select></div>
            <div class="field"><label for="tkPriority">Priority</label><select id="tkPriority">${Agency.TASK_PRIORITIES.map((p) => `<option value="${p}" ${(editing?.priority || "Medium") === p ? "selected" : ""}>${p}</option>`).join("")}</select></div>
            <div class="field"><label for="tkDue">Due Date</label><input type="date" id="tkDue" value="${UI.esc(editing?.dueDate || "2026-12-30")}" /></div>
            <div class="field"><label for="tkStatus">Status</label><select id="tkStatus">${Agency.TASK_STATUSES.map((s) => `<option value="${s}" ${(editing?.status || "To Do") === s ? "selected" : ""}>${s}</option>`).join("")}</select></div>
            <div class="field"><label for="tkCamp">Related Campaign</label><select id="tkCamp"><option value="">None</option>${campaigns.map((c) => `<option value="${UI.esc(c.id)}" ${editing?.campaignId === c.id ? "selected" : ""}>${UI.esc(c.name)}</option>`).join("")}</select></div>
            <div class="field full"><label for="tkPost">Related Post</label><select id="tkPost"><option value="">None</option>${posts.map((p) => `<option value="${UI.esc(p.id)}" ${editing?.postId === p.id ? "selected" : ""}>${UI.esc(p.title)}</option>`).join("")}</select></div>
            <div class="field full"><label for="tkNotes">Notes</label><textarea id="tkNotes" rows="2">${UI.esc(editing?.notes || "")}</textarea></div>
            <div class="field full"><button type="submit" class="btn btn-primary btn-sm">${editing ? "Save Task Changes" : "Create Task"}</button></div>
          </form>
        </div>

        <div class="card">
          <div class="card-head">
            <h2 class="card-title">Deadline Summary (${tasks.length})</h2>
            <div style="display:flex; gap:6px;">
              <button type="button" class="btn btn-xs ${taskViewMode === "list" ? "btn-primary" : "btn-secondary"}" data-tv-mode="list">List View</button>
              <button type="button" class="btn btn-xs ${taskViewMode === "kanban" ? "btn-primary" : "btn-secondary"}" data-tv-mode="kanban">Kanban View</button>
            </div>
          </div>
          <div class="grid-3">
            <div class="kpi-card"><span class="kpi-label">Overdue</span><span class="kpi-val" style="color:var(--rose);">${grouped.overdue.length}</span></div>
            <div class="kpi-card"><span class="kpi-label">Upcoming</span><span class="kpi-val">${grouped.upcoming.length}</span></div>
            <div class="kpi-card"><span class="kpi-label">Completed</span><span class="kpi-val" style="color:var(--emerald);">${grouped.completed.length}</span></div>
          </div>
          <div class="muted small mt-12">Use List View to focus on Overdue &amp; Upcoming deadlines, or switch to Kanban View below to move tasks across stages.</div>
        </div>
      </div>

      ${taskViewMode === "kanban"
        ? `<div class="kanban-grid">
            ${Agency.TASK_STATUSES.map((st) => `
              <div class="kanban-col">
                <div class="kanban-col-head"><span>${st}</span><span class="badge badge-violet">${grouped.kanban[st].length}</span></div>
                ${grouped.kanban[st].length === 0 ? `<div class="muted small">Empty</div>` : grouped.kanban[st].map(renderTaskCard).join("")}
              </div>
            `).join("")}
          </div>`
        : `<div class="grid-3">
            <div class="card"><h3 class="card-title">Overdue (${grouped.overdue.length})</h3><div style="display:flex; flex-direction:column; gap:8px; margin-top:10px;">${grouped.overdue.length ? grouped.overdue.map(renderTaskCard).join("") : `<div class="muted small">No overdue tasks.</div>`}</div></div>
            <div class="card"><h3 class="card-title">Upcoming (${grouped.upcoming.length})</h3><div style="display:flex; flex-direction:column; gap:8px; margin-top:10px;">${grouped.upcoming.length ? grouped.upcoming.map(renderTaskCard).join("") : `<div class="muted small">No upcoming tasks.</div>`}</div></div>
            <div class="card"><h3 class="card-title">Completed (${grouped.completed.length})</h3><div style="display:flex; flex-direction:column; gap:8px; margin-top:10px;">${grouped.completed.length ? grouped.completed.map(renderTaskCard).join("") : `<div class="muted small">No completed tasks yet.</div>`}</div></div>
          </div>`
      }
    `;

    $("btnCancelTaskEdit")?.addEventListener("click", () => { editingTaskId = null; renderTasks(); });
    document.querySelectorAll("[data-tv-mode]").forEach((b) => b.addEventListener("click", () => { taskViewMode = b.dataset.tvMode; renderTasks(); }));

    $("taskForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const status = $("tkStatus").value;
      const payload = {
        title: $("tkTitle").value.trim(),
        clientId: $("tkClient").value,
        brandId: $("tkBrand").value,
        priority: $("tkPriority").value,
        dueDate: $("tkDue").value,
        status,
        campaignId: $("tkCamp").value,
        postId: $("tkPost").value,
        notes: $("tkNotes").value.trim(),
        completedAt: status === "Done" ? new Date().toISOString() : ""
      };
      if (editing) {
        await db.repos.tasks.update(editing.id, payload);
        editingTaskId = null;
        UI.toast("Task updated");
      } else {
        await db.repos.tasks.create(payload);
        UI.toast("Task created");
      }
      renderTasks();
    });

    document.querySelectorAll("[data-task-move]").forEach((sel) => sel.addEventListener("change", async () => {
      const status = sel.value;
      await db.repos.tasks.update(sel.dataset.taskMove, { status, completedAt: status === "Done" ? new Date().toISOString() : "" });
      UI.toast(`Task moved to ${status}`);
      renderTasks();
    }));
    document.querySelectorAll("[data-edit-task]").forEach((b) => b.addEventListener("click", () => { editingTaskId = b.dataset.editTask; renderTasks(); }));
    document.querySelectorAll("[data-del-task]").forEach((b) => b.addEventListener("click", async () => {
      await db.repos.tasks.delete(b.dataset.delTask);
      UI.toast("Task deleted");
      renderTasks();
    }));
  }

  function renderPlaceholder(routeKey) {
    const info = ROUTES[routeKey];
    $("appContent").innerHTML = UI.renderEmptyState({
      badge: "Coming in Phase 3 / 4",
      title: info.title,
      description: `${info.sub}. Brand Workspaces, Content Studio, Calendar, and Media Library are live now.`,
      actionHtml: `<a href="#/composer" class="btn btn-primary btn-sm">Open Content Studio</a>`
    });
  }

  async function handleResetDemo() {
    const ok = await UI.confirmDialog({
      title: "Reset Demo Data?",
      message: "This clears all IndexedDB stores and restores Kora Botanics (Demo) & Veloce Coffee (Demo). Tip: Export a Workspace JSON backup in Settings first if you created custom brands or posts.",
      confirmLabel: "Reset Demo Data",
      danger: true
    });
    if (!ok) return;
    $("appContent").innerHTML = UI.renderLoading("Restoring demo workspace…");
    await Demo.seedDemoData(db);
    editingBrandId = null; editingPostId = null; editorCaptions = [""]; editorMediaIds = [];
    await renderBrandSelector();
    await renderRoute();
    UI.toast("Demo data reset cleanly");
  }

  async function renderRoute() {
    const route = getRoute();
    const info = ROUTES[route];
    $("topbarTitle").textContent = info.title;
    $("topbarSub").textContent = info.sub;

    document.querySelectorAll(".nav-link").forEach((a) => {
      const target = (a.getAttribute("href") || "").replace(/^#\/?/, "");
      a.classList.toggle("active", target === route);
    });
    $("sidebar").classList.remove("open");

    if (route === "agency") await renderAgencyDashboard();
    else if (route === "clients") await renderClients();
    else if (route === "tasks") await renderTasks();
    else if (route === "reports") await renderReports();
    else if (route === "intelligence") await renderIntelligence();
    else if (route === "dashboard") await renderDashboard();
    else if (route === "brands") await renderBrands();
    else if (route === "composer") await renderComposer();
    else if (route === "assistant") await renderAssistant();
    else if (route === "calendar") await renderCalendar();
    else if (route === "media") await renderMedia();
    else if (route === "campaigns") await renderCampaigns();
    else if (route === "analytics") await renderAnalytics();
    else if (route === "analytics-pro") await renderAnalyticsPro();
    else if (route === "content-lab") await renderContentLab();
    else if (route === "hashtags") await renderHashtags();
    else if (route === "competitors") await renderCompetitors();
    else if (route === "approvals") await renderApprovals();
    else if (route === "integrations") await renderIntegrations();
    else if (route === "settings") await renderSettings();
    else if (route === "help") await renderHelp();
    else await renderPlaceholder(route);

    mountOnboardingUi(route);
  }

  function mountOnboardingUi(route) {
    if (route === "help") return;
    const state = getOnboardingState();
    const container = $("appContent");
    if (!container) return;

    const tip = CONTEXT_TIPS[route];
    const tipHtml = tip && state === "pending"
      ? `<div class="muted small" style="padding:8px 12px; margin-bottom:12px; background:var(--surface-2); border:1px solid var(--border); border-radius:8px;">${UI.esc(tip)}</div>`
      : "";

    if (state !== "pending") return;

    const step = ONBOARDING_STEPS[onboardingStepIdx] || ONBOARDING_STEPS[0];
    const banner = document.createElement("div");
    banner.id = "spOnboardingBanner";
    banner.className = "no-print";
    banner.innerHTML = `
      <div class="card" style="margin-bottom:12px; border-left:4px solid var(--violet);">
        <div class="card-head">
          <div>
            <span class="badge badge-violet">Welcome Tour · Step ${onboardingStepIdx + 1}/${ONBOARDING_STEPS.length}</span>
            <h3 class="card-title mt-8">${UI.esc(step.title)}</h3>
          </div>
          <button type="button" id="btnObSkip" class="btn btn-secondary btn-xs">Skip Tour</button>
        </div>
        <p class="small">${UI.esc(step.body)}</p>
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-top:10px;">
          <div style="display:flex; gap:8px;">
            <a href="${UI.esc(step.route)}" class="btn btn-secondary btn-xs">Open Section</a>
            <a href="#/help" class="btn btn-secondary btn-xs">Read Docs</a>
          </div>
          <div style="display:flex; gap:8px;">
            ${onboardingStepIdx > 0 ? `<button type="button" id="btnObPrev" class="btn btn-secondary btn-xs">Previous</button>` : ""}
            ${onboardingStepIdx < ONBOARDING_STEPS.length - 1
              ? `<button type="button" id="btnObNext" class="btn btn-primary btn-xs">Next Step</button>`
              : `<button type="button" id="btnObDone" class="btn btn-primary btn-xs">Complete Onboarding</button>`
            }
          </div>
        </div>
      </div>
      ${tipHtml}
    `;
    container.prepend(banner);

    $("btnObSkip")?.addEventListener("click", () => {
      setOnboardingState("skipped");
      banner.remove();
      UI.toast("Onboarding skipped — restart anytime in Settings or Help");
    });
    $("btnObDone")?.addEventListener("click", () => {
      setOnboardingState("completed");
      banner.remove();
      UI.toast("Onboarding completed!");
    });
    $("btnObPrev")?.addEventListener("click", () => {
      onboardingStepIdx = Math.max(0, onboardingStepIdx - 1);
      banner.remove();
      mountOnboardingUi(route);
    });
    $("btnObNext")?.addEventListener("click", () => {
      onboardingStepIdx = Math.min(ONBOARDING_STEPS.length - 1, onboardingStepIdx + 1);
      banner.remove();
      mountOnboardingUi(route);
    });
  }

  async function boot() {
    let initialTheme = "light";
    try {
      const saved = localStorage.getItem("socialpulse_theme");
      if (saved === "dark" || saved === "light") initialTheme = saved;
    } catch {}
    applyTheme(initialTheme);
    $("appContent").innerHTML = UI.renderLoading("Initializing IndexedDB…");

    try {
      db = await DB.createDatabase();
    } catch {
      db = await DB.createDatabase({ forceMemory: true });
      UI.toast("IndexedDB unavailable — running in temporary memory mode");
    }
    if ((await db.repos.brands.list()).length === 0) {
      await Demo.seedDemoData(db);
    }
    await renderBrandSelector();

    $("clientSelector")?.addEventListener("change", async (e) => {
      activeClientId = e.target.value;
      localStorage.setItem("socialpulse_active_client", activeClientId);
      await renderBrandSelector();
      editingPostId = null; editorCaptions = [""]; editorMediaIds = [];
      renderRoute();
    });

    $("brandSelector").addEventListener("change", (e) => {
      activeBrandId = e.target.value;
      localStorage.setItem("socialpulse_active_brand", activeBrandId);
      editingPostId = null; editorCaptions = [""]; editorMediaIds = [];
      renderRoute();
    });

    let searchTimer = null;
    $("searchInput").addEventListener("input", (e) => {
      searchQuery = e.target.value;
      clearTimeout(searchTimer);
      searchTimer = setTimeout(() => {
        const r = getRoute();
        if (["dashboard", "calendar", "media", "hashtags", "competitors"].includes(r)) renderRoute();
      }, 180);
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        $("sidebar")?.classList.remove("open");
        const modal = document.getElementById("spModal");
        if (modal?.classList.contains("open")) {
          document.getElementById("spModalCancel")?.click();
        }
      }
    });

    $("btnThemeToggle").addEventListener("click", () => {
      const isLight = document.documentElement.getAttribute("data-theme") === "light";
      const next = DB.setThemePreference(isLight ? "dark" : "light");
      applyTheme(next);
      UI.toast(`Theme: ${next}`);
    });

    $("btnOpenDrawer").addEventListener("click", () => $("sidebar").classList.add("open"));
    $("btnCloseDrawer").addEventListener("click", () => $("sidebar").classList.remove("open"));
    window.addEventListener("hashchange", renderRoute);

    if (!location.hash) location.hash = "#/dashboard";
    await renderRoute();

    // Online / Offline indicator
    const syncNet = () => {
      const el = $("spNetStatus");
      if (!el) return;
      const online = navigator.onLine;
      el.textContent = online ? "Online" : "Offline (Local)";
      el.className = "badge " + (online ? "badge-emerald" : "badge-amber");
    };
    syncNet();
    window.addEventListener("online", syncNet);
    window.addEventListener("offline", syncNet);

    // Safe PWA Service Worker registration with stale-cache protection
    if ("serviceWorker" in navigator) {
      let reloadingSw = false;
      navigator.serviceWorker.addEventListener("controllerchange", () => {
        if (reloadingSw) return;
        reloadingSw = true;
        location.reload();
      });
      navigator.serviceWorker.register("./sw.js", { updateViaCache: "none" }).then((reg) => {
        reg.update().catch(() => {});
        reg.addEventListener("updatefound", () => {
          const nw = reg.installing;
          if (!nw) return;
          nw.addEventListener("statechange", () => {
            if (nw.state === "installed" && navigator.serviceWorker.controller) {
              nw.postMessage({ type: "SKIP_WAITING" });
              UI.toast("App shell updated to V1.0.0 — reloading…");
            }
          });
        });
      }).catch(() => {});
    }
  }

  boot();
})();
