// OmniSocial completion store (2026-12-19) — persistence for the completion
// layer: approvals, email preferences, report schedules, team plan/members.
// Original code, Node builtins only, no third-party library (licence-clean).
//
// createCompleteStore({ db, filePath, env })
//   - db with prepare() (better-sqlite3 style, as in app.js): SQLite tables
//     complete_approvals / complete_email_prefs / complete_report_schedules /
//     complete_team_info are created if missing. teamInfo() reads the real
//     workspaces + workspace_members (+ users) tables when they exist.
//   - otherwise: JSON file at filePath, else env.COMPLETE_STORE_PATH, else
//     <backend>/data/complete-store.json. Atomic write (tmp + rename),
//     re-read before every operation so a second instance / restart sees
//     saved data. A corrupt file throws — it is never silently wiped.
// Honest rule: unknown plan/members => null, never invented.
"use strict";

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const clone = v => (v == null ? v : JSON.parse(JSON.stringify(v)));
const nowIso = () => new Date().toISOString();
const genId = p => p + "_" + crypto.randomBytes(6).toString("hex");
const LOCKED_ON = ["security", "billing"]; // mirror email-templates.js

function emptyData() {
  return { approvals: {}, emailPrefs: {}, reportSchedules: {}, teamInfo: {}, whatsapp: {} };
}

// ---------------------------------------------------------------- JSON mode
function jsonStore(filePath) {
  const load = () => {
    let raw;
    try { raw = fs.readFileSync(filePath, "utf8"); }
    catch (e) { if (e.code === "ENOENT") return emptyData(); throw e; }
    if (!raw.trim()) return emptyData();
    let data;
    try { data = JSON.parse(raw); }
    catch (e) {
      throw Object.assign(new Error(`Complete store file is corrupt JSON: ${filePath} (${e.message}). Fix or remove it manually — data was NOT wiped.`),
        { code: "store_corrupt", filePath });
    }
    return { ...emptyData(), ...data };
  };
  const save = data => {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    const tmp = filePath + ".tmp-" + process.pid;
    fs.writeFileSync(tmp, JSON.stringify(data, null, 2) + "\n");
    fs.renameSync(tmp, filePath); // atomic on same filesystem
  };
  // read-modify-write per operation: restart / second instance safe.
  const read = fn => fn(load());
  const write = fn => { const data = load(); const out = fn(data); save(data); return out; };
  return { kind: "json", filePath, read, write };
}

// -------------------------------------------------------------- SQLite mode
function sqliteStore(db) {
  db.prepare(`CREATE TABLE IF NOT EXISTS complete_approvals (
    id TEXT PRIMARY KEY, workspace_id TEXT, status TEXT,
    data TEXT NOT NULL, created_at TEXT, updated_at TEXT)`).run();
  db.prepare(`CREATE TABLE IF NOT EXISTS complete_email_prefs (
    user_id TEXT PRIMARY KEY, data TEXT NOT NULL, updated_at TEXT)`).run();
  db.prepare(`CREATE TABLE IF NOT EXISTS complete_report_schedules (
    id TEXT PRIMARY KEY, workspace_id TEXT, email TEXT, enabled INTEGER,
    next_run_at TEXT, data TEXT NOT NULL, created_at TEXT, updated_at TEXT)`).run();
  db.prepare(`CREATE TABLE IF NOT EXISTS complete_team_info (
    workspace_id TEXT PRIMARY KEY, plan TEXT, data TEXT NOT NULL, updated_at TEXT)`).run();
  db.prepare(`CREATE TABLE IF NOT EXISTS complete_whatsapp (
    id TEXT PRIMARY KEY, workspace_id TEXT, data TEXT NOT NULL, updated_at TEXT)`).run();
  return { kind: "sqlite", db };
}

