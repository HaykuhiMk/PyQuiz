// DIAGNOSTIC (CI), on only with JEST_OPEN_HANDLE_REPORT=1 (jest.config.js).
// When the run ends, prints what is still alive in this process: servers
// opened by tests (with the test that opened them, from
// openHandleTracker.js), sockets, child processes and other resource types,
// i.e. what can keep Jest from exiting. It never keeps the process alive
// itself (unref'd timer) and changes no test result.
const net = require('net');

const REGISTRY = Symbol.for('pyquiz.openServers');

function describeHandle(h) {
  const type = h && h.constructor ? h.constructor.name : typeof h;
  if (h instanceof net.Server) {
    const a = h.address();
    return `Server listening on ${a ? `${a.address}:${a.port}` : '(not listening)'}`;
  }
  if (h instanceof net.Socket) {
    if (h.remotePort) return `Socket ${h.localAddress}:${h.localPort} -> ${h.remoteAddress}:${h.remotePort}${h.destroyed ? ' (destroyed)' : ''}`;
    if (h.fd === 0 || h.fd === 1 || h.fd === 2) return null; // our own stdio
    return `Socket/pipe fd ${h.fd ?? '?'}${h.destroyed ? ' (destroyed)' : ''}`;
  }
  if (type === 'ChildProcess') return `ChildProcess pid ${h.pid}: ${(h.spawnargs || []).join(' ').slice(0, 160)}`;
  return type;
}

class OpenHandleReporter {
  onRunComplete() {
    // A moment for closes already under way, then report once.
    const timer = setTimeout(() => {
      const lines = ['', '=== open handle report (JEST_OPEN_HANDLE_REPORT) ==='];
      const servers = net[REGISTRY] ? [...net[REGISTRY].entries()] : [];
      lines.push(`servers opened by tests and still open: ${servers.length}`);
      for (const [server, info] of servers) {
        lines.push(`  - ${describeHandle(server)} (${server._connections ?? '?'} connection(s))`);
        lines.push(`    opened in ${info.testPath} > ${info.testName}`);
        info.frames.forEach((f) => lines.push(`      ${f}`));
      }
      const handles = (process._getActiveHandles ? process._getActiveHandles() : []).map(describeHandle).filter(Boolean);
      lines.push(`active handles (${handles.length}):`);
      handles.forEach((h) => lines.push(`  - ${h}`));
      if (process.getActiveResourcesInfo) {
        const counts = {};
        for (const r of process.getActiveResourcesInfo()) counts[r] = (counts[r] || 0) + 1;
        lines.push(`active resources: ${JSON.stringify(counts)}`);
      }
      lines.push('=== end of open handle report ===');
      process.stderr.write(`${lines.join('\n')}\n`);
    }, 1500);
    timer.unref();
  }
}

module.exports = OpenHandleReporter;
