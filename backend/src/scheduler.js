// Scheduler worker: waqt par ready posts publish queue mein, phir publish hook.
// Own-system native publish pehle hai: NATIVE_PUBLISH_URL set ho aur account
// native connected ho to post OmniSocial ke apnay publish service se jati hai.
// BulkPublish sirf legacy rasta hai (purani connected rows ke liye);
// BULKPUBLISH_API_KEY .env mein ho to us se publish ki koshish hoti hai.
// Dono na hon to post 'copy_paste' state mein chali jati hai (Asad khud copy karke lagaye).
// Baad mein key aa jaye to copy_paste wali posts khud publish ho jati hain.
// Post ka date/time Asia/Karachi waqt hai, server ka timezone jo bhi ho.

const TIME_ZONE = 'Asia/Karachi';
const STUCK_QUEUED_MINUTES = 15;
const schedulerState = { running: false, started_at: null, last_run_at: null, last_error: null, last_results: null };
const getSchedulerState = () => ({ ...schedulerState });

const karachiFmt = new Intl.DateTimeFormat('en-CA', {
  timeZone: TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

// Abhi ka Karachi waqt 'YYYY-MM-DD HH:MM' mein (post date/time se seedha compare)
function karachiNowString(now = new Date()) {
  const parts = Object.fromEntries(karachiFmt.formatToParts(now).map((p) => [p.type, p.value]));
  return `${String(parts.year).padStart(4, '0')}-${parts.month}-${parts.day} ${parts.hour}:${parts.minute}`; // Cycle 29 (732)
}
const karachiToday = (now = new Date()) => karachiNowString(now).slice(0, 10);
const hasVisible = (s) => /[^\s\p{M}\u00AD\u180E\u200C\u200D\u2800\u3164\uFE0E\uFE0F\uFFA0\u206A-\u206F\uFFF0-\uFFF8\u{E0000}-\u{E007F}]/u.test(String(s || '')); // Cycle 32 (797)
// Cycle 23 (607): provider tafseel grapheme par kat-ti hai
const sliceGraphemes = (t, n) => { // Cycle 33 (819): lazy katai
  const s = String(t || '');
  if (n <= 0) return '';
  const seg = typeof Intl !== 'undefined' && Intl.Segmenter
    ? new Intl.Segmenter('ur', { granularity: 'grapheme' }) : null;
  if (!seg) return [...s].slice(0, n).join('');
  let out = '', c = 0;
  for (const part of seg.segment(s)) { if (c++ >= n) break; out += part.segment; }
  return out;
};

// Cycle 15 (399): schedule ka waqt post ke apnay timezone mein hai.
// Dubai 09:00 wali post Karachi 10:00 par due hai, New York 20:00
// wali aglay din Karachi subah. Pehle har waqt Karachi samjha jata
// tha, timezone wala khaana sirf dikhawa tha.
const POST_TIMEZONES = ['Asia/Karachi', 'Asia/Dubai', 'Europe/London',
  'America/New_York', 'America/Los_Angeles', 'UTC'];
const zonedFmtCache = new Map();
function zonedParts(date, timeZone) {
  if (!zonedFmtCache.has(timeZone)) {
    zonedFmtCache.set(timeZone, new Intl.DateTimeFormat('en-CA', {
      timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    }));
  }
  return Object.fromEntries(zonedFmtCache.get(timeZone)
    .formatToParts(date).map((p) => [p.type, p.value]));
}
function zonedToday(timeZone, now = new Date()) {
  const tz = POST_TIMEZONES.includes(timeZone) ? timeZone : TIME_ZONE;
  const p = zonedParts(now, tz);
  return `${String(p.year).padStart(4, '0')}-${p.month}-${p.day}`; // Cycle 29 (732)
}
// Post ka date/time (apnay timezone mein) Karachi ke 'YYYY-MM-DD HH:MM'
// mein badlo, taake due wala compare aik hi ghari par ho.
function postDueKarachi(post) {
  if (!post || !post.date) return '';
  // Cycle 23 (608): purani kharab date/time wali row poora due round
  // nahi girati. Wo due nahi mani jati, baqi posts chalti rehti hain.
  const dm = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(post.date));
  const time = post.time || '09:00';
  const tm = /^(\d{2}):(\d{2})$/.exec(String(time));
  if (!dm || !tm || Number(tm[1]) > 23 || Number(tm[2]) > 59) return '9999-12-31 23:59';
  // Cycle 29 (732): Date.UTC saal 0-99 ko 1900s bana deta hai,
  // is liye asal saal setUTCFullYear se lagta hai.
  const utcMs = (y, mo, d, h = 0, mi = 0) => {
    const x = new Date(Date.UTC(2000, mo, d, h, mi)); x.setUTCFullYear(y); return x.getTime();
  };
  const check = new Date(utcMs(Number(dm[1]), Number(dm[2]) - 1, Number(dm[3])));
  if (check.getUTCFullYear() !== Number(dm[1]) || check.getUTCMonth() !== Number(dm[2]) - 1
      || check.getUTCDate() !== Number(dm[3])) return '9999-12-31 23:59';
  const tz = POST_TIMEZONES.includes(post.timezone) ? post.timezone : TIME_ZONE;
  if (tz === TIME_ZONE) return `${post.date} ${time}`;
  // UTC andaza lagao, phir us timezone ka asal offset nikaal kar theek karo
  let guess = new Date(`${post.date}T${time}:00Z`);
  for (let i = 0; i < 2; i++) {
    const p = zonedParts(guess, tz);
    const asUtc = utcMs(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute);
    const want = utcMs(+post.date.slice(0, 4), +post.date.slice(5, 7) - 1,
      +post.date.slice(8, 10), +time.slice(0, 2), +time.slice(3, 5));
    guess = new Date(guess.getTime() + (want - asUtc));
  }
  // Cycle 22 (575): DST gap wala waqt (maslan New York 02:30 jo us
  // din hai hi nahi) pehle ghanta peeche ya aagay ja girta tha,
  // shehar ke hisaab se alag. Ab agla asal waqt lagta hai (03:00).
  // Dohra waqt (fall-back) pehli dafa wala hai, ye tay hai.
  const wantMs = utcMs(+post.date.slice(0, 4), +post.date.slice(5, 7) - 1,
    +post.date.slice(8, 10), +time.slice(0, 2), +time.slice(3, 5));
  const gp = zonedParts(guess, tz);
  const guessWall = utcMs(+gp.year, +gp.month - 1, +gp.day, +gp.hour, +gp.minute);
  for (let i = guessWall === wantMs ? 999 : -180; i <= 180; i++) {
    const cand = new Date(guess.getTime() + i * 60000);
    const p = zonedParts(cand, tz);
    const wall = utcMs(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute);
    if (wall >= wantMs) { guess = cand; break; }
  }
  return karachiNowString(guess);
}

function duePosts(db, env = process.env, now = new Date()) {
  // Cycle 15 (398): published wali row hamesha ke liye nahi rokti.
  // Publish ke baad post edit/reschedule ho (updated_at aagay) to
  // nayi shakl dobara due hai, warna Cycle 10 wala wada jhoota tha.
  // Cycle 15 (399): date Karachi aaj tak ki rows ati hain, asal due
  // waqt post ke timezone se badal kar neeche JS mein check hota hai
  // (chunay hue saaray timezone Karachi se peeche ya barabar hain).
  // Cycle 16 (427): fail ginati sirf aakhri edit ke baad wali hai
  // Cycle 19 (522): pehli 500 rows mustaqbil-timezone/copy-paste hon
  // to peeche wali due post bhool nahi jati, hisso mein aagay parho
  const dueQuery = (offset) => db.prepare(
    `SELECT * FROM posts WHERE status = 'ready' AND date != '' AND date <= ?
     AND id NOT IN (
       SELECT post_id FROM publish_queue
       WHERE (state = 'queued'
              AND NOT (created_at <= datetime('now', '-${STUCK_QUEUED_MINUTES} minutes')))
          OR (state = 'published' AND COALESCE(processed_at, created_at) >= posts.updated_at)
     )
     AND id NOT IN (
       SELECT q.post_id FROM publish_queue q JOIN posts p ON p.id = q.post_id
       WHERE q.state = 'failed' AND q.detail NOT LIKE 'stuck-queued-recovered:%'
       GROUP BY q.post_id
       HAVING (SUM(CASE WHEN q.processed_at >= p.updated_at THEN 1 ELSE 0 END) >= 3
               OR MAX(q.processed_at) > datetime('now', '-1 hour'))
         AND MAX(q.processed_at) >= p.updated_at
     )
     ORDER BY date, time, id LIMIT 500 OFFSET ?`
  ).all(karachiToday(now), offset);
  // Cycle 14 (372/373): copy_paste mein atki post sirf edit par nahi
  // khulti. Account connect ho jaye, kai account wala masla hal ho
  // jaye ya key aa jaye to guard dobara check hota hai; guard ab bhi
  // fail ho to har minute nayi copy_paste row nahi banti. Failed
  // wali post edit ke baad (updated_at aagay) dobara due hoti hai,
  // upar wali query mein yehi shart hai.
  const out = [];
  for (let offset = 0; ; offset += 500) { // Cycle 27 (701): pehle saari due, phir tartib
    const rows = dueQuery(offset);
    if (!rows.length) break;
    for (const post of rows) {
    if (postDueKarachi(post) > karachiNowString(now)) continue; // Cycle 15 (399)
    const cp = db.prepare(
      `SELECT detail, created_at FROM publish_queue
       WHERE post_id = ? AND state = 'copy_paste' ORDER BY id DESC LIMIT 1`).get(post.id);
    if (cp && cp.created_at >= post.updated_at) {
      const staleDays = Math.floor((new Date(karachiToday(now) + 'T00:00:00Z')
        - new Date(postDueKarachi(post).slice(0, 10) + 'T00:00:00Z')) / 86400000);
      if (staleDays > 7) continue;
      if (!publishGuard(db, post, env).ok) continue;
    }
    out.push(post);
    }
    if (rows.length < 500) break;
  }
  // Cycle 27 (701): scheduler bhi asal due waqt ki tartib mein
  // publish karta hai, date/time string ki tartib mein nahi.
  // New York wali kal ki post Karachi subah wali se pehle nahi jati.
  out.sort((a, b) => {
    const da = postDueKarachi(a), dbb = postDueKarachi(b);
    return da < dbb ? -1 : da > dbb ? 1 : a.id - b.id;
  });
  return out.slice(0, 50);
}

// Atki hui queued entries (process beech mein band ho gaya ho) failed mark karo
// taake post dobara due ho sakay; detail marker ki wajah se ye asal failed
// attempts mein ginni nahi jatin (1 ghantay wali rukawat nahi lagti).
function recoverStuckQueued(db) {
  return db.prepare(
    `UPDATE publish_queue
     SET state = 'failed',
         detail = 'stuck-queued-recovered: ${STUCK_QUEUED_MINUTES} minute se queued atki thi, dobara koshish hogi',
         processed_at = strftime('%Y-%m-%d %H:%M:%f', 'now')
     WHERE state = 'queued' AND created_at <= datetime('now', '-${STUCK_QUEUED_MINUTES} minutes')`
  ).run().changes;
}

// BulkPublish jawab ki jaanch: HTTP 200 par bhi JSON-RPC error / isError ho to
// published NAHI mana jata (false published se bachao). SSE (data: ...) bhi samjhta hai.
function parsePublishResponse(text, label = 'BulkPublish') {
  const trimmed = String(text || '').trim();
  if (!trimmed) return { ok: false, detail: `${label} ka jawab khali aya` };
  let payload = null;
  try { payload = JSON.parse(trimmed); } catch {
    const dataLines = trimmed.split('\n').filter((l) => l.startsWith('data:')).map((l) => l.slice(5).trim());
    for (const line of dataLines.reverse()) {
      try { payload = JSON.parse(line); break; } catch { /* agli line */ }
    }
  }
  if (!payload || typeof payload !== 'object') {
    return { ok: false, detail: `${label} ka jawab samajh nahi aya, published nahi mana` };
  }
  if (payload.error) {
    const msg = payload.error.message || JSON.stringify(payload.error);
    return { ok: false, detail: `${label} error: ${sliceGraphemes(msg, 300)}` }; // Cycle 23 (607)
  }
  const result = payload.result;
  if (result && ((result.isError && !(typeof result.isError === 'string' && result.isError.trim().toLowerCase() === 'false')) || result.error)) { // Cycle 31 (786)
    const contentText = Array.isArray(result.content)
      ? result.content.map((c) => c && c.text).filter(Boolean).join(' ') : '';
    const msg = (result.error && (result.error.message || result.error)) || contentText || 'tool error';
    return { ok: false, detail: `${label} error: ${sliceGraphemes(msg, 300)}` }; // Cycle 23 (607)
  }
  // Cycle 31 (786): "false" string bhi nakami hai, sirf boolean
  // false dekhna kaafi nahi tha. Asal contract 70 par confirm hoga,
  // tab tak saaf nakami wali shakl published nahi mani jati.
  const falseLike = (v) => v === false || v === 0 // Cycle 33 (816)
    || (typeof v === 'string'
      && ['false', 'no', '0', 'failed', 'failure', 'error', 'rejected'].includes(v.trim().toLowerCase()));
  const trueLike = (v) => v === true || v === 1 // Cycle 34 (837): ok:1 bhi tasdeeq hai, connect jaisa
    || (typeof v === 'string' && v.trim().toLowerCase() === 'true');
  // Cycle 9 (254): result:null ya ok:false wala jawab bhi published
  // mana jata tha. Asal result object ya ok/success true lazmi hai.
  if (falseLike(payload.ok) || falseLike(payload.success)
      || falseLike(payload.published) || falseLike(payload.posted)) { // Cycle 32 (804)
    return { ok: false, detail: `${label} ne ok:false bheja, published nahi mana` };
  }
  // Cycle 14 (374): result ke andar ok:false / status:failed bhi
  // nakami hai, sirf bahar wala ok dekhna kaafi nahi tha
  if (result && typeof result === 'object' && !Array.isArray(result)
      && (falseLike(result.ok) || falseLike(result.success)
        || falseLike(result.published) || falseLike(result.posted) // Cycle 32 (804)
        || ['failed', 'error', 'rejected'].includes(String(result.status || '').toLowerCase()))) {
    return { ok: false, detail: `${label} ne nakami bheji, published nahi mana` };
  }
  // Cycle 18 (484): scheduled/pending ka matlab publish ho gayi nahi
  // hai. Posted sirf asal publish par lagta hai.
  // Cycle 19 (502): cancelled/in-progress/not-published jaisi haalat
  // bhi publish nahi hai, aur haalat andar wali shakl mein bhi ho sakti hai
  // Cycle 20 (527): andar wali shakl mein ok:false/error bhi nakami hai
  // Cycle 34 (837): content mein JSON array ayi ho to us ke andar
  // wali nakami bhi nakami hai, array dekh kar chhor nahi dete
  const innerRaw = [result && result.structuredContent,
    ...(result && Array.isArray(result.content) ? result.content.map((c) => {
      try { return JSON.parse(c && c.text); } catch { return null; } }) : [])];
  const innerObjs = innerRaw.flatMap((o) => Array.isArray(o) ? o : [o])
    .filter((o) => o && typeof o === 'object' && !Array.isArray(o));
  if (innerObjs.some((o) => falseLike(o.ok) || falseLike(o.success) || o.error
      || falseLike(o.connected) || falseLike(o.published) || falseLike(o.posted))) { // Cycle 31 (786) + Cycle 32 (804)
    return { ok: false, detail: `${label} ne nakami bheji, published nahi mana` };
  }
  // Cycle 24 (634): aik jagah published aur doosri jagah failed/
  // awaiting_review ho to takrao published nahi mana jata. Saaf
  // "Error:" wala text bhi kamyabi nahi hai.
  const allStatuses = [payload.status, result && result.status,
    ...innerObjs.map((o) => o.status)]
    .filter((x) => x !== undefined && x !== null && x !== '')
    .map((x) => String(x).toLowerCase().replace(/[\s-]+/g, '_'));
  const goodStatuses = ['published', 'posted', 'success', 'succeeded',
    'complete', 'completed', 'done', 'live'];
  if (allStatuses.some((x) => !goodStatuses.includes(x))) {
    return { ok: false, detail: `${label} ne publish confirm nahi ki (haal: ${allStatuses.find((x) => !goodStatuses.includes(x))}), published nahi mana` };
  }
  const plainTexts = result && Array.isArray(result.content)
    ? result.content.map((c) => c && typeof c.text === 'string' ? c.text.trim() : '')
      .filter((t) => t && !t.startsWith('{') && !t.startsWith('[')) : [];
  // Cycle 34 (837): "Publish failed", "Unable to publish", "Not
  // published yet" saaf nakami hai, kamyabi nahi mani jati
  const plainFail = (t) => /^(error|failed|failure|unable|rejected|denied)\b/i.test(t)
    // Cycle 35 (862): not posted / unsuccessful / disconnected
    // wali saaf nakami bhi kamyabi nahi hai
    || /\b(failed to publish|publish(?:ing)? failed|not published|not posted|unable to publish|could not publish|cannot publish|could not be posted|post failed|publish(?:ing)? unsuccessful|post rejected|account disconnected|not complete)\b/i.test(t);
  if (plainTexts.some(plainFail)) {
    return { ok: false, detail: `${label} error: ${sliceGraphemes(plainTexts.find(plainFail), 300)}` };
  }
  const nestedStatus = (result && result.structuredContent && result.structuredContent.status)
    || (result && Array.isArray(result.content) ? (() => {
      for (const c of result.content) {
        try { const inner = JSON.parse(c && c.text); if (inner && inner.status) return inner.status; } catch { /* text hai */ }
      } return '';
    })() : '');
  const statusWord = String((result && result.status) || payload.status || nestedStatus || '')
    .toLowerCase().replace(/[\s-]+/g, '_');
  if (['scheduled', 'pending', 'queued', 'processing', 'draft', 'cancelled', 'canceled',
    'in_progress', 'not_published', 'unpublished', 'partially_failed', 'partial',
    'failed_to_publish', 'errored', 'rejected', 'failed', 'error'].includes(statusWord)) {
    return { ok: false, detail: `${label} ne abhi publish nahi ki (haal: ${statusWord}), published nahi mana` };
  }
  // Cycle 21 (554): anjaan haalat (awaiting_review, blocked waghera)
  // published nahi hai. Haalat ayi hai to sirf pehchani hui kamyabi
  // wali haalat hi published hai; haalat na ho to purani ok/result
  // wali shakl neeche waisi hi chalti hai.
  if (statusWord && !['published', 'posted', 'success', 'succeeded', 'complete', 'completed', 'done', 'live'].includes(statusWord)) {
    return { ok: false, detail: `${label} ne publish confirm nahi ki (haal: ${statusWord}), published nahi mana` };
  }
  if (falseLike(payload.connected) || (result && falseLike(result.connected))) { // Cycle 31 (786)
    return { ok: false, detail: `${label} ne connected nahi bataya, published nahi mana` };
  }
  // Cycle 11 (301): result:[] bhi published mana jata tha, array result nahi hai
  if ((!result || typeof result !== 'object' || Array.isArray(result))
      && !trueLike(payload.ok) && !trueLike(payload.success)
      && !trueLike(payload.published) && !trueLike(payload.posted) // Cycle 34 (837)
      && !goodStatuses.includes(String(payload.status || '').toLowerCase().replace(/[\s-]+/g, '_'))) { // Cycle 31 (786)
    return { ok: false, detail: `${label} jawab mein result nahi hai, published nahi mana` };
  }
  // Provider post ki pehchan de to wo bhi pakro, taake queue detail
  // mein save ho aur baad mein asal post tak pahuncha ja sakay.
  // JSON-RPC envelope wala id (hamari request ki pehchan) post id
  // nahi hai, wo kabhi nahi liya jata.
  const pick = (obj) => {
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return {};
    const id = obj.post_id ?? obj.postId ?? obj.provider_post_id ?? obj.id;
    const url = obj.post_url ?? obj.postUrl ?? obj.permalink ?? obj.url;
    return {
      // Cycle 27 (702): newline/control wali pehchan detail ki
      // line tor kar jhooti doosri line nahi banati.
      provider_post_id: (typeof id === 'string' || typeof id === 'number') && String(id)
        && !/[\u0000-\u001F\u007F-\u009F\u061C\u200B\u200E\u200F\u202A-\u202E\u2060\u2066-\u2069\uFEFF]/.test(String(id))
        ? sliceGraphemes(id, 200) : undefined,
      // Cycle 26 (675): newline/backslash wala link parser aik
      // shakl samajhta tha, detail mein doosri save hoti thi.
      // Asal href hi jata hai, ajeeb harf wala link nahi jata.
      provider_post_url: typeof url === 'string' && url.length <= 500
        && !/[\u0000-\u001F\u007F\\]/.test(url)
        ? (() => { try { const u = new URL(url);
            return ['http:', 'https:'].includes(u.protocol) && !u.username && !u.password
              && u.href.length <= 500 ? u.href : undefined; }
          catch { return undefined; } })() : undefined, // Cycle 19 (502): password wala link detail mein nahi jata
    };
  };
  let found = pick(result && result.structuredContent);
  if (!found.provider_post_id && !found.provider_post_url) found = pick(result);
  if ((!found.provider_post_id || !found.provider_post_url)
      && result && Array.isArray(result.content)) {
    for (const c of result.content) {
      if (!c || typeof c.text !== 'string') continue;
      try {
        const inner = pick(JSON.parse(c.text));
        found = { provider_post_id: found.provider_post_id || inner.provider_post_id,
          provider_post_url: found.provider_post_url || inner.provider_post_url };
      } catch {
        const m = c.text.match(/https?:\/\/[^\s"']+/);
        // Cycle 20 (527): text wala link bhi jaanch kar, password wala nahi
        if (m && !found.provider_post_url) {
          const cleanUrl = m[0].replace(/[).,!?;]+$/, '');
          try { const u = new URL(cleanUrl);
            if (['http:', 'https:'].includes(u.protocol) && !u.username && !u.password
                && cleanUrl.length <= 500 && !cleanUrl.includes('\\')) found.provider_post_url = u.href; // Cycle 26 (675)
          } catch { /* kharab link detail mein nahi */ }
        }
      }
    }
  }
  // Native service jawab top-level par post_id/post_url deta hai.
  // Envelope wala id (request pehchan) yahan bhi kabhi nahi liya jata,
  // sirf post wali pehchan walay field dekhe jatay hain.
  if (!found.provider_post_id || !found.provider_post_url) {
    const top = pick({ post_id: payload.post_id ?? payload.postId
        ?? payload.provider_post_id,
      post_url: payload.post_url ?? payload.postUrl ?? payload.permalink });
    found = { provider_post_id: found.provider_post_id || top.provider_post_id,
      provider_post_url: found.provider_post_url || top.provider_post_url };
  }
  const detail = `${label} se publish ho gayi`
    + (found.provider_post_id ? ` | provider_post_id: ${found.provider_post_id}` : '')
    + (found.provider_post_url ? ` | provider_post_url: ${found.provider_post_url}` : '');
  return { ok: true, detail, ...found };
}

function effectiveText(post) {
  // Cycle 14 (382): post apnay platform ki variant shakl mein jati
  // hai. X wali post par X variant likha ho aur scheduler asal lamba
  // caption bhej de to ghalat baat publish hoti thi.
  try {
    const v = typeof post.variants === 'string' ? JSON.parse(post.variants || '{}') : post.variants;
    // Cycle 22 (581): LinkedIn Page par Profile variant bhi hai
    const own = v && typeof v === 'object'
      ? (v[post.platform] || (post.platform === 'LinkedIn Page' ? v['LinkedIn Profile'] : '')) : '';
    if (typeof own === 'string' && hasVisible(own)) return own; // Cycle 32 (797): variant asal shakl mein publish/share hoti hai
  } catch { /* kharab variants par asal text */ }
  return post.text;
}
// BulkPublish asal contract (2026-12-12 docs se confirm, Issue 70):
// - Hosted MCP https://mcp.bulkpublish.com/mcp, Streamable HTTP,
//   Authorization: Bearer bp_... key bhi chalti hai (OAuth interactive
//   clients ke liye hai). Source: bulkpublish.com/integrations/mcp-server
//   aur @bulkpublish/mcp-server README (mcpservers.org par).
// - create_post arguments: content, channels [{channelId:number,
//   platform:string}], status "draft"|"scheduled", scheduledAt ISO 8601,
//   timezone IANA, mediaFileIds number[], platformSpecific._firstComment,
//   postTypeOverrides, postFormat. Purane andaza field (text, account,
//   external_account_id, post_type, first_comment, media, scheduled_at,
//   publish_immediately, idempotency_key) docs mein NAHI hain, hata diye.
// - Foran publish ka tareeqa: create_post status "draft", phir
//   publish_post {postId}. channelId list_channels se ata hai, andaza
//   kabhi nahi lagta.
// - Ab bhi confirm NAHI (asal account chahiye): list_channels ke jawab
//   mein handle wala field ka naam, create/publish jawab ki exact shakl,
//   initialize handshake lazmi hai ya nahi. Is liye jawab ki jaanch
//   sakht hai: publish confirm na ho to published kabhi nahi mana jata.
const BULKPUBLISH_PLATFORMS = {
  Instagram: 'instagram', 'Facebook Page': 'facebook',
  'LinkedIn Profile': 'linkedin', 'LinkedIn Page': 'linkedin',
  YouTube: 'youtube', TikTok: 'tiktok', 'X (Twitter)': 'x',
  Threads: 'threads', Pinterest: 'pinterest', Snapchat: 'snapchat',
  'Telegram Channel': 'telegram', Discord: 'discord',
  'Google Business Profile': 'gmb', Bluesky: 'bluesky',
  Mastodon: 'mastodon', Tumblr: 'tumblr',
  // Facebook Group, WhatsApp Business, Reddit BulkPublish ki 15
  // platform list mein nahi hain: ye copy-paste/manual rehtay hain.
};
const bulkpublishPlatform = (p) => BULKPUBLISH_PLATFORMS[p] || null;

// MCP jawab se andar wala object nikalo (structuredContent ya
// content[0].text mein JSON). Shakl confirm nahi, is liye dono.
function mcpInner(text) {
  let payload = null;
  try { payload = JSON.parse(String(text || '').trim()); } catch {
    const lines = String(text || '').split('\n')
      .filter((l) => l.startsWith('data:')).map((l) => l.slice(5).trim());
    for (const line of lines.reverse()) {
      try { payload = JSON.parse(line); break; } catch { /* agli */ }
    }
  }
  if (!payload || typeof payload !== 'object') return null;
  const result = payload.result;
  if (result && typeof result === 'object' && !Array.isArray(result)) {
    if (result.structuredContent && typeof result.structuredContent === 'object') {
      return result.structuredContent;
    }
    if (Array.isArray(result.content)) {
      for (const c of result.content) {
        if (c && typeof c.text === 'string') {
          try { return JSON.parse(c.text); } catch { /* text hai */ }
        }
      }
    }
    return result;
  }
  return payload;
}
const asChannelArray = (inner) => {
  if (Array.isArray(inner)) return inner;
  if (inner && typeof inner === 'object') {
    for (const k of ['channels', 'accounts', 'data', 'items', 'results']) {
      if (Array.isArray(inner[k])) return inner[k];
    }
  }
  return null;
};
const channelIdOf = (c) => {
  const raw = c && (c.channelId ?? c.channel_id ?? c.id);
  const n = typeof raw === 'number' ? raw
    : typeof raw === 'string' && /^\d+$/.test(raw.trim()) ? Number(raw.trim()) : NaN;
  return Number.isSafeInteger(n) && n > 0 ? n : null;
};
const normHandle = (v) => String(v || '').trim().normalize('NFC')
  .toLowerCase().replace(/^@+/, '');


// Native (own-system) publish: OmniSocial ka apna publish service
// (NATIVE_PUBLISH_URL) platform par post lagata hai. Ye koi third-party
// publishing service nahi hai; service set na ho to sach copy-paste hai,
// jhoota published kabhi nahi. Jawab ki jaanch BulkPublish wali hi sakht
// hai: saaf tasdeeq na ho to published nahi mana jata.
const nativePublishUrl = (env = process.env) => String(env.NATIVE_PUBLISH_URL || '').trim();
function nativeUrlOk(url) {
  try {
    const u = new URL(url);
    return !u.username && !u.password
      && (u.protocol === 'https:' || ['localhost', '127.0.0.1', '[::1]'].includes(u.hostname));
  } catch { return false; }
}

async function publishNative(post, env = process.env, opts = {}) {
  const url = nativePublishUrl(env);
  if (!url) {
    return { state: 'copy_paste',
      detail: 'Native publish is not configured on this backend (NATIVE_PUBLISH_URL is not set), copy-paste mode' };
  }
  if (!nativeUrlOk(url)) {
    return { state: 'failed', detail: 'NATIVE_PUBLISH_URL https hona chahiye, key http par nahi bheji' };
  }
  if (post.date && postDueKarachi(post) > karachiNowString(opts.now || new Date())) {
    return { state: 'copy_paste', detail: 'Post ka waqt abhi nahi aya, due honay par publish hogi' };
  }
  const rawTimeout = env.NATIVE_PUBLISH_TIMEOUT_MS;
  const timeoutNum = typeof rawTimeout === 'number' && Number.isInteger(rawTimeout)
    ? rawTimeout
    : typeof rawTimeout === 'string' && /^\d+$/.test(rawTimeout.trim())
      ? Number(rawTimeout.trim()) : NaN;
  const timeoutMs = Number.isFinite(timeoutNum)
    ? Math.min(60000, Math.max(100, timeoutNum)) : 15000;
  const key = env.NATIVE_PUBLISH_API_KEY || '';
  try {
    const res = await fetch(url, {
      method: 'POST',
      redirect: 'error', // key redirect par nahi jati, BulkPublish jaisa usool
      headers: { 'Content-Type': 'application/json',
        ...(key ? { Authorization: `Bearer ${key}` } : {}) },
      signal: AbortSignal.timeout(timeoutMs),
      body: JSON.stringify({
        platform: post.platform,
        account: post.account || (opts.connection && opts.connection.handle) || '',
        external_account_id: (opts.connection && opts.connection.external_account_id) || '',
        content: effectiveText(post),
        comment: post.comment || '',
        media: post.media || '',
        post_type: post.post_type || 'post',
        timezone: POST_TIMEZONES.includes(post.timezone) ? post.timezone : 'Asia/Karachi',
        date: post.date || '', time: post.time || '',
      }),
    });
    let text;
    if (res.body && typeof res.body.getReader === 'function') {
      const reader = res.body.getReader(); const chunks = []; let total = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        total += value.byteLength;
        if (total > 1000000) {
          await reader.cancel().catch(() => {});
          throw new Error('Native publish service ka jawab bohat bara hai, published nahi mana');
        }
        chunks.push(Buffer.from(value));
      }
      text = Buffer.concat(chunks).toString('utf8');
    } else {
      text = typeof res.text === 'function' ? await res.text()
        : JSON.stringify(await res.json().catch(() => null));
      if (text.length > 1000000) {
        throw new Error('Native publish service ka jawab bohat bara hai, published nahi mana');
      }
    }
    if (key && key.length >= 8) text = text.split(key).join('[key chhupa di]');
    if (!res.ok) {
      return { state: 'failed',
        detail: `Native publish service jawab: ${res.status} ${sliceGraphemes(text, 200)}`.trim() };
    }
    const parsed = parsePublishResponse(text, 'Native');
    if (!parsed.ok) return { state: 'failed', detail: parsed.detail };
    const detail = 'Native publish confirmed'
      + (parsed.provider_post_id ? ` | provider_post_id: ${parsed.provider_post_id}` : '')
      + (parsed.provider_post_url ? ` | provider_post_url: ${parsed.provider_post_url}` : '');
    return { state: 'published', detail,
      provider_post_id: parsed.provider_post_id,
      provider_post_url: parsed.provider_post_url };
  } catch (e) {
    const timedOut = e.name === 'TimeoutError' || e.name === 'AbortError';
    return {
      state: 'failed',
      detail: timedOut ? `Publish timeout (${timeoutMs}ms) ho gaya`
        : sliceGraphemes(e.message, 400),
    };
  }
}

async function publishPost(post, env = process.env, opts = {}) {
  // Native connection ki post native rastay se jati hai, legacy key se nahi
  if (opts.provider === 'native' || (opts.connection && opts.connection.provider === 'native')) {
    return publishNative(post, env, opts);
  }
  const key = env.BULKPUBLISH_API_KEY;
  if (!key) return { state: 'copy_paste', detail: 'API key nahi hai, copy-paste mode' };
  const platform = bulkpublishPlatform(post.platform);
  if (!platform) {
    return { state: 'copy_paste',
      detail: `${post.platform} BulkPublish par nahi hai, copy-paste mode` };
  }
  // Waqt abhi nahi aya to provider par scheduled post nahi banatay:
  // OmniSocial scheduler due honay par khud bhejay ga, warna do jagah
  // schedule hokar post do dafa ja sakti hai.
  if (post.date && postDueKarachi(post) > karachiNowString(opts.now || new Date())) {
    return { state: 'copy_paste', detail: 'Post ka waqt abhi nahi aya, due honay par publish hogi' };
  }
  const url = env.BULKPUBLISH_API_URL || 'https://mcp.bulkpublish.com/mcp';
  // Cycle 9 (253): API key http par saaf safar nahi karti (localhost test chalta hai)
  let urlOk = false;
  try { const u = new URL(url);
    urlOk = !u.username && !u.password && (u.protocol === 'https:' || ['localhost', '127.0.0.1', '[::1]'].includes(u.hostname)); // Cycle 12 (333) + Cycle 31 (785)
  } catch { urlOk = false; }
  if (!urlOk) return { state: 'failed', detail: 'BULKPUBLISH_API_URL https hona chahiye, key http par nahi bheji' };
  // Cycle 23 (609): timeout sirf asal decimal number hai
  const rawTimeout = env.BULKPUBLISH_TIMEOUT_MS;
  const timeoutNum = typeof rawTimeout === 'number' && Number.isInteger(rawTimeout)
    ? rawTimeout
    : typeof rawTimeout === 'string' && /^\d+$/.test(rawTimeout.trim())
      ? Number(rawTimeout.trim()) : NaN;
  const timeoutMs = Number.isFinite(timeoutNum)
    ? Math.min(60000, Math.max(100, timeoutNum)) : 15000;
  let rpcId = 0;
  // Aik MCP tools/call, saari purani hifazat ke saath: redirect par key
  // nahi jati, jawab 1MB had mein, key jawab mein wapis aye to chhupa di.
  const callTool = async (name, args) => {
    const res = await fetch(url, {
      method: 'POST',
      redirect: 'error', // Cycle 24 (630)
      headers: { 'Content-Type': 'application/json',
        Accept: 'application/json, text/event-stream',
        Authorization: `Bearer ${key}` },
      signal: AbortSignal.timeout(timeoutMs),
      body: JSON.stringify({ jsonrpc: '2.0', id: ++rpcId,
        method: 'tools/call', params: { name, arguments: args } }),
    });
    let text;
    if (res.body && typeof res.body.getReader === 'function') {
      const reader = res.body.getReader(); const chunks = []; let total = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        total += value.byteLength;
        if (total > 1000000) {
          await reader.cancel().catch(() => {});
          throw new Error('BulkPublish ka jawab bohat bara hai, published nahi mana');
        }
        chunks.push(Buffer.from(value));
      }
      text = Buffer.concat(chunks).toString('utf8');
    } else {
      text = typeof res.text === 'function' ? await res.text()
        : JSON.stringify(await res.json().catch(() => null));
      if (text.length > 1000000) {
        throw new Error('BulkPublish ka jawab bohat bara hai, published nahi mana');
      }
    }
    // Chhoti key (test wali 'k') har lafz mein ghus kar jawab kharab
    // kar deti hai; asal bp_ key lambi hoti hai, wahi chhupti hai
    if (key && key.length >= 8) text = text.split(key).join('[key chhupa di]');
    if (!res.ok) {
      throw new Error(`BulkPublish jawab: ${res.status} ${sliceGraphemes(text, 200)}`.trim());
    }
    return text;
  };
  // Tool jawab ki nakami (JSON-RPC error / isError / khali) pakro
  const toolError = (text) => {
    const parsed = parsePublishResponse(text);
    // parsePublishResponse publish-confirm par sakht hai; yahan sirf
    // saaf nakami wali shaklain error hain, baqi andar wala object dekho
    if (/^(BulkPublish error|BulkPublish ka jawab khali|BulkPublish ka jawab samajh)/.test(parsed.detail)) {
      return parsed.detail;
    }
    return null;
  };
  try {
    // 1) list_channels: asal channelId yahin se, andaza kabhi nahi
    const listText = await callTool('list_channels', {});
    const listErr = toolError(listText);
    if (listErr) return { state: 'failed', detail: listErr };
    const channels = asChannelArray(mcpInner(listText));
    if (!channels) {
      return { state: 'failed',
        detail: 'BulkPublish list_channels ka jawab samajh nahi aya, published nahi mana' };
    }
    const candidates = channels.filter((c) => c && typeof c === 'object'
      && String(c.platform || '').trim().toLowerCase() === platform
      && channelIdOf(c) !== null);
    if (!candidates.length) {
      return { state: 'failed',
        detail: `BulkPublish mein ${post.platform} ka koi channel nahi mila, pehle wahan account connect karo` };
    }
    const extRaw = (opts.connection && opts.connection.external_account_id)
      || post.external_account_id || '';
    const extId = /^\d+$/.test(String(extRaw).trim()) ? Number(String(extRaw).trim()) : null;
    const wantHandle = normHandle(post.account
      || (opts.connection && opts.connection.handle) || '');
    let channel = (extId && candidates.find((c) => channelIdOf(c) === extId)) || null;
    if (!channel && wantHandle) {
      const byHandle = candidates.filter((c) => [c.handle, c.username,
        c.name, c.displayName, c.accountName, c.account]
        .some((h) => h && normHandle(h) === wantHandle));
      if (byHandle.length === 1) channel = byHandle[0];
      else if (byHandle.length > 1) {
        return { state: 'failed',
          detail: `BulkPublish mein ${post.account} ke kai channel hain, ghalat account par post nahi bheji` };
      }
    }
    if (!channel) {
      if (candidates.length === 1 && !wantHandle) channel = candidates[0];
      else if (candidates.length === 1 && wantHandle
          && !candidates.some((c) => c.handle || c.username || c.name)) {
        // Jawab mein handle wala field hi nahi aya aur is platform ka
        // aik hi channel hai: wahi hai. Handle aya ho aur match na ho
        // to neeche ruk jatay hain, ghalat account par nahi jatay.
        channel = candidates[0];
      } else {
        return { state: 'failed',
          detail: `BulkPublish mein ${post.platform} ka chuna hua account ${post.account || ''} nahi mila, ghalat account par post nahi bheji`.trim() };
      }
    }
    const channelId = channelIdOf(channel);

    // 2) Media ho to pehle upload_media, phir mediaFileIds. Media
    // chup chaap gira kar text-only publish kabhi nahi hoti.
    let mediaFileIds;
    if (post.media) {
      let mediaUrl = null;
      try { const u = new URL(post.media);
        if (['http:', 'https:'].includes(u.protocol) && !u.username && !u.password) mediaUrl = u.href;
      } catch { mediaUrl = null; }
      if (!mediaUrl) {
        return { state: 'failed',
          detail: 'Post ki media public URL nahi hai, BulkPublish upload nahi ho saka, published nahi mana' };
      }
      const upText = await callTool('upload_media', { url: mediaUrl });
      const upErr = toolError(upText);
      if (upErr) return { state: 'failed', detail: upErr };
      const up = mcpInner(upText);
      const rawId = up && (up.mediaFileId ?? up.fileId ?? up.media_id ?? up.id);
      const mid = typeof rawId === 'number' ? rawId
        : typeof rawId === 'string' && /^\d+$/.test(rawId.trim()) ? Number(rawId.trim()) : NaN;
      if (!Number.isSafeInteger(mid) || mid <= 0) {
        return { state: 'failed',
          detail: 'BulkPublish upload_media se media id nahi mili, published nahi mana' };
      }
      mediaFileIds = [mid];
    }

    // 3) create_post draft, asal field naam ke saath
    const tz = POST_TIMEZONES.includes(post.timezone) ? post.timezone : 'Asia/Karachi';
    const args = {
      content: effectiveText(post),
      channels: [{ channelId, platform }],
      status: 'draft',
      timezone: tz,
    };
    if (mediaFileIds) args.mediaFileIds = mediaFileIds;
    if (post.comment) args.platformSpecific = { _firstComment: post.comment };
    const ptype = String(post.post_type || 'post').toLowerCase();
    if (['reel', 'story', 'carousel', 'video'].includes(ptype)) {
      args.postFormat = ptype;
      // postTypeOverrides sirf wahan jahan docs mein wo value hai
      const overrides = {
        instagram: { reel: 'reel', story: 'story', carousel: 'carousel', video: 'feed_video' },
        facebook: { reel: 'reel', story: 'story', carousel: 'carousel', video: 'video' },
        snapchat: { story: 'story' },
        tiktok: { video: 'video' }, youtube: { video: 'video' },
        x: { video: 'video' }, threads: { video: 'video', carousel: 'carousel' },
      };
      const ov = overrides[platform] && overrides[platform][ptype];
      if (ov) args.postTypeOverrides = { [platform]: ov };
    }
    const createText = await callTool('create_post', args);
    const createErr = toolError(createText);
    if (createErr) return { state: 'failed', detail: createErr };
    const created = mcpInner(createText);
    const createdObj = created && typeof created === 'object' && !Array.isArray(created)
      ? (created.post && typeof created.post === 'object' ? created.post : created) : null;
    if (createdObj && String(createdObj.approvalStatus || '').toLowerCase() === 'pending') {
      return { state: 'failed',
        detail: 'BulkPublish post team approval par ruki hai (approvalStatus pending), published nahi mana' };
    }
    const rawPostId = createdObj
      && (createdObj.postId ?? createdObj.post_id ?? createdObj.id);
    const providerPostId = (typeof rawPostId === 'number' && Number.isSafeInteger(rawPostId) && rawPostId > 0)
      ? rawPostId
      : (typeof rawPostId === 'string' && rawPostId.trim()
          && !/[\u0000-\u001F\u007F]/.test(rawPostId)) ? rawPostId.trim() : null;
    if (providerPostId === null) {
      return { state: 'failed',
        detail: 'BulkPublish create_post se post id nahi mili, publish nahi ki, published nahi mana' };
    }

    // 4) publish_post, phir sakht jaanch: status published jaisi saaf
    // tasdeeq na ho to published nahi (processing/partial bhi nahi)
    const pubText = await callTool('publish_post', { postId: providerPostId });
    const parsed = parsePublishResponse(pubText);
    if (!parsed.ok) {
      return { state: 'failed',
        detail: `${parsed.detail} | provider_post_id: ${providerPostId}` };
    }
    return { state: 'published',
      detail: parsed.detail.includes('provider_post_id')
        ? parsed.detail : `${parsed.detail} | provider_post_id: ${providerPostId}`,
      provider_post_id: parsed.provider_post_id || String(providerPostId),
      provider_post_url: parsed.provider_post_url };
  } catch (e) {
    const timedOut = e.name === 'TimeoutError' || e.name === 'AbortError';
    return {
      state: 'failed',
      detail: timedOut ? `Publish timeout (${timeoutMs}ms) ho gaya`
        : sliceGraphemes(e.message, 400),
    };
  }
}
// Issue 69 mukammal: key sirf owner ki hai. Owner set na ho to fail-closed
// (copy-paste), aur publish se pehle asal connected account check hota hai:
// post ka workspace (ya owner ke workspace) mein usi platform/account ki
// connection connected honi chahiye, warna publish nahi hota.
function publishGuard(db, post, env) {
  // Own-system native pehle: publish service set ho aur account native
  // connected ho to wahi rasta hai. Service set ho lekin account native
  // connected na ho to legacy BulkPublish tabhi chalta hai jab us ki key
  // bhi set ho; warna sach wali wajah copy-paste mein likhi jati hai.
  const nativeUrl = nativePublishUrl(env);
  if (nativeUrl) {
    if (!nativeUrlOk(nativeUrl)) {
      return { ok: false, detail: 'NATIVE_PUBLISH_URL https hona chahiye, key http par nahi bheji, copy-paste mode' };
    }
    let nativeWorkspaceIds = [];
    if (post.workspace_id) {
      const ws = db.prepare('SELECT id FROM workspaces WHERE id = ?').get(post.workspace_id);
      if (ws) nativeWorkspaceIds = [post.workspace_id];
    } else {
      nativeWorkspaceIds = db.prepare('SELECT id FROM workspaces WHERE owner_id = ?')
        .all(post.user_id).map((r) => r.id);
    }
    if (!nativeWorkspaceIds.length) {
      return { ok: false, detail: 'Workspace nahi mila, native account connection check nahi ho saka, copy-paste mode' };
    }
    const native = connectionGuard(db, post, nativeWorkspaceIds, 'native');
    if (native.ok) return { ...native, provider: 'native' };
    if (!env.BULKPUBLISH_API_KEY) return native;
  }
  if (!env.BULKPUBLISH_API_KEY) return { ok: false, detail: 'API key nahi hai, copy-paste mode' };
  if (!bulkpublishPlatform(post.platform)) {
    return { ok: false, detail: `${post.platform} BulkPublish par nahi hai, copy-paste mode` };
  }
  // Cycle 20 (543): '1e2'/'0x1' Number() se doosra owner nahi banta
  const rawOwner = String(env.BULKPUBLISH_OWNER_USER_ID || '').trim();
  const ownerId = /^\d+$/.test(rawOwner) && Number(rawOwner) >= 1
    && Number(rawOwner) <= 1000000000 ? Number(rawOwner) : null;
  if (!ownerId) return { ok: false, detail: 'BULKPUBLISH_OWNER_USER_ID set nahi hai, key kis ki hai ye confirm nahi, copy-paste mode' };
  let workspaceIds = [];
  if (post.workspace_id) {
    const ws = db.prepare('SELECT owner_id FROM workspaces WHERE id = ?').get(post.workspace_id);
    if (!ws || ws.owner_id !== ownerId) return { ok: false, detail: 'Ye workspace BulkPublish key walay owner ka nahi hai, copy-paste mode' };
    workspaceIds = [post.workspace_id];
  } else {
    if (post.user_id !== ownerId) return { ok: false, detail: 'Ye post BulkPublish key walay account ki nahi hai, copy-paste mode' };
    workspaceIds = db.prepare('SELECT id FROM workspaces WHERE owner_id = ?').all(ownerId).map((r) => r.id);
  }
  if (!workspaceIds.length) return { ok: false, detail: 'Owner ka workspace nahi mila, account connection check nahi ho saka, copy-paste mode' };
  const legacy = connectionGuard(db, post, workspaceIds, 'bulkpublish');
  return legacy.ok ? { ...legacy, provider: 'bulkpublish' } : legacy;
}

