const { rollbackIfActive } = require('./sqlite-transactions');
const { saveRepeatDraft } = require("./repeat-drafts");
const postClock = require("../vendor/post-clock");
const { automatedDeliveryIssue } = require("../vendor/post-media");
const { parseTweet } = require('../vendor/x-text.js');
const { decryptToken, loadKey } = require('./crypto-box');
const { publishDirectPost, normalizeDirectPlatform, SUPPORTED_DIRECT_PLATFORMS } = require('./direct-publishers');
// Scheduler worker: waqt par ready posts publish queue mein, phir publish hook
// BULKPUBLISH_API_KEY .env mein ho to BulkPublish MCP/API se publish ki koshish,
// na ho to post 'copy_paste' state mein chali jati hai (Asad khud copy karke lagaye).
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
const IANA_TIMEZONES = (() => {
  const list = typeof Intl !== 'undefined' && typeof Intl.supportedValuesOf === 'function'
    ? Intl.supportedValuesOf('timeZone')
    : [];
  const merged = new Set([...POST_TIMEZONES, 'UTC', ...list]);
  return Object.freeze([...merged]);
})();
const IANA_LOOKUP = Object.create(null);
for (const tz of IANA_TIMEZONES) {
  IANA_LOOKUP[tz.toLowerCase()] = tz;
  IANA_LOOKUP[tz.toLowerCase().replace(/\//g, '_')] = tz;
}
const TZ_ALIASES = Object.freeze({
  pkt: 'Asia/Karachi', karachi: 'Asia/Karachi',
  dubai: 'Asia/Dubai', london: 'Europe/London', nyc: 'America/New_York',
  'new york': 'America/New_York', new_york: 'America/New_York',
  'los angeles': 'America/Los_Angeles', los_angeles: 'America/Los_Angeles',
  la: 'America/Los_Angeles', gmt: 'UTC',
  'utc+5': 'Asia/Karachi', 'utc+05': 'Asia/Karachi',
  'utc+05:00': 'Asia/Karachi', 'gmt+5': 'Asia/Karachi',
  'pkt (utc+5)': 'Asia/Karachi', 'asia/karachi (pkt)': 'Asia/Karachi',
  'pakistan time': 'Asia/Karachi', pakistan_time: 'Asia/Karachi', pakistan: 'Asia/Karachi',
  'utc+4': 'Asia/Dubai', 'utc+04:00': 'Asia/Dubai',
  'dubai time': 'Asia/Dubai', 'utc+0': 'UTC', 'utc+00:00': 'UTC',
  'karachi, pakistan': 'Asia/Karachi', karachi_pakistan: 'Asia/Karachi',
  'dubai, uae': 'Asia/Dubai', dubai_uae: 'Asia/Dubai',
  'london, uk': 'Europe/London', london_uk: 'Europe/London',
  'new york, usa': 'America/New_York', 'new york, us': 'America/New_York', new_york_usa: 'America/New_York',
  'los angeles, usa': 'America/Los_Angeles', los_angeles_usa: 'America/Los_Angeles',
});
function normalizeTimeZone(raw) {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 80) return null;
  const exactKey = trimmed.toLowerCase().replace(/\s*\/\s*/g, '/').replace(/[\s-]+/g, '_');
  if (Object.prototype.hasOwnProperty.call(IANA_LOOKUP, exactKey)) return IANA_LOOKUP[exactKey];
  const rawLower = trimmed.toLowerCase();
  if (Object.prototype.hasOwnProperty.call(IANA_LOOKUP, rawLower)) return IANA_LOOKUP[rawLower];
  const spaceKey = rawLower.replace(/\s+/g, ' ');
  if (Object.hasOwn(TZ_ALIASES, spaceKey)) return TZ_ALIASES[spaceKey];
  if (Object.hasOwn(TZ_ALIASES, exactKey)) return TZ_ALIASES[exactKey];
  return null;
}
function isValidTimeZone(raw) {
  return normalizeTimeZone(raw) !== null;
}
const zonedFmtCache = new Map();
function zonedParts(date, timeZone) {
  if (!zonedFmtCache.has(timeZone)) {
    if (zonedFmtCache.size >= 512) zonedFmtCache.clear();
    zonedFmtCache.set(timeZone, new Intl.DateTimeFormat('en-CA', {
      timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    }));
  }
  return Object.fromEntries(zonedFmtCache.get(timeZone)
    .formatToParts(date).map((p) => [p.type, p.value]));
}
function zonedToday(timeZone, now = new Date()) {
  const tz = normalizeTimeZone(timeZone) || TIME_ZONE;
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
  const tz = normalizeTimeZone(post.timezone) || TIME_ZONE;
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

// A provider call may succeed even if its response never reaches us.
const VERIFY_DELIVERY_PREFIX = 'delivery-verification-required:';
const needsDeliveryVerification = (detail) => String(detail || '').startsWith(VERIFY_DELIVERY_PREFIX);

// Share the same rule between worker selection, final handoff and manual retry.
// A Team post can use only its own workspace. Personal posts can resolve via
// any owned workspace, so a same-handle alias must not bypass a paused row.
function publishingHoldLookup(db) {
  const find = db.prepare(`SELECT MAX(q.paused) AS paused, MAX(q.resume_after) AS cutoff
    FROM channel_publishing q JOIN social_connections c ON c.id=q.connection_id
    JOIN workspaces w ON w.id=c.workspace_id
    -- Policy is independent of transient status, provider and token lifecycle:
    -- disconnect/reconnect must not drain the queue through a duplicate alias.
    WHERE c.platform=? AND (q.paused=1 OR q.resume_after IS NOT NULL)
      AND (c.workspace_id=? OR (? IS NULL AND w.owner_id=? AND c.connected_by=?))
      AND (?='' OR omni_norm(c.handle)=omni_norm(?))`);
  const retired = db.prepare(`SELECT cutoff FROM retired_channel_slots WHERE post_id=? AND platform=?
    AND account=omni_norm(?) AND date=? AND time=? AND timezone=?`);
  return post => {
    const ws = post.workspace_id || null;
    const account = post.account || '';
    const hold = find.get(post.platform, ws, ws, post.user_id || null, post.user_id || null, account, account);
    if (hold.paused) return 'paused';
    if (hold.cutoff && post.date && postDueKarachi(post) <= hold.cutoff) return 'missed';
    if (!ws && post.id && post.date) {
      const slot = retired.get(post.id,post.platform,account,post.date,post.time || '',post.timezone || TIME_ZONE);
      if (slot && postDueKarachi(post) <= slot.cutoff) return 'retired';
    }
    return null;
  };
}

function duePosts(db, env = process.env, now = new Date(), opts = {}) {
  const channelHold = publishingHoldLookup(db);
  // Cycle 15 (398): published wali row hamesha ke liye nahi rokti.
  // Publish ke baad post edit/reschedule ho (updated_at aagay) to
  // nayi shakl dobara due hai, warna Cycle 10 wala wada jhoota tha.
  // Cycle 15 (399): date Karachi aaj tak ki rows ati hain, asal due
  // waqt post ke timezone se badal kar neeche JS mein check hota hai
  // (chunay hue saaray timezone Karachi se peeche ya barabar hain).
  // Cycle 16 (427): fail ginati sirf aakhri edit ke baad wali hai
  // Cycle 19 (522): pehli 500 rows mustaqbil-timezone/copy-paste hon
  // to peeche wali due post bhool nahi jati, hisso mein aagay parho
  // Prefilter up to +1 day ahead of Karachi so east-of-Karachi IANA zones (UTC+6..UTC+14)
  // are never missed; exact minute-level filtering runs via postDueKarachi() below.
  const maxLocalDate = karachiToday(new Date(now.getTime() + 86400000));
  const dueQuery = (offset) => db.prepare(
    `SELECT * FROM posts WHERE status = 'ready' AND date != '' AND date <= ?
     AND id NOT IN (
       SELECT post_id FROM publish_queue
       WHERE (state = 'queued'
              AND NOT (created_at <= datetime('now', '-${STUCK_QUEUED_MINUTES} minutes')))
          OR (state = 'published' AND COALESCE(processed_at, created_at) >= posts.updated_at)
          OR (state = 'failed' AND detail LIKE '${VERIFY_DELIVERY_PREFIX}%')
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
  ).all(maxLocalDate, offset);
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
    if (postClock.problem(post.date, post.time, post.timezone || TIME_ZONE)) continue;
    if (postDueKarachi(post) > karachiNowString(now)) continue; // Cycle 15 (399)
    if (channelHold(post)) continue; // do not consume the 50 available worker slots
    const cp = db.prepare(
      `SELECT detail, created_at FROM publish_queue
       WHERE post_id = ? AND state = 'copy_paste' ORDER BY id DESC LIMIT 1`).get(post.id);
    if (cp && cp.created_at >= post.updated_at) {
      const staleDays = Math.floor((new Date(karachiToday(now) + 'T00:00:00Z')
        - new Date(postDueKarachi(post).slice(0, 10) + 'T00:00:00Z')) / 86400000);
      if (staleDays > 7) continue;
      if (!publishGuard(db, post, env, opts).ok) continue;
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
         detail = CASE WHEN detail LIKE '${VERIFY_DELIVERY_PREFIX}%' THEN detail
           ELSE 'stuck-queued-recovered: ${STUCK_QUEUED_MINUTES} minute se queued atki thi, dobara koshish hogi' END,
         processed_at = strftime('%Y-%m-%d %H:%M:%f', 'now')
     WHERE state = 'queued' AND created_at <= datetime('now', '-${STUCK_QUEUED_MINUTES} minutes')`
  ).run().changes;
}

// BulkPublish jawab ki jaanch: HTTP 200 par bhi JSON-RPC error / isError ho to
// published NAHI mana jata (false published se bachao). SSE (data: ...) bhi samjhta hai.
function parsePublishResponse(text, { confirmDelivery = false } = {}) {
  const trimmed = String(text || '').trim();
  if (!trimmed) return { ok: false, code: 'empty_response', detail: 'BulkPublish returned an empty response.' };
  let payload = null;
  try { payload = JSON.parse(trimmed); } catch {
    const dataLines = trimmed.split('\n').filter((l) => l.startsWith('data:')).map((l) => l.slice(5).trim());
    for (const line of dataLines.reverse()) {
      try { payload = JSON.parse(line); break; } catch { /* agli line */ }
    }
  }
  if (!payload || typeof payload !== 'object') {
    return { ok: false, code: 'invalid_response', detail: 'Could not read the BulkPublish response. Publication was not confirmed.' };
  }
  if (payload.error) {
    const msg = payload.error.message || JSON.stringify(payload.error);
    return { ok: false, code: "provider_error", detail: `BulkPublish error: ${sliceGraphemes(msg, 300)}` }; // Cycle 23 (607)
  }
  const result = payload.result;
  if (result && ((result.isError && !(typeof result.isError === 'string' && result.isError.trim().toLowerCase() === 'false')) || result.error)) { // Cycle 31 (786)
    const contentText = Array.isArray(result.content)
      ? result.content.map((c) => c && c.text).filter(Boolean).join(' ') : '';
    const msg = (result.error && (result.error.message || result.error)) || contentText || 'tool error';
    return { ok: false, code: "provider_error", detail: `BulkPublish error: ${sliceGraphemes(msg, 300)}` }; // Cycle 23 (607)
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
    return { ok: false, code: 'provider_error', detail: 'BulkPublish returned a failure. Publication was not confirmed.' };
  }
  // Cycle 14 (374): result ke andar ok:false / status:failed bhi
  // nakami hai, sirf bahar wala ok dekhna kaafi nahi tha
  if (result && typeof result === 'object' && !Array.isArray(result)
      && (falseLike(result.ok) || falseLike(result.success)
        || falseLike(result.published) || falseLike(result.posted) // Cycle 32 (804)
        || ['failed', 'error', 'rejected'].includes(String(result.status || '').toLowerCase()))) {
    return { ok: false, code: 'provider_error', detail: 'BulkPublish returned a failure. Publication was not confirmed.' };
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
      || falseLike(o.connected) || falseLike(o.published) || falseLike(o.posted)
      || ['failed', 'error', 'rejected'].includes(String(o.status || '').toLowerCase()))) { // Cycle 31 (786) + Cycle 32 (804)
    return { ok: false, code: 'provider_error', detail: 'BulkPublish returned a failure. Publication was not confirmed.' };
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
    const bad = allStatuses.find((x) => !goodStatuses.includes(x));
    const explicitFail = ['failed', 'error', 'rejected', 'failed_to_publish', 'errored'].includes(bad);
    return { ok: false, ...(explicitFail ? { code: 'provider_error' } : {}), detail: `BulkPublish did not confirm publication (status: ${bad}).` };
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
    return { ok: false, code: 'provider_error', detail: `BulkPublish error: ${sliceGraphemes(plainTexts.find(plainFail), 300)}` };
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
    return { ok: false, detail: `BulkPublish has not published the post yet (status: ${statusWord}).` };
  }
  // Cycle 21 (554): anjaan haalat (awaiting_review, blocked waghera)
  // published nahi hai. Haalat ayi hai to sirf pehchani hui kamyabi
  // wali haalat hi published hai; haalat na ho to purani ok/result
  // wali shakl neeche waisi hi chalti hai.
  if (statusWord && !['published', 'posted', 'success', 'succeeded', 'complete', 'completed', 'done', 'live'].includes(statusWord)) {
    return { ok: false, detail: `BulkPublish did not confirm publication (status: ${statusWord}).` };
  }
  if (falseLike(payload.connected) || (result && falseLike(result.connected))) { // Cycle 31 (786)
    return { ok: false, detail: 'BulkPublish did not confirm the account was connected. Publication was not confirmed.' };
  }
  // Cycle 11 (301): result:[] bhi published mana jata tha, array result nahi hai
  if ((!result || typeof result !== 'object' || Array.isArray(result))
      && !trueLike(payload.ok) && !trueLike(payload.success)
      && !trueLike(payload.published) && !trueLike(payload.posted) // Cycle 34 (837)
      && !goodStatuses.includes(String(payload.status || '').toLowerCase().replace(/[\s-]+/g, '_'))) { // Cycle 31 (786)
    return { ok: false, detail: 'BulkPublish returned no result. Publication was not confirmed.' };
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
  const explicitlyPublished = allStatuses.some(status => ['published', 'posted', 'live'].includes(status))
    || [payload, result, ...innerObjs].some(value => value && (trueLike(value.published) || trueLike(value.posted)));
  if (confirmDelivery && !explicitlyPublished) {
    return { ok: false, detail: 'BulkPublish accepted the request without confirming publication.' };
  }
  const detail = 'BulkPublish se publish ho gayi'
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
      ? (hasVisible(v[post.platform]) ? v[post.platform]
        : (post.platform === 'LinkedIn Page' ? v['LinkedIn Profile'] : '')) : '';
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
const SUPPORTED_DIRECT_SET = new Set(SUPPORTED_DIRECT_PLATFORMS);
const bulkpublishPlatform = (p) => BULKPUBLISH_PLATFORMS[p] || null;
const directPublishPlatform = (p) => {
  const norm = normalizeDirectPlatform(p);
  return norm && SUPPORTED_DIRECT_SET.has(norm) ? norm : null;
};
const resolveTokenKey = (env, opts) => {
  if (opts && (opts.key || opts.tokenKey)) return opts.key || opts.tokenKey;
  const explicitKey = env && (env.TOKEN_ENCRYPTION_KEY || env.TOKEN_SECRET);
  const fallbackSecret = env && env.JWT_SECRET;
  if (!explicitKey && !fallbackSecret) return null;
  try {
    return loadKey(explicitKey || null, fallbackSecret || null);
  } catch {
    return null;
  }
};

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

const MANUAL_YOUTUBE_TITLE = 'This video has a separate YouTube title. Set it on YouTube and record publication manually. No post was sent.';
async function publishPost(post, env = process.env, opts = {}) {
  if (post.youtube_title) return { state: 'copy_paste', detail: MANUAL_YOUTUBE_TITLE };
  const mediaIssue = automatedDeliveryIssue(post);
  if (mediaIssue) return { state: "failed", detail: mediaIssue + " No post was sent." };
  if (post.platform === 'WhatsApp Business') return {
    state: 'copy_paste', detail: 'WhatsApp Business uses messages and templates. Open WhatsApp Automation. No feed post was sent.',
  };
  const key = env.BULKPUBLISH_API_KEY;
  if (!key) return { state: 'copy_paste', detail: 'No publishing API key is configured. Publish manually.' };
  if (post.platform === 'X (Twitter)' && parseTweet(String(effectiveText(post) || '')).weightedLength > 280) {
    return { state: 'failed', detail: 'The X caption exceeds 280 weighted characters. Shorten it before publishing.' };
  }
  const platform = bulkpublishPlatform(post.platform);
  if (!platform) {
    return { state: 'copy_paste',
      detail: `BulkPublish does not support ${post.platform}. Publish manually.` };
  }
  // Waqt abhi nahi aya to provider par scheduled post nahi banatay:
  // OmniSocial scheduler due honay par khud bhejay ga, warna do jagah
  // schedule hokar post do dafa ja sakti hai.
  if (post.date && postDueKarachi(post) > karachiNowString(opts.now || new Date())) {
    return { state: 'copy_paste', detail: 'The scheduled time has not arrived. No post was sent.' };
  }
  const url = env.BULKPUBLISH_API_URL || 'https://mcp.bulkpublish.com/mcp';
  // Cycle 9 (253): API key http par saaf safar nahi karti (localhost test chalta hai)
  let urlOk = false;
  try { const u = new URL(url);
    urlOk = !u.username && !u.password && (u.protocol === 'https:'
      || (u.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(u.hostname))); // Cycle 12 (333) + Cycle 31 (785)
  } catch { urlOk = false; }
  if (!urlOk) return { state: 'failed', detail: 'BULKPUBLISH_API_URL must use https. The API key was not sent.' };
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
    // The final dispatch has its own transaction, immediately before this call.
    if (name !== 'publish_post') opts.beforeProviderStep?.();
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
      let finished = false;
      try {
        for (;;) {
          const { done, value } = await reader.read();
          if (done) { finished = true; break; }
          total += value.byteLength;
          if (total > 1000000) {
            throw new Error('The BulkPublish response was too large. Publication was not confirmed.');
          }
          chunks.push(Buffer.from(value));
        }
      } finally {
        if (!finished) await reader.cancel().catch(() => {});
        try { reader.releaseLock(); } catch { /* already released */ }
      }
      text = Buffer.concat(chunks).toString('utf8');
    } else {
      text = typeof res.text === 'function' ? await res.text()
        : JSON.stringify(await res.json().catch(() => null));
      if (text.length > 1000000) {
        throw new Error('The BulkPublish response was too large. Publication was not confirmed.');
      }
    }
    // Chhoti key (test wali 'k') har lafz mein ghus kar jawab kharab
    // kar deti hai; asal bp_ key lambi hoti hai, wahi chhupti hai
    if (key && key.length >= 8) text = text.split(key).join('[key chhupa di]');
    if (!res.ok) {
      const error = new Error(`BulkPublish response: ${res.status} ${sliceGraphemes(text, 200)}`.trim());
      error.providerStatus = res.status;
      throw error;
    }
    return text;
  };
  // Tool jawab ki nakami (JSON-RPC error / isError / khali) pakro
  const toolError = (text) => {
    const parsed = parsePublishResponse(text);
    // parsePublishResponse publish-confirm par sakht hai; yahan sirf
    // saaf nakami wali shaklain error hain, baqi andar wala object dekho
    if (["provider_error", "empty_response", "invalid_response"].includes(parsed.code)) {
      return parsed.detail;
    }
    return null;
  };
  let deliveryPending = "";
  try {
    // 1) list_channels: asal channelId yahin se, andaza kabhi nahi
    const listText = await callTool('list_channels', {});
    const listErr = toolError(listText);
    if (listErr) return { state: 'failed', detail: listErr };
    const channels = asChannelArray(mcpInner(listText));
    if (!channels) {
      return { state: 'failed',
        detail: 'Could not read the BulkPublish channel list. No post was sent.' };
    }
    const candidates = channels.filter((c) => c && typeof c === 'object'
      && String(c.platform || '').trim().toLowerCase() === platform
      && channelIdOf(c) !== null);
    if (!candidates.length) {
      return { state: 'failed',
        detail: `No BulkPublish channel found for ${post.platform}. Connect the account first.` };
    }
    const extRaw = (opts.connection && opts.connection.external_account_id)
      || post.external_account_id || '';
    const extId = /^\d+$/.test(String(extRaw).trim()) ? Number(String(extRaw).trim()) : null;
    const wantHandle = normHandle(post.account
      || (opts.connection && opts.connection.handle) || '');
    let channel = (extId && candidates.find((c) => channelIdOf(c) === extId)) || null;
    if (!channel && wantHandle) {
      // Display labels can be shared or changed. Only an explicit provider
      // handle/username or the previously verified channel ID establishes the destination.
      const byHandle = candidates.filter((c) => [c.handle, c.username]
        .some((h) => typeof h === 'string' && h && normHandle(h) === wantHandle));
      if (byHandle.length === 1) channel = byHandle[0];
      else if (byHandle.length > 1) {
        return { state: 'failed',
          detail: `Several BulkPublish channels match ${post.account}. No post was sent.` };
      }
    }
    if (!channel) {
      return { state: 'failed',
        detail: `The selected ${post.platform} account ${post.account || ''} was not found on BulkPublish. No post was sent.`.trim() };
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
          detail: 'BulkPublish needs a public media URL. No post was sent.' };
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
          detail: 'BulkPublish did not return a media ID. No post was sent.' };
      }
      mediaFileIds = [mid];
    }

    // 3) create_post draft, asal field naam ke saath
    const tz = normalizeTimeZone(post.timezone) || 'Asia/Karachi';
    const args = {
      content: effectiveText(post),
      channels: [{ channelId, platform }],
      status: 'draft',
      timezone: tz,
    };
    if (mediaFileIds) args.mediaFileIds = mediaFileIds;
    if (post.comment) args.platformSpecific = { _firstComment: post.comment };
    const ptype = String(post.post_type || 'post').toLowerCase();
    if (['reel', 'story', 'video'].includes(ptype)) {
      args.postFormat = ptype;
      // postTypeOverrides sirf wahan jahan docs mein wo value hai
      const overrides = {
        instagram: { reel: 'reel', story: 'story', video: 'feed_video' },
        facebook: { reel: 'reel', story: 'story', video: 'video' },
        snapchat: { story: 'story' },
        tiktok: { video: 'video' }, youtube: { video: 'video' },
        x: { video: 'video' }, threads: { video: 'video' },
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
        detail: 'BulkPublish is waiting for approval. Publication was not confirmed.' };
    }
    const rawPostId = createdObj
      && (createdObj.postId ?? createdObj.post_id ?? createdObj.id);
    const providerPostId = (typeof rawPostId === 'number' && Number.isSafeInteger(rawPostId) && rawPostId > 0)
      ? rawPostId
      : (typeof rawPostId === 'string' && rawPostId.trim()
          && !/[\u0000-\u001F\u007F]/.test(rawPostId)) ? rawPostId.trim() : null;
    if (providerPostId === null) {
      return { state: 'failed',
        detail: 'BulkPublish did not return a post ID. No post was sent.' };
    }

    // 4) publish_post, phir sakht jaanch: status published jaisi saaf
    // tasdeeq na ho to published nahi (processing/partial bhi nahi)
    const pending = `${VERIFY_DELIVERY_PREFIX} Check BulkPublish and the social account before submitting this post again. provider_post_id: ${providerPostId}`;
    // Persist the handoff before sending. A process restart must not retry
    // a request whose result may already have reached the social platform.
    if (opts.onDeliveryAttempt) opts.onDeliveryAttempt(pending);
    deliveryPending = pending;
    const pubText = await callTool('publish_post', { postId: providerPostId });
    const parsed = parsePublishResponse(pubText, { confirmDelivery: true });
    if (!parsed.ok) {
      return { state: 'failed',
        detail: `${deliveryPending} | ${parsed.detail}` };
    }
    return { state: 'published',
      detail: parsed.detail.includes('provider_post_id')
        ? parsed.detail : `${parsed.detail} | provider_post_id: ${providerPostId}`,
      provider_post_id: parsed.provider_post_id || String(providerPostId),
      provider_post_url: parsed.provider_post_url };
  } catch (e) {
    if ((e.channelChanged || e.postChanged) && !deliveryPending) return { state: 'skipped', detail: e.message };
    const timedOut = e.name === 'TimeoutError' || e.name === 'AbortError';
    return {
      state: 'failed',
      detail: deliveryPending
        ? `${deliveryPending}${timedOut ? " (response timeout)" : Number.isInteger(e.providerStatus) ? ` (HTTP ${e.providerStatus})` : " (no confirmed response)"}`
        : timedOut ? `Publish timeout (${timeoutMs}ms)` : sliceGraphemes(e.message, 400),
    };
  }
}
function resolveDirectConnection(db, post, env = process.env, opts = {}) {
  const directKey = directPublishPlatform(post.platform);
  if (!directKey) return null;
  let rows = [];
  if (post.workspace_id) {
    rows = db.prepare(
      `SELECT c.id, c.workspace_id, c.platform, c.handle, c.external_account_id, c.status,
              c.token_expires_at, c.access_token_enc, COALESCE(q.revision,0) AS queue_revision
       FROM social_connections c
       JOIN workspace_members m ON m.workspace_id = c.workspace_id
         AND m.user_id = c.connected_by AND m.status = 'active' AND m.role IN ('owner', 'admin')
       LEFT JOIN channel_publishing q ON q.connection_id = c.id
       WHERE c.workspace_id = ? AND c.provider = 'direct'
         AND c.status = 'connected' AND c.access_token_enc IS NOT NULL
       ORDER BY c.id`
    ).all(post.workspace_id);
  } else if (post.user_id) {
    rows = db.prepare(
      `SELECT c.id, c.workspace_id, c.platform, c.handle, c.external_account_id, c.status,
              c.token_expires_at, c.access_token_enc, COALESCE(q.revision,0) AS queue_revision
       FROM social_connections c
       JOIN workspaces w ON w.id = c.workspace_id
       LEFT JOIN channel_publishing q ON q.connection_id = c.id
       WHERE w.owner_id = ? AND c.connected_by = ? AND c.provider = 'direct'
         AND c.status = 'connected' AND c.access_token_enc IS NOT NULL
       ORDER BY c.id`
    ).all(post.user_id, post.user_id);
  }
  rows = rows.filter((r) => r.platform === post.platform || directPublishPlatform(r.platform) === directKey);
  if (!rows.length) return null;
  const live = rows.filter((r) => {
    if (!r.token_expires_at) return true;
    const rawExp = String(r.token_expires_at).trim();
    const dm = /^(\d{4})-(\d{2})-(\d{2})/.exec(rawExp);
    if (!dm) return false;
    // Reject impossible calendar dates (e.g. 2026-02-30) instead of rolling over in JS Date.
    const chk = new Date(Date.UTC(2000, +dm[2] - 1, +dm[3])); chk.setUTCFullYear(+dm[1]);
    if (chk.getUTCFullYear() !== +dm[1] || chk.getUTCMonth() !== +dm[2] - 1
        || chk.getUTCDate() !== +dm[3]) return false;
    const exp = new Date(/^\d{4}-\d{2}-\d{2}$/.test(rawExp) ? rawExp + 'T23:59:59Z'
      : rawExp.replace(' ', 'T') + (/Z$|[+-]\d{2}:?\d{2}$/.test(rawExp) ? '' : 'Z'));
    return !isNaN(exp) && exp > new Date();
  });
  if (!live.length) return null;
  const norm = (v) => String(v || '').trim().normalize('NFC').toLowerCase().replace(/^@+/, '');
  const candidates = post.account
    ? live.filter((r) => norm(r.handle) === norm(post.account))
    : live;
  if (!candidates.length) return null;
  if (!post.account && new Set(candidates.map((r) => norm(r.handle))).size > 1) {
    return { ok: false, directError: true, detail: `Several ${post.platform} direct accounts are connected. Select the exact account before publishing.` };
  }
  if (candidates.length > 1) {
    return { ok: false, directError: true, detail: `This ${post.platform} direct account has multiple active connections across workspaces. Disconnect the unintended one before publishing.` };
  }
  const hold = publishingHoldLookup(db)(post);
  if (hold) {
    return {
      ok: false,
      directError: true,
      hold,
      detail: hold === 'paused'
        ? 'Publishing is paused for this channel.'
        : 'This slot was missed. Set a future time in Edit.',
    };
  }
  const tokenKey = resolveTokenKey(env, opts);
  if (!tokenKey) {
    return { ok: false, directError: true, detail: 'Server encryption key unavailable for direct publishing. Publish manually.' };
  }
  return { ok: true, mode: 'direct', connection: candidates[0] };
}

