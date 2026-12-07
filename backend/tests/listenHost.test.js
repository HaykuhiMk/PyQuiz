// HOST: the optional listen address of both apps (docs/DEPLOY_RUNBOOK.md,
// section 9: production sets HOST=127.0.0.1 behind nginx). Unset must keep
// the old behaviour, every interface. The apps are started as real
// processes, as pm2 starts them, from a folder without a .env file.
const path = require('path');
const http = require('http');
const { spawn } = require('child_process');
const { listenAddress } = require('../config/listenAddress');

const BACKEND_APP = path.join(__dirname, '..', 'app.js');
const FRONTEND_APP = path.join(__dirname, '..', '..', 'frontend', 'app.js');
const NO_ENV_FILE_DIR = path.join(__dirname, 'fixtures');
const START_TIMEOUT_MS = 30000;

// Every app process this file starts, until it has exited: afterAll kills
// and awaits whatever is left (e.g. one that timed out while starting, or a
// test that failed before its afterEach could stop it), so no process or pipe
// keeps Jest from exiting.
const running = new Set();

// Starts `node <script>` and resolves with the address it reports in its
// "Server running on <address>:<port>" line.
function startApp(script, env) {
  const child = spawn(process.execPath, [script], {
    cwd: NO_ENV_FILE_DIR,
    env: { PATH: process.env.PATH, ...env },
  });
  running.add(child);
  child.once('exit', () => running.delete(child));
  return new Promise((resolve, reject) => {
    let output = '';
    const timer = setTimeout(() => {
      child.kill();
      reject(new Error(`no "Server running" line within ${START_TIMEOUT_MS} ms:\n${output}`));
    }, START_TIMEOUT_MS);
    const onData = (chunk) => {
      output += chunk;
      const match = output.match(/Server running on (\S+):(\d+)/);
      if (match) {
        clearTimeout(timer);
        resolve({ child, address: match[1], port: Number(match[2]) });
      }
    };
    child.stdout.on('data', onData);
    child.stderr.on('data', onData);
    child.on('exit', (code) => {
      clearTimeout(timer);
      reject(new Error(`exited with ${code} before listening:\n${output}`));
    });
  });
}

function stop(child) {
  return new Promise((resolve) => {
    if (child.exitCode !== null || child.signalCode !== null) {
      running.delete(child);
      return resolve();
    }
    child.removeAllListeners('exit');
    child.on('exit', () => {
      running.delete(child);
      resolve();
    });
    child.kill('SIGKILL');
  });
}

afterAll(async () => {
  await Promise.all([...running].map(stop));
});

function getStatus(port, urlPath) {
  return new Promise((resolve, reject) => {
    http.get({ host: '127.0.0.1', port, path: urlPath }, (res) => {
      res.resume();
      resolve(res.statusCode);
    }).on('error', reject);
  });
}

const BACKEND_ENV = { NODE_ENV: 'test', SKIP_DB_CONNECT: 'true', PORT: '0', LOG_LEVEL: 'info' };
const FRONTEND_ENV = { NODE_ENV: 'test', PORT: '0' };
const ALL_INTERFACES = ['::', '0.0.0.0'];

describe('listenAddress (backend HOST/PORT)', () => {
  it('keeps every interface when HOST is unset or empty', () => {
    expect(listenAddress({ PORT: '7498' })).toEqual({ port: '7498', host: undefined });
    expect(listenAddress({ PORT: '7498', HOST: '' })).toEqual({ port: '7498', host: undefined });
    expect(listenAddress({ HOST: '   ' }, 3001)).toEqual({ port: 3001, host: undefined });
  });

  it('passes a host name or IP address through, trimmed', () => {
    expect(listenAddress({ HOST: ' 127.0.0.1 ', PORT: '7498' })).toEqual({ port: '7498', host: '127.0.0.1' });
    expect(listenAddress({ HOST: 'localhost' }).host).toBe('localhost');
    expect(listenAddress({ HOST: '::1' }).host).toBe('::1');
  });

  it('refuses a value that is not a host (a URL, a port, spaces)', () => {
    for (const bad of ['http://127.0.0.1', '127.0.0.1/24', 'local host']) {
      expect(() => listenAddress({ HOST: bad })).toThrow(/HOST must be a host name or an IP address/);
    }
  });
});

describe.each([
  ['backend', BACKEND_APP, BACKEND_ENV, '/healthz'],
  ['frontend', FRONTEND_APP, FRONTEND_ENV, '/'],
])('%s app', (name, script, env, probePath) => {
  let started;
  afterEach(async () => {
    if (started) await stop(started.child);
    started = undefined;
  });

  it(
    'listens only on 127.0.0.1 with HOST=127.0.0.1',
    async () => {
      started = await startApp(script, { ...env, HOST: '127.0.0.1' });
      expect(started.address).toBe('127.0.0.1');
      expect(await getStatus(started.port, probePath)).toBe(200);
    },
    START_TIMEOUT_MS + 5000
  );

  it(
    'listens on every interface without HOST, as before',
    async () => {
      started = await startApp(script, env);
      expect(ALL_INTERFACES).toContain(started.address);
      expect(await getStatus(started.port, probePath)).toBe(200);
    },
    START_TIMEOUT_MS + 5000
  );

  it(
    'refuses to start with an invalid HOST',
    async () => {
      await expect(startApp(script, { ...env, HOST: 'http://127.0.0.1' })).rejects.toThrow(
        /HOST must be a host name or an IP address/
      );
    },
    START_TIMEOUT_MS + 5000
  );
});
