'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { loadApp } = require('./app-sandbox');
const { pathToFileURL } = require('node:url');

const { openDb } = require('../src/db');
const { createApp } = require('../src/app');
const { loadKey } = require('../src/crypto-box');
const { runOnce } = require('../src/scheduler');

const ROOT = path.resolve(__dirname, '..', '..');
const readRoot = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

test('Sites & Funnels preserves array and legacy object version snapshots and checks storage writes', () => {
  const sites = readRoot('sites-funnels.js');
  assert.match(sites, /Array\.isArray\(raw\.snapshot\)/, 'sanitizeSiteVersion must preserve array snapshots');
  assert.match(sites, /raw\.snapshot && typeof raw\.snapshot === "object" && Array\.isArray\(raw\.snapshot\.pages\)/, 'sanitizeSiteVersion must support legacy object snapshots');
  assert.match(sites, /const (?:raw|snap)Pages = Array\.isArray\(ver\.snapshot\)/, 'restoreBtn must guard missing/legacy snapshots');
  assert.match(sites, /preservedCustomBlocks/, 'generateLinkInBio must preserve user-added proof/cta blocks');
  assert.match(sites, /window\.recordBackupBaseline\?\.\(KEY, json\)/, 'Sites save() must update restoreObserved baseline');
});

