"use strict";
// Chunk B fixes: dawa sach coverage, share token hash, onboarding ek-click,
// team invite login gate + limit pehle, calendar label.
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const os = require("os");
const path = require("path");
const C = require("../src/complete-routes");
const A = require("../src/approval-workflow");
const { createNativeDeps } = require("../src/native-engine");
const { connectStatus } = require("../src/connect-catalog");
const { createCompleteStore } = require("../src/complete-store");

test("dawa sach: DM/inbox/catalog lists coverage se milti hain, drift nahi", () => {
  const cov = createNativeDeps({ accounts: {}, env: {} }).coverage();
  const by = Object.fromEntries(cov.map(c => [c.platform, c]));
  // DM dawa = asal dmSend native (9), purana 17 wala dawa khatam
  assert.deepStrictEqual([...C.DM_PLATFORMS].sort(),
    cov.filter(c => c.dmSend === "native").map(c => c.platform).sort());
  assert.strictEqual(C.DM_PLATFORMS.length, 9);
  for (const p of ["LinkedIn Profile", "TikTok", "Threads", "Snapchat", "Twitch"])
    assert.ok(!C.DM_PLATFORMS.includes(p), p + " par DM API nahi, dawa nahi");
  assert.deepStrictEqual([...C.INBOX_PLATFORMS].sort(),
    cov.filter(c => c.inbox === "native").map(c => c.platform).sort());
  assert.strictEqual(by["WhatsApp Business"].inbox, "webhook_only");
  // Catalog booleans coverage ke barabar
  for (const row of connectStatus({})) {
    const c = by[row.platform];
    assert.strictEqual(row.publish, c.publish === "native", row.platform + " publish");
    assert.strictEqual(row.dm, c.dmSend === "native", row.platform + " dm");
    assert.strictEqual(row.analytics,
      c.analytics === "live" && !c.analyticsPartial, row.platform + " analytics");
  }
  // Partial analytics saaf likha hai
  for (const p of ["LinkedIn Profile", "WordPress", "WhatsApp Business", "Blogger"]) {
    assert.strictEqual(by[p].analyticsPartial, true, p);
    assert.ok(by[p].analyticsNote.length > 10, p);
  }
  const sum = C.coverageSummary(cov);
  assert.strictEqual(sum.platforms, 25);
  assert.deepStrictEqual(
    [sum.publish.native, sum.publish.manual_route, sum.publish.unsupported], [20, 3, 2]);
  assert.strictEqual(sum.dmSend.native, 9);
  assert.strictEqual(sum.inbox.webhook_only, 1);
  assert.ok(/Publish: 20 native, 3 manual_route, 2 unsupported/.test(sum.claim), sum.claim);
  assert.ok(/4 partial/.test(sum.claim), sum.claim);
});

test("security: share token hash store hota hai, raw kabhi persist/leak nahi", () => {
  const a = A.createApproval({ id: "p1", title: "Launch" }, { chain: [{ role: "client" }] });
  assert.ok(a.shareToken.length >= 50, "192-bit token"); // shr_ + 48 hex
  assert.strictEqual(a.shareTokenHash, A.hashShareToken(a.shareToken));
  assert.ok(A.shareValid(a, a.shareToken));
  assert.strictEqual(A.shareValid(a, a.shareToken + "x"), false);
  // public view mein token/hash dono nahi
  const pub = A.publicApproval(a);
  assert.ok(!("shareToken" in pub) && !("shareTokenHash" in pub));
  assert.ok(!JSON.stringify(pub).includes(a.shareToken));
  // store raw strip karta hai, hash se share phir bhi chalta hai (restart)
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "omni-chunkb-"));
  const file = path.join(dir, "store.json");
  const store = createCompleteStore({ filePath: file, env: {} });
  store.setApproval(a);
  const raw = fs.readFileSync(file, "utf8");
  assert.ok(!raw.includes(a.shareToken), "raw token file mein nahi");
  const back = createCompleteStore({ filePath: file, env: {} }).getApproval(a.id);
  assert.ok(!back.shareToken && back.shareTokenHash);
  assert.ok(A.shareValid(back, a.shareToken));
  // legacy raw-token row: chalta hai, agli save par hash ban jata hai
  const legacy = { ...A.publicApproval(a), id: "apr_legacy", shareToken: "shr_oldlegacy",
    shareExpiresAt: new Date(Date.now() + 3600e3).toISOString() };
  delete legacy.shareTokenHash;
  assert.ok(A.shareValid(legacy, "shr_oldlegacy"));
  store.setApproval(legacy);
  const migrated = store.getApproval("apr_legacy");
  assert.ok(!migrated.shareToken && migrated.shareTokenHash);
  assert.ok(A.shareValid(migrated, "shr_oldlegacy"));
  fs.rmSync(dir, { recursive: true, force: true });
});

