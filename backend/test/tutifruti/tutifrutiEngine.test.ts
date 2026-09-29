const { test } = require("node:test");
const assert = require("node:assert/strict");
const engine = require("../../src/games/tutifruti/engine");
const { TUTIFRUTI_MAX_ANSWER_LENGTH } = require("@juntada/shared-types");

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
  config: Record<string, any>;
  round: any;
  usedWords: Record<string, unknown>;
  roundHistory: any[];
  phase?: string;
}

function makeRoom(overrides: Partial<TestRoom> = {}): TestRoom {
  const config = engine.createConfig();
  Object.keys(config.activeCategories).forEach((id: string) => {
    config.activeCategories[id] = true;
  });
  return {
    code: "TEST1",
    hostId: "p1",
    players: [
      { id: "p1", name: "Ana", ready: false, online: true },
      { id: "p2", name: "Beto", ready: false, online: true },
    ],
    config,
    round: null,
    usedWords: {},
    roundHistory: [],
    ...overrides,
  };
}

function startAndConfirmLetter(room: TestRoom) {
  engine.startRound(room);
  engine.handleAction(room, room.hostId, "confirm_letter", {});
}

// ¡Basta! needs every category filled: fills them all for `playerId`.
function fillAll(room: TestRoom, playerId: string) {
  const answers = Object.fromEntries(room.round.categories.map((c: { id: string }) => [c.id, `${room.round.letter}x`]));
  engine.handleAction(room, playerId, "submit_answers", { answers });
}

test("startRound refuses below the minimum player count", () => {
  const room = makeRoom({ players: [{ id: "p1", name: "Ana", ready: false, online: true }] });
  const res = engine.startRound(room);
  assert.ok(res.error);
});

test("startRound refuses once every configured round has been played", () => {
  const room = makeRoom();
  room.config.rounds = 1;
  room.roundHistory = [{}];
  const res = engine.startRound(room);
  assert.ok(res.error);
});

test("startRound picks a letter and enters setup", () => {
  const room = makeRoom();
  const res = engine.startRound(room);
  assert.equal(res.success, true);
  assert.equal(room.phase, "setup");
  assert.ok(room.round.letter);
  assert.ok(room.round.categories.length > 0);
});

test("startRound in random category mode picks exactly randomCategoryCount categories, ignoring activeCategories", () => {
  const room = makeRoom();
  // No manual category is active — only random mode makes categories
  // available here, confirming it doesn't fall back to activeCategories.
  Object.keys(room.config.activeCategories).forEach((id: string) => {
    room.config.activeCategories[id] = false;
  });
  room.config.randomCategoryMode = true;
  room.config.randomCategoryCount = 3;
  const res = engine.startRound(room);
  assert.equal(res.success, true);
  assert.equal(room.round.categories.length, 3);
});

test("startRound in random category mode clamps randomCategoryCount to the available pool size", () => {
  const room = makeRoom();
  room.config.randomCategoryMode = true;
  room.config.randomCategoryCount = 999999;
  const res = engine.startRound(room);
  assert.equal(res.success, true);
  assert.ok(room.round.categories.length > 0);
  const poolSize = Object.keys(room.config.activeCategories).length + room.config.customCategories.length;
  assert.ok(room.round.categories.length <= poolSize);
});

test("startRound in random category mode always includes custom categories up to the configured count", () => {
  const room = makeRoom();
  room.config.customCategories = [{ id: "custom_1", label: "Superhéroes" }];
  room.config.randomCategoryMode = true;
  room.config.randomCategoryCount = 6;
  const res = engine.startRound(room);
  assert.equal(res.success, true);
  assert.equal(room.round.categories.length, 6);
  assert.ok(
    room.round.categories.some((c: { id: string }) => c.id === "custom_1"),
    "a single custom category should never be crowded out by the much larger default pool",
  );
});

test("confirm_letter is host-only", () => {
  const room = makeRoom();
  engine.startRound(room);
  const res = engine.handleAction(room, "p2", "confirm_letter", {});
  assert.equal(res.handled, false);
  assert.equal(room.phase, "setup");
});

test("confirm_letter with reroll swaps the letter without leaving setup", () => {
  const room = makeRoom();
  engine.startRound(room);
  const before = room.round.letter;
  const res = engine.handleAction(room, room.hostId, "confirm_letter", { reroll: true });
  assert.equal(res.handled, true);
  assert.equal(room.phase, "setup");
  assert.equal(room.round.rerollsUsed, 1);
  // Letter may coincidentally repeat with few letters used, but rerollsUsed proves it happened.
  void before;
});

test("confirm_letter without reroll moves to writing and starts the timer", () => {
  const room = makeRoom();
  room.config.endMode = "timer";
  engine.startRound(room);
  const res = engine.handleAction(room, room.hostId, "confirm_letter", {});
  assert.equal(res.handled, true);
  assert.equal(room.phase, "writing");
  assert.ok(room.round.timerEnd);
});

