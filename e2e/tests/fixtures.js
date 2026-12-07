// @ts-check
// Shared by every spec: a `page` fixture that fails the test on any
// Content-Security-Policy violation, request blocked by CORS or uncaught page
// error, plus helpers.
const { test: base, expect } = require('@playwright/test');

const API = 'http://localhost:7598';
const PASSWORD = 'Passw0rd!';

const CSP_VIOLATION = /Content[- ]Security[- ]Policy|Refused to (load|execute|apply|connect)/i;
// How each browser explains a response it hid from the page because of CORS
// (Chromium; Firefox; WebKit, as console errors and as the failed request's
// error text).
const CORS_BLOCKED =
  /blocked by CORS policy|Cross-Origin Request Blocked|not allowed by Access-Control-Allow-|Access-Control-Allow-Credentials|Preflight response is not successful/i;
// Firefox's wording for a cross-origin request that got no response at all
// (aborted, cancelled, connection refused): not a missing CORS header.
const NO_RESPONSE = /\(Reason: CORS request did not succeed\)/;

function isCorsBlock(text) {
  return CORS_BLOCKED.test(text) && !NO_RESPONSE.test(text);
}
// WebKit logs this for any failed fetch, as a JavaScript error, which
// Playwright reports as a page error (name and message split at the first
// colon, inside "http:"), although the page's own code catches the failure.
// Its most common cause is not CORS: a fetch the browser cancelled because
// the page navigated away (CI run 47806002982, and same-origin footer.html
// on 30 Nov). A real CORS failure also comes with one of the CORS_BLOCKED
// explanations above, and those are reported; this text alone is not.
const WEBKIT_FAILED_FETCH = /^Fetch API cannot load .* due to access control checks\.$/;

function isWebKitFailedFetch(error) {
  return WEBKIT_FAILED_FETCH.test(`${error.name}: ${error.message}`);
}

// Collects a page's problems from now on. `ignored` lists the WebKit
// failed-fetch messages, which the fixture records as annotations.
function watchPage(page) {
  const problems = [];
  const ignored = [];
  page.on('console', (msg) => {
    const text = msg.text();
    if (CSP_VIOLATION.test(text)) problems.push(`CSP: ${text}`);
    else if (msg.type() === 'error' && isCorsBlock(text)) problems.push(`CORS: ${text}`);
  });
  page.on('requestfailed', (request) => {
    const errorText = request.failure()?.errorText || '';
    if (isCorsBlock(errorText)) problems.push(`CORS: ${request.url()}: ${errorText}`);
  });
  page.on('pageerror', (error) => {
    if (isWebKitFailedFetch(error)) ignored.push((error.stack || '').split('\n')[0] || error.message);
    else problems.push(`page error: ${error.message}`);
  });
  return { problems, ignored };
}

const test = base.extend({
  page: async ({ page }, use, testInfo) => {
    const { problems, ignored } = watchPage(page);
    await use(page);
    for (const description of ignored) {
      testInfo.annotations.push({ type: 'WebKit failed fetch (not a CORS block)', description });
    }
    expect(problems, 'no CSP violations, CORS blocks or uncaught page errors').toEqual([]);
  },
});

let counter = 0;
async function registerUser(request) {
  counter += 1;
  const suffix = `${Date.now().toString(36)}${counter}`;
  const user = { username: `e2e${suffix}`, email: `e2e${suffix}@example.com`, password: PASSWORD };
  const res = await request.post(`${API}/api/v1/auth/register`, { data: user });
  expect(res.status()).toBe(201);
  return user;
}

async function logIn(page, { email, password }) {
  await page.goto('/login.html');
  await page.fill('#email', email);
  await page.fill('#password', password);
  await page.click('#login-form button[type="submit"]');
  await expect(page).toHaveURL(/\/account\.html$/);
  // Wait for the dashboard to finish loading: filling the topic-mastery list
  // is its last step, after GET /users/topic-mastery and /topics. A test that
  // navigates on while those are still running makes the browser cancel
  // them, and WebKit then logs "Fetch API cannot load ... due to access
  // control checks." as a JavaScript error, which Playwright reports as a
  // page error even though api.js catches the failure (CI run 47806002982:
  // rendering.spec.js went to /study.html 160 ms after the login).
  await expect(page.locator('#topic-mastery-list > *').first()).toBeAttached();
}

// The admin account created by start-backend.js.
const ADMIN = { username: 'e2eadmin', password: PASSWORD };

async function adminLogIn(page) {
  await page.goto('/admin_login.html');
  await page.fill('#admin-username', ADMIN.username);
  await page.fill('#admin-password', ADMIN.password);
  await page.click('#admin-login-form button[type="submit"]');
  await page.waitForURL(/\/admin_dashboard\.html$/);
}

module.exports = { test, expect, API, PASSWORD, ADMIN, registerUser, logIn, adminLogIn, watchPage, isWebKitFailedFetch, isCorsBlock };
