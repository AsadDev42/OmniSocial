'use strict';

const { rollbackIfActive } = require('./sqlite-transactions');
const { reviewPolicy } = require('./team-review-policy');
const allowedRoles = ['owner', 'admin', 'editor'];
const isOpinion = value => value === 'support' || value === 'changes';
const isVersion = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
const supportsOpinion = post => Boolean(post.workspace_id && post.status === 'review' && !post.team_video_asset_id);

function registerTeamReviewOpinions(app, db, { requireAuth, strictId, unknownQuery, memberRole, reviewVersion }) {
  const readPost = db.prepare('SELECT * FROM posts WHERE id=?');
  const totals = db.prepare(`
    SELECT coalesce(sum(o.opinion='support'),0) AS support,
           coalesce(sum(o.opinion='changes'),0) AS changes,
           max(CASE WHEN o.reviewer_user_id=? THEN o.opinion ELSE NULL END) AS my_opinion
    FROM team_review_opinions o
    WHERE o.post_id=? AND o.workspace_id=? AND o.review_version=? AND o.reviewer_user_id<>? AND o.formal=?
      AND EXISTS (SELECT 1 FROM workspace_members m
        WHERE m.workspace_id=o.workspace_id AND m.user_id=o.reviewer_user_id
          AND m.status='active' AND m.role IN ('owner','admin','editor'))`);
  // Who asks for changes, as member numbers: the page turns them into the names it may show.
  const asking = db.prepare(`
    SELECT m.id FROM team_review_opinions o JOIN workspace_members m
      ON m.workspace_id=o.workspace_id AND m.user_id=o.reviewer_user_id AND m.status='active' AND m.role IN ('owner','admin','editor')
    WHERE o.post_id=? AND o.workspace_id=? AND o.review_version=? AND o.reviewer_user_id<>? AND o.formal=? AND o.opinion='changes'
    ORDER BY m.id`);
  const save = db.prepare(`
    INSERT INTO team_review_opinions (post_id,workspace_id,reviewer_user_id,review_version,opinion,formal)
    VALUES (?,?,?,?,?,?)
    ON CONFLICT (post_id,workspace_id,reviewer_user_id) DO UPDATE SET
      review_version=excluded.review_version,opinion=excluded.opinion,formal=excluded.formal`);

  const reply = (status, error, code) => ({ status, payload: {error,...(code ? {code} : {})} });
  function inspect(req, body) {
    const id = strictId(req.params.id);
    const post = id ? readPost.get(id) : null;
    const role = post?.workspace_id ? memberRole(db, post.workspace_id, req.userId) : null;
    if (!role) return reply(404,'Team review not found.');
    if (!allowedRoles.includes(role)) return reply(403,'Only a workspace owner, admin or editor can view Team input.');
    if (!supportsOpinion(post)) return reply(409,'This post is not available for Team input. Refresh Queue.','review_refresh_required');
    const author = post.author_id || post.user_id;
    const version = reviewVersion(post);
    const canRecord = Number(author) !== Number(req.userId);
    const required = reviewPolicy(db, post.workspace_id);
    if (body) {
      if (!canRecord) return reply(403,'Ask another team member for input on your own draft.');
      if (Boolean(body.formal) !== required)
        return reply(409,'The workspace approval rule changed. Refresh Queue.','review_refresh_required');
      if (body.review_decision_version !== version)
        return reply(409,'This draft changed. Refresh Queue before recording input.','review_refresh_required');
      save.run(post.id,post.workspace_id,req.userId,version,body.opinion,Number(required));
    }
    const counts = totals.get(req.userId,post.id,post.workspace_id,version,author,Number(required));
    return {status:200,payload:{post_id:post.id,workspace_id:post.workspace_id,
      review_decision_version:version,support:Number(counts.support),changes:Number(counts.changes),
      changes_by:asking.all(post.id,post.workspace_id,version,author,Number(required)).map(m=>m.id),
      my_opinion:counts.my_opinion,can_record:canRecord,...(required ? {required_approvals:2} : {})}};
  }
  const send = (res, value) => res.set('Cache-Control','no-store').status(value.status).json(value.payload);
  app.get('/api/posts/:id/review-opinion',requireAuth,(req,res)=>{
    if (unknownQuery(req, [])) return send(res,reply(400,'Unexpected review filter.'));
    return send(res,inspect(req,null));
  });
  app.post('/api/posts/:id/review-opinion',requireAuth,(req,res)=>{
    const body=req.body;
    if (unknownQuery(req, []) || !body || typeof body!=='object' || Array.isArray(body)
        || Object.keys(body).some(k=>!['opinion','review_decision_version','formal'].includes(k))
        || (body.formal !== undefined && typeof body.formal !== 'boolean')
        || !isOpinion(body.opinion) || !isVersion(body.review_decision_version))
      return send(res,reply(400,'Choose a review opinion for the current review.'));
    db.exec('BEGIN IMMEDIATE');
    let result;
    try {
      result=inspect(req,body);
      db.exec(result.status===200?'COMMIT':'ROLLBACK');
    } catch(error) {
      rollbackIfActive(db);
      throw error;
    }
    return send(res,result);
  });
}
module.exports = { registerTeamReviewOpinions, supportsOpinion };
