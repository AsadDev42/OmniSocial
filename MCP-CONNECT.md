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
Password bhi kabhi kisi tool ko nahi dena — accounts sirf official OAuth
se connect hotay hain.

## Flow aik nazar mein

1. BulkPublish par free account
2. OAuth se saaray social accounts connect
3. API key lo, apni local `mcp.json` mein daalo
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

| Platform | Character limit | BulkPublish | Upload-Post | PostFast | Haal |
|---|---:|---|---|---|---|
| Instagram | 2,200 | Haan | Haan | Haan | Foran |
| Facebook Page | 63,206 | Haan | Haan | Haan | Foran |
| Facebook Group | 63,206 | Confirm nahi | Confirm nahi | Nahi | Roadmap, abhi manual post |
| LinkedIn Profile | 3,000 | Haan | Haan | Haan | Foran |
| LinkedIn Page | 3,000 | Haan, alag connect | Haan, page chuno | Haan | Foran |
| YouTube | 5,000 | Haan | Haan | Haan | Foran |
| TikTok | 2,200 | Haan | Haan | Haan | Foran |
| X (Twitter) | 280 | Haan | Haan | Haan | Foran |
| Threads | 500 | Haan | Haan | Haan | Foran |
| Pinterest | 500 | Haan | Haan | Haan | Foran, board chahiye |
| Snapchat | 250 | Haan | Nahi | Nahi | BulkPublish se foran |
| WhatsApp Business | 4,096 | Nahi | Message/template haan, feed post nahi | Nahi | Sirf message, broadcast opt-in ke saath |
| Telegram Channel | 4,096 | Haan, bot token | Haan | Haan | Foran |
| Discord | 2,000 | Haan, bot | Haan | Nahi | BulkPublish ya Upload-Post se foran |
| Reddit | 40,000 | Nayi list mein nahi | Haan | Nahi | Upload-Post se foran |
| Google Business Profile | 1,500 | Haan | Haan | Haan | Foran, location chahiye |
| Bluesky | 300 | Haan, app password | Haan | Haan | Foran |
| Mastodon | 500 | Haan | Haan | Nahi | BulkPublish ya Upload-Post se foran |
| Tumblr | 4,096 | Haan | Nahi | Nahi | BulkPublish se foran |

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

## Step 4 — mcp.json mein key daalo (sirf local)

Repo mein `mcp.json` pehle se hai, lekin us mein key ki jagah
`YAHAN_APNI_KEY_DAALO` likha hai. Apni machine par is file ki copy bana
kar wahan asli key daalo:

```json
{
  "mcpServers": {
    "bulkpublish": {
      "command": "npx",
      "args": ["-y", "@bulkpublish/mcp-server"],
      "env": { "BULKPUBLISH_API_KEY": "TUMHARI_ASLI_KEY_YAHAN" }
    }
  }
}
```

- Ye file sirf tumhari machine par rahegi
- Agar ye folder Git repo hai to key wali file ko commit kabhi mat karna;
  repo wali `mcp.json` mein hamesha `YAHAN_APNI_KEY_DAALO` hi rehna chahiye
- Hosted option bhi hai: `https://mcp.bulkpublish.com/mcp` (OAuth wala),
  jahan client support kare wahan ye use kar saktay ho

Backup options (agar BulkPublish kabhi band ho):
- Upload-Post MCP: https://mcp.upload-post.com/mcp
- PostFast MCP: https://mcp.postfa.st/mcp

## Step 5 — AI assistant mein MCP add karo

### Muse / Muse
- MCP settings mein upar wala `bulkpublish` server add karo
  (command `npx`, args `-y @bulkpublish/mcp-server`, env mein API key)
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
