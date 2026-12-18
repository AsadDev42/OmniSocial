'use strict';

// Phase 5 AI Creation Suite & Multi-Agent Social OS Express Router
// Standalone router ready to mount in backend/src/app.js or isolated test harnesses:
//   - GET/POST /api/copilot/threads
//   - GET/POST /api/copilot/threads/:id/messages
//   - POST     /api/ai/research-to-post
//   - POST     /api/ai/split-thread
//   - POST     /api/ai/extract-url
//   - POST     /api/ai/generate-image
//   - POST     /api/ai/generate-video
//   - POST     /api/ai/generate-slideshow
//   - POST     /api/ai/clip-youtube
//   - GET      /api/ai/connectors
//   - GET/POST /api/ai/connectors/:provider/invoke  (heygen|reelfarm|hubspot)
//   - GET      /api/ai/runs
//   - GET      /api/ai/runs/:traceId
//   - GET      /api/hitl/approvals
//   - POST     /api/hitl/approvals/:id/decide       (approve|reject|changes_requested)

const express = require('express');
const { verifyToken } = require('../auth');
const { createJobStore } = require('../job-store');
const { createLlmRouter } = require('./llm-providers');
const {
  SOCIAL_OS_MIGRATION_SQL,
  createSocialOsOrchestrator,
  listRuns,
  getRun,
  listHitlApprovals,
  decideHitlApproval,
  expireTimedOutApprovals,
} = require('./orchestrator');
const { createCopilotService } = require('./copilot');
const {
  AI_STUDIO_CONNECTOR_MIGRATION_SQL,
  CONNECTOR_SPECS,
  generateAiImage,
  generateAiVideo,
  pollAiVideoJob,
  generateSlideshow,
  clipYouTubeToShorts,
  getConnectorStatus,
  invokeCreativeConnector,
} = require('./video-clipper');

const AI_SOCIAL_OS_MIGRATION_SQL = `${SOCIAL_OS_MIGRATION_SQL}\n${AI_STUDIO_CONNECTOR_MIGRATION_SQL}`;
const ROLE_RANK = Object.freeze({ viewer: 1, editor: 2, admin: 3, owner: 4 });

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}

function strictPositiveInt(raw) {
  if (typeof raw === 'number' && Number.isInteger(raw) && raw >= 1 && raw <= 1000000000) return raw;
  if (typeof raw === 'string' && /^\d+$/.test(raw.trim())) {
    const n = Number(raw.trim());
    if (Number.isInteger(n) && n >= 1 && n <= 1000000000) return n;
  }
  return null;
}

function parseIntClamped(raw, fallback, min, max) {
  const n = Number(raw);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.floor(n)));
}

