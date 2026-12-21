// ─── ws/roomHandlers.ts: kickPlayer ──────────────────────────────────────────
// A host kicking themselves used to be the one way a standalone room's kick
// flow could empty room.players entirely without any socket ever going
// through handleDisconnect — the only path that schedules the room's own
// cleanup grace timer — leaving it orphaned in `rooms` forever.

const { test, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
// createRoom/joinRoom resolve the username through authService.getSelf —
// swapped for an in-memory fake before roomHandlers first requires it.
const { installFakeAuthService, testAccounts } = require("../wsAuthTestUtils");
installFakeAuthService();
const { rooms, groups, clients, activeSockets, accountSockets } = require("../../src/state/roomStore");
const roomHandlers = require("../../src/ws/roomHandlers");
const roomService = require("../../src/rooms/roomService");
const groupService = require("../../src/rooms/groupService");
const groupHandlers = require("../../src/ws/groupHandlers");
const { handleDisconnect } = require("../../src/ws/handlers");
const { fakeSocket, recordingSocket } = require("../testUtils");

testAccounts.set("acc-ana", "Ana");
testAccounts.set("acc-beto", "Beto");

beforeEach(() => {
  rooms.clear();
  groups.clear();
  clients.clear();
  activeSockets.clear();
  accountSockets.clear();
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

// ─── ws/roomHandlers.ts: createRoom / joinRoom across the username lookup ────
// Both await authService.getSelf before binding the socket. The identity the
// socket held before has to be read after that await: two requests sent
// back-to-back on one socket used to both snapshot the same original binding,
// so the room created by the first one was never released and kept a ghost
// "online" seat with no socket behind it.

test("createRoom sent twice back-to-back on one socket leaves only the last room behind", async () => {
  const ws = recordingSocket();
  clients.set(ws, { groupCode: null, roomCode: null, playerId: null, accountId: "acc-ana" });

  await Promise.all([
    roomHandlers.createRoom(ws, { type: "create_room", gameType: "impostor" }, clients.get(ws)),
    roomHandlers.createRoom(ws, { type: "create_room", gameType: "impostor" }, clients.get(ws)),
  ]);

  assert.equal(rooms.size, 1, "the first room's seat was released when the second one replaced it");
  assert.equal([...rooms.values()][0].code, clients.get(ws).roomCode);
});

test("joinRoom sent twice back-to-back on one socket only keeps the socket seated once", async () => {
  const { room } = roomService.createRoom(fakeSocket(), { accountId: "acc-ana", username: "Ana", gameType: "impostor" });
  const ws = recordingSocket();
  clients.set(ws, { groupCode: null, roomCode: null, playerId: null, accountId: "acc-beto" });

  await Promise.all([
    roomHandlers.joinRoom(ws, { type: "join_room", code: room.code }, clients.get(ws)),
    roomHandlers.joinRoom(ws, { type: "join_room", code: room.code }, clients.get(ws)),
  ]);

  assert.equal(room.players.filter((p: any) => p.accountId === "acc-beto").length, 1);
});

test("createRoom does nothing if the socket closed while the username was being resolved", async () => {
  const ws = recordingSocket();
  clients.set(ws, { groupCode: null, roomCode: null, playerId: null, accountId: "acc-ana" });

  const pending = roomHandlers.createRoom(ws, { type: "create_room", gameType: "impostor" }, clients.get(ws));
  handleDisconnect(ws);
  await pending;

  assert.equal(rooms.size, 0, "no room should be opened for a socket that's already gone");
  assert.equal(clients.has(ws), false);
});

// ─── ws/roomHandlers.ts: rejoin ──────────────────────────────────────────────

test("rejoin into a different room releases the seat the socket held before", () => {
  const { room: roomA } = roomService.createRoom(fakeSocket(), { accountId: "acc-ana", username: "Ana", gameType: "impostor" });
  const { room: roomB } = roomService.createRoom(fakeSocket(), { accountId: "acc-ana", username: "Ana", gameType: "impostor" });
  // Beto holds a seat in B from an earlier connection, and this socket is
  // currently seated in A.
  roomService.joinRoom(fakeSocket(), { code: roomB.code, accountId: "acc-beto", username: "Beto" });
  const ws = recordingSocket();
  const { playerId: seatInA } = roomService.joinRoom(ws, { code: roomA.code, accountId: "acc-beto", username: "Beto" });

  roomHandlers.rejoin(ws, { type: "rejoin", roomCode: roomB.code }, clients.get(ws));

  assert.equal(clients.get(ws).roomCode, roomB.code);
  assert.equal(
    roomA.players.some((p: any) => p.id === seatInA),
    false,
    "the old seat in A shouldn't stay behind online with no socket",
  );
});

test("rejoin into the room the socket is already seated in keeps that seat", () => {
  const { room } = roomService.createRoom(fakeSocket(), { accountId: "acc-ana", username: "Ana", gameType: "impostor" });
  const ws = recordingSocket();
  const { playerId } = roomService.joinRoom(ws, { code: room.code, accountId: "acc-beto", username: "Beto" });

  roomHandlers.rejoin(ws, { type: "rejoin", roomCode: room.code }, clients.get(ws));

  assert.ok(room.players.some((p: any) => p.id === playerId));
  assert.equal(clients.get(ws).playerId, playerId);
});

// ─── ws/roomHandlers.ts: leaveRoom from a group instance ────────────────────

test("leaveRoom from a group instance leaves the instance but keeps the socket bound to the group", () => {
  const anaWs = recordingSocket();
  const { group } = groupService.createGroup(anaWs, { accountId: "acc-ana", username: "Ana" });
  groupHandlers.createInstance(anaWs, { type: "create_instance", gameType: "impostor" }, clients.get(anaWs));
  const room = [...rooms.values()][0];
  const betoWs = recordingSocket();
  const { playerId: betoId } = groupService.joinGroup(betoWs, { code: group.code, accountId: "acc-beto", username: "Beto" });
  groupHandlers.joinInstance(betoWs, { type: "join_instance", roomCode: room.code }, clients.get(betoWs));

  roomHandlers.leaveRoom(betoWs, { type: "leave_room" }, clients.get(betoWs));

  assert.ok(!room.players.some((p: any) => p.id === betoId));
  assert.deepEqual(clients.get(betoWs), { groupCode: group.code, roomCode: null, playerId: betoId, accountId: "acc-beto" });

  // The group membership still follows the socket's lifecycle: closing it
  // marks the member offline instead of leaving them "online" forever.
  handleDisconnect(betoWs);
  assert.equal(group.members.find((m: any) => m.id === betoId).online, false);
});

// ─── ws/handlers.ts: handleDisconnect socket bookkeeping ────────────────────
// activeSockets/accountSockets used to only ever be written, so every closed
// socket stayed referenced from them for the life of the process.

test("handleDisconnect drops the closing socket from activeSockets and accountSockets", () => {
  const ws = recordingSocket();
  const { room, playerId } = roomService.createRoom(ws, { accountId: "acc-ana", username: "Ana", gameType: "impostor" });
  roomService.joinRoom(fakeSocket(), { code: room.code, accountId: "acc-beto", username: "Beto" });

  handleDisconnect(ws);

  assert.equal(activeSockets.has(playerId), false);
  assert.equal([...accountSockets.values()].includes(ws), false);
  assert.equal(accountSockets.size, 1, "Beto's socket is still open and stays tracked");
});

test("a stale socket's late close leaves the newer socket's entries alone", () => {
  const oldWs = recordingSocket();
  const { room, playerId } = roomService.createRoom(oldWs, { accountId: "acc-ana", username: "Ana", gameType: "impostor" });
  const newWs = recordingSocket();
  roomService.rejoinRoom(newWs, { roomCode: room.code, accountId: "acc-ana" });

  handleDisconnect(oldWs);

  assert.equal(activeSockets.get(playerId), newWs);
  assert.equal(accountSockets.get(`${room.code}:acc-ana`), newWs);
});