async function publishDirectConnectionPost(post, connection, env = process.env, opts = {}) {
  const tokenKey = resolveTokenKey(env, opts);
  if (!tokenKey || !connection?.access_token_enc) {
    return { state: 'failed', detail: 'Direct publishing credentials are missing or unreadable. Reconnect the account.' };
  }
  let config;
  try {
    config = JSON.parse(decryptToken(connection.access_token_enc, tokenKey));
  } catch {
    return { state: 'failed', detail: 'Could not decrypt direct publishing credentials. Reconnect the account.' };
  }
  const rawTimeout = env.DIRECT_PUBLISH_TIMEOUT_MS || env.BULKPUBLISH_TIMEOUT_MS;
  const timeoutNum = typeof rawTimeout === 'number' && Number.isInteger(rawTimeout)
    ? rawTimeout
    : typeof rawTimeout === 'string' && /^\d+$/.test(rawTimeout.trim()) ? Number(rawTimeout.trim()) : NaN;
  const timeoutMs = Number.isFinite(timeoutNum) ? Math.min(60000, Math.max(100, timeoutNum)) : 15000;
  let deliveryPending = '';
  try {
    if (opts.beforeProviderStep) opts.beforeProviderStep();
    const pending = `${VERIFY_DELIVERY_PREFIX} Check ${post.platform} (${connection.handle || 'connected account'}) before submitting this post again.`;
    let parsedMeta = {};
    try {
      const rawMeta = typeof post.platform_meta === 'string' ? JSON.parse(post.platform_meta || '{}') : post.platform_meta;
      if (rawMeta && typeof rawMeta === 'object' && !Array.isArray(rawMeta)) parsedMeta = rawMeta;
    } catch { parsedMeta = {}; }
    const bridgedMeta = {
      ...parsedMeta,
      ...(parsedMeta.list_ids !== undefined && parsedMeta.listIds === undefined ? { listIds: parsedMeta.list_ids } : {}),
      ...(parsedMeta.canonical_url !== undefined && parsedMeta.canonicalUrl === undefined ? { canonicalUrl: parsedMeta.canonical_url } : {}),
      ...(parsedMeta.cover_image !== undefined && parsedMeta.coverImageUrl === undefined ? { coverImageUrl: parsedMeta.cover_image } : {}),
      ...(parsedMeta.spoiler_text !== undefined && parsedMeta.spoilerText === undefined ? { spoilerText: parsedMeta.spoiler_text } : {}),
      ...(parsedMeta.disable_web_page_preview !== undefined && parsedMeta.disableWebPagePreview === undefined ? { disableWebPagePreview: parsedMeta.disable_web_page_preview } : {}),
      ...(parsedMeta.alt_text !== undefined && parsedMeta.altText === undefined ? { altText: parsedMeta.alt_text } : {}),
    };
    const bridgedPost = {
      ...post,
      platform_meta: bridgedMeta,
      ...(bridgedMeta.langs !== undefined && post.langs === undefined ? { langs: bridgedMeta.langs } : {}),
      ...(bridgedMeta.spoilerText !== undefined && post.spoilerText === undefined ? { spoilerText: bridgedMeta.spoilerText } : {}),
      ...(bridgedMeta.language !== undefined && post.language === undefined ? { language: bridgedMeta.language } : {}),
      ...(bridgedMeta.disableWebPagePreview !== undefined && post.disableWebPagePreview === undefined ? { disableWebPagePreview: bridgedMeta.disableWebPagePreview } : {}),
      ...(bridgedMeta.altText !== undefined && post.altText === undefined ? { altText: bridgedMeta.altText } : {}),
      text: effectiveText(post),
    };
    const result = await publishDirectPost({
      platform: post.platform,
      post: bridgedPost,
      config,
      fetchImpl: opts.fetchImpl || globalThis.fetch,
      lookupImpl: opts.lookupImpl,
      onBeforeSend: () => {
        if (opts.onDeliveryAttempt) opts.onDeliveryAttempt(pending);
        deliveryPending = pending;
      },
      timeoutMs,
      now: opts.now || new Date(),
    });
    if (result.ok && result.state === 'published') {
      return {
        state: 'published',
        detail: result.detail,
        provider_post_id: result.provider_post_id,
        provider_post_url: result.provider_post_url,
      };
    }
    if (result.state === 'copy_paste') {
      return { state: 'copy_paste', detail: result.detail };
    }
    const preSendCodes = new Set(['invalid_config', 'invalid_post', 'caption_too_long', 'caption_empty', 'media_unsupported', 'unsupported_platform', 'ssrf_blocked']);
    if (!deliveryPending || preSendCodes.has(result.code)) {
      return { state: 'failed', detail: result.detail };
    }
    return { state: 'failed', detail: `${deliveryPending} | ${result.detail}` };
  } catch (e) {
    if ((e.channelChanged || e.postChanged) && !deliveryPending) return { state: 'skipped', detail: e.message };
    const timedOut = e.name === 'TimeoutError' || e.name === 'AbortError';
    return {
      state: 'failed',
      detail: deliveryPending
        ? `${deliveryPending}${timedOut ? ' (response timeout)' : ' (no confirmed response)'}`
        : timedOut ? `Publish timeout (${timeoutMs}ms)` : sliceGraphemes(e.message, 400),
    };
  }
}

