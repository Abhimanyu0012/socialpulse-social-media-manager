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
        <p class="muted">${message}</p>
      </div>
    `;
  }

  function renderEmptyState({ badge = "Empty", title, description, actionHtml = "" }) {
    return `
      <div class="empty-state">
        <span class="badge badge-violet">${badge}</span>
        <h3>${title}</h3>
        <p>${description}</p>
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

  return { esc, toast, renderLoading, renderEmptyState, confirmDialog };
})();
