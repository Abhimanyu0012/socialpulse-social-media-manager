const test = require("node:test");
const assert = require("node:assert/strict");
const DB = require("../js/db.js");
const Demo = require("../js/demo-data.js");

test("Database initialization creates all versioned repositories", async () => {
  const db = await DB.createDatabase({ forceMemory: true });
  assert.equal(db.meta.version, DB.SCHEMA_VERSION);
  assert.equal(db.stores.length, DB.STORES.length);
  for (const name of DB.STORES) {
    assert.ok(db.repos[name], `Missing repository: ${name}`);
  }
});

test("Schema versioning supports upgrading to higher target version cleanly", async () => {
  const adapter = new DB.MemoryAdapter();
  const v1 = await adapter.init(1);
  assert.equal(v1.version, 1);
  const v2 = await adapter.init(2);
  assert.equal(v2.version, 2);
});

test("ID generation produces unique prefixed IDs", () => {
  const ids = new Set();
  for (let i = 0; i < 50; i++) ids.add(DB.generateId("pos"));
  assert.equal(ids.size, 50);
  for (const id of ids) assert.ok(id.startsWith("pos_"));
});

test("Validation rejects unknown stores and missing required fields", async () => {
  const db = await DB.createDatabase({ forceMemory: true });
  assert.throws(() => DB.validateRecord("unknownStore", { name: "x" }), /Unknown repository/);
  await assert.rejects(() => db.repos.brands.create({}), /Missing required field "name"/);
  await assert.rejects(() => db.repos.posts.create({ brandId: "b1" }), /Missing required field "title"/);
});

test("CRUD operations and data persistence work across repositories", async () => {
  const db = await DB.createDatabase({ forceMemory: true });

  const brand = await db.repos.brands.create({ name: "Test Brand" });
  assert.ok(brand.id);

  const fetched = await db.repos.brands.get(brand.id);
  assert.equal(fetched.name, "Test Brand");

  const updated = await db.repos.brands.update(brand.id, { name: "Test Brand v2" });
  assert.equal(updated.name, "Test Brand v2");

  const post = await db.repos.posts.create({ brandId: brand.id, title: "Launch Reel", status: "Draft" });
  assert.equal((await db.repos.posts.list()).length, 1);

  await db.repos.posts.delete(post.id);
  assert.equal((await db.repos.posts.list()).length, 0);
});

test("Demo seeding populates 2 fictional brands and all 9 stores cleanly", async () => {
  const db = await DB.createDatabase({ forceMemory: true });
  await Demo.seedDemoData(db);

  const brands = await db.repos.brands.list();
  assert.equal(brands.length, 2);
  assert.ok(brands.every((b) => b.isDemo === true));

  for (const store of DB.STORES) {
    const items = await db.repos[store].list();
    assert.ok(items.length >= 1, `Expected demo records in ${store}`);
  }
});

test("Theme preferences persist and default safely to dark", () => {
  const store = new Map();
  const mockStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v))
  };

  assert.equal(DB.getThemePreference(mockStorage), "dark");
  DB.setThemePreference("light", mockStorage);
  assert.equal(DB.getThemePreference(mockStorage), "light");
  DB.setThemePreference("invalid_value", mockStorage);
  assert.equal(DB.getThemePreference(mockStorage), "dark");
});