// Connected account ki jaanch, provider ke hisaab se: native connection
// sirf native publish par, BulkPublish connection sirf legacy key par.
// Manual/Upload-Post wala account kisi publish rastay par nahi gina jata.
function connectionGuard(db, post, workspaceIds, provider) {
  const norm = (v) => String(v || '').trim().normalize('NFC').toLowerCase().replace(/^@+/, ''); // Cycle 20 (543) + Cycle 26 (676): Ä ki dono shaklain aik account
  // Cycle 12 (325): sirf usi provider wala connection gina jata hai.
  // Manual/Upload-Post se connected account par BulkPublish key se
  // publish ki koshish hoti thi, halanke account wahan tha hi nahi.
  const rows = db.prepare(
    `SELECT id, provider, platform, handle, external_account_id, status, token_expires_at FROM social_connections
     WHERE workspace_id IN (${workspaceIds.map(() => '?').join(',')}) AND platform = ?
       AND provider = ? ORDER BY id`
  ).all(...workspaceIds, post.platform, provider);
  // Issue 165: expiry asal waqt mein badal kar compare (timezone wala farq na pare)
  const live = rows.filter((r) => {
    if (r.status !== 'connected') return false;
    if (!r.token_expires_at) return true;
    const rawExp = String(r.token_expires_at).trim();
    // Cycle 21 (553): sirf tareekh wali expiry bhi asal waqt hai
    // Cycle 27 (699): 2026-02-30 jaisi kharab tareekh aagay nahi barhti
    const dm = /^(\d{4})-(\d{2})-(\d{2})/.exec(rawExp);
    if (!dm) return false;
    const chk = new Date(Date.UTC(2000, +dm[2] - 1, +dm[3])); chk.setUTCFullYear(+dm[1]); // Cycle 29 (732)
    if (chk.getUTCFullYear() !== +dm[1] || chk.getUTCMonth() !== +dm[2] - 1
        || chk.getUTCDate() !== +dm[3]) return false;
    const exp = new Date(/^\d{4}-\d{2}-\d{2}$/.test(rawExp) ? rawExp + 'T23:59:59Z' // Cycle 33 (826)
      : rawExp.replace(' ', 'T') + (/Z$|[+-]\d{2}:?\d{2}$/.test(rawExp) ? '' : 'Z'));
    return !isNaN(exp) && exp > new Date();
  });
  if (!live.length) return { ok: false, detail: `${post.platform} ka koi connected account nahi hai, pehle Connect karo, copy-paste mode` };
  if (post.account && !live.some((r) => norm(r.handle) === norm(post.account))) {
    return { ok: false, detail: `${post.platform} ka chuna hua account ${post.account} connected nahi hai, copy-paste mode` };
  }
  // Cycle 13 (362): account chuna hi nahi aur us platform ke kai
  // account connected hain to publish kis par jayegi ye saaf nahi.
  // Ghalat account par janay se behtar hai copy-paste mein rukna.
  if (!post.account && new Set(live.map((r) => norm(r.handle))).size > 1) {
    return { ok: false, detail: `${post.platform} ke kai account connected hain, post mein account chuno phir publish hogi, copy-paste mode` };
  }
  const candidates = post.account
    ? live.filter((r) => norm(r.handle) === norm(post.account)) : live;
  // Cycle 19 (503): wahi handle do alag provider pehchanon par ho to
  // pehli row andazay se nahi chunti, ghalat account par post ja sakti thi
  if (new Set(candidates.map((r) => String(r.external_account_id || ''))).size > 1) {
    return { ok: false, detail: `${post.platform} ka ye account do dafa connected hai alag pehchan ke saath, aik disconnect karo phir publish hogi, copy-paste mode` };
  }
  return { ok: true, connection: candidates[0] };
}

