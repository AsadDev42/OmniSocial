# MCP Connect — BulkPublish se saaray social AI se jorna

Is guide se tum apna AI assistant (Muse, Antigravity, Cursor) OmniSocial
ke social accounts se jor dogay. Phir sirf bolna hai: "kal 9 baje post
schedule karo" — AI BulkPublish MCP ke zariye kar dega.

Sach pehle: ye setup abhi hua nahi hai. Jab tak account bana kar OAuth
connect nahi karte, publish copy-paste hi hai (tool mein post likho,
caption copy karo, platform par paste karo). Ye guide wohi connect wala
step hai. BulkPublish free plan par roz 1 post ki had hai; zyada chahiye
to backup options neeche hain.

**Sab se zaroori rule:** API key sirf tumhari apni local config mein
rahegi. Key kabhi Git/GitHub mein nahi jayegi, kabhi kisi ko bhejni nahi.
Password bhi kabhi kisi tool ko nahi dena — accounts provider
(BulkPublish) ke apnay connect screen se connect hotay hain, OmniSocial
password kabhi nahi mangta. <!-- Cycle 28 (729) -->

## Flow aik nazar mein

1. BulkPublish par free account
2. OAuth se saaray social accounts connect
3. API key lo, apni local `mcp.local.json` mein daalo
4. AI assistant mein MCP add karo
5. Test command se check karo, phir roz ka kaam shuru

## Step 1 — BulkPublish free account

1. https://app.bulkpublish.com kholo
2. Email se free account banao (card nahi chahiye, paid plan nahi lena)
3. Login karke dashboard par aa jao

## Step 2 — Social accounts OAuth se connect karo

BulkPublish dashboard mein Channels/Accounts walay section mein jao aur
aik aik karke connect karo:

- Neeche wali table ke hisaab se har platform connect karo. BulkPublish se 16 platform types foran hotay hain, Reddit Upload-Post se, WhatsApp Business sirf message ke liye Upload-Post se, aur Facebook Group abhi manual hai.

Har connect par platform ki apni login/permission screen khulegi. Wahan
login karo aur permission do — yehi OAuth hai. Password BulkPublish ya
OmniSocial ko nahi jata, sirf platform ko jata hai.

Connect ho jaye to:
1. OmniSocial tool kholo, **Connect Accounts** section mein jao
2. Har connected platform ka checkbox **Connected** tick kar do
3. Checklist browser mein save ho jayegi, agli dafa bhi nazar ayegi

## Saaray platforms, MCP support sach ke saath

Kul 19 platform types tool mein hain: connect card, composer, live preview,
accounts, analytics aur best time sab mein. Character limit composer ki had
hai. Kuch jagah asal had post ki qisam par hai, maslan YouTube par ye
description ki had hai aur title 100 characters ka hai, Snapchat aur
Mastodon ki had takreeban ya instance ke hisaab se hai.

Platform wise table aik hi jagah hai: CONNECT-TEAM.md mein "19 platform types" wala table dekho.


Sach wali baatein:

- BulkPublish ki apni supported list mein 15 platforms hain. Facebook Page
  aur LinkedIn Profile/Page usi Facebook/LinkedIn connection ke andar atay
  hain, is liye table mein alag ginay hain. Facebook Group aur WhatsApp
  Business us list mein nahi hain. Reddit purani guide mein tha, nayi
  supported list mein nahi hai, is liye usay confirm nahi likha.
- Upload-Post par WhatsApp Business message aur template ke liye hai, feed
  post publish nahi hota. Broadcast sirf un logon ko jo opt-in kar chukay hon.
- Facebook Group ke liye abhi koi confirm MCP route nahi hai. Tool mein
  post likh, schedule aur preview ho jata hai, publish abhi manual hai.
  Direct Meta OAuth roadmap mein hai.
- Bluesky app password se, Telegram bot token se aur Discord server bot se
  connect hota hai. Asal password kahin nahi dena.

## Step 3 — API key lo

1. BulkPublish dashboard mein Settings / API walay section mein jao
2. API key generate/copy karo
3. Key ko kahin public jagah mat likho — na Git mein, na chat mein,
   na screenshot mein

