// MCP tools for the completion layer: publish, DM reply, live analytics,
// competitor analysis, WhatsApp agent, team roles, reports, listening.
// Register alongside existing MCP tools; handlers call /api/complete so
// permissions + approval gate stay in one place. No fake success: backend
// not_connected responses pass through unchanged.
"use strict";
const TOOLS = [
  { name:"omnisocial_publish_now", description:"Publish a post now to connected platforms (approval gate enforced).",
    inputSchema:{ type:"object", required:["post"], properties:{ post:{ type:"object" } } }, route:"POST /api/complete/publish-now" },
  { name:"omnisocial_dm_reply", description:"Reply to a DM thread on any connected DM platform (X, Bluesky, Instagram, Facebook, WhatsApp...).",
    inputSchema:{ type:"object", required:["platform","threadId","text"],
      properties:{ platform:{type:"string"}, threadId:{type:"string"}, text:{type:"string"} } }, route:"POST /api/complete/inbox/reply" },
  { name:"omnisocial_inbox_all", description:"List unified DM threads across all connected platforms.",
    inputSchema:{ type:"object", properties:{ platform:{type:"string"} } }, route:"GET /api/complete/inbox/all" },
  { name:"omnisocial_live_analytics", description:"Live analytics for every connected platform (never manual/fake numbers).",
    inputSchema:{ type:"object", properties:{} }, route:"GET /api/complete/analytics/live-all" },
  { name:"omnisocial_competitor_analysis", description:"AI competitor analysis triggered on account connect.",
    inputSchema:{ type:"object", properties:{ competitors:{type:"array"}, ownReach:{type:"number"} } },
    route:"POST /api/complete/competitors/on-connect" },
  { name:"omnisocial_ai", description:"OmniSocial own AI: fine_tune, caption, competitor_summary. Works without paid keys (local rules / Ollama).",
    inputSchema:{ type:"object", required:["task"], properties:{ task:{type:"string"}, text:{type:"string"}, topic:{type:"string"}, tone:{type:"string"} } },
    route:"POST /api/complete/ai/:task" },
  { name:"omnisocial_team_roles", description:"Team role permission matrix (owner/admin/editor/viewer/client).",
    inputSchema:{ type:"object", properties:{} }, route:"GET /api/complete/team/roles" },
  { name:"omnisocial_whatsapp_plan", description:"WhatsApp automation premium plan: QR + Meta API connect, separate pricing.",
    inputSchema:{ type:"object", properties:{} }, route:"GET /api/complete/whatsapp/plan" },
  { name:"omnisocial_schedule_report", description:"Schedule branded report email (daily/weekly/monthly, white-label optional).",
    inputSchema:{ type:"object", required:["email"], properties:{ email:{type:"string"}, cadence:{type:"string"}, format:{type:"string"}, whiteLabel:{type:"boolean"} } },
    route:"POST /api/complete/reports/schedule" },
  { name:"omnisocial_listening_score", description:"Score brand mentions for sentiment (social listening).",
    inputSchema:{ type:"object", required:["mentions"], properties:{ mentions:{type:"array"} } },
    route:"POST /api/complete/listening/score" },
];
module.exports = { TOOLS };
