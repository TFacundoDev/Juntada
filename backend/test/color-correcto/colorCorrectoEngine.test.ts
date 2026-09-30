const { test } = require("node:test");
const assert = require("node:assert/strict");
const engine = require("../../src/games/color-correcto/engine");
import type { ColorCorrectoConfig, ColorCorrectoRound } from "../../src/games/color-correcto/engine";

interface TestPlayer {
  id: string;
  name: string;
  ready: boolean;
  online: boolean;
}
interface TestRoom {
  code: string;
  hostId: string;
  players: TestPlayer[];
  config: ColorCorrectoConfig;
  round: ColorCorrectoRound | null;
  usedWords: Record<string, unknown>;
  roundHistory: unknown[];
  phase?: string;
}

// Los tests leen la ronda recién armada por el engine: si no existe, el test
// tiene que fallar ahí y no con un TypeError más adelante.
function roundOf(room: TestRoom): ColorCorrectoRound {
  if (!room.round) throw new Error("no round in progress");
  return room.round;
}

function scoresOf(room: TestRoom): Record<string, number> {
  const { scores } = roundOf(room);
  if (!scores) throw new Error("round not scored yet");
  return scores;
}

function makeRoom(overrides: Partial<TestRoom> = {}): TestRoom {
  return {
    code: "TEST1",
    hostId: "p1",
    players: [
      { id: "p1", name: "Ana", ready: false, online: true },
      { id: "p2", name: "Beto", ready: false, online: true },
    ],
    config: engine.createConfig(),
    round: null,
    usedWords: {},
    roundHistory: [],
    ...overrides,
  };
}

