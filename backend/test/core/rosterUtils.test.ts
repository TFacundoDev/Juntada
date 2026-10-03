// ─── rooms/rosterUtils.ts: pickHostReplacement ──────────────────────────────

const { test } = require("node:test");
const assert = require("node:assert/strict");
const { pickHostReplacement } = require("../../src/rooms/rosterUtils");

const entry = (id: string, online: boolean) => ({ id, name: id, online });

test("pickHostReplacement prefers another online entry over an offline one that comes first", () => {
  const roster = [entry("host", true), entry("off", false), entry("on", true)];
  assert.equal(pickHostReplacement(roster, "host").id, "on");
});

test("pickHostReplacement falls back to an offline entry when everyone else is offline", () => {
  const roster = [entry("host", true), entry("off1", false), entry("off2", false)];
  assert.equal(pickHostReplacement(roster, "host").id, "off1");
});

test("pickHostReplacement never returns the leaving entry itself", () => {
  const roster = [entry("host", true), entry("other", true)];
  assert.notEqual(pickHostReplacement(roster, "host").id, "host");
});

test("pickHostReplacement returns undefined when the leaver is the only entry", () => {
  assert.equal(pickHostReplacement([entry("host", true)], "host"), undefined);
  assert.equal(pickHostReplacement([], "host"), undefined);
});
