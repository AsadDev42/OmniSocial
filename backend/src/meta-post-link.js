'use strict';

// Finds Meta's own ID of a post from its public link, for a post that was published outside
// OmniSocial. The link is only compared with the account's own posts. It is never opened.

const GRAPH = 'https://graph.facebook.com/v21.0';
const PAGE_SIZE = 50;
const MAX_PAGES = 10;
const EXAMPLE = {
  Instagram: 'https://www.instagram.com/p/ABC123/',
  'Facebook Page': 'https://www.facebook.com/yourpage/posts/123456789',
};
const HOSTS = {
  Instagram: /^(?:(?:www|m)\.)?instagram\.com$/,
  'Facebook Page': /^(?:(?:(?:www|m|web|business)\.)?facebook\.com|fb\.watch|fb\.me)$/,
};

// The part of a link that names the post. '' when the link does not show it.
function postKey(platform, link) {
  let u;
  try { u = new URL(link); } catch { return ''; }
  const parts = u.pathname.split('/').filter(Boolean);
  if (parts[0] === 'share' || /^fb\./.test(u.hostname)) return '';
  if (platform === 'Instagram') {
    const at = parts.findIndex((p) => ['p', 'reel', 'reels', 'tv'].includes(p));
    return at >= 0 && at <= 1 && /^[A-Za-z0-9_-]{5,80}$/.test(parts[at + 1] || '') ? parts[at + 1] : '';
  }
  const named = ['story_fbid', 'fbid', 'v'].map((k) => u.searchParams.get(k)).find(Boolean);
  const last = parts.some((p) => ['posts', 'videos', 'reel', 'photos'].includes(p)) ? parts[parts.length - 1] : '';
  const id = named || last;
  return /^(?:\d{5,25}|pfbid[A-Za-z0-9]{10,120})$/.test(id) ? id : '';
}

// '' stays '', a wrong link is refused.
function cleanPostLink(platform, raw) {
  if (raw === undefined || raw === null || raw === '') return '';
  const wrong = new Error(`Paste the full link of the post, for example ${EXAMPLE[platform]}`);
  if (typeof raw !== 'string' || raw.length > 500) throw wrong;
  if (!raw.trim()) return '';
  let u;
  try { u = new URL(raw.trim()); } catch { throw wrong; }
  if (!/^https?:$/.test(u.protocol) || u.username || u.password || u.port || !HOSTS[platform].test(u.hostname)) throw wrong;
  u.protocol = 'https:';
  u.hash = '';
  return u.href;
}

/** Returns { id } or { reason }. The token is sent only to Meta, in a header. */
async function findPostIdByLink({ platform, accountId, link, token, fetchImpl = globalThis.fetch }) {
  const key = postKey(platform, link);
  if (!key) return { reason: `This link does not show which post it is. Open the post and copy its full link, for example ${EXAMPLE[platform]}` };
  const instagram = platform === 'Instagram';
  const app = instagram ? 'Instagram' : 'Facebook';
  const retry = `${app} did not answer. Turn the rule on to try again.`;
  const signal = AbortSignal.timeout(15000);
  let after = '';
  try {
    for (let page = 0; page < MAX_PAGES; page++) {
      const url = new URL(`${GRAPH}/${encodeURIComponent(accountId)}/${instagram ? 'media' : 'published_posts'}`);
      url.searchParams.set('fields', instagram ? 'id,permalink' : 'id,permalink_url');
      url.searchParams.set('limit', String(PAGE_SIZE));
      if (after) url.searchParams.set('after', after);
      const res = await fetchImpl(url.href, { method: 'GET', redirect: 'error', headers: { Authorization: `Bearer ${token}` }, signal });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        return { reason: res.status === 429 || res.status >= 500 ? retry
          : `${app} did not let OmniSocial read the posts of this account. Reconnect it in Connections, then turn the rule on.` };
      }
      if (!data || !Array.isArray(data.data)) return { reason: retry };
      for (const row of data.data) {
        const id = String(row?.id || '');
        const own = instagram ? /^\d{10,25}$/.test(id) : /^\d{5,25}_\d{5,25}$/.test(id) && id.startsWith(`${accountId}_`);
        if (own && (postKey(platform, instagram ? row.permalink : row.permalink_url) === key || (!instagram && id.endsWith(`_${key}`)))) return { id };
      }
      // Only the cursor is used: the ready-made next address is not followed.
      after = data.paging?.next ? String(data.paging.cursors?.after || '') : '';
      if (!after) break;
    }
  } catch { return { reason: retry }; }
  return { reason: 'This post was not found in the latest posts of the chosen account. Check the link and the account, then turn the rule on.' };
}

module.exports = { cleanPostLink, findPostIdByLink, postKey };
