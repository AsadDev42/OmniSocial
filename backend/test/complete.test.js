"use strict";
const test = require("node:test");
const assert = require("node:assert");
const C = require("../src/complete-routes");
const { TOOLS } = require("../src/complete-mcp-tools");

test("platforms: 25 listed, DM subset includes X/Bluesky/Instagram", () => {
  assert.strictEqual(C.PLATFORMS.length, 25);
  for (const p of ["X","Bluesky","Instagram","Facebook Page","WhatsApp Business"]) assert.ok(C.DM_PLATFORMS.includes(p), p);
});
test("team roles complete: owner all, viewer read-only, client approve-only", () => {
  assert.ok(C.can("owner","billing:write"));
  assert.ok(C.can("admin","team:role") && !C.can("admin","billing:write"));
  assert.ok(C.can("editor","inbox:reply") && !C.can("editor","team:role"));
  assert.ok(C.can("viewer","analytics:read") && !C.can("viewer","posts:write"));
  assert.ok(C.can("client","approvals:decide") && !C.can("client","inbox:reply"));
  assert.deepStrictEqual(C.roleMatrix().roles, ["owner","admin","editor","viewer","client"]);
});
test("own AI works without keys", async () => {
  const r = await C.ownAi("fine_tune", { text:"hello thanks for your message" }, {});
  assert.ok(r.ok && r.engine === "local-rules" && /Hello/.test(r.text));
  const c = await C.ownAi("caption", { topic:"New launch" }, {});
  assert.strictEqual(c.options.length, 3);
});
test("approval hard gate: ordered chain blocks publish until all approve", () => {
  assert.strictEqual(C.approvalState({ approvalChain:[{role:"editor",decision:"approved"},{role:"client"}] }).publishable, false);
  assert.strictEqual(C.approvalState({ approvalChain:[{role:"editor",decision:"approved"},{role:"client",decision:"approved"}] }).publishable, true);
  assert.strictEqual(C.approvalState({ approvalChain:[{role:"client",decision:"rejected"}] }).publishable, false);
  assert.strictEqual(C.approvalState({}).publishable, true);
});
test("scheduled reports due + next run", () => {
  const now = new Date("2026-12-19T08:00:00Z");
  assert.strictEqual(C.dueReports([{enabled:true,nextRunAt:"2026-12-19T07:00:00Z"},{enabled:true,nextRunAt:"2026-12-20T07:00:00Z"}], now).length, 1);
  assert.ok(C.nextRun({cadence:"weekly"}, now).startsWith("2026-12-26"));
});
test("listening sentiment + whatsapp limits/takeover", () => {
  assert.strictEqual(C.scoreMention("I love this, great work").sentiment, "positive");
  assert.strictEqual(C.scoreMention("worst, broken, refund").sentiment, "negative");
  assert.strictEqual(C.whatsappAgentAllowed({enabled:true,dailyLimit:10},{today:10}).code, "daily_limit");
  assert.strictEqual(C.whatsappAgentAllowed({enabled:true,humanTakeover:true},{today:0}).code, "human_takeover");
  assert.ok(C.WHATSAPP_PLAN.premium && C.WHATSAPP_PLAN.separatePricing);
  assert.deepStrictEqual(C.WHATSAPP_PLAN.connect, ["qr_scan","meta_api"]);
});
test("MCP tools cover publish + DM reply + analytics", () => {
  const names = TOOLS.map(t => t.name);
  for (const n of ["omnisocial_publish_now","omnisocial_dm_reply","omnisocial_live_analytics","omnisocial_team_roles"]) assert.ok(names.includes(n), n);
  assert.strictEqual(TOOLS.length, 10);
});

test("team plan limits: free 0, mid 2, premium unlimited", () => {
  assert.strictEqual(C.teamInviteAllowed("free",0).ok,false);
  assert.ok(C.teamInviteAllowed("mid",1).ok);
  assert.strictEqual(C.teamInviteAllowed("mid",2).code,"plan_limit");
  assert.ok(C.teamInviteAllowed("premium",4000).ok);
});
test("connect catalog covers all 25 incl developer-app channels", () => {
  const { connectStatus } = require("../src/connect-catalog");
  const rows = connectStatus({});
  assert.strictEqual(rows.length,25);
  assert.ok(rows.find(r=>r.platform==="Instagram").developerApp);
  assert.strictEqual(rows.find(r=>r.platform==="Facebook Group").status,"manual_route");
  assert.strictEqual(rows.find(r=>r.platform==="Bluesky").status,"ready_to_connect");
});
test("scheduler wires native adapters, approval gate, honest skips", async () => {
  const S = require("../src/complete-scheduler");
  const out = await S.dispatchDuePosts(
    [{id:1,status:"scheduled",scheduledAt:"2026-12-19T00:00:00Z",platforms:["Instagram","X","TikTok"]},
     {id:2,status:"scheduled",scheduledAt:"2999-01-01T00:00:00Z",platforms:["Instagram"]}],
    { Instagram: async()=>({id:"p1",url:"https://example.com/p1"}) },
    { Instagram:{handle:"@x"} }, new Date("2026-12-19T08:00:00Z"), {backoffMs:1});
  assert.strictEqual(out.due,1);
  assert.deepStrictEqual(out.dispatched[0].results.map(r=>r.status),["published","skipped","skipped"]);
  const gated = await S.publishPost({platforms:["Instagram"],approvalChain:[{role:"client"}]},{Instagram:async()=>({})},{Instagram:{}});
  assert.strictEqual(gated.code,"approval_gate");
});
test("competitor layout: top5 accounts, mixed content from all", () => {
  const comps = Array.from({length:100},(_,i)=>({name:"c"+i,reach:i}));
  const content = Array.from({length:4000},(_,i)=>({competitor:"c"+(i%100),engagement:i}));
  const l = C.competitorLayout(comps,content);
  assert.strictEqual(l.top5.length,5); assert.strictEqual(l.top5[0].name,"c99");
  assert.strictEqual(l.mixedCount,4000); assert.strictEqual(l.mixedContent[0].engagement,3999);
});

