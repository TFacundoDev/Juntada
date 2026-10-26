// ─── ws/origin.ts: isAllowedOrigin ──────────────────────────────────────────

const { test } = require("node:test");
const assert = require("node:assert/strict");
const { isAllowedOrigin } = require("../../src/ws/origin");

const dev = { nodeEnv: "development" };
const prod = { nodeEnv: "production" };

test("without an Origin header (non-browser client) the socket is allowed", () => {
  assert.equal(isAllowedOrigin(undefined, "localhost:3001", prod), true);
});

test("with CORS_ORIGIN only that exact origin is allowed, in any environment", () => {
  const policy = { corsOrigin: "https://juntada.app", nodeEnv: "production" };
  assert.equal(isAllowedOrigin("https://juntada.app", "api.juntada.app", policy), true);
  assert.equal(isAllowedOrigin("https://evil.example", "api.juntada.app", policy), false);
  assert.equal(isAllowedOrigin("http://localhost:5173", "localhost:3001", { ...policy, nodeEnv: "development" }), false);
});

test("in development without CORS_ORIGIN, Vite on another port and the LAN IP are allowed", () => {
  assert.equal(isAllowedOrigin("http://localhost:5173", "localhost:3001", dev), true);
  assert.equal(isAllowedOrigin("http://192.168.1.20:5173", "192.168.1.20:3001", dev), true);
  assert.equal(isAllowedOrigin("http://localhost:5173", "localhost:3001", { nodeEnv: "test" }), true);
});

test("in production without CORS_ORIGIN the Origin host must match the Host", () => {
  assert.equal(isAllowedOrigin("https://juntada.onrender.com", "juntada.onrender.com", prod), true);
  assert.equal(isAllowedOrigin("https://evil.example", "juntada.onrender.com", prod), false);
  assert.equal(isAllowedOrigin("not a url", "juntada.onrender.com", prod), false);
});
