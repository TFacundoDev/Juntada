// ─── ws/roomHandlers.ts: kickPlayer ──────────────────────────────────────────
// A host kicking themselves used to be the one way a standalone room's kick
// flow could empty room.players entirely without any socket ever going
// through handleDisconnect — the only path that schedules the room's own
// cleanup grace timer — leaving it orphaned in `rooms` forever.

const { test, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const { rooms, clients } = require("../../src/state/roomStore");
const roomHandlers = require("../../src/ws/roomHandlers");
const roomService = require("../../src/rooms/roomService");
const { fakeSocket } = require("../testUtils");

beforeEach(() => {
  rooms.clear();
  clients.clear();
});

test("kickPlayer ignores a host targeting their own playerId instead of emptying the room", () => {
  const hostWs = fakeSocket();
  const { room, playerId: hostId } = roomService.createRoom(hostWs, { accountId: "acc-ana", username: "Ana", gameType: "impostor" });

  roomHandlers.kickPlayer(hostWs, { type: "kick_player", targetId: hostId }, clients.get(hostWs));

  assert.equal(room.players.length, 1, "the host should still be in their own room");
  assert.equal(rooms.has(room.code), true, "the room should still exist, not be silently orphaned");
});

test("kickPlayer still lets the host remove someone else as usual", () => {
  const hostWs = fakeSocket();
  const { room } = roomService.createRoom(hostWs, { accountId: "acc-ana", username: "Ana", gameType: "impostor" });
  const targetWs = fakeSocket();
  const { playerId: targetId } = roomService.joinRoom(targetWs, { code: room.code, accountId: "acc-beto", username: "Beto" });

  roomHandlers.kickPlayer(hostWs, { type: "kick_player", targetId }, clients.get(hostWs));

  assert.equal(room.players.length, 1);
  assert.ok(!room.players.some((p: any) => p.id === targetId));
  assert.equal(rooms.has(room.code), true);
});

// ─── ws/roomHandlers.ts: leaveRoom ───────────────────────────────────────────
// The no-group counterpart of groupHandlers.leaveInstance — a player leaving
// a standalone room mid-match on their own, right away instead of waiting
// out the offline-kick grace period.

test("leaveRoom removes the leaving player immediately and lets the rest of the room keep going", () => {
  const hostWs = fakeSocket();
  const { room } = roomService.createRoom(hostWs, { accountId: "acc-ana", username: "Ana", gameType: "impostor" });
  const targetWs = fakeSocket();
  const { playerId: targetId } = roomService.joinRoom(targetWs, { code: room.code, accountId: "acc-beto", username: "Beto" });

  roomHandlers.leaveRoom(targetWs, { type: "leave_room" }, clients.get(targetWs));

  assert.equal(room.players.length, 1);
  assert.ok(!room.players.some((p: any) => p.id === targetId));
  assert.equal(rooms.has(room.code), true, "the room stays open for whoever's left");
  assert.deepEqual(clients.get(targetWs), { groupCode: null, roomCode: null, playerId: null, accountId: "acc-beto" });
});

test("leaveRoom hands the host role off when the host itself leaves", () => {
  const hostWs = fakeSocket();
  const { room, playerId: hostId } = roomService.createRoom(hostWs, { accountId: "acc-ana", username: "Ana", gameType: "impostor" });
  const betoWs = fakeSocket();
  const { playerId: betoId } = roomService.joinRoom(betoWs, { code: room.code, accountId: "acc-beto", username: "Beto" });

  roomHandlers.leaveRoom(hostWs, { type: "leave_room" }, clients.get(hostWs));

  assert.equal(room.hostId, betoId);
  assert.ok(!room.players.some((p: any) => p.id === hostId));
});

test("leaveRoom closes the room once the last player leaves", () => {
  const hostWs = fakeSocket();
  const { room } = roomService.createRoom(hostWs, { accountId: "acc-ana", username: "Ana", gameType: "impostor" });

  roomHandlers.leaveRoom(hostWs, { type: "leave_room" }, clients.get(hostWs));

  assert.equal(rooms.has(room.code), false);
});

// ─── ws/roomHandlers.ts: leaveRound ──────────────────────────────────────────
// The navbar's "Volver" mid-match in a standalone room: a guest steps out to
// wait in the room while the rest keep playing; the host ends it for everyone.

function roomMidMatch() {
  const hostWs = fakeSocket();
  const { room, playerId: hostId } = roomService.createRoom(hostWs, { accountId: "acc-ana", username: "Ana", gameType: "color-correcto" });
  const betoWs = fakeSocket();
  const { playerId: betoId } = roomService.joinRoom(betoWs, { code: room.code, accountId: "acc-beto", username: "Beto" });
  const caroWs = fakeSocket();
  roomService.joinRoom(caroWs, { code: room.code, accountId: "acc-caro", username: "Caro" });
  room.phase = "result";
  return { room, hostWs, hostId, betoWs, betoId };
}

test("leaveRound benches only the guest who pressed it and the match goes on", () => {
  const { room, betoWs, betoId } = roomMidMatch();

  roomHandlers.leaveRound(betoWs, { type: "leave_round" }, clients.get(betoWs));

  assert.equal(room.phase, "result", "the rest keep playing");
  assert.equal(room.players.length, 2);
  assert.ok(
    room.waitingPlayers.some((p: any) => p.id === betoId),
    "Beto waits in the room",
  );
  assert.equal(clients.get(betoWs).roomCode, room.code, "still connected to the room");
});

test("leaveRound from the host sends the whole room back to the lobby, benched guests included", () => {
  const { room, hostWs, betoWs } = roomMidMatch();
  roomHandlers.leaveRound(betoWs, { type: "leave_round" }, clients.get(betoWs));

  roomHandlers.leaveRound(hostWs, { type: "leave_round" }, clients.get(hostWs));

  assert.equal(room.phase, "lobby");
  assert.equal(room.players.length, 3, "whoever was waiting is seated again");
  assert.equal(room.waitingPlayers.length, 0);
});

test("leaveRound does nothing from the lobby", () => {
  const { room, betoWs } = roomMidMatch();
  room.phase = "lobby";

  roomHandlers.leaveRound(betoWs, { type: "leave_round" }, clients.get(betoWs));

  assert.equal(room.players.length, 3);
});
