// ─── App Bootstrap ───────────────────────────────────────────────────────────
// Composes the express app, http server and websocket server. Kept separate
// from server.js so it can be imported by tests without binding a port.

import type { Server } from "http";
import { env } from "./env";

const express = require("express");
const cors = require("cors");
const compression = require("compression");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const cookieParser = require("cookie-parser");
const { createServer } = require("http");
const { registerRoutes } = require("./http/routes");
const { attachWebSocketServer } = require("./ws/server");
const { Sentry, enabled: sentryEnabled } = require("./sentry");

// Every route here is either /health or serving the built frontend (see
// http/routes.ts) — there's no state-changing HTTP endpoint to protect
// individually the way ws/server.ts's RATE_LIMITS does per message type.
// This is just a blanket floor against a basic flood (a script hammering
// /health, or scraping every static asset in a loop): generous enough that
// a real page load — index.html plus its JS/CSS bundles — never comes close,
// since those are also cached aggressively by the browser after the first
// hit (see routes.ts's Cache-Control headers).
const httpRateLimiter = rateLimit({
  windowMs: 60_000,
  limit: 300,
  standardHeaders: true,
  legacyHeaders: false,
});

function createApp(): Server {
  const app = express();
  // Render (and most PaaS) puts exactly one reverse proxy in front of the app.
  // Without this, req.ip is the proxy's address, so every per-IP rate limiter
  // (see httpRateLimiter and auth/http/authRoutes.ts) would share a single
  // bucket across ALL users instead of one per client.
  app.set("trust proxy", 1);
  // Frontend and backend are served from the same origin in production (see
  // render.yaml), so cross-origin access is only enabled when it's needed:
  // an explicit CORS_ORIGIN allowlist, or (dev only) any origin since Vite
  // runs on another port. In production without CORS_ORIGIN, CORS is left off
  // entirely — reflecting any origin with credentials would let any site
  // make credentialed requests to this API.
  if (env.CORS_ORIGIN) {
    app.use(cors({ origin: env.CORS_ORIGIN, credentials: true }));
  } else if (env.NODE_ENV !== "production") {
    app.use(cors({ origin: true, credentials: true }));
  }
  // Baseline security headers plus a Content-Security-Policy. The app ships
  // no inline scripts and no third-party scripts, so script-src stays 'self'
  // only. style-src needs 'unsafe-inline' because React components set
  // `style={{...}}` (real style="..." attributes) everywhere; that's the one
  // concession, and it does not allow script execution. Google Fonts is the
  // only external origin (see apps/web/index.html). connect-src allows ws:/wss:
  // for the game socket, and img/media allow data:/blob: for canvas exports
  // and generated audio.
  app.use(
    helmet({
      contentSecurityPolicy: {
        useDefaults: false,
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
          fontSrc: ["'self'", "https://fonts.gstatic.com", "data:"],
          imgSrc: ["'self'", "data:", "blob:"],
          mediaSrc: ["'self'", "data:", "blob:"],
          connectSrc: ["'self'", "ws:", "wss:"],
          workerSrc: ["'self'"],
          manifestSrc: ["'self'"],
          objectSrc: ["'none'"],
          baseUri: ["'self'"],
          formAction: ["'self'"],
          frameAncestors: ["'self'"],
        },
      },
    }),
  );
  // The built frontend (JS/CSS/HTML) is served straight from this Express
  // app with no CDN in front of it (see render.yaml) — without this, none
  // of it is compressed in transit, which matters most on the slow
  // connections this app is meant to be resilient to.
  app.use(compression());
  app.use(httpRateLimiter);
  app.use(express.json());
  // Parses the httpOnly refresh-token cookie (see auth/http/authRoutes.ts)
  // — nothing else in this app reads cookies yet.
  app.use(cookieParser());
  registerRoutes(app);
  // Must be wired after every route so it only catches what the routes
  // themselves didn't handle — a no-op if SENTRY_DSN isn't set (see sentry.ts).
  if (sentryEnabled) Sentry.setupExpressErrorHandler(app);

  const server = createServer(app);
  attachWebSocketServer(server);

  return server;
}

module.exports = { createApp };
