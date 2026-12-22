import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { MockWebSocket } from "../../../test/mockWebSocket";
import { createMultiplayerSocketService, type MultiplayerSocketServiceConfig } from "./multiplayerSocketService";

function makeConfig(overrides: Partial<MultiplayerSocketServiceConfig> = {}): MultiplayerSocketServiceConfig {
  return {
    getRejoinMessage: () => null,
    shouldReconnect: () => true,
    getAccessToken: () => null,
    onMessage: () => {},
    ...overrides,
  };
}

describe("multiplayerSocketService", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal("WebSocket", MockWebSocket as unknown as typeof WebSocket);
    MockWebSocket.reset();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("connect() dedupes when the socket is already OPEN — invokes onOpen immediately and opens no new socket", () => {
    const service = createMultiplayerSocketService(makeConfig());
    service.connect();
    MockWebSocket.instances[0].simulateOpen();
    expect(MockWebSocket.instances).toHaveLength(1);

    const onOpen = vi.fn();
    service.connect(onOpen);
    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(onOpen).toHaveBeenCalledWith(MockWebSocket.instances[0]);
    expect(MockWebSocket.instances).toHaveLength(1);
    service.dispose();
  });

  it("connect() while the socket is still CONNECTING reuses it — one socket, and the explicit onOpen runs once it opens", () => {
    const getRejoinMessage = vi.fn(() => ({ type: "rejoin", roomCode: "ABCD" }));
    const service = createMultiplayerSocketService(makeConfig({ getRejoinMessage }));
    service.connect();
    const onOpen = vi.fn();
    service.connect(onOpen);
    expect(MockWebSocket.instances).toHaveLength(1);
    expect(onOpen).not.toHaveBeenCalled();

    MockWebSocket.instances[0].simulateOpen();
    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(onOpen).toHaveBeenCalledWith(MockWebSocket.instances[0]);
    // The explicit onOpen takes the place of the default rejoin, same as a
    // single connect(onOpen) call would.
    expect(getRejoinMessage).not.toHaveBeenCalled();
    service.dispose();
  });

  it("queues every explicit onOpen passed while CONNECTING and runs them in call order on the one socket", () => {
    const service = createMultiplayerSocketService(makeConfig());
    service.connect(ws => ws.send("join"));
    service.connect(ws => ws.send("preview"));
    expect(MockWebSocket.instances).toHaveLength(1);

    MockWebSocket.instances[0].simulateOpen();
    expect(MockWebSocket.instances[0].sent).toEqual(["join", "preview"]);
    service.dispose();
  });

  it("drops queued onOpen callbacks when the socket closes before opening — they never run on the reconnect socket", () => {
    const onOpen = vi.fn();
    const service = createMultiplayerSocketService(makeConfig());
    service.connect(onOpen);
    MockWebSocket.instances[0].simulateClose();
    vi.runOnlyPendingTimers();
    expect(MockWebSocket.instances).toHaveLength(2);

    MockWebSocket.instances[1].simulateOpen();
    expect(onOpen).not.toHaveBeenCalled();
    service.dispose();
  });

  it("ignores close/message events from a socket that is no longer the current one", () => {
    const onClose = vi.fn();
    const onMessage = vi.fn();
    const onReconnectAttempt = vi.fn();
    const service = createMultiplayerSocketService(makeConfig({ onClose, onMessage, onReconnectAttempt }));
    service.connect();
    const stale = MockWebSocket.instances[0];
    stale.simulateOpen();
    // Still mid-close (CLOSING) when a fresh connect() replaces it.
    stale.readyState = MockWebSocket.CLOSING;
    service.connect();
    expect(MockWebSocket.instances).toHaveLength(2);

    stale.simulateMessage({ type: "state" });
    stale.simulateClose();
    expect(onMessage).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
    expect(onReconnectAttempt).not.toHaveBeenCalled();
    vi.advanceTimersByTime(60_000);
    expect(MockWebSocket.instances).toHaveLength(2);
    service.dispose();
  });

  it("sends the default rejoin message from getRejoinMessage() on open when no explicit onOpen is given", () => {
    const getRejoinMessage = vi.fn(() => ({ type: "rejoin", roomCode: "ABCD", playerId: "p1" }));
    const service = createMultiplayerSocketService(makeConfig({ getRejoinMessage }));
    service.connect();
    MockWebSocket.instances[0].simulateOpen();
    expect(MockWebSocket.instances[0].sent).toEqual([JSON.stringify({ type: "rejoin", roomCode: "ABCD", playerId: "p1" })]);
    service.dispose();
  });

  it("sends nothing on open when getRejoinMessage() returns null and no explicit onOpen is given", () => {
    const service = createMultiplayerSocketService(makeConfig());
    service.connect();
    MockWebSocket.instances[0].simulateOpen();
    expect(MockWebSocket.instances[0].sent).toEqual([]);
    service.dispose();
  });

  it("follows the backoff schedule (3000ms, +600ms per attempt, capped at 8000ms) between reconnect attempts", () => {
    const onReconnectAttempt = vi.fn();
    const service = createMultiplayerSocketService(makeConfig({ onReconnectAttempt }));
    service.connect();
    MockWebSocket.instances[0].simulateClose();
    expect(onReconnectAttempt).toHaveBeenCalledWith(1);

    vi.advanceTimersByTime(2999);
    expect(MockWebSocket.instances).toHaveLength(1);
    vi.advanceTimersByTime(1);
    expect(MockWebSocket.instances).toHaveLength(2);

    MockWebSocket.instances[1].simulateClose();
    expect(onReconnectAttempt).toHaveBeenCalledWith(2);
    vi.advanceTimersByTime(3599);
    expect(MockWebSocket.instances).toHaveLength(2);
    vi.advanceTimersByTime(1);
    expect(MockWebSocket.instances).toHaveLength(3);
    service.dispose();
  });

  it("stops retrying and calls onReconnectFailed once MAX_RECONNECT_ATTEMPTS is exceeded", () => {
    const onReconnectFailed = vi.fn();
    const service = createMultiplayerSocketService(makeConfig({ onReconnectFailed }));
    service.connect();
    // MAX_RECONNECT_ATTEMPTS is 10: attempts 1-10 each schedule a retry,
    // the 11th close pushes the counter past the cap.
    for (let i = 0; i < 11; i++) {
      const instance = MockWebSocket.instances[MockWebSocket.instances.length - 1];
      instance.simulateClose();
      if (i < 10) vi.runOnlyPendingTimers();
    }
    expect(onReconnectFailed).toHaveBeenCalledTimes(1);
    const countBefore = MockWebSocket.instances.length;
    vi.advanceTimersByTime(60_000);
    expect(MockWebSocket.instances.length).toBe(countBefore);
    service.dispose();
  });

  it("shouldReconnect() === false suppresses the retry loop entirely", () => {
    const shouldReconnect = vi.fn(() => false);
    const onReconnectAttempt = vi.fn();
    const service = createMultiplayerSocketService(makeConfig({ shouldReconnect, onReconnectAttempt }));
    service.connect();
    MockWebSocket.instances[0].simulateClose();
    expect(onReconnectAttempt).not.toHaveBeenCalled();
    vi.advanceTimersByTime(60_000);
    expect(MockWebSocket.instances).toHaveLength(1);
    service.dispose();
  });

  it("watchdog pings after idle, then force-closes a truly dead connection", () => {
    const service = createMultiplayerSocketService(makeConfig());
    service.connect();
    const ws = MockWebSocket.instances[0];
    ws.simulateOpen();
    ws.sent = [];

    vi.advanceTimersByTime(20_000);
    expect(ws.sent).toEqual([JSON.stringify({ type: "ping" })]);

    vi.advanceTimersByTime(20_000);
    expect(ws.readyState).toBe(MockWebSocket.CLOSED);
    service.dispose();
  });

  it("watchdog does not ping/close a socket that is receiving messages", () => {
    const service = createMultiplayerSocketService(makeConfig());
    service.connect();
    const ws = MockWebSocket.instances[0];
    ws.simulateOpen();
    ws.sent = [];

    vi.advanceTimersByTime(10_000);
    ws.simulateMessage({ type: "state" });
    vi.advanceTimersByTime(10_000);
    expect(ws.sent).toEqual([]);
    expect(ws.readyState).toBe(MockWebSocket.OPEN);
    service.dispose();
  });

  it("dispose() clears the watchdog interval and any pending reconnect timer", () => {
    const onReconnectAttempt = vi.fn();
    const service = createMultiplayerSocketService(makeConfig({ onReconnectAttempt }));
    service.connect();
    MockWebSocket.instances[0].simulateClose();
    expect(onReconnectAttempt).toHaveBeenCalledTimes(1);

    service.dispose();
    onReconnectAttempt.mockClear();
    vi.advanceTimersByTime(60_000);
    expect(MockWebSocket.instances).toHaveLength(1);
    expect(onReconnectAttempt).not.toHaveBeenCalled();
  });

  it("isOpen() reflects the underlying socket readyState", () => {
    const service = createMultiplayerSocketService(makeConfig());
    expect(service.isOpen()).toBe(false);
    service.connect();
    expect(service.isOpen()).toBe(false);
    MockWebSocket.instances[0].simulateOpen();
    expect(service.isOpen()).toBe(true);
    service.dispose();
  });

  it("send() returns false and doesn't throw when not OPEN, true when it writes", () => {
    const service = createMultiplayerSocketService(makeConfig());
    expect(service.send({ type: "ping" })).toBe(false);
    service.connect();
    MockWebSocket.instances[0].simulateOpen();
    expect(service.send({ type: "ping" })).toBe(true);
    expect(MockWebSocket.instances[0].sent).toContain(JSON.stringify({ type: "ping" }));
    service.dispose();
  });

  it("closeSocket() force-closes and hands off to the reconnect flow via onclose", () => {
    const onReconnectAttempt = vi.fn();
    const service = createMultiplayerSocketService(makeConfig({ onReconnectAttempt }));
    service.connect();
    MockWebSocket.instances[0].simulateOpen();
    service.closeSocket();
    expect(onReconnectAttempt).toHaveBeenCalledWith(1);
    service.dispose();
  });

  it("resetReconnect() clears a pending scheduled attempt and resets the counter", () => {
    const onReconnectAttempt = vi.fn();
    const service = createMultiplayerSocketService(makeConfig({ onReconnectAttempt }));
    service.connect();
    MockWebSocket.instances[0].simulateClose();
    expect(onReconnectAttempt).toHaveBeenCalledWith(1);

    service.resetReconnect();
    vi.advanceTimersByTime(60_000);
    expect(MockWebSocket.instances).toHaveLength(1);

    service.connect();
    MockWebSocket.instances[1].simulateClose();
    expect(onReconnectAttempt).toHaveBeenCalledWith(1);
    service.dispose();
  });

  it("maxReconnectAttempts is exposed and matches the configured cap", () => {
    const service = createMultiplayerSocketService(makeConfig());
    expect(service.maxReconnectAttempts).toBe(10);
    service.dispose();
  });

  it('opens the WebSocket with the ["jwt.<token>"] subprotocol when getAccessToken() returns a token', () => {
    const service = createMultiplayerSocketService(makeConfig({ getAccessToken: () => "abc123" }));
    service.connect();
    expect(MockWebSocket.instances[0].protocols).toEqual(["jwt.abc123"]);
    service.dispose();
  });

  it("opens the WebSocket with no subprotocol when getAccessToken() returns null", () => {
    const service = createMultiplayerSocketService(makeConfig({ getAccessToken: () => null }));
    service.connect();
    expect(MockWebSocket.instances[0].protocols).toEqual([]);
    service.dispose();
  });

  it("close code 4001 (session_replaced) calls onSessionReplaced and does NOT schedule a reconnect", () => {
    const onSessionReplaced = vi.fn();
    const onReconnectAttempt = vi.fn();
    const service = createMultiplayerSocketService(makeConfig({ onSessionReplaced, onReconnectAttempt }));
    service.connect();
    MockWebSocket.instances[0].simulateClose(4001);
    expect(onSessionReplaced).toHaveBeenCalledTimes(1);
    expect(onReconnectAttempt).not.toHaveBeenCalled();
    vi.advanceTimersByTime(60_000);
    expect(MockWebSocket.instances).toHaveLength(1);
    service.dispose();
  });

  describe("close code 4000 (unauthorized)", () => {
    it("refreshes the token once via onUnauthorized and reconnects with the fresh token", async () => {
      let token = "expired";
      const onUnauthorized = vi.fn(async () => {
        token = "fresh";
      });
      const service = createMultiplayerSocketService(makeConfig({ getAccessToken: () => token, onUnauthorized }));
      service.connect();
      MockWebSocket.instances[0].simulateClose(4000);
      await vi.advanceTimersByTimeAsync(0);

      expect(onUnauthorized).toHaveBeenCalledTimes(1);
      expect(MockWebSocket.instances).toHaveLength(2);
      expect(MockWebSocket.instances[1].protocols).toEqual(["jwt.fresh"]);
      service.dispose();
    });

    it("gives up (onReconnectFailed) when the refresh itself fails — no reconnect with the dead token", async () => {
      const onReconnectFailed = vi.fn();
      const onUnauthorized = vi.fn(() => Promise.reject(new Error("invalid_refresh_token")));
      const service = createMultiplayerSocketService(makeConfig({ getAccessToken: () => "expired", onUnauthorized, onReconnectFailed }));
      service.connect();
      MockWebSocket.instances[0].simulateClose(4000);
      await vi.advanceTimersByTimeAsync(60_000);

      expect(onReconnectFailed).toHaveBeenCalledTimes(1);
      expect(MockWebSocket.instances).toHaveLength(1);
      service.dispose();
    });

    it("a second 4000 right after the refresh stops instead of looping", async () => {
      const onReconnectFailed = vi.fn();
      const onUnauthorized = vi.fn(async () => {});
      const service = createMultiplayerSocketService(makeConfig({ getAccessToken: () => "tok", onUnauthorized, onReconnectFailed }));
      service.connect();
      // Like the real server: the upgrade completes (open fires) and only
      // then is the socket closed with 4000.
      MockWebSocket.instances[0].simulateOpen();
      MockWebSocket.instances[0].simulateClose(4000);
      await vi.advanceTimersByTimeAsync(0);
      MockWebSocket.instances[1].simulateOpen();
      MockWebSocket.instances[1].simulateClose(4000);
      await vi.advanceTimersByTimeAsync(60_000);

      expect(onUnauthorized).toHaveBeenCalledTimes(1);
      expect(onReconnectFailed).toHaveBeenCalledTimes(1);
      expect(MockWebSocket.instances).toHaveLength(2);
      service.dispose();
    });

    it("without onUnauthorized it gives up right away instead of retrying the same token", async () => {
      const onReconnectFailed = vi.fn();
      const service = createMultiplayerSocketService(makeConfig({ getAccessToken: () => "expired", onReconnectFailed }));
      service.connect();
      MockWebSocket.instances[0].simulateClose(4000);
      await vi.advanceTimersByTimeAsync(60_000);

      expect(onReconnectFailed).toHaveBeenCalledTimes(1);
      expect(MockWebSocket.instances).toHaveLength(1);
      service.dispose();
    });

    it("a socket the server accepted (sent a message) earns a fresh refresh attempt on a later 4000", async () => {
      const onUnauthorized = vi.fn(async () => {});
      const service = createMultiplayerSocketService(makeConfig({ getAccessToken: () => "tok", onUnauthorized }));
      service.connect();
      MockWebSocket.instances[0].simulateClose(4000);
      await vi.advanceTimersByTimeAsync(0);
      MockWebSocket.instances[1].simulateOpen();
      MockWebSocket.instances[1].simulateMessage('{"type":"pong"}');
      MockWebSocket.instances[1].simulateClose(4000);
      await vi.advanceTimersByTimeAsync(0);

      expect(onUnauthorized).toHaveBeenCalledTimes(2);
      expect(MockWebSocket.instances).toHaveLength(3);
      service.dispose();
    });
  });

  it("imports nothing from react", async () => {
    const [fs, path] = await Promise.all([import("node:fs/promises"), import("node:path")]);
    const filePath = path.join(__dirname, "multiplayerSocketService.ts");
    const src = await fs.readFile(filePath, "utf-8");
    expect(src).not.toMatch(/from\s+["']react["']/);
  });
});
