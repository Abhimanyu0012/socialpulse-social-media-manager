const test = require("node:test");
const assert = require("node:assert/strict");
const DB = require("../js/db.js");

test("IndexedDB fallback (forceMemory) initializes cleanly when browser IDB is unavailable", async () => {
  const db = await DB.createDatabase({ forceMemory: true });
  assert.equal(db.meta.engine, "memory");
  const brand = await db.repos.brands.create({ name: "<script>alert(1)</script>" });
  assert.ok(brand.id);
});
