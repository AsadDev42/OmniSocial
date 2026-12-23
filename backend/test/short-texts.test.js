'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), vm = require('node:vm'), path = require('node:path');
const { execFileSync } = require('node:child_process'), { readFileSync } = require('node:fs');

/* Owner, Dec 24: no question window or page may hold a long text. */
const root = path.join(__dirname, '../..');
const { pages, questions } = JSON.parse(execFileSync(process.execPath,
  ['--expose-internals', 'scripts/long-texts.cjs', '10'], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 26 }));

const PAGE = 24, QUESTION = 22, ASK = 12;
/* Not read on a screen of the app: messages to other people, words for an AI model, word lists, exported files. */
const FILES = /^(funnel-templates|demo-data|reply-ai)\.js:/;
const OTHER = [
  /\{name\}|^Thanks? |^Thank you |^Happy to |^Our monthly |^Some links we send you |^Assalam|^Hi,/,
  /^You write |^You are a helper |^Write 3 caption |^Write one web page section |, then CSS\. |^List 10 real /,
  /smile happy|^followers follower |^massage |^how do i to /,
  /^3\. Upload everything |^- (Links shared|A step with|To bring leads)/, /^If you agree, \{\} can see that you opened/
];
const onScreen = pages.filter(p => !FILES.test(p.where) && !OTHER.some(r => r.test(p.text)));

test('no text on a page is longer than ' + PAGE + ' words', () => {
  assert.ok(onScreen.length > 300, 'the checker reads the app: ' + onScreen.length);
  assert.deepEqual(onScreen.filter(p => p.words > PAGE).map(p => p.words + ' ' + p.where + ' ' + p.text), []);
});

test('a question window asks one short question, with one short line under it', () => {
  assert.ok(questions.length > 100, 'the checker reads the questions: ' + questions.length);
  const all = questions.filter(q => !q.text.startsWith('Get your data from the server?'));
  assert.equal(all.length, questions.length - 1);
  assert.deepEqual(all.filter(q => q.words > QUESTION || q.ask > ASK).map(q => q.words + ' ' + q.where + ' ' + q.text), []);
});

test('what a person reads while connecting an account is short too', () => {
  const { OAUTH_SETUP } = require('../src/connect-catalog');
  const long = [], look = v => { if (typeof v === 'string') { if (v.split(/\s+/).length > PAGE) long.push(v); } else if (v && typeof v === 'object') Object.values(v).forEach(look); };
  look(OAUTH_SETUP);
  assert.ok(Object.keys(OAUTH_SETUP).length > 3); assert.deepEqual(long, []);
});

test('the news of a version is one short line', () => {
  const { notes } = JSON.parse(readFileSync(path.join(root, 'version.json'), 'utf8'));
  assert.ok(notes && notes.split(/\s+/).length <= PAGE, notes);
});

/* The window itself: its real code with a stand-in for the page. */
function show(msg, opts) {
  const src = readFileSync(path.join(root, 'app.js'), 'utf8'), from = src.indexOf('function askDialog('), to = src.indexOf('function askDone(');
  assert.ok(from > 0 && to > from);
  const seen = {}, el = id => seen[id] ||= { id, textContent: '', kids: [], classList: { toggle(c, on) { seen.red = on; } }, append(k) { this.kids.push(k); }, showModal() {}, focus() { seen.focus = id; }, select() {} };
  vm.runInNewContext('let askResolve=null;const askQueue=[];' + src.slice(from, to) + ';askDialog(msg,false,undefined,undefined,opts)', { msg, opts, document: { getElementById: el, createElement: () => ({}) } });
  const say = seen['ask-msg'];
  return { ask: say.textContent, more: say.kids.map(k => k.className + ': ' + k.textContent), ok: seen['ask-ok'].textContent, red: seen.red, focus: seen.focus };
}

test('the window shows the question first and what it means below it, as plain text', () => {
  const owner = show('Make Omar the main owner? Only they can give it back.', { okLabel: 'Make main owner' });
  assert.deepEqual(owner, { ask: 'Make Omar the main owner? ', more: ['ask-more: Only they can give it back.'], ok: 'Make main owner', red: false, focus: 'ask-ok' });
  assert.deepEqual(show('Leave this page?').more, []); assert.equal(show('Leave this page?').ok, 'Leave');
  assert.equal(show('Disconnect Meta?\n\nYour ads keep running.').ask, 'Disconnect Meta? ', 'no empty line between the two');
  assert.equal(show('Name of the set').ask, 'Name of the set');
  assert.deepEqual(show('Delete “<b>x</b>”? It is gone.').more, ['ask-more: It is gone.']);
});

test('where a mistake costs work, Cancel is the first choice', () => {
  assert.equal(show('Delete this project?', { safeDefault: true }).focus, 'ask-cancel');
  assert.equal(show('Delete this project?').focus, 'ask-ok');
});
