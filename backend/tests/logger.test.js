// config/logger.js: no pino-pretty transport (a worker thread) under
// NODE_ENV=test. Its MessagePort kept Jest from exiting on CI after every
// test had passed; development and production are unchanged.
const path = require('path');
const { spawn } = require('child_process');
const { loggerOptions } = require('../config/logger');

const LOGGER = path.join(__dirname, '..', 'config', 'logger.js');

describe('loggerOptions', () => {
  it('has no transport under NODE_ENV=test: plain stdout, no worker thread', () => {
    expect(loggerOptions({ NODE_ENV: 'test' }).transport).toBeUndefined();
  });

  it('keeps pino-pretty in development (NODE_ENV unset or development)', () => {
    for (const env of [{}, { NODE_ENV: 'development' }]) {
      expect(loggerOptions(env).transport).toEqual({ target: 'pino-pretty', options: { colorize: true } });
    }
  });

  it('keeps plain JSON on stdout in production', () => {
    expect(loggerOptions({ NODE_ENV: 'production' }).transport).toBeUndefined();
  });

  it('keeps the level and the redaction', () => {
    expect(loggerOptions({ NODE_ENV: 'test', LOG_LEVEL: 'warn' }).level).toBe('warn');
    expect(loggerOptions({ NODE_ENV: 'test' }).redact.paths).toContain('req.headers.cookie');
  });
});

// The real logger in its own process, as Jest loads it: after logging, no
// MessagePort is left, and the process exits by itself.
it('under NODE_ENV=test the loaded logger leaves no MessagePort and the process exits', async () => {
  const code = `
    const logger = require(${JSON.stringify(LOGGER)});
    logger.info('hello');
    setImmediate(() => {
      const resources = process.getActiveResourcesInfo();
      process.stderr.write('RESOURCES ' + JSON.stringify(resources) + '\\n');
    });
  `;
  const child = spawn(process.execPath, ['-e', code], { env: { PATH: process.env.PATH, NODE_ENV: 'test' } });
  let stdout = '';
  let stderr = '';
  child.stdout.on('data', (d) => (stdout += d));
  child.stderr.on('data', (d) => (stderr += d));
  const timer = setTimeout(() => child.kill('SIGKILL'), 10000);
  const exitCode = await new Promise((resolve) => child.on('close', resolve));
  clearTimeout(timer);

  expect(exitCode).toBe(0); // SIGKILL after 10 s would give null
  expect(JSON.parse(stdout.trim()).msg).toBe('hello'); // a plain JSON line, not pretty-printed
  expect(stderr).toMatch(/^RESOURCES /m);
  expect(stderr).not.toMatch(/MessagePort/);
}, 15000);
