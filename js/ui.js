window.SocialPulseUI = (() => {
  "use strict";

  function esc(val) {
    return String(val ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function safeUrl(val, allowDataMedia = false) {
    const raw = String(val ?? "").trim();
    if (!raw) return "";
    if (allowDataMedia && /^data:(image|video)\/[a-z0-9.+-]+;base64,/i.test(raw)) return raw;
    if (/^https?:\/\//i.test(raw)) return raw;
    if (/^[#\/]/.test(raw) && !/^\/\//.test(raw)) return raw;
    return "";
  }

  function toast(msg) {
    const el = document.getElementById("spToast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toast._tid);
    toast._tid = setTimeout(() => el.classList.remove("show"), 2600);
  }

  function renderLoading(message = "Loading workspace…") {
    return `
      <div class="loading-state" role="status">
        <div class="spinner"></div>
        <p class="muted">${esc(message)}</p>
      </div>
    `;
  }

  function renderEmptyState({ badge = "Empty", title, description, actionHtml = "" }) {
    return `
      <div class="empty-state">
        <span class="badge badge-violet">${esc(badge)}</span>
        <h3>${esc(title)}</h3>
        <p>${esc(description)}</p>
        ${actionHtml}
      </div>
    `;
  }

  function confirmDialog({ title, message, confirmLabel = "Confirm", danger = false }) {
    return new Promise((resolve) => {
      const backdrop = document.getElementById("spModal");
      const titleEl = document.getElementById("spModalTitle");
      const bodyEl = document.getElementById("spModalBody");
      const okBtn = document.getElementById("spModalOk");
      const cancelBtn = document.getElementById("spModalCancel");

      titleEl.textContent = title;
      bodyEl.textContent = message;
      okBtn.textContent = confirmLabel;
      okBtn.className = "btn btn-sm " + (danger ? "btn-danger" : "btn-primary");
      backdrop.classList.add("open");

      const cleanup = (val) => {
        backdrop.classList.remove("open");
        okBtn.onclick = null;
        cancelBtn.onclick = null;
        resolve(val);
      };
      okBtn.onclick = () => cleanup(true);
      cancelBtn.onclick = () => cleanup(false);
    });
  }

  return { esc, safeUrl, toast, renderLoading, renderEmptyState, confirmDialog };
})();
