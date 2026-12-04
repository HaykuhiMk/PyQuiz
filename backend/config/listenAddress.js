const { z } = require('zod');

// Where the server listens. PORT as before. HOST is optional: unset (or
// empty) keeps Node's default of every interface; production behind nginx
// sets HOST=127.0.0.1 so the app is reachable only through the proxy
// (docs/DEPLOY_RUNBOOK.md, section 9). A host name or an IP address, no
// scheme, port or spaces.
const hostSchema = z
  .string()
  .trim()
  .regex(/^[A-Za-z0-9.:_[\]-]+$/, 'HOST must be a host name or an IP address, e.g. 127.0.0.1');

function listenAddress(env = process.env, defaultPort = 3001) {
  const rawHost = (env.HOST || '').trim();
  const host = rawHost ? hostSchema.parse(rawHost) : undefined;
  return { port: env.PORT || defaultPort, host };
}

// app.listen() with the HOST argument only when one is set, so an unset
// HOST behaves exactly as before.
function listen(app, { port, host }, onListening) {
  return host === undefined ? app.listen(port, onListening) : app.listen(port, host, onListening);
}

module.exports = { listenAddress, listen };