test("submit_answers stores only known category ids, trimmed to the max answer length", () => {
  const room = makeRoom();
  startAndConfirmLetter(room);
  const catId = room.round.categories[0].id;
  const longWord = "x".repeat(100);

  const res = engine.handleAction(room, "p1", "submit_answers", { answers: { [catId]: longWord, bogus_cat: "y" } });
  assert.equal(res.handled, true);
  assert.equal(room.round.answers.p1[catId].length, TUTIFRUTI_MAX_ANSWER_LENGTH);
  assert.equal(room.round.answers.p1.bogus_cat, undefined);
});

test("player_ready moves to review once every online player is ready", () => {
  const room = makeRoom();
  startAndConfirmLetter(room);

  engine.handleAction(room, "p1", "player_ready", {});
  assert.equal(room.phase, "writing");

  engine.handleAction(room, "p2", "player_ready", {});
  assert.equal(room.phase, "review");
});

test("call_basta only works in basta mode and jumps straight to review", () => {
  const room = makeRoom();
  room.config.endMode = "timer";
  startAndConfirmLetter(room);
  const rejected = engine.handleAction(room, "p1", "call_basta", {});
  assert.equal(rejected.handled, false, "call_basta is a no-op in timer mode");

  const room2 = makeRoom();
  startAndConfirmLetter(room2);
  fillAll(room2, "p1");
  const res = engine.handleAction(room2, "p1", "call_basta", {});
  assert.equal(res.handled, true, "endMode defaults to basta");
  assert.equal(room2.phase, "review");
  assert.equal(room2.round.bastaBy, "p1");
});

test("submit_answers still saves a word that arrives just after someone else called basta", () => {
  const room = makeRoom();
  startAndConfirmLetter(room);
  const catId = room.round.categories[0].id;

  fillAll(room, "p1");
  const res = engine.handleAction(room, "p1", "call_basta", {});
  assert.equal(res.handled, true);
  assert.equal(room.phase, "review");

  // p2 was mid-keystroke when p1 called basta — their debounced
  // submit_answers for the word they were still typing lands a moment
  // later, after the phase already flipped.
  const late = engine.handleAction(room, "p2", "submit_answers", { answers: { [catId]: "Elefante" } });
  assert.equal(late.handled, true, "a late flush within the writing grace window should still be accepted");
  assert.equal(room.round.answers.p2[catId], "Elefante");
});

test("submit_answers rejects a word that arrives once the writing grace window has passed", () => {
  const room = makeRoom();
  startAndConfirmLetter(room);
  const catId = room.round.categories[0].id;

  fillAll(room, "p1");
  engine.handleAction(room, "p1", "call_basta", {});
  room.round.writingGraceEnd = Date.now() - 1;

  const late = engine.handleAction(room, "p2", "submit_answers", { answers: { [catId]: "Elefante" } });
  assert.equal(late.handled, false);
  assert.equal(room.round.answers.p2, undefined);
});

test("mark_word rejects marking a category/player that never answered", () => {
  const room = makeRoom();
  startAndConfirmLetter(room);
  engine.handleAction(room, "p1", "player_ready", {});
  engine.handleAction(room, "p2", "player_ready", {});
  const catId = room.round.categories[0].id;

  const res = engine.handleAction(room, "p1", "mark_word", { targetPlayerId: "p2", categoryId: catId, valid: true });
  assert.equal(res.handled, false, "p2 never wrote anything for this category");
});

test("mark_word records a vote once the target actually answered", () => {
  const room = makeRoom();
  startAndConfirmLetter(room);
  const catId = room.round.categories[0].id;
  engine.handleAction(room, "p2", "submit_answers", { answers: { [catId]: "Zapallo" } });
  engine.handleAction(room, "p1", "player_ready", {});
  engine.handleAction(room, "p2", "player_ready", {});

  const res = engine.handleAction(room, "p1", "mark_word", { targetPlayerId: "p2", categoryId: catId, valid: true });
  assert.equal(res.handled, true);
  assert.equal(room.round.marks.p2[catId].p1, true);
});

test("confirm_review tallies points once every online player confirms", () => {
  const room = makeRoom();
  startAndConfirmLetter(room);
  const catId = room.round.categories[0].id;
  engine.handleAction(room, "p1", "submit_answers", { answers: { [catId]: `${room.round.letter}orro` } });
  engine.handleAction(room, "p1", "player_ready", {});
  engine.handleAction(room, "p2", "player_ready", {});

  engine.handleAction(room, "p1", "confirm_review", {});
  assert.equal(room.phase, "review", "still waiting on p2");

  engine.handleAction(room, "p2", "confirm_review", {});
  assert.equal(room.phase, "result");
  assert.equal(room.round.pointsByPlayer.p1, 20); // only valid answer in the category (0 votes defaults to valid)
  assert.equal(room.config.score.p1, 20);
  assert.equal(room.roundHistory.length, 1);
});

