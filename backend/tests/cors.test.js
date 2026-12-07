// Login and GET /me return the CSRF token in the response body (Phase 4,
// for the cross-host frontend), so that body must never be readable by a
// page on any other origin. The browser enforces that only through CORS:
// these tests pin that the API reflects only allow-listed origins, never an
// arbitrary Origin header, never "*" (which with credentials would be the
// dangerous combination), and never a sibling subdomain.
process.env.SKIP_DB_CONNECT = 'true';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret';
process.env.CLIENT_URI = 'https://pyquiz.picsartacademy.am';

const request = require('supertest');
const app = require('../app');

const DISALLOWED_ORIGINS = [
  'https://evil.example',
  'https://evil.picsartacademy.am', // sibling subdomain
  'https://pyquiz.picsartacademy.am.evil.example', // suffix trick
  'http://pyquiz.picsartacademy.am', // right host, wrong scheme
  'null', // sandboxed iframe / file:// origin
];

describe('CORS allow-list', () => {
  it.each(DISALLOWED_ORIGINS)('does not grant %s read access to /auth/me', async (origin) => {
    const res = await request(app).get('/api/v1/auth/me').set('Origin', origin);

    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });

  it.each(DISALLOWED_ORIGINS)('rejects a credentialed preflight from %s', async (origin) => {
    const res = await request(app)
      .options('/api/v1/auth/login')
      .set('Origin', origin)
      .set('Access-Control-Request-Method', 'POST')
      .set('Access-Control-Request-Headers', 'content-type,x-csrf-token');

    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('never answers with a wildcard origin', async () => {
    const res = await request(app).get('/api/v1/auth/me').set('Origin', 'https://evil.example');
    expect(res.headers['access-control-allow-origin']).not.toBe('*');
  });

  it('reflects the configured frontend origin, with credentials, and varies on Origin', async () => {
    const res = await request(app).get('/api/v1/auth/me').set('Origin', 'https://pyquiz.picsartacademy.am');

    expect(res.headers['access-control-allow-origin']).toBe('https://pyquiz.picsartacademy.am');
    expect(res.headers['access-control-allow-credentials']).toBe('true');
    expect(res.headers.vary).toMatch(/Origin/);
  });
});

// The browser hides any response without these headers from the page, so the
// frontend could not show a 429's or an error's message (Safari reports it as
// "Fetch API cannot load ... due to access control checks."). cors() runs
// before the auth middleware, the rate limiters, the routes and the central
// error handler, so every error answer carries them too; these tests keep it
// that way if the middleware order changes.
describe('CORS headers on error responses', () => {
  const ORIGIN = 'https://pyquiz.picsartacademy.am';
  const expectCors = (res, status) => {
    expect(res.statusCode).toBe(status);
    expect(res.headers['access-control-allow-origin']).toBe(ORIGIN);
    expect(res.headers['access-control-allow-credentials']).toBe('true');
  };

  it('401 from the auth middleware', async () => {
    expectCors(await request(app).get('/api/v1/users/topic-mastery').set('Origin', ORIGIN), 401);
  });

  it('404 from the not-found handler', async () => {
    expectCors(await request(app).get('/api/v1/no-such-route').set('Origin', ORIGIN), 404);
  });

  it('400 from the error handler (malformed JSON body)', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .set('Origin', ORIGIN)
      .set('Content-Type', 'application/json')
      .send('{not json');
    expectCors(res, 400);
  });

  it('a credentialed preflight for an authenticated GET', async () => {
    const res = await request(app)
      .options('/api/v1/users/topic-mastery')
      .set('Origin', ORIGIN)
      .set('Access-Control-Request-Method', 'GET')
      .set('Access-Control-Request-Headers', 'content-type');
    expectCors(res, 204);
  });

  it('429 from a rate limiter', async () => {
    let res;
    for (let i = 0; i < 50 && res?.statusCode !== 429; i += 1) {
      res = await request(app).post('/api/v1/auth/login').set('Origin', ORIGIN).send({});
    }
    expectCors(res, 429);
  });
});

describe('CORS origins by environment', () => {
  const { allowedOrigins } = require('../config/corsOrigins');
  const ENV = { CLIENT_URI: 'https://pyquiz.picsartacademy.am', API_URI: 'https://api-pyquiz.picsartacademy.am' };

  it('in production allows only the CLIENT_URI origin', () => {
    expect(allowedOrigins({ ...ENV, NODE_ENV: 'production' })).toEqual(['https://pyquiz.picsartacademy.am']);
  });

  it('outside production also allows the localhost dev servers and API_URI', () => {
    expect(allowedOrigins({ ...ENV, NODE_ENV: 'development' })).toEqual([
      'http://localhost:3000',
      'http://localhost:3001',
      'https://pyquiz.picsartacademy.am',
      'https://api-pyquiz.picsartacademy.am',
    ]);
  });

  describe('the production app', () => {
    const ORIGINAL = { NODE_ENV: process.env.NODE_ENV, API_URI: process.env.API_URI };
    let prodApp;
    beforeAll(() => {
      jest.resetModules();
      Object.assign(process.env, { NODE_ENV: 'production', API_URI: ENV.API_URI });
      prodApp = require('../app');
    });
    afterAll(() => {
      for (const [key, value] of Object.entries(ORIGINAL)) {
        if (value === undefined) delete process.env[key];
        else process.env[key] = value;
      }
    });

    it.each(['http://localhost:3000', 'http://localhost:3001', ENV.API_URI])('does not grant %s read access', async (origin) => {
      const res = await request(prodApp).get('/api/v1/auth/me').set('Origin', origin);
      expect(res.headers['access-control-allow-origin']).toBeUndefined();
    });

    it('grants the CLIENT_URI origin, with credentials', async () => {
      const res = await request(prodApp).get('/api/v1/auth/me').set('Origin', ENV.CLIENT_URI);
      expect(res.headers['access-control-allow-origin']).toBe(ENV.CLIENT_URI);
      expect(res.headers['access-control-allow-credentials']).toBe('true');
    });
  });

  it('the development app still grants the localhost dev server', async () => {
    const res = await request(app).get('/api/v1/auth/me').set('Origin', 'http://localhost:3000');
    expect(res.headers['access-control-allow-origin']).toBe('http://localhost:3000');
  });
});
