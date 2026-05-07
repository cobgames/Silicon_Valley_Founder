/**
 * Sentry initialization for admin-api (Node).
 *
 * **Gated on `SENTRY_DSN`** — if absent, Sentry is a no-op.
 * Optional knobs: `SENTRY_ENVIRONMENT`, `SENTRY_RELEASE`,
 * `SENTRY_TRACES_SAMPLE_RATE`.
 *
 * Call `initServerSentry()` once at the top of `server.ts` (before any
 * other imports if possible — Sentry's instrumentation hooks are most
 * effective when loaded first).
 */

import * as Sentry from '@sentry/node';

let initialized = false;

export function initServerSentry(): void {
  if (initialized) return;
  initialized = true;

  const dsn = process.env.SENTRY_DSN;
  if (!dsn) return;

  const sampleRate = Number(process.env.SENTRY_TRACES_SAMPLE_RATE ?? '0.1');

  Sentry.init({
    dsn,
    environment: process.env.SENTRY_ENVIRONMENT || process.env.NODE_ENV || 'development',
    release: process.env.SENTRY_RELEASE,
    tracesSampleRate: Number.isFinite(sampleRate) ? sampleRate : 0.1,
  });

  console.info('[sentry] admin-api SDK initialized');
}

export { Sentry };
