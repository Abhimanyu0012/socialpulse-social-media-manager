const test = require("node:test");
const assert = require("node:assert/strict");
const DB = require("../js/db.js");
const Core = require("../js/core.js");

test("Brand CRUD and complete brand isolation / cascade delete", async () => {
  const db = await DB.createDatabase({ forceMemory: true });
  const b1 = await db.repos.brands.create({ name: "Brand One", voice: "Bold", primaryColor: "#f4bc68" });
  const b2 = await db.repos.brands.create({ name: "Brand Two", voice: "Calm", primaryColor: "#9275e8" });

  await db.repos.posts.create({ brandId: b1.id, title: "B1 Post", status: "Draft" });
  await db.repos.posts.create({ brandId: b2.id, title: "B2 Post", status: "Draft" });
  await db.repos.media.create({ brandId: b1.id, name: "b1.png" });

  assert.equal(Core.filterByBrand(await db.repos.posts.list(), b1.id).length, 1);
  assert.equal(Core.filterByBrand(await db.repos.posts.list(), b2.id).length, 1);

  await Core.deleteBrandCascade(db, b1.id);
  assert.equal((await db.repos.brands.list()).length, 1);
  assert.equal((await db.repos.posts.list()).length, 1);
  assert.equal((await db.repos.media.list()).length, 0);
});

test("Post CRUD, caption versions, duplication, and platform character guidance", async () => {
  const db = await DB.createDatabase({ forceMemory: true });
  const b = await db.repos.brands.create({ name: "Kora" });

  const post = await db.repos.posts.create({
    brandId: b.id,
    title: "Routine Reel",
    platform: "X / Twitter",
    captions: ["Version A short hook", "Version B longer storytelling hook"],
    status: "Draft"
  });

  const updated = await db.repos.posts.update(post.id, {
    captions: ["Updated A", "Version B longer storytelling hook", "Version C"]
  });
  assert.equal(updated.captions.length, 3);

  const dup = await Core.duplicatePost(db, post.id);
  assert.notEqual(dup.id, post.id);
  assert.equal(dup.status, "Draft");
  assert.ok(dup.title.includes("(Copy)"));

  const okGuide = Core.getCharGuidance("X / Twitter", "Short tweet");
  assert.equal(okGuide.state, "ok");
  const overGuide = Core.getCharGuidance("X / Twitter", "a".repeat(300));
  assert.equal(overGuide.state, "over");
});

test("Calendar date handling, month/week grids, and drag-and-drop rescheduling", async () => {
  const db = await DB.createDatabase({ forceMemory: true });
  const b = await db.repos.brands.create({ name: "Veloce" });
  const post = await db.repos.posts.create({
    brandId: b.id,
    title: "Coffee Drop",
    scheduledDate: "2026-12-28",
    scheduledFor: "2026-12-28 09:00",
    status: "Scheduled"
  });

  const grid = Core.getMonthGrid(2026, 11); // Dec 2026
  assert.equal(grid.length, 42);
  assert.ok(grid.some((c) => c.dateKey === "2026-12-28" && c.inMonth));

  const week = Core.getWeekDays("2026-12-28");
  assert.equal(week.length, 7);

  const moved = await Core.reschedulePost(db, post.id, "2026-12-30");
  assert.equal(moved.scheduledDate, "2026-12-30");
  assert.equal(moved.scheduledFor, "2026-12-30 09:00");
});

test("Media storage and file validation enforce size and MIME limits", async () => {
  const validImg = Core.validateMediaFile({ name: "hero.png", type: "image/png", size: 1024 * 1024 });
  assert.equal(validImg.valid, true);
  assert.equal(validImg.kind, "image");

  const bigImg = Core.validateMediaFile({ name: "huge.png", type: "image/png", size: 8 * 1024 * 1024 });
  assert.equal(bigImg.valid, false);

  const bigVid = Core.validateMediaFile({ name: "clip.mp4", type: "video/mp4", size: 30 * 1024 * 1024 });
  assert.equal(bigVid.valid, false);

  const badType = Core.validateMediaFile({ name: "script.exe", type: "application/x-msdownload", size: 500 });
  assert.equal(badType.valid, false);

  const db = await DB.createDatabase({ forceMemory: true });
  const m = await db.repos.media.create({ brandId: "b1", name: "hero.png", kind: "image", folder: "Reels", tags: ["hook"] });
  assert.equal((await db.repos.media.list()).length, 1);
  await db.repos.media.delete(m.id);
  assert.equal((await db.repos.media.list()).length, 0);
});

test("Post status transitions accept all 7 lifecycle statuses and reject invalid ones", async () => {
  const db = await DB.createDatabase({ forceMemory: true });
  const p = await db.repos.posts.create({ brandId: "b1", title: "Lifecycle Test", status: "Draft" });

  for (const st of Core.STATUSES) {
    const res = await Core.transitionPostStatus(db, p.id, st);
    assert.equal(res.status, st);
  }
  await assert.rejects(() => Core.transitionPostStatus(db, p.id, "UnknownStatus"), /Invalid post status/);
});
