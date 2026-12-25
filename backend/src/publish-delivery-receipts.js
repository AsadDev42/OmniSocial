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

// NULL, '' and 0 all mean "not set". A sync or an older row may write one for the other; that is no edit.
const value = (v) => (v === null || v === undefined || v === '' || v === 0 ? null : v);

function sameDeliveryRevision(submitted, current) {
  const expected = Object.keys(submitted).filter(key => !NON_DELIVERY_KEYS.has(key));
  const actual = Object.keys(current).filter(key => !NON_DELIVERY_KEYS.has(key));
  return expected.length === actual.length && expected.every(key => Object.hasOwn(current, key) && value(submitted[key]) === value(current[key]));
}

// The same rule as one value: two rows with the same value would send the same post.
const contentDigest = (post, version, read) => createHash('sha256').update(`omnisocial-post-content-${version}\0`)
  .update(JSON.stringify(Object.keys(post).filter(key => !NON_DELIVERY_KEYS.has(key)).sort().map(key => [key, read(post[key])])))
  .digest('hex');
const contentRevision = (post) => contentDigest(post, 'v2', value);
// Runs that started before v2 keep their old value, or the update itself would look like an edit.
const isContentRevision = (saved, post) => saved === contentRevision(post) || saved === contentDigest(post, 'v1', v => v);

// A receipt says what was handed over. Bookkeeping after that, such as a sync, is no edit. Older receipts keep the old value.
const receiptMatches = (saved, post) => Boolean(saved) && (isContentRevision(saved, post) || saved === deliveryRevisionDigest(post));

module.exports = { receiptMatches, deliveryRevisionDigest, sameDeliveryRevision, contentRevision, isContentRevision };