// Issue 69 mukammal: key sirf owner ki hai. Owner set na ho to fail-closed
// (copy-paste), aur publish se pehle asal connected account check hota hai:
// post ka workspace (ya owner ke workspace) mein usi platform/account ki
// connection connected honi chahiye, warna publish nahi hota.
function publishGuard(db, post, env, opts = {}) {
  if (post.youtube_title || (post.id && db.prepare('SELECT youtube_title FROM posts WHERE id=?').get(post.id)?.youtube_title))
    return { ok: false, detail: MANUAL_YOUTUBE_TITLE };
  const direct = resolveDirectConnection(db, post, env, opts);
  if (direct && (direct.ok || direct.directError)) return direct;
  if (!env.BULKPUBLISH_API_KEY) return { ok: false, detail: 'No publishing API key is configured. Publish manually.' };
  if (!bulkpublishPlatform(post.platform)) {
    return { ok: false, detail: `BulkPublish does not support ${post.platform}. Publish manually.` };
  }
  // Cycle 20 (543): '1e2'/'0x1' Number() se doosra owner nahi banta
  const rawOwner = String(env.BULKPUBLISH_OWNER_USER_ID || '').trim();
  const ownerId = /^\d+$/.test(rawOwner) && Number(rawOwner) >= 1
    && Number(rawOwner) <= 1000000000 ? Number(rawOwner) : null;
  if (!ownerId) return { ok: false, detail: 'The server has no confirmed owner for the publishing key. Publish manually.' };
  let workspaceIds = [];
  if (post.workspace_id) {
    const ws = db.prepare('SELECT owner_id FROM workspaces WHERE id = ?').get(post.workspace_id);
    if (!ws || ws.owner_id !== ownerId) return { ok: false, detail: 'This workspace does not belong to the publishing key owner. Publish manually.' };
    workspaceIds = [post.workspace_id];
  } else {
    if (post.user_id !== ownerId) return { ok: false, detail: 'This post does not belong to the publishing key owner. Publish manually.' };
    workspaceIds = db.prepare('SELECT id FROM workspaces WHERE owner_id = ?').all(ownerId).map((r) => r.id);
  }
  if (!workspaceIds.length) return { ok: false, detail: 'The owner’s workspace was not found. The account could not be verified; publish manually.' };
  const norm = (v) => String(v || '').trim().normalize('NFC').toLowerCase().replace(/^@+/, ''); // Cycle 20 (543) + Cycle 26 (676): Ä ki dono shaklain aik account
  // Cycle 12 (325): sirf BulkPublish wala connection gina jata hai.
  // Manual/Upload-Post se connected account par BulkPublish key se
  // publish ki koshish hoti thi, halanke account wahan tha hi nahi.
  const rows = db.prepare(
    `SELECT c.id, platform, handle, external_account_id, status, token_expires_at, COALESCE(q.revision,0) AS queue_revision
     FROM social_connections c LEFT JOIN channel_publishing q ON q.connection_id=c.id
     WHERE workspace_id IN (${workspaceIds.map(() => '?').join(',')}) AND platform = ?
       AND provider = 'bulkpublish' AND c.connected_by = ? ORDER BY id`
  ).all(...workspaceIds, post.platform, ownerId);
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
  if (!live.length) return { ok: false, detail: `No ${post.platform} account is connected. Connect it first or publish manually.` };
  if (post.account && !live.some((r) => norm(r.handle) === norm(post.account))) {
    return { ok: false, detail: `The selected ${post.platform} account ${post.account} is not connected. Publish manually.` };
  }
  // Cycle 13 (362): account chuna hi nahi aur us platform ke kai
  // account connected hain to publish kis par jayegi ye saaf nahi.
  // Ghalat account par janay se behtar hai copy-paste mein rukna.
  if (!post.account && new Set(live.map((r) => norm(r.handle))).size > 1) {
    return { ok: false, detail: `Several ${post.platform} accounts are connected. Select the exact account before publishing.` };
  }
  const candidates = post.account
    ? live.filter((r) => norm(r.handle) === norm(post.account)) : live;
  // Cycle 19 (503): wahi handle do alag provider pehchanon par ho to
  // pehli row andazay se nahi chunti, ghalat account par post ja sakti thi
  if (new Set(candidates.map((r) => String(r.external_account_id || ''))).size > 1) {
    return { ok: false, detail: `This ${post.platform} account has two connections with different identities. Disconnect the unintended one before publishing.` };
  }
  const hold = publishingHoldLookup(db)(post);
  if (hold) return { ok: false, hold, detail: hold === 'paused'
    ? 'Publishing is paused for this channel.' : 'This slot was missed. Set a future time in Edit.' };
  return { ok: true, connection: candidates[0] };
}

