(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.SocialPulseBackup = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const BACKUP_SCHEMA_VERSION = 1;

  async function exportWorkspace(db) {
    const stores = {};
    for (const s of db.stores) {
      stores[s] = await db.repos[s].list();
    }
    return {
      app: "SocialPulse",
      schemaVersion: BACKUP_SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      stores
    };
  }

  async function exportMediaArchive(db) {
    const media = await db.repos.media.list();
    return {
      app: "SocialPulse-MediaArchive",
      schemaVersion: BACKUP_SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      count: media.length,
      media
    };
  }

  function validateBackupPayload(payload) {
    if (!payload || typeof payload !== "object") {
      return { valid: false, error: "Backup must be a valid JSON object." };
    }
    if (payload.app !== "SocialPulse" || !payload.schemaVersion || !payload.stores || typeof payload.stores !== "object") {
      return { valid: false, error: "Invalid SocialPulse backup schema." };
    }
    if (!Array.isArray(payload.stores.brands)) {
      return { valid: false, error: "Backup is missing required 'brands' array." };
    }
    return { valid: true, error: null };
  }

  async function previewBackupImport(db, payload) {
    const check = validateBackupPayload(payload);
    if (!check.valid) return { valid: false, error: check.error };

    let totalIncoming = 0;
    let conflicts = 0;
    const storeSummary = {};

    for (const storeName of db.stores) {
      const incoming = Array.isArray(payload.stores[storeName]) ? payload.stores[storeName] : [];
      const existing = await db.repos[storeName].list();
      const existingIds = new Set(existing.map((r) => r.id));
      let storeConflicts = 0;
      incoming.forEach((r) => { if (r.id && existingIds.has(r.id)) storeConflicts++; });
      totalIncoming += incoming.length;
      conflicts += storeConflicts;
      storeSummary[storeName] = { incoming: incoming.length, conflicts: storeConflicts };
    }

    return { valid: true, totalIncoming, conflicts, storeSummary, error: null };
  }

  async function importWorkspace(db, payload, mode = "merge") {
    const check = validateBackupPayload(payload);
    if (!check.valid) throw new Error(check.error);

    // Pre-validate all incoming store records before mutating any existing data
    for (const storeName of db.stores) {
      const incoming = Array.isArray(payload.stores[storeName]) ? payload.stores[storeName] : [];
      for (const item of incoming) {
        if (!item || typeof item !== "object") {
          throw new Error(`Invalid record object in store "${storeName}".`);
        }
        if (storeName === "brands" && !String(item.name || "").trim()) {
          throw new Error("Backup contains a brand missing required 'name'.");
        }
        if (storeName === "clients" && !String(item.name || "").trim()) {
          throw new Error("Backup contains a client missing required 'name'.");
        }
      }
    }

    const snapshot = mode === "replace" ? await exportWorkspace(db) : null;

    try {
      if (mode === "replace") {
        await db.clearAll();
      }

      let imported = 0;
      let skipped = 0;
      for (const storeName of db.stores) {
        const incoming = Array.isArray(payload.stores[storeName]) ? payload.stores[storeName] : [];
        const existing = await db.repos[storeName].list();
        const existingIds = new Set(existing.map((r) => r.id));

        for (const item of incoming) {
          if (mode === "merge" && item.id && existingIds.has(item.id)) {
            skipped++;
            continue;
          }
          await db.repos[storeName].create({ ...item });
          imported++;
        }
      }

      return { mode, imported, skipped };
    } catch (err) {
      if (snapshot) {
        await db.clearAll();
        for (const storeName of db.stores) {
          for (const item of snapshot.stores[storeName] || []) {
            await db.repos[storeName].create({ ...item });
          }
        }
      }
      throw err;
    }
  }

  return {
    BACKUP_SCHEMA_VERSION,
    exportWorkspace,
    exportMediaArchive,
    validateBackupPayload,
    previewBackupImport,
    importWorkspace
  };
});