// ------------------------------------------------------------ shared shaping
function shapeApproval(input, existing) {
  if (!input || typeof input !== "object") throw new TypeError("approval object required");
  const a = clone(input);
  // Share token security: raw token kabhi persist nahi hota, sirf SHA-256
  // hash. Legacy raw token aye to hash bana kar raw hata do (migration).
  if (a.shareToken && !a.shareTokenHash)
    a.shareTokenHash = crypto.createHash("sha256").update(String(a.shareToken)).digest("hex");
  delete a.shareToken;
  a.id = String(a.id || (existing && existing.id) || genId("apr"));
  a.createdAt = a.createdAt || (existing && existing.createdAt) || nowIso();
  a.updatedAt = nowIso();
  return a;
}
function shapeSchedule(input, existing) {
  if (!input || typeof input !== "object") throw new TypeError("schedule object required");
  const s = clone(input);
  s.id = String(s.id || (existing && existing.id) || genId("rep"));
  if (s.enabled === undefined) s.enabled = existing ? existing.enabled !== false : true;
  s.createdAt = s.createdAt || (existing && existing.createdAt) || nowIso();
  s.updatedAt = nowIso();
  return s;
}
function shapePrefs(prefs, existing) {
  if (!prefs || typeof prefs !== "object" || Array.isArray(prefs))
    throw new TypeError("preferences object required");
  const merged = { ...(existing || {}), ...clone(prefs) };
  for (const c of LOCKED_ON) if (c in merged) merged[c] = true; // always on
  return merged;
}
const byCreated = (a, b) =>
  String(a.createdAt || "").localeCompare(String(b.createdAt || "")) || String(a.id).localeCompare(String(b.id));

function filterApprovals(rows, { workspaceId, status } = {}) {
  return rows.filter(a =>
    (workspaceId === undefined || String(a.workspaceId ?? "") === String(workspaceId)) &&
    (status === undefined || a.status === status)).sort(byCreated);
}
function filterSchedules(rows, { workspaceId, enabled, dueBefore } = {}) {
  return rows.filter(s =>
    (workspaceId === undefined || String(s.workspaceId ?? "") === String(workspaceId)) &&
    (enabled === undefined || (s.enabled !== false) === !!enabled) &&
    (dueBefore === undefined || (s.enabled !== false && s.nextRunAt && new Date(s.nextRunAt) <= new Date(dueBefore))))
    .sort(byCreated);
}
function normalizeMember(m) {
  return {
    id: m.id ?? null,
    userId: m.userId ?? m.user_id ?? null,
    email: m.email ?? null,
    name: m.name ?? null,
    role: m.role ?? null,
    status: m.status ?? null,
  };
}
function shapeTeam(workspaceId, plan, members, source, extra = {}) {
  const list = (members || []).map(normalizeMember);
  return {
    workspaceId, plan: plan ?? null, members: list,
    memberCount: list.length,
    activeMemberCount: list.filter(m => !m.status || m.status === "active").length,
    source, ...extra,
  };
}

