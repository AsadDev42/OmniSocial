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
  return `${parts.year}-${parts.month}-${parts.day} ${parts.hour}:${parts.minute}`;
}
const karachiToday = (now = new Date()) => karachiNowString(now).slice(0, 10);

function duePosts(db, env = process.env, now = new Date()) {
  const hasKey = Boolean(env && env.BULKPUBLISH_API_KEY);
  // Cycle 6 (209): guard/stale wali copy_paste har minute dobara queue
  // mein nahi ati. Sirf 'key nahi hai' wali copy_paste key anay par
  // dobara chalti hai, aur post badal jaye (updated_at aagay) to bhi.
  const blockingStates = "'queued','published'";
  return db.prepare(
    `SELECT * FROM posts WHERE status = 'ready' AND date != ''
     AND (date || ' ' || CASE WHEN time = '' THEN '09:00' ELSE time END) <= ?
     AND id NOT IN (
       SELECT post_id FROM publish_queue
       WHERE state IN (${blockingStates})
         AND NOT (state = 'queued' AND created_at <= datetime('now', '-${STUCK_QUEUED_MINUTES} minutes'))
     )
     AND NOT EXISTS (
       SELECT 1 FROM publish_queue q WHERE q.post_id = posts.id AND q.state = 'copy_paste'
         AND q.created_at >= posts.updated_at
         AND NOT (${hasKey && Number(env.BULKPUBLISH_OWNER_USER_ID) ? "(q.detail LIKE 'API key nahi hai%' OR q.detail LIKE 'BULKPUBLISH_OWNER_USER_ID%')" : '0'})
     )
     AND id NOT IN (
       SELECT post_id FROM publish_queue
       WHERE state = 'failed' AND detail NOT LIKE 'stuck-queued-recovered:%'
       GROUP BY post_id HAVING COUNT(*) >= 3 OR MAX(processed_at) > datetime('now', '-1 hour')
     )
     ORDER BY date, time, id LIMIT 50`
  ).all(karachiNowString(now));
}

// Atki hui queued entries (process beech mein band ho gaya ho) failed mark karo
// taake post dobara due ho sakay; detail marker ki wajah se ye asal failed
// attempts mein ginni nahi jatin (1 ghantay wali rukawat nahi lagti).
function recoverStuckQueued(db) {
  return db.prepare(
    `UPDATE publish_queue
     SET state = 'failed',
         detail = 'stuck-queued-recovered: ${STUCK_QUEUED_MINUTES} minute se queued atki thi, dobara koshish hogi',
         processed_at = datetime('now')
     WHERE state = 'queued' AND created_at <= datetime('now', '-${STUCK_QUEUED_MINUTES} minutes')`
  ).run().changes;
}

// BulkPublish jawab ki jaanch: HTTP 200 par bhi JSON-RPC error / isError ho to
// published NAHI mana jata (false published se bachao). SSE (data: ...) bhi samjhta hai.
function parsePublishResponse(text) {
  const trimmed = String(text || '').trim();
  if (!trimmed) return { ok: false, detail: 'BulkPublish ka jawab khali aya' };
  let payload = null;
  try { payload = JSON.parse(trimmed); } catch {
    const dataLines = trimmed.split('\n').filter((l) => l.startsWith('data:')).map((l) => l.slice(5).trim());
    for (const line of dataLines.reverse()) {
      try { payload = JSON.parse(line); break; } catch { /* agli line */ }
    }
  }
  if (!payload || typeof payload !== 'object') {
    return { ok: false, detail: 'BulkPublish ka jawab samajh nahi aya, published nahi mana' };
  }
  if (payload.error) {
    const msg = payload.error.message || JSON.stringify(payload.error);
    return { ok: false, detail: `BulkPublish error: ${String(msg).slice(0, 300)}` };
  }
  const result = payload.result;
  if (result && (result.isError || result.error)) {
    const contentText = Array.isArray(result.content)
      ? result.content.map((c) => c && c.text).filter(Boolean).join(' ') : '';
    const msg = (result.error && (result.error.message || result.error)) || contentText || 'tool error';
    return { ok: false, detail: `BulkPublish error: ${String(msg).slice(0, 300)}` };
  }
  // Cycle 9 (254): result:null ya ok:false wala jawab bhi published
  // mana jata tha. Asal result object ya ok/success true lazmi hai.
  if (payload.ok === false || payload.success === false) {
    return { ok: false, detail: 'BulkPublish ne ok:false bheja, published nahi mana' };
  }
  if ((!result || typeof result !== 'object') && payload.ok !== true && payload.success !== true) {
    return { ok: false, detail: 'BulkPublish jawab mein result nahi hai, published nahi mana' };
  }
  return { ok: true, detail: 'BulkPublish se publish ho gayi' };
}

