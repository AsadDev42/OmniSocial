// Scheduler worker: waqt par ready posts publish queue mein, phir publish hook
// BULKPUBLISH_API_KEY .env mein ho to BulkPublish MCP/API se publish ki koshish,
// na ho to post 'copy_paste' state mein chali jati hai (Asad khud copy karke lagaye).
// Baad mein key aa jaye to copy_paste wali posts khud publish ho jati hain.
// Post ka date/time Asia/Karachi waqt hai, server ka timezone jo bhi ho.

const TIME_ZONE = 'Asia/Karachi';
const STUCK_QUEUED_MINUTES = 15;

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
  // copy_paste sirf tab rokti hai jab key na ho; key aa jaye to dobara koshish hoti hai.
  // queued sirf taza (stuck na ho) rokti hai; published hamesha rokti hai.
  const blockingStates = hasKey ? "'queued','published'" : "'queued','published','copy_paste'";
  return db.prepare(
    `SELECT * FROM posts WHERE status = 'ready' AND date != ''
     AND (date || ' ' || CASE WHEN time = '' THEN '09:00' ELSE time END) <= ?
     AND id NOT IN (
       SELECT post_id FROM publish_queue
       WHERE state IN (${blockingStates})
         AND NOT (state = 'queued' AND created_at <= datetime('now', '-${STUCK_QUEUED_MINUTES} minutes'))
     )
     AND id NOT IN (
       SELECT post_id FROM publish_queue
       WHERE state = 'failed' AND detail NOT LIKE 'stuck-queued-recovered:%'
       GROUP BY post_id HAVING COUNT(*) >= 3 OR MAX(processed_at) > datetime('now', '-1 hour')
     )
     ORDER BY date, time, id`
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
  if (result === undefined && payload.ok !== true && payload.success !== true) {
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
  const timeoutMs = Math.min(60000, Math.max(100, Number(env.BULKPUBLISH_TIMEOUT_MS) || 15000));
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      signal: AbortSignal.timeout(timeoutMs),
      body: JSON.stringify({
        jsonrpc: '2.0', id: 1, method: 'tools/call',
        params: { name: 'create_post', arguments: { platform: post.platform, text: post.text, media: post.media || undefined } },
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

async function runOnce(db, env = process.env, now = new Date()) {
  recoverStuckQueued(db);
  const posts = duePosts(db, env, now);
  const results = [];
  for (const post of posts) {
    // Per-post try/catch: aik post ka masla baqi posts ko nahi rokta
    let queueId = null;
    try {
      const info = db.prepare(
        'INSERT INTO publish_queue (user_id, post_id, due_at) VALUES (?, ?, ?)'
      ).run(post.user_id, post.id, `${post.date} ${post.time || '09:00'}`);
      queueId = Number(info.lastInsertRowid);
      const outcome = await publishPost(post, env);
      db.prepare("UPDATE publish_queue SET state = ?, detail = ?, processed_at = datetime('now') WHERE id = ?")
        .run(outcome.state, outcome.detail, queueId);
      if (outcome.state === 'published') {
        db.prepare("UPDATE posts SET status = 'posted', updated_at = datetime('now') WHERE id = ?").run(post.id);
        // Evergreen recycle: agli copy draft mein, tareekh publish walay din
        // (Asia/Karachi aaj) se ginni jati hai, purani due date se nahi
        if ([7, 14, 30].includes(post.recycle)) {
          db.prepare(
            `INSERT INTO posts (user_id, platform, text, comment, media, date, time, status, recycle)
             VALUES (?, ?, ?, ?, ?, date(?, '+' || ? || ' days'), ?, 'draft', ?)`
          ).run(post.user_id, post.platform, post.text, post.comment, post.media,
            karachiToday(now), post.recycle, post.time, post.recycle);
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
  const tick = async () => {
    if (running) return; // pichla round chal raha ho to overlap nahi (stuck queued ki aik wajah)
    running = true;
    try {
      await runOnce(db);
      // Social tokens expiry se pehle refresh, fail ho to sirf wohi account reconnect mangay ga
      if (tokenOpts) await require('./connect-team').refreshDueConnections(db, tokenOpts);
    } catch (e) { console.error('Scheduler masla:', e.message); }
    finally { running = false; }
  };
  tick();
  const timer = setInterval(tick, intervalMs);
  timer.unref();
  return timer;
}

module.exports = {
  duePosts, publishPost, runOnce, startScheduler,
  karachiNowString, karachiToday, recoverStuckQueued, parsePublishResponse,
};