async function runOnce(db, env = process.env, now = new Date()) {
  recoverStuckQueued(db);
  const posts = duePosts(db, env, now);
  const results = [];
  for (const post of posts) {
    // Per-post try/catch: aik post ka masla baqi posts ko nahi rokta
    let queueId = null;
    try {
      // Cycle 7 (218): claim atomic hai. Do scheduler process aik saath
      // chalain to unique queued index doosray ko rok deta hai, post
      // dobara publish nahi hoti. Post beech mein ready se hat gayi ho
      // to bhi publish nahi hoti.
      // Cycle 9 (255): due list ke baad post edit/reschedule ho gayi ho
      // to purani copy publish nahi hoti. Taza row dobara parho, waqt
      // bhi dobara check karo, aagay saara kaam taza post par hai.
      const fresh = db.prepare('SELECT * FROM posts WHERE id = ?').get(post.id);
      if (!fresh || fresh.status !== 'ready') {
        results.push({ postId: post.id, state: 'skipped', detail: 'Post ab ready nahi hai' });
        continue;
      }
      if (!fresh.date || postDueKarachi(fresh) > karachiNowString(now)) { // Cycle 15 (399)
        results.push({ postId: post.id, state: 'skipped', detail: 'Post ka waqt aagay ho gaya hai, abhi publish nahi ki' });
        continue;
      }
      Object.assign(post, fresh);
      let info;
      try {
        info = db.prepare(
          'INSERT INTO publish_queue (user_id, post_id, due_at, created_at) VALUES (?, ?, ?, strftime(\'%Y-%m-%d %H:%M:%f\', \'now\'))'
        ).run(post.user_id, post.id, postDueKarachi(post)); // Cycle 29 (747): due_at Karachi waqt hai
      } catch (e) {
        if (String(e.message).includes('UNIQUE')) {
          results.push({ postId: post.id, state: 'skipped', detail: 'Doosra scheduler pehle hi le gaya' });
          continue;
        }
        throw e;
      }
      queueId = Number(info.lastInsertRowid);
      // Issue 54: bohat purani ready post (7 din se zyada) key lagtay hi khud
      // publish nahi hogi; copy-paste mein rahegi taake banda pehle dekh le.
      const staleDays = Math.floor((new Date(karachiToday(now) + 'T00:00:00Z')
        - new Date(postDueKarachi(post).slice(0, 10) + 'T00:00:00Z')) / 86400000);
      const guard = staleDays > 7
        ? { ok: false, detail: `Ye post ${staleDays} din purani due hai, khud publish nahi ki. Pehle dekh lo, date aagay karke dobara ready karo to jayegi. Copy-paste mode` }
        : publishGuard(db, post, env);
      const outcome = guard.ok
        ? await publishPost(post, env, { connection: guard.connection, provider: guard.provider, now })
        : { state: 'copy_paste', detail: guard.detail };
      db.prepare("UPDATE publish_queue SET state = ?, detail = ?, processed_at = strftime('%Y-%m-%d %H:%M:%f', 'now') WHERE id = ?")
        .run(outcome.state, outcome.detail, queueId);
      if (outcome.state === 'published') {
        // Cycle 10 (277): publish chaltay hue post edit ho gayi ho to
        // nayi shakl posted nahi mani jati. Wo ready rehti hai aur
        // aglay round mein apni shakl mein jayegi.
        // Purani row mein khaana NULL ho to wo khali default jaisa
        // hai, warna publish ke baad post ready reh sakti thi.
        const moved = db.prepare(`UPDATE posts SET status = 'posted', updated_at = datetime('now')
          WHERE id = ? AND status = 'ready' AND platform = ? AND COALESCE(account, '') = ?
            AND text = ? AND COALESCE(comment, '') = ? AND COALESCE(media, '') = ?
            AND date = ? AND COALESCE(time, '') = ?
            AND COALESCE(variants, '{}') = ? AND COALESCE(timezone, 'Asia/Karachi') = ?
            AND COALESCE(post_type, 'post') = ? AND COALESCE(recycle, 0) = ?
            AND workspace_id IS ?`) // Cycle 16 (426): variant/timezone badli ho to nayi shakl posted nahi
          .run(post.id, post.platform, post.account || '', post.text,
            post.comment || '', post.media || '', post.date, post.time || '',
            post.variants || '{}', post.timezone || 'Asia/Karachi',
            post.post_type || 'post', post.recycle || 0, post.workspace_id || null);
        // Cycle 8 (239): publish ke dauraan post ready se hat gayi ho to
        // recycle copy nahi banti, warna ghayab post ki copy ajati thi
        if (!moved.changes) {
          // Cycle 20 (526): nayi shakl ka updated_at publish row ke
          // processed_at se peeche ho to due query usay hamesha rokti
          // thi. Post ko abhi chhoo do taake nayi shakl dobara due ho.
          try { db.prepare("UPDATE posts SET updated_at = strftime('%Y-%m-%d %H:%M:%f', 'now', '+1 second') WHERE id = ? AND status = 'ready'").run(post.id); } catch { /* purani DB */ }
          results.push({ postId: post.id, state: 'published', detail: outcome.detail + ' (post beech mein badal gayi thi, nayi shakl ready hai, recycle copy nahi bani)' }); continue; }
        // Cycle 11 (297): scheduler ki tabdeeli par sync_version bhi
        // badhta hai, warna purana device posted post ko ready karke
        // dobara publish kar sakta tha
        if (!post.workspace_id) {
          try { db.prepare('UPDATE users SET sync_version = sync_version + 1 WHERE id = ?').run(post.user_id); } catch { /* purani DB */ }
        }
        // Evergreen recycle: agli copy draft mein, tareekh publish walay din
        // (Asia/Karachi aaj) se ginni jati hai, purani due date se nahi
        // Cycle 35 (872): 5,000 par recycle copy nahi banti, warna
        // pull mein kat kar agla sync usay ura deta tha
        const recycleCount35 = post.workspace_id
          ? db.prepare('SELECT COUNT(*) AS n FROM posts WHERE workspace_id = ?').get(post.workspace_id).n
          : db.prepare('SELECT COUNT(*) AS n FROM posts WHERE user_id = ? AND workspace_id IS NULL').get(post.user_id).n;
        if ([7, 14, 30].includes(post.recycle) && recycleCount35 < 5000) {
          // Cycle 7 (217): agli copy mein variants aur history bhi jati
          // hai, pehle X/LinkedIn version kho jata tha
          let hist = [];
          // Cycle 12 (343): history object ho to hist.push girta tha
          // aur publish ho chuki post queue mein failed likhi jati thi
          try { const parsed = JSON.parse(post.history || '[]');
            hist = Array.isArray(parsed) ? parsed : []; } catch { hist = []; }
          hist.push({ at: karachiToday(now), what: 'Recycle copy bani' });
          db.prepare(
            `INSERT INTO posts (user_id, platform, account, text, comment, media, date, time, status, recycle,
                                workspace_id, author_id, sort_order, history, variants, post_type, timezone)
             VALUES (?, ?, ?, ?, ?, ?, date(?, '+' || ? || ' days'), ?, 'draft', ?, ?, ?,
                     (SELECT MIN(100000000, COALESCE(MAX(sort_order), -1) + 1) FROM posts -- Cycle 36 (881)
                      WHERE (? IS NOT NULL AND workspace_id = ?)
                         OR (? IS NULL AND user_id = ? AND workspace_id IS NULL)), ?, ?, ?, ?)`
          ).run(post.user_id, post.platform, post.account || '', post.text, post.comment, post.media,
            zonedToday(post.timezone, now), post.recycle, post.time, post.recycle,
            post.workspace_id || null, post.author_id || null,
            post.workspace_id || null, post.workspace_id || null,
            post.workspace_id || null, post.user_id, /* Cycle 21 (555) */
            JSON.stringify(hist.slice(-30)), post.variants || '{}',
            post.post_type || 'post', post.timezone || 'Asia/Karachi'); // Cycle 15 (399)
        }
      }
      results.push({ postId: post.id, ...outcome });
    } catch (e) {
      const detail = `Scheduler masla: ${sliceGraphemes(e.message, 400)}`; // Cycle 23 (607)
      if (queueId !== null) {
        try {
          db.prepare("UPDATE publish_queue SET state = 'failed', detail = ?, processed_at = strftime('%Y-%m-%d %H:%M:%f', 'now') WHERE id = ?")
            .run(detail, queueId);
        } catch { /* queue update bhi na ho to result mein report ho jayega */ }
      }
      results.push({ postId: post.id, state: 'failed', detail });
    }
  }
  return results;
}

