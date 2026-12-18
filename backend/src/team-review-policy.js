'use strict';

const REVIEW_REQUIRED = 'Two teammates must approve this exact draft. Open Team approvals in Queue.';
const REVIEW_LOCKED = 'Return the post to Review before changing its approved content or schedule.';
const reviewPolicy = (db, workspace) => Boolean(workspace && db.prepare(
  'SELECT requires_two_reviewers FROM workspaces WHERE id=?').get(workspace)?.requires_two_reviewers);
const validDispatchApproval = (db, post) => !reviewPolicy(db, post.workspace_id) || Boolean(db.prepare(
  'SELECT 1 FROM team_required_approval_counts WHERE post_id=? AND approvals>=2 AND changes=0').get(post.id));

// The checks live in SQLite so status writers using REST, scoped public API,
// MCP, bulk saves or Calendar cannot accidentally skip the Queue contract.
const protectedFields = [
  'workspace_id','user_id','author_id','platform','account','text','comment','media','date','time','timezone','post_type',
  'variants','youtube_title','platform_meta','thread_items','alt_texts','signature_id','thread_delay_minutes','team_video_asset_id',
  'recycle','recycle_until','repeat_every_days',
];
const contentUnchanged = protectedFields.map(key => `NEW.${key} IS OLD.${key}`).join(' AND ');
const policyFor = expr => `EXISTS (SELECT 1 FROM workspaces WHERE id=${expr} AND requires_two_reviewers=1)`;
const approvalCounts = `
  SELECT p.id AS post_id, COALESCE(SUM(o.opinion='support'),0) approvals,
         COALESCE(SUM(o.opinion='changes'),0) changes
  FROM posts p JOIN team_review_opinions o ON o.post_id=p.id
     AND o.workspace_id=p.workspace_id AND o.review_version=p.required_review_version AND o.formal=1
  WHERE o.reviewer_user_id<>COALESCE(p.author_id,p.user_id)
    AND EXISTS (SELECT 1 FROM workspace_members m WHERE m.user_id=o.reviewer_user_id
      AND m.workspace_id=p.workspace_id AND m.status='active' AND m.role IN ('owner','admin','editor'))
  GROUP BY p.id`;
const REQUIRED_APPROVAL_MIGRATION = `
  ALTER TABLE workspaces ADD COLUMN requires_two_reviewers INTEGER NOT NULL DEFAULT 0 CHECK(requires_two_reviewers IN (0,1));
  ALTER TABLE posts ADD COLUMN required_review_version TEXT;
  ALTER TABLE team_review_opinions ADD COLUMN formal INTEGER NOT NULL DEFAULT 0 CHECK(formal IN (0,1));
  CREATE VIEW team_required_approval_counts AS ${approvalCounts};
  CREATE TRIGGER team_required_insert_guard BEFORE INSERT ON posts
    WHEN NEW.status IN ('ready','posted') AND ${policyFor('NEW.workspace_id')}
    BEGIN SELECT RAISE(ABORT, 'omni_team_review_required'); END;
  CREATE TRIGGER team_required_update_guard BEFORE UPDATE ON posts
    WHEN (NEW.status='ready' OR (NEW.status='posted' AND OLD.status<>'posted'))
      AND (${policyFor('NEW.workspace_id')} OR (OLD.status='ready' AND ${policyFor('OLD.workspace_id')}))
    BEGIN
      SELECT CASE
        WHEN OLD.status='posted' THEN RAISE(ABORT, 'omni_team_review_required')
        WHEN OLD.status='ready' AND (NOT (${contentUnchanged}) OR NEW.required_review_version IS NOT OLD.required_review_version)
          THEN RAISE(ABORT, 'omni_team_review_locked')
        WHEN OLD.status<>'ready'
          AND (OLD.status <> 'review' OR NEW.status <> 'ready' OR NEW.required_review_version IS NULL
               OR NOT (${contentUnchanged}) OR NOT EXISTS (SELECT 1 FROM team_required_approval_counts
                   WHERE post_id=OLD.id AND approvals>=2 AND changes=0))
          THEN RAISE(ABORT, 'omni_team_review_required')
      END;
    END;
  CREATE TRIGGER team_required_clear_receipt AFTER UPDATE ON posts
    WHEN NEW.status IN ('draft','review')
      AND (OLD.status<>NEW.status OR NOT (${contentUnchanged}))
      AND (${policyFor('OLD.workspace_id')} OR ${policyFor('NEW.workspace_id')})
    BEGIN
      DELETE FROM team_review_opinions WHERE post_id=NEW.id AND formal=1;
      UPDATE posts SET required_review_version=NULL WHERE id=NEW.id AND required_review_version IS NOT NULL;
    END;
`;
module.exports = { REQUIRED_APPROVAL_MIGRATION, REVIEW_REQUIRED, REVIEW_LOCKED, reviewPolicy, validDispatchApproval };
