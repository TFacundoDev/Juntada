// ─── ws/rateLimiter.ts: isAllowed (fixed window) ────────────────────────────

const { test } = require("node:test");
const assert = require("node:assert/strict");
const { isAllowed } = require("../../src/ws/rateLimiter");

// Each test uses its own key so the module-level bucket map never leaks state
// between them.

test("isAllowed lets through up to `limit` calls in a window and blocks the next one", () => {
  const key = "1.1.1.1:limit";
  assert.equal(isAllowed(key, 3, 1000), true);
  assert.equal(isAllowed(key, 3, 1000), true);
  assert.equal(isAllowed(key, 3, 1000), true);
  assert.equal(isAllowed(key, 3, 1000), false);
  assert.equal(isAllowed(key, 3, 1000), false, "stays blocked for the rest of the window");
});

test("isAllowed keeps separate counters per key", () => {
  assert.equal(isAllowed("2.2.2.2:a", 1, 1000), true);
  assert.equal(isAllowed("2.2.2.2:a", 1, 1000), false);
  assert.equal(isAllowed("2.2.2.2:b", 1, 1000), true, "a different message type from the same IP has its own budget");
});

test("isAllowed opens a fresh window once the previous one has elapsed", (t: any) => {
  t.mock.timers.enable({ apis: ["Date"] });
  const key = "3.3.3.3:window";
  assert.equal(isAllowed(key, 1, 1000), true);
  assert.equal(isAllowed(key, 1, 1000), false);

  t.mock.timers.tick(999);
  assert.equal(isAllowed(key, 1, 1000), false, "still inside the window");

  t.mock.timers.tick(1);
  assert.equal(isAllowed(key, 1, 1000), true, "window elapsed, counter restarts");
  assert.equal(isAllowed(key, 1, 1000), false);
});
