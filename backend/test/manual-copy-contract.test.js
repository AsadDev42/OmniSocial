const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const path = require('node:path');

test('actual manual copy formatter keeps a separate title, and distinguishes reply and length policies', () => {
  const app = fs.readFileSync(path.join(__dirname,'../../app.js'),'utf8');
  const from=app.indexOf('function manualYoutubeFields'), next=app.indexOf('function copyAllPlatforms',from);
  const start=app.indexOf('function copySelection'),end=app.indexOf('function paintCopyPreview',start);
  assert.ok(from>=0&&next>from&&start>=0&&end>start);
  const chosen=['YouTube','Mastodon','Instagram'];
  const fields={'p-platform':'YouTube','p-workspace':'','p-youtube-title':'Exact title',
    'p-type':'video','p-text':'Caption','p-comment':'a short follow-up'};
  const mastodon='M'.repeat(560)+'END';
  const chars=(v,n)=>Array.from(v).slice(0,n).join('');
  let titleError='';
  const select=new Function('document','copyDialog','preserveText','readComposerVariants','youtubeTitleApplies',
    'youtubeTitleIssue','MASTODON_PLATFORM','captionChoice','captionExcerpt','LIMITS','sliceChars','firstCommentLimit',
    app.slice(from,next)+app.slice(start,end)+'return copySelection;')(
    {getElementById:id=>({value:fields[id]})},
    {querySelectorAll:()=>chosen.map(value=>({value}))},
    s=>s,()=>({}),(_platform,kind)=>kind==='video',()=>titleError,'Mastodon',
    (platform,text)=>({text:platform==='Mastodon'?mastodon:text}),
    (_platform,text,n)=>chars(text,n),
    {YouTube:5000,Mastodon:500,Instagram:2200},chars,()=>6);
  let result=select();
  assert.equal(result.issue,'');
  assert.match(result.text,/YouTube title:\nExact title\n\nDescription:\nCaption/);
  assert.ok(result.text.includes(mastodon+'\n\nReply (paste in Mastodon): a short follow-up'));
  assert.match(result.text,/Instagram \(2200 chars\) ---\nCaption\n\nFirst comment: a shor$/);
  titleError='Invalid title.';
  result=select();
  assert.match(result.issue,/Uncheck YouTube/);
  assert.ok(!result.text.includes('Exact title'));
  chosen.shift();
  assert.equal(select().issue,'');
});
