const test = require("node:test");
const assert = require("node:assert/strict");
const DB = require("../js/db.js");
const Demo = require("../js/demo-data.js");
const Assistant = require("../js/assistant.js");
const Backup = require("../js/backup.js");
const Integrations = require("../js/integrations.js");

test("Rule-based Content Assistant generates ideas, templates & variations honestly without external AI", async () => {
  const provider = Assistant.createContentProvider();
  assert.equal(provider.isRealAi, false);
  const out = await provider.generate({ topic: "Sunscreen", platform: "LinkedIn", tone: "Clinical", pillar: "Education", audience: "D2C Founders" });
  assert.equal(out.ideas.length, 3);
  assert.equal(out.variations.length, 3);
  assert.equal(out.platformGuidance.limit, 3000);
});

test("Backup & Restore validates schema, detects conflicts, and preserves brand/post/campaign relationships", async () => {
  const db1 = await DB.createDatabase({ forceMemory: true });
  await Demo.seedDemoData(db1);

  const exported = await Backup.exportWorkspace(db1);
  assert.equal(Backup.validateBackupPayload(exported).valid, true);
  assert.equal(exported.stores.brands.length, 2);

  const mediaArchive = await Backup.exportMediaArchive(db1);
  assert.ok(mediaArchive.count >= 2);

  // Invalid backup rejected
  assert.equal(Backup.validateBackupPayload({ foo: "bar" }).valid, false);

  // Conflict detection on same DB
  const previewSame = await Backup.previewBackupImport(db1, exported);
  assert.ok(previewSame.conflicts > 0);

  // Merge skips conflicts
  const mergeRes = await Backup.importWorkspace(db1, exported, "merge");
  assert.equal(mergeRes.imported, 0);
  assert.ok(mergeRes.skipped > 0);

  // Replace on fresh DB preserves relationships
  const db2 = await DB.createDatabase({ forceMemory: true });
  const repRes = await Backup.importWorkspace(db2, exported, "replace");
  assert.ok(repRes.imported > 0);
  const posts2 = await db2.repos.posts.list();
  const brands2 = await db2.repos.brands.list();
  assert.ok(posts2.every((p) => brands2.some((b) => b.id === p.brandId)));
});

test("Platform Integration Readiness documents Instagram, Facebook, LinkedIn, and X without fake tokens", () => {
  const adapters = Integrations.getAdapters();
  assert.equal(adapters.length, 4);
  for (const a of adapters) {
    assert.ok(a.requiredPermissions.length > 0);
    assert.ok(a.backendRequirements.includes("Requires"));
    assert.equal(a.status, "Architecture Ready (Backend Required)");
  }
});
