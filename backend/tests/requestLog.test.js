// The request log carries the client IP (req.ip, resolved through
// TRUST_PROXY), so the deployment check in docs/DEPLOY_RUNBOOK.md 9.5 can read
// it directly: behind nginx, remoteAddress is always 127.0.0.1.
const express = require('express');
const pino = require('pino');
const pinoHttp = require('pino-http');
const request = require('supertest');
const { requestLogOptions } = require('../config/requestLog');
const { configureTrustProxy } = require('../config/trustProxy');

function appWithCapturedLog() {
  const lines = [];
  const logger = pino({}, { write: (line) => lines.push(JSON.parse(line)) });
  const app = express();
  configureTrustProxy(app);
  app.use(pinoHttp(requestLogOptions(logger)));
  app.get('/ping', (req, res) => res.json({ ok: true }));
  app.get('/api/v1/auth/reset-password/:key', (req, res) => res.json({ ok: true }));
  return { app, lines };
}

const requestLine = (lines) => lines.find((line) => line.msg === 'request completed');

describe('request log client IP', () => {
  const originalTrustProxy = process.env.TRUST_PROXY;
  afterEach(() => {
    if (originalTrustProxy === undefined) delete process.env.TRUST_PROXY;
    else process.env.TRUST_PROXY = originalTrustProxy;
  });

  it('logs the forwarded client address as req.ip with TRUST_PROXY=1 (nginx)', async () => {
    process.env.TRUST_PROXY = '1';
    const { app, lines } = appWithCapturedLog();

    // As nginx sends it: whatever the client claimed, then the address nginx saw.
    await request(app).get('/ping').set('X-Forwarded-For', '198.51.100.9, 203.0.113.7').expect(200);

    const { req } = requestLine(lines);
    expect(req.ip).toBe('203.0.113.7');
    expect(req.remoteAddress).toMatch(/127\.0\.0\.1$/);
  });

  it('logs the connection address when no proxy is trusted (and ignores the header)', async () => {
    delete process.env.TRUST_PROXY;
    const { app, lines } = appWithCapturedLog();

    await request(app).get('/ping').set('X-Forwarded-For', '203.0.113.7').expect(200);

    const { req } = requestLine(lines);
    expect(req.ip).toMatch(/127\.0\.0\.1$/);
    expect(req.ip).toBe(req.remoteAddress);
  });

  it('still redacts password-reset keys in logged URLs', async () => {
    const { app, lines } = appWithCapturedLog();

    await request(app).get('/api/v1/auth/reset-password/secret-key-123').expect(200);

    expect(requestLine(lines).req.url).toBe('/api/v1/auth/reset-password/[redacted]');
  });
});