test("startRound enters the show phase with a fresh target and a timer", () => {
  const room = makeRoom();
  const res = engine.startRound(room);
  assert.equal(res.success, true);
  assert.equal(room.phase, "show");
  assert.match(roundOf(room).target, /^#[0-9a-f]{6}$/);
  assert.ok(roundOf(room).showEndsAt > Date.now());
  assert.deepEqual(roundOf(room).guesses, {});
});

test("startRound refuses below the minimum player count", () => {
  const room = makeRoom({ players: [{ id: "p1", name: "Ana", ready: false, online: true }] });
  const res = engine.startRound(room);
  assert.ok(res.error);
});

test("startRound refuses once the configured round limit is reached", () => {
  const room = makeRoom({ config: { ...engine.createConfig(), playMode: "rounds", roundLimit: 1 }, roundHistory: [{}] });
  const res = engine.startRound(room);
  assert.ok(res.error);
});

test("maybeAdvance moves show to guess once the show timer has elapsed", () => {
  const room = makeRoom();
  engine.startRound(room);
  roundOf(room).showEndsAt = Date.now() - 1; // force it into the past
  engine.maybeAdvance(room);
  assert.equal(room.phase, "guess");
});

test("forceReadyAndAdvance also moves show to guess (the phase-timer-expired path)", () => {
  const room = makeRoom();
  engine.startRound(room);
  engine.forceReadyAndAdvance(room);
  assert.equal(room.phase, "guess");
});

test("submit_guess is rejected outside the guess phase", () => {
  const room = makeRoom();
  engine.startRound(room); // still "show"
  const res = engine.handleAction(room, "p1", "submit_guess", { value: "#112233" });
  assert.equal(res.handled, false);
});

test("submit_guess rejects malformed hex values", () => {
  const room = makeRoom();
  engine.startRound(room);
  engine.forceReadyAndAdvance(room); // -> guess
  const res = engine.handleAction(room, "p1", "submit_guess", { value: "not-a-color" });
  assert.equal(res.handled, false);
});

test("submit_guess locks in the first value — a second submit from the same player is rejected", () => {
  const room = makeRoom();
  engine.startRound(room);
  engine.forceReadyAndAdvance(room);
  const first = engine.handleAction(room, "p1", "submit_guess", { value: "#112233" });
  assert.equal(first.handled, true);
  const second = engine.handleAction(room, "p1", "submit_guess", { value: "#445566" });
  assert.equal(second.handled, false);
  assert.equal(roundOf(room).guesses.p1, "#112233");
});

test("once every online player guesses, the round resolves and scores exact matches at 10", () => {
  const room = makeRoom();
  engine.startRound(room);
  engine.forceReadyAndAdvance(room); // -> guess
  const target = roundOf(room).target;

  engine.handleAction(room, "p1", "submit_guess", { value: target });
  assert.equal(room.phase, "guess", "still waiting on p2");

  engine.handleAction(room, "p2", "submit_guess", { value: "#000000" });

  assert.equal(room.phase, "result");
  assert.equal(scoresOf(room).p1, 10);
  assert.ok(scoresOf(room).p2 < scoresOf(room).p1);
  assert.equal(room.config.score.p1, 10);
  assert.equal(room.roundHistory.length, 1);
});

test("maybeAdvance ignores offline players when checking completion", () => {
  const room = makeRoom();
  engine.startRound(room);
  engine.forceReadyAndAdvance(room);
  room.players.find((p: TestPlayer) => p.id === "p2")!.online = false;

  engine.handleAction(room, "p1", "submit_guess", { value: "#123456" });
  assert.equal(room.phase, "result");
});

test("force_finish_round is host-only and scores whoever already guessed", () => {
  const room = makeRoom();
  engine.startRound(room);
  engine.forceReadyAndAdvance(room);
  engine.handleAction(room, "p1", "submit_guess", { value: "#123456" });

  const wrongPlayer = engine.handleAction(room, "p2", "force_finish_round", {});
  assert.equal(wrongPlayer.handled, false);
  assert.equal(room.phase, "guess");

  const res = engine.handleAction(room, "p1", "force_finish_round", {});
  assert.equal(res.handled, true);
  assert.equal(room.phase, "result");
  assert.ok(scoresOf(room).p1 != null);
  assert.equal(scoresOf(room).p2, undefined);
});

test("a configured guess timer schedules its own phase timer end and forceReadyAndAdvance finishes the round with it", () => {
  const room = makeRoom({ config: { ...engine.createConfig(), guessSeconds: 5 } });
  engine.startRound(room);
  engine.forceReadyAndAdvance(room); // -> guess, guessEndsAt should now be set
  assert.ok((roundOf(room).guessEndsAt ?? 0) > Date.now());
  assert.equal(engine.getPhaseTimerEnd(room), roundOf(room).guessEndsAt);

  engine.handleAction(room, "p1", "submit_guess", { value: "#123456" });
  engine.forceReadyAndAdvance(room); // guess timer ran out
  assert.equal(room.phase, "result");
  assert.ok(scoresOf(room).p1 != null);
});

test("without a configured guess timer, entering guess sets no phase timer", () => {
  const room = makeRoom();
  engine.startRound(room);
  engine.forceReadyAndAdvance(room);
  assert.equal(roundOf(room).guessEndsAt, null);
  assert.equal(engine.getPhaseTimerEnd(room), null);
});

test("getPublicRoundView hides the target during guess, exposes it during show/result", () => {
  const room = makeRoom();
  engine.startRound(room); // show

  const showView = engine.getPublicRoundView(room);
  assert.equal(showView.target, roundOf(room).target);

  engine.forceReadyAndAdvance(room); // guess
  const guessView = engine.getPublicRoundView(room);
  assert.equal(guessView.target, null);

  engine.handleAction(room, "p1", "submit_guess", { value: "#112233" });
  engine.handleAction(room, "p2", "submit_guess", { value: "#445566" });
  const resultView = engine.getPublicRoundView(room);
  assert.equal(resultView.target, roundOf(room).target);
  assert.deepEqual(resultView.guesses, roundOf(room).guesses);
  assert.deepEqual(resultView.scores, roundOf(room).scores);
});

test("getPrivateView reflects a player's own locked-in guess", () => {
  const room = makeRoom();
  engine.startRound(room);
  engine.forceReadyAndAdvance(room);
  assert.equal(engine.getPrivateView(room, "p1").myGuess, null);

  engine.handleAction(room, "p1", "submit_guess", { value: "#abcdef" });
  assert.equal(engine.getPrivateView(room, "p1").myGuess, "#abcdef");
  assert.equal(engine.getPrivateView(room, "p2").myGuess, null);
});

test("new_game is host-only and resets score and round history", () => {
  const room = makeRoom();
  engine.startRound(room);
  engine.forceReadyAndAdvance(room);
  engine.handleAction(room, "p1", "submit_guess", { value: roundOf(room).target });
  engine.handleAction(room, "p2", "submit_guess", { value: roundOf(room).target });
  assert.ok(room.roundHistory.length > 0);
  assert.ok(Object.keys(room.config.score).length > 0);

  const wrongPlayer = engine.handleAction(room, "p2", "new_game", {});
  assert.equal(wrongPlayer.handled, false);

  const res = engine.handleAction(room, "p1", "new_game", {});
  assert.equal(res.handled, true);
  assert.deepEqual(room.config.score, {});
  assert.equal(room.roundHistory.length, 0);
  assert.equal(room.phase, "lobby");
  assert.equal(room.round, null);
});

test("getPublicRoundView lists who already confirmed during guess", () => {
  const room = makeRoom({
    players: [
      { id: "p1", name: "Ana", ready: false, online: true },
      { id: "p2", name: "Beto", ready: false, online: true },
      { id: "p3", name: "Caro", ready: false, online: true },
    ],
  });
  engine.startRound(room);
  assert.deepEqual(engine.getPublicRoundView(room).submittedIds, []);

  engine.forceReadyAndAdvance(room); // guess
  assert.deepEqual(engine.getPublicRoundView(room).submittedIds, []);

  engine.handleAction(room, "p2", "submit_guess", { value: "#445566" });
  assert.deepEqual(engine.getPublicRoundView(room).submittedIds, ["p2"]);

  engine.handleAction(room, "p1", "submit_guess", { value: "#112233" });
  assert.deepEqual([...engine.getPublicRoundView(room).submittedIds].sort(), ["p1", "p2"]);
});

test("getPublicRoundView never leaks another player's color during guess", () => {
  const room = makeRoom({
    players: [
      { id: "p1", name: "Ana", ready: false, online: true },
      { id: "p2", name: "Beto", ready: false, online: true },
      { id: "p3", name: "Caro", ready: false, online: true },
    ],
  });
  engine.startRound(room);
  engine.forceReadyAndAdvance(room); // guess
  engine.handleAction(room, "p1", "submit_guess", { value: "#abcdef" });
  engine.handleAction(room, "p2", "submit_guess", { value: "#FEDCBA" });
  assert.equal(room.phase, "guess");

  const view = engine.getPublicRoundView(room);
  assert.equal(view.guesses, null);
  assert.equal(view.scores, null);
  assert.equal(view.target, null);
  const wire = JSON.stringify(view).toLowerCase();
  assert.equal(wire.includes("#abcdef"), false);
  assert.equal(wire.includes("#fedcba"), false);
  assert.equal(wire.includes(roundOf(room).target.toLowerCase()), false);
  assert.doesNotMatch(wire, /#[0-9a-f]{6}/);
});

test("getPublicRoundView clears submittedIds once the round is revealed", () => {
  const room = makeRoom();
  engine.startRound(room);
  engine.forceReadyAndAdvance(room);
  engine.handleAction(room, "p1", "submit_guess", { value: "#112233" });
  engine.handleAction(room, "p2", "submit_guess", { value: "#445566" });
  assert.equal(room.phase, "result");
  assert.deepEqual(engine.getPublicRoundView(room).submittedIds, []);
});

test("startRound leaves room for the round intro before the target's own show time", () => {
  const { INTRO_MS, SHOW_SECONDS } = require("@juntada/color-correcto-scoring");
  const before = Date.now();
  const room = makeRoom();
  engine.startRound(room);
  const after = Date.now();
  const introEndsAt = roundOf(room).introEndsAt ?? 0;
  assert.ok(introEndsAt >= before + INTRO_MS && introEndsAt <= after + INTRO_MS);
  assert.equal(roundOf(room).showEndsAt, introEndsAt + SHOW_SECONDS * 1000);
  assert.equal(engine.getPhaseTimerEnd(room), roundOf(room).showEndsAt);

  const view = engine.getPublicRoundView(room);
  assert.equal(view.introEndsAt, roundOf(room).introEndsAt);
  engine.forceReadyAndAdvance(room); // guess
  assert.equal(engine.getPublicRoundView(room).introEndsAt, null);
});

test("a round restored without introEndsAt (older snapshot) reads as having no intro", () => {
  const room = makeRoom();
  engine.startRound(room);
  delete roundOf(room).introEndsAt;
  assert.equal(engine.getPublicRoundView(room).introEndsAt, null);
});

function playedRound(): TestRoom {
  const room = makeRoom();
  engine.startRound(room);
  engine.forceReadyAndAdvance(room); // -> guess
  engine.handleAction(room, "p1", "submit_guess", { value: "#112233" });
  engine.handleAction(room, "p2", "submit_guess", { value: "#445566" });
  return room;
}

test("end_match lets the host close an endless match from a result, and blocks further rounds", () => {
  const room = playedRound();
  assert.equal(room.phase, "result");
  assert.equal(engine.getPublicRoundView(room).ended, false);

  assert.equal(engine.handleAction(room, "p2", "end_match", {}).handled, false, "host only");
  assert.equal(engine.handleAction(room, "p1", "end_match", {}).handled, true);
  assert.equal(engine.getPublicRoundView(room).ended, true);
  assert.equal(engine.handleAction(room, "p1", "end_match", {}).handled, false, "already ended");
  assert.ok(engine.startRound(room).error);
});

test("end_match is only accepted on a result screen", () => {
  const room = makeRoom();
  engine.startRound(room);
  assert.equal(engine.handleAction(room, "p1", "end_match", {}).handled, false);
});

test("new_game reopens a match the host had ended", () => {
  const room = playedRound();
  engine.handleAction(room, "p1", "end_match", {});
  engine.handleAction(room, "p1", "new_game", {});
  assert.equal(engine.getPublicRoundView(room).ended, false);
  assert.equal(engine.startRound(room).success, true);
});

function playedRoundOfThree(): TestRoom {
  const room = makeRoom({
    players: [
      { id: "p1", name: "Ana", ready: false, online: true },
      { id: "p2", name: "Beto", ready: false, online: true },
      { id: "p3", name: "Caro", ready: false, online: true },
    ],
  });
  engine.startRound(room);
  engine.forceReadyAndAdvance(room);
  for (const id of ["p1", "p2", "p3"]) engine.handleAction(room, id, "submit_guess", { value: "#112233" });
  return room;
}

test("the next round starts once half of the online players vote for it, rounded up", () => {
  const room = playedRoundOfThree();
  assert.equal(room.phase, "result");
  assert.equal(engine.getPublicRoundView(room).nextVotesNeeded, 2);

  const first = engine.handleAction(room, "p2", "vote_next_round", {});
  assert.equal(first.handled, true);
  assert.equal(room.phase, "result", "one vote out of two needed");
  assert.deepEqual(engine.getPublicRoundView(room).nextVotes, ["p2"]);
  assert.equal(engine.handleAction(room, "p2", "vote_next_round", {}).unchanged, true, "voting twice counts once");

  const second = engine.handleAction(room, "p3", "vote_next_round", {});
  assert.equal(second.rerolled, true);
  assert.equal(room.phase, "show");
  assert.deepEqual(engine.getPublicRoundView(room).nextVotes, []);
});

test("offline players don't count towards the next-round vote", () => {
  const room = playedRoundOfThree();
  room.players[2]!.online = false;
  assert.equal(engine.getPublicRoundView(room).nextVotesNeeded, 1);
  engine.handleAction(room, "p1", "vote_next_round", {});
  assert.equal(room.phase, "show");
});

test("the next-round vote is refused outside the result and once the match is over", () => {
  const room = makeRoom();
  engine.startRound(room);
  assert.equal(engine.handleAction(room, "p1", "vote_next_round", {}).handled, false);

  const ended = playedRound();
  engine.handleAction(ended, "p1", "end_match", {});
  assert.equal(engine.handleAction(ended, "p2", "vote_next_round", {}).handled, false);
  assert.equal(ended.phase, "result");
});

test("when the guess timer runs out, an unconfirmed draft counts as that player's guess", () => {
  const room = makeRoom({ config: { ...engine.createConfig(), guessSeconds: 5 } });
  engine.startRound(room);
  engine.forceReadyAndAdvance(room);

  engine.handleAction(room, "p1", "submit_guess", { value: "#123456" });
  engine.handleAction(room, "p2", "draft_guess", { value: "#abcdef" });
  engine.forceReadyAndAdvance(room);

  assert.equal(room.phase, "result");
  assert.equal(roundOf(room).guesses.p2, "#abcdef");
  assert.ok(scoresOf(room).p2 != null);
});

test("a draft never overrides a confirmed guess nor counts while the round is still open", () => {
  const room = makeRoom();
  engine.startRound(room);
  engine.forceReadyAndAdvance(room);

  engine.handleAction(room, "p1", "submit_guess", { value: "#123456" });
  assert.equal(engine.handleAction(room, "p1", "draft_guess", { value: "#000000" }).handled, false);
  engine.handleAction(room, "p2", "draft_guess", { value: "#abcdef" });

  assert.equal(room.phase, "guess", "a draft isn't a confirmation");
  engine.handleAction(room, "p1", "force_finish_round", {});
  assert.equal(roundOf(room).guesses.p1, "#123456");
  assert.equal(roundOf(room).guesses.p2, "#abcdef");
});
