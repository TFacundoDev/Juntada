// ─── ws/groupHandlers.ts: createInstance / joinInstance ─────────────────────
// Covers the handler-level wiring for the account-eviction fix in
// roomService.createInstanceRoom/joinInstanceRoom (see roomService.test.ts
// for the service-level behavior) — confirms groupHandlers actually forwards
// the real `ws` through, not just that the service function works in
// isolation.

const { test, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
// createGroup/joinGroup resolve the username through authService.getSelf —
// swapped for an in-memory fake before groupHandlers first requires it.
const { installFakeAuthService, testAccounts } = require("../wsAuthTestUtils");
installFakeAuthService();
const { rooms, groups, clients, activeSockets, accountSockets } = require("../../src/state/roomStore");
const groupHandlers = require("../../src/ws/groupHandlers");
const groupService = require("../../src/rooms/groupService");
const roomService = require("../../src/rooms/roomService");
const { fakeSocket, recordingSocket } = require("../testUtils");

beforeEach(() => {
  rooms.clear();
  groups.clear();
  clients.clear();
  activeSockets.clear();
  accountSockets.clear();
});

test("createInstance evicts the member's previous socket in the new room's scope", () => {
  const hostWs = fakeSocket();
  const { group, playerId: hostId } = groupService.createGroup(hostWs, { accountId: "acc-ana", username: "Ana" });

  let closedCode: number | undefined;
  const staleWs = {
    close: (code: number) => {
      closedCode = code;
    },
  };
  clients.set(staleWs, clients.get(hostWs));

  groupHandlers.createInstance(staleWs, { type: "create_instance", gameType: "impostor" }, clients.get(staleWs));

  const newWs = fakeSocket();
  clients.set(newWs, { groupCode: group.code, roomCode: null, playerId: hostId, accountId: "acc-ana" });
  const room = [...rooms.values()][0];
  groupHandlers.joinInstance(newWs, { type: "join_instance", roomCode: room.code }, clients.get(newWs));

  assert.equal(closedCode, 4001, "the stale socket from create_instance should be evicted by the later join_instance");
  assert.equal(activeSockets.get(hostId), newWs);
});

test("joinInstance reuses the member's existing playerId and links the socket to the instance's room scope", () => {
  const hostWs = fakeSocket();
  const { group } = groupService.createGroup(hostWs, { accountId: "acc-ana", username: "Ana" });
  groupHandlers.createInstance(hostWs, { type: "create_instance", gameType: "impostor" }, clients.get(hostWs));
  const room = [...rooms.values()][0];

  const betoWs = fakeSocket();
  const { playerId: betoId } = groupService.joinGroup(betoWs, { code: group.code, accountId: "acc-beto", username: "Beto" });

  groupHandlers.joinInstance(betoWs, { type: "join_instance", roomCode: room.code }, clients.get(betoWs));

  assert.equal(room.players.length, 2);
  assert.ok(room.players.some((p: any) => p.id === betoId && p.accountId === "acc-beto"));
  assert.deepEqual(clients.get(betoWs), { groupCode: group.code, roomCode: room.code, playerId: betoId, accountId: "acc-beto" });
  assert.equal(activeSockets.get(betoId), betoWs);
});

// ─── leaveInstance / leaveGroup / kickMember / rejoinGroup ──────────────────

// Group with Ana (host) and Beto, each on their own recording socket, both
// seated in one open instance.
function makeGroupWithInstance() {
  const anaWs = recordingSocket();
  const { group, playerId: anaId } = groupService.createGroup(anaWs, { accountId: "acc-ana", username: "Ana" });
  groupHandlers.createInstance(anaWs, { type: "create_instance", gameType: "impostor" }, clients.get(anaWs));
  const room = [...rooms.values()][0];

  const betoWs = recordingSocket();
  const { playerId: betoId } = groupService.joinGroup(betoWs, { code: group.code, accountId: "acc-beto", username: "Beto" });
  groupHandlers.joinInstance(betoWs, { type: "join_instance", roomCode: room.code }, clients.get(betoWs));
  return { group, room, anaWs, anaId, betoWs, betoId };
}

const lastOf = (ws: any, type: string) => ws.sent.filter((m: any) => m.type === type).at(-1);

test("leaveInstance removes the player from the room, detaches the socket and keeps the group membership", () => {
  const { group, room, betoWs, betoId } = makeGroupWithInstance();

  groupHandlers.leaveInstance(betoWs, { type: "leave_instance" }, clients.get(betoWs));

  assert.equal(
    room.players.some((p: any) => p.id === betoId),
    false,
  );
  assert.equal(room.players.length, 1);
  assert.deepEqual(clients.get(betoWs), { groupCode: group.code, roomCode: null, playerId: betoId, accountId: "acc-beto" });
  assert.ok(lastOf(betoWs, "left_instance"));
  assert.equal(
    group.members.some((m: any) => m.id === betoId),
    true,
    "still a member of the group",
  );
});

test("leaveInstance deletes the instance once its last player leaves", () => {
  const anaWs = recordingSocket();
  groupService.createGroup(anaWs, { accountId: "acc-ana", username: "Ana" });
  groupHandlers.createInstance(anaWs, { type: "create_instance", gameType: "impostor" }, clients.get(anaWs));
  assert.equal(rooms.size, 1);

  groupHandlers.leaveInstance(anaWs, { type: "leave_instance" }, clients.get(anaWs));

  assert.equal(rooms.size, 0);
});

test("leaveInstance hands the instance's host to someone else when the host leaves", () => {
  const { room, anaWs, betoId } = makeGroupWithInstance();

  groupHandlers.leaveInstance(anaWs, { type: "leave_instance" }, clients.get(anaWs));

  assert.equal(room.hostId, betoId);
});

test("leaveInstance does nothing for a socket that isn't attached to an instance", () => {
  const { group, room, anaWs } = makeGroupWithInstance();
  const loneWs = recordingSocket();
  clients.set(loneWs, { groupCode: group.code, roomCode: null, playerId: "ghost", accountId: "acc-x" });

  groupHandlers.leaveInstance(loneWs, { type: "leave_instance" }, clients.get(loneWs));

  assert.equal(loneWs.sent.length, 0);
  assert.equal(room.players.length, 2);
  assert.equal(anaWs.sent.filter((m: any) => m.type === "left_instance").length, 0);
});

test("leaveGroup drops the member from the instance and the group, and reassigns the group host", () => {
  const { group, room, anaWs, anaId, betoWs, betoId } = makeGroupWithInstance();

  groupHandlers.leaveGroup(anaWs, { type: "leave_group" }, clients.get(anaWs));

  assert.equal(
    room.players.some((p: any) => p.id === anaId),
    false,
  );
  assert.equal(
    group.members.some((m: any) => m.id === anaId),
    false,
  );
  assert.equal(group.hostId, betoId);
  assert.deepEqual(clients.get(anaWs), { groupCode: null, roomCode: null, playerId: null, accountId: "acc-ana" });
  assert.ok(lastOf(anaWs, "left_group"));
  assert.equal(lastOf(betoWs, "group_state").group.members.length, 1, "remaining member sees the updated roster");
});

test("leaveGroup deletes the group when its last member leaves", () => {
  const ws = recordingSocket();
  const { group } = groupService.createGroup(ws, { accountId: "acc-ana", username: "Ana" });

  groupHandlers.leaveGroup(ws, { type: "leave_group" }, clients.get(ws));

  assert.equal(groups.has(group.code), false);
});

test("kickMember lets the host expel a member from the instance and the group, and notifies them", () => {
  const { group, room, anaWs, betoWs, betoId } = makeGroupWithInstance();

  groupHandlers.kickMember(anaWs, { type: "kick_member", targetId: betoId }, clients.get(anaWs));

  assert.equal(
    group.members.some((m: any) => m.id === betoId),
    false,
  );
  assert.equal(
    room.players.some((p: any) => p.id === betoId),
    false,
  );
  assert.ok(lastOf(betoWs, "kicked_from_group"));
  assert.deepEqual(clients.get(betoWs), { groupCode: null, roomCode: null, playerId: betoId, accountId: "acc-beto" });
  assert.equal(lastOf(anaWs, "group_state").group.members.length, 1);
});

test("kickMember ignores a non-host, a self-kick and an unknown target", () => {
  const { group, anaWs, anaId, betoWs, betoId } = makeGroupWithInstance();

  groupHandlers.kickMember(betoWs, { type: "kick_member", targetId: anaId }, clients.get(betoWs));
  assert.equal(group.members.length, 2, "a non-host can't kick");

  groupHandlers.kickMember(anaWs, { type: "kick_member", targetId: anaId }, clients.get(anaWs));
  assert.equal(group.members.length, 2, "the host can't kick themselves");

  groupHandlers.kickMember(anaWs, { type: "kick_member", targetId: "nadie" }, clients.get(anaWs));
  assert.equal(group.members.length, 2, "an unknown target is ignored");
  assert.ok(group.members.some((m: any) => m.id === betoId));
});

test("rejoinGroup sends the group state back and restores the member's instance when they were still seated in it", () => {
  const { group, room, betoId } = makeGroupWithInstance();
  group.members.find((m: any) => m.id === betoId).online = false;
  room.players.find((p: any) => p.id === betoId).online = false;

  const newWs = recordingSocket();
  clients.set(newWs, { groupCode: null, roomCode: null, playerId: null, accountId: "acc-beto" });
  groupHandlers.rejoinGroup(newWs, { type: "rejoin_group", groupCode: group.code }, clients.get(newWs));

  assert.ok(lastOf(newWs, "group_joined"));
  assert.equal(lastOf(newWs, "joined").roomCode, room.code);
  assert.equal(room.players.find((p: any) => p.id === betoId).online, true);
  assert.deepEqual(clients.get(newWs), { groupCode: group.code, roomCode: room.code, playerId: betoId, accountId: "acc-beto" });
  assert.equal(activeSockets.get(betoId), newWs);
});

test("rejoinGroup puts the member back in the group without an instance when they had left it", () => {
  const { group, betoWs, betoId } = makeGroupWithInstance();
  groupHandlers.leaveInstance(betoWs, { type: "leave_instance" }, clients.get(betoWs));

  const newWs = recordingSocket();
  clients.set(newWs, { groupCode: null, roomCode: null, playerId: null, accountId: "acc-beto" });
  groupHandlers.rejoinGroup(newWs, { type: "rejoin_group", groupCode: group.code }, clients.get(newWs));

  assert.ok(lastOf(newWs, "group_joined"));
  assert.equal(lastOf(newWs, "joined"), undefined);
  assert.equal(clients.get(newWs).roomCode, null);
  assert.equal(clients.get(newWs).playerId, betoId);
});

test("rejoinGroup reports REJOIN_GROUP_FAILED when the group is gone or the account isn't a member", () => {
  const { group } = makeGroupWithInstance();

  const ghostGroupWs = recordingSocket();
  groupHandlers.rejoinGroup(ghostGroupWs, { type: "rejoin_group", groupCode: "NOPE" }, { accountId: "acc-beto" } as any);
  assert.equal(ghostGroupWs.sent[0].code, "REJOIN_GROUP_FAILED");

  const strangerWs = recordingSocket();
  groupHandlers.rejoinGroup(strangerWs, { type: "rejoin_group", groupCode: group.code }, { accountId: "acc-stranger" } as any);
  assert.equal(strangerWs.sent[0].code, "REJOIN_GROUP_FAILED");

  const anonymousWs = recordingSocket();
  groupHandlers.rejoinGroup(anonymousWs, { type: "rejoin_group", groupCode: group.code }, {} as any);
  assert.equal(anonymousWs.sent.length, 0, "no authenticated account, nothing to do");
});

test("rejoinGroup restores a member who was waiting in an instance's waitingPlayers", () => {
  const { group, room, betoWs, betoId } = makeGroupWithInstance();
  room.phase = "round";
  roomService.benchPlayer(room, betoId);
  roomService.markOffline(room, betoId);
  group.members.find((m: any) => m.id === betoId).online = false;
  clients.delete(betoWs);

  const newWs = recordingSocket();
  clients.set(newWs, { groupCode: null, roomCode: null, playerId: null, accountId: "acc-beto" });
  groupHandlers.rejoinGroup(newWs, { type: "rejoin_group", groupCode: group.code }, clients.get(newWs));

  const seat = room.waitingPlayers.find((p: any) => p.id === betoId);
  assert.equal(seat.online, true, "a waiting seat comes back online too, so it isn't auto-kicked later");
  assert.equal(seat.offlineSince, undefined);
  assert.equal(clients.get(newWs).roomCode, room.code);
  assert.equal(lastOf(newWs, "joined").roomCode, room.code);
});

test("rejoinGroup clears offlineSince on the restored instance seat", () => {
  const { group, room, betoId } = makeGroupWithInstance();
  roomService.markOffline(room, betoId);
  group.members.find((m: any) => m.id === betoId).online = false;

  const newWs = recordingSocket();
  clients.set(newWs, { groupCode: null, roomCode: null, playerId: null, accountId: "acc-beto" });
  groupHandlers.rejoinGroup(newWs, { type: "rejoin_group", groupCode: group.code }, clients.get(newWs));

  assert.equal(room.players.find((p: any) => p.id === betoId).offlineSince, undefined);
});

test("rejoinGroup into another group releases the membership the socket held before", () => {
  const { group: groupA, betoWs, betoId } = makeGroupWithInstance();
  const { group: groupB } = groupService.createGroup(fakeSocket(), { accountId: "acc-caro", username: "Caro" });
  groupService.joinGroup(fakeSocket(), { code: groupB.code, accountId: "acc-beto", username: "Beto" });

  groupHandlers.rejoinGroup(betoWs, { type: "rejoin_group", groupCode: groupB.code }, clients.get(betoWs));

  assert.equal(clients.get(betoWs).groupCode, groupB.code);
  assert.equal(
    groupA.members.some((m: any) => m.id === betoId),
    false,
    "the old group membership shouldn't stay behind online with no socket",
  );
});

test("rejoinGroup into the same group keeps the member and their instance seat", () => {
  const { group, room, betoWs, betoId } = makeGroupWithInstance();

  groupHandlers.rejoinGroup(betoWs, { type: "rejoin_group", groupCode: group.code }, clients.get(betoWs));

  assert.ok(group.members.some((m: any) => m.id === betoId));
  assert.ok(room.players.some((p: any) => p.id === betoId));
  assert.equal(clients.get(betoWs).roomCode, room.code);
});

// ─── createInstance while already in an instance ────────────────────────────

test("createInstance leaves the instance the member was already seated in", () => {
  const { group, room: oldRoom, betoWs, betoId } = makeGroupWithInstance();

  groupHandlers.createInstance(betoWs, { type: "create_instance", gameType: "impostor" }, clients.get(betoWs));

  const newRoomCode = clients.get(betoWs).roomCode;
  assert.notEqual(newRoomCode, oldRoom.code);
  assert.equal(
    oldRoom.players.some((p: any) => p.id === betoId),
    false,
    "the old seat shouldn't stay behind online with no socket",
  );
  assert.ok(rooms.get(newRoomCode).players.some((p: any) => p.id === betoId));
  assert.ok(group.members.some((m: any) => m.id === betoId));
});

test("createInstance keeps the member's current instance when the new one can't be opened", () => {
  const { room, betoWs, betoId } = makeGroupWithInstance();

  groupHandlers.createInstance(betoWs, { type: "create_instance", gameType: "no-such-game" }, clients.get(betoWs));

  assert.ok(room.players.some((p: any) => p.id === betoId));
  assert.equal(clients.get(betoWs).roomCode, room.code);
  assert.equal(lastOf(betoWs, "error").code, "CREATE_INSTANCE_FAILED");
});

// ─── createGroup / joinGroup across the username lookup ─────────────────────

test("createGroup sent twice back-to-back on one socket leaves only the last group behind", async () => {
  testAccounts.set("acc-ana", "Ana");
  const ws = recordingSocket();
  clients.set(ws, { groupCode: null, roomCode: null, playerId: null, accountId: "acc-ana" });

  await Promise.all([
    groupHandlers.createGroup(ws, { type: "create_group" }, clients.get(ws)),
    groupHandlers.createGroup(ws, { type: "create_group" }, clients.get(ws)),
  ]);

  assert.equal(groups.size, 1, "the first group's membership was released when the second one replaced it");
  assert.equal([...groups.values()][0].code, clients.get(ws).groupCode);
});

test("joinGroup for the group the socket is already in keeps the membership", async () => {
  testAccounts.set("acc-beto", "Beto");
  const { group, betoWs, betoId } = makeGroupWithInstance();

  await groupHandlers.joinGroup(betoWs, { type: "join_group", code: group.code }, clients.get(betoWs));

  assert.ok(group.members.some((m: any) => m.id === betoId));
  assert.equal(clients.get(betoWs).playerId, betoId);
});
