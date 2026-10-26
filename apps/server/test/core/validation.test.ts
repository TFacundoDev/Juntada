// ─── ws/validation.ts: validateMessage ──────────────────────────────────────

const { test } = require("node:test");
const assert = require("node:assert/strict");
const { validateMessage } = require("../../src/ws/validation");

// Names inherited from Object.prototype: a plain-object lookup by `type`
// resolves these to functions, which must never be mistaken for a schema.
const PROTOTYPE_KEYS = ["toString", "constructor", "__proto__", "hasOwnProperty", "valueOf"];

test("validateMessage accepts a well-formed message", () => {
  const result = validateMessage({ type: "join_room", code: "ABCD" });
  assert.equal(result.ok, true);
  assert.deepEqual(result.data, { type: "join_room", code: "ABCD" });
});

test("validateMessage rejects a known type with an invalid shape", () => {
  assert.deepEqual(validateMessage({ type: "join_room" }), { ok: false, error: "Mensaje inválido" });
});

test("validateMessage rejects an unknown type", () => {
  assert.deepEqual(validateMessage({ type: "nope" }), { ok: false, error: "Tipo de mensaje desconocido" });
  assert.deepEqual(validateMessage({}), { ok: false, error: "Tipo de mensaje desconocido" });
  assert.deepEqual(validateMessage(null), { ok: false, error: "Tipo de mensaje desconocido" });
});

for (const key of PROTOTYPE_KEYS) {
  test(`validateMessage rejects the prototype key "${key}" as an unknown type instead of throwing`, () => {
    assert.deepEqual(validateMessage({ type: key }), { ok: false, error: "Tipo de mensaje desconocido" });
  });
}
