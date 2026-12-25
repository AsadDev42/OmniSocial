'use strict';
/* The ad platforms that can be connected through an MCP server, and how their tools are shown.
   Meta and TikTok run an official server of their own (read on 25 December 2026).
   Google gives its official server as a program to run yourself, and LinkedIn has no public one.
   For these, and for any other, an admin enters the address of the server their company uses. */
const meta = require('./meta-mcp-tools');
const tiktok = require('./tiktok-mcp-tools');

const PLACES = {
  meta: { name: 'Meta', server: 'https://mcp.facebook.com/ads', app: true, known: meta,
    login: 'https://www.facebook.com/v27.0/dialog/oauth', token: 'https://graph.facebook.com/v27.0/oauth/access_token',
    scope: 'ads_mcp_management,ads_read,ads_management,catalog_management,business_management,pages_show_list,instagram_basic' },
  tiktok: { name: 'TikTok', server: 'https://business-api.tiktok.com/open_mcp/tt-ads-mcp-flat', issuer: 'https://business-api.tiktok.com/open_mcp/tt-ads-mcp-flat/oauth', known: tiktok },
  google: { name: 'Google', own: true },
  linkedin: { name: 'LinkedIn', own: true },
  other: { name: 'Another MCP', own: true },
};
const NONE = { GROUPS: [], TOOLS: new Map() };
const knownOf = (place) => PLACES[place]?.known || NONE;

const words = (name) => { const s = String(name).replace(/^ads_/, '').replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[_.-]+/g, ' ').trim(); return s.charAt(0).toUpperCase() + s.slice(1); };
const MONEY = /(?:^|[_.-])(?:transfer|pay|payment|payout|withdraw|refund|recharge|top_?up|deposit)s?(?:[_.-]|$)/i;
/** How a tool is shown here. A tool that is new or not known is offered too. Until its server says that it only reads, it needs an admin and a yes. */
function describe(place, tool) {
  const known = knownOf(place).TOOLS.get(tool.name), hint = tool.annotations && typeof tool.annotations === 'object' ? tool.annotations : {};
  let care = known ? known.care : hint.readOnlyHint === true ? 'r' : MONEY.test(tool.name) ? 'm' : hint.destructiveHint === true ? 'd' : hint.destructiveHint === false ? 'w' : 'l';
  if (care === 'r' && hint.readOnlyHint === false) care = 'w';
  return { name: tool.name, group: known ? known.group : 'more', part: known ? known.part : '', label: known ? known.label : String(tool.title || hint.title || words(tool.name)).slice(0, 80), care };
}
/** The care one call needs. A change that switches something on or touches a budget can spend money, whatever the tool is called. */
function careOf(place, tool, args) {
  const care = describe(place, tool).care;
  if (care !== 'w') return care;
  const text = JSON.stringify(args).replace(/\\+"/g, '"');
  if (/"[a-z_]*status"\s*:\s*"?(?:active|enable)/i.test(text)) return 'l';
  if (/update/.test(tool.name) && /"[a-z_]*(?:budget|spend_cap|bid)[a-z_]*"/i.test(text)) return 'l';
  return 'w';
}
function groupsOf(place) {
  const { GROUPS, TOOLS } = knownOf(place);
  return GROUPS.map((g) => ({ ...g, count: [...TOOLS.values()].filter((t) => t.group === g.id && t.care !== 'm').length }));
}
module.exports = { PLACES, knownOf, describe, careOf, groupsOf };
