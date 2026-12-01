// Single source of truth for the E2E environment (card A-19 §2).
//
// The guard runs at MODULE LOAD: playwright.config.ts, e2e/db-setup.ts and
// the fixtures all import this module, so an invalid E2E_DATABASE_URL fails
// the run before any DB connection or server process exists.
//
// E2E_DATABASE_URL is the ONLY URL source — the harness never reads
// DATABASE_URL or MIGRATION_DATABASE_URL from the environment. The exported
// E2E_SERVER_ENV object is used BOTH by `next build` and `next start`
// (webServer.command runs them with this env), so the production fail-fast
// paths in src/lib/auth.ts and auth-config.ts run against explicit dummy /
// Cloudflare-test values instead of falling back to `.env.local`.
import { assertE2eDatabaseUrl } from "./db-guard";

/** Local container default; CI overrides via E2E_DATABASE_URL (port 5432). */
const DEFAULT_E2E_DATABASE_URL =
  "postgresql://postgres:postgres@127.0.0.1:54329/binzi_e2e";

export const E2E_DATABASE_URL = assertE2eDatabaseUrl(
  process.env.E2E_DATABASE_URL ?? DEFAULT_E2E_DATABASE_URL,
);

/**
 * baseURL of the E2E server. Must be EXACTLY the app URL: Better Auth's
 * trustedOrigins compares origins, so `127.0.0.1` would be rejected while
 * the server runs on `localhost`.
 */
export const E2E_BASE_URL = "http://localhost:3100";

/**
 * The ONE env object for build + start (card A-19 §2).
 *
 * Isolation, stated precisely (PR review): Playwright MERGES this object on
 * top of the inherited process environment — it is not a clean room — and
 * `next build`/`next start` additionally load `.env.local` for any key NOT
 * set here. What actually keeps binzi-dev unreachable is that every
 * variable able to open a database/auth/mail connection is EXPLICITLY set
 * below (dotenv and Next never overwrite variables that already exist);
 * the smoke CSP test backstops the rest — a leaked VERCEL_ENV would add
 * vercel.live to the header and turn that test red.
 *
 * No real secrets here (§12.6 V-09): the BETTER_AUTH_SECRET is a clearly
 * named E2E-only dummy, the Turnstile pair are Cloudflare's documented
 * always-pass TEST keys, and the Google values are dummies so the button
 * renders like in Production without ever being clicked.
 */
export const E2E_SERVER_ENV: Readonly<Record<string, string>> = {
  // NODE_ENV is set by `next build` / `next start` themselves (production).
  DATABASE_URL: E2E_DATABASE_URL,
  MIGRATION_DATABASE_URL: E2E_DATABASE_URL,
  NEXT_PUBLIC_APP_URL: E2E_BASE_URL,
  BETTER_AUTH_URL: E2E_BASE_URL,
  // Clearly named E2E-only dummy, >= 32 chars (Better Auth requirement).
  BETTER_AUTH_SECRET: "binzi-e2e-only-dummy-better-auth-secret-0123456789",
  MAIL_TRANSPORT: "log",
  // Cloudflare "Testing" keys (checked 19 Okt 2026): this sitekey + secret
  // pair ALWAYS passes verification — the widget, CSP script/frame sources
  // and the server-side siteverify call all run for real.
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: "1x00000000000000000000AA",
  TURNSTILE_SECRET_KEY: "1x0000000000000000000000000000000AA",
  // Dummies: the Google button renders (like Production) but is never
  // clicked; the OAuth flow is out of scope for this harness.
  GOOGLE_CLIENT_ID: "binzi-e2e-dummy-google-client-id.invalid",
  GOOGLE_CLIENT_SECRET: "binzi-e2e-dummy-google-client-secret.invalid",
  // Card S1-06 decision 14: uploads go to the in-process memory store —
  // no R2 in e2e/CI, and any R2_* inherited from .env.local is ignored.
  // The env schema refuses this value whenever VERCEL is set.
  STORAGE_DRIVER: "memory",
  // VERCEL_ENV is deliberately NOT set: the CSP then matches Production
  // (no vercel.live, no 'unsafe-eval').
};
