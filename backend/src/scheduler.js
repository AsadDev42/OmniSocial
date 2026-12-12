// Scheduler worker: waqt par ready posts publish queue mein, phir publish hook
// BULKPUBLISH_API_KEY .env mein ho to BulkPublish MCP/API se publish ki koshish,
// na ho to post 'copy_paste' state mein chali jati hai (Asad khud copy karke lagaye)

function duePosts(db) {
  return db.prepare(
    `SELECT * FROM posts WHERE status = 'ready' AND date != ''
     AND (date || ' ' || CASE WHEN time = '' THEN '09:00' ELSE time END) <= datetime('now', 'localtime')
     AND id NOT IN (SELECT post_id FROM publish_queue WHERE state IN ('queued','published','copy_paste'))
     AND id NOT IN (SELECT post_id FROM publish_queue WHERE state = 'failed' GROUP BY post_id HAVING COUNT(*) >= 3 OR MAX(processed_at) > datetime('now', '-1 hour'))`
  ).all();
}

async function publishPost(post, env = process.env) {
  const key = env.BULKPUBLISH_API_KEY;
  if (!key) return { state: 'copy_paste', detail: 'API key nahi hai, copy-paste mode' };
  // BulkPublish ka asal endpoint account connect honay par confirm hoga;
  // tab tak hook tayyar hai aur key sirf .env se ati hai, code mein kabhi nahi
  const url = env.BULKPUBLISH_API_URL || 'https://mcp.bulkpublish.com/mcp';
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        jsonrpc: '2.0', id: 1, method: 'tools/call',
        params: { name: 'create_post', arguments: { platform: post.platform, text: post.text, media: post.media || undefined } },
      }),
    });
    if (!res.ok) return { state: 'failed', detail: `BulkPublish jawab: ${res.status}` };
    return { state: 'published', detail: 'BulkPublish se publish ho gayi' };
  } catch (e) {
    return { state: 'failed', detail: `Publish nahi ho saka: ${e.message}` };
  }
}

async function runOnce(db, env = process.env) {
  const posts = duePosts(db);
  const results = [];
  for (const post of posts) {
    const info = db.prepare(
      'INSERT INTO publish_queue (user_id, post_id, due_at) VALUES (?, ?, ?)'
    ).run(post.user_id, post.id, `${post.date} ${post.time || '09:00'}`);
    const queueId = Number(info.lastInsertRowid);
    const outcome = await publishPost(post, env);
    db.prepare("UPDATE publish_queue SET state = ?, detail = ?, processed_at = datetime('now') WHERE id = ?")
      .run(outcome.state, outcome.detail, queueId);
    if (outcome.state === 'published') {
      db.prepare("UPDATE posts SET status = 'posted', updated_at = datetime('now') WHERE id = ?").run(post.id);
      // Evergreen recycle: agli copy draft mein
      if ([7, 14, 30].includes(post.recycle)) {
        db.prepare(
          `INSERT INTO posts (user_id, platform, text, comment, media, date, time, status, recycle)
           VALUES (?, ?, ?, ?, ?, date(?, '+' || ? || ' days'), ?, 'draft', ?)`
        ).run(post.user_id, post.platform, post.text, post.comment, post.media, post.date, post.recycle, post.time, post.recycle);
      }
    }
    results.push({ postId: post.id, ...outcome });
  }
  return results;
}

function startScheduler(db, intervalMs = 60 * 1000) {
  const tick = () => runOnce(db).catch((e) => console.error('Scheduler masla:', e.message));
  tick();
  const timer = setInterval(tick, intervalMs);
  timer.unref();
  return timer;
}

module.exports = { duePosts, publishPost, runOnce, startScheduler };
