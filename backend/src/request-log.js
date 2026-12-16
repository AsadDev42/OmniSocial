// General API logs contain only server-side routing and diagnostic metadata.
function registeredRoute(req) {
  const template = req.route?.path;
  return typeof template === 'string' && template ? template : '(no route)';
}

function requestLogger(write = console.log) {
  let reqSeq = 0;
  return (req, res, next) => {
    req.id = `req-${Date.now().toString(36)}-${++reqSeq}`;
    res.set('X-Request-Id', req.id);
    const started = Date.now();
    res.on('finish', () => {
      if (process.env.OMNI_QUIET_LOG !== '1') {
        // Express assigns route as the request reaches a registered handler.
        // Never fall back to the received path if no handler was reached.
        write(`[api] ${req.id} ${req.method} ${registeredRoute(req)} ${res.statusCode} ${Date.now() - started}ms`);
      }
    });
    next();
  };
}

function logUnexpectedRequest(req, write = console.error) {
  write(`[api-error] ${req.id} ${req.method} ${registeredRoute(req)} 500 Unexpected server error`);
}

module.exports = { requestLogger, logUnexpectedRequest };