test("a tied vote (half invalid) rejects the word, and being the only valid answer earns 20", () => {
  const room = makeRoom();
  startAndConfirmLetter(room);
  const catId = room.round.categories[0].id;
  const letter = room.round.letter;
  engine.handleAction(room, "p1", "submit_answers", { answers: { [catId]: `${letter}orro` } });
  engine.handleAction(room, "p2", "submit_answers", { answers: { [catId]: `${letter}uto` } });
  engine.handleAction(room, "p1", "player_ready", {});
  engine.handleAction(room, "p2", "player_ready", {});

  // p2's word gets one tick and one cross — a tie counts as half invalid, so it's rejected.
  engine.handleAction(room, "p1", "mark_word", { targetPlayerId: "p2", categoryId: catId, valid: true });
  engine.handleAction(room, "p2", "mark_word", { targetPlayerId: "p2", categoryId: catId, valid: false });

  engine.handleAction(room, "p1", "confirm_review", {});
  engine.handleAction(room, "p2", "confirm_review", {});

  assert.equal(room.round.breakdown.p2[catId].valid, false);
  assert.equal(room.round.pointsByPlayer.p2, 0);
  // p1 is the only valid word in the category → bonus 20 instead of 10.
  assert.equal(room.round.breakdown.p1[catId].valid, true);
  assert.equal(room.round.pointsByPlayer.p1, 20);
});

test("finishRound flags a word that doesn't start with the round letter as invalid", () => {
  const room = makeRoom();
  startAndConfirmLetter(room);
  const catId = room.round.categories[0].id;
  const wrongLetter = room.round.letter === "A" ? "Zorro" : "Auto";
  engine.handleAction(room, "p1", "submit_answers", { answers: { [catId]: wrongLetter } });
  engine.handleAction(room, "p1", "player_ready", {});
  engine.handleAction(room, "p2", "player_ready", {});
  engine.handleAction(room, "p1", "confirm_review", {});
  engine.handleAction(room, "p2", "confirm_review", {});

  assert.equal(room.round.breakdown.p1[catId].wrongLetter, true);
  assert.equal(room.round.breakdown.p1[catId].valid, false);
  assert.equal(room.round.pointsByPlayer.p1, 0);
});

test("getPublicRoundView hides answers/marks until review", () => {
  const room = makeRoom();
  startAndConfirmLetter(room);
  const writingView = engine.getPublicRoundView(room);
  assert.equal(writingView.answers, undefined);

  engine.handleAction(room, "p1", "player_ready", {});
  engine.handleAction(room, "p2", "player_ready", {});
  const reviewView = engine.getPublicRoundView(room);
  assert.ok(reviewView.answers);
});

test("getPrivateView only reveals a player's own answers, and only while writing", () => {
  const room = makeRoom();
  startAndConfirmLetter(room);
  const catId = room.round.categories[0].id;
  engine.handleAction(room, "p1", "submit_answers", { answers: { [catId]: "Auto" } });

  const view = engine.getPrivateView(room, "p1");
  assert.equal(view!.myAnswers[catId], "Auto");

  engine.handleAction(room, "p1", "player_ready", {});
  engine.handleAction(room, "p2", "player_ready", {});
  assert.equal(engine.getPrivateView(room, "p1"), null);
});

test("call_basta is rejected until the caller filled every category", () => {
  const room = makeRoom();
  startAndConfirmLetter(room);
  const [first, ...rest] = room.round.categories;
  engine.handleAction(room, "p1", "submit_answers", { answers: { [first.id]: "Ana" } });
  assert.equal(engine.handleAction(room, "p1", "call_basta", {}).handled, false);
  assert.equal(room.phase, "writing");

  // Whitespace doesn't count as filled.
  const blanks = Object.fromEntries(rest.map((c: { id: string }) => [c.id, "   "]));
  engine.handleAction(room, "p1", "submit_answers", { answers: blanks });
  assert.equal(engine.handleAction(room, "p1", "call_basta", {}).handled, false);
});

test("the flush sent right before call_basta counts: both in a row are accepted", () => {
  const room = makeRoom();
  startAndConfirmLetter(room);
  const answers = Object.fromEntries(room.round.categories.map((c: { id: string }) => [c.id, "Algo"]));
  assert.equal(engine.handleAction(room, "p1", "submit_answers", { answers }).handled, true);
  assert.equal(engine.handleAction(room, "p1", "call_basta", {}).handled, true);
  assert.equal(room.phase, "review");
  assert.equal(room.round.bastaBy, "p1");
});

