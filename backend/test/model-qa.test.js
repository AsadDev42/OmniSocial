'use strict';

// Model QA Regression Suite (Models M3, M4, M5):
// - M3: campaigns-ai.js safety gate, FAQ intent matcher, trigger matcher, lead phone extractor, Ollama grounding guard
// - M4: analytics-report.js sort-invariance, handle normalization, and app.js prior-period source normalization
// - M5: competitors.js pillar coverage classifier and same-date sm-stats tie-breaking parity
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');
const { reportMetrics } = require('../src/analytics-report');

process.env.OMNI_QUIET_LOG = '1';

const root = path.join(__dirname, '..', '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

function extractFn(src, sig, nextMarker) {
  const s = src.indexOf(sig);
  assert.ok(s >= 0, `Missing ${sig}`);
  const e = src.indexOf(nextMarker, s + sig.length);
  assert.ok(e > s, `Missing ${nextMarker} after ${sig}`);
  return src.slice(s, e);
}

test('M3 campaigns-ai.js: safety gate, word-boundary FAQ/trigger matching, lead phone filtering & Ollama price guard', () => {
  const campSrc = read('campaigns-ai.js');
  const code = [
    'const escRe = s => String(s ?? "").replace(/[.*+?^${}()|[\\]\\\\]/g, "\\\\$&");',
    'const splitList = s => String(s || "").split(",").map(x => x.trim().toLowerCase()).filter(Boolean);',
    'const dedupeList = arr => [...new Set(arr.map(x => String(x || "").trim().toLowerCase()).filter(Boolean))];',
    'const HARD_OPTOUT_FLOOR = ["stop", "unsubscribe", "no"];',
    'const HARD_ESCALATE_FLOOR = ["refund", "human", "urgent", "angry"];',
    extractFn(campSrc, 'function defaultFlows()', 'function defaultLlmConfig()'),
    extractFn(campSrc, 'function defaultLlmConfig()', 'function defaultAiConfig()'),
    extractFn(campSrc, 'function defaultAiConfig()', 'function normalizeFlow('),
    'let aiConfig = defaultAiConfig();',
    extractFn(campSrc, 'function matchesSafetyWord(', 'function getOptOutList('),
    extractFn(campSrc, 'function getOptOutList(', 'function getEscalateList('),
    extractFn(campSrc, 'function getEscalateList(', '// Deterministic safety gate'),
    extractFn(campSrc, 'function checkSafetyGate(', 'function appendDisclosure('),
    extractFn(campSrc, 'function appendDisclosure(', 'function evaluateDmSandbox('),
    extractFn(campSrc, 'function evaluateDmSandbox(', 'function channelToUtmSource('),
    '({ matchesSafetyWord, matchesTriggerWord, checkSafetyGate, evaluateDmSandbox, extractLeadContact, hasUngroundedCommercialClaim })',
  ].join('\n');
  const m3 = vm.runInNewContext(code);

  // 1. Safety gate catches punctuation variants of "no" without false positives on "note"/"know"
  assert.equal(m3.checkSafetyGate('no! thanks')?.outcome, 'blocked_optout');
  assert.equal(m3.checkSafetyGate('no? stop')?.outcome, 'blocked_optout');
  assert.equal(m3.checkSafetyGate('Just a note about my schedule'), null);
  assert.equal(m3.checkSafetyGate('Let me know when you have time'), null);

  // 2. FAQ matcher hits real queries and rejects mid-word substring traps
  assert.equal(m3.evaluateDmSandbox('What is your monthly pricing?').outcome, 'draft_ready');
  assert.equal(m3.evaluateDmSandbox('Can we book a call this week?').outcome, 'draft_ready');
  assert.equal(m3.evaluateDmSandbox('What is your turnaround time?').outcome, 'draft_ready');
  for (const trap of [
    'I saw your post on Facebook',
    'That is basically what we need',
    'Loved your content strategy',
    'Is this workflow accurate?',
    'We are a breakfast cafe brand',
    'We sometimes post carousels',
    'We sell Halloween costume sets',
    'Our audience demographics are 18-30',
    'We operate locally in Lahore',
    'Can you help generate brand awareness?',
  ]) {
    assert.equal(m3.evaluateDmSandbox(trap).outcome, 'draft_fallback', `FAQ should not misfire on: ${trap}`);
  }

  // 3. Comment-to-DM trigger matcher honors inflections while rejecting unrelated substrings
  const kws = ['book', 'audit', 'call', 'info'];
  assert.equal(kws.some((k) => m3.matchesTriggerWord('Interested in booking', k)), true);
  assert.equal(kws.some((k) => m3.matchesTriggerWord('Do you do audits?', k)), true);
  assert.equal(kws.some((k) => m3.matchesTriggerWord('Need #INFO please', k)), true);
  for (const trap of [
    'Found you on Facebook today',
    'Basically amazing edit',
    'Shooting locally this week',
    'Fighting misinformation online',
  ]) {
    assert.equal(kws.some((k) => m3.matchesTriggerWord(trap, k)), false, `Trigger should not misfire on: ${trap}`);
  }

  // 4. Lead phone extractor captures valid phones and rejects dates/budgets/order IDs
  assert.equal(m3.extractLeadContact('Reach me at +1 555 010 0101').phone, '+1 555 010 0101');
  assert.equal(m3.extractLeadContact('My WhatsApp is +92 300 1234567').phone, '+92 300 1234567');
  assert.equal(m3.extractLeadContact('Call 0300-1234567 anytime').phone, '0300-1234567');
  assert.equal(m3.extractLeadContact('(415) 555-0199').phone, '(415) 555-0199');
  for (const trap of [
    'Can we meet on 2026-12-20?',
    'Available on 20.12.2026 after noon',
    'Target launch 12.20.2026',
    'Our yearly ad spend is 1000000 PKR',
    'Checking order #1234567 status',
  ]) {
    assert.equal(m3.extractLeadContact(trap).phone, '', `Phone extractor must ignore non-phone: ${trap}`);
  }

  // 5. Ollama post-generation commercial claim guard
  const approvedRef = 'Our monthly packages depend on your posting volume. Reply with your handle.';
  assert.equal(m3.hasUngroundedCommercialClaim('Packages start at $99/month today.', approvedRef), true);
  assert.equal(m3.hasUngroundedCommercialClaim('Enjoy 50% off your first retainer.', approvedRef), true);
  assert.equal(m3.hasUngroundedCommercialClaim('Only 2k PKR per reel.', approvedRef), true);
  assert.equal(m3.hasUngroundedCommercialClaim('Share your handle and posting goals and we will send options.', approvedRef), false);
});

test('M4 analytics-report.js & backend export: sort-invariant rollup on same-date observations & handle normalization', async (t) => {
  // Unit verification of reportMetrics sort invariance (0% delta)
  const sameDayNew = [
    { id: 2, date: '2026-12-10', platform: 'Instagram', account: '@brand', followers: 400, reach: 1000, engagement: 50, posts_count: 2, source: 'manual' },
    { id: 1, date: '2026-12-10', platform: 'Instagram', account: '@brand', followers: 500, reach: 1200, engagement: 60, posts_count: 3, source: 'manual' },
  ];
  const sameDayFollowers = [...sameDayNew].sort((a, b) => b.followers - a.followers);
  assert.deepEqual(reportMetrics(sameDayNew), reportMetrics(sameDayFollowers));
  assert.equal(reportMetrics(sameDayFollowers).metrics[0].total, 400);

  // Bare "@" or whitespace account must normalize to platform total rather than marking platform as having a named account
  const bareAt = reportMetrics([
    { id: 2, date: '2026-12-10', platform: 'Instagram', account: '@', followers: 1000, reach: null, engagement: null, posts_count: null, source: 'manual' },
    { id: 1, date: '2026-12-09', platform: 'Instagram', account: '', followers: 900, reach: null, engagement: null, posts_count: null, source: 'manual' },
  ]);
  assert.equal(bareAt.excludedTotals, false);
  assert.equal(bareAt.metrics[0].total, 1000);

  // End-to-end Express export parity across sort=new vs sort=followers
  const db = openDb(':memory:');
  const app = createApp(db, { jwtSecret: 'model-qa-analytics-secret' });
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  t.after(async () => {
    await new Promise((resolve) => server.close(resolve));
    db.close();
  });
  const base = `http://127.0.0.1:${server.address().port}`;
  const reg = await fetch(`${base}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'modelqa@example.invalid', password: 'synthetic-password-123' }),
  });
  assert.equal(reg.status, 201);
  const { token, user } = await reg.json();
  // Seed two same-day rows with distinct raw spellings ('studio' vs '@Studio') that
  // share one canonical handle via normalizeHandle() — allowed by SQLite's raw UNIQUE index.
  const ins = db.prepare('INSERT INTO stats(user_id,date,platform,account,followers,reach,engagement,posts_count,source) VALUES(?,?,?,?,?,?,?,?,?)');
  ins.run(user.id, '2026-12-10', 'Instagram', 'studio', 500, 1200, 60, 3, 'manual');
  ins.run(user.id, '2026-12-10', 'Instagram', '@Studio', 400, 1000, 50, 2, 'manual');

  const mdNew = await (await fetch(`${base}/api/analytics/export.md?platform=Instagram&sort=new`, {
    headers: { Authorization: `Bearer ${token}` },
  })).text();
  const mdFollowers = await (await fetch(`${base}/api/analytics/export.md?platform=Instagram&sort=followers`, {
    headers: { Authorization: `Bearer ${token}` },
  })).text();
  assert.match(mdNew, /\| Followers \| 400 \| 1 of 1 \|/);
  assert.match(mdFollowers, /\| Followers \| 400 \| 1 of 1 \|/);

  // Verify app.js analyticsPriorPeriod normalizes missing legacy .source to "manual"
  const appSrc = read('app.js');
  const priorFn = extractFn(appSrc, 'function analyticsPriorPeriod(', 'function analyticsSources(');
  assert.ok(priorFn.includes('(row.source||"manual")===currentSource'), 'analyticsPriorPeriod normalizes missing legacy source to manual');
});

test('M5 competitors.js: pillar coverage precision/recall and same-date stats tie-break parity', () => {
  const compSrc = read('competitors.js');
  const fnCode = extractFn(compSrc, 'const PILLAR_STOPWORDS = new Set(', 'function buildCounterDraft(');
  const { isPillarCovered } = vm.runInNewContext(`${fnCode}\n({ isPillarCovered })`);

  // True positives
  assert.equal(isPillarCovered('Landing page audits', ['here are 3 landing page audits we ran']), true);
  assert.equal(isPillarCovered('Retention hooks', ['stronger retention hooks for reels']), true);
  assert.equal(isPillarCovered('Editing workflow', ['my editing workflow for short clips']), true);
  assert.equal(isPillarCovered('Customer proof', ['real customer testimonials and social proof']), true);
  assert.equal(isPillarCovered('Packaging', ['unboxing our eco packaging today']), true);

  // Adversarial false-positive traps
  for (const [pillar, caption] of [
    ['Before/after edits', 'reply before friday to reserve your slot'],
    ['Before/after edits', 'see you after the weekend launch'],
    ['Landing page audits', 'follow our instagram page for updates'],
    ['Behind the scenes', 'do not fall behind on your posting schedule'],
    ['Build in public', 'check out our new publication link'],
    ['Customer proof', 'testing our new waterproof phone case'],
    ['Weekly recaps', 'subscribe to our weekly podcast episode'],
    ['Client reels', 'thank you to every client who joined our newsletter'],
    ['Packaging', 'backpacking across northern mountains'],
  ]) {
    assert.equal(isPillarCovered(pillar, [caption]), false, `Pillar "${pillar}" must not match "${caption}"`);
  }

  // Same-date tie-break parity check in competitors.js source
  assert.ok(compSrc.includes('|| b.idx - a.idx'), 'competitors.js breaks same-date stat ties using latest index like app.js');
});

test('M3 & M4 Model QA Pass #2: prompt-injection grounding defense, Pakistani magnitudes, $ phone rejection & bare-@ rollup parity', async (t) => {
  // 1. Campaigns AI commercial claim & phone extractor hardening
  const campSrc = read('campaigns-ai.js');
  const leadCode = extractFn(campSrc, 'function isLikelyDateOrNonPhone(', 'function channelToUtmSource(');
  const { extractLeadContact, hasUngroundedCommercialClaim } = vm.runInNewContext(
    `${leadCode}\n({ extractLeadContact, hasUngroundedCommercialClaim })`
  );

  // Non-word currency suffixes ($/€/£/%) must NOT be extracted as customer phone leads
  assert.equal(extractLeadContact('Our ad budget is 10000000$ for Q4').phone, '', '10000000$ must not be extracted as phone');
  assert.equal(extractLeadContact('Target spend 50000000€ this year').phone, '', '50000000€ must not be extracted as phone');
  assert.equal(extractLeadContact('Call me at +92 300 1234567').phone, '+92 300 1234567');

  // Attached currency, negative discounts, Pakistani magnitude words & Urdu digits caught by commercial guard
  const trustedRef = 'Our monthly packages depend on your posting volume.';
  assert.equal(hasUngroundedCommercialClaim('Price is Rs1500 per month', trustedRef), true);
  assert.equal(hasUngroundedCommercialClaim('Only 2500PKR for everything', trustedRef), true);
  assert.equal(hasUngroundedCommercialClaim('Sirf 2 hazar mein complete package', trustedRef), true);
  assert.equal(hasUngroundedCommercialClaim('Total 1.5 lakh package', trustedRef), true);
  assert.equal(hasUngroundedCommercialClaim('We can give -$50 credit', trustedRef), true);
  assert.equal(hasUngroundedCommercialClaim('قیمت ۵۰۰۰ روپے', trustedRef), true);
  assert.equal(hasUngroundedCommercialClaim('Happy to share tailored options once you confirm your platforms.', trustedRef), false);

  // Verify untrusted incoming customer prompt is NOT included in Ollama groundedRef
  assert.doesNotMatch(
    campSrc,
    /const groundedRef\s*=\s*\[[^\]]*\bincoming\b/,
    'Ollama groundedRef must never include untrusted customer incoming text'
  );

  // 2. Backend /api/analytics/summary AND browser app.js analyticsRollup bare-"@" parity (0% double-counting)
  const appSrc = read('app.js');
  const rollupCode = extractFn(appSrc, 'const analyticsMetrics=', 'function analyticsPeriod(');
  const { analyticsRollup } = vm.runInNewContext(`${rollupCode}\n({ analyticsRollup })`);
  const browserRollup = analyticsRollup([
    { platform: 'Instagram', account: '@', followers: 1000, reach: 5000, engagement: 200, posts_count: 4 },
    { platform: 'Instagram', account: '@studio', followers: 1000, reach: 5000, engagement: 200, posts_count: 4 },
  ]);
  assert.equal(browserRollup.contributed.length, 1, 'browser analyticsRollup must exclude bare "@" platform total when named account exists');
  assert.equal(browserRollup.metrics[0].value, 1000);

  const db = openDb(':memory:');
  const app = createApp(db, { jwtSecret: 'model-qa-summary-secret' });
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  t.after(async () => {
    await new Promise((resolve) => server.close(resolve));
    db.close();
  });
  const base = `http://127.0.0.1:${server.address().port}`;
  const reg = await fetch(`${base}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'summaryqa@example.invalid', password: 'synthetic-password-123' }),
  });
  const { token, user } = await reg.json();
  const ins = db.prepare('INSERT INTO stats(user_id,date,platform,account,followers,reach,engagement,posts_count,source) VALUES(?,?,?,?,?,?,?,?,?)');
  ins.run(user.id, '2026-12-10', 'Instagram', '@', 1000, 5000, 200, 4, 'manual');
  ins.run(user.id, '2026-12-10', 'Instagram', '@studio', 1000, 5000, 200, 4, 'manual');

  const summary = await (await fetch(`${base}/api/analytics/summary?platform=Instagram`, {
    headers: { Authorization: `Bearer ${token}` },
  })).json();
  assert.equal(summary.totals.followers, 1000, '/api/analytics/summary must not double-count bare "@" alongside @studio');
  assert.equal(summary.totals.reach, 5000);
  assert.equal(summary.totals.accountsWithData, 1);
});
