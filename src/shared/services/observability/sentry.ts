/**
 * Sentry initialization for the browser.
 *
 * **Gated on `VITE_SENTRY_DSN`** — if the env var is absent, Sentry is a no-op
 * and `Sentry.captureException` calls are silently dropped. This keeps the
 * bundle size impact (~80 KB minified) negligible during local dev with no
 * DSN configured.
 *
 * Set `VITE_SENTRY_DSN=https://...` in `.env.local` (or production env) to
 * enable. Optional knobs:
 *   - `VITE_SENTRY_ENVIRONMENT`  e.g. `production` | `staging` | `dev`
 *   - `VITE_SENTRY_RELEASE`      git sha or tag, propagated to Sentry releases
 *   - `VITE_SENTRY_TRACES_SAMPLE_RATE`  0.0–1.0, default 0.1
 */

import * as Sentry from '@sentry/react';

let initialized = false;

export function initBrowserSentry(): void {
  if (initialized) return;
  initialized = true;

  const dsn = import.meta.env.VITE_SENTRY_DSN as string | undefined;
  if (!dsn) {
    // Intentional: silent no-op when DSN is not configured.
    return;
  }

  const sampleRate = Number(import.meta.env.VITE_SENTRY_TRACES_SAMPLE_RATE ?? '0.1');

  Sentry.init({
    dsn,
    environment: (import.meta.env.VITE_SENTRY_ENVIRONMENT as string) || import.meta.env.MODE,
    release: import.meta.env.VITE_SENTRY_RELEASE as string | undefined,
    tracesSampleRate: Number.isFinite(sampleRate) ? sampleRate : 0.1,
    integrations: [Sentry.browserTracingIntegration(), Sentry.replayIntegration()],
    replaysSessionSampleRate: 0.0,
    replaysOnErrorSampleRate: 0.5,
    // Block obvious sensitive patterns from user input.
    beforeSend(event) {
      try {
        if (event.request?.cookies) delete event.request.cookies;
      } catch {
        /* defensive */
      }
      return event;
    },
  });

  console.info('[sentry] browser SDK initialized');
}
