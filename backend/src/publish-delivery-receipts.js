'use strict';

const { createHash } = require('node:crypto');

// Hash a canonical SQLite post row, not a client version, mutable queue
// detail, or an inference from wall-clock ordering. Including all persisted
// fields makes newly added fields fail closed for older receipts.
function deliveryRevisionDigest(post) {
  return createHash('sha256')
    .update('omnisocial-post-revision-v1\0')
    .update(JSON.stringify(Object.keys(post).sort().map(key => [key, post[key]])))
    .digest('hex');
}

// Bookkeeping may change while a provider responds. It does not send a new
// caption, alter the destination or calendar, or change repeats/follow-ups.
// Compare every other persisted field, including future columns by default.
const NON_DELIVERY_KEYS = new Set([
  'created_at', 'updated_at', 'sort_order', 'assignee_member_id', 'approved_by',
  'result_reach', 'result_saves', 'result_clicks',
]);

function sameDeliveryRevision(submitted, current) {
  const expected = Object.keys(submitted).filter(key => !NON_DELIVERY_KEYS.has(key));
  const actual = Object.keys(current).filter(key => !NON_DELIVERY_KEYS.has(key));
  return expected.length === actual.length && expected.every(key => Object.hasOwn(current, key) && submitted[key] === current[key]);
}

module.exports = { deliveryRevisionDigest, sameDeliveryRevision };
