// ─── Shared Test Helpers ─────────────────────────────────────────────────────
// `ws` is only ever used as a Map key by roomService/groupService, so a plain
// object stands in fine for a real socket in these tests.
function fakeSocket() {
  return {};
}

// Socket stand-in for tests that assert on what the server sent: reports
// itself as OPEN (readyState 1) so sendTo/broadcast actually deliver, and
// keeps every payload parsed in `sent`.
function recordingSocket(readyState = 1) {
  const sent: any[] = [];
  return {
    readyState,
    sent,
    send: (data: string) => sent.push(JSON.parse(data)),
    close: () => {},
  };
}

module.exports = { fakeSocket, recordingSocket };
