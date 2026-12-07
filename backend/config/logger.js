const pino = require('pino');

// Credentials never reach the logs: the auth cookie (JWT), the admin
// bearer token, the CSRF token and the cookies set on login.
const redact = {
  paths: [
    'req.headers.cookie',
    'req.headers.authorization',
    'req.headers["x-csrf-token"]',
    'res.headers["set-cookie"]',
  ],
  censor: '[redacted]',
};

// Development: pretty-printed by pino-pretty, which pino runs in a worker
// thread. Production: plain JSON lines on stdout. Tests (NODE_ENV=test, set
// by Jest): plain stdout too, no worker thread: its MessagePort kept Jest
// from exiting after every test had passed (CI, Node 22.22.0).
function loggerOptions(env = process.env) {
  const pretty = env.NODE_ENV !== 'production' && env.NODE_ENV !== 'test';
  return {
    level: env.LOG_LEVEL || 'info',
    redact,
    transport: pretty
      ? {
          target: 'pino-pretty',
          options: { colorize: true },
        }
      : undefined,
  };
}

const logger = pino(loggerOptions());

// Password-reset keys travel in the URL path; keep them out of logged URLs.
function redactUrl(url = '') {
  return url.replace(/(\/reset-password\/)[^/?#]+/, '$1[redacted]');
}

module.exports = logger;
module.exports.redactUrl = redactUrl;
module.exports.redact = redact;
module.exports.loggerOptions = loggerOptions;
