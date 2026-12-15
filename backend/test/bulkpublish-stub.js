// Synthetic provider replies for scheduler tests. Named positive fixtures
// describe exact test identities. Missing/mismatched identities are tested
// separately and must never be inferred from a single same-platform channel.
const PLATFORM_KEYS = ['instagram', 'facebook', 'linkedin', 'youtube',
  'tiktok', 'x', 'threads', 'pinterest', 'snapchat', 'telegram',
  'discord', 'gmb', 'bluesky', 'mastodon', 'tumblr'];
const CHANNELS = [
  ...PLATFORM_KEYS.map((platform, i) => ({
    channelId: 100 + i, platform,
    ...(platform === 'instagram' ? { handle: '@pixel_2tech' }
      : platform === 'tiktok' ? { handle: '@edit20' } : {}),
  })),
  { channelId: 151, platform: 'instagram', handle: '@x' },
  { channelId: 152, platform: 'instagram', handle: '@pixel' },
];

function bulkpublishResponse(body) {
  const name = body && body.params && body.params.name;
  const obj = name === 'list_channels' ? CHANNELS
    : name === 'upload_media' ? { id: 777 }
    : name === 'create_post' ? { id: 555, status: 'draft', approvalStatus: 'none' }
    : name === 'publish_post' ? { id: 555, status: 'published' }
    : { ok: true };
  return JSON.stringify({ jsonrpc: '2.0', id: (body && body.id) || 1,
    result: { content: [{ type: 'text', text: JSON.stringify(obj) }] } });
}
function bulkpublishFetch(onCall) {
  return async (url, opts) => {
    const body = JSON.parse(opts.body);
    if (onCall) onCall(body);
    return { ok: true, status: 200, text: async () => bulkpublishResponse(body) };
  };
}
function bulkpublishHttpHandler(onCall) {
  return (req, res) => {
    let buf = '';
    req.on('data', (c) => { buf += c; });
    req.on('end', () => {
      let body = null;
      try { body = JSON.parse(buf); } catch { /* kharab body */ }
      if (onCall) onCall(body);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(bulkpublishResponse(body));
    });
  };
}
module.exports = { bulkpublishFetch, bulkpublishHttpHandler, bulkpublishResponse, CHANNELS };
