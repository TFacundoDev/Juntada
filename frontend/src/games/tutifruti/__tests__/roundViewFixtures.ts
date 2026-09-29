import type { RoomPublicState, PublicPlayer } from "@juntada/shared-types";

// Shared room fixtures for the online RoundView tests (one file per phase).

// The hidden draw wheel keeps every letter in the DOM (aria-hidden): look only at what a screen reader reads.
export const VISIBLE = { ignore: "script, style, [aria-hidden='true'], [aria-hidden='true'] *" };
// With reduced motion mocked the wheel spins 600ms: enough room to wait for the reveal.
export const REVEAL = { timeout: 3000 };

export function makePlayers(n: number): PublicPlayer[] {
  return Array.from({ length: n }, (_, i) => ({
    id: `p${i + 1}`,
    accountId: `p${i + 1}`,
    name: `Jugador ${i + 1}`,
    ready: false,
    online: true,
    hasVoted: false,
  }));
}

const CATS = [
  { id: "nombre", label: "Nombre", icon: "🧑" },
  { id: "color", label: "Color", icon: "🎨" },
];

export function makeRoom(
  phase: string,
  roundOverrides: Record<string, unknown> = {},
  players = makePlayers(2),
  configOverrides: Record<string, unknown> = {},
): RoomPublicState {
  return {
    code: "TEST1",
    name: "Sala de prueba",
    hostId: "p1",
    gameType: "tutifruti",
    phase,
    players,
    maxPlayers: 16,
    groupCode: null,
    config: { score: {}, ...configOverrides },
    round: {
      letter: "A",
      rerollsUsed: 0,
      endMode: "timer",
      timerEnd: null,
      categories: CATS,
      doneCount: 0,
      answers: {},
      marks: {},
      reviewConfirmed: {},
      pointsByPlayer: {},
      breakdown: {},
      isFinalRound: false,
      ...roundOverrides,
    },
    usedWords: {},
    roundHistory: [],
    chat: [],
  };
}
