// ─── state/persistence.ts sin REDIS_URL ──────────────────────────────────────
// Es el modo por defecto (todo en memoria): todas las funciones deben ser un
// no-op seguro, sin intentar conectarse a nada.

const { test } = require("node:test");
const assert = require("node:assert/strict");

delete process.env.REDIS_URL;

const { rooms, groups } = require("../../src/state/roomStore");
const persistence = require("../../src/state/persistence");

test("sin REDIS_URL la persistencia está apagada y la salud lo informa", () => {
  assert.equal(persistence.enabled, false);
  assert.equal(persistence.redisHealth(), "disabled");
});

test("guardar y restaurar no hacen nada y no tocan el estado en memoria", async () => {
  rooms.set("ROOM1", { code: "ROOM1" });
  await assert.doesNotReject(persistence.saveSnapshot());
  await assert.doesNotReject(persistence.loadSnapshot());
  assert.deepEqual([...rooms.keys()], ["ROOM1"]);
  assert.equal(groups.size, 0);
  rooms.clear();
});

test("el loop de snapshots no arranca sin Redis", () => {
  persistence.startSnapshotLoop();
  persistence.stopSnapshotLoop();
});