async function runOnce(db, env = process.env, now = new Date(), opts = {}) {
  recoverStuckQueued(db);
  const posts = duePosts(db, env, now, opts);
  const channelHold = publishingHoldLookup(db);
  const readPost = db.prepare('SELECT * FROM posts WHERE id = ?');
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
      const fresh = readPost.get(post.id);
      if (!fresh || fresh.status !== 'ready') {
        results.push({ postId: post.id, state: 'skipped', detail: 'The post is no longer Ready.' });
        continue;
      }
      if (!fresh.date || postClock.problem(fresh.date, fresh.time, fresh.timezone || TIME_ZONE) || postDueKarachi(fresh) > karachiNowString(now)) { // Cycle 15 (399)
        results.push({ postId: post.id, state: 'skipped', detail: 'The schedule moved to a later time. No post was sent.' });
        continue;
      }
      Object.assign(post, fresh);
      if (channelHold(post)) continue;
      let info;
      try {
        info = db.prepare(
          'INSERT INTO publish_queue (user_id, post_id, due_at, created_at) VALUES (?, ?, ?, strftime(\'%Y-%m-%d %H:%M:%f\', \'now\'))'
        ).run(post.user_id, post.id, postDueKarachi(post)); // Cycle 29 (747): due_at Karachi waqt hai
      } catch (e) {
        if (String(e.message).includes('UNIQUE')) {
          results.push({ postId: post.id, state: 'skipped', detail: 'Another scheduler already claimed the post.' });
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
        ? { ok: false, detail: `This post is ${staleDays} days overdue. Review it and set a new schedule, or publish manually. No post was sent.` }
        : publishGuard(db, post, env, opts);
      // Preparation awaits provider work. Recheck the exact saved version as
      // well as its channel, including inside the final handoff transaction.
      const preparedFields = Object.keys(post);
      const beforeProviderStep = () => {
        const current = readPost.get(post.id);
        if (!current || current.status !== 'ready' || !current.date
            || preparedFields.some(field => current[field] !== post[field])
            || postClock.problem(current.date, current.time, current.timezone || TIME_ZONE)
            || postDueKarachi(current) > karachiNowString(now)) {
          throw Object.assign(new Error('The saved post changed before delivery. No publish request was sent.'),
            { postChanged: true });
        }
        const check = publishGuard(db, current, env, opts);
        if (!check.ok || check.connection.id !== guard.connection.id
            || check.connection.external_account_id !== guard.connection.external_account_id
            || check.connection.queue_revision !== guard.connection.queue_revision) {
          throw Object.assign(new Error('Channel settings changed before delivery. No publish request was sent.'),
            { channelChanged: true });
        }
      };
      const mediaIssue = automatedDeliveryIssue(post);
      const onDeliveryAttempt = (detail) => {
        // Serialize pause with the last reversible point. A dispatch
        // already handed off cannot be recalled or assumed cancelled.
        db.exec('BEGIN IMMEDIATE');
        try {
          beforeProviderStep();
          const marked = db.prepare("UPDATE publish_queue SET detail = ? WHERE id = ? AND state = 'queued'").run(detail, queueId);
          if (!marked.changes) throw new Error('Publishing was stopped because the queue entry no longer exists.');
          db.exec('COMMIT');
        } catch (e) { rollbackIfActive(db); throw e; }
      };
      const outcome = guard.hold ? { state: 'skipped', detail: guard.detail }
        : mediaIssue ? { state: "failed", detail: mediaIssue + " No post was sent." }
        : guard.ok
        ? (guard.mode === 'direct'
            ? await publishDirectConnectionPost(post, guard.connection, env, { ...opts, now, beforeProviderStep, onDeliveryAttempt })
            : await publishPost(post, env, { connection: guard.connection, now, beforeProviderStep, onDeliveryAttempt }))
        : { state: 'copy_paste', detail: guard.detail };
      if (outcome.state === 'skipped') {
        // Release only this unsubmitted claim; never remove a delivery marker.
        db.prepare("DELETE FROM publish_queue WHERE id=? AND state='queued' AND COALESCE(detail,'')=''").run(queueId);
        results.push({ postId: post.id, ...outcome });
        continue;
      }
      let moved = { changes: 0 };
      if (outcome.state === 'published') {
        db.exec('BEGIN IMMEDIATE');
        try {
          db.prepare("UPDATE publish_queue SET state = ?, detail = ?, processed_at = strftime('%Y-%m-%d %H:%M:%f', 'now') WHERE id = ?")
            .run(outcome.state, outcome.detail, queueId);
          // Cycle 10 (277): publish chaltay hue post edit ho gayi ho to
          // nayi shakl posted nahi mani jati. Wo ready rehti hai aur
          // aglay round mein apni shakl mein jayegi.
          moved = db.prepare(`UPDATE posts SET status = 'posted', updated_at = strftime('%Y-%m-%d %H:%M:%f', 'now')
            WHERE id = ? AND status = 'ready' AND platform = ? AND COALESCE(account, '') = ?
              AND text = ? AND COALESCE(comment, '') = ? AND COALESCE(media, '') = ?
              AND date = ? AND COALESCE(time, '') = ?
              AND COALESCE(variants, '{}') = ? AND COALESCE(timezone, 'Asia/Karachi') = ?
              AND COALESCE(post_type, 'post') = ? AND COALESCE(recycle, 0) = ?
              AND workspace_id IS ? AND youtube_title IS ?`) // Cycle 16 (426): variant/timezone badli ho to nayi shakl posted nahi
            .run(post.id, post.platform, post.account || '', post.text,
              post.comment || '', post.media || '', post.date, post.time || '',
              post.variants || '{}', post.timezone || 'Asia/Karachi',
              post.post_type || 'post', post.recycle || 0, post.workspace_id || null, post.youtube_title ?? null);
          if (!moved.changes) {
            try { db.prepare("UPDATE posts SET updated_at = strftime('%Y-%m-%d %H:%M:%f', 'now', '+1 second') WHERE id = ? AND status = 'ready'").run(post.id); } catch { /* purani DB */ }
          } else if (!post.workspace_id) {
            try { db.prepare('UPDATE users SET sync_version = sync_version + 1 WHERE id = ?').run(post.user_id); } catch { /* purani DB */ }
          }
          db.exec('COMMIT');
        } catch (txErr) {
          rollbackIfActive(db);
          throw txErr;
        }
        if (!moved.changes) {
          results.push({ postId: post.id, state: 'published', detail: outcome.detail + ' The post changed during delivery. Its new version remains Ready; no repeat draft was created.' });
          continue;
        }
        // Generate a draft, never schedule a new send. Scope and dedup are
        // identical to the explicit repeat action.
        if ([7,14,30].includes(post.recycle)) {
          try { saveRepeatDraft(db, post, { today:zonedToday(post.timezone, now), days:post.recycle }); }
          catch (error) { console.error('Published, but repeat draft could not be saved:',error.message); }
        }
      } else {
        db.prepare("UPDATE publish_queue SET state = ?, detail = ?, processed_at = strftime('%Y-%m-%d %H:%M:%f', 'now') WHERE id = ?")
          .run(outcome.state, outcome.detail, queueId);
      }
      results.push({ postId: post.id, ...outcome });
    } catch (e) {
      const detail = `Scheduler error: ${sliceGraphemes(e.message, 400)}`; // Cycle 23 (607)
      if (queueId !== null) {
        try {
          // Never overwrite an already-published receipt or strip a delivery-verification hold.
          db.prepare(
            `UPDATE publish_queue
             SET state = 'failed',
                 detail = CASE WHEN COALESCE(detail, '') LIKE '${VERIFY_DELIVERY_PREFIX}%' THEN detail ELSE ? END,
                 processed_at = strftime('%Y-%m-%d %H:%M:%f', 'now')
             WHERE id = ? AND state = 'queued'`
          ).run(detail, queueId);
        } catch { /* queue update bhi na ho to result mein report ho jayega */ }
      }
      results.push({ postId: post.id, state: 'failed', detail });
    }
  }
  return results;
}