test("getPublicRoundView in writing reports how many categories each player filled, never the words", () => {
  const room = makeRoom();
  startAndConfirmLetter(room);
  const [a, b] = room.round.categories;
  engine.handleAction(room, "p1", "submit_answers", { answers: { [a.id]: "Mono", [b.id]: "  " } });
  const view = engine.getPublicRoundView(room);
  assert.deepEqual(view.progressByPlayer, { p1: 1, p2: 0 });
  assert.equal(view.answers, undefined);
  assert.ok(!JSON.stringify(view).includes("Mono"), "no typed word may leave the server during writing");
});

test("getPublicRoundView in review tells who called ¡Basta!", () => {
  const room = makeRoom();
  startAndConfirmLetter(room);
  fillAll(room, "p2");
  engine.handleAction(room, "p2", "call_basta", {});
  assert.equal(room.phase, "review");
  assert.equal(engine.getPublicRoundView(room).bastaBy, "p2");
});

// Review with p2's word in the first category, ready for voting.
function reviewWithWord(): { room: TestRoom; catId: string } {
  const room = makeRoom();
  startAndConfirmLetter(room);
  const catId = room.round.categories[0].id;
  engine.handleAction(room, "p2", "submit_answers", { answers: { [catId]: "Zapallo" } });
  engine.handleAction(room, "p1", "player_ready", {});
  engine.handleAction(room, "p2", "player_ready", {});
  return { room, catId };
}

test("mark_word with valid: null withdraws the voter's own vote", () => {
  const { room, catId } = reviewWithWord();
  engine.handleAction(room, "p1", "mark_word", { targetPlayerId: "p2", categoryId: catId, valid: false });
  engine.handleAction(room, "p2", "mark_word", { targetPlayerId: "p2", categoryId: catId, valid: true });
  const res = engine.handleAction(room, "p1", "mark_word", { targetPlayerId: "p2", categoryId: catId, valid: null });
  assert.equal(res.handled, true);
  assert.deepEqual(room.round.marks.p2[catId], { p2: true }, "only p1's vote goes away");
});

test("withdrawing a vote that was never cast is a harmless no-op", () => {
  const { room, catId } = reviewWithWord();
  const res = engine.handleAction(room, "p1", "mark_word", { targetPlayerId: "p2", categoryId: catId, valid: null });
  assert.equal(res.handled, true);
  assert.deepEqual(room.round.marks.p2[catId], {});
});

test("a vote can't be withdrawn after confirming the review", () => {
  const { room, catId } = reviewWithWord();
  engine.handleAction(room, "p1", "mark_word", { targetPlayerId: "p2", categoryId: catId, valid: false });
  engine.handleAction(room, "p1", "confirm_review", {});
  const res = engine.handleAction(room, "p1", "mark_word", { targetPlayerId: "p2", categoryId: catId, valid: null });
  assert.equal(res.handled, false);
  assert.deepEqual(room.round.marks.p2[catId], { p1: false });
});

test("mark_word rejects a vote that isn't true, false or null", () => {
  const { room, catId } = reviewWithWord();
  const res = engine.handleAction(room, "p1", "mark_word", { targetPlayerId: "p2", categoryId: catId, valid: "yes" });
  assert.equal(res.handled, false);
});

test("show_final_standings opens the final standings only once every online player asked for it", () => {
  const room = makeRoom();
  room.config.rounds = 1;
  startAndConfirmLetter(room);
  fillAll(room, "p1");
  fillAll(room, "p2");
  engine.handleAction(room, "p1", "call_basta", {});
  engine.handleAction(room, "p1", "confirm_review", {});
  engine.handleAction(room, "p2", "confirm_review", {});
  assert.equal(room.phase, "result");

  // The host alone is not enough
  const hostRes = engine.handleAction(room, "p1", "show_final_standings", {});
  assert.equal(hostRes.handled, true);
  assert.equal(engine.getPublicRoundView(room).showFinalStandings, false);
  assert.deepEqual(engine.getPublicRoundView(room).finalVotes, { p1: true });

  // A guest completing the vote opens it
  const guestRes = engine.handleAction(room, "p2", "show_final_standings", {});
  assert.equal(guestRes.handled, true);
  assert.equal(room.round.showFinalStandings, true);
  assert.equal(engine.getPublicRoundView(room).showFinalStandings, true);
});

test("show_final_standings is rejected if it is not the final round", () => {
  const room = makeRoom();
  room.config.rounds = 3;
  startAndConfirmLetter(room);
  fillAll(room, "p1");
  fillAll(room, "p2");
  engine.handleAction(room, "p1", "call_basta", {});
  engine.handleAction(room, "p1", "confirm_review", {});
  engine.handleAction(room, "p2", "confirm_review", {});
  assert.equal(room.phase, "result");

  const hostRes = engine.handleAction(room, "p1", "show_final_standings", {});
  assert.equal(hostRes.handled, false);
});
