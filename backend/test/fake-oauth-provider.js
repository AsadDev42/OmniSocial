'use strict';
// A small local stand-in for the social platforms: approval, token exchange, renewal and "who is this".
// Every real address is sent to /<real host>/<path> on this server, so nothing leaves the computer.
const http = require('node:http');
const crypto = require('node:crypto');
const { once } = require('node:events');

async function startFakeProvider() {
  const codes = new Map();
  const tokens = new Map();
  const refresh = new Map();
  const calls = [];
  const fake = { calls, issued: [], account: null, tokenError: null, tokenExtra: {}, api: {} };
  const secret = (p) => { const v = `${p}-${crypto.randomBytes(18).toString('hex')}`; fake.issued.push(v); return v; };

  // What the platform does when the person presses Allow: returns the address their browser is sent to.
  fake.approve = (authorizationUrl, account) => {
    const q = new URL(authorizationUrl).searchParams;
    const code = secret('fake-code');
    codes.set(code, { account, challenge: q.get('code_challenge'), redirect: q.get('redirect_uri'), client: q.get('client_id') });
    return `${q.get('redirect_uri')}?${new URLSearchParams({ code, state: q.get('state') })}`;
  };
  fake.refuse = (authorizationUrl, error = 'access_denied') => {
    const q = new URL(authorizationUrl).searchParams;
    return `${q.get('redirect_uri')}?${new URLSearchParams({ error, error_description: 'The user said no', state: q.get('state') })}`;
  };

  const server = http.createServer(async (req, res) => {
    let raw = '';
    for await (const part of req) raw += part;
    const url = new URL(req.url, 'http://fake');
    const send = (status, body) => { res.writeHead(status, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(body)); };
    if (url.pathname === '/approve') {
      const next = fake.account;
      const link = (href, label, id) => `<p><a id="${id}" href="${href.replaceAll('&', '&amp;')}">${label}</a></p>`;
      const auth = `http://fake/?${url.searchParams}`;
      res.writeHead(200, { 'Content-Type': 'text/html' });
      res.end(`<!doctype html><title>Fake platform</title><h1>Allow OmniSocial?</h1>${link(fake.approve(auth, next), 'Allow', 'allow')}${link(fake.refuse(auth), 'Cancel', 'cancel')}`);
      return;
    }
    const path = url.pathname;
    calls.push({ method: req.method, path });
    const form = new URLSearchParams(raw);
    if (/token\/?$|access_token$/i.test(path) && req.method === 'POST') {
      if (fake.tokenError) return send(400, { error: 'invalid_grant', error_description: fake.tokenError });
      let account;
      if (form.get('grant_type') === 'refresh_token') account = refresh.get(form.get('refresh_token'));
      else {
        const c = codes.get(form.get('code'));
        codes.delete(form.get('code'));
        const challenge = crypto.createHash('sha256').update(String(form.get('code_verifier'))).digest('base64url');
        if (c && c.challenge === challenge && c.redirect === form.get('redirect_uri')) account = c.account;
      }
      if (!account) return send(400, { error: 'invalid_grant', error_description: 'Bad code or token' });
      const access = secret('fake-access');
      const again = secret('fake-refresh');
      tokens.set(access, account);
      refresh.set(again, account);
      return send(200, { access_token: access, refresh_token: again, expires_in: 3600, token_type: 'bearer', scope: account.scope || '', ...fake.tokenExtra });
    }
    const account = tokens.get(String(req.headers.authorization || '').replace(/^Bearer /, ''));
    for (const [part, answer] of Object.entries(fake.api)) if (path.includes(part)) return send(200, typeof answer === 'function' ? answer(account, url, req) : answer);
    if (!account) return send(401, { error: 'invalid_token' });
    if (path.startsWith('/www.googleapis.com/youtube/v3/channels')) return send(200, { items: (account.channels || [account]).map((c) => ({ id: c.id, snippet: { title: c.name, customUrl: '@' + c.username } })) });
    if (path === '/api.x.com/2/users/me') return send(200, { data: { id: account.id, username: account.username, name: account.name } });
    if (path === '/api.linkedin.com/v2/userinfo') return send(200, { sub: account.id, name: account.name });
    if (path === '/graph.threads.net/v1.0/me') return send(200, { id: account.id, username: account.username });
    if (path === '/oauth.reddit.com/api/v1/me') return send(200, { id: account.id, name: account.username });
    if (path === '/open.tiktokapis.com/v2/user/info/') return send(200, { data: { user: { open_id: account.id, display_name: account.name } } });
    if (path === '/api.pinterest.com/v5/user_account') return send(200, { id: account.id, username: account.username });
    if (path === '/api.dribbble.com/v2/user') return send(200, { id: account.id, login: account.username });
    if (path === '/api.twitch.tv/helix/users') return send(200, { data: [{ id: account.id, login: account.username }] });
    if (path === '/api.kick.com/public/v1/users') return send(200, { data: [{ user_id: account.id, name: account.username }] });
    return send(404, { error: 'unknown fake address ' + path });
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  fake.base = `http://127.0.0.1:${server.address().port}`;
  fake.fetchImpl = (target, init) => {
    const u = new URL(target);
    return fetch(`${fake.base}/${u.host}${u.pathname}${u.search}`, init);
  };
  fake.close = () => new Promise((r) => { server.closeAllConnections?.(); server.close(r); });
  return fake;
}

module.exports = { startFakeProvider };
