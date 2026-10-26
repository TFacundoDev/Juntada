// ─── Environment ─────────────────────────────────────────────────────────────
// Validated once at process start so a typo'd or missing env var in
// production fails loudly here instead of silently misbehaving later (e.g.
// CORS_ORIGIN with a stray space, or a non-numeric PORT). See .env.example
// for the full list of variables this project understands.

import { z } from "zod";

const schema = z.object({
  PORT: z.coerce.number().int().positive().default(3001),
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  // Left unset in dev/prod-behind-same-origin on purpose — see the comment
  // on its usage in app.ts. Only set once a custom domain fronts the app.
  CORS_ORIGIN: z.string().url().optional(),
  // Optional — error tracking is a no-op until this is set (see sentry.ts).
  // Get one by creating a free Sentry.io project (Node/Express platform).
  SENTRY_DSN: z.string().url().optional(),
  // Optional — room/group persistence across restarts is a no-op until this
  // is set (see state/persistence.ts). Get one by creating a free Redis
  // database on upstash.com (or any other rediss://-compatible provider).
  REDIS_URL: z.string().url().optional(),
  // Prefixes the Redis key persistence.ts snapshots under — lets multiple
  // deployments (e.g. staging and production) safely share a single Redis
  // database without their snapshots colliding. Only matters when REDIS_URL
  // is set; each deployment sharing a database should set this to something
  // unique to it (e.g. "juntada-staging" vs "juntada-production").
  REDIS_NAMESPACE: z.string().min(1).default("juntada"),
  // Postgres connection string for the account/auth data layer (see
  // apps/server/src/db/). Supabase's "Connection pooling" string works here.
  // Still Zod-optional (not `.min(1)` required) even though the auth routes
  // now depend on it: `db/client.ts#getDb()` is lazy and throws its own
  // clear error the first time a query actually runs without it configured,
  // which lets every non-auth test (and this file's own parsing) keep
  // working without a real Postgres instance available. Production MUST set
  // this or every auth request fails at the DB call, not at boot.
  DATABASE_URL: z.string().url().optional(),
  // HS256 signing secrets for short-lived access JWTs and the opaque
  // refresh-token pair (see auth/tokenService.ts). Same lazy-optional
  // rationale as DATABASE_URL above — tokenService.ts throws a clear error
  // the first time it's asked to sign/verify without one set, instead of
  // this file exiting the whole process (including unrelated non-auth
  // tests) at import time.
  JWT_ACCESS_SECRET: z.string().min(1).optional(),
  JWT_REFRESH_SECRET: z.string().min(1).optional(),
  // Resend API key for transactional email (password reset). Optional for
  // the same reason: auth/mail/resendMailer.ts throws a clear error lazily
  // when a reset email is actually sent without it configured. Currently
  // ships against Resend's shared test domain (see design doc — only
  // delivers to the developer's own Resend account until a custom domain is
  // verified, tracked as a production release gate).
  RESEND_API_KEY: z.string().min(1).optional(),
  // "from" address used for outgoing auth email (password reset). Defaults
  // to Resend's shared test-domain sender so local dev works without any
  // Resend account configured at all.
  MAIL_FROM: z.string().min(1).default("Juntada <onboarding@resend.dev>"),
  // Base URL the frontend is served from — used to build the password-reset
  // link embedded in the email (e.g. `${APP_URL}/reset/${token}`). Falls
  // back to localhost so local dev needs no extra config.
  APP_URL: z.string().url().default("http://localhost:5173"),
  // Recuperación de contraseña por email, apagada hasta implementarla en serio:
  // hoy solo podría mandar mails a la cuenta de Resend del desarrollador (dominio
  // de pruebas) y expone dos endpoints públicos sin uso real. Se prende con
  // "true" (y VITE_PASSWORD_RESET_ENABLED=true en el frontend). Es un enum y
  // no z.coerce.boolean porque este último toma la cadena "false" como true.
  // Una variable definida pero vacía (común en el panel de Render) cuenta como
  // apagada en vez de impedir que el servidor arranque.
  PASSWORD_RESET_ENABLED: z
    .preprocess(value => (value === "" ? undefined : value), z.enum(["true", "false"]).default("false"))
    .transform(value => value === "true"),
  // Max register/login/reset requests per IP every 15 minutes (see
  // auth/http/authRoutes.ts). 10 is the production budget against credential
  // guessing; only the e2e suite raises it, since each spec registers its own
  // accounts from the same IP. Never raise it in a deployed environment.
  AUTH_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(10),
});

// In production a missing/weak auth config must stop the boot, not surface as
// a 500 on the first login. Kept out of the base schema so tests and local dev
// (which run without a real database or secrets) keep working.
const productionSchema = schema.superRefine((value, ctx) => {
  if (value.NODE_ENV !== "production") return;
  if (!value.DATABASE_URL) {
    ctx.addIssue({ code: "custom", path: ["DATABASE_URL"], message: "required in production" });
  }
  for (const key of ["JWT_ACCESS_SECRET", "JWT_REFRESH_SECRET"] as const) {
    const secret = value[key];
    if (!secret || secret.length < 32) {
      ctx.addIssue({ code: "custom", path: [key], message: "required in production, at least 32 characters" });
    }
  }
  if (value.JWT_ACCESS_SECRET && value.JWT_ACCESS_SECRET === value.JWT_REFRESH_SECRET) {
    ctx.addIssue({ code: "custom", path: ["JWT_REFRESH_SECRET"], message: "must differ from JWT_ACCESS_SECRET" });
  }
});

const parsed = productionSchema.safeParse(process.env);
if (!parsed.success) {
  // Plain console here, not the Pino logger — logger.ts reads `env`, so
  // reaching for it before validation has even passed would be circular.
  console.error("Invalid environment variables:");
  for (const [key, errors] of Object.entries(parsed.error.flatten().fieldErrors)) {
    console.error(`  ${key}: ${errors?.join(", ")}`);
  }
  process.exit(1);
}

export const env = parsed.data;

// Not a hard failure — same-origin deployments (see render.yaml) intentionally
// leave this unset, and app.ts then disables CORS entirely in production.
// Logged so a cross-origin frontend that forgot to set it is easy to diagnose.
if (env.NODE_ENV === "production" && !env.CORS_ORIGIN) {
  console.warn(
    "[env] CORS_ORIGIN is unset in production: CORS is disabled (same-origin only). " +
      "Set it if the frontend is served from a different origin.",
  );
}
