(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.OmniPostMedia = factory();
})(typeof globalThis === 'object' ? globalThis : this, function () {
  'use strict';
  const issue = 'A Reel or Short needs a video. Attach a supported video file or paste a direct MP4, MOV, M4V or WebM link before marking it Ready.';
  function readinessIssue(post, { local = false } = {}) {
    if (post.post_type !== 'reel') return '';
    const media = String(post.media || '').trim();
    if (local && /^data:video\/(?:mp4|webm|quicktime|x-m4v);base64,[a-z\d+/]+=*$/i.test(media)) return '';
    try {
      const url = new URL(media);
      if (['https:', 'http:'].includes(url.protocol) && !url.username && !url.password &&
          /\.(?:mp4|mov|m4v|webm)$/i.test(url.pathname)) return '';
    } catch {}
    return local ? issue : 'A Reel or Short needs a direct MP4, MOV, M4V or WebM link before it can be marked Ready on the server.';
  }
  function automatedDeliveryIssue(post) {
    if (post.team_video_asset_id) return 'Private Team Studio videos are available only on their draft.';
    // The legacy delivery payload contains one media link only. Until a
    // provider is verified with an authorized ordered manifest, fail closed.
    if (String(post.post_type || '').trim().toLowerCase() === 'carousel') {
      return 'Automatic carousel publishing is not available. Publish manually from the original files, with all slides in order.';
    }
    return readinessIssue(post);
  }
  return { readinessIssue, automatedDeliveryIssue };
});
