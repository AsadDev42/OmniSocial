# Ads through MCP

Ads & Campaigns has a tab **MCP**. A person connects the MCP server of an ad platform there, and works with their ads in OmniSocial's own design. Status: built and tested with an invented MCP server. No live login was tested.

## What each platform needs

| Platform | Server | Before Connect works |
|---|---|---|
| Meta | `https://mcp.facebook.com/ads` | Own Meta app with the use case "Create & manage ads with ads MCP server". Return address `<server>/api/ads/mcp/callback/meta`. App ID in `backend/.env` as `OMNI_META_MCP_APP_ID`. For ad accounts of other businesses Meta asks for App Review. |
| TikTok | `https://business-api.tiktok.com/open_mcp/tt-ads-mcp-flat` | Only an https address for the server. OmniSocial registers itself there. |
| Google | Own address | Google gives its MCP server as a program. Run it, then enter its https address. |
| LinkedIn, others | Own address | LinkedIn has no public official server (checked Nov 2026). Any MCP server with an https address works. |

## How the page keeps to what the platform offers

- After the login the server asks the platform for its list of tools. Only those appear.
- A tool on the official list that this login did not get stands under "Not open for this login". A tool the platform adds later appears by itself.
- Every form is made from the platform's own description of the tool. No field is invented and none is left out.
- Official lists used for groups and names: 96 Meta tools (24 Dec 2026), 376 TikTok tools (25 Dec 2026), in `backend/src/meta-mcp-tools.js` and `backend/src/tiktok-mcp-tools.js`.

## Safety

- Reading: every member. Changing: editor. Spending money, rights and terms, deleting: admin or owner.
- Every change asks first and says what it does. The server refuses it without that yes.
- Tools that move money (five at TikTok) are not offered. Ads are paid at the platform.
- Tokens are kept encrypted on the server, one login per team and platform. Disconnect deletes them.

## Not covered

- Uploading a file to Meta after `ads_create_upload_url` was not tested.
- Normal page posts are not part of these MCP servers. They stay in Write a post.