function startScheduler(db, intervalMs = 60 * 1000, tokenOpts = null) {
  let running = false;
  schedulerState.started_at = new Date().toISOString();
  const tick = async () => {
    if (running) return; // pichla round chal raha ho to overlap nahi (stuck queued ki aik wajah)
    running = true; schedulerState.running = true;
    try {
      const results = await runOnce(db);
      schedulerState.last_run_at = new Date().toISOString();
      schedulerState.last_error = null;
      schedulerState.last_results = {
        published: results.filter((r) => r.state === 'published').length,
        copy_paste: results.filter((r) => r.state === 'copy_paste').length,
        failed: results.filter((r) => r.state === 'failed').length,
        skipped: results.filter((r) => r.state === 'skipped').length, // Cycle 26 (689): skip hui post ginati mein bhi aye
      };
      if (results.length) console.log(`[scheduler] ${schedulerState.last_run_at} published=${schedulerState.last_results.published} copy_paste=${schedulerState.last_results.copy_paste} failed=${schedulerState.last_results.failed}`);
      // Social tokens expiry se pehle refresh, fail ho to sirf wohi account reconnect mangay ga
      if (tokenOpts) await require('./connect-team').refreshDueConnections(db, tokenOpts);
    } catch (e) { schedulerState.last_error = e.message; schedulerState.last_run_at = new Date().toISOString(); console.error('Scheduler masla:', e.message); }
    finally { running = false; schedulerState.running = false; }
  };
  tick();
  const timer = setInterval(tick, intervalMs);
  timer.unref();
  return timer;
}

module.exports = {
  duePosts, effectiveText, publishPost, publishNative, runOnce, startScheduler,
  karachiNowString, karachiToday, recoverStuckQueued, parsePublishResponse, publishGuard, getSchedulerState,
  POST_TIMEZONES, zonedToday, postDueKarachi, bulkpublishPlatform, BULKPUBLISH_PLATFORMS,
};