test('Compose groups its extra fields, and the module selectors align with real headings', () => {
  const ws = readRoot('workspace.js');
  const html = readRoot('index.html');
  const comp = readRoot('competitors.js');
  const camp = readRoot('campaigns-ai.js');

  assert.match(ws, /\["Schedule", "\.side \.composer-settings-title"/, 'Schedule jump must target .side .composer-settings-title');
  // workspace.js is not loaded by the app (docs/product/FEATURE-GAP.md). Its Schedule jump needs a new target before it is loaded again.
  assert.ok(!html.includes('src="workspace.js'), 'the jump list with the old Schedule heading is not on the page');
  const composer = html.slice(html.indexOf('id="s-composer"'));
  const group = (composer.split('<summary>More options: team, repeat, versions</summary>')[1] || '').split('</details>')[0];
  for (const id of ['p-workspace', 'p-status', 'p-assignee', 'p-recycle', 'p-variant-x', 'p-variant-li']) assert.ok(group.includes(`id="${id}"`), `${id} is in the group`);
  for (const id of ['p-date', 'p-time', 'p-tz']) assert.ok(composer.includes(`id="${id}"`) && !group.includes(`id="${id}"`), `${id} is visible without opening the group`);
  assert.match(ws, /\["Notes", "\.mod-card-head:has\(\+ #comp-list\) (?::is\(h2,h3\)|h2)"/, 'Competitors Notes jump must target h2');
  assert.match(comp, /<h2>Tracked competitors and notes<\/h2>/);
  assert.match(ws, /\["Preview", "\.mod-card-head:has\(\+ #camp-ad-preview\) (?::is\(h2,h3\)|h2)"/, 'Campaigns Preview jump must target h2');
  assert.match(camp, /<h2>Ad preview<\/h2>/);
});

test('Header notifications use isOverdueReadyPost and precise deep-links without dead sidefoot loop', () => {
  const shell = readRoot('shell-chrome.js');
  const contacts = readRoot('contacts-crm.js');
  const camp = readRoot('campaigns-ai.js');

  assert.ok(!shell.includes('isOverduePost'), 'shell-chrome.js must not reference nonexistent isOverduePost');
  assert.match(shell, /typeof isOverdueReadyPost === "function"/);
  assert.match(shell, /if \(!p \|\| !p\.date \|\| p\.status !== "ready"\) return false;/);
  assert.match(shell, /window\.OmniCampaigns\?\.selectTab\?\.\(item\.tab\)/);
  assert.match(shell, /window\.OmniContacts\?\.openContact\?\.\(item\.contactId\)/);
  assert.match(shell, /#posts \[data-post-id=/);
  assert.ok(!shell.includes('.sidefoot .shell-links'), 'dead .shell-links hydration loop should be removed');
  assert.match(contacts, /openContact,\s*\n\s*render,/);
  assert.match(camp, /window\.OmniCampaigns = \{ load, render, selectTab,/);
});

test('A change from another tab is taken over at once, so saving here never brings old posts back', () => {
  const post = (id, text) => ({ id, order: id, platform: 'Instagram', account: '@brand', text, status: 'draft', date: '', time: '' });
  const app = loadApp({ storage: { 'sm-posts': [post(1, 'one'), post(2, 'two')] } });
  app.run('var held=posts.find(p=>p.id===1);');
  app.storage.setItem('sm-posts', JSON.stringify([post(1, 'one, changed there'), post(3, 'new there')]));
  app.fire('storage', { storageArea: app.storage, key: 'sm-posts' });
  assert.deepEqual(app.run('posts.map(p=>[p.id,p.text])'), [[1, 'one, changed there'], [3, 'new there']]);
  assert.equal(app.run('held===posts[0]'), true, 'work in progress stays connected to its post');
  app.run('setPostStatus(3,"review")');
  assert.deepEqual(JSON.parse(app.storage.getItem('sm-posts')).map(p => [p.id, p.text, p.status]), [[1, 'one, changed there', 'draft'], [3, 'new there', 'review']]);
});

test('A Ready post of an account that is not connected is never treated as sent on its own', () => {
  const app = loadApp({ now: Date.parse('2026-12-23T10:00:00Z') });
  app.run('backend.url="http://localhost:8080";backend.token="t";connections=[];posts=[];');
  app.el('p-platform').value = 'Instagram';
  app.el('p-tz').value = 'Asia/Karachi';
  app.el('bulk-text').value = '2026-12-23 23:00 | Instagram | Tonight';
  app.run('bulkAdd()');
  assert.equal(app.run('posts[0].status'), 'ready');
  assert.equal(app.run('goesOutByItself(posts[0])'), false);
  app.run('posts[0].time="09:00"');
  assert.equal(app.run('needsHandPost(posts[0])'), true, 'when its time has come it waits for the person');
});

test('App workflow hardening: backup baseline, error localization, cross-account pull, bulkAdd, accounts health, refresh token, n shortcut', () => {
  const app = readRoot('app.js');
  const wa = readRoot('whatsapp-inbox.js');
  const cm = readRoot('composer-media.js');

  assert.match(app, /if\(typeof window!=="undefined"\)window\.recordBackupBaseline=recordBackupBaseline;/);
  assert.match(app, /window\.OmniContacts\?\.render\?\.\(\);/);
  assert.match(app, /function localizeServerError\(/);
  assert.match(app, /localizeServerError\(data\.error,data\.code,res\.status\)/);
  // A login is renewed by the server before it ends. When that fails, the account asks to be connected again.
  assert.match(readRoot('backend/src/scheduler.js'), /require\('\.\/connect-team'\)\.refreshDueConnections\(db, tokenOpts\)/);
  assert.match(app, /r\.st==="reconnect_needed"\?"Reconnect":"Connect"/);
  assert.match(app, /if\(k==="n"\)\{e\.preventDefault\(\);openSection\("composer"\);document\.getElementById\("p-text"\)\.focus\(\);\}/);
  assert.ok(!app.includes('function cycleOutreach'), 'dead cycleOutreach function should be removed');

  assert.match(wa, /typeof data\.meta\.humanTakeover === "boolean"/);
  assert.match(wa, /function metaScopeKey\(convId\)/);
  assert.match(wa, /window\.OmniContacts\.saveManualSource/);
  assert.match(wa, /function updateNavBadge\(\)/);

  const traySlice = cm.slice(cm.indexOf('function renderMediaLibraryTray'), cm.indexOf('const libraryCarouselSelection'));
  assert.ok(!traySlice.includes('data-lib-del='), 'Compose tray must not expose unconfirmed delete');
  assert.match(traySlice, /Manage files in Library/);
  assert.match(cm, /function saveLibrary\(items, expectedRaw\)[\s\S]*?if \(expectedRaw !== undefined && localStorage\.getItem\(LIB_KEY\) !== expectedRaw\) \{[\s\S]*?return false;[\s\S]*?localStorage\.setItem\(LIB_KEY, raw\);/);
  assert.match(cm, /if \(isEditingQueuedPost\(\)\)/);
});

test('Direct zero-audit publishing end-to-end: connect, role guard, pause hold, and scheduler delivery without BulkPublish key', async () => {
  const db = openDb(':memory:');
  const encKey = crypto.randomBytes(32).toString('hex');
  const derivedKey = loadKey(encKey, 'test-jwt-secret');
  const app = createApp(db, {
    jwtSecret: 'test-jwt-secret',
    encryptionKey: encKey,
  });
  const server = await new Promise((resolve) => {
    const s = app.listen(0, () => resolve(s));
  });
  const base = `http://127.0.0.1:${server.address().port}`;
  const call = async (method, urlPath, body, token) => {
    const res = await fetch(base + urlPath, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: res.status, json: await res.json().catch(() => ({})) };
  };

  try {
    const regOwner = await call('POST', '/api/auth/register', { email: 'direct-owner@test.pk', password: 'password123', name: 'Direct Owner' });
    assert.equal(regOwner.status, 201);
    const ownerToken = regOwner.json.token;

    const caps = await call('GET', '/api/connections/direct/capabilities', undefined, ownerToken);
    assert.equal(caps.status, 200);
    assert.ok(Array.isArray(caps.json.supported_platforms) && caps.json.supported_platforms.includes('discord'));

    const wsList = await call('GET', '/api/workspaces', undefined, ownerToken);
    const wsId = wsList.json.workspaces[0].id;

    // Reject invalid SSRF / non-Discord webhook
    const bad = await call('POST', '/api/connections/direct', {
      workspace_id: wsId,
      platform: 'Discord',
      handle: 'announcements',
      config: { webhookUrl: 'http://127.0.0.1/internal' },
    }, ownerToken);
    assert.equal(bad.status, 400);

    // Connect valid Discord webhook (encrypted in DB, secret never returned)
    const webhookUrl = 'https://discord.com/api/webhooks/123456789012345678/abcdefghijklmnopqrstuvwxyz123456';
    const created = await call('POST', '/api/connections/direct', {
      workspace_id: wsId,
      platform: 'Discord',
      handle: 'announcements',
      config: { webhookUrl },
    }, ownerToken);
    assert.equal(created.status, 201);
    assert.equal(created.json.connection.provider, 'direct');
    assert.equal(created.json.connection.status, 'connected');
    assert.equal(created.json.connection.has_token, true);
    assert.ok(!JSON.stringify(created.json).includes('abcdefghijklmnopqrstuvwxyz123456'), 'webhook secret must never be returned in API response');

    // Invite an editor and verify editor cannot overwrite direct connection
    const inv = await call('POST', `/api/workspaces/${wsId}/invite`, { email: 'direct-editor@test.pk', role: 'editor' }, ownerToken);
    assert.equal(inv.status, 201);
    const regEd = await call('POST', '/api/auth/register', { email: 'direct-editor@test.pk', password: 'password123', name: 'Direct Editor' });
    const edToken = regEd.json.token;
    const acc = await call('POST', `/api/workspaces/${wsId}/accept`, { token: inv.json.invite_token }, edToken);
    assert.equal(acc.status, 200);
    const edTry = await call('POST', '/api/connections/direct', {
      workspace_id: wsId,
      platform: 'Discord',
      handle: 'announcements',
      config: { webhookUrl },
    }, edToken);
    assert.equal(edTry.status, 403);

    // Create a future Ready Discord post in this workspace
    const postRes = await call('POST', '/api/posts', {
      workspace_id: wsId,
      platform: 'Discord',
      account: 'announcements',
      text: 'Hello from zero-audit direct publishing!',
      date: '2099-01-01',
      time: '08:00',
      timezone: 'Asia/Karachi',
      status: 'ready',
    }, ownerToken);
    assert.equal(postRes.status, 201, JSON.stringify(postRes.json));
    const postId = postRes.json.id ?? postRes.json.post?.id;

    // Pause publishing on this direct connection and confirm scheduler holds it
    const pauseRes = await call('POST', `/api/connections/${created.json.connection.id}/publishing`, {
      workspace_id: wsId,
      revision: created.json.connection.publishing_queue.revision,
      paused: true,
    }, ownerToken);
    assert.equal(pauseRes.status, 200);

    let fetchCalls = 0;
    const mockFetch = async (url, init) => {
      fetchCalls++;
      assert.ok(String(url).startsWith(webhookUrl), 'must target saved Discord webhook');
      assert.equal(init.method, 'POST');
      return {
        ok: true,
        status: 200,
        text: async () => JSON.stringify({ id: '998877665544332211', channel_id: '1122334455' }),
      };
    };

    const heldResults = await runOnce(db, {}, new Date('2099-01-01T03:05:00Z'), { key: derivedKey, fetchImpl: mockFetch });
    assert.equal(fetchCalls, 0, 'paused direct connection must not dispatch');
    assert.equal(heldResults.length, 0);

    // Resume publishing and move schedule to a fresh due slot after resume cutoff
    const resumeRes = await call('POST', `/api/connections/${created.json.connection.id}/publishing`, {
      workspace_id: wsId,
      revision: pauseRes.json.connection.publishing_queue.revision,
      paused: false,
    }, ownerToken);
    assert.equal(resumeRes.status, 200);

    // Run scheduler with ZERO BULKPUBLISH_API_KEY at 2099-01-01 08:05 PKT (03:05Z)
    const liveResults = await runOnce(db, {}, new Date('2099-01-01T03:05:00Z'), { key: derivedKey, fetchImpl: mockFetch });
    assert.equal(fetchCalls, 1);
    assert.equal(liveResults.length, 1);
    assert.equal(liveResults[0].state, 'published');
    assert.equal(liveResults[0].provider_post_id, '998877665544332211');

    const storedPost = db.prepare('SELECT status FROM posts WHERE id = ?').get(postId);
    assert.equal(storedPost.status, 'posted');
  } finally {
    server.close();
  }
});

test('Git & Jira policy validator enforces branch, commit, traceability, and secret rules', async () => {
  const mod = await import(pathToFileURL(path.join(ROOT, 'scripts', 'git-policy-check.mjs')).href);

  assert.equal(mod.validateBranchName('feat/OMNI-101-workflow-fixes', { requireJira: true }).ok, true);
  assert.equal(mod.validateBranchName('codex/feature/JIRA-214-add-sso', { requireJira: true }).ok, true);
  assert.equal(mod.validateBranchName('feat/no-ticket-slug', { requireJira: false }).ok, true);
  assert.equal(mod.validateBranchName('feat/no-ticket-slug', { requireJira: true }).ok, false);
  assert.equal(mod.validateBranchName('bad branch name').ok, false);
  assert.equal(mod.validateBranchName('feat/ghp_12345678901234567890123456').ok, false);

  assert.equal(mod.validateCommitSubject('feat(workflow): OMNI-101 add unified gate', { requireJira: true }).ok, true);
  assert.equal(mod.validateCommitSubject('✨ JIRA-214: add SSO login flow', { requireJira: true }).ok, true);
  assert.equal(mod.validateCommitSubject('fix(sites): preserve array version snapshots').ok, true);
  assert.equal(mod.validateCommitSubject('wip').ok, false);
  assert.equal(mod.validateCommitSubject('fix: wip').ok, false);
  assert.equal(mod.validateCommitSubject('feat(auth): leak sk_live_1234567890abcdef123456').ok, false);
  assert.equal(mod.validateCommitSubject('Merge pull request #116 from AsadDev42/feat/workflow').ok, true);
});

test('Repository Git, CI, template, and cross-platform workflow governance files exist and are valid', () => {
  for (const rel of [
    '.github/workflows/backend-checks.yml',
    '.github/workflows/pr-hygiene.yml',
    '.github/PULL_REQUEST_TEMPLATE.md',
    '.github/ISSUE_TEMPLATE/bug_report.yml',
    '.github/ISSUE_TEMPLATE/feature_request.yml',
    '.github/ISSUE_TEMPLATE/config.yml',
    '.github/CODEOWNERS',
    '.github/dependabot.yml',
    '.githooks/commit-msg',
    '.githooks/pre-push',
    '.editorconfig',
    '.nvmrc',
    'scripts/git-policy-check.mjs',
    'scripts/workflow-gate.mjs',
    'scripts/setup-hooks.mjs',
    'docs/WORKFLOW.md',
    'CONTRIBUTING.md',
  ]) {
    assert.ok(fs.existsSync(path.join(ROOT, rel)), `Missing workflow governance file: ${rel}`);
  }
  const ci = readRoot('.github/workflows/backend-checks.yml');
  assert.match(ci, /workflow_dispatch:/);
  assert.match(ci, /windows-latest/);
  assert.match(ci, /cache:\s*'npm'/);
  assert.match(ci, /node scripts\/workflow-gate\.mjs --ci/);
  assert.match(ci, /npm run build --prefix whatsapp-tool/);

  const attrs = readRoot('.gitattributes');
  for (const rule of ['*.ts text eol=lf', '*.tsx text eol=lf', '*.yml text eol=lf', '*.drawio text eol=lf', '*.cmd text eol=crlf']) {
    assert.ok(attrs.includes(rule), `.gitattributes missing ${rule}`);
  }
  const vi = readRoot('.vercelignore');
  for (const entry of ['.github', '.specify', '.githooks']) {
    assert.ok(vi.includes(entry), `.vercelignore missing ${entry}`);
  }
});
