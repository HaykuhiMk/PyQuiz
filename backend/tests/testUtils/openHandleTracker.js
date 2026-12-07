// DIAGNOSTIC (CI), on only with JEST_OPEN_HANDLE_REPORT=1 (jest.config.js).
// Loaded before every test file: records every net/http server a test starts
// listening (supertest's request(app) does, on a random port) with the test
// file, test name and call site, until it closes. openHandleReporter.js
// prints the ones still open when the run ends, to find what keeps Jest from
// exiting. Core modules are shared across test files, so the registry lives
// on the real `net` module and the patch is applied once.
const net = require('net');
const path = require('path');

const REGISTRY = Symbol.for('pyquiz.openServers');
const CURRENT_STATE = Symbol.for('pyquiz.currentTestState');
// Runs again for every test file (each has its own context and `expect`):
// the patched listen() asks the current file's expect for the test name.
net[CURRENT_STATE] = () => (typeof expect === 'function' && expect.getState ? expect.getState() : {});
if (!net[REGISTRY]) {
  net[REGISTRY] = new Map();
  const originalListen = net.Server.prototype.listen;
  net.Server.prototype.listen = function listen(...args) {
    const state = net[CURRENT_STATE] ? net[CURRENT_STATE]() : {};
    const frames = (new Error().stack || '')
      .split('\n')
      .slice(2)
      .filter((l) => !l.includes('node_modules') && !l.includes('node:'))
      .slice(0, 4)
      .map((l) => l.trim());
    net[REGISTRY].set(this, {
      testPath: state.testPath ? path.relative(process.cwd(), state.testPath) : '(unknown file)',
      testName: state.currentTestName || '(outside a test: hook or module scope)',
      frames,
    });
    this.once('close', () => net[REGISTRY].delete(this));
    return originalListen.apply(this, args);
  };
}
