// ─── games/registry.ts: getEngine ───────────────────────────────────────────

const { test } = require("node:test");
const assert = require("node:assert/strict");
const { getEngine } = require("../../src/games/registry");

test("getEngine returns the engine registered for a known game", () => {
  assert.equal(getEngine("impostor")?.id, "impostor");
});

test("getEngine returns undefined for an unknown or missing game", () => {
  assert.equal(getEngine("nope"), undefined);
  assert.equal(getEngine(""), undefined);
  assert.equal(getEngine(null), undefined);
  assert.equal(getEngine(undefined), undefined);
});

test("getEngine never resolves a name inherited from Object.prototype", () => {
  for (const key of ["toString", "constructor", "__proto__", "hasOwnProperty", "valueOf"]) {
    assert.equal(getEngine(key), undefined, key);
  }
});
