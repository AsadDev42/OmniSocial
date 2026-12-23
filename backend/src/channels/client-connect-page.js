'use strict';
// The pages a client sees after opening an invite link ("Invite a client to connect").
// Plain HTML without scripts. They name the workspace and the platform, never an account, a post or a member.

const crypto = require('node:crypto');

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const STYLE = `:root{color-scheme:light dark;--bg:#f6f4fb;--card:#fff;--ink:#17131f;--soft:#5b5468;--line:#e2dcef;--violet:#6d28d9;--violet-h:#5b21b6;--on:#fff;--good:#157f4a;--bad:#b42335}
@media(prefers-color-scheme:dark){:root{--bg:#131019;--card:#1c1825;--ink:#f3f0fa;--soft:#b3abc4;--line:#342d43;--violet:#8b5cf6;--violet-h:#9d75fa;--on:#130d20;--good:#5fd39b;--bad:#ff98a4}}
*{box-sizing:border-box}
body{margin:0;min-height:100vh;display:grid;place-items:center;padding:24px 16px;background:var(--bg);color:var(--ink);font:400 16px/24px Geist,"Segoe UI",system-ui,-apple-system,sans-serif}
main{width:100%;max-width:480px;padding:32px;border:1px solid var(--line);border-radius:14px;background:var(--card)}
.name{margin:0 0 24px;font-size:14px;line-height:20px;font-weight:600;color:var(--soft)}
h1{margin:0 0 8px;font-size:24px;line-height:32px;font-weight:650;text-wrap:balance;overflow-wrap:anywhere}
p{margin:0 0 16px;color:var(--soft);overflow-wrap:anywhere}
ol{margin:0 0 24px;padding:0;list-style:none;counter-reset:s;display:grid;gap:12px}
ol li{position:relative;padding-left:36px;counter-increment:s}
ol li::before{content:counter(s);position:absolute;left:0;top:0;width:24px;height:24px;border-radius:50%;background:color-mix(in srgb,var(--violet) 14%,var(--card));color:var(--violet);font-size:13px;line-height:24px;font-weight:600;text-align:center}
form{margin:0;display:grid;gap:12px}
button{min-height:48px;padding:0 20px;border:0;border-radius:10px;background:var(--violet);color:var(--on);font:inherit;font-weight:600;cursor:pointer}
a.go{color:var(--violet);font-weight:600;display:inline-flex;align-items:center;min-height:44px}
button:hover{background:var(--violet-h)}
:focus-visible{outline:3px solid color-mix(in srgb,var(--violet) 55%,transparent);outline-offset:2px}
.foot{margin:24px 0 0;padding-top:16px;border-top:1px solid var(--line);font-size:14px;line-height:20px}
.pick{display:flex;align-items:center;gap:12px;min-height:56px;padding:8px 0;border-top:1px solid var(--line);cursor:pointer}
.pick:first-of-type{border-top:0}
.pick input{width:20px;height:20px;flex:none;accent-color:var(--violet)}
.pick b{display:block;font-weight:600;overflow-wrap:anywhere}.pick small{display:block;font-size:14px;line-height:20px;color:var(--soft);overflow-wrap:anywhere}
.good{color:var(--good)}.bad{color:var(--bad)}
@media(max-width:480px){main{padding:24px 20px}}`;
const STYLE_HASH = `'sha256-${crypto.createHash('sha256').update(STYLE).digest('base64')}'`;