function startScheduler(db, intervalMs = 60 * 1000, tokenOpts = null) {
  let running = false;
  let stopped = false;
  let activeTick = null;
  schedulerState.started_at = new Date().toISOString();
  const tick = () => {
    if (running || stopped) return activeTick || Promise.resolve(); // pichla round chal raha ho to overlap nahi
    running = true; schedulerState.running = true;
    activeTick = (async () => {
      try {
        const results = await runOnce(db, process.env, new Date(), tokenOpts || {});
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
        if (tokenOpts && !stopped) await require('./connect-team').refreshDueConnections(db, tokenOpts);
      } catch (e) { schedulerState.last_error = e.message; schedulerState.last_run_at = new Date().toISOString(); console.error('Scheduler masla:', e.message); }
      finally { running = false; schedulerState.running = false; activeTick = null; }
    })();
    return activeTick;
  };
  tick();
  const timer = setInterval(tick, intervalMs);
  timer.unref();
  timer.stop = async () => {
    stopped = true;
    clearInterval(timer);
    if (activeTick) await activeTick.catch(() => {});
  };
  return timer;
}

// Normalize only known messages generated by older scheduler versions.
// Keep stored records and the delivery-verification prefix unchanged.
const LEGACY_QUEUE_DETAIL = {
  "BulkPublish ka jawab khali aya": "BulkPublish returned an empty response.",
  "BulkPublish ka jawab samajh nahi aya, published nahi mana": "Could not read the BulkPublish response. Publication was not confirmed.",
  "BulkPublish ne ok:false bheja, published nahi mana": "BulkPublish returned a failure. Publication was not confirmed.",
  "BulkPublish ne nakami bheji, published nahi mana": "BulkPublish returned a failure. Publication was not confirmed.",
  "BulkPublish ne connected nahi bataya, published nahi mana": "BulkPublish did not confirm the account was connected. Publication was not confirmed.",
  "BulkPublish jawab mein result nahi hai, published nahi mana": "BulkPublish returned no result. Publication was not confirmed.",
  "API key nahi hai, copy-paste mode": "No publishing API key is configured. Publish manually.",
  "Post ka waqt abhi nahi aya, due honay par publish hogi": "The scheduled time has not arrived. No post was sent.",
  "BULKPUBLISH_API_URL https hona chahiye, key http par nahi bheji": "BULKPUBLISH_API_URL must use https. The API key was not sent.",
  "BulkPublish ka jawab bohat bara hai, published nahi mana": "The BulkPublish response was too large. Publication was not confirmed.",
  "BulkPublish list_channels ka jawab samajh nahi aya, published nahi mana": "Could not read the BulkPublish channel list. No post was sent.",
  "Post ki media public URL nahi hai, BulkPublish upload nahi ho saka, published nahi mana": "BulkPublish needs a public media URL. No post was sent.",
  "BulkPublish upload_media se media id nahi mili, published nahi mana": "BulkPublish did not return a media ID. No post was sent.",
  "BulkPublish post team approval par ruki hai (approvalStatus pending), published nahi mana": "BulkPublish is waiting for approval. Publication was not confirmed.",
  "BulkPublish create_post se post id nahi mili, publish nahi ki, published nahi mana": "BulkPublish did not return a post ID. No post was sent.",
  "BULKPUBLISH_OWNER_USER_ID set nahi hai, key kis ki hai ye confirm nahi, copy-paste mode": "The server has no confirmed owner for the publishing key. Publish manually.",
  "Ye workspace BulkPublish key walay owner ka nahi hai, copy-paste mode": "This workspace does not belong to the publishing key owner. Publish manually.",
  "Ye post BulkPublish key walay account ki nahi hai, copy-paste mode": "This post does not belong to the publishing key owner. Publish manually.",
  "Owner ka workspace nahi mila, account connection check nahi ho saka, copy-paste mode": "The owner’s workspace was not found. The account could not be verified; publish manually.",
  "Post ab ready nahi hai": "The post is no longer Ready.",
  "Post ka waqt aagay ho gaya hai, abhi publish nahi ki": "The schedule moved to a later time. No post was sent.",
  "Doosra scheduler pehle hi le gaya": "Another scheduler already claimed the post.",
  "API key nahi hai": "No publishing API key is configured. Publish manually."
};