test("email templates: all Asad categories drafted, render + honest send", async () => {
  const E = require("../src/email-templates");
  const ids = E.catalog().map(t => t.id);
  for (const id of ["welcome","account_connected","post_scheduled","post_published","post_failed",
    "comment_received","dm_received","payment_success","payment_failed","payment_missing",
    "team_invite","approval_requested","report_ready","report_scheduled","plan_limit_reached",
    "whatsapp_connected","security_new_signin","password_reset"])
    assert.ok(ids.includes(id), id);
  assert.ok(ids.length >= 30, "count " + ids.length);
  const r = E.render("account_connected", { name:"Asad", platform:"Instagram", handle:"@x" });
  assert.ok(r.ok && /Thank you/.test(r.subject) && /Instagram/.test(r.text) && r.html.includes("Connect") === false);
  assert.strictEqual(E.render("nope").ok, false);
  const noMailer = await E.sendEmail(null, { to:"a@b.c", template:"welcome" });
  assert.strictEqual(noMailer.code, "not_connected"); // honest, not fake sent
  let sent = null;
  const ok = await E.sendEmail(async m => { sent = m; return { id:"1" }; },
    { to:"a@b.c", template:"payment_missing", prefs:{ billing:false } });
  assert.ok(ok.sent && sent.subject.length > 5); // billing locked on
  const skipped = await E.sendEmail(async () => ({}),
    { to:"a@b.c", template:"dm_received", prefs:{ engagement:false } });
  assert.ok(skipped.skipped);
});
test("scheduled report email dispatch: due only, honest without mailer", async () => {
  const E = require("../src/email-templates");
  const out = await E.dispatchDueReportEmails(
    [{id:1,enabled:true,email:"a@b.c",cadence:"weekly",nextRunAt:"2026-12-19T07:00:00Z"},
     {id:2,enabled:true,email:"a@b.c",cadence:"weekly",nextRunAt:"2026-12-26T07:00:00Z"}],
    { mailer:null, now:new Date("2026-12-19T08:00:00Z"), nextRun:C.nextRun });
  assert.strictEqual(out.due,1);
  assert.strictEqual(out.dispatched[0].code,"not_connected");
  assert.ok(out.dispatched[0].nextRunAt.startsWith("2026-12-26"));
});

test("approval workflow complete: ordered, quorum, changes, delegate, share, edit-reset", () => {
  const A = require("../src/approval-workflow");
  const a = A.createApproval({ id:"p1", title:"Launch" }, { chain:[{role:"editor"},{role:"admin"},{role:"client"}] });
  assert.strictEqual(A.state(a).nextApprover, "editor");
  assert.strictEqual(A.decide(a, { role:"admin", decision:"approved" }).code, "not_your_turn");
  assert.ok(A.decide(a, { role:"editor", decision:"approved" }).ok);
  assert.ok(A.decide(a, { role:"admin", decision:"changes_requested", comment:"Fix headline" }).ok);
  assert.strictEqual(A.state(a).status, "changes_requested");
  assert.strictEqual(A.state(a).publishable, false);
  A.invalidateOnEdit(a, 2);
  assert.strictEqual(A.state(a).status, "pending");
  assert.strictEqual(A.state(a).approved, 0);
  // parallel quorum 2 of 3
  const b = A.createApproval({ id:"p2" }, { mode:"parallel", quorum:2,
    chain:[{userId:"u1"},{userId:"u2"},{userId:"u3"}] });
  A.decide(b, { userId:"u1", decision:"approved" });
  assert.strictEqual(A.state(b).publishable, false);
  A.decide(b, { userId:"u2", decision:"approved" });
  assert.strictEqual(A.state(b).publishable, true);
  // delegate + share link + expiry
  const c = A.createApproval({ id:"p3" }, { chain:[{userId:"u1"},{role:"client"}] });
  assert.ok(A.delegate(c, { fromUserId:"u1", toUserId:"u9" }).ok);
  assert.ok(A.decide(c, { userId:"u9", decision:"approved" }).ok);
  assert.ok(A.shareValid(c, c.shareToken));
  assert.strictEqual(A.shareValid(c, "wrong"), false);
  assert.ok(A.decide(c, { role:"client", decision:"approved" }).ok);
  assert.strictEqual(A.state(c).status, "approved");
  const d = A.createApproval({ id:"p4" }, { chain:[{role:"editor"}], expiresInHours:1,
    now:new Date("2026-12-19T00:00:00Z") });
  assert.strictEqual(A.state(d, new Date("2026-12-19T02:00:00Z")).status, "expired");
  assert.ok(A.reminderDue(d, new Date("2026-12-19T00:30:00Z")) === false);
});
