const { hasCarouselReferences } = require('./carousel-references');
const { rollbackIfActive } = require('./sqlite-transactions');

/* Repeat drafts are scoped to the source workspace or to the source owner.
   The worker and the explicit action share the same duplicate check. */
function normalizedHandle(value) {
  return String(value || '').trim().replace(/^@+/, '').normalize('NFC').toLowerCase();
}
function variantsKey(value) {
  let v = value;
  try { if (typeof v === 'string') v = JSON.parse(v); } catch { v = {}; }
  return JSON.stringify(Object.entries(v && typeof v === 'object' && !Array.isArray(v) ? v : {})
    .filter(([,text]) => text).sort(([a],[b]) => a.localeCompare(b)));
}
/* One text for the same saved list or options, whatever the order of the names. Nothing set is ''. */
function savedKey(value) {
  let v = value;
  try { if (typeof v === 'string') v = JSON.parse(v); } catch { return String(value); }
  const sorted = (x) => Array.isArray(x) ? x.map(sorted) : x && typeof x === 'object'
    ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, sorted(x[k])])) : x;
  return !v || (typeof v === 'object' && !Object.keys(v).length) ? '' : JSON.stringify(sorted(v));
}
function sameContent(a, b) {
  return normalizedHandle(a.account) === normalizedHandle(b.account)
    && a.text === b.text && (a.comment || '') === (b.comment || '')
    && (a.youtube_title ?? null) === (b.youtube_title ?? null)
    && (a.media || '') === (b.media || '') && (a.time || '09:00') === (b.time || '09:00')
    && (a.timezone || 'Asia/Karachi') === (b.timezone || 'Asia/Karachi')
    && ['media_files','platform_meta','thread_items','alt_texts'].every((k) => savedKey(a[k]) === savedKey(b[k]))
    && (a.post_type || 'post') === (b.post_type || 'post') && variantsKey(a.variants) === variantsKey(b.variants);
}
function validRepeatEnd(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const at = new Date(value + 'T00:00:00.000Z');
  return Number.isFinite(at.valueOf()) && at.toISOString().slice(0,10) === value;
}
function saveRepeatDraft(db, source, { today, author, days, expectedDate, expectedCutoff }) {
  if (![7,14,30].includes(days)) return { reason:'invalid' };
  const date = db.prepare("SELECT date(?, '+' || ? || ' days') AS d").get(today, days).d;
  if (!date) return { reason:'invalid' };
  if (expectedDate!==undefined && expectedDate!==date) return { reason:'changed' };
  const workspace = source.workspace_id || null;
  const where = workspace ? 'workspace_id = ?' : 'workspace_id IS NULL AND user_id = ?';
  const owner = workspace || source.user_id;
  db.exec('BEGIN IMMEDIATE');
  try {
    const current = db.prepare('SELECT * FROM posts WHERE id=?').get(source.id);
    if (!current || current.recycle !== source.recycle) {
      db.exec('COMMIT');
      return {reason:'changed'};
    }
    if (current.team_video_asset_id) {
      db.exec('COMMIT');
      return { reason: 'team_video' };
    }
    const cutoff = current.recycle_until;
    if (expectedCutoff !== undefined && cutoff !== expectedCutoff) {
      db.exec('COMMIT');
      return {reason:'changed'};
    }
    if (cutoff && (!validRepeatEnd(cutoff) || date > cutoff)) {
      db.exec('COMMIT');
      return {reason:'expired'};
    }
    if (hasCarouselReferences(db, source.id)) {
      db.exec('COMMIT');
      return { reason:'carousel' };
    }
    const freshWorkspace = current.workspace_id || null;
    const freshWhere = freshWorkspace ? 'workspace_id = ?' : 'workspace_id IS NULL AND user_id = ?';
    const freshOwner = freshWorkspace || current.user_id;
    const existing = db.prepare(`SELECT * FROM posts WHERE ${freshWhere}
      AND date = ? AND platform = ? AND id != ? ORDER BY id`)
      .all(freshOwner,date,current.platform,current.id).find(p=>sameContent(p,current));
    let result;
    if (existing) result = { post:existing, created:false };
    else {
      const stats = db.prepare(`SELECT COUNT(*) n, COALESCE(MAX(sort_order),-1) last FROM posts WHERE ${freshWhere}`).get(freshOwner);
      if (stats.n >= 5000) result = { reason:'full' };
      else {
        const inserted = db.prepare(`INSERT INTO posts (user_id,platform,account,text,comment,media,date,time,status,recycle,
          workspace_id,author_id,sort_order,history,variants,post_type,timezone,youtube_title,recycle_until,comment_dm,media_files,
          platform_meta,thread_items,alt_texts,thread_delay_minutes,signature_id,customer_id)
          VALUES (?,?,?,?,?,?,?,?,'draft',?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(
          current.user_id,current.platform,current.account||'',current.text,current.comment||'',current.media||'',
          date,current.time||'',current.recycle||0,freshWorkspace,author||current.author_id||current.user_id,
          Math.min(100000000,stats.last+1),JSON.stringify([{at:today,what:'Repeat draft created'}]),
          current.variants||'{}',current.post_type||'post',current.timezone||'Asia/Karachi',current.youtube_title??null,cutoff,current.comment_dm||null,current.media_files||null,
          current.platform_meta||'{}',current.thread_items||'[]',current.alt_texts||'[]',
          current.thread_delay_minutes||0,current.signature_id??null,current.customer_id??null);
        if (!freshWorkspace) db.prepare('UPDATE users SET sync_version = sync_version+1 WHERE id = ?').run(current.user_id);
        result = { post:db.prepare('SELECT * FROM posts WHERE id = ?').get(inserted.lastInsertRowid), created:true };
      }
    }
    db.exec('COMMIT');
    return result;
  } catch(error) {
    rollbackIfActive(db);
    throw error;
  }
}
module.exports = { saveRepeatDraft, validRepeatEnd, sameContent, savedKey };
