const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");

test("V1.0.0 Release Metadata: package.json, index.html, sw.js, README.md, and CHANGELOG.md match 1.0.0", () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  const sw = fs.readFileSync(path.join(root, "sw.js"), "utf8");
  const readme = fs.readFileSync(path.join(root, "README.md"), "utf8");
  const changelog = fs.readFileSync(path.join(root, "CHANGELOG.md"), "utf8");

  assert.equal(pkg.version, "1.0.0");
  assert.equal(pkg.scripts.test, "node --test test/*.test.js");
  assert.ok(html.includes("v1.0.0"));
  assert.ok(sw.includes("socialpulse-shell-v1.0.0"));
  assert.ok(readme.includes("1.0.0"));
  assert.ok(changelog.includes("## [1.0.0]"));
});
