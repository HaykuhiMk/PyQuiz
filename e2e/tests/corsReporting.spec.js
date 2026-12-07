// @ts-check
// The page fixture (fixtures.js) must still fail a test when the browser
// hides an API response because of CORS, in every browser, while WebKit's
// "Fetch API cannot load ... due to access control checks." page error on
// its own (most often a fetch cancelled by a navigation), and Firefox's
// "CORS request did not succeed" (no response at all), do not.
const { test, expect, watchPage, isWebKitFailedFetch, isCorsBlock } = require('./fixtures');
const { test: plainTest } = require('@playwright/test');

// plainTest: the page fixture would rightly fail this test on the CORS block
// it provokes; it watches the page with the same collector instead.
plainTest('a response the browser blocks for CORS is reported', async ({ page }) => {
  await page.goto('/about.html');
  await page.waitForLoadState('load');
  const { problems } = watchPage(page);
  // Playwright adds CORS headers to a fulfilled response that has none, so
  // the block comes from a wrong allowed origin.
  await page.route('**/api/v1/topics', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      headers: { 'Access-Control-Allow-Origin': 'http://wrong.example', 'Access-Control-Allow-Credentials': 'true' },
      body: '{"data":[]}',
    })
  );
  const outcome = await page.evaluate(async () => {
    const { api } = await import('/js/api.js');
    return api.getTopicTaxonomy().then(
      () => 'resolved',
      (error) => `rejected: ${error.message}`
    );
  });
  expect(outcome).toBe("rejected: Couldn't reach PyQuiz. Check your connection and try again.");
  await expect.poll(() => problems.filter((problem) => problem.startsWith('CORS: ')).length).toBeGreaterThan(0);
});

test("WebKit's failed-fetch page error alone is not a problem; other page errors are", () => {
  // Shaped as Playwright reported it in CI run 47806002982 (WebKit).
  const cancelled = new Error('/localhost:7598/api/v1/users/topic-mastery due to access control checks.');
  cancelled.name = 'Fetch API cannot load http';
  expect(isWebKitFailedFetch(cancelled)).toBe(true);

  const sameOrigin = new Error('/localhost:3998/footer.html due to access control checks.');
  sameOrigin.name = 'Fetch API cannot load http';
  expect(isWebKitFailedFetch(sameOrigin)).toBe(true);

  expect(isWebKitFailedFetch(new TypeError("Cannot read properties of undefined (reading 'map')"))).toBe(false);
  const other = new Error('/localhost:7598/api/v1/topics was cancelled.');
  other.name = 'Fetch API cannot load http';
  expect(isWebKitFailedFetch(other)).toBe(false);
});

test('a request that got no response is not a CORS block; a header mismatch is', () => {
  // Firefox, for a request aborted before any response (CI run 47813278343).
  expect(
    isCorsBlock(
      '[JavaScript Error: "Cross-Origin Request Blocked: The Same Origin Policy disallows reading the remote resource at http://localhost:7598/api/v1/topics. (Reason: CORS request did not succeed). Status code: (null)."]'
    )
  ).toBe(false);
  // WebKit and Chromium, for a response with the wrong allowed origin.
  expect(isCorsBlock('Origin http://localhost:3998 is not allowed by Access-Control-Allow-Origin. Status code: 200')).toBe(true);
  expect(
    isCorsBlock(
      "Access to fetch at 'http://localhost:7598/api/v1/topics' from origin 'http://localhost:3998' has been blocked by CORS policy: The 'Access-Control-Allow-Origin' header has a value 'http://wrong.example' that is not equal to the supplied origin."
    )
  ).toBe(true);
  expect(isCorsBlock('Failed to load resource: net::ERR_FAILED')).toBe(false);
});