test("team invite gate: login pehle, phir role, phir limit (validation se pehle)", () => {
  // bina login + free plan: 401 login_required, 402/403 nahi
  assert.deepStrictEqual(
    (({ status, code }) => ({ status, code }))(C.teamInviteGate({ user: null, plan: "free", currentMembers: 0 })),
    { status: 401, code: "login_required" });
  assert.strictEqual(C.teamInviteGate({ user: {}, plan: "premium", currentMembers: 0 }).status, 401);
  // login hai, role viewer: 403
  assert.strictEqual(C.teamInviteGate(
    { user: { id: 1, role: "viewer" }, plan: "premium", currentMembers: 0 }).status, 403);
  // login + admin + free plan: limit pehle 402 (email validation route mein baad mein hai)
  const limited = C.teamInviteGate(
    { user: { id: 1, role: "admin" }, plan: "free", currentMembers: 0 });
  assert.strictEqual(limited.status, 402);
  assert.strictEqual(limited.code, "plan_limit");
  // mid plan limit poora: 402; jagah hai: ok
  assert.strictEqual(C.teamInviteGate(
    { user: { email: "a@b.c", role: "owner" }, plan: "mid", currentMembers: 2 }).status, 402);
  assert.ok(C.teamInviteGate(
    { user: { id: 1, role: "owner" }, plan: "mid", currentMembers: 1 }).ok);
});

test("onboarding ek-click list: sach modes, steps, next step, plan block", () => {
  const out = C.onboardingChecklist({ user: { id: 1, emailVerified: true },
    coverage: [{ platform: "X", connected: true }],
    catalog: connectStatus({}), plan: "free", teamMembers: 1, state: {} });
  // khali env: ek-click sirf Mastodon (instance OAuth), baqi sach likha hai
  assert.deepStrictEqual(out.oneClickPlatforms, ["Mastodon"]);
  for (const p of ["Bluesky", "Telegram", "Discord", "WordPress", "Dev.to", "Hashnode"])
    assert.ok(out.pasteTokenPlatforms.includes(p), p);
  for (const p of ["Instagram", "Facebook Page", "YouTube", "X"])
    assert.ok(out.needsDeveloperApp.includes(p), p);
  assert.deepStrictEqual(out.manualRoutePlatforms.sort(),
    ["Facebook Group", "Medium", "Snapchat"]);
  const steps = Object.fromEntries(out.steps.map(s => [s.id, s]));
  assert.strictEqual(steps.verify_email.done, true);
  assert.strictEqual(steps.connect_first_account.done, true);
  assert.strictEqual(steps.invite_team.blocked.code, "plan_limit"); // free plan sach
  assert.strictEqual(steps.invite_team.loginRequired, true);
  assert.strictEqual(out.nextStep, "create_first_post"); // blocked invite skip
  // credentials mojood hon to OAuth platform ek-click ban jata hai
  const withCreds = C.onboardingChecklist({ user: {},
    catalog: connectStatus({ META_APP_ID: "x", META_APP_SECRET: "y" }),
    plan: "premium", teamMembers: 0 });
  assert.ok(withCreds.oneClickPlatforms.includes("Instagram"));
  assert.ok(!withCreds.needsDeveloperApp.includes("Instagram"));
});

test("calendar label: chip/label/aria timezone ke saath, ghalat date sach", () => {
  // 2026-12-19T03:00Z = 08:00 Asia/Karachi (PKT, UTC+5)
  const l = C.calendarLabel({ id: 7, title: "Launch reel", status: "scheduled",
    platforms: ["Instagram", "TikTok"], scheduledAt: "2026-12-19T03:00:00Z" });
  assert.strictEqual(l.validDate, true);
  assert.strictEqual(l.timezone, "Asia/Karachi");
  assert.ok(/19 Dec 2026/.test(l.label), l.label);
  assert.ok(/8:00/.test(l.chipLabel), l.chipLabel);
  assert.ok(l.ariaLabel.includes("Launch reel") && l.ariaLabel.includes("Scheduled"));
  const manual = C.calendarLabel({ status: "manual_route", platform: "Facebook Group" });
  assert.strictEqual(manual.statusLabel, "Manual post");
  assert.strictEqual(manual.validDate, false);
  assert.ok(/No date set/.test(manual.label));
  const badTz = C.calendarLabel({ status: "published", platform: "X",
    scheduledAt: "2026-12-19T03:00:00Z" }, { timezone: "Not/AZone" });
  assert.strictEqual(badTz.timezone, "UTC"); // chup-chaap ghalat waqt nahi
  assert.strictEqual(C.calendarLabels([{ platform: "X" }, null]).length, 2);
});
