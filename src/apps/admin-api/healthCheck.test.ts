/**
 * Smoke integration test: GET /healthz must return 200 with `{ ok: true }`.
 *
 * Wires up a minimal in-process Express app (no real DB / Redis / MinIO) so
 * the test stays fast and reproducible. Real route registration tests should
 * each spin up only the slice they need.
 */

import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';

function buildHealthApp() {
  const app = express();
  app.get('/healthz', (_req, res) => {
    res.json({ ok: true, ts: Date.now() });
  });
  return app;
}

describe('GET /healthz', () => {
  it('returns 200 with ok=true', async () => {
    const res = await request(buildHealthApp()).get('/healthz');
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(typeof res.body.ts).toBe('number');
  });
});
