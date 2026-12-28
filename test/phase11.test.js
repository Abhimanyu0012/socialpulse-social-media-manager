const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const DB = require("../js/db.js");
const Demo = require("../js/demo-data.js");

test("V0.9 Demo Workspace: preserveExisting=true loads demo records without deleting user data", async () => {
  const db = await DB.createDatabase({ forceMemory: true });
  await db.repos.clients.create({ id: "user_client_1", name: "Real Agency Client" });
  await db.repos.brands.create({ id: "user_brand_1", clientId: "user_client_1", name: "Real Brand" });

  await Demo.seedDemoData(db, { preserveExisting: true });

  const clients = await db.repos.clients.list();
  const brands = await db.repos.brands.list();
  assert.ok(clients.some((c) => c.id === "user_client_1"));
  assert.ok(clients.some((c) => c.isDemo === true));
  assert.ok(brands.some((b) => b.id === "user_brand_1"));
  assert.ok(brands.some((b) => b.isDemo === true));
});

test("V0.9 Demo Workspace: removeDemoData deletes only demo records and keeps user records intact", async () => {
  const db = await DB.createDatabase({ forceMemory: true });
  await Demo.seedDemoData(db);
  await db.repos.clients.create({ id: "user_client_2", name: "Kept Client" });
  await db.repos.brands.create({ id: "user_brand_2", clientId: "user_client_2", name: "Kept Brand" });

  const removed = await Demo.removeDemoData(db);
  assert.ok(removed > 0);

  const clients = await db.repos.clients.list();
  const brands = await db.repos.brands.list();
  assert.equal(clients.length, 1);
  assert.equal(clients[0].id, "user_client_2");
  assert.equal(brands.length, 1);
  assert.equal(brands[0].id, "user_brand_2");
});

test("V0.9 Docs & SW: README documents local-first privacy/limitations and sw.js is versioned", () => {
  const readme = fs.readFileSync(path.join(__dirname, "..", "README.md"), "utf8");
  const sw = fs.readFileSync(path.join(__dirname, "..", "sw.js"), "utf8");

  assert.ok(/local-first/i.test(readme));
  assert.ok(/No Remote Sync/i.test(readme));
  assert.ok(/No Live Platform Publishing/i.test(readme));
  assert.ok(/socialpulse-shell-v\d+\.\d+\.\d+/.test(sw));
});
