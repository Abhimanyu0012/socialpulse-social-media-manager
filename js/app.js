(() => {
  "use strict";

  const DB = window.SocialPulseDB;
  const UI = window.SocialPulseUI;
  const Demo = window.SocialPulseDemo;

  const ROUTES = {
    dashboard: { title: "Dashboard", sub: "Workspace overview & recent activity (Phase 1)" },
    composer: { title: "Post Composer", sub: "Phase 2 Module — Multi-platform drafting & previews" },
    calendar: { title: "Content Calendar", sub: "Phase 2 Module — Visual scheduling & cadence" },
    media: { title: "Media Library", sub: "Phase 2 Module — IndexedDB asset vault" },
    campaigns: { title: "Campaigns", sub: "Phase 3 Module — Organic & boosted campaign grouping" },
    analytics: { title: "Analytics", sub: "Phase 3 Module — Reach, saves & engagement intelligence" },
    hashtags: { title: "Hashtag Studio", sub: "Phase 3 Module — Niche & community tag sets" },
    competitors: { title: "Competitor Radar", sub: "Phase 4 Module — Handle tracking & format benchmarks" },
    approvals: { title: "Approvals", sub: "Phase 4 Module — Client sign-off & review queue" },
    settings: { title: "Settings & Storage", sub: "Theme, brand selector, IndexedDB schema & demo reset" }
  };

  let db = null;
  let activeBrandId = localStorage.getItem("socialpulse_active_brand") || "";
  let searchQuery = "";

  const $ = (id) => document.getElementById(id);

  function getRoute() {
    const raw = (location.hash || "#/dashboard").replace(/^#\/?/, "").split("?")[0].trim().toLowerCase();
    return ROUTES[raw] ? raw : "dashboard";
  }

  function applyTheme(theme) {
    if (theme === "light") {
      document.documentElement.setAttribute("data-theme", "light");
    } else {
      document.documentElement.removeAttribute("data-theme");
    }
    const btn = $("btnThemeToggle");
    if (btn) btn.textContent = theme === "light" ? "Theme: Light" : "Theme: Dark";
  }

  async function renderBrandSelector() {
    const brands = await db.repos.brands.list();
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
    sel.innerHTML = brands.map((b) => `<option value="${b.id}">${b.name}</option>`).join("");
    sel.value = activeBrandId;
    return brands;
  }

  async function renderDashboard() {
    const content = $("appContent");
    const brands = await db.repos.brands.list();
    const brand = brands.find((b) => b.id === activeBrandId);

    if (!brand) {
      content.innerHTML = UI.renderEmptyState({
        badge: "No Brand Selected",
        title: "No brands in local IndexedDB",
        description: "Load the fictional Demo Mode brands (Kora Botanics & Veloce Coffee) to explore the workspace.",
        actionHtml: `<button type="button" id="btnEmptySeed" class="btn btn-primary btn-sm">Load Demo Data</button>`
      });
      $("btnEmptySeed")?.addEventListener("click", handleResetDemo);
      return;
    }

    const q = searchQuery.toLowerCase();
    const posts = (await db.repos.posts.list((p) => p.brandId === brand.id))
      .filter((p) => !q || p.title.toLowerCase().includes(q) || p.platform.toLowerCase().includes(q));
    const campaigns = await db.repos.campaigns.list((c) => c.brandId === brand.id);
    const analytics = await db.repos.analytics.list((a) => a.brandId === brand.id);
    const logs = (await db.repos.activityLogs.list((l) => l.brandId === brand.id)).slice(0, 6);
    const latestStat = analytics[0] || { reach: 0, engagementRate: 0, followers: 0 };

    content.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:14px;">
        <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
          <span class="badge badge-amber">DEMO DATA</span>
          <span class="muted">${brand.handle} · ${brand.industry}</span>
        </div>
        <span class="badge badge-violet">IndexedDB v${db.meta.version} (${db.meta.engine})</span>
      </div>

      <div class="grid-4">
        <div class="kpi-card">
          <span class="kpi-label">30d Reach (Demo)</span>
          <span class="kpi-val">${latestStat.reach.toLocaleString("en-IN")}</span>
          <span class="kpi-sub">Latest snapshot</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Engagement Rate</span>
          <span class="kpi-val" style="color:var(--emerald);">${latestStat.engagementRate}%</span>
          <span class="kpi-sub">Across active channels</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Scheduled / Draft Posts</span>
          <span class="kpi-val" style="color:var(--amber);">${posts.length}</span>
          <span class="kpi-sub">${campaigns.length} campaign(s)</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Followers (Demo)</span>
          <span class="kpi-val" style="color:var(--violet);">${latestStat.followers.toLocaleString("en-IN")}</span>
          <span class="kpi-sub">${brand.platforms.join(", ")}</span>
        </div>
      </div>

      <div class="grid-2 mt-16">
        <div class="card">
          <div class="card-head">
            <h2 class="card-title">Brand Content Queue (Demo)</h2>
            <a href="#/composer" class="btn btn-secondary btn-xs">Composer →</a>
          </div>
          ${posts.length === 0
            ? UI.renderEmptyState({ badge: "No Matches", title: "No posts match your search", description: "Clear the search filter or switch brands." })
            : `<div class="table-wrap"><table><thead><tr><th>Title</th><th>Platform</th><th>Status</th><th>Schedule</th></tr></thead><tbody>
                ${posts.map((p) => `
                  <tr>
                    <td><strong>${p.title}</strong></td>
                    <td>${p.platform}</td>
                    <td><span class="badge ${p.status === "Scheduled" ? "badge-emerald" : p.status === "Needs Approval" ? "badge-amber" : "badge-violet"}">${p.status}</span></td>
                    <td style="font-family:var(--font-mono); font-size:12px;">${p.scheduledFor || "—"}</td>
                  </tr>
                `).join("")}
              </tbody></table></div>`
          }
        </div>

        <div class="card">
          <div class="card-head">
            <h2 class="card-title">Recent Activity Log</h2>
            <span class="badge badge-emerald">Local Audit Trail</span>
          </div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>Action</th><th>Actor</th></tr></thead>
              <tbody>
                ${logs.map((l) => `<tr><td>${l.action}</td><td class="muted">${l.actor}</td></tr>`).join("")}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  }

  async function renderSettings() {
    const counts = {};
    for (const s of db.stores) {
      counts[s] = (await db.repos[s].list()).length;
    }
    const theme = DB.getThemePreference();

    $("appContent").innerHTML = `
      <div class="grid-2">
        <div class="card">
          <div class="card-head">
            <h2 class="card-title">Appearance &amp; Demo Workspace</h2>
            <span class="badge badge-amber">Local Preferences</span>
          </div>
          <p class="muted">Preferences are stored in <code>localStorage</code>. All brand records, posts, and logs live in <code>IndexedDB</code>.</p>
          <div style="display:flex; gap:10px; flex-wrap:wrap; margin-top:14px;">
            <button type="button" id="btnSettingsTheme" class="btn btn-secondary btn-sm">Switch to ${theme === "dark" ? "Light" : "Dark"} Mode</button>
            <button type="button" id="btnResetDemo" class="btn btn-danger btn-sm">Reset Demo Data</button>
          </div>
        </div>

        <div class="card">
          <div class="card-head">
            <h2 class="card-title">IndexedDB Schema Inspector</h2>
            <span class="badge badge-violet">v${db.meta.version} · ${db.meta.engine}</span>
          </div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>Repository</th><th>Records</th></tr></thead>
              <tbody>
                ${db.stores.map((s) => `<tr><td><code>${s}</code></td><td style="font-family:var(--font-mono);">${counts[s]}</td></tr>`).join("")}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    $("btnSettingsTheme").addEventListener("click", () => {
      const next = DB.setThemePreference(DB.getThemePreference() === "dark" ? "light" : "dark");
      applyTheme(next);
      renderSettings();
      UI.toast(`Switched to ${next} mode`);
    });
    $("btnResetDemo").addEventListener("click", handleResetDemo);
  }

  function renderPlaceholder(routeKey) {
    const info = ROUTES[routeKey];
    $("appContent").innerHTML = UI.renderEmptyState({
      badge: "Phase 1 Shell Placeholder",
      title: info.title,
      description: `${info.sub}. The IndexedDB repository layer and navigation route are wired and ready for Phase 2+ implementation.`,
      actionHtml: `<a href="#/dashboard" class="btn btn-primary btn-sm">Back to Dashboard</a>`
    });
  }

  async function handleResetDemo() {
    const ok = await UI.confirmDialog({
      title: "Reset Demo Data?",
      message: "This will clear all local IndexedDB stores and restore the two fictional demo brands (Kora Botanics & Veloce Coffee).",
      confirmLabel: "Reset Demo Data",
      danger: true
    });
    if (!ok) return;
    $("appContent").innerHTML = UI.renderLoading("Restoring demo workspace…");
    await Demo.seedDemoData(db);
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

    if (route === "dashboard") return renderDashboard();
    if (route === "settings") return renderSettings();
    return renderPlaceholder(route);
  }

  async function boot() {
    applyTheme(DB.getThemePreference());
    $("appContent").innerHTML = UI.renderLoading("Initializing IndexedDB…");

    db = await DB.createDatabase();
    const existingBrands = await db.repos.brands.list();
    if (existingBrands.length === 0) {
      await Demo.seedDemoData(db);
    }
    await renderBrandSelector();

    $("brandSelector").addEventListener("change", (e) => {
      activeBrandId = e.target.value;
      localStorage.setItem("socialpulse_active_brand", activeBrandId);
      renderRoute();
    });

    $("searchInput").addEventListener("input", (e) => {
      searchQuery = e.target.value;
      if (getRoute() === "dashboard") renderDashboard();
    });

    $("btnThemeToggle").addEventListener("click", () => {
      const next = DB.setThemePreference(DB.getThemePreference() === "dark" ? "light" : "dark");
      applyTheme(next);
      UI.toast(`Theme: ${next}`);
    });

    $("btnOpenDrawer").addEventListener("click", () => $("sidebar").classList.add("open"));
    $("btnCloseDrawer").addEventListener("click", () => $("sidebar").classList.remove("open"));
    window.addEventListener("hashchange", renderRoute);

    if (!location.hash) location.hash = "#/dashboard";
    await renderRoute();
  }

  boot();
})();