function queueDetailInEnglish(value) {
  const detail = String(value || '');
  if (Object.hasOwn(LEGACY_QUEUE_DETAIL, detail)) return LEGACY_QUEUE_DETAIL[detail];
  if (detail.startsWith(VERIFY_DELIVERY_PREFIX)) {
    const parts = detail.split(' | ');
    return parts.map((part, index) => index ? queueDetailInEnglish(part) : part).join(' | ');
  }
  if (/^.+ BulkPublish par nahi hai, copy-paste mode$/.test(detail)) return 'BulkPublish does not support this platform. Publish manually.';
  if (/^.+ connected nahi hai, copy-paste mode$/.test(detail) || /^.+ ka koi connected account nahi hai,/.test(detail))
    return 'The selected account is not connected. Connect it first or publish manually.';
  if (/^.+ connected hain, post mein account chuno/.test(detail)) return 'Several accounts are connected. Select the exact account before publishing.';
  if (/^.+ ka ye account do dafa connected hai/.test(detail)) return 'This account has two connections. Disconnect the unintended one before publishing.';
  if (/^Ye post \d+ din purani due hai,/.test(detail)) return 'The post is overdue. Review it and set a new schedule, or publish manually. No post was sent.';
  if (/^BulkPublish ne (publish confirm nahi ki|abhi publish nahi ki) \(haal:/.test(detail)) return 'BulkPublish did not confirm publication.';
  if (/^BulkPublish mein .+ (nahi mila|ke kai channel hain), /.test(detail)) return 'No exact BulkPublish channel matched. Check the account connection; no post was sent.';
  if (detail.startsWith('Scheduler masla: ')) return 'Scheduler error: ' + detail.slice('Scheduler masla: '.length);
  return detail;
}

module.exports = {
  queueDetailInEnglish, publishingHoldLookup, duePosts, effectiveText, publishPost, publishDirectConnectionPost, runOnce, startScheduler,
  karachiNowString, karachiToday, recoverStuckQueued, parsePublishResponse, publishGuard, getSchedulerState, VERIFY_DELIVERY_PREFIX, needsDeliveryVerification,
  POST_TIMEZONES, IANA_TIMEZONES, normalizeTimeZone, isValidTimeZone, zonedToday, postDueKarachi, bulkpublishPlatform, directPublishPlatform, BULKPUBLISH_PLATFORMS,
};
