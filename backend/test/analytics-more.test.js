const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..', '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8').replace(/\r\n/g, '\n');
const appJs = read('app.js');
const fn = (name) => { const at = appJs.indexOf('\nfunction ' + name + '('); assert.ok(at >= 0, name); return appJs.slice(at, appJs.indexOf('\n}', at) + 2); };
const line = (start) => { const at = appJs.indexOf('\n' + start); assert.ok(at >= 0, start); return appJs.slice(at, appJs.indexOf('\n', at + 1)); };
const day = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const plain = (v) => JSON.parse(JSON.stringify(v));

/* The real counting code of the page, with the data given by the test */
function page({ posts = [], groups = [], competitors = [], goals } = {}) {
  const box = vm.createContext({
    document: { getElementById: () => null },
    window: {}, posts, competitors, TODAY: '2026-12-16', GROUPS: groups, GOALS: goals, addDaysISO: day,
    esc: String, fmtNum: String, anBig: String, plural: (n, a, b) => n + ' ' + (n === 1 ? a : b), anDay: String, anChip: () => '', anNorm: (v) => String(v || '').toLowerCase(),
    charCount: (t) => String(t).length, compSide: (p) => p, compPct: (p) => p.toFixed(1) + '%', compWeek: String, compIsSample: () => false, numId: Number,
    anState: () => 'planned', effectiveVariant: (p) => p.text, anSigned: String,
  });
  vm.runInContext('const appPrefs=()=>({goals:GOALS}),karachiDate=()=>TODAY,anGroups=()=>GROUPS;' + line('const anGap=') + line('const AN_HAS=') + line('const anAsOf=') + fn('anWas') + fn('anChange') + fn('anRate')
    + fn('anOwnWeek') + fn('anPostIn') + line('const anGot=') + line('const anNum=') + line('const resultOf=') + '\n' + read('analytics-more.js'), box);
  return box.window.OmniAnalyticsMore;
}
const post = (o) => ({ status: 'posted', platform: 'Instagram', account: '@a', date: '2026-12-10', text: '', post_type: 'post', ...o });
const context = (o) => ({ today: '2026-12-16', days: 7, before: '2026-12-09', prevFrom: '2026-12-03', first: '2026-12-01', scope: null, groups: [], done: [], mine: [], ...o });
const group = (platform, account, rows) => ({ platform, account, rows: rows.map(([date, followers, reach, engagement]) => ({ date, followers, reach, engagement })) });

test('interactions add up what the platforms gave, and a missing number stays missing', () => {
  const now = [post({ result_info: { got: { likes: 10, shares: 3 } } }), post({ result_saves: 4, result_info: { got: { likes: 0 } } })];
  const was = post({ date: '2026-12-05', result_info: { got: { likes: 6 } } });
  const got = Object.fromEntries(page().interactions(context({ done: now, mine: [...now, was] })).map((r) => [r.k, [r.now, r.diff]]));
  assert.deepEqual(plain(got), { likes: [10, 4], comments: [null, null], shares: [3, null], saves: [4, null], clicks: [null, null] });
});

test('a big account does not decide which format wins', () => {
  const done = [
    post({ account: '@big', post_type: 'carousel', result_reach: 9000 }), post({ account: '@big', post_type: 'carousel', result_reach: 9000 }), post({ account: '@big', post_type: 'reel', result_reach: 12000 }),
    post({ account: '@small', post_type: 'reel', result_reach: 200 }), post({ account: '@small', post_type: 'carousel', result_reach: 100 }),
  ];
  const rows = page().kinds(context({ done }), 'format'), of = (n) => rows.find((r) => r.name === n);
  assert.ok(of('Carousel').reach > 5000 && of('Carousel').lift < 0);
  assert.ok(of('Reel or short').lift > 0.2);
});

test('hashtags count once a post, also from the first comment, and one post never wins', () => {
  const rows = page().kinds(context({ done: [post({ text: 'Hi #Reels #reels #1', comment: '#کراچی', result_reach: 50 })] }), 'tag');
  assert.deepEqual(plain(rows.map((r) => [r.name, r.n, r.lift]).sort()), [['#Reels', 1, null], ['#کراچی', 1, null]].sort());
});

test('goals say what is left and when followers get there', () => {
  const groups = [group('Instagram', '@a', [['2026-11-16', 1000, 500, 25], ['2026-12-16', 1300, 500, 25]])];
  const rows = page({ groups, goals: { followers: 1600, rate: 4.5, posts: 3, reach: 'x' }, posts: [post({}), post({ status: 'ready', date: '2026-12-20' })] }).goalRows();
  assert.deepEqual(plain(rows.map((r) => [r.k, r.cur, r.done, r.note])), [
    ['followers', 1300, false, '300 to go. At this pace: 2027-01-15'], ['rate', 5, true, 'Reached'], ['posts', 1, false, '2 to go in 16 days. 1 planned']]);
});

test('without records a goal asks for numbers, and a shrinking account gets no day', () => {
  assert.equal(page({ goals: { followers: 10 } }).goalRows()[0].note, 'Log numbers to see how far you are');
  const down = [group('Instagram', '@a', [['2026-11-16', 1000], ['2026-12-16', 900]])];
  assert.equal(page({ groups: down, goals: { followers: 1000 } }).goalRows()[0].note, '100 to go');
});

test('competitors are compared on shared platforms only', () => {
  const competitors = [{ id: 1, name: 'Rival', platform: 'Instagram', log: [{ date: '2026-12-01', followers: 100, posts: 5 }, { date: '2026-12-15', followers: 110, posts: null }] }];
  const groups = [group('Instagram', '@a', [['2026-12-08', 200], ['2026-12-16', 240]]), group('TikTok', '@t', [['2026-12-16', 5]])];
  const { rows } = page({ competitors, groups, posts: Array.from({ length: 4 }, () => post({})) }).rivals(context({ groups }));
  assert.deepEqual(plain(rows.map((r) => [r.name, Math.round(r.pct), r.week])), [['@a', 20, 1], ['Rival', 10, 5]]);
});

test('the new parts load after app.js and draw a page that is already open again', () => {
  const html = read('index.html');
  assert.ok(html.indexOf('src="analytics-more.js') > html.indexOf('src="app.js'));
  let drawn = 0;
  vm.runInNewContext(read('analytics-more.js'), { window: {}, document: { getElementById: () => ({}) }, renderStats: () => { drawn++; } });
  assert.equal(drawn, 1);
});

test('shares from the server are kept, and the page loads the new file', () => {
  assert.match(fn('cleanResultInfo'), /"likes","comments","shares"/);
  assert.match(read('index.html'), /analytics-more\.js\?v=\d+/);
  assert.match(read('sw.js'), /"\.\/analytics-more\.js"/);
  assert.doesNotMatch(read('analytics-more.js'), / style="| onclick=/);
});
