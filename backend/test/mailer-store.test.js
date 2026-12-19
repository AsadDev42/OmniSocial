"use strict";
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const os = require("os");
const path = require("path");
const net = require("net");

const { createMailer, mailerStatus, pickTransport } = require("../src/mailer");
const { createCompleteStore } = require("../src/complete-store");
const Email = require("../src/email-templates");

const tmpFile = () => path.join(fs.mkdtempSync(path.join(os.tmpdir(), "omni-store-")), "store.json");

// ------------------------------------------------------------- mailer: own first
test("mailer: no env => null (honest not_connected, sendEmail agrees)", async () => {
  assert.strictEqual(createMailer({}), null);
  assert.strictEqual(mailerStatus({}).code, "not_connected");
  const out = await Email.sendEmail(createMailer({}), { to: "a@b.c", template: "welcome" });
  assert.strictEqual(out.code, "not_connected");
});

test("mailer: own SMTP is default even when Resend key also present", () => {
  const env = { SMTP_HOST: "mail.example.com", SMTP_FROM: "OmniSocial <hi@example.com>",
    RESEND_API_KEY: "re_test_key" };
  assert.strictEqual(pickTransport(env), "smtp");
  assert.strictEqual(createMailer(env).provider, "smtp");
  assert.strictEqual(mailerStatus(env).own, true);
  // Resend only when explicitly chosen or SMTP absent (optional transport).
  assert.strictEqual(pickTransport({ ...env, MAIL_TRANSPORT: "resend" }), "resend");
  assert.strictEqual(pickTransport({ RESEND_API_KEY: "re_test_key" }), "resend");
});

test("mailer: Resend optional transport via mock fetch + sendEmail integration", async () => {
  let seen = null;
  const fetchFn = async (url, opts) => {
    seen = { url, opts };
    return { ok: true, status: 200, json: async () => ({ id: "re_123" }) };
  };
  const mailer = createMailer(
    { RESEND_API_KEY: "re_test_key", RESEND_FROM: "OmniSocial <hi@example.com>" }, fetchFn);
  assert.strictEqual(mailer.provider, "resend");
  const out = await Email.sendEmail(mailer,
    { to: "user@example.com", template: "account_connected", data: { name: "Asad", platform: "Instagram" } });
  assert.ok(out.sent);
  assert.strictEqual(out.result.id, "re_123");
  assert.strictEqual(seen.url, "https://api.resend.com/emails");
  assert.strictEqual(seen.opts.headers.authorization, "Bearer re_test_key");
  const body = JSON.parse(seen.opts.body);
  assert.strictEqual(body.from, "OmniSocial <hi@example.com>");
  assert.deepStrictEqual(body.to, ["user@example.com"]);
  assert.match(body.subject, /Instagram is connected/);
  assert.ok(body.text && body.html);
});

test("mailer: Resend failure throws, key never leaks into error", async () => {
  const mailer = createMailer({ RESEND_API_KEY: "re_secret_key" }, async () => ({
    ok: false, status: 422, json: async () => ({ message: "domain not verified" }),
  }));
  await assert.rejects(
    () => mailer({ to: "a@b.c", subject: "Hi", text: "hello" }),
    e => e.code === "mailer_send_failed" && e.status === 422 && !e.message.includes("re_secret_key"));
});

