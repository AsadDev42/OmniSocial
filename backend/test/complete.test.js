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
