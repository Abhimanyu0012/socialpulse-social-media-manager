(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.SocialPulseDB = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const DB_NAME = "socialpulse_db";
  const SCHEMA_VERSION = 2;

  const STORES = [
    "clients",
    "brands",
    "posts",
    "media",
    "campaigns",
    "analytics",
    "hashtags",
    "competitors",
    "approvals",
    "activityLogs",
    "tasks",
    "recommendations"
  ];

  const REQUIRED_FIELDS = {
    clients: ["name"],
    brands: ["name"],
    posts: ["brandId", "title"],
    media: ["brandId", "name"],
    campaigns: ["brandId", "name"],
    analytics: ["brandId", "date"],
    hashtags: ["brandId", "tag"],
    competitors: ["brandId", "handle"],
    approvals: ["brandId", "postId"],
    activityLogs: ["brandId", "action"],
    tasks: ["title"],
    recommendations: ["title"]
  };

  function generateId(prefix = "sp") {
    const rand = Math.random().toString(36).slice(2, 8);
    return `${prefix}_${Date.now().toString(36)}_${rand}`;
  }

  function validateRecord(storeName, record) {
    if (!STORES.includes(storeName)) {
      throw new Error(`Unknown repository: ${storeName}`);
    }
    if (!record || typeof record !== "object") {
      throw new Error("Record must be an object.");
    }
    const req = REQUIRED_FIELDS[storeName] || [];
    for (const field of req) {
      if (record[field] === undefined || record[field] === null || String(record[field]).trim() === "") {
        throw new Error(`Missing required field "${field}" for ${storeName}.`);
      }
    }
  }

  // Pluggable Memory Adapter (for Node tests & fallback)
  class MemoryAdapter {
    constructor() {
      this.version = 0;
      this.data = {};
      STORES.forEach((s) => (this.data[s] = new Map()));
    }
    async init(targetVersion = SCHEMA_VERSION) {
      if (this.version < targetVersion) {
        STORES.forEach((s) => {
          if (!this.data[s]) this.data[s] = new Map();
        });
        this.version = targetVersion;
      }
      return { engine: "memory", version: this.version, stores: [...STORES] };
    }
    async getAll(store) { return Array.from(this.data[store].values()); }
    async getById(store, id) { return this.data[store].get(id) || null; }
    async put(store, record) { this.data[store].set(record.id, { ...record }); return record; }
    async remove(store, id) { return this.data[store].delete(id); }
    async clear(store) { this.data[store].clear(); }
  }

  // Browser IndexedDB Adapter with versioned schema migrations
  class IndexedDBAdapter {
    constructor(idbFactory) {
      this.idbFactory = idbFactory;
      this.db = null;
    }
    init(targetVersion = SCHEMA_VERSION) {
      if (this.db) return Promise.resolve({ engine: "indexeddb", version: this.db.version, stores: [...STORES] });
      return new Promise((resolve, reject) => {
        const req = this.idbFactory.open(DB_NAME, targetVersion);
        req.onupgradeneeded = (ev) => {
          const db = ev.target.result;
          STORES.forEach((storeName) => {
            if (!db.objectStoreNames.contains(storeName)) {
              const os = db.createObjectStore(storeName, { keyPath: "id" });
              if (storeName !== "brands" && storeName !== "clients") os.createIndex("brandId", "brandId", { unique: false });
              os.createIndex("createdAt", "createdAt", { unique: false });
            }
          });
        };
        req.onsuccess = (ev) => {
          this.db = ev.target.result;
          resolve({ engine: "indexeddb", version: this.db.version, stores: [...STORES] });
        };
        req.onerror = () => reject(req.error || new Error("IndexedDB open failed"));
      });
    }
    _tx(store, mode, fn) {
      return new Promise((resolve, reject) => {
        if (!this.db) return reject(new Error("IndexedDB not initialized"));
        const tx = this.db.transaction(store, mode);
        const os = tx.objectStore(store);
        const req = fn(os);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error || new Error("IndexedDB request failed"));
        tx.onabort = () => reject(tx.error || new Error("IndexedDB transaction aborted"));
        tx.onerror = () => reject(tx.error || new Error("IndexedDB transaction error"));
      });
    }
    getAll(store) { return this._tx(store, "readonly", (os) => os.getAll()); }
    getById(store, id) { return this._tx(store, "readonly", (os) => os.get(id)).then((r) => r || null); }
    put(store, record) { return this._tx(store, "readwrite", (os) => os.put(record)).then(() => record); }
    remove(store, id) { return this._tx(store, "readwrite", (os) => os.delete(id)).then(() => true); }
    clear(store) { return this._tx(store, "readwrite", (os) => os.clear()).then(() => true); }
  }

  class Repository {
    constructor(adapter, storeName) {
      this.adapter = adapter;
      this.storeName = storeName;
    }
    async list(filterFn) {
      const all = await this.adapter.getAll(this.storeName);
      return filterFn ? all.filter(filterFn) : all;
    }
    async get(id) {
      return this.adapter.getById(this.storeName, id);
    }
    async create(payload) {
      validateRecord(this.storeName, payload);
      const now = new Date().toISOString();
      const record = {
        ...payload,
        id: payload.id || generateId(this.storeName.slice(0, 3)),
        createdAt: payload.createdAt || now,
        updatedAt: now
      };
      return this.adapter.put(this.storeName, record);
    }
    async update(id, patch) {
      const existing = await this.get(id);
      if (!existing) throw new Error(`${this.storeName} record not found: ${id}`);
      const merged = { ...existing, ...patch, id, updatedAt: new Date().toISOString() };
      validateRecord(this.storeName, merged);
      return this.adapter.put(this.storeName, merged);
    }
    async delete(id) {
      return this.adapter.remove(this.storeName, id);
    }
    async clear() {
      return this.adapter.clear(this.storeName);
    }
  }

  async function createDatabase(options = {}) {
    const useIdb = !options.forceMemory && typeof indexedDB !== "undefined";
    const adapter = useIdb ? new IndexedDBAdapter(indexedDB) : new MemoryAdapter();
    const meta = await adapter.init(options.version || SCHEMA_VERSION);

    const repos = {};
    STORES.forEach((s) => {
      repos[s] = new Repository(adapter, s);
    });

    return {
      meta,
      stores: STORES,
      repos,
      async clearAll() {
        for (const s of STORES) await repos[s].clear();
      }
    };
  }

  // Theme Preference Helpers (localStorage-safe)
  function getThemePreference(storage = typeof localStorage !== "undefined" ? localStorage : null) {
    try {
      const val = storage ? storage.getItem("socialpulse_theme") : null;
      return val === "light" ? "light" : "dark";
    } catch {
      return "dark";
    }
  }

  function setThemePreference(theme, storage = typeof localStorage !== "undefined" ? localStorage : null) {
    const normalized = theme === "light" ? "light" : "dark";
    try {
      if (storage) storage.setItem("socialpulse_theme", normalized);
    } catch {}
    return normalized;
  }

  return {
    DB_NAME,
    SCHEMA_VERSION,
    STORES,
    generateId,
    validateRecord,
    MemoryAdapter,
    IndexedDBAdapter,
    createDatabase,
    getThemePreference,
    setThemePreference
  };
});