// Fake SMTP server: greeting/EHLO/AUTH LOGIN/MAIL/RCPT/DATA/QUIT.
function fakeSmtp() {
  const seen = { auth: [], mailFrom: null, rcpt: [], data: "" };
  const server = net.createServer(socket => {
    socket.setEncoding("utf8");
    socket.write("220 fake ESMTP\r\n");
    let inData = false, authStep = 0, buf = "";
    socket.on("data", chunk => {
      buf += chunk;
      let idx;
      while ((idx = buf.indexOf("\r\n")) >= 0) {
        const line = buf.slice(0, idx); buf = buf.slice(idx + 2);
        if (inData) {
          if (line === ".") { inData = false; socket.write("250 queued\r\n"); }
          else seen.data += line + "\r\n";
          continue;
        }
        if (authStep === 1) { seen.auth.push(Buffer.from(line, "base64").toString()); authStep = 2; socket.write("334 UGFzc3dvcmQ6\r\n"); continue; }
        if (authStep === 2) { seen.auth.push(Buffer.from(line, "base64").toString()); authStep = 0; socket.write("235 ok\r\n"); continue; }
        if (/^EHLO/.test(line)) socket.write("250-fake\r\n250 AUTH LOGIN\r\n");
        else if (line === "AUTH LOGIN") { authStep = 1; socket.write("334 VXNlcm5hbWU6\r\n"); }
        else if (/^MAIL FROM:/.test(line)) { seen.mailFrom = line; socket.write("250 ok\r\n"); }
        else if (/^RCPT TO:/.test(line)) { seen.rcpt.push(line); socket.write("250 ok\r\n"); }
        else if (line === "DATA") { inData = true; socket.write("354 go\r\n"); }
        else if (line === "QUIT") { socket.write("221 bye\r\n"); socket.end(); }
        else socket.write("250 ok\r\n");
      }
    });
  });
  return new Promise(resolve => server.listen(0, "127.0.0.1", () =>
    resolve({ server, seen, port: server.address().port })));
}

test("mailer: own SMTP client sends via AUTH LOGIN (fake server)", async () => {
  const { server, seen, port } = await fakeSmtp();
  try {
    const mailer = createMailer({
      SMTP_HOST: "127.0.0.1", SMTP_PORT: String(port),
      SMTP_USER: "hi@example.com", SMTP_PASS: "app-password",
      SMTP_FROM: "OmniSocial <hi@example.com>",
    });
    const out = await Email.sendEmail(mailer,
      { to: "user@example.com", template: "welcome", data: { name: "Asad" } });
    assert.ok(out.sent);
    assert.strictEqual(out.result.provider, "smtp");
    assert.deepStrictEqual(seen.auth, ["hi@example.com", "app-password"]);
    assert.strictEqual(seen.mailFrom, "MAIL FROM:<hi@example.com>");
    assert.deepStrictEqual(seen.rcpt, ["RCPT TO:<user@example.com>"]);
    // subject has an em dash -> RFC 2047 encoded-word; decode and verify
    const subj = /^Subject: =\?UTF-8\?B\?(.+)\?=$/m.exec(seen.data);
    assert.ok(subj, "subject header present");
    assert.match(Buffer.from(subj[1], "base64").toString("utf8"), /Welcome to OmniSocial/);
    assert.match(seen.data, /multipart\/alternative/);
    assert.ok(seen.data.length > 200);
    assert.ok(!seen.data.includes("app-password"), "password must not be in message");
  } finally { server.close(); }
});

// ------------------------------------------------------------------- store
test("store: JSON persistence across instances (approvals/prefs/schedules/team)", () => {
  const filePath = tmpFile();
  const s1 = createCompleteStore({ filePath });
  assert.strictEqual(s1.kind, "json");
  const a = s1.setApproval({ id: "apr_1", workspaceId: "w1", status: "pending", title: "Launch",
    steps: [{ role: "client", decision: null }] });
  assert.strictEqual(a.id, "apr_1");
  s1.setEmailPrefs("u1", { engagement: false, billing: false }); // billing locked on
  s1.setSchedule({ id: "rep_1", workspaceId: "w1", email: "a@b.c", cadence: "weekly",
    enabled: true, nextRunAt: "2026-12-26T07:00:00.000Z" });
  s1.setTeamInfo("w1", { plan: "mid", members: [{ userId: "u1", email: "a@b.c", role: "owner", status: "active" }] });

  const s2 = createCompleteStore({ filePath }); // "restart"
  assert.strictEqual(s2.getApproval("apr_1").title, "Launch");
  assert.deepStrictEqual(s2.listApprovals({ workspaceId: "w1", status: "pending" }).map(x => x.id), ["apr_1"]);
  assert.deepStrictEqual(s2.getEmailPrefs("u1"), { engagement: false, billing: true });
  assert.strictEqual(s2.listSchedules({ enabled: true }).length, 1);
  assert.strictEqual(s2.listSchedules({ dueBefore: "2026-12-27T00:00:00Z" }).length, 1);
  const team = s2.teamInfo("w1");
  assert.strictEqual(team.plan, "mid");
  assert.strictEqual(team.activeMemberCount, 1);
  assert.strictEqual(s2.teamInfo("unknown"), null); // honest, not invented
  assert.strictEqual(s2.getApproval("nope"), null);
});