## Step 4 — mcp.local.json mein key daalo (sirf local)

Sach: repo wali tracked `mcp.json` mein BulkPublish server hai hi nahi.
Us mein sirf teen server hain: apna OmniSocial (`backend/mcp-server.js`),
Upload-Post aur PostFast, aur koi key nahi hai. BulkPublish ka template
`mcp.local.json.example` hai. Usay `mcp.local.json` naam se copy karo
(ye naam gitignore mein hai) aur wahan asli key daalo:

```json
{
  "mcpServers": {
    "bulkpublish": {
      "type": "stdio",
      "command": "npx",
      "args": ["-y", "@bulkpublish/mcp-server@PIN-EXACT-VERSION"],
      "env": { "BULKPUBLISH_API_KEY": "YAHAN_APNI_KEY_DAALO" }
    }
  }
}
```

- `PIN-EXACT-VERSION` ki jagah asal exact version likho jo tum ne
  verify kiya ho; baghair version ke npx har dafa naya code chala deta hai
- Ye file sirf tumhari machine par rahegi, Git mein kabhi nahi jayegi
- Tracked `mcp.json` mein key kabhi mat daalo
- Hosted option bhi hai: `https://mcp.bulkpublish.com/mcp` (OAuth wala),
  jahan client support kare wahan ye use kar saktay ho

Backup options (agar BulkPublish kabhi band ho):
- Upload-Post MCP: https://mcp.upload-post.com/mcp
- PostFast MCP: https://mcp.postfa.st/mcp

## Step 5 — AI assistant mein MCP add karo

### Muse / Muse
- MCP settings mein upar wala `bulkpublish` server add karo
  (command `npx`, args `-y @bulkpublish/mcp-server@PIN-EXACT-VERSION` exact version ke saath, env mein API key)
- Assistant restart karo taake naya MCP load ho jaye

### Antigravity
- MCP config file `~/.gemini/config/mcp_config.json` mein wahi
  `bulkpublish` server add karo
- Ya Antigravity ke MCP store se add karke key wahan daalo

### Cursor / doosray clients
- Client ki MCP settings mein wahi command/args/env add karo

## Step 6 — Test commands

Pehle ye test karo, aik aik karke:

1. "Mere connected social accounts ki list dikhao"
   — Instagram, LinkedIn waghera nazar anay chahiyein
2. "Kal subah 9 baje Instagram par ye post schedule karo: [caption]"
   — schedule confirm hona chahiye
3. "Is haftay ki scheduled posts dikhao"
4. "Instagram ki pichlay 7 din ki analytics dikhao"
5. "Mere inbox mein naye comments/DM dikhao"

Sab chal jaye to setup mukammal hai. Koi test fail ho to pehle ye check
karo: account BulkPublish mein connected hai? API key sahi daali hai?
Assistant restart kiya tha?

## Roz ke kaam jo connect honay ke baad bol kar hongay

- "Aaj shaam 7 baje reel Instagram aur TikTok par schedule karo"
- "Ye caption LinkedIn ke hisaab se chhota karke kal 10 baje lagao"
- "Is haftay konsi post sab se achi chali, analytics dikhao"
- "Naye comments ka jawab draft karo, bhejna meri approval se"
- "Queue wali ready posts ko best times par schedule kar do"

## Safety rules

- API key kabhi Git, chat, screenshot ya kisi website par mat daalo
- Password sirf platform ki apni OAuth screen par, kahin aur nahi
- Paisa kharch ya bahar message bhejna hamesha tumhari approval se
- Client ki information kabhi istemal nahi, kisi client ko contact nahi
- Free plan shuru ke liye kaafi hai (roz 1 post), paid lene ki zaroorat
  nahi. Had tang kare to Upload-Post backup hai, paisay phir bhi nahi
- Apna optional backend (`backend/`) is se alag hai: wo data sync aur
  scheduler ke liye hai, publish phir bhi BulkPublish MCP se hoga;
  backend mein key na ho to wahan bhi post copy-paste queue mein jati hai
