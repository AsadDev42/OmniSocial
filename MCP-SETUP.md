# MCP Setup — saaray social aik MCP se

Har platform ka alag MCP bananay ki zaroorat nahi. Aik MCP server saaray platform
(Instagram, LinkedIn, Facebook, YouTube, TikTok, X, Threads) manage karta hai.
Tum sirf accounts connect karo, baqi post/schedule/analytics MCP se hoga.

Haal abhi ye hai: koi MCP connect nahi hua, publish copy-paste hai.
Neeche walay teen options tayyar hain, account bana kar connect karna
Asad ka step hai (poora flow MCP-CONNECT.md mein). Is ke ilawa apna
optional backend ka MCP server bhi hai (`backend/mcp-server.js`, 14 tools)
jo posts/accounts/outreach database se deta hai; wo publish nahi karta,
wo data ke liye hai.

## Option 1 — BulkPublish (FREE, recommended)
- 15 platforms, MCP server included, free account: https://app.bulkpublish.com
- Free plan ki had: 3 channels, roz 1 post (COMPETITORS.md)
- Hosted MCP: https://mcp.bulkpublish.com/mcp
- Local: npx -y @bulkpublish/mcp-server@PIN-EXACT-VERSION (exact version pin karo, baghair version ke npx har dafa naya code chala deta hai)
- Tools: create_post, list_channels, upload_media, get_analytics, inbox (DM/comments)

## Option 2 — Upload-Post MCP
- Repo: https://github.com/Upload-Post/upload-post-mcp
- Hosted: https://mcp.upload-post.com/mcp (OAuth)
- TikTok, Instagram, YouTube, LinkedIn, Facebook, X, Threads + Instagram DM replies

## Option 3 — PostFast MCP
- Repo: https://github.com/peturgeorgievv-factory/postfast-mcp
- Hosted: https://mcp.postfa.st/mcp (OAuth), local: npx -y postfast-mcp@PIN-EXACT-VERSION (exact version pin karo)
- 11 networks, comments inbox bhi

## Steps
1. BulkPublish par free account banao.
2. Wahan Instagram, LinkedIn, Facebook, YouTube, TikTok, X, Threads connect karo (OAuth, password nahi dena).
3. API key lo, `mcp.local.json.example` ko `mcp.local.json` copy karke
   key wahan daalo. Tracked `mcp.json` mein BulkPublish server hai hi
   nahi (us mein apna OmniSocial, Upload-Post aur PostFast hain).
4. Muse / Cursor / Antigravity mein apni local config add karo.
5. Phir bolo: "kal 9 baje Instagram aur LinkedIn par ye post schedule karo" — MCP kar dega.

## Note
- LinkedIn/Instagram direct API aam user ko nahi milti, is liye ye MCP services beech mein ati hain. Account provider ke apnay connect screen se connect hota hai. <!-- Cycle 28 (729) -->
- Password kabhi kisi tool ko mat do, provider ke connect screen se connect karo.