function buildDefaultRequireAuth(db, jwtSecret) {
  return (req, res, next) => {
    const header = req.headers.authorization || '';
    const bearer = /^Bearer ([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)$/i.exec(header);
    const payload = bearer && jwtSecret ? verifyToken(bearer[1], jwtSecret) : null;
    if (!payload) {
      return res.status(401).json({ ok: false, error: 'Authentication required.' });
    }
    const user = db.prepare('SELECT id, token_version FROM users WHERE id = ?').get(payload.sub);
    if (!user || Number(payload.tv || 0) !== Number(user.token_version || 0)) {
      return res.status(401).json({ ok: false, error: 'Session expired. Please sign in again.' });
    }
    req.userId = user.id;
    req.tokenVersion = payload.tv || 0;
    return next();
  };
}

function buildDefaultResolveWorkspaceFor(db) {
  return (req, res, minRole = 'viewer', explicitWsId = undefined) => {
    const rawId = explicitWsId !== undefined
      ? explicitWsId
      : (isPlainObject(req.body) && req.body.workspace_id !== undefined ? req.body.workspace_id : req.query?.workspace_id);

    if (rawId !== undefined && rawId !== null && rawId !== '') {
      const wsId = strictPositiveInt(rawId);
      if (!wsId) {
        res.status(404).json({ ok: false, error: 'Workspace not found.' });
        return null;
      }
      const ws = db.prepare('SELECT * FROM workspaces WHERE id = ?').get(wsId);
      if (!ws) {
        res.status(404).json({ ok: false, error: 'Workspace not found.' });
        return null;
      }
      let role = Number(ws.owner_id) === Number(req.userId) ? 'owner' : null;
      if (!role) {
        const mem = db.prepare(
          `SELECT role FROM workspace_members WHERE workspace_id = ? AND user_id = ? AND status = 'active'`
        ).get(wsId, req.userId);
        role = mem ? mem.role : null;
      }
      if (!role) {
        res.status(403).json({ ok: false, error: 'Not a member of this workspace.' });
        return null;
      }
      if ((ROLE_RANK[role] || 0) < (ROLE_RANK[minRole] || 1)) {
        res.status(403).json({ ok: false, error: `Workspace role "${minRole}" or higher is required.` });
        return null;
      }
      return { workspaceId: wsId, role, workspace: ws };
    }

    // Default to user's first active workspace, or personal scope (workspaceId = null, role = 'owner')
    const owned = db.prepare('SELECT * FROM workspaces WHERE owner_id = ? ORDER BY id ASC LIMIT 1').get(req.userId);
    if (owned) {
      return { workspaceId: owned.id, role: 'owner', workspace: owned };
    }
    const mem = db.prepare(
      `SELECT m.workspace_id, m.role, w.name, w.owner_id
       FROM workspace_members m
       JOIN workspaces w ON w.id = m.workspace_id
       WHERE m.user_id = ? AND m.status = 'active'
       ORDER BY m.workspace_id ASC LIMIT 1`
    ).get(req.userId);
    if (mem) {
      if ((ROLE_RANK[mem.role] || 0) < (ROLE_RANK[minRole] || 1)) {
        res.status(403).json({ ok: false, error: `Workspace role "${minRole}" or higher is required.` });
        return null;
      }
      return { workspaceId: mem.workspace_id, role: mem.role, workspace: { id: mem.workspace_id, name: mem.name, owner_id: mem.owner_id } };
    }
    return { workspaceId: null, role: 'owner', workspace: null };
  };
}

function sendRouteError(res, err) {
  const status = (err && Number.isInteger(err.statusCode) && err.statusCode >= 400 && err.statusCode < 600)
    ? err.statusCode
    : (err && err.code === 'HITL_NOT_FOUND' ? 404
      : err && (err.code === 'HITL_ALREADY_DECIDED' || err.code === 'HITL_EXPIRED_REJECTED') ? 409
      : err && (err.code === 'INVALID_HITL_DECISION' || err.code === 'SSRF_BLOCKED' || err.code === 'BYOK_KEY_REQUIRED') ? 400
      : 500);
  return res.status(status).json({
    ok: false,
    code: (err && err.code) || 'AI_ROUTE_ERROR',
    ...(err && err.provider ? { provider: err.provider } : {}),
    error: (err && err.message) || 'Unexpected AI service error.',
  });
}

function listRecentAiJobs(db, { workspaceId = null, traceId = null, limit = 30 } = {}) {
  if (!db) return [];
  try {
    const hasTable = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='workflow_jobs'").get();
    if (!hasTable) return [];
    const clauses = ["job_type IN ('ai_video_poll','ai_slideshow_render','ai_youtube_clip')"];
    const params = [];
    if (workspaceId !== null && workspaceId !== undefined) {
      clauses.push('workspace_id = ?');
      params.push(workspaceId);
    }
    const rows = db.prepare(
      `SELECT * FROM workflow_jobs WHERE ${clauses.join(' AND ')} ORDER BY created_at DESC LIMIT ?`
    ).all(...params, Math.max(1, Math.min(100, Number(limit) || 30)));
    const hydrated = rows.map((r) => {
      let payload = {};
      let result = null;
      try { payload = r.payload_json ? JSON.parse(r.payload_json) : {}; } catch { /* ignore */ }
      try { result = r.result_json ? JSON.parse(r.result_json) : null; } catch { /* ignore */ }
      return {
        id: r.id,
        job_type: r.job_type,
        workspace_id: r.workspace_id,
        state: r.state,
        attempt: r.attempt,
        max_attempts: r.max_attempts,
        trace_id: payload.trace_id || null,
        payload,
        result,
        last_error: r.last_error || '',
        created_at: r.created_at,
        updated_at: r.updated_at,
      };
    });
    return traceId ? hydrated.filter((j) => j.trace_id === traceId) : hydrated;
  } catch {
    return [];
  }
}

function createAiSocialOsRouter(db, deps = {}) {
  const router = express.Router();
  const env = deps.env || process.env;
  const fetchImpl = deps.fetchImpl || globalThis.fetch;
  const lookupImpl = deps.lookupImpl;
  const execFileImpl = deps.execFileImpl;
  const encryptionKey = deps.encryptionKey || null;
  const mediaStorage = deps.mediaStorage || null;
  const now = typeof deps.now === 'function' ? deps.now : () => Date.now();

  let jobStore = deps.jobStore || null;
  if (!jobStore && db) {
    try {
      const hasJobs = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='workflow_jobs'").get();
      if (hasJobs) jobStore = createJobStore(db);
    } catch { /* non-fatal */ }
  }

  try {
    if (db && typeof db.exec === 'function') {
      db.exec(AI_SOCIAL_OS_MIGRATION_SQL);
    }
  } catch { /* ignore if read-only */ }

  const llmRouter = deps.llmRouter || createLlmRouter({ env, fetchImpl, lookupImpl });
  const orchestrator = deps.orchestrator || createSocialOsOrchestrator({
    db,
    llmRouter,
    costCeilingUsd: deps.costCeilingUsd,
    now,
  });
  const copilot = deps.copilot || createCopilotService(db, {
    llmRouter,
    orchestrator,
    env,
    fetchImpl,
    lookupImpl,
  });

  const requireAuth = typeof deps.requireAuth === 'function'
    ? deps.requireAuth
    : buildDefaultRequireAuth(db, deps.jwtSecret || env.JWT_SECRET || '');

  const resolveWsRaw = typeof deps.resolveWorkspaceFor === 'function'
    ? deps.resolveWorkspaceFor
    : buildDefaultResolveWorkspaceFor(db);

  function resolveWorkspaceContext(req, res, minRole = 'viewer') {
    const out = resolveWsRaw(req, res, minRole);
    if (!out) return null;
    if (typeof out === 'object' && 'workspaceId' in out) return out;
    if (typeof out === 'object' && out.ws && out.ws.id) {
      return { workspaceId: out.ws.id, role: out.role || 'owner', workspace: out.ws };
    }
    if (typeof out === 'object' && out.id) {
      return { workspaceId: out.id, role: out.role || 'owner', workspace: out };
    }
    return { workspaceId: null, role: 'owner', workspace: null };
  }

  // Ensure JSON body parsing if router is mounted directly without app-level express.json()
  router.use(express.json({ limit: '4mb' }));

  // ===================== COPILOT THREADS & MESSAGES (PZ-071) =====================

  // Clients must negotiate chat support before posting to legacy Copilot routes.
  router.get('/api/copilot/assistant', requireAuth, (req, res) => {
    if (!resolveWorkspaceContext(req, res, 'viewer')) return;
    return res.json({ ok: true, chat_mode: 'local_ollama' });
  });

  router.get('/api/copilot/threads', requireAuth, (req, res) => {
    try {
      const ws = resolveWorkspaceContext(req, res, 'viewer');
      if (!ws) return;
      const limit = parseIntClamped(req.query?.limit, 50, 1, 200);
      const offset = parseIntClamped(req.query?.offset, 0, 0, 10000);
      const threads = copilot.listThreads({
        workspaceId: ws.workspaceId,
        userId: req.userId,
        limit,
        offset,
      });
      res.json({
        ok: true,
        providers: llmRouter.listProviders(),
        threads,
      });
    } catch (err) {
      sendRouteError(res, err);
    }
  });

  router.post('/api/copilot/threads', requireAuth, (req, res) => {
    try {
      const ws = resolveWorkspaceContext(req, res, 'editor');
      if (!ws) return;
      const body = isPlainObject(req.body) ? req.body : {};
      const thread = copilot.createThread({
        workspaceId: ws.workspaceId,
        userId: req.userId,
        title: body.title,
        channelScope: body.channel_scope || body.channelScope || body.platforms,
        provider: body.provider,
        model: body.model,
        context: body.context,
      });
      res.status(201).json({ ok: true, thread });
    } catch (err) {
      sendRouteError(res, err);
    }
  });

  router.get('/api/copilot/threads/:id/messages', requireAuth, (req, res) => {
    try {
      const ws = resolveWorkspaceContext(req, res, 'viewer');
      if (!ws) return;
      const limit = parseIntClamped(req.query?.limit, 100, 1, 500);
      const result = copilot.listMessages({
        threadId: req.params.id,
        workspaceId: ws.workspaceId,
        userId: req.userId,
        limit,
        chatOnly: req.query?.mode === 'chat',
      });
      if (!result) {
        return res.status(404).json({ ok: false, code: 'THREAD_NOT_FOUND', error: 'Copilot thread not found.' });
      }
      return res.json({ ok: true, thread: result.thread, messages: result.messages });
    } catch (err) {
      return sendRouteError(res, err);
    }
  });

  router.post('/api/copilot/threads/:id/messages', requireAuth, async (req, res) => {
    try {
      const ws = resolveWorkspaceContext(req, res, 'editor');
      if (!ws) return;
      const body = isPlainObject(req.body) ? req.body : {};
      const content = body.content !== undefined ? body.content : body.message;
      const result = await copilot.sendMessage({
        threadId: req.params.id,
        workspaceId: ws.workspaceId,
        userId: req.userId,
        content,
        platforms: body.platforms || body.channel_scope,
        action: body.action,
        provider: body.provider,
        model: body.model,
        saveDrafts: body.save_drafts !== false,
        brandVoice: isPlainObject(body.brand_voice) ? body.brand_voice : {},
      });
      return res.status(201).json(result);
    } catch (err) {
      return sendRouteError(res, err);
    }
  });

  // ===================== RESEARCH, SPLIT THREAD & URL EXTRACTOR (PZ-072–074) =====================

  router.post('/api/ai/research-to-post', requireAuth, async (req, res) => {
    try {
      const ws = resolveWorkspaceContext(req, res, 'editor');
      if (!ws) return;
      const body = isPlainObject(req.body) ? req.body : {};
      const result = await copilot.researchToPost({
        topic: body.topic,
        brief: body.brief,
        platforms: body.platforms,
        voice: body.voice,
        format: body.format,
        searchProvider: body.search_provider || body.searchProvider || 'none',
        saveDrafts: Boolean(body.save_drafts),
        brandVoice: isPlainObject(body.brand_voice) ? body.brand_voice : {},
        provider: body.provider,
        model: body.model,
        workspaceId: ws.workspaceId,
        userId: req.userId,
      });
      return res.status(result.quarantined ? 422 : 200).json(result);
    } catch (err) {
      return sendRouteError(res, err);
    }
  });

  router.post('/api/ai/split-thread', requireAuth, async (req, res) => {
    try {
      const ws = resolveWorkspaceContext(req, res, 'editor');
      if (!ws) return;
      const body = isPlainObject(req.body) ? req.body : {};
      const result = await copilot.splitThread({
        text: body.text,
        platform: body.platform || 'X',
        maxChars: body.max_chars ?? body.maxChars ?? null,
        includeHook: body.include_hook !== false,
        includeCta: body.include_cta !== false,
        ctaText: body.cta_text || body.ctaText || '',
        numbering: body.numbering || 'fraction',
        provider: body.provider,
        model: body.model,
      });
      return res.status(result.quarantined ? 422 : 200).json(result);
    } catch (err) {
      return sendRouteError(res, err);
    }
  });

  router.post('/api/ai/extract-url', requireAuth, async (req, res) => {
    try {
      const ws = resolveWorkspaceContext(req, res, 'editor');
      if (!ws) return;
      const body = isPlainObject(req.body) ? req.body : {};
      const result = await copilot.extractUrlToPosts({
        url: body.url,
        platforms: body.platforms,
        variations: body.variations,
        saveDrafts: Boolean(body.save_drafts),
        brandVoice: isPlainObject(body.brand_voice) ? body.brand_voice : {},
        provider: body.provider,
        model: body.model,
        workspaceId: ws.workspaceId,
        userId: req.userId,
      });
      return res.status(result.quarantined ? 422 : 200).json(result);
    } catch (err) {
      return sendRouteError(res, err);
    }
  });

  // ===================== AI IMAGE, VIDEO, SLIDESHOW & YOUTUBE CLIPPER (PZ-075–078) =====================

  router.post('/api/ai/generate-image', requireAuth, async (req, res) => {
    try {
      const ws = resolveWorkspaceContext(req, res, 'editor');
      if (!ws) return;
      const body = isPlainObject(req.body) ? req.body : {};
      const result = await generateAiImage({
        prompt: body.prompt,
        provider: body.provider || 'openai',
        model: body.model,
        size: body.size || '1024x1024',
        expandPrompt: Boolean(body.expand_prompt),
        altText: body.alt_text || '',
        workspaceId: ws.workspaceId,
        userId: req.userId,
        env,
        fetchImpl,
        lookupImpl,
        llmRouter,
        mediaStorage,
        db,
      });
      return res.status(201).json(result);
    } catch (err) {
      return sendRouteError(res, err);
    }
  });

  router.post('/api/ai/generate-video', requireAuth, async (req, res) => {
    try {
      const ws = resolveWorkspaceContext(req, res, 'editor');
      if (!ws) return;
      const body = isPlainObject(req.body) ? req.body : {};
      if (body.poll_external_job_id) {
        const polled = await pollAiVideoJob({
          externalJobId: body.poll_external_job_id,
          provider: body.provider || 'seedance',
          jobId: body.job_id || null,
          workspaceId: ws.workspaceId,
          userId: req.userId,
          env,
          fetchImpl,
          lookupImpl,
          jobStore,
          mediaStorage,
          db,
        });
        return res.status(200).json(polled);
      }
      const result = await generateAiVideo({
        prompt: body.prompt,
        provider: body.provider || 'seedance',
        aspectRatio: body.aspect_ratio || '9:16',
        durationSeconds: body.duration_seconds,
        generateAudio: body.generate_audio !== false,
        referenceImages: body.reference_images || [],
        workspaceId: ws.workspaceId,
        userId: req.userId,
        env,
        fetchImpl,
        lookupImpl,
        jobStore,
      });
      return res.status(202).json(result);
    } catch (err) {
      return sendRouteError(res, err);
    }
  });

  router.post('/api/ai/generate-slideshow', requireAuth, async (req, res) => {
    try {
      const ws = resolveWorkspaceContext(req, res, 'editor');
      if (!ws) return;
      const body = isPlainObject(req.body) ? req.body : {};
      const result = await generateSlideshow({
        prompt: body.prompt || '',
        slides: body.slides || null,
        aspectRatio: body.aspect_ratio || '9:16',
        crossfadeSeconds: body.crossfade_seconds,
        enableTts: Boolean(body.enable_tts),
        voiceId: body.voice_id || null,
        renderNow: Boolean(body.render_now),
        workspaceId: ws.workspaceId,
        userId: req.userId,
        env,
        llmRouter,
        jobStore,
        mediaStorage,
        db,
        execFileImpl,
      });
      return res.status(result.status === 'completed' ? 201 : 202).json(result);
    } catch (err) {
      return sendRouteError(res, err);
    }
  });

  router.post('/api/ai/clip-youtube', requireAuth, async (req, res) => {
    try {
      const ws = resolveWorkspaceContext(req, res, 'editor');
      if (!ws) return;
      const body = isPlainObject(req.body) ? req.body : {};
      const result = await clipYouTubeToShorts({
        youtubeUrl: body.youtube_url || body.url,
        pipeline: body.pipeline || 'local_ffmpeg',
        fitMode: body.fit_mode || 'blur',
        burnCaptions: body.burn_captions !== false,
        captionFormat: body.caption_format || 'ass',
        maxClips: body.max_clips,
        minClipSeconds: body.min_clip_seconds,
        maxClipSeconds: body.max_clip_seconds,
        channels: body.channels,
        transcript: body.transcript || null,
        videoTitle: body.video_title || 'YouTube Highlight',
        saveDrafts: body.save_drafts !== false,
        workspaceId: ws.workspaceId,
        userId: req.userId,
        env,
        fetchImpl,
        lookupImpl,
        llmRouter,
        jobStore,
        db,
      });
      return res.status(202).json(result);
    } catch (err) {
      return sendRouteError(res, err);
    }
  });

  // ===================== 3RD-PARTY BYOK CONNECTORS (PZ-081) =====================

  router.get('/api/ai/connectors', requireAuth, (req, res) => {
    try {
      const ws = resolveWorkspaceContext(req, res, 'viewer');
      if (!ws) return;
      const connectors = Object.keys(CONNECTOR_SPECS).map((provider) =>
        getConnectorStatus(db, { workspaceId: ws.workspaceId, provider, encryptionKey, env })
      );
      return res.json({ ok: true, connectors });
    } catch (err) {
      return sendRouteError(res, err);
    }
  });

  router.get('/api/ai/connectors/:provider/invoke', requireAuth, (req, res) => {
    try {
      const ws = resolveWorkspaceContext(req, res, 'viewer');
      if (!ws) return;
      const status = getConnectorStatus(db, {
        workspaceId: ws.workspaceId,
        provider: req.params.provider,
        encryptionKey,
        env,
      });
      return res.json(status);
    } catch (err) {
      return sendRouteError(res, err);
    }
  });

  router.post('/api/ai/connectors/:provider/invoke', requireAuth, async (req, res) => {
    try {
      const body = isPlainObject(req.body) ? req.body : {};
      const action = String(body.action || 'status').toLowerCase();
      const minRole = action === 'configure' ? 'admin' : (action === 'status' ? 'viewer' : 'editor');
      const ws = resolveWorkspaceContext(req, res, minRole);
      if (!ws) return;
      const result = await invokeCreativeConnector(db, {
        provider: req.params.provider,
        action,
        params: isPlainObject(body.params) ? body.params : {},
        apiKey: body.api_key || '',
        workspaceId: ws.workspaceId,
        userId: req.userId,
        encryptionKey,
        env,
        fetchImpl,
        lookupImpl,
      });
      return res.status(action === 'configure' ? 201 : 200).json(result);
    } catch (err) {
      return sendRouteError(res, err);
    }
  });

  // ===================== AI PIPELINE RUNS & HITL APPROVALS =====================

  router.get('/api/ai/runs', requireAuth, (req, res) => {
    try {
      const ws = resolveWorkspaceContext(req, res, 'viewer');
      if (!ws) return;
      const limit = parseIntClamped(req.query?.limit, 30, 1, 200);
      const status = typeof req.query?.status === 'string' && req.query.status.trim() ? req.query.status.trim() : null;
      const runs = listRuns(db, { workspaceId: ws.workspaceId, status, limit });
      const jobs = listRecentAiJobs(db, { workspaceId: ws.workspaceId, limit });
      return res.json({ ok: true, runs, jobs });
    } catch (err) {
      return sendRouteError(res, err);
    }
  });

  router.get('/api/ai/runs/:traceId', requireAuth, (req, res) => {
    try {
      const ws = resolveWorkspaceContext(req, res, 'viewer');
      if (!ws) return;
      const traceId = String(req.params.traceId || '').trim();
      const runBundle = getRun(db, traceId);
      const jobs = listRecentAiJobs(db, { workspaceId: ws.workspaceId, traceId, limit: 20 });

      if (!runBundle) {
        if (jobs.length > 0) {
          return res.json({ ok: true, run: null, spans: [], artifacts: [], approvals: [], jobs });
        }
        return res.status(404).json({ ok: false, code: 'RUN_NOT_FOUND', error: 'Pipeline run not found.' });
      }
      if (ws.workspaceId !== null && runBundle.run.workspace_id !== null && Number(runBundle.run.workspace_id) !== Number(ws.workspaceId)) {
        return res.status(404).json({ ok: false, code: 'RUN_NOT_FOUND', error: 'Pipeline run not found.' });
      }
      return res.json({
        ok: true,
        run: runBundle.run,
        spans: runBundle.spans,
        artifacts: runBundle.artifacts,
        approvals: runBundle.approvals,
        jobs,
      });
    } catch (err) {
      return sendRouteError(res, err);
    }
  });

  router.get('/api/hitl/approvals', requireAuth, (req, res) => {
    try {
      const ws = resolveWorkspaceContext(req, res, 'viewer');
      if (!ws) return;
      // Fail-closed SLA timeout sweep before listing
      expireTimedOutApprovals(db, now);
      const limit = parseIntClamped(req.query?.limit, 50, 1, 200);
      const rawStatus = typeof req.query?.status === 'string' ? req.query.status.trim().toLowerCase() : 'pending';
      const statusFilter = rawStatus === 'all' || rawStatus === '' ? null : rawStatus;
      const approvals = listHitlApprovals(db, {
        workspaceId: ws.workspaceId,
        status: statusFilter,
        limit,
      });
      return res.json({ ok: true, approvals });
    } catch (err) {
      return sendRouteError(res, err);
    }
  });

  router.post('/api/hitl/approvals/:id/decide', requireAuth, (req, res) => {
    try {
      const body = isPlainObject(req.body) ? req.body : {};
      const decision = String(body.decision || '').trim().toLowerCase();
      const note = typeof body.note === 'string' ? body.note.trim().slice(0, 1000) : '';
      const isApprove = decision === 'approve' || decision === 'approved';
      // Elevated approval promotion requires owner/admin; reject/changes allowed for editor+
      const ws = resolveWorkspaceContext(req, res, isApprove ? 'admin' : 'editor');
      if (!ws) return;

      const existing = db.prepare('SELECT * FROM hitl_approvals WHERE id = ?').get(String(req.params.id || ''));
      if (!existing) {
        return res.status(404).json({ ok: false, code: 'HITL_NOT_FOUND', error: 'HITL approval record not found.' });
      }
      if (ws.workspaceId !== null && existing.workspace_id !== null && Number(existing.workspace_id) !== Number(ws.workspaceId)) {
        return res.status(404).json({ ok: false, code: 'HITL_NOT_FOUND', error: 'HITL approval record not found.' });
      }

      const outcome = decideHitlApproval(db, {
        approvalId: existing.id,
        decision,
        decidedBy: req.userId,
        note,
        now,
      });

      // Sync linked draft post status safely (NEVER directly sets 'posted' — only 'ready' on admin approve or 'draft' on reject)
      let syncedPostStatus = outcome.post_status;
      if (outcome.approval.post_id) {
        try {
          const post = db.prepare('SELECT id, status FROM posts WHERE id = ?').get(outcome.approval.post_id);
          if (post && post.status !== 'posted') {
            db.prepare('UPDATE posts SET status = ?, approved_by = ?, updated_at = datetime(\'now\') WHERE id = ?')
              .run(syncedPostStatus, isApprove ? req.userId : null, post.id);
          }
        } catch { /* non-fatal */ }
      }

      return res.json({
        ok: true,
        approval: outcome.approval,
        post_status: syncedPostStatus,
      });
    } catch (err) {
      return sendRouteError(res, err);
    }
  });

  return router;
}

module.exports = {
  AI_SOCIAL_OS_MIGRATION_SQL,
  SOCIAL_OS_MIGRATION_SQL,
  AI_STUDIO_CONNECTOR_MIGRATION_SQL,
  createAiSocialOsRouter,
};