function sendPage(res, status, { title, body, form = false, goTo = '' }) {
  res.set('Cache-Control', 'no-store');
  res.set('Referrer-Policy', 'same-origin');
  res.set('X-Robots-Tag', 'noindex, nofollow');
  res.set('Content-Security-Policy', `default-src 'none'; style-src ${STYLE_HASH}; base-uri 'none'; frame-ancestors 'none'; form-action ${form ? "'self'" : "'none'"}`);
  return res.status(status).type('html').send(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">${goTo ? `<meta http-equiv="refresh" content="0;url=${esc(goTo)}">` : ''}<title>${esc(title)}</title><style>${STYLE}</style></head><body><main><p class="name">OmniSocial</p>${body}</main></body></html>`);
}

const REASONS = {
  LINK_EXPIRED: ['This link has ended', 'Invite links only work for a short time. Ask the person who sent it for a new one.'],
  LINK_REVOKED: ['This link was cancelled', 'The person who sent it took it back. Ask them for a new one if you still want to connect.'],
  LINK_EXHAUSTED: ['This link was already used', 'It works once. To connect another account, ask the person who sent it for a new link.'],
  OAUTH_ACCESS_DENIED: ['Not connected', 'Access was not approved, so nothing was saved. Open your invite link again to try once more.'],
  NOT_READY: ['Not ready yet', 'The person who sent this link still has to finish the setup for this platform. Ask them, then open the link again.'],
  TOO_MANY: ['Please wait a little', 'This page was opened too often. Try again in 15 minutes.'],
  FAILED: ['Not connected', 'The platform did not finish the login, so nothing was saved. Open your invite link again to try once more.'],
  CHOICE_ENDED: ['This choice has ended', 'Nothing was saved. Open your invite link again and choose once more.'],
};
const REASON_OF = {
  EMPTY_PAGES: REASONS.FAILED, STATE_REPLAYED: ['This step was already done', 'If your account is not connected yet, open your invite link again.'],
  LINK_NOT_FOUND: ['This link does not work', 'Check that you opened the whole address, or ask the person who sent it for a new one.'],
  STATE_EXPIRED: REASONS.CHOICE_ENDED, SELECTION_TOKEN_EXPIRED: REASONS.CHOICE_ENDED, SELECTION_TOKEN_REPLAYED: REASONS.CHOICE_ENDED,
  OAUTH_APP_NOT_CONFIGURED: REASONS.NOT_READY,
  NO_ACCOUNTS_FOUND: ['No account found', 'This login has no account that can be connected. Log in with the right one, then open your invite link again.'],
  FACEBOOK_PAGE_ACCESS_REQUIRED: ['No Page found', 'Facebook did not share a Page. Open your invite link again and leave access to your Page switched on.'],
  INSTAGRAM_LINKED_ACCOUNT_REQUIRED: ['No Instagram account found', 'Your account must be a Business or Creator account linked to a Facebook Page. Change that in Instagram, then open your invite link again.'],
};
function sendProblem(res, status, code) {
  const [title, text] = (Object.hasOwn(REASONS, code) && REASONS[code]) || (Object.hasOwn(REASON_OF, code) && REASON_OF[code]) || REASONS.FAILED;
  return sendPage(res, status, { title, body: `<h1>${esc(title)}</h1><p>${esc(text)}</p>` });
}

function timeLeft(expiresAt, nowMs) {
  const min = Math.max(1, Math.round((Date.parse(expiresAt) - nowMs) / 60000));
  if (min < 60) return `${min} more ${min === 1 ? 'minute' : 'minutes'}`;
  const hours = Math.round(min / 60);
  return hours < 48 ? `${hours} more ${hours === 1 ? 'hour' : 'hours'}` : `${Math.round(hours / 24)} more days`;
}

/* platforms: [{ id, name }] that this workspace is really set up for. */
function sendInvite(res, { token, workspace, platforms, expiresAt, uses, nowMs }) {
  const one = platforms.length === 1 ? platforms[0].name : '';
  const where = one || 'the platform';
  return sendPage(res, 200, {
    title: one ? `Connect your ${one} account` : 'Connect your account',
    form: true,
    body: `<h1>${one ? `Connect your ${esc(one)} account to ${esc(workspace)}` : `Connect your account to ${esc(workspace)}`}</h1>
<p>${esc(workspace)} uses OmniSocial to plan posts and asks for access to your account. Go on only if you know them.</p>
<ol><li>You log in on ${esc(where)} itself. ${esc(workspace)} never sees your password.</li><li>${esc(one || 'The platform')} shows what you allow. You decide there.</li><li>You can take the access back at any time in your ${esc(one || 'account')} settings.</li></ol>
<form method="post" action="/integrations/connect/${encodeURIComponent(token)}/start">${platforms.map((p) => `<button type="submit" name="provider" value="${esc(p.id)}">Continue to ${esc(p.name)}</button>`).join('')}</form>
<p class="foot">This link works ${uses === 1 ? 'once' : `for ${uses} more accounts`}, for ${timeLeft(expiresAt, nowMs)}.</p>`,
  });
}

/* A redirect straight from the form would have to name every address the platform may pass on to
   (a form may only lead to addresses the page allows), so this page leads there itself. */
function sendLeave(res, { name, url }) {
  return sendPage(res, 200, {
    title: `Opening ${name}`, goTo: url,
    body: `<h1>Opening ${esc(name)}</h1><p>If nothing happens, use this link.</p><p><a class="go" rel="noreferrer" href="${esc(url)}">Continue to ${esc(name)}</a></p>`,
  });
}

function sendChooser(res, { workspace, provider, name, selectionToken, pages, missing = false }) {
  return sendPage(res, missing ? 400 : 200, {
    title: `Choose your ${name} accounts`,
    form: true,
    body: `<h1>Which accounts may ${esc(workspace)} use?</h1><p>Your login can manage these. Only the ones you choose are connected.</p>
${missing ? '<p class="bad" role="alert">Choose at least one account.</p>' : ''}
<form method="post" action="/integrations/connect-choose"><input type="hidden" name="provider" value="${esc(provider)}"><input type="hidden" name="selection_token" value="${esc(selectionToken)}">
<div>${pages.map((p) => `<label class="pick"><input type="checkbox" name="account" value="${esc(p.id)}"${pages.length === 1 ? ' checked' : ''}><span><b>${esc(p.name)}</b>${p.detail ? `<small>${esc(p.detail)}</small>` : ''}</span></label>`).join('')}</div>
<button type="submit">Connect the chosen accounts</button></form>`,
  });
}

function sendDone(res, { workspace, handles }) {
  const many = handles.length > 1;
  return sendPage(res, 200, {
    title: 'Connected',
    body: `<h1 class="good">Connected</h1><p>${esc(handles.join(', ') || 'Your account')} ${many ? 'are' : 'is'} now connected to ${esc(workspace)}. There is nothing more to do, you can close this page.</p>
<p class="foot">To take the access back, remove OmniSocial in the settings of your account on the platform.</p>`,
  });
}

module.exports = { sendInvite, sendLeave, sendChooser, sendDone, sendProblem };
