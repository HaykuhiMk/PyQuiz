// Runs a backend script (scripts/*.js) as a child process, the way the owner
// runs it, and resolves with its exit code and output.
//
// Asynchronous on purpose, never spawnSync: the memory server's mongod writes
// its log to a pipe that this (Jest's) process reads on its event loop.
// spawnSync blocks the event loop for the whole child run, so nobody drains
// the pipe; once it is full (64 KiB on Linux) mongod blocks on its next log
// line and stops answering, and the child hangs. One productionMigration
// --apply logs about 60 KB on MongoDB 7.0 and more on 8.0: CI hung in its
// step 10 (run 47409626650) until this was asynchronous.
const { spawn } = require('child_process');
const db = require('./db');

const DEFAULT_TIMEOUT_MS = 60000;

// The scripts take the database only from --uri; these make sure a stray
// .env value is never used instead.
const SAFE_ENV = { MONGODB_URI: 'mongodb://127.0.0.1:1/must-not-be-used', MONGO_URI: '' };

/**
 * @param {string} script   absolute path of the script
 * @param {string[]} args   its command-line arguments
 * @param {{ input?: string, env?: object, timeoutMs?: number }} [options]
 *   input: typed on stdin (e.g. the database name for --apply)
 * @returns {Promise<{ code: number|null, signal: string|null, ms: number,
 *   timedOut: boolean, mongodBytes: number|null, out: string, stdout: string,
 *   stderr: string, diagnostics: string }>}
 *   out is stdout followed by stderr; diagnostics describes how the child
 *   ended (for failure messages); mongodBytes is what the memory server's
 *   mongod wrote to its log pipe meanwhile (null without a memory server).
 */
function runScript(script, args, { input = '', env = {}, timeoutMs = DEFAULT_TIMEOUT_MS } = {}) {
  const started = Date.now();
  const mongodLog = db.countMongodOutput();
  const child = spawn(process.execPath, [script, ...args], { env: { ...process.env, ...SAFE_ENV, ...env } });
  let stdout = '';
  let stderr = '';
  child.stdout.setEncoding('utf8').on('data', (d) => (stdout += d));
  child.stderr.setEncoding('utf8').on('data', (d) => (stderr += d));
  child.stdin.on('error', () => {}); // the script may exit before reading it
  child.stdin.end(input);
  // On the time limit: SIGTERM, then SIGKILL 5 s later if it is still
  // there, so the promise always settles and no child outlives its test.
  let timedOut = false;
  let killTimer = null;
  const timer = setTimeout(() => {
    timedOut = true;
    child.kill('SIGTERM');
    killTimer = setTimeout(() => child.kill('SIGKILL'), 5000);
  }, timeoutMs);
  return new Promise((resolve) => {
    child.on('close', (code, signal) => {
      clearTimeout(timer);
      clearTimeout(killTimer);
      const ms = Date.now() - started;
      const mongodBytes = mongodLog.stop();
      const diagnostics = [
        `--- child: exit status ${code}, signal ${signal}, ${ms} ms (timeout ${timeoutMs} ms)` +
          `${timedOut ? ' -- KILLED on timeout, output cut short' : ''}` +
          `; mongod wrote ${mongodBytes === null ? 'n/a (no memory server)' : `${mongodBytes} bytes`} to its log pipe meanwhile`,
        `--- child stderr:\n${stderr || '(empty)'}`,
      ].join('\n');
      resolve({ code, signal, ms, timedOut, mongodBytes, out: `${stdout}${stderr}`, stdout, stderr, diagnostics });
    });
  });
}

module.exports = { runScript, DEFAULT_TIMEOUT_MS };
