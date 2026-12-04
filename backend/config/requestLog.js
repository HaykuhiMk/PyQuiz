const { redactUrl } = require('./logger');

// pino-http options for the request log. Besides the standard request
// fields, each line carries `ip`: Express's req.ip, the client address as
// resolved through TRUST_PROXY (config/trustProxy.js). Behind nginx,
// `remoteAddress` is always the proxy's own connection (127.0.0.1); `ip` is
// the visitor (docs/DEPLOY_RUNBOOK.md, section 9).
function requestLogOptions(logger) {
  return {
    logger,
    serializers: {
      req: (req) => ({ ...req, url: redactUrl(req.url), ip: req.raw.ip }),
    },
  };
}

module.exports = { requestLogOptions };