test("store: approval decision survives restart; returned objects are copies", () => {
  const filePath = tmpFile();
  const s1 = createCompleteStore({ filePath });
  s1.setApproval({ id: "apr_9", status: "pending", steps: [{ role: "client", decision: null }] });
  const copy = s1.getApproval("apr_9");
  copy.status = "approved"; // mutating the copy must not change stored state
  assert.strictEqual(createCompleteStore({ filePath }).getApproval("apr_9").status, "pending");
  copy.steps[0].decision = "approved";
  s1.setApproval(copy);
  const after = createCompleteStore({ filePath }).getApproval("apr_9");
  assert.strictEqual(after.status, "approved");
  assert.strictEqual(after.steps[0].decision, "approved");
  assert.ok(after.updatedAt >= after.createdAt);
  assert.strictEqual(s1.deleteApproval("apr_9"), true);
  assert.strictEqual(createCompleteStore({ filePath }).getApproval("apr_9"), null);
});

test("store: COMPLETE_STORE_PATH env used when no filePath/db", () => {
  const filePath = tmpFile();
  const s = createCompleteStore({ env: { COMPLETE_STORE_PATH: filePath } });
  s.setEmailPrefs("u9", { posts: false });
  assert.strictEqual(createCompleteStore({ filePath }).getEmailPrefs("u9").posts, false);
});

test("store: sqlite mode (node:sqlite) + teamInfo from real tables", t => {
  let DatabaseSync;
  try { ({ DatabaseSync } = require("node:sqlite")); }
  catch { return t.skip("node:sqlite unavailable"); }
  const db = new DatabaseSync(":memory:");
  const s = createCompleteStore({ db });
  assert.strictEqual(s.kind, "sqlite");
  // No workspace tables yet: honest null, stored info still works.
  assert.strictEqual(s.teamInfo(1), null);
  s.setApproval({ id: "apr_db", workspaceId: 1, status: "pending" });
  s.setEmailPrefs(7, { reports: false });
  s.setSchedule({ id: "rep_db", email: "a@b.c", cadence: "weekly", nextRunAt: "2026-12-26T07:00:00.000Z" });
  const s2 = createCompleteStore({ db }); // same db, new instance
  assert.strictEqual(s2.getApproval("apr_db").status, "pending");
  assert.strictEqual(s2.getEmailPrefs(7).reports, false);
  assert.strictEqual(s2.listSchedules().length, 1);

  // Real app tables appear (shape mirrors app.js usage).
  db.prepare("CREATE TABLE workspaces (id INTEGER PRIMARY KEY, name TEXT, owner_id INTEGER)").run();
  db.prepare("CREATE TABLE users (id INTEGER PRIMARY KEY, email TEXT, name TEXT)").run();
  db.prepare(`CREATE TABLE workspace_members (id INTEGER PRIMARY KEY, workspace_id INTEGER,
    user_id INTEGER, email TEXT, role TEXT, status TEXT)`).run();
  db.prepare("INSERT INTO workspaces (id, name, owner_id) VALUES (1, 'Pixel2Tech', 7)").run();
  db.prepare("INSERT INTO users (id, email, name) VALUES (7, 'asad@example.com', 'Asad')").run();
  db.prepare(`INSERT INTO workspace_members (id, workspace_id, user_id, email, role, status)
    VALUES (1, 1, 7, NULL, 'owner', 'active'), (2, 1, NULL, 'client@example.com', 'client', 'invited')`).run();

  let team = s.teamInfo(1);
  assert.strictEqual(team.source, "db");
  assert.strictEqual(team.name, "Pixel2Tech");
  assert.strictEqual(team.plan, null); // no plan column in db: honest null
  assert.strictEqual(team.memberCount, 2);
  assert.strictEqual(team.activeMemberCount, 1);
  assert.strictEqual(team.members[0].email, "asad@example.com");
  assert.strictEqual(team.members[1].email, "client@example.com");

  s.setTeamInfo(1, { plan: "premium", members: [] }); // stored plan fills the gap
  team = s.teamInfo(1);
  assert.strictEqual(team.plan, "premium");
  assert.strictEqual(team.memberCount, 2); // real members still win
  db.close();
});