async function publishPost(post, env = process.env) {
  const key = env.BULKPUBLISH_API_KEY;
  if (!key) return { state: 'copy_paste', detail: 'API key nahi hai, copy-paste mode' };
  // BulkPublish ka asal endpoint account connect honay par confirm hoga;
  // tab tak hook tayyar hai aur key sirf .env se ati hai, code mein kabhi nahi
  const url = env.BULKPUBLISH_API_URL || 'https://mcp.bulkpublish.com/mcp';
  // Cycle 9 (253): API key http par saaf safar nahi karti (localhost test chalta hai)
  let urlOk = false;
  try { const u = new URL(url);
    urlOk = u.protocol === 'https:' || ['localhost', '127.0.0.1'].includes(u.hostname);
  } catch { urlOk = false; }
  if (!urlOk) return { state: 'failed', detail: 'BULKPUBLISH_API_URL https hona chahiye, key http par nahi bheji' };
  const timeoutMs = Math.min(60000, Math.max(100, Number(env.BULKPUBLISH_TIMEOUT_MS) || 15000));
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      signal: AbortSignal.timeout(timeoutMs),
      body: JSON.stringify({
        jsonrpc: '2.0', id: 1, method: 'tools/call',
        params: { name: 'create_post', arguments: {
          platform: post.platform, account: post.account || undefined,
          text: post.text, first_comment: post.comment || undefined,
          media: post.media || undefined,
          scheduled_at: `${post.date} ${post.time || '09:00'} Asia/Karachi`,
          idempotency_key: `omnisocial-post-${post.id}-${post.date}-${post.time || '0900'}`,
        } },
      }),
    });
    const text = typeof res.text === 'function' ? await res.text() : JSON.stringify(await res.json().catch(() => null));
    if (!res.ok) return { state: 'failed', detail: `BulkPublish jawab: ${res.status} ${String(text).slice(0, 200)}`.trim() };
    const parsed = parsePublishResponse(text);
    return parsed.ok
      ? { state: 'published', detail: parsed.detail }
      : { state: 'failed', detail: parsed.detail };
  } catch (e) {
    const timedOut = e.name === 'TimeoutError' || e.name === 'AbortError';
    return {
      state: 'failed',
      detail: timedOut ? `Publish timeout (${timeoutMs}ms) ho gaya` : `Publish nahi ho saka: ${e.message}`,
    };
  }
}

