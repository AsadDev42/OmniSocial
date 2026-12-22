// Regression contract for GSD v107 DM (#s-inbox) & Comments (#s-comments) UX revamp.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..', '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

describe('v107 DM & Comments UX architecture contracts', () => {
  const indexHtml = read('index.html');
  const appJs = read('app.js');
  const metaJs = read('meta-inbox.js');
  const wtJs = read('walkthrough-2026-12-21.js');
  const wtCss = read('walkthrough-2026-12-21.css');
  const versionJson = JSON.parse(read('version.json'));

  it('keeps Messages and Comments as separate sidebar destinations', () => {
    assert.match(indexHtml, /<button[^>]+data-s="inbox"[^>]*>/, 'Messages sidebar button exists');
    assert.match(indexHtml, /<button[^>]+data-s="comments"[^>]*>/, 'Comments sidebar button exists');
    assert.match(indexHtml, /<section id="s-inbox"/, '#s-inbox section exists');
    assert.match(appJs, /section\.id="s-comments"/, '#s-comments section built separately');
  });

  it('builds symmetric Master-Detail workspaces with dedicated detail panes & docks', () => {
    assert.match(appJs, /id="inbox-workspace-dm"/);
    assert.match(appJs, /id="inbox-detail-dm"/);
    assert.match(appJs, /id="inbox-sources"/);
    assert.match(appJs, /id="inbox-workspace-comment"/);
    assert.match(appJs, /id="inbox-detail-comment"/);
    assert.match(appJs, /id="comments-sources"/);
    assert.match(appJs, /chat-send-btn/, 'visible Send button exists in composer');
    assert.match(appJs, /copyCommentForDM/, 'Comments has Copy for DM helper');
    assert.match(appJs, /insertInboxQuickReply/, 'Quick replies helper wired');
  });

  it('retires competing .wt-cardwrap overlay so app.js is single source of truth', () => {
    assert.doesNotMatch(wtJs, /wt-cardwrap/, 'walkthrough-2026-12-21.js must not inject competing .wt-cardwrap cards');
    assert.doesNotMatch(wtJs, /function quickActions\(/, 'duplicate quickActions() retired');
    assert.match(appJs, /DM_REACTIONS/, 'DM reactions managed directly in app.js');
    assert.match(appJs, /PLATFORM_REACTIONS/, 'Comment platform reactions preserved in app.js');
  });

  it('restores Meta Inbox panel cleanly when switching back from Comments to Messages', () => {
    assert.match(metaJs, /#inbox-sources/, 'meta-inbox.js docks into #inbox-sources');
    assert.match(metaJs, /lane === "messages" && inboxSources/, 'meta-inbox.js restores panel on return to Messages');
  });

  it('uses OmniSocial tokens cleanly with mobile drill-down and crisp sidebar alert pills', () => {
    assert.match(wtCss, /#nav button \.count\.alert/, 'sidebar alert badge pill height rule exists');
    assert.match(wtCss, /\.inbox-workspace\[data-thread-open="true"\]/, 'mobile focused drill-down rule exists');
    assert.match(wtCss, /\.inbox-item-plat-badge \.sup-plat/, 'corner platform badge centers .sup-plat');
    assert.doesNotMatch(appJs, /style="/, 'no inline style attributes in app.js');
  });

  it('matches forced-update version lockstep across all files', () => {
    const v = versionJson.version;
    assert.ok(Number(v) >= 107, 'version is >= 107');
    assert.equal(versionJson.cache, 'omnisocial-v' + v);
    assert.match(read('update-check.js'), new RegExp(`APP_VERSION\\s*=\\s*"${v}"`));
    assert.match(read('sw.js'), new RegExp(`CACHE\\s*=\\s*"omnisocial-v${v}"`));
    assert.match(read('docs/product/diagrams/technical-architecture.drawio'), new RegExp(`sw\\.js v${v}`));
    assert.match(indexHtml, new RegExp(`\\?v=${v}\\b`));
  });
});
