'use strict';

const TEAM_VIDEO_CONFLICT = 'A private Team Studio video can only stay on its Team Reel draft. Detach the video before moving, repeating, sharing or preparing the post for delivery.';

function teamVideoShapeIssue(previous, candidate) {
  if (!previous?.team_video_asset_id && !candidate.team_video_asset_id) return false;
  return !candidate.workspace_id || (candidate.status || 'draft') !== 'draft' ||
    candidate.post_type !== 'reel' || Boolean(candidate.media) || Boolean(candidate.recycle) ||
    Boolean(candidate.repeat_every_days) ||
    Boolean(previous && previous.status !== 'draft') ||
    Boolean(previous?.team_video_asset_id && previous.workspace_id !== candidate.workspace_id);
}

function teamVideoAssetExists(db, workspaceId, id) {
  return Boolean(db.prepare(`SELECT 1 FROM media_assets WHERE id = ? AND workspace_id = ?
    AND media_kind = 'video' AND status = 'ready' AND mime_type IN ('video/webm','video/mp4','video/quicktime')`).get(id, workspaceId));
}

function withoutTeamVideo(row) {
  const { team_video_asset_id: _privateReference, ...exportFields } = row;
  return exportFields;
}

module.exports = { TEAM_VIDEO_CONFLICT, teamVideoShapeIssue, teamVideoAssetExists, withoutTeamVideo };
