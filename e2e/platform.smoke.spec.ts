import { test, expect } from '@playwright/test';

/**
 * Smoke test: the platform shell loads without crashing.
 *
 * Deeper "play a full game" coverage is intentionally minimal here — those
 * checks belong in dedicated specs once the game flow is stable. This spec
 * exists primarily to catch boot-time regressions (missing modules, broken
 * imports, runtime errors during initial render) in CI.
 */
test('platform-web boots and renders the root', async ({ page }) => {
  const consoleErrors: string[] = [];
  page.on('pageerror', (err) => consoleErrors.push(err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });

  await page.goto('/');

  // The app's root mount point is always present.
  await expect(page.locator('#root')).toBeVisible();

  // Wait briefly for first paint of any content under #root.
  await expect.poll(async () => (await page.locator('#root *').count()) > 0).toBe(true);

  // No uncaught runtime errors during initial boot.
  expect(consoleErrors, `console errors: ${consoleErrors.join(' | ')}`).toEqual([]);
});

test('life-theater route is reachable', async ({ page }) => {
  await page.goto('/life-theater');
  await expect(page.locator('#root')).toBeVisible();
});
