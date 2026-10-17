// ─── ws/shared.ts: scheduleOfflineReaction ──────────────────────────────────
// Verifies the grace period between a player going offline and a game's own
// onPlayerOffline reaction actually firing — the whole point being that a
// brief disconnect (bad signal, answering a text) shouldn't cost anyone
// their turn the instant the socket drops.

const { test, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const { rooms, clients } = require("../../src/state/roomStore");
const roomService = require("../../src/rooms/roomService");
const { scheduleOfflineReaction, scheduleOfflineKick, PLAYER_OFFLINE_TIMEOUT_MS } = require("../../src/ws/shared");
const groupService = require("../../src/rooms/groupService");
const roomHandlers = require("../../src/ws/roomHandlers");
const groupHandlers = require("../../src/ws/groupHandlers");
const { groups } = require("../../src/state/roomStore");
const rayadoEngine = require("../../src/games/rayado-libre/engine");
const { fakeSocket } = require("../testUtils");

beforeEach(() => {
  rooms.clear();
  groups.clear();
  clients.clear();
});

function makeDrawingRoom() {
  const { room } = roomService.createRoom(fakeSocket(), { accountId: "acc-ana", username: "Ana", gameType: "rayado-libre" });
  roomService.joinRoom(fakeSocket(), { code: room.code, accountId: "acc-beto", username: "Beto" });
  roomService.joinRoom(fakeSocket(), { code: room.code, accountId: "acc-caro", username: "Caro" });
  Object.keys(room.config.enabledCategories).forEach((k: string) => {
    room.config.enabledCategories[k] = true;
  });
  rayadoEngine.startRound(room);
  const drawerId = room.round.drawerId;
  rayadoEngine.handleAction(room, drawerId, "choose_word", { word: room.round.wordChoices[0] });
  return { room, drawerId };
}

test("scheduleOfflineReaction leaves the turn alone before the grace period elapses", (t: any) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const { room, drawerId } = makeDrawingRoom();
  room.players.find((p: any) => p.id === drawerId).online = false;

  scheduleOfflineReaction(room.code, drawerId);
  t.mock.timers.tick(19_000);
  assert.equal(room.phase, "drawing", "should still be waiting — the grace period hasn't fully elapsed");
});

test("scheduleOfflineReaction reacts (ends the drawer's turn) once the full grace period of being offline has passed", (t: any) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const { room, drawerId } = makeDrawingRoom();
  room.players.find((p: any) => p.id === drawerId).online = false;

  scheduleOfflineReaction(room.code, drawerId);
  t.mock.timers.tick(20_000);
  assert.equal(room.phase, "reveal", "the drawer's turn should have ended once the grace period ran out");
});

test("scheduleOfflineReaction does nothing if the player reconnected before the grace period elapsed", (t: any) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const { room, drawerId } = makeDrawingRoom();
  room.players.find((p: any) => p.id === drawerId).online = false;

  scheduleOfflineReaction(room.code, drawerId);
  room.players.find((p: any) => p.id === drawerId).online = true; // reconnected

  t.mock.timers.tick(20_000);
  assert.equal(room.phase, "drawing", "reconnecting in time should cancel the reaction");
});

test("repeated disconnects within the grace period only ever end the turn once, not once per call", (t: any) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const { room, drawerId } = makeDrawingRoom();
  room.players.find((p: any) => p.id === drawerId).online = false;

  // A flaky connection re-scheduling on every drop used to stack a fresh,
  // untracked setTimeout each time instead of replacing the pending one —
  // once the grace period ran out, every stacked timer fired in turn and
  // called the engine's onPlayerOffline reaction again for each one.
  scheduleOfflineReaction(room.code, drawerId);
  t.mock.timers.tick(10_000);
  scheduleOfflineReaction(room.code, drawerId);
  t.mock.timers.tick(10_000);
  scheduleOfflineReaction(room.code, drawerId);

  t.mock.timers.tick(60_000);
  assert.equal(room.phase, "reveal", "the (single) reaction should have ended the drawer's turn");

  const phaseAfterFirstReaction = room.phase;
  t.mock.timers.tick(60_000);
  assert.equal(room.phase, phaseAfterFirstReaction, "no further stacked timer should still be pending to fire again");
});

// ─── scheduleOfflineKick: the shared auto-kick skeleton ─────────────────────

let kickSeq = 0;

function kickSetup(overrides: Record<string, unknown> = {}) {
  const kicked: string[] = [];
  const container = {
    entries: [
      { id: "a", online: false },
      { id: "b", online: true },
    ],
  };
  kickSeq += 1;
  scheduleOfflineKick({
    key: `test:${kickSeq}`,
    timeoutMs: 1000,
    getContainer: () => container,
    getEntry: (c: any) => c.entries.find((e: any) => e.id === "a"),
    isFullyOffline: (c: any) => c.entries.every((e: any) => !e.online),
    kick: () => kicked.push("a"),
    ...overrides,
  });
  return { kicked, container };
}

