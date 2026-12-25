'use strict';

// Codes that mean there was never a connection, so nothing was sent and trying again is safe.
const NEVER_SENT = new Set(['ECONNREFUSED', 'ENOTFOUND', 'EAI_AGAIN', 'UND_ERR_CONNECT_TIMEOUT']);
const codeOf = (err) => (err && ((err.cause && err.cause.code) || err.code)) || '';

const neverSent = (err) => NEVER_SENT.has(codeOf(err));

// The connection broke after it was made: the platform may have done the work already.
function maybeSent(err) {
  if (!err || neverSent(err)) return false;
  return err.name === 'AbortError' || err.name === 'TimeoutError' || Boolean(codeOf(err))
    || /fetch failed|terminated|socket hang up|network/i.test(String(err.message || ''));
}

// After a server error the platform may still have done the work.
const unclearStatus = (status) => status >= 500 || status === 408;

module.exports = { neverSent, maybeSent, unclearStatus };