// Issue 69 mukammal: key sirf owner ki hai. Owner set na ho to fail-closed
// (copy-paste), aur publish se pehle asal connected account check hota hai:
// post ka workspace (ya owner ke workspace) mein usi platform/account ki
// connection connected honi chahiye, warna publish nahi hota.
function publishGuard(db, post, env) {
  if (!env.BULKPUBLISH_API_KEY) return { ok: false, detail: 'API key nahi hai, copy-paste mode' };
  const ownerId = Number(env.BULKPUBLISH_OWNER_USER_ID) || null;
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
  const norm = (v) => String(v || '').trim().toLowerCase().replace(/^@/, '');
  const rows = db.prepare(
    `SELECT platform, handle, status, token_expires_at FROM social_connections
     WHERE workspace_id IN (${workspaceIds.map(() => '?').join(',')}) AND platform = ?`
  ).all(...workspaceIds, post.platform);
  // Issue 165: expiry asal waqt mein badal kar compare (timezone wala farq na pare)
  const live = rows.filter((r) => {
    if (r.status !== 'connected') return false;
    if (!r.token_expires_at) return true;
    const rawExp = String(r.token_expires_at); const exp = new Date(rawExp.replace(' ', 'T') + (/Z$|[+-]\d{2}:?\d{2}$/.test(rawExp) ? '' : 'Z'));
    return !isNaN(exp) && exp > new Date();
  });
  if (!live.length) return { ok: false, detail: `${post.platform} ka koi connected account nahi hai, pehle Connect karo, copy-paste mode` };
  if (post.account && !live.some((r) => norm(r.handle) === norm(post.account))) {
    return { ok: false, detail: `${post.platform} ka chuna hua account ${post.account} connected nahi hai, copy-paste mode` };
  }
  return { ok: true };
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
      if (!fresh.date || `${fresh.date} ${fresh.time || '09:00'}` > karachiNowString(now)) {
        results.push({ postId: post.id, state: 'skipped', detail: 'Post ka waqt aagay ho gaya hai, abhi publish nahi ki' });
        continue;
      }
      Object.assign(post, fresh);
      let info;
      try {
        info = db.prepare(
          'INSERT INTO publish_queue (user_id, post_id, due_at) VALUES (?, ?, ?)'
        ).run(post.user_id, post.id, `${post.date} ${post.time || '09:00'}`);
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
        - new Date(post.date + 'T00:00:00Z')) / 86400000);
      const guard = staleDays > 7
        ? { ok: false, detail: `Ye post ${staleDays} din purani due hai, khud publish nahi ki. Pehle dekh lo, date aagay karke dobara ready karo to jayegi. Copy-paste mode` }
        : publishGuard(db, post, env);
      const outcome = guard.ok
        ? await publishPost(post, env)
        : { state: 'copy_paste', detail: guard.detail };
      db.prepare("UPDATE publish_queue SET state = ?, detail = ?, processed_at = datetime('now') WHERE id = ?")
        .run(outcome.state, outcome.detail, queueId);
      if (outcome.state === 'published') {
        const moved = db.prepare("UPDATE posts SET status = 'posted', updated_at = datetime('now') WHERE id = ? AND status = 'ready'").run(post.id);
        // Cycle 8 (239): publish ke dauraan post ready se hat gayi ho to
        // recycle copy nahi banti, warna ghayab post ki copy ajati thi
        if (!moved.changes) { results.push({ postId: post.id, state: 'published', detail: outcome.detail + ' (post beech mein ready se hat gayi thi, recycle copy nahi bani)' }); continue; }
        // Evergreen recycle: agli copy draft mein, tareekh publish walay din
        // (Asia/Karachi aaj) se ginni jati hai, purani due date se nahi
        if ([7, 14, 30].includes(post.recycle)) {
          // Cycle 7 (217): agli copy mein variants aur history bhi jati
          // hai, pehle X/LinkedIn version kho jata tha
          let hist = [];
          try { hist = JSON.parse(post.history || '[]'); } catch { hist = []; }
          hist.push({ at: karachiToday(now), what: 'Recycle copy bani' });
          db.prepare(
            `INSERT INTO posts (user_id, platform, account, text, comment, media, date, time, status, recycle,
                                workspace_id, author_id, sort_order, history, variants)
             VALUES (?, ?, ?, ?, ?, ?, date(?, '+' || ? || ' days'), ?, 'draft', ?, ?, ?,
                     (SELECT COALESCE(MAX(sort_order), -1) + 1 FROM posts WHERE user_id = ?), ?, ?)`
          ).run(post.user_id, post.platform, post.account || '', post.text, post.comment, post.media,
            karachiToday(now), post.recycle, post.time, post.recycle,
            post.workspace_id || null, post.author_id || null, post.user_id,
            JSON.stringify(hist.slice(-30)), post.variants || '{}');
        }
      }
      results.push({ postId: post.id, ...outcome });
    } catch (e) {
      const detail = `Scheduler masla: ${e.message}`;
      if (queueId !== null) {
        try {
          db.prepare("UPDATE publish_queue SET state = 'failed', detail = ?, processed_at = datetime('now') WHERE id = ?")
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
  duePosts, publishPost, runOnce, startScheduler,
  karachiNowString, karachiToday, recoverStuckQueued, parsePublishResponse, publishGuard, getSchedulerState,
};
