'use strict';

const { createHash } = require('node:crypto');

// Comment to DM starts after the post is live. It is never part of what is sent,
// so editing it must not make a finished delivery look unverified.
const NOT_SENT = 'comment_dm';
// The same for the link of the live post.
const LIVE_LINK = 'live_url';
// A post without files of the media library reads the same as before that field existed.
const says = (post, key) => key !== NOT_SENT && key !== LIVE_LINK && !(key === 'media_files' && post[key] === null);

// Hash a canonical SQLite post row, not a client version, mutable queue
// detail, or an inference from wall-clock ordering. Including all persisted
// fields makes newly added fields fail closed for older receipts.
function deliveryRevisionDigest(post) {
  return createHash('sha256')
    .update('omnisocial-post-revision-v1\0')
    .update(JSON.stringify(Object.keys(post).filter(key => says(post, key)).sort().map(key => [key, post[key]])))
    .digest('hex');
}

// Bookkeeping may change while a provider responds. It does not send a new
// caption, alter the destination or calendar, or change repeats/follow-ups.
// Compare every other persisted field, including future columns by default.
const NON_DELIVERY_KEYS = new Set([
  'created_at', 'updated_at', 'sort_order', 'assignee_member_id', 'approved_by',
  'result_reach', 'result_saves', 'result_clicks', NOT_SENT, LIVE_LINK,
]);

function sameDeliveryRevision(submitted, current) {
  const expected = Object.keys(submitted).filter(key => !NON_DELIVERY_KEYS.has(key));
  const actual = Object.keys(current).filter(key => !NON_DELIVERY_KEYS.has(key));
  return expected.length === actual.length && expected.every(key => Object.hasOwn(current, key) && submitted[key] === current[key]);
}

// The same rule as one value: two rows with the same value would send the same post.
function contentRevision(post) {
  return createHash('sha256').update('omnisocial-post-content-v1\0')
    .update(JSON.stringify(Object.keys(post).filter(key => !NON_DELIVERY_KEYS.has(key)).sort().map(key => [key, post[key]])))
    .digest('hex');
}

module.exports = { deliveryRevisionDigest, sameDeliveryRevision, contentRevision };
