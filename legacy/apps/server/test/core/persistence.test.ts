// ─── state/persistence.ts: snapshot a Redis y restauración ───────────────────
// Si esto falla, las salas quedan corruptas o se pierden después de un deploy.
// Se usa un ioredis falso (en memoria) inyectado antes de cargar el módulo,
// porque persistence.ts crea el cliente al importarse y lee REDIS_URL de env.

const { test, beforeEach, after } = require("node:test");
const assert = require("node:assert/strict");

process.env.REDIS_URL = "redis://fake:6379";
process.env.REDIS_NAMESPACE = "test-ns";

// ── ioredis falso ────────────────────────────────────────────────────────────
const fake = {
  store: new Map<string, { value: string; ttl?: number }>(),
  failSet: false,
  failGet: false,
  instance: null as { status: string } | null,
};
class FakeRedis {
  status = "ready";
  constructor() {
    fake.instance = this;
  }
  on() {}
  async set(key: string, value: string, _mode: string, ttl: number) {
    if (fake.failSet) throw new Error("redis caído");
    fake.store.set(key, { value, ttl });
  }
  async get(key: string) {
    if (fake.failGet) throw new Error("redis caído");
    return fake.store.get(key)?.value ?? null;
  }
}
const ioredisPath = require.resolve("ioredis");
require.cache[ioredisPath] = { id: ioredisPath, filename: ioredisPath, loaded: true, exports: FakeRedis } as never;

const { rooms, groups, timers } = require("../../src/state/roomStore");
const persistence = require("../../src/state/persistence");
const { getEngine } = require("../../src/games/registry");

const KEY = "test-ns:snapshot";

function makeRoom(overrides: Record<string, unknown> = {}) {
  return {
    code: "ROOM1",
    gameType: "impostor",
    phase: "lobby",
    hostId: "p1",
    round: null,
    players: [{ id: "p1", name: "Ana", online: true }],
    waitingPlayers: [{ id: "p2", name: "Beto", online: true }],
    ...overrides,
  };
}
function makeGroup(overrides: Record<string, unknown> = {}) {
  return { code: "GRPCD", members: [{ id: "m1", name: "Ana", online: true }], instances: [], ...overrides };
}
const snapshotOf = (payload: object) => JSON.stringify(payload);

beforeEach(() => {
  fake.store.clear();
  fake.failSet = false;
  fake.failGet = false;
  if (fake.instance) fake.instance.status = "ready";
  rooms.clear();
  groups.clear();
  persistence.stopSnapshotLoop();
});
after(() => {
  for (const t of timers.values()) clearTimeout(t);
  timers.clear();
  persistence.stopSnapshotLoop();
});

test("con REDIS_URL configurada la persistencia está activa", () => {
  assert.equal(persistence.enabled, true);
});

test("saveSnapshot guarda salas y grupos bajo la clave con namespace y un TTL de 24 h", async () => {
  rooms.set("ROOM1", makeRoom());
  groups.set("GRPCD", makeGroup());

  await persistence.saveSnapshot();

  const saved = fake.store.get(KEY);
  if (!saved) throw new Error("no se guardó nada bajo la clave con namespace");
  assert.equal(saved.ttl, 24 * 60 * 60);
  const data = JSON.parse(saved.value);
  assert.equal(data.schemaVersion, 1);
  assert.deepEqual(
    data.rooms.map(([code]: [string]) => code),
    ["ROOM1"],
  );
  assert.deepEqual(
    data.groups.map(([code]: [string]) => code),
    ["GRPCD"],
  );
});

test("saveSnapshot no propaga el error si Redis falla: la persistencia es opcional", async () => {
  fake.failSet = true;
  await assert.doesNotReject(persistence.saveSnapshot());
});

test("loadSnapshot restaura salas y grupos y deja a todos offline hasta que reconecten", async () => {
  fake.store.set(KEY, {
    value: snapshotOf({
      schemaVersion: 1,
      rooms: [["ROOM1", makeRoom()]],
      groups: [["GRPCD", makeGroup()]],
    }),
  } as never);

  await persistence.loadSnapshot();

  const room = rooms.get("ROOM1");
  assert.ok(room, "la sala no se restauró");
  assert.equal(room.players[0].online, false);
  assert.equal(room.waitingPlayers[0].online, false);
  const group = groups.get("GRPCD");
  assert.ok(group, "el grupo no se restauró");
  assert.equal(group.members[0].online, false);
});