test("scheduleOfflineKick kicks once the grace period is over and the entry is still offline", (t: any) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const { kicked } = kickSetup();
  t.mock.timers.tick(999);
  assert.deepEqual(kicked, [], "not before the grace period ends");
  t.mock.timers.tick(1);
  assert.deepEqual(kicked, ["a"]);
});

test("scheduleOfflineKick does nothing if the entry came back online", (t: any) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const { kicked, container } = kickSetup();
  container.entries[0].online = true;
  t.mock.timers.tick(1000);
  assert.deepEqual(kicked, []);
});

test("scheduleOfflineKick does nothing if everyone is offline (whole-room cleanup handles that)", (t: any) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const { kicked, container } = kickSetup();
  container.entries[1].online = false;
  t.mock.timers.tick(1000);
  assert.deepEqual(kicked, []);
});

test("scheduleOfflineKick does nothing if the container or the entry is gone", (t: any) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const gone = kickSetup({ getContainer: () => undefined });
  const left = kickSetup({ getEntry: () => undefined });
  t.mock.timers.tick(1000);
  assert.deepEqual(gone.kicked, []);
  assert.deepEqual(left.kicked, []);
});

test("schedulePlayerKick removes a player who stays offline from a standalone room", (t: any) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const { room } = roomService.createRoom(fakeSocket(), { accountId: "acc-ana", username: "Ana", gameType: "impostor" });
  const { playerId: betoId } = roomService.joinRoom(fakeSocket(), { code: room.code, accountId: "acc-beto", username: "Beto" });
  room.players.find((p: any) => p.id === betoId).online = false;

  roomHandlers.schedulePlayerKick(room.code, betoId);
  t.mock.timers.tick(PLAYER_OFFLINE_TIMEOUT_MS);

  assert.equal(
    room.players.some((p: any) => p.id === betoId),
    false,
  );
});

// Disconnect → reconnect → disconnect again at 55s: the first countdown used
// to stay armed (nothing tracked or cleared it), so it fired at 60s and
// kicked a player who had only been offline for 5s this time around.
test("schedulePlayerKick restarts the countdown when the player drops again after reconnecting", (t: any) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const { room } = roomService.createRoom(fakeSocket(), { accountId: "acc-ana", username: "Ana", gameType: "impostor" });
  const { playerId: betoId } = roomService.joinRoom(fakeSocket(), { code: room.code, accountId: "acc-beto", username: "Beto" });
  const beto = room.players.find((p: any) => p.id === betoId);

  beto.online = false;
  roomHandlers.schedulePlayerKick(room.code, betoId);
  t.mock.timers.tick(10_000);
  beto.online = true;
  t.mock.timers.tick(45_000);
  beto.online = false;
  roomHandlers.schedulePlayerKick(room.code, betoId);

  t.mock.timers.tick(5_000);
  assert.ok(
    room.players.some((p: any) => p.id === betoId),
    "only 5s offline this time — the stale first countdown must not kick",
  );
  t.mock.timers.tick(PLAYER_OFFLINE_TIMEOUT_MS);
  assert.equal(
    room.players.some((p: any) => p.id === betoId),
    false,
  );
});

test("scheduleGroupMemberKick restarts the countdown when the member drops again after reconnecting", (t: any) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const { group } = groupService.createGroup(fakeSocket(), { accountId: "acc-ana", username: "Ana" });
  const { playerId: betoId } = groupService.joinGroup(fakeSocket(), { code: group.code, accountId: "acc-beto", username: "Beto" });
  const beto = group.members.find((m: any) => m.id === betoId);

  beto.online = false;
  groupHandlers.scheduleGroupMemberKick(group.code, betoId);
  t.mock.timers.tick(10_000);
  beto.online = true;
  t.mock.timers.tick(45_000);
  beto.online = false;
  groupHandlers.scheduleGroupMemberKick(group.code, betoId);

  t.mock.timers.tick(5_000);
  assert.ok(group.members.some((m: any) => m.id === betoId));
  t.mock.timers.tick(PLAYER_OFFLINE_TIMEOUT_MS);
  assert.equal(
    group.members.some((m: any) => m.id === betoId),
    false,
  );
});

test("scheduleGroupMemberKick removes a member who stays offline from the group", (t: any) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const { group } = groupService.createGroup(fakeSocket(), { accountId: "acc-ana", username: "Ana" });
  const { playerId: betoId } = groupService.joinGroup(fakeSocket(), { code: group.code, accountId: "acc-beto", username: "Beto" });
  group.members.find((m: any) => m.id === betoId).online = false;

  groupHandlers.scheduleGroupMemberKick(group.code, betoId);
  t.mock.timers.tick(PLAYER_OFFLINE_TIMEOUT_MS);

  assert.equal(
    group.members.some((m: any) => m.id === betoId),
    false,
  );
  assert.equal(groups.has(group.code), true, "the group stays: Ana is still in it");
});
