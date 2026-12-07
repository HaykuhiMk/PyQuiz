// @ts-check
// Smooth scrolling follows the user's motion preference, like the other
// animations: on by default, off for "reduce motion". The suite itself runs
// with reduced motion (playwright.config.js), so this test sets each
// preference explicitly.
const { test, expect } = require('./fixtures');

const scrollBehavior = (page) => page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior);

test('smooth scrolling only without a reduced-motion preference', async ({ page }) => {
  await page.goto('/contact.html');

  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect(await scrollBehavior(page)).toBe('auto');

  await page.emulateMedia({ reducedMotion: 'no-preference' });
  expect(await scrollBehavior(page)).toBe('smooth');
});

test('the suite runs with reduced motion', async ({ page }) => {
  await page.goto('/contact.html');
  expect(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)).toBe(true);
  expect(await scrollBehavior(page)).toBe('auto');
});
