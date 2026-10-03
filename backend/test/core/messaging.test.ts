// ─── ws/messaging.ts: send/broadcast primitives and public state builders ───

const { test, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const { rooms, groups, clients } = require("../../src/state/roomStore");
const roomService = require("../../src/rooms/roomService");
const groupService = require("../../src/rooms/groupService");
const {
  sendTo,
  sendError,
  broadcast,
  broadcastGroup,
  broadcastState,
  broadcastGroupState,
  getRoomPublicState,
  getGroupPublicState,
  sendPrivateInfo,
  appendChatMessage,
} = require("../../src/ws/messaging");
const { recordingSocket } = require("../testUtils");

beforeEach(() => {
  rooms.clear();
  groups.clear();
  clients.clear();
});

function makeRoom(gameType = "impostor") {
  const ws = recordingSocket();
  const { room, playerId } = roomService.createRoom(ws, { accountId: "acc-ana", username: "Ana", gameType });
  return { room, ws, playerId };
}

test("sendTo serializes the message to an open socket and skips a closed one", () => {
  const open = recordingSocket(1);
  const closed = recordingSocket(3);
  sendTo(open, { type: "left_instance" });
  sendTo(closed, { type: "left_instance" });
  assert.deepEqual(open.sent, [{ type: "left_instance" }]);
  assert.deepEqual(closed.sent, []);
});

test("sendError always produces the same { type, code, message } shape", () => {
  const ws = recordingSocket();
  sendError(ws, "JOIN_INSTANCE_FAILED", "No se pudo");
  assert.deepEqual(ws.sent, [{ type: "error", code: "JOIN_INSTANCE_FAILED", message: "No se pudo" }]);
});

test("broadcast reaches only open sockets in that room, honoring excludeWs", () => {
  const { room, ws: hostWs } = makeRoom();
  const other = recordingSocket();
  const closed = recordingSocket(3);
  const elsewhere = recordingSocket();
  clients.set(other, { groupCode: null, roomCode: room.code, playerId: "p2", accountId: "acc-2" });
  clients.set(closed, { groupCode: null, roomCode: room.code, playerId: "p3", accountId: "acc-3" });
  clients.set(elsewhere, { groupCode: null, roomCode: "OTHER", playerId: "p4", accountId: "acc-4" });

  broadcast(room.code, { type: "left_instance" }, other);

  assert.equal(hostWs.sent.length, 1);
  assert.equal(other.sent.length, 0, "excluded socket gets nothing");
  assert.equal(closed.sent.length, 0);
  assert.equal(elsewhere.sent.length, 0, "other room's socket gets nothing");
});

test("broadcast to a room that doesn't exist is a no-op", () => {
  const ws = recordingSocket();
  clients.set(ws, { groupCode: null, roomCode: "GHOST", playerId: "p", accountId: "a" });
  broadcast("GHOST", { type: "left_instance" });
  assert.equal(ws.sent.length, 0);
});

test("broadcastGroup reaches every client of the group regardless of instance, honoring excludeWs", () => {
  const hostWs = recordingSocket();
  const { group } = groupService.createGroup(hostWs, { accountId: "acc-ana", username: "Ana" });
  const inInstance = recordingSocket();
  const excluded = recordingSocket();
  const otherGroup = recordingSocket();
  clients.set(inInstance, { groupCode: group.code, roomCode: "SOMEROOM", playerId: "p2", accountId: "acc-2" });
  clients.set(excluded, { groupCode: group.code, roomCode: null, playerId: "p3", accountId: "acc-3" });
  clients.set(otherGroup, { groupCode: "OTHER", roomCode: null, playerId: "p4", accountId: "acc-4" });

  broadcastGroup(group.code, { type: "left_group" }, excluded);

  assert.equal(hostWs.sent.length, 1);
  assert.equal(inInstance.sent.length, 1);
  assert.equal(excluded.sent.length, 0);
  assert.equal(otherGroup.sent.length, 0);
});

test("broadcastGroup to a group that doesn't exist is a no-op", () => {
  const ws = recordingSocket();
  clients.set(ws, { groupCode: "GHOST", roomCode: null, playerId: "p", accountId: "a" });
  broadcastGroup("GHOST", { type: "left_group" });
  assert.equal(ws.sent.length, 0);
});

test("getRoomPublicState exposes the generic room fields and one entry per player", () => {
  const { room, playerId } = makeRoom();
  const state = getRoomPublicState(room);
  assert.equal(state.code, room.code);
  assert.equal(state.hostId, playerId);
  assert.equal(state.phase, "lobby");
  assert.equal(state.players.length, 1);
  assert.equal(state.players[0].name, "Ana");
  assert.equal(state.players[0].hasVoted, false);
  assert.equal(state.round, null);
});

test("getRoomPublicState reports hasVoted from the round's vote tally", () => {
  const { room, playerId } = makeRoom();
  // No engine for this gameType, so only the generic hasVoted logic runs (a
  // made-up round shape would crash a real engine's getPublicRoundView).
  room.gameType = "sin-engine";
  room.round = { votes: { [playerId]: "someone" } };
  assert.equal(getRoomPublicState(room).players[0].hasVoted, true);
});

test("broadcastState sends the room's public state to its sockets", () => {
  const { room, ws } = makeRoom();
  broadcastState(room);
  assert.equal(ws.sent.length, 1);
  assert.equal(ws.sent[0].type, "state");
  assert.equal(ws.sent[0].room.code, room.code);
});

test("getGroupPublicState lists only this group's instances, with player counts and host name", () => {
  const ws = recordingSocket();
  const { group, playerId } = groupService.createGroup(ws, { accountId: "acc-ana", username: "Ana", groupName: "Los pibes" });
  const member = group.members[0];
  const { room } = roomService.createInstanceRoom(ws, group.code, "impostor", playerId, member.accountId, member.name, group.name);
  makeRoom(); // a standalone room that must not show up

  const state = getGroupPublicState(group);
  assert.equal(state.name, "Los pibes");
  assert.equal(state.instances.length, 1);
  assert.equal(state.instances[0].roomCode, room.code);
  assert.equal(state.instances[0].playerCount, 1);
  assert.equal(state.instances[0].hostName, "Ana");
});

test("broadcastGroupState sends group_state to the group's sockets", () => {
  const ws = recordingSocket();
  const { group } = groupService.createGroup(ws, { accountId: "acc-ana", username: "Ana" });
  broadcastGroupState(group);
  assert.equal(ws.sent.at(-1).type, "group_state");
  assert.equal(ws.sent.at(-1).group.code, group.code);
});

test("sendPrivateInfo sends nothing when the engine has no private view for that player", () => {
  const { room, ws, playerId } = makeRoom();
  sendPrivateInfo(ws, room, playerId);
  assert.equal(ws.sent.length, 0, "no round in progress, so no private role to send");
});

test("appendChatMessage appends and caps history at 200 messages, dropping the oldest", () => {
  const log: any[] = [];
  for (let i = 0; i < 205; i++) appendChatMessage(log, "p1", "Ana", `msg ${i}`);
  assert.equal(log.length, 200);
  assert.equal(log[0].text, "msg 5");
  assert.equal(log.at(-1).text, "msg 204");
  assert.ok(log[0].id && typeof log[0].ts === "number");
});
