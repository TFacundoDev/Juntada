// ─── WebSocket Origin check ──────────────────────────────────────────────────
// Same policy as the HTTP CORS setup in app.ts, so the socket and the API
// never disagree about who may talk to this backend:
//   - CORS_ORIGIN set → only that exact origin.
//   - no CORS_ORIGIN, development/test → any origin (Vite runs on another
//     port, and phones on the LAN open the app from the machine's IP).
//   - no CORS_ORIGIN, production → frontend and backend share an origin
//     (render.yaml), so the Origin's host must match the Host the socket was
//     opened against.
// Origin isn't sent by non-browser clients (native apps, test scripts), so
// it's only enforced when present — browsers always send it on a WS
// handshake, which is what this blocks: another site's page opening a socket
// to this backend on a visitor's behalf.

export interface OriginPolicy {
  corsOrigin?: string;
  nodeEnv: "development" | "production" | "test";
}

export function isAllowedOrigin(origin: string | undefined, host: string | undefined, policy: OriginPolicy): boolean {
  if (!origin) return true;
  if (policy.corsOrigin) return origin === policy.corsOrigin;
  if (policy.nodeEnv !== "production") return true;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}