test("un snapshot viejo sin waitingPlayers se completa en vez de romper las salas restauradas", async () => {
  const legacy: Record<string, unknown> = makeRoom();
  delete legacy.waitingPlayers;
  fake.store.set(KEY, { value: snapshotOf({ schemaVersion: 1, rooms: [["ROOM1", legacy]], groups: [] }) } as never);

  await persistence.loadSnapshot();

  assert.deepEqual(rooms.get("ROOM1").waitingPlayers, []);
});

test("al restaurar una sala con ronda se llama a migrateRound del engine y se reprograma su timer", async () => {
  const engine = getEngine("impostor");
  const original = { migrateRound: engine.migrateRound, getPhaseTimerEnd: engine.getPhaseTimerEnd };
  const calls = { migrate: [] as string[], timerEnd: 0 };
  engine.migrateRound = (room: { code: string }) => {
    calls.migrate.push(room.code);
  };
  engine.getPhaseTimerEnd = () => {
    calls.timerEnd++;
    return null;
  };
  try {
    fake.store.set(KEY, {
      value: snapshotOf({ schemaVersion: 1, rooms: [["ROOM1", makeRoom({ round: { stale: true } })]], groups: [] }),
    } as never);

    await persistence.loadSnapshot();

    assert.deepEqual(calls.migrate, ["ROOM1"]);
    assert.equal(calls.timerEnd, 1);
  } finally {
    engine.migrateRound = original.migrateRound;
    engine.getPhaseTimerEnd = original.getPhaseTimerEnd;
  }
});

test("una sala sin ronda no llama a migrateRound", async () => {
  const engine = getEngine("impostor");
  const original = engine.migrateRound;
  let migrated = 0;
  engine.migrateRound = () => {
    migrated++;
  };
  try {
    fake.store.set(KEY, { value: snapshotOf({ schemaVersion: 1, rooms: [["ROOM1", makeRoom()]], groups: [] }) } as never);
    await persistence.loadSnapshot();
    assert.equal(migrated, 0);
  } finally {
    engine.migrateRound = original;
  }
});

test("un snapshot de otra versión de esquema igual se restaura (solo avisa en el log)", async () => {
  fake.store.set(KEY, { value: snapshotOf({ schemaVersion: 99, rooms: [["ROOM1", makeRoom()]], groups: [] }) } as never);
  await persistence.loadSnapshot();
  assert.ok(rooms.has("ROOM1"));
});

test("sin snapshot guardado no toca nada", async () => {
  await persistence.loadSnapshot();
  assert.equal(rooms.size, 0);
  assert.equal(groups.size, 0);
});

test("un snapshot corrupto se ignora sin romper el arranque ni dejar datos a medias", async () => {
  fake.store.set(KEY, { value: "{esto no es json" } as never);
  await assert.doesNotReject(persistence.loadSnapshot());
  assert.equal(rooms.size, 0);
  assert.equal(groups.size, 0);
});

test("si Redis falla al leer, el arranque sigue con el estado vacío", async () => {
  fake.failGet = true;
  await assert.doesNotReject(persistence.loadSnapshot());
  assert.equal(rooms.size, 0);
});

test("ida y vuelta: lo que se guarda es lo que se restaura", async () => {
  rooms.set("ROOM1", makeRoom());
  groups.set("GRPCD", makeGroup());
  await persistence.saveSnapshot();
  rooms.clear();
  groups.clear();

  await persistence.loadSnapshot();

  assert.deepEqual([...rooms.keys()], ["ROOM1"]);
  assert.deepEqual([...groups.keys()], ["GRPCD"]);
});

test("redisHealth informa ok cuando está conectado y degraded cuando no", () => {
  assert.equal(persistence.redisHealth(), "ok");
  (fake.instance as { status: string }).status = "reconnecting";
  assert.equal(persistence.redisHealth(), "degraded");
});

test("el loop guarda cada 20 s, no se duplica al arrancarlo dos veces y se puede detener", async (t: import("node:test").TestContext) => {
  t.mock.timers.enable({ apis: ["setInterval"] });
  rooms.set("ROOM1", makeRoom());

  persistence.startSnapshotLoop();
  persistence.startSnapshotLoop();
  t.mock.timers.tick(20_000);
  await new Promise(resolve => setImmediate(resolve));
  assert.ok(fake.store.has(KEY), "el loop no guardó tras 20 s");

  fake.store.clear();
  persistence.stopSnapshotLoop();
  t.mock.timers.tick(60_000);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(fake.store.size, 0, "el loop siguió guardando después de detenerlo");
});