// ------------------------------------------------------------------- factory
function createCompleteStore({ db, filePath, env = process.env } = {}) {
  const useDb = !!(db && typeof db.prepare === "function");
  const backend = useDb ? sqliteStore(db) : jsonStore(
    filePath || (env && env.COMPLETE_STORE_PATH)
    || path.join(__dirname, "..", "data", "complete-store.json"));

  // -- approvals ------------------------------------------------------------
  function getApproval(id) {
    if (id == null) return null;
    if (useDb) {
      const row = db.prepare("SELECT data FROM complete_approvals WHERE id = ?").get(String(id));
      return row ? JSON.parse(row.data) : null;
    }
    return backend.read(d => clone(d.approvals[String(id)] || null));
  }
  function setApproval(approval) {
    const existing = approval && approval.id ? getApproval(approval.id) : null;
    const a = shapeApproval(approval, existing);
    if (useDb) {
      db.prepare(`INSERT INTO complete_approvals (id, workspace_id, status, data, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET workspace_id=excluded.workspace_id, status=excluded.status,
          data=excluded.data, updated_at=excluded.updated_at`)
        .run(a.id, a.workspaceId != null ? String(a.workspaceId) : null, a.status || null,
          JSON.stringify(a), a.createdAt, a.updatedAt);
    } else {
      backend.write(d => { d.approvals[a.id] = a; });
    }
    return clone(a);
  }
  function listApprovals(filter = {}) {
    const rows = useDb
      ? db.prepare("SELECT data FROM complete_approvals").all().map(r => JSON.parse(r.data))
      : backend.read(d => Object.values(d.approvals));
    return clone(filterApprovals(rows, filter));
  }
  function deleteApproval(id) {
    if (useDb) return db.prepare("DELETE FROM complete_approvals WHERE id = ?").run(String(id)).changes > 0;
    return backend.write(d => {
      const had = String(id) in d.approvals; delete d.approvals[String(id)]; return had;
    });
  }

  // -- email preferences ------------------------------------------------------
  function getEmailPrefs(userId) {
    if (userId == null) return null;
    if (useDb) {
      const row = db.prepare("SELECT data FROM complete_email_prefs WHERE user_id = ?").get(String(userId));
      return row ? JSON.parse(row.data) : null;
    }
    return backend.read(d => clone(d.emailPrefs[String(userId)] || null));
  }
  function setEmailPrefs(userId, prefs) {
    if (userId == null || userId === "") throw new TypeError("userId required");
    const merged = shapePrefs(prefs, getEmailPrefs(userId));
    if (useDb) {
      db.prepare(`INSERT INTO complete_email_prefs (user_id, data, updated_at) VALUES (?, ?, ?)
        ON CONFLICT(user_id) DO UPDATE SET data=excluded.data, updated_at=excluded.updated_at`)
        .run(String(userId), JSON.stringify(merged), nowIso());
    } else {
      backend.write(d => { d.emailPrefs[String(userId)] = merged; });
    }
    return clone(merged);
  }
  function listEmailPrefs() {
    if (useDb) {
      return Object.fromEntries(db.prepare("SELECT user_id, data FROM complete_email_prefs").all()
        .map(r => [r.user_id, JSON.parse(r.data)]));
    }
    return backend.read(d => clone(d.emailPrefs));
  }

  // -- report schedules -------------------------------------------------------
  function getSchedule(id) {
    if (id == null) return null;
    if (useDb) {
      const row = db.prepare("SELECT data FROM complete_report_schedules WHERE id = ?").get(String(id));
      return row ? JSON.parse(row.data) : null;
    }
    return backend.read(d => clone(d.reportSchedules[String(id)] || null));
  }
  function setSchedule(schedule) {
    const existing = schedule && schedule.id ? getSchedule(schedule.id) : null;
    const s = shapeSchedule(schedule, existing);
    if (useDb) {
      db.prepare(`INSERT INTO complete_report_schedules
          (id, workspace_id, email, enabled, next_run_at, data, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET workspace_id=excluded.workspace_id, email=excluded.email,
          enabled=excluded.enabled, next_run_at=excluded.next_run_at, data=excluded.data,
          updated_at=excluded.updated_at`)
        .run(s.id, s.workspaceId != null ? String(s.workspaceId) : null, s.email || null,
          s.enabled === false ? 0 : 1, s.nextRunAt || null, JSON.stringify(s), s.createdAt, s.updatedAt);
    } else {
      backend.write(d => { d.reportSchedules[s.id] = s; });
    }
    return clone(s);
  }
  function listSchedules(filter = {}) {
    const rows = useDb
      ? db.prepare("SELECT data FROM complete_report_schedules").all().map(r => JSON.parse(r.data))
      : backend.read(d => Object.values(d.reportSchedules));
    return clone(filterSchedules(rows, filter));
  }
  function deleteSchedule(id) {
    if (useDb) return db.prepare("DELETE FROM complete_report_schedules WHERE id = ?").run(String(id)).changes > 0;
    return backend.write(d => {
      const had = String(id) in d.reportSchedules; delete d.reportSchedules[String(id)]; return had;
    });
  }

  // -- team plan / members ----------------------------------------------------
  function storedTeamInfo(workspaceId) {
    if (useDb) {
      try {
        const row = db.prepare("SELECT data FROM complete_team_info WHERE workspace_id = ?")
          .get(String(workspaceId));
        return row ? JSON.parse(row.data) : null;
      } catch { return null; }
    }
    return backend.read(d => clone(d.teamInfo[String(workspaceId)] || null));
  }
  function setTeamInfo(workspaceId, info = {}) {
    if (workspaceId == null || workspaceId === "") throw new TypeError("workspaceId required");
    const shaped = shapeTeam(workspaceId, info.plan ?? null, info.members || [], "complete_store",
      info.name ? { name: info.name } : {});
    shaped.updatedAt = nowIso();
    if (useDb) {
      db.prepare(`INSERT INTO complete_team_info (workspace_id, plan, data, updated_at) VALUES (?, ?, ?, ?)
        ON CONFLICT(workspace_id) DO UPDATE SET plan=excluded.plan, data=excluded.data,
          updated_at=excluded.updated_at`)
        .run(String(workspaceId), shaped.plan, JSON.stringify(shaped), shaped.updatedAt);
    } else {
      backend.write(d => { d.teamInfo[String(workspaceId)] = shaped; });
    }
    return clone(shaped);
  }
  // Real tables first (workspaces / workspace_members / users as in app.js);
  // stored complete_team_info fills plan only when the workspace row has no
  // plan column/value. Missing tables/rows => stored value or honest null.
  function teamInfo(workspaceId) {
    if (workspaceId == null) return null;
    const stored = storedTeamInfo(workspaceId);
    if (!useDb) return stored ? { ...stored, source: "complete_store" } : null;
    let workspace = null, members = null;
    try { workspace = db.prepare("SELECT * FROM workspaces WHERE id = ?").get(workspaceId) || null; }
    catch { workspace = null; }
    try {
      members = db.prepare(`SELECT m.id, m.user_id, m.role, m.status, m.email AS member_email,
          u.email AS user_email, u.name AS user_name
        FROM workspace_members m LEFT JOIN users u ON u.id = m.user_id
        WHERE m.workspace_id = ?`).all(workspaceId)
        .map(r => ({ id: r.id, user_id: r.user_id, role: r.role, status: r.status,
          email: r.user_email || r.member_email || null, name: r.user_name || null }));
    } catch {
      try {
        members = db.prepare("SELECT * FROM workspace_members WHERE workspace_id = ?").all(workspaceId);
      } catch { members = null; }
    }
    if (!workspace && !members) return stored ? { ...stored, source: "complete_store" } : null;
    if (!workspace && members && members.length === 0 && !stored) return null;
    const plan = (workspace && (workspace.plan ?? workspace.plan_id))
      ?? (stored && stored.plan) ?? null; // app.js keeps plan in env/deps, not db: null is honest
    return shapeTeam(workspaceId, plan, members || (stored && stored.members) || [], "db",
      workspace && workspace.name ? { name: workspace.name } : {});
  }

  // -- WhatsApp automation state (agent/rules/conversations/messages) -------
  function getWhatsApp(id) {
    if (id == null) return null;
    if (useDb) {
      const row = db.prepare("SELECT data FROM complete_whatsapp WHERE id = ?").get(String(id));
      return row ? JSON.parse(row.data) : null;
    }
    return backend.read(d => clone((d.whatsapp || {})[String(id)] || null));
  }
  function setWhatsApp(id, data) {
    if (id == null || id === "") throw new TypeError("whatsapp id required");
    const value = { ...clone(data || {}), updatedAt: nowIso() };
    if (useDb) {
      db.prepare(`INSERT INTO complete_whatsapp (id, workspace_id, data, updated_at) VALUES (?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET workspace_id=excluded.workspace_id, data=excluded.data, updated_at=excluded.updated_at`)
        .run(String(id), value.workspaceId != null ? String(value.workspaceId) : null, JSON.stringify(value), value.updatedAt);
    } else backend.write(d => { d.whatsapp = d.whatsapp || {}; d.whatsapp[String(id)] = value; });
    return clone(value);
  }
  function listWhatsApp(prefix = "") {
    const rows = useDb
      ? db.prepare("SELECT id, data FROM complete_whatsapp").all().map(r => [r.id, JSON.parse(r.data)])
      : backend.read(d => Object.entries(d.whatsapp || {}));
    return clone(Object.fromEntries(rows.filter(([id]) => String(id).startsWith(prefix))));
  }

  return {
    kind: backend.kind,
    filePath: backend.filePath || null,
    getApproval, setApproval, saveApproval: setApproval, listApprovals, deleteApproval,
    getEmailPrefs, setEmailPrefs, listEmailPrefs,
    getPrefs: getEmailPrefs, setPrefs: setEmailPrefs, listPrefs: listEmailPrefs,
    getSchedule, setSchedule, saveSchedule: setSchedule, listSchedules, deleteSchedule,
    getReportSchedule: getSchedule, setReportSchedule: setSchedule,
    listReportSchedules: listSchedules, deleteReportSchedule: deleteSchedule,
    teamInfo, setTeamInfo, getWhatsApp, setWhatsApp, listWhatsApp,
  };
}

module.exports = { createCompleteStore };
