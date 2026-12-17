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

module.exports = { deliveryRevisionDigest };
