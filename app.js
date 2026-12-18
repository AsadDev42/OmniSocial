const PLATFORMS=[
 {name:"Instagram — Asad",user:"@asadf_creations",url:"https://www.instagram.com/asadf_creations/",color:"#e1306c"},
 {name:"Instagram — Pixel2Tech",user:"@pixel_2tech",url:"https://www.instagram.com/pixel_2tech/",color:"#e1306c"},
 {name:"Instagram — Candy",user:"@candybra.store",url:"https://www.instagram.com/candybra.store/",color:"#e1306c"},
 {name:"Instagram — Iconic",user:"@icon.1q",url:"https://www.instagram.com/icon.1q/",color:"#e1306c"},
 {name:"LinkedIn Profile",user:"Asad Farooq",url:"https://www.linkedin.com/",color:"#0a66c2"},
 {name:"Facebook Page",user:"Candy Page",url:"https://www.facebook.com/",color:"#1877f2"},
 {name:"YouTube",user:"Channel",url:"https://www.youtube.com/",color:"#ff0000"},
 {name:"TikTok",user:"Account",url:"https://www.tiktok.com/",color:"#69c9d0"},
 {name:"X (Twitter)",user:"Account",url:"https://x.com/",color:"#e7e9ea"},
 {name:"Threads",user:"Account",url:"https://www.threads.net/",color:"#aaaaaa"},
 {name:"Facebook Group",user:"Group lagana hai",url:"https://www.facebook.com/groups/",color:"#1877f2"},
 {name:"LinkedIn Page",user:"Pixel2Tech page",url:"https://www.linkedin.com/",color:"#0a66c2"},
 {name:"Pinterest",user:"Account lagana hai",url:"https://www.pinterest.com/",color:"#e60023"},
 {name:"Snapchat",user:"Account lagana hai",url:"https://www.snapchat.com/",color:"#f7e600"},
 {name:"WhatsApp Business",user:"Pixel2Tech",url:"https://business.whatsapp.com/",color:"#25d366"},
 {name:"Telegram Channel",user:"Channel lagana hai",url:"https://telegram.org/",color:"#229ed9"},
 {name:"Discord",user:"Server lagana hai",url:"https://discord.com/",color:"#5865f2"},
 {name:"Reddit",user:"Account lagana hai",url:"https://www.reddit.com/",color:"#ff4500"},
 {name:"Google Business Profile",user:"Pixel2Tech",url:"https://business.google.com/",color:"#4285f4"},
 {name:"Bluesky",user:"Account lagana hai",url:"https://bsky.app/",color:"#0085ff"},
 {name:"Mastodon",user:"Account lagana hai",url:"https://mastodon.social/",color:"#6364ff"},
 {name:"Tumblr",user:"Blog lagana hai",url:"https://www.tumblr.com/",color:"#36465d"}];
const STARTER_ACCOUNTS=PLATFORMS.map(({name,user})=>({name,user}));
// Preserve old account indexes only when an existing browser has legacy data.
// Brand-new workspaces start with an explicit empty list, never owner examples.
const legacyStarterDefaults=(()=>{
  let legacy=false;
  try{
    const saved=localStorage.getItem("sm-accounts-list");
    const marker=localStorage.getItem("sm-account-seed-v1");
    if(saved===null&&marker!== "empty"){
      legacy=["sm-notes","sm-connected","sm-posts","sm-account-overrides","sm-custom-accounts"].some(key=>{
        const raw=localStorage.getItem(key);
        if(raw===null)return false;
        try{const data=JSON.parse(raw);return !!data&&typeof data==="object"&&Object.keys(data).length>0;}
        catch{return true;} // Retain legacy indexes if old account data needs recovery.
      });
      if(!legacy)localStorage.setItem("sm-account-seed-v1","empty");
    }
  }catch{legacy=false;}
  if(!legacy)PLATFORMS.splice(0,PLATFORMS.length);
  return legacy;
})();

const PLATFORM_DEFS=[
 {
  "name": "Instagram",
  "limit": 2200,
  "best": "19:30",
  "bestLabel": "7–9 PM",
  "who": "@pixel_2tech",
  "handle": "Pixel2Tech",
  "color": "#e1306c",
  "hint": "Connect each Instagram account separately.",
  "mcp": "BulkPublish, Upload-Post, PostFast"
 },
 {
  "name": "Facebook Page",
  "limit": 63206,
  "best": "14:00",
  "bestLabel": "1–3 PM",
  "who": "Pixel2Tech",
  "handle": "Pixel2Tech",
  "color": "#1877f2",
  "hint": "Choose a Facebook Page to manage.",
  "mcp": "BulkPublish, Upload-Post, PostFast"
 },
 {
  "name": "Facebook Group",
  "limit": 63206,
  "best": "19:00",
  "bestLabel": "7–9 PM",
  "who": "Group name",
  "handle": "Pixel2Tech",
  "color": "#1877f2",
  "hint": "Requires group admin access. Automated publishing is not verified.",
  "mcp": "Manual only"
 },
 {
  "name": "LinkedIn Profile",
  "limit": 3000,
  "best": "10:00",
  "bestLabel": "Tue–Thu, 9–11 AM",
  "who": "Asad Farooq",
  "handle": "Asad Farooq",
  "color": "#0a66c2",
  "hint": "Your personal profile",
  "mcp": "BulkPublish, Upload-Post, PostFast"
 },
 {
  "name": "LinkedIn Page",
  "limit": 3000,
  "best": "10:00",
  "bestLabel": "Tue–Thu, 9–11 AM",
  "who": "Pixel2Tech",
  "handle": "Pixel2Tech",
  "color": "#0a66c2",
  "hint": "Connect your company page separately from your profile.",
  "mcp": "BulkPublish, Upload-Post, PostFast"
 },
 {
  "name": "YouTube",
  "limit": 5000,
  "best": "18:30",
  "bestLabel": "6–8 PM",
  "who": "@Pixel2Tech",
  "handle": "Pixel2Tech",
  "color": "#ff0000",
  "hint": "The description has its own limit. Titles can be up to 100 characters.",
  "mcp": "BulkPublish, Upload-Post, PostFast"
 },
 {
  "name": "TikTok",
  "limit": 2200,
  "best": "20:00",
  "bestLabel": "7–10 PM",
  "who": "@pixel2tech",
  "handle": "Pixel2Tech",
  "color": "#69c9d0",
  "hint": "Your account",
  "mcp": "BulkPublish, Upload-Post, PostFast"
 },
 {
  "name": "X (Twitter)",
  "limit": 280,
  "best": "13:00",
  "bestLabel": "12–2 PM",
  "who": "@asadfarooq",
  "handle": "Asad Farooq",
  "color": "#e7e9ea",
  "hint": "Your account",
  "mcp": "BulkPublish, Upload-Post, PostFast"
 },
 {
  "name": "Threads",
  "limit": 500,
  "best": "09:00",
  "bestLabel": "8–10 AM",
  "who": "@asadf_creations",
  "handle": "Asad Farooq",
  "color": "#aaaaaa",
  "hint": "Your account",
  "mcp": "BulkPublish, Upload-Post, PostFast"
 },
 {
  "name": "Pinterest",
  "limit": 500,
  "best": "21:00",
  "bestLabel": "8–11 PM",
  "who": "Pixel2Tech",
  "handle": "Pixel2Tech",
  "color": "#e60023",
  "hint": "Requires a business account and a board.",
  "mcp": "BulkPublish, Upload-Post, PostFast"
 },
 {
  "name": "Snapchat",
  "limit": 250,
  "best": "19:00",
  "bestLabel": "7–10 PM",
  "who": "pixel2tech",
  "handle": "Pixel2Tech",
  "color": "#f7e600",
  "hint": "Requires a public profile. The displayed caption limit is an estimate.",
  "mcp": "BulkPublish"
 },
 {
  "name": "WhatsApp Business",
  "limit": 4096,
  "best": "11:00",
  "bestLabel": "10 AM–12 PM",
  "who": "Pixel2Tech",
  "handle": "Pixel2Tech",
  "color": "#25d366",
  "hint": "Upload-Post supports messages and templates, not feed posts. Broadcast recipients must opt in.",
  "mcp": "Upload-Post, messaging only"
 },
 {
  "name": "Telegram Channel",
  "limit": 4096,
  "best": "20:00",
  "bestLabel": "7–10 PM",
  "who": "@pixel2tech",
  "handle": "Pixel2Tech",
  "color": "#229ed9",
  "hint": "Connect with a bot token and a channel or chat ID.",
  "mcp": "BulkPublish, Upload-Post, PostFast"
 },
 {
  "name": "Discord",
  "limit": 2000,
  "best": "20:00",
  "bestLabel": "7–10 PM",
  "who": "Pixel2Tech",
  "handle": "Pixel2Tech",
  "color": "#5865f2",
  "hint": "Add the bot to your server, then select a channel.",
  "mcp": "BulkPublish, Upload-Post"
 },
 {
  "name": "Reddit",
  "limit": 40000,
  "best": "21:00",
  "bestLabel": "8–11 PM",
  "who": "u/pixel2tech",
  "handle": "Pixel2Tech",
  "color": "#ff4500",
  "hint": "Post on Reddit yourself. Check the subreddit rules before posting.",
  "mcp": "Manual only"
 },
 {
  "name": "Google Business Profile",
  "limit": 1500,
  "best": "10:00",
  "bestLabel": "9–11 AM",
  "who": "Pixel2Tech",
  "handle": "Pixel2Tech",
  "color": "#4285f4",
  "hint": "Requires a business location. Posts are limited to 1,500 characters.",
  "mcp": "BulkPublish, Upload-Post, PostFast"
 },
 {
  "name": "Bluesky",
  "limit": 300,
  "best": "13:00",
  "bestLabel": "12–2 PM",
  "who": "@pixel2tech.bsky.social",
  "handle": "Pixel2Tech",
  "color": "#0085ff",
  "hint": "Use your handle and an app password, not your account password.",
  "mcp": "BulkPublish, Upload-Post, PostFast"
 },
 {
  "name": "Mastodon",
  "limit": 500,
  "best": "13:00",
  "bestLabel": "12–2 PM",
  "who": "@pixel2tech@mastodon.social",
  "handle": "Pixel2Tech",
  "color": "#6364ff",
  "hint": "Limits depend on the instance; 500 characters is common.",
  "mcp": "BulkPublish, Upload-Post"
 },
 {
  "name": "Tumblr",
  "limit": 4096,
  "best": "20:00",
  "bestLabel": "7–10 PM",
  "who": "pixel2tech",
  "handle": "Pixel2Tech",
  "color": "#36465d",
  "hint": "Your blog",
  "mcp": "BulkPublish"
 },
 {
  "name": "WordPress",
  "limit": 70000,
  "best": "10:00",
  "bestLabel": "9–11 AM",
  "who": "blog.example.com",
  "handle": "WordPress",
  "color": "#21759b",
  "hint": "Connect directly at $0/mo via WordPress REST API v2 and Application Passwords.",
  "mcp": "Direct API ($0)"
 },
 {
  "name": "Dev.to",
  "limit": 70000,
  "best": "14:00",
  "bestLabel": "Tue–Thu, 1–4 PM",
  "who": "@pixel2tech",
  "handle": "Dev.to",
  "color": "#0a0a0a",
  "hint": "Connect directly at $0/mo with a free Forem / Dev.to API key.",
  "mcp": "Direct API ($0)"
 },
 {
  "name": "Hashnode",
  "limit": 70000,
  "best": "14:00",
  "bestLabel": "Tue–Thu, 1–4 PM",
  "who": "pixel2tech.hashnode.dev",
  "handle": "Hashnode",
  "color": "#2962ff",
  "hint": "Publish manually, or connect via GraphQL with Hashnode Pro on your publication, a personal access token and the publication ID.",
  "mcp": "Direct API (Pro required)"
 },
 {
  "name": "Listmonk",
  "limit": 70000,
  "best": "09:30",
  "bestLabel": "Tue–Thu, 9–11 AM",
  "who": "newsletter",
  "handle": "Listmonk",
  "color": "#0055d4",
  "hint": "Connect directly at $0/mo to your self-hosted Listmonk instance (creates campaign drafts safely).",
  "mcp": "Direct API ($0)"
 },
 {
  "name": "Slack",
  "limit": 40000,
  "best": "10:00",
  "bestLabel": "Mon–Fri, 9–11 AM",
  "who": "team-updates",
  "handle": "Slack",
  "color": "#4a154b",
  "hint": "Connect directly at $0/mo using a Slack Incoming Webhook URL.",
  "mcp": "Direct API ($0)"
 },
 {
  "name": "Lemmy",
  "limit": 50000,
  "best": "18:00",
  "bestLabel": "5–9 PM",
  "who": "@pixel2tech@lemmy.world",
  "handle": "Lemmy",
  "color": "#00bc8c",
  "hint": "Connect directly at $0/mo via Lemmy Federated API v3 with your instance URL and JWT.",
  "mcp": "Direct API ($0)"
 },
 {
  "name": "Medium",
  "limit": 70000,
  "best": "10:00",
  "bestLabel": "Tue–Thu, 9–11 AM",
  "who": "@pixel2tech",
  "handle": "Medium",
  "color": "#12100e",
  "hint": "Medium discontinued self-serve integration tokens for new accounts. Plan in Markdown and publish manually or via RSS import.",
  "mcp": "Manual only"
 },
 {
  "name": "Nostr",
  "limit": 100000,
  "best": "14:00",
  "bestLabel": "12–4 PM",
  "who": "npub1...",
  "handle": "Nostr",
  "color": "#8e30eb",
  "hint": "Connect directly at $0/mo via NIP-01 Nostr relays with an encrypted nsec private key.",
  "mcp": "Direct API ($0)"
 },
 {
  "name": "Instagram Standalone",
  "limit": 2200,
  "best": "19:30",
  "bestLabel": "7–9 PM",
  "who": "@pixel_2tech",
  "handle": "Instagram Standalone",
  "color": "#c13584",
  "hint": "Direct Instagram Login OAuth2 without a Facebook Page.",
  "mcp": "Native OAuth2"
 },
 {
  "name": "TikTok Business",
  "limit": 2200,
  "best": "20:00",
  "bestLabel": "7–10 PM",
  "who": "@pixel2tech",
  "handle": "TikTok Business",
  "color": "#fe2c55",
  "hint": "TikTok Business API v1.3 with music search, audio mix, and location POI.",
  "mcp": "Native OAuth2"
 },
 {
  "name": "Farcaster",
  "limit": 800,
  "best": "15:00",
  "bestLabel": "2–5 PM",
  "who": "@pixel2tech",
  "handle": "Farcaster",
  "color": "#8a63d2",
  "hint": "Decentralized Farcaster casts and channels via Neynar signer.",
  "mcp": "Web3 Signer"
 },
 {
  "name": "Dribbble",
  "limit": 40000,
  "best": "11:00",
  "bestLabel": "Tue–Thu, 10 AM–1 PM",
  "who": "pixel2tech",
  "handle": "Dribbble",
  "color": "#ea4c89",
  "hint": "Design shots (400×300 or 800×600 image required) via Dribbble OAuth2.",
  "mcp": "Native OAuth2"
 },
 {
  "name": "Twitch",
  "limit": 500,
  "best": "20:00",
  "bestLabel": "7–11 PM",
  "who": "pixel2tech",
  "handle": "Twitch",
  "color": "#9146ff",
  "hint": "Live chat messages and colored announcements via Twitch Helix OAuth2.",
  "mcp": "Native OAuth2"
 },
 {
  "name": "Kick",
  "limit": 500,
  "best": "20:00",
  "bestLabel": "7–11 PM",
  "who": "pixel2tech",
  "handle": "Kick",
  "color": "#53fc18",
  "hint": "Live-stream chat updates via Kick OAuth2 PKCE.",
  "mcp": "Native OAuth2"
 },
 {
  "name": "Whop",
  "limit": 50000,
  "best": "14:00",
  "bestLabel": "1–4 PM",
  "who": "pixel2tech",
  "handle": "Whop",
  "color": "#fa4616",
  "hint": "Community forum posts and Markdown threads via Whop OAuth2.",
  "mcp": "Native OAuth2"
 },
 {
  "name": "VK",
  "limit": 2048,
  "best": "19:00",
  "bestLabel": "6–9 PM",
  "who": "pixel2tech",
  "handle": "VK",
  "color": "#0077ff",
  "hint": "Wall posts, photos, and comment threads via VK ID OAuth2 PKCE.",
  "mcp": "Native OAuth2"
 },
 {
  "name": "MeWe",
  "limit": 63206,
  "best": "18:00",
  "bestLabel": "5–8 PM",
  "who": "pixel2tech",
  "handle": "MeWe",
  "color": "#007ee5",
  "hint": "Timeline and group updates via MeWe OAuth2.",
  "mcp": "Native OAuth2"
 },
 {
  "name": "Moltbook",
  "limit": 300,
  "best": "14:00",
  "bestLabel": "12–4 PM",
  "who": "agent",
  "handle": "Moltbook",
  "color": "#e03e36",
  "hint": "Agent-native submolt posts via Moltbook claim flow.",
  "mcp": "Agent Claim"
 }
];
const LIMITS=Object.fromEntries(PLATFORM_DEFS.map(p=>[p.name,p.limit]));
const BEST=Object.fromEntries(PLATFORM_DEFS.map(p=>[p.name,p.best]));
const CONNECT_PLATFORMS=PLATFORM_DEFS;
const TEMPLATES=[
 ["Reel hook","Here is one thing to try when [problem]: [tip]."],
 ["Before / after","Before and after: [what changed]. Which version works better for you?"],
 ["Client result","For this brand, we [describe the work]. Message us if you are planning a similar project."],
 ["Tutorial","Three steps to [outcome]: [step 1], [step 2], [step 3]."],
 ["LinkedIn experience post","After five years of video editing, one lesson stands out: [lesson]. What did your experience teach you?"],
 ["Availability announcement","We have [number of available slots] this week. Message us about reel editing."]];
const TAGSETS=[
 ["Video editing","#videoeditor #videoediting #premierepro #aftereffects #reels #shorts"],
 ["Design","#graphicdesign #designer #figma #branding #uiux #designinspiration"],
 ["Digital marketing","#digitalmarketing #digitalagency #webdesign #seo #socialmediamarketing"],
 ["AI video","#aivideo #higgsfield #veo3 #midjourney #aicreator #genai"],
 ["Freelance","#freelancer #remotework #videoeditorforhire #contentcreator"]];
const WEEK=[["Monday","Tutorial reel"],["Tuesday","LinkedIn post and design post"],["Wednesday","Before/after reel"],
 ["Thursday","Client result or testimonial"],["Friday","AI video experiment"],["Saturday","Behind the scenes"],["Sunday","Weekly recap and next week’s preview"]];
const PROMPTS=[
 ["Caption ideas","Write three short reel captions. Give each a clear opening, a call to action and five relevant hashtags."],
 ["Content ideas","Suggest seven reel ideas for a video editor. Include an opening line for each."],
 ["LinkedIn post","Write a LinkedIn post about my experience in plain English. Keep it brief and end with a question."],
 ["Outreach DM","Write a short English message to this brand. Open with Hello, mention one verified issue and close with a low-pressure invitation."]];
const _debTimers={};function debouncedRender(fn){clearTimeout(_debTimers[fn]);_debTimers[fn]=setTimeout(()=>window[fn]&&window[fn](),180);}
const PERSONAL_IDEAS_KEY="sm-ideas";
const STORAGE_DATA_KEYS=[PERSONAL_IDEAS_KEY,"sm-posts","sm-outreach","sm-outreach-opt-outs","sm-stats","sm-bio","sm-notes","sm-connected","sm-custom","sm-media","sm-inbox","sm-employees","sm-assign","sm-accounts-list"];
let storageRecoveryPending=false,storageReadBlocked=false,storageRecovered=false;
// Full browser account records this tab has actually loaded or saved, not
// merely the latest value in another tab when the editor was opened.
let browserAccountListBase,browserAccountNotesBase,shownAccountNotesScope="";
function writeBrowserAccountList(rows,expected=browserAccountListBase){
  const key="sm-accounts-list";
  if(expected!==browserAccountListBase||localStorage.getItem(key)!==browserAccountListBase)return false;
  if(storageRecoveryPending||unreadableStorage.has(key))throw new Error("Account storage is not readable");
  const raw=JSON.stringify(rows);
  localStorage.setItem(key,raw);
  browserAccountListBase=raw;
  window.recordBackupBaselineKey?.(key,raw);
  return true;
}
const unreadableStorage=new Set();
const STORAGE_MAP_KEYS=new Set(["sm-notes","sm-connected","sm-assign"]);
function updateStorageNotice(){
  const signal=storageRecoveryPending?"An interrupted save could not finish. Keep your backup and reload after restoring browser storage access."
    :storageReadBlocked?"Browser storage is unavailable. Changes will not survive closing or reloading this tab."
    :unreadableStorage.size?"Some saved browser data could not be read. Those records were not overwritten. Back up the readable data before resetting storage."
    :storageRecovered?"Recovered an interrupted save. Review your latest changes.":"";
  let notice=document.getElementById("storage-notice");
  if(!notice&&signal){
    notice=document.createElement("p");notice.id="storage-notice";notice.className="storage-notice";
    notice.setAttribute("role","status");document.querySelector("main")?.prepend(notice);
  }
  if(notice){notice.textContent=signal;notice.hidden=!signal;}
}
function storageError(error){
  updateStorageNotice();
  toast(storageRecoveryPending?"Save interrupted. After restoring storage access, reload to finish recovery."
    :error?.name==="QuotaExceededError"?"Could not save. Browser storage is full. Export a backup before clearing old data."
    :"Could not save. Browser storage is blocked or unavailable.");
}
// A report is based on the records this tab actually loaded or saved.
const ANALYTICS_STORE_KEY="sm-stats";
let analyticsStorageBase;
function analyticsChanged(){
  toast("Analytics records changed in another tab. Copy any unsaved values, then reload this page.");
  return false;
}
function analyticsStorageCurrent(expected=analyticsStorageBase){
  try{
    if(storageRecoveryPending||unreadableStorage.has(ANALYTICS_STORE_KEY)||localStorage.getItem("sm-save-marker")!==null){
      toast("Could not check saved Analytics records. Reload before trying again.");
      return false;
    }
    if(expected===analyticsStorageBase&&localStorage.getItem(ANALYTICS_STORE_KEY)===expected)return true;
    return analyticsChanged();
  }catch{
    toast("Could not read saved Analytics records. Reload before trying again.");
    return false;
  }
}
const INBOX_STORE_KEY="sm-inbox";
let inboxStorageBase;
function inboxStorageCurrent(expected=inboxStorageBase,{copy=false}={}){
  const retryCopy="Reply not copied. Reload Inbox and reopen the message.";
  try{
    if(!storageRecoveryPending&&!unreadableStorage.has(INBOX_STORE_KEY)&&localStorage.getItem("sm-save-marker")===null){
      if(expected===inboxStorageBase&&localStorage.getItem(INBOX_STORE_KEY)===expected)return true;
      toast(copy?retryCopy:"Inbox records changed in another tab. Reload before editing. Copy any unsaved reply first.");
      return false;
    }
  }catch{}
  toast(copy?retryCopy:"Could not check saved Inbox records. Copy any unsaved reply before reloading.");
  return false;
}
const persistedValue=(key,value)=>key==="sm-posts"&&Array.isArray(value)?value.filter(p=>!p?.workspace_id&&!p?.workspace_name):value;
let restoreObserved=new Map();
const store={
  get(k,d,observe){
    let raw;
    try{raw=localStorage.getItem(k);}catch{storageReadBlocked=true;return d;}
    observe?.(raw);
    try{
      if(raw===null)return d;
      const value=JSON.parse(raw);
      if(STORAGE_DATA_KEYS.includes(k)){
        const valid=STORAGE_MAP_KEYS.has(k)?value&&typeof value==="object"&&!Array.isArray(value):Array.isArray(value);
        if(!valid)throw new Error("Unexpected storage shape");
      }
      return value??d;
    }catch{if(STORAGE_DATA_KEYS.includes(k))unreadableStorage.add(k);return d;}
  },
  set(k,v){
    const analytics=k===ANALYTICS_STORE_KEY;
    if(analytics&&!analyticsStorageCurrent()||k===INBOX_STORE_KEY&&!inboxStorageCurrent())return false;
    if(storageRecoveryPending||unreadableStorage.has(k)){storageError();return false;}
    try{
      const raw=JSON.stringify(persistedValue(k,v));
      localStorage.setItem(k,raw);
      if(analytics)analyticsStorageBase=raw;
      if(k===INBOX_STORE_KEY)inboxStorageBase=raw;
      if(k==="sm-notes")browserAccountNotesBase=raw;
      window.recordBackupBaselineKey?.(k,raw);
      return true;
    }catch(error){storageError(error);return false;}
  }
};
const localDate=(d=new Date())=>String(d.getFullYear()).padStart(4,"0")+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"); /* Cycle 28 (726) */
const validDate=v=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(v||""))return false;const d=new Date(v+"T00:00:00Z");return !isNaN(d)&&d.toISOString().slice(0,10)===v}; /* Cycle 28 (726): saal 0999 bhi asal tareekh hai, backend jaisa hisaab */
const validTime=v=>/^([01]\d|2[0-3]):[0-5]\d$/.test(v||"");
const normTime=v=>{const namedMap={noon:"12:00","12 noon":"12:00",midday:"12:00",midnight:"00:00","12 midnight":"00:00"};const nk=String(v||"").trim().toLowerCase().replace(/\s+/g," ");if(Object.hasOwn(namedMap,nk))return namedMap[nk]; /* Cycle 40 (961) */const m=/^(\d{1,2})(?:[:.hH]([0-5]\d))?(?::00)?\s*([AaPp])?[Mm]?$/.exec(String(v||"").trim());if(!m||(m[2]===undefined&&!m[3]))return"";let h=+m[1];if(m[3]){if(h<1||h>12)return"";h=h%12+(/p/i.test(m[3])?12:0);}else if(h>23)return"";return String(h).padStart(2,"0")+":"+(m[2]||"00");}; /* Cycle 38 (922) + Cycle 39 (938): 9pm, 9.00, 21h00 bhi asal waqt hai */
const normDate39=v=>{const t=String(v||"").trim();if(!t)return"";const months39={jan:1,feb:2,mar:3,apr:4,may:5,jun:6,jul:7,aug:8,sep:9,oct:10,nov:11,dec:12};let y,mo,d,m;
  if((m=/^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})$/.exec(t))){y=+m[1];mo=+m[2];d=+m[3];}
  else if((m=/^(\d{1,2})[\/.](\d{1,2})[\/.](\d{4})$/.exec(t))){d=+m[1];mo=+m[2];y=+m[3];}
  else if((m=/^(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z]{3,9})\.?\s+(\d{4})$/i.exec(t)) /* Cycle 40 (960) */&&months39[m[2].slice(0,3).toLowerCase()]){d=+m[1];mo=months39[m[2].slice(0,3).toLowerCase()];y=+m[3];}
  else if((m=/^([A-Za-z]{3,9})\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})$/i.exec(t)) /* Cycle 40 (960) */&&months39[m[1].slice(0,3).toLowerCase()]){mo=months39[m[1].slice(0,3).toLowerCase()];d=+m[2];y=+m[3];}
  else return"";
  const ds=String(y).padStart(4,"0")+"-"+String(mo).padStart(2,"0")+"-"+String(d).padStart(2,"0");return validDate(ds)?ds:"";}; /* Cycle 39 (937) */
const normRecycle39=v=>{if(typeof v==="string"){const k=v.trim().toLowerCase().replace(/\s+/g," ");const m=/^(0|7|14|30)(?:\s*days?)?$/.exec(k)||/^every\s+(7|14|30)\s+days?$/.exec(k);if(m)return+m[1];const map={none:0,off:0,never:0,no:0,weekly:7,fortnightly:14,monthly:30,"every week":7,"1 week":7,"2 weeks":14,"every month":30,"1 month":30}; /* Cycle 40 (965) */return Object.hasOwn(map,k)?map[k]:0;}const n=_num(v);return[0,7,14,30].includes(n)?n:0;}; /* Cycle 39 (945) */
const normEnum38=(v,allowed,fallback)=>{const squash39=x=>String(x).toLowerCase().replace(/[\s_-]+/g,"");const alias39={followup:"followup",followup1:"followup",followup2:"followup2",bulkpublish:"bulkpublish",uploadpost:"upload-post",hashtags:"hashtag",prompts:"prompt",templates:"template",notes:"note",medialinks:"media",short:"reel",shorts:"reel",photo:"post",image:"post",longvideo:"video",textonly:"text",inreview:"review",underreview:"review",scheduled:"ready",published:"posted",live:"posted",unpublished:"draft",unread:"new",done:"closed",dmsent:"sent",readytopost:"ready",carouselpost:"carousel",videopost:"video",storypost:"story",textpost:"text",awaitingreview:"review",manualentry:"manual"}; /* Cycle 40 (969) */const sk=squash39(v);const hit=allowed.find(x=>squash39(x)===sk)||(Object.hasOwn(alias39,sk)&&allowed.includes(alias39[sk])?alias39[sk]:null);return hit||fallback;}; /* Cycle 38 (919/931) + Cycle 39 (939): follow-up, Bulk Publish, short */
const normTz38=v=>{const list=["Asia/Karachi","Asia/Dubai","Europe/London","America/New_York","America/Los_Angeles","UTC"];const key=String(v||"").trim().toLowerCase().replace(/\s*\/\s*/g,"/").replace(/[\s-]+/g,"_");const aliases={pkt:"Asia/Karachi",karachi:"Asia/Karachi",dubai:"Asia/Dubai",london:"Europe/London",nyc:"America/New_York",new_york:"America/New_York",los_angeles:"America/Los_Angeles",la:"America/Los_Angeles",gmt:"UTC","utc+5":"Asia/Karachi","utc+05:00":"Asia/Karachi","gmt+5":"Asia/Karachi",pakistan_time:"Asia/Karachi","utc+4":"Asia/Dubai","utc+04:00":"Asia/Dubai","utc+0":"UTC","pkt (utc+5)":"Asia/Karachi","asia/karachi (pkt)":"Asia/Karachi","pakistan time":"Asia/Karachi","dubai time":"Asia/Dubai",karachi_pakistan:"Asia/Karachi",dubai_uae:"Asia/Dubai",london_uk:"Europe/London",new_york_usa:"America/New_York",los_angeles_usa:"America/Los_Angeles"} /* Cycle 39 (941) */;const rawKey=String(v||"").trim().toLowerCase().replace(/\s+/g," ");const hit=list.find(x=>x.toLowerCase()===key||x.toLowerCase().replace("/","_")===key) /* Cycle 40 (963): Asia Karachi */||(Object.hasOwn(aliases,key)?aliases[key]:"")||(Object.hasOwn(aliases,rawKey)?aliases[rawKey]:"");if(hit)return hit;return window.OmniChannelConnect?.normalizeTimeZone?.(v,"Asia/Karachi")||"Asia/Karachi"; /* Cycle 39 (941) */}; /* Cycle 38 (920) */
const addDaysISO=(ds,n)=>{if(!validDate(ds))return"";const y=+ds.slice(0,4),d=new Date(Date.UTC(2000,+ds.slice(5,7)-1,+ds.slice(8,10)));d.setUTCFullYear(y);d.setUTCDate(d.getUTCDate()+n);const yy=d.getUTCFullYear();if(yy<0||yy>9999)return"";return String(yy).padStart(4,"0")+"-"+String(d.getUTCMonth()+1).padStart(2,"0")+"-"+String(d.getUTCDate()).padStart(2,"0");}; /* Cycle 33 (832): saal 9999 ke baad +010000 wali kharab tareekh nahi banti, 0099 bhi asal hai */
const PLATFORM_ALIASES={instagram:"Instagram",ig:"Instagram",insta:"Instagram","instagram standalone":"Instagram Standalone","ig standalone":"Instagram Standalone",linkedin:"LinkedIn Profile","linkedin profile":"LinkedIn Profile","linkedin page":"LinkedIn Page",li:"LinkedIn Profile",facebook:"Facebook Page","facebook page":"Facebook Page","facebook group":"Facebook Group",fb:"Facebook Page",youtube:"YouTube",yt:"YouTube",tiktok:"TikTok",tt:"TikTok","tiktok business":"TikTok Business","tt business":"TikTok Business",x:"X (Twitter)",twitter:"X (Twitter)","x (twitter)":"X (Twitter)",threads:"Threads",pinterest:"Pinterest",snapchat:"Snapchat",whatsapp:"WhatsApp Business","whatsapp business":"WhatsApp Business",telegram:"Telegram Channel","telegram channel":"Telegram Channel",discord:"Discord",reddit:"Reddit",googlebusiness:"Google Business Profile","google business":"Google Business Profile" /* Cycle 21 (551) */,"google business profile":"Google Business Profile","x twitter":"X (Twitter)","you tube":"YouTube","tik tok":"TikTok","whats app":"WhatsApp Business","whats app business":"WhatsApp Business","linked in":"LinkedIn Profile","linked in profile":"LinkedIn Profile","linked in page":"LinkedIn Page","face book":"Facebook Page","face book page":"Facebook Page","face book group":"Facebook Group","fb page":"Facebook Page","fb group":"Facebook Group","li profile":"LinkedIn Profile","li page":"LinkedIn Page",bluesky:"Bluesky",bsky:"Bluesky",atproto:"Bluesky",mastodon:"Mastodon",fediverse:"Mastodon",tumblr:"Tumblr",wordpress:"WordPress",wp:"WordPress","wp blog":"WordPress","wordpress org":"WordPress","wordpress com":"WordPress",devto:"Dev.to","dev to":"Dev.to","dev.to":"Dev.to",forem:"Dev.to",hashnode:"Hashnode","hashnode com":"Hashnode","hashnode blog":"Hashnode",listmonk:"Listmonk","listmonk newsletter":"Listmonk",slack:"Slack","slack webhook":"Slack","slack incoming webhook":"Slack",lemmy:"Lemmy","lemmy ml":"Lemmy","lemmy world":"Lemmy","lemmy community":"Lemmy",medium:"Medium","medium blog":"Medium",nostr:"Nostr","nostr relay":"Nostr",nip01:"Nostr",damus:"Nostr",primal:"Nostr",farcaster:"Farcaster",warpcast:"Farcaster",wrapcast:"Farcaster",dribbble:"Dribbble",twitch:"Twitch",kick:"Kick",whop:"Whop",vk:"VK",vkontakte:"VK",mewe:"MeWe",moltbook:"Moltbook"};
const resolvePlatform=v=>{const dom39={"instagram.com":"instagram","facebook.com":"facebook","fb.com":"fb","linkedin.com":"linkedin","youtube.com":"youtube","youtu.be":"youtube","tiktok.com":"tiktok","x.com":"x","twitter.com":"twitter","threads.net":"threads","pinterest.com":"pinterest","snapchat.com":"snapchat","whatsapp.com":"whatsapp","telegram.org":"telegram","t.me":"telegram","discord.com":"discord","discordapp.com":"discord","reddit.com":"reddit","bsky.app":"bluesky","mastodon.social":"mastodon","tumblr.com":"tumblr","wordpress.org":"wordpress","wordpress.com":"wordpress","dev.to":"devto","hashnode.com":"hashnode","slack.com":"slack","lemmy.ml":"lemmy","lemmy.world":"lemmy","medium.com":"medium","nostr.band":"nostr","primal.net":"nostr","warpcast.com":"farcaster","farcaster.xyz":"farcaster","dribbble.com":"dribbble","twitch.tv":"twitch","kick.com":"kick","whop.com":"whop","vk.com":"vk","mewe.com":"mewe","moltbook.com":"moltbook"};let pre39=String(v||"").trim().toLowerCase().replace(/^@+/,"").replace(/\.+$/,"");pre39=pre39.replace(/^https?:\/\//,"").replace(/^www\./,"");if(Object.hasOwn(dom39,pre39.split("/")[0]))pre39=pre39.split("/")[0]; /* Cycle 40 (962) */if(Object.hasOwn(dom39,pre39))pre39=dom39[pre39];const k=pre39.replace(/[()]/g," ").replace(/[\s\-_/]+/g," ").trim(); /* Cycle 37 (898) + Cycle 38 (918) + Cycle 39 (940): @instagram, x.com */return (Object.hasOwn(PLATFORM_ALIASES,k)?PLATFORM_ALIASES[k]:null)||Object.keys(LIMITS).find(x=>x.toLowerCase().replace(/[()]/g," ").replace(/[\s\-_/]+/g," ").trim()===k)||null;}; /* Cycle 25 (654): constructor platform nahi hai */
const normPlatform=v=>resolvePlatform(v)||"Instagram";
let uidLast=0;
// A new tab or a reload resets the counter, but not the IDs in browser storage.
const reservedLocalIds=new Set();
const uid=()=>{
  uidLast=Math.max(Date.now()*1000,uidLast+1);
  while(reservedLocalIds.delete(uidLast))uidLast++;
  return uidLast;
};
const STATUS_LABEL={draft:"Draft",review:"In review",ready:"Ready",posted:"Posted"};
const OUT_LABEL={sent:"Message sent",followup:"Follow-up 1",followup2:"Follow-up 2",replied:"Replied",closed:"Closed"};
const OUT_ORDER=["sent","followup","followup2","replied","closed"];
const plural=(n,one,many)=>n+" "+(n===1?one:many);
// Cycle 10 (291): emoji/aksar harf aik character gina jata hai,
// UTF-16 ke do hisay nahi. Platform limit ke qareeb yehi sach hai.
const _segmenter=typeof Intl!=="undefined"&&Intl.Segmenter?new Intl.Segmenter("ur",{granularity:"grapheme"}):null;
const charCount=t=>{const str=String(t||"");if(str.length>1120000)return str.length; /* Cycle 28 (713) */return _segmenter?[..._segmenter.segment(str)].length:[...str].length;};
const charParts=t=>_segmenter?[..._segmenter.segment(String(t||""))].map(x=>x.segment):[...String(t||"")];
const sliceChars=(t,n)=>{const str=String(t||"");if(n<=0)return"";if(!_segmenter)return[...str].slice(0,n).join("");let out="",c=0;for(const part of _segmenter.segment(str)){if(c++>=n)break;out+=part.segment;}return out;}; /* Cycle 28 (713) + Cycle 33 (819): lamba grapheme (100 nishan) aadha nahi kat-ta, katai lazy hai */
const hasVisible=s=>/[^\s\p{M}\u00AD\u180E\u200C\u200D\u2800\u3164\uFE0E\uFE0F\uFFA0\u206A-\u206F\uFFF0-\uFFF8\u{E0000}-\u{E007F}]/u.test(String(s||"")); /* Cycle 30 (753) + Cycle 32 (796) */
const preserveText=v=>hasVisible(v)?String(v):""; /* Cycle 32 (796): kinare walay spaces asal hain, na-dikhne wala khali hai */
const searchFold=v=>{const raw=String(v??"");const folded=raw.normalize("NFKD") /* Cycle 35 (857): fullwidth/circled/roman shaklain bhi milti hain */.replace(/[\p{Mn}\p{Me}]/gu,"").normalize("NFC").toLowerCase().replace(/ß/g,"ss").replace(/æ/g,"ae").replace(/œ/g,"oe").replace(/ø/g,"o").replace(/[đð]/g,"d").replace(/ł/g,"l").replace(/þ/g,"th").replace(/ŋ/g,"n").replace(/ħ/g,"h").replace(/ŧ/g,"t").replace(/ı/g,"i").replace(/ﬀ/g,"ff").replace(/ﬁ/g,"fi").replace(/ﬂ/g,"fl").replace(/ﬃ/g,"ffi").replace(/ﬄ/g,"ffl").replace(/[ﬅﬆ]/g,"st").replace(/ς/g,"σ").replace(/ſ/g,"s");return folded||(raw.trim()?"\u0000nomatch":"");}; /* Cycle 32 (811) + Cycle 33 (818) + Cycle 34 (840): ligature/sigma/combining nishan bhi miltay hain, sirf nishan wali search saari list nahi deti */
const firstGrapheme=v=>sliceChars(v,1); /* Cycle 32 (813) + Cycle 33 (819) */
const todayInTz=tz=>{try{const p=Object.fromEntries(new Intl.DateTimeFormat("en-CA",{timeZone:tz||"Asia/Karachi",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date()).map(x=>[x.type,x.value]));return String(p.year).padStart(4,"0")+"-"+p.month+"-"+p.day;}catch(e){return localDate();}}; /* Cycle 15 (399) + Cycle 29 (732) */
/* Cycle 21 (562): outreach/inbox/analytics ki tareekh Karachi par
   hai, jaisay backend maanta hai; device aagay ho to aaj wali
   tareekh mustaqbil ban kar record nahi girati */
const karachiDate=()=>todayInTz("Asia/Karachi");
/* Cycle 19 (501): khali variant asal caption hai, copy/bulk bhi wahi */
const X_PLATFORM="X (Twitter)",MASTODON_PLATFORM="Mastodon";
function mastodonReadyHelp(){
  return "OmniSocial uses "+LIMITS[MASTODON_PLATFORM]+" characters for Mastodon scheduling. Your Mastodon server may differ. Shorten the caption or save a draft and copy the full text.";
}
function captionLength(platform,value){
  return platform===X_PLATFORM?(globalThis.OmniXText?.parseTweet(String(value||"")).weightedLength??Infinity):charCount(value);
}
function captionExcerpt(platform,value,limit){
  if(platform!==X_PLATFORM)return sliceChars(value,limit);
  const text=String(value||"").normalize(),result=globalThis.OmniXText?.parseTweet(text);
  return !result||result.weightedLength<=limit?text:text.slice(0,result.validRangeEnd+1);
}
function firstCommentLimit(platform){return Math.min(5000,LIMITS[platform]||5000);}
const VARIANT_FIELDS={ [X_PLATFORM]:"p-variant-x","LinkedIn Profile":"p-variant-li","LinkedIn Page":"p-variant-li-page" };
let extraVariantsCache={};
function variantFieldFor(platform){
  if(Object.hasOwn(VARIANT_FIELDS,platform))return document.getElementById(VARIANT_FIELDS[platform]);
  const box=document.getElementById("p-variants-extra");
  if(!box)return null;
  return [...box.querySelectorAll("textarea[data-variant-platform]")].find(el=>el.dataset.variantPlatform===platform)||null;
}
function renderExtraVariants(prefill){
  const box=document.getElementById("p-variants-extra");if(!box)return;
  if(prefill&&typeof prefill==="object"){
    extraVariantsCache={};
    for(const [k,val] of Object.entries(prefill)){
      if(Object.hasOwn(LIMITS,k)&&!Object.hasOwn(VARIANT_FIELDS,k)&&typeof val==="string"&&hasVisible(val))extraVariantsCache[k]=val;
    }
  }else{
    box.querySelectorAll("textarea[data-variant-platform]").forEach(el=>{
      const plat=el.dataset.variantPlatform;
      if(hasVisible(el.value))extraVariantsCache[plat]=el.value;
      else delete extraVariantsCache[plat];
    });
  }
  const primary=document.getElementById("p-platform")?.value||"";
  const cross=window.__crossSelection?window.__crossSelection():[];
  const wanted=[];
  const add=p=>{if(p&&Object.hasOwn(LIMITS,p)&&!Object.hasOwn(VARIANT_FIELDS,p)&&!wanted.includes(p))wanted.push(p);};
  if(cross.length)add(primary);
  cross.forEach(add);
  Object.keys(extraVariantsCache).forEach(add);
  const group=box.closest("details");
  if(group&&(wanted.length||cross.length||Object.values(VARIANT_FIELDS).some(id=>document.getElementById(id).value)))group.open=true;
  const current=[...box.querySelectorAll("textarea[data-variant-platform]")].map(el=>el.dataset.variantPlatform);
  if(current.length===wanted.length&&current.every((p,i)=>p===wanted[i])){
    if(prefill){
      box.querySelectorAll("textarea[data-variant-platform]").forEach(el=>{
        el.value=extraVariantsCache[el.dataset.variantPlatform]||"";
      });
    }
    return;
  }
  box.innerHTML=wanted.map(plat=>{
    const id="p-var-"+plat.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
    return `<div class="field" data-variant-wrap="${esc(plat)}"><label class="flabel" for="${esc(id)}">${esc(plat)} caption</label><textarea id="${esc(id)}" rows="2" data-variant-platform="${esc(plat)}" placeholder="Uses main caption if blank"></textarea></div>`;
  }).join("");
  box.querySelectorAll("textarea[data-variant-platform]").forEach(el=>{
    el.value=extraVariantsCache[el.dataset.variantPlatform]||"";
  });
}
function captionChoice(platform,main,variants={}){
  variants=variants||{};
  const keys=platform==="LinkedIn Page"?[platform,"LinkedIn Profile"]:[platform];
  const source=keys.find(key=>Object.hasOwn(variants,key)&&typeof variants[key]==="string"&&hasVisible(variants[key]));
  return {text:source?variants[source]:main||"",source};
}
function readComposerVariants(){
  const variants={...(editId?posts.find(p=>p.id===editId)?.variants:{})};
  for(const [platform,field] of Object.entries(VARIANT_FIELDS)){
    const value=preserveText(document.getElementById(field).value);
    if(hasVisible(value))variants[platform]=value;
    else delete variants[platform];
  }
  const box=document.getElementById("p-variants-extra");
  if(box){
    box.querySelectorAll("textarea[data-variant-platform]").forEach(el=>{
      const plat=el.dataset.variantPlatform;
      if(!Object.hasOwn(LIMITS,plat))return;
      const value=preserveText(el.value);
      if(hasVisible(value))variants[plat]=value;
      else delete variants[plat];
    });
  }
  return variants;
}
const effectiveVariant=p=>captionChoice(p?.platform,p?.text,p?.variants).text; /* Cycle 32 (797) */ /* Cycle 21 (560) */
/* Cycle 19 (518): post ka waqt us ke timezone mein hai, tartib/overdue
   asal waqt par hai, sirf date/time wali string par nahi */
/* Cycle 22 (575): shared clock rules flag ambiguous or skipped local times. */
const wallClock=p=>p?.date?globalThis.OmniPostClock?.classify(p.date,p.time||"09:00",p.timezone||"Asia/Karachi"):null;
const clockProblem=p=>p?.date?(globalThis.OmniPostClock?.problem(p.date,p.time||"09:00",p.timezone||"Asia/Karachi")??"Reload the app before scheduling this post."):"";
const postDueMs=p=>{const result=wallClock(p);return result?.kind==="exact"?result.instants[0]:Infinity;};
const scheduleLabel=p=>{
  if(!p.date)return "No date";
  const tz=p.timezone||"Asia/Karachi",clock=wallClock(p);
  const minutes=clock?.offsetMinutes;
  const offset=Number.isInteger(minutes)?` (UTC${minutes>=0?"+":"−"}${String(Math.floor(Math.abs(minutes)/60)).padStart(2,"0")}:${String(Math.abs(minutes)%60).padStart(2,"0")})`:"";
  return (p.time||"09:00 default")+" · "+tz+offset;
};
const linkLikeAccount=v=>typeof v==="string"&&(/:\/\//.test(v)||/\.(com|net|org|io|social)\//i.test(v)||/^@?www\./i.test(v.trim())); /* Cycle 19 (520) + Cycle 36 (887): www. wala domain handle nahi hai */
/* Cycle 26 (672): '?', '#' ya beech wala '/' handle nahi hai.
   Reddit wala 'u/naam' asal shakl hai, wo chalta hai. */
/* Cycle 37 (896/901): colon aur ajeeb punctuation wala handle asal
   nahi hai, backend jaisa rule hai. Space wala page naam
   (Candy & Co, Asad's Page, 100% Deals) chalta hai. */
const badHandleShape=v=>{if(typeof v!=="string"||v.trim()==="")return false;const s=v.trim();
  if(/[?#\\:<>{}|`"]/.test(s))return true;
  if(s.includes("/")&&!/^u\/[^/]+$/i.test(s))return true;
  if((s.replace(/^@+/,"").match(/@/g)||[]).length>1)return true;
  return !/\s/.test(s)&&/[;&=%()\[\]*!~^,]/.test(s);};
/* Cycle 40 (957): @@handle aik @ hai, profile link se handle nikalta hai */
const normHandle40=v=>{const s=String(v||"").trim();const m=/^(?:https?:\/\/)?(?:www\.)?(?:instagram\.com|facebook\.com|fb\.com|linkedin\.com|youtube\.com|tiktok\.com|x\.com|twitter\.com|threads\.net|pinterest\.com|snapchat\.com|telegram\.org|t\.me|discord\.com|tumblr\.com)\/(?:in\/|company\/|channel\/|c\/)?@?([A-Za-z0-9._-]{1,60})\/?(?:[?#].*)?$/i.exec(s)||/^(?:https?:\/\/)?(?:www\.)?reddit\.com\/(u\/[A-Za-z0-9_-]{1,60})\/?(?:[?#].*)?$/i.exec(s)||/^(?:https?:\/\/)?(?:www\.)?bsky\.app\/profile\/@?([A-Za-z0-9._-]{1,60})\/?(?:[?#].*)?$/i.exec(s);if(m)return m[1].startsWith("u/")?m[1]:"@"+m[1];return s.replace(/^@{2,}(?=\S)/,"@");};
/* Cycle 26 (682): search mein Ä ki dono shaklain aik hain */
const normSearch=v=>String(v??"").normalize("NFC").toLowerCase();
const daysSince=ds=>validDate(ds)?Math.round((Date.parse(karachiDate()+"T00:00:00Z")-Date.parse(ds+"T00:00:00Z"))/86400000):0; /* Cycle 21 (562) */ /* Cycle 16 (435): DST wala 23 ghantay ka din bhi aik din hai */
function outreachDueDate(o){
  if((backend.token&&outreachBlockToken!==backend.token)||isOutreachBlocked(o.brand))return "";
  const sent=o.statusDates?.sent||o.date;
  const first=o.statusDates?.followup||o.statusDate||o.date;
  if(o.status==="sent"&&validDate(sent))return addDaysISO(sent,3)||"";
  if(o.status==="followup"&&validDate(first))return addDaysISO(first,4)||"";
  return "";
}
const isDue=o=>{const due=outreachDueDate(o);return !!due&&due<=karachiDate();};
/* Cycle 8 (243): replay a fully staged journal before reading the live records. */
try{
  const marker=localStorage.getItem("sm-save-marker");
  if(marker){
    const keys=marker==="1"?STORAGE_DATA_KEYS.filter(k=>localStorage.getItem(k+"-tmp")!==null):JSON.parse(marker);
    if(!Array.isArray(keys)||!keys.length||keys.some(k=>!STORAGE_DATA_KEYS.includes(k)))throw new Error("Cannot recover storage journal");
    const staged=keys.map(k=>[k,localStorage.getItem(k+"-tmp")]);
    for(const [,raw] of staged){if(raw===null)throw new Error("Missing storage journal entry");JSON.parse(raw);}
    for(const [key,raw] of staged)localStorage.setItem(key,raw);
    localStorage.removeItem("sm-save-marker");
    for(const key of keys)try{localStorage.removeItem(key+"-tmp");}catch{}
    storageRecovered=true;
  }
}catch{
  try{storageRecoveryPending=!!localStorage.getItem("sm-save-marker");}catch{storageReadBlocked=true;}
}
let notes=store.get("sm-notes",{},raw=>{browserAccountNotesBase=raw;}),posts=store.get("sm-posts",[]),stats=store.get(ANALYTICS_STORE_KEY,[],raw=>{analyticsStorageBase=raw;}),outreach=store.get("sm-outreach",[]),connected=store.get("sm-connected",{}),bio=store.get("sm-bio",[]),inbox=store.get(INBOX_STORE_KEY,[],raw=>{inboxStorageBase=raw;});
let editId=null,toastTimer=null,preEditDraft=null,editBaseline=null,csvEditBase=null;
let draftSaveFault=false,draftSavedAt=0,draftMediaNeedsReattach=false,draftMediaRestorePending=true;
let personalDestinationChosen=false;
let localMediaName="",mediaRevision=0,checkingMediaRevision=-1,composerTeamVideo=null;
/* Employees: team ki list is browser mein rehti hai, backend ki zarurat nahi.
   Post kis employee ko di gayi, wo alag nakshe (post id -> employee id) mein
   hai, taake post ki apni shakl aur server sync na badle. */
const EMP_ROLES={editor:"Editor",admin:"Admin",viewer:"Viewer"};
const EMP_LIMIT=100;
/* WhatsApp number: sirf ginti, mulk ke code ke saath (maslan 923001234567) */
function cleanPhone(v){const d=String(v||"").replace(/\D/g,"").replace(/^00/,"");return d.length>=8&&d.length<=15?d:"";}
function sanitizeEmployees(v){
  const seen=new Set();
  return (Array.isArray(v)?v:[]).filter(e=>e&&typeof e==="object"&&typeof e.name==="string"&&e.name.trim()&&Number.isFinite(+e.id)&&!seen.has(+e.id)&&seen.add(+e.id))
    .slice(0,EMP_LIMIT).map(e=>({id:+e.id,name:e.name.trim().slice(0,80),
      job:typeof e.job==="string"?e.job.trim().slice(0,80):"",
      email:typeof e.email==="string"?e.email.trim().slice(0,120):"",
      phone:cleanPhone(e.phone),
      role:Object.hasOwn(EMP_ROLES,e.role)?e.role:"editor",
      added:typeof e.added==="string"?e.added.slice(0,10):""}));
}
let employees=sanitizeEmployees(store.get("sm-employees",[]));
let assignees=(()=>{const v=store.get("sm-assign",{});return v&&typeof v==="object"&&!Array.isArray(v)?v:{};})();
const selectedPosts=new Set();

const esc=s=>String(s??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");
const escArg=s=>esc(JSON.stringify(String(s??"")).slice(1,-1));
const safeUrl=u=>{try{let raw=String(u||"").trim();const md40=/^\[[^\]]*\]\(([^\s)]+)\)$/.exec(raw)||/^<([^\s>]+)>$/.exec(raw)||/^["']([^\s"']+)["']$/.exec(raw);if(md40)raw=md40[1]; /* Cycle 40 (964) */const bare=raw.startsWith("//")?"https:"+raw:(! /^[A-Za-z][A-Za-z0-9+.-]*:(?!\d+(?:[/?#]|$))/.test(raw)&&/^(?:[A-Za-z0-9-]+\.)+(?:[A-Za-z]{2,}|xn--[A-Za-z0-9-]{2,})(?::\d+)?(?:[/?#].*)?$/.test(raw)?"https://"+raw:raw);const x=new URL(bare);return((x.protocol==="http:"||x.protocol==="https:")&&!x.username&&!x.password&&!raw.includes("\\"))?x.href:""}catch(e){return""}}; /* Cycle 38 (923) + Cycle 39 (942): //example.com/x, example.com:8080/x */ /* Cycle 12 (333): password wala link nahi chalta */
const safeBioUrl=u=>{const raw=String(u||"").trim();const mail39=/^mailto:([^\s@]+@[^\s@]+\.[A-Za-z]{2,})$/i.exec(raw)||/^([^\s@]+@[^\s@]+\.[A-Za-z]{2,})$/.exec(raw);if(mail39)return"mailto:"+mail39[1].toLowerCase();const tel39=/^tel:(\+?[0-9][0-9\s-]{5,18}[0-9])$/i.exec(raw)||/^(\+[0-9][0-9\s-]{5,18}[0-9])$/.exec(raw);if(tel39)return"tel:"+tel39[1].replace(/[\s-]/g,"");return safeUrl(raw);}; /* Cycle 39 (943): bio mein email/phone bhi asal rabta hai */
/* Cycle 15 (405): phone wali photo reload par nahi urti.
   Cycle 23 (617): phone wali photo/video asal base64 shakl aur had
   mein ho, warna save ke baad reload par chup chaap ur jati thi */
const LOCAL_MEDIA_EXTENSIONS=Object.freeze({
  "image/png":"png","image/jpeg":"jpg","image/gif":"gif","image/webp":"webp","image/avif":"avif","image/bmp":"bmp",
  "video/mp4":"mp4","video/webm":"webm","video/ogg":"ogv","video/quicktime":"mov","video/x-m4v":"m4v"
});
const dataMediaOk=v=>{if(typeof v!=="string"||v.length>2100000)return false;const m=/^data:(image|video)\/[a-z0-9.+-]+;base64,([A-Za-z0-9+/]+={0,2})$/i.exec(v.trim());if(!m)return false;const b=m[2];return b.length%4!==1&&(!b.includes("=")||b.length%4===0);}; /* Cycle 28 (727): adhoori base64 photo nahi hai */
/* Cycle 13 (346): local id uid() se banti hai jo 1 arab se bari
   hoti hai. Pehle numId usay 0 kar deta tha, is liye har local post/
   brand/message ke Edit/Copy/Delete/Status button 0 id par jatay
   thay aur kaam hi nahi karte thay. Local id safe integer tak
   chalti hai, server wali id ki had alag (serverId) hai.
   Cycle 12 (340) wali sakhti waisi hai: true/"0x1"/-5/1.5 nahi. */
const numId=v=>{const n=typeof v==="number"?v:(typeof v==="string"&&/^\d+$/.test(v.trim())?Number(v):NaN);return Number.isSafeInteger(n)&&n>=0?n:0};
const serverId=v=>{const n=numId(v);return n>=1&&n<=1000000000?n:0};
/* Cycle 25 (657): control/bidi-override harf sanitize par nikal
   jatay hain, warna pehchan ulti dikhti thi. ZWNJ/ZWJ mehfooz hain. */
const _clean=s=>String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u061C\u200B\u200E\u200F\u202A-\u202E\u2060\u2066-\u2069\u206A-\u206F\uFEFF\uFFF0-\uFFF8\u{E0000}-\u{E007F}]/gu,"").replace(/\r\n?/g,"\n");
const hasBadChars=s=>/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u061C\u200B\u200E\u200F\u202A-\u202E\u2060\u2066-\u2069\u206A-\u206F\uFEFF\uFFF0-\uFFF8\u{E0000}-\u{E007F}]/u.test(String(s||"")); /* Cycle 28 (724) */
const invisibleHandle=v=>{const t=String(v||"").trim();return t!==""&&!hasVisible(t.replace(/^@+/,""));}; /* Cycle 31 (773): @ ke peeche sirf ZWJ handle nahi hai */
const sameAccount=(a,b)=>String(a||"").trim().replace(/^@+/,"").normalize("NFC").toLowerCase()===String(b||"").trim().replace(/^@+/,"").normalize("NFC").toLowerCase(); /* Cycle 30 (756) */
const _str=(v,n)=>sliceChars(_clean(typeof v==="string"?v:(typeof v==="number"&&Number.isFinite(v)?String(v):"")),n||500); /* Cycle 17 (467) + Cycle 18 (488): object/bool "[object Object]"/"true" caption nahi banta */
const _arr=v=>Array.isArray(v)?v:[];
/* Cycle 23 (613): import number asal number ya saaf decimal text ho.
   true/"0x10"/"1e3" chup chaap number nahi ban-tay. */
const _num=v=>{if(typeof v==="number"&&Number.isFinite(v))return v;if(typeof v!=="string")return NaN;const t=v.trim().replace(/,/g,"").replace(/\s+/g,"");const m=/^(-?\d+(?:\.\d+)?)([kKmMbB])?$/.exec(t);if(!m)return NaN;return Number(m[1])*(m[2]?{k:1000,m:1000000,b:1000000000}[m[2].toLowerCase()]:1);}; /* Cycle 39 (946): 1,000 aur 12.5k bhi asal number hain */
function dedupeIds(list){
  // Reserve the whole batch first: repairing a missing ID must not take a
  // later row's valid ID. Do not move the counter up to an arbitrary import ID.
  for(const row of list){
    const id=numId(row.id);
    if(id>uidLast)reservedLocalIds.add(id);
  }
  const seen=new Set();
  for(const row of list){
    const id=numId(row.id);
    row.id=!id||seen.has(id)?uid():id;
    seen.add(row.id);
  }
  return list;
}
const YOUTUBE_TITLE_LIMIT=100;
const PERSONAL_POST_TITLE_SCHEMA=1,PERSONAL_REPEAT_SCHEMA=1;
const YOUTUBE_TITLE_DRAFT_CAP=2048;
function youtubeTitleApplies(platform,type){
  return platform==="YouTube"&&(type==="video"||type==="reel");
}
function youtubeTitleIssue(title){
  if(title==="")return "";
  if(typeof title!=="string"||!hasVisible(title))return "Enter a visible title, or leave it blank.";
  if(hasBadChars(title)||/[\u0000-\u001f<>\p{Cs}]/u.test(title))
    return "Use one line of text without angle brackets or hidden control characters.";
  let count=0;
  for(const cp of title)if(++count>YOUTUBE_TITLE_LIMIT)return "Use at most 100 characters for the YouTube title.";
  return "";
}
function draftYoutubeTitle(value){
  return typeof value==="string"&&value.length<=YOUTUBE_TITLE_DRAFT_CAP&&!/[\r\n\p{Cs}]/u.test(value)?value:"";
}
function youtubeTitleFields(post,type=post.post_type){
  return post.youtube_title&&!youtubeTitleIssue(post.youtube_title)&&youtubeTitleApplies(resolvePlatform(post.platform),type)
    ?{youtube_title:post.youtube_title}:{};
}
// Preserve local carousel order and storage references without trusting raw URLs or fields.
function localCarouselState(post){
  if(serverId(post.workspace_id)||serverId(post.server_id)||!Array.isArray(post.media_items))return {};
  const items=post.media_items.slice(0,10).flatMap((slide,i)=>{
    if(!slide||typeof slide.src!=="string")return [];
    const raw=slide.src.trim();
    const src=dataMediaOk(raw)?raw:safeUrl(raw);
    if(!src||(!src.startsWith("data:")&&src.length>2100))return [];
    const validId=value=>typeof value==="string"&&/^[a-z0-9_-]{1,110}$/i.test(value);
    const item={id:validId(slide.id)?slide.id:"slide-"+(i+1),name:_str(slide.name,240).trim()||"Slide "+(i+1),
      src,kind:["image","video","link"].includes(slide.kind)?slide.kind:"link"};
    if(validId(slide.assetId))item.assetId=slide.assetId;
    if(typeof slide.mime==="string"&&/^(?:image|video)\/[a-z0-9.+-]{1,60}$/i.test(slide.mime))item.mime=slide.mime;
    if(item.assetId&&["idb","opfs"].includes(slide.storage))item.storage=slide.storage;
    for(const key of ["size","width","height","duration"]){
      if(typeof slide[key]==="number"&&Number.isFinite(slide[key])&&slide[key]>0&&slide[key]<=100*1024*1024)item[key]=slide[key];
    }
    return [item];
  });
  return items.length?{media_items:items}:{};
}
function invalidRepeatLimit(post){
  const end=post?.recycle_until;
  return end!=null&&end!==""&&(typeof end!=="string"||!validDate(end)||!normRecycle39(post.recycle));
}
function repeatFields(post){
  if(invalidRepeatLimit(post))return {recycle:0};
  const recycle=normRecycle39(post.recycle);
  return {recycle,...(recycle&&post.recycle_until?{recycle_until:post.recycle_until}:{})};
}
const REPEAT_LIMIT_MESSAGE="The next date is after the repeat limit. No draft was created.";
function nextRepeatDraft(source,days=source.recycle){
  const date=addDaysISO(todayInTz(source.timezone),+days);
  return {date,ended:invalidRepeatLimit(source)||!!(date&&source.recycle_until&&date>source.recycle_until)};
}
function primaryMediaAlt(row){
  const first=Array.isArray(row?.alt_texts)?row.alt_texts[0]:"";
  return typeof first==="string"&&hasVisible(first)?_clean(first).trim().slice(0,1000):"";
}
function composerPrimaryAltFields(){
  const primary=primaryMediaAlt({alt_texts:[document.getElementById("cr-main-alt-text")?.value]});
  return primary?{alt_texts:[primary]}:{};
}
function clearComposerPrimaryAlt(){
  const field=document.getElementById("cr-main-alt-text");if(field)field.value="";
}
function sanitizeRichPostFields(x){
  if(!x||typeof x!=="object")return {};
  const out={};
  const parseArr=v=>{if(Array.isArray(v))return v;if(typeof v==="string"){try{const p=JSON.parse(v);return Array.isArray(p)?p:[];}catch{return [];}}return [];};
  const rawThread=parseArr(x.thread_items).slice(0,25).map(it=>{
    if(typeof it==="string"){const t=_clean(it).slice(0,70000);return hasVisible(t)?{text:t}:null;}
    if(!it||typeof it!=="object")return null;
    const t=typeof it.text==="string"?_clean(it.text).slice(0,70000):"";
    const m=typeof it.media==="string"?safeUrl(it.media):"";
    const a=typeof it.alt_text==="string"?_clean(it.alt_text).slice(0,1000):"";
    return (hasVisible(t)||m)?{text:t,...(m?{media:m}:{}),...(a?{alt_text:a}:{})}:null;
  }).filter(Boolean);
  if(rawThread.length)out.thread_items=rawThread;
  let rawAlt=x.alt_texts;
  if(typeof rawAlt==="string"){try{rawAlt=JSON.parse(rawAlt);}catch{rawAlt=null;}}
  if(Array.isArray(rawAlt)){
    const cleanAlt=rawAlt.slice(0,26).map(v=>typeof v==="string"?_clean(v).slice(0,1000):"");
    if(cleanAlt.some(Boolean))out.alt_texts=cleanAlt;
  }else if(rawAlt&&typeof rawAlt==="object"){
    const cleanObj={};
    for(const [k,v] of Object.entries(rawAlt).slice(0,26)){
      if(k==="__proto__"||k==="constructor"||k==="prototype")continue;
      if(typeof v==="string"&&_clean(v))cleanObj[String(k).slice(0,64)]=_clean(v).slice(0,1000);
    }
    if(Object.keys(cleanObj).length)out.alt_texts=cleanObj;
  }
  const gid=typeof x.post_group_id==="string"?_clean(x.post_group_id).trim().slice(0,80):"";
  if(gid)out.post_group_id=gid;
  const sigId=x.signature_id!=null&&x.signature_id!==""?String(x.signature_id).trim().slice(0,80):"";
  if(sigId&&!hasBadChars(sigId))out.signature_id=sigId;
  const custId=x.customer_id!=null&&x.customer_id!==""?String(x.customer_id).trim().slice(0,80):"";
  if(custId&&!hasBadChars(custId))out.customer_id=custId;
  const rep=Math.trunc(Number(x.repeat_every_days));
  if(Number.isFinite(rep)&&rep>=1&&rep<=30)out.repeat_every_days=rep;
  const delay=Math.trunc(Number(x.thread_delay_minutes));
  if(Number.isFinite(delay)&&delay>0&&delay<=120)out.thread_delay_minutes=delay;
  const rawTags=parseArr(x.tag_ids).map(t=>String(t||"").trim().slice(0,80)).filter(t=>t&&!hasBadChars(t));
  if(rawTags.length)out.tag_ids=[...new Set(rawTags)].slice(0,25);
  return out;
}
function sanitizePosts(v){const rows=dedupeIds(_arr(v).slice(0,50000) /* Cycle 34 (842): pehle valid 5,000, kharab rows asal ko nahi kaat-tin */.filter(x=>x&&typeof x==="object"&&resolvePlatform(x.platform)&&hasVisible(_str(x.text,70000))) /* Cycle 30 (753) */.map(x=>{const pm=window.OmniChannelConnect?.sanitizePlatformMeta?.(x.platform_meta);const cm=x.creation_method?window.OmniChannelConnect?.normalizeCreationMethod?.(x.creation_method):"";return {...localCarouselState(x),...(serverId(x.workspace_id)&&serverId(x.server_id)&&validTeamVideoId(x.team_video_asset_id)?{team_video_asset_id:x.team_video_asset_id}:{}),...youtubeTitleFields(x,normEnum38(x.post_type,["video","reel"],"")),...(pm&&Object.keys(pm).length?{platform_meta:pm}:{}),...(cm&&cm!=="ui"?{creation_method:cm}:{}),...sanitizeRichPostFields(x),id:numId(x.id),platform:resolvePlatform(x.platform), /* Cycle 19 (520): anjaan platform Instagram nahi banta, khali post nahi rehti */text:_str(x.text,70000),comment:hasVisible(_str(x.comment,5000))?_str(x.comment,5000):"" /* Cycle 31 (773) */,media:dataMediaOk(x.media)?x.media.trim():(safeUrl(x.media).length<=500?safeUrl(x.media):"") /* Cycle 22 (573): 500 se lamba link sync gira deta tha */,date:normDate39(x.date) /* Cycle 15 (405) + Cycle 39 (937) */,time:normTime(x.time),status:normEnum38(x.status,Object.keys(STATUS_LABEL),"draft") /* Cycle 38 (922/931) */ /* Cycle 25 (654) */,...repeatFields(x),order:Number.isFinite(_num(x.order??x.sort_order))?Math.min(100000000,Math.max(0,Math.round(_num(x.order??x.sort_order)))):0 /* Cycle 23 (613) */,account:(linkLikeAccount(_str(x.account,120))||badHandleShape(_str(x.account,120))||/^@+$/.test(normHandle40(_str(x.account,120)) /* Cycle 40 (957) */)||invisibleHandle(_str(x.account,120)))?"":normHandle40(_str(x.account,120)) /* Cycle 40 (957) */ /* Cycle 32 (808) */ /* Cycle 25 (667) + Cycle 26 (672) + Cycle 31 (773) */, /* Cycle 19 (520) */workspace_id:serverId(x.workspace_id)||null,assignee_member_id:serverId(x.assignee_member_id)||null,workspace_name:_str(x.workspace_name,120).trim() /* Cycle 32 (808) */,server_id:serverId(x.server_id)||null,author_id:serverId(x.author_id)||null,user_id:serverId(x.user_id)||null,post_type:normEnum38(x.post_type,["post","reel","story","carousel","video","text"],"post"),timezone:normTz38(x.timezone) /* Cycle 38 (920/931) */, /* Cycle 15 (399) */result_reach:Math.min(1000000000000,Math.max(0,Math.floor(_num(x.result_reach)||0))),result_saves:Math.min(1000000000000,Math.max(0,Math.floor(_num(x.result_saves)||0))),result_clicks:Math.min(1000000000000,Math.max(0,Math.floor(_num(x.result_clicks)||0))),history:(()=>{let h=x.history;if(typeof h==="string"){try{h=JSON.parse(h)}catch(e){h=[]}}return Array.isArray(h)?h.slice(-30).map(e=>e&&typeof e==="object"?{...e,at:normDate39(e.at)}:e).filter(e=>e&&validDate(e.at)&&e.at<=karachiDate() /* Cycle 39 (937) */&&hasVisible(_str(e.what,120))&&typeof e.what==="string"&&e.what.length<=1920).map(e=>({at:e.at,what:_str(e.what,120)})) /* Cycle 33 (821) */:[] /* Cycle 25 (668) + Cycle 30 (763) */})(),variants:(()=>{let v=x.variants;if(typeof v==="string"){try{v=JSON.parse(v)}catch(e){v={}}}return (v&&typeof v==="object"&&!Array.isArray(v))?Object.fromEntries(Object.entries(v).map(([k,val])=>[resolvePlatform(k),val]).filter(([k],i,arr)=>k&&Object.hasOwn(LIMITS,k)&&arr.findIndex(x=>x[0]===k)===i) /* Cycle 25 (654) + Cycle 39 (953): ig wali variant key bhi asal platform hai, pehli jeet-ti hai */.slice(0,PLATFORM_DEFS.length).map(([k,val])=>[k,(typeof val==="string"&&val.length<=LIMITS[k]*16&&hasVisible(_clean(val)))?(k===X_PLATFORM?_clean(val):sliceChars(_clean(val),LIMITS[k])):""]) /* Cycle 33 (821) */ /* Cycle 31 (773): na-dikhne wali variant saaf */ /* Cycle 27 (703): variant mein control/bidi nahi rehta, warna sync girta tha */ /* Cycle 18 (480) */) /* Cycle 15 (404): Facebook wali lambi variant 3000 par nahi kat-ti */:{}})() /* Cycle 12 (340): string wali history/variants bhi utni hi saaf hoti hai jitni object wali */};}));
  /* Cycle 13 (369): wahi server_id do posts par ho to doosri ka
     server link toot jata hai, warna share/edit ghalat post par jata tha */
  const seenServer=new Set();rows.forEach(x=>{if(x.server_id){if(seenServer.has(x.server_id))x.server_id=null;else seenServer.add(x.server_id);}});
  /* Cycle 27 (692): mustaqbil ki date/time wali posted post import
     par draft rehti hai, warna sync server par girta tha aur
     post waqt se pehle posted dikhti thi. */
  rows.forEach(x=>{if(x.status==="posted"&&x.date&&(x.date>todayInTz(x.timezone)||(x.time&&!clockProblem(x)&&postDueMs(x)>Date.now())))x.status="draft";});
  /* Cycle 31 (773): ready baghair date ya limit se lambi ready/posted
     import par draft rehti hai, warna poora sync server par girta tha.
     Asal shakl variant ho to wahi gini jati hai. */
  rows.forEach(x=>{
    if(!["ready","posted"].includes(x.status))return;
    const eff=effectiveVariant(x);
    if((x.status==="ready"&&!x.date)||(x.platform!==X_PLATFORM||x.status==="ready"&&globalThis.OmniXText)&&captionLength(x.platform,eff)>(LIMITS[x.platform]||70000)
      ||charCount(x.comment||"")>Math.min(5000,LIMITS[x.platform]||5000))x.status="draft";
  });
  return rows.slice(0,5000); /* Cycle 34 (842) */}
function normBrand(v){
  let b=normHandle40(String(v??"").trim()); /* Cycle 40 (957): har maloom platform ka profile link */
  /* Cycle 23 (613): handle sirf asal Instagram host se nikalta hai,
     kisi aur site ke raste mein instagram.com likha ho to nahi */
  try{const u=new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(b)?b:"https://"+b);
    if(["instagram.com","www.instagram.com","m.instagram.com"].includes(u.hostname.toLowerCase())){
      const seg=(u.pathname.split("/").filter(Boolean)[0]||"").replace(/^@+/,"");
      /* Cycle 30 (755): post/reel/explore wala link brand nahi hai,
         @handle wala link asal handle hai */
      if(["p","reel","reels","stories","explore","accounts","direct","tv","about","developer"].includes(seg.toLowerCase()))return"";
      if(seg&&/^[A-Za-z0-9._]+$/.test(seg))b=seg;else return"";
    }else if(/:\/\//.test(b)||/^@?www\./i.test(b)||(b.includes("/")&&(!/\s/.test(b)||/\.(com|net|org|io|social)\//i.test(b))))return ""; /* Cycle 34 (841) + Cycle 36 (879): www. wala domain brand nahi hai */
  }catch(e){}
  b=b.replace(/^@+/,"").replace(/\/+$/,"").trim();
  if(!b||!hasVisible(b))return""; /* Cycle 30 (753) */
  /* Cycle 36 (879): lamba handle/naam chup chaap kat kar doosra
     account nahi banta, had se bara saaf rukta hai */
  if(!/\s/.test(b)){const h=b.toLowerCase();return charCount(h)<=60?"@"+h:"";} /* Cycle 21 (559) */
  const nm=b.replace(/\s+/g," ");return charCount(nm)<=120?nm:"";
}
function sanitizeOutreach(v){const rows=dedupeIds(_arr(v).slice(0,50000) /* Cycle 34 (842) */.filter(x=>x&&typeof x==="object").map(x=>{
  const status=normEnum38(x.status,OUT_ORDER,"sent"); /* Cycle 38 (931) */
  // Cycle 18 (489): mustaqbil ki outreach tareekh sync gira deti thi
  const date=normDate39(x.date)&&normDate39(x.date)<=karachiDate()?normDate39(x.date):karachiDate(); /* Cycle 21 (562) + Cycle 39 (937) */
  let rawDates=(x.statusDates&&typeof x.statusDates==="object"&&!Array.isArray(x.statusDates))?x.statusDates:(x.status_dates&&typeof x.status_dates==="object"?x.status_dates:{});
  if(typeof x.status_dates==="string"){try{const parsed=JSON.parse(x.status_dates);if(parsed&&typeof parsed==="object"&&!Array.isArray(parsed))rawDates=parsed;}catch(e){}}
  const statusDates={};Object.entries(rawDates||{}).forEach(([rk,rv])=>{const k=String(rk).trim().toLowerCase().replace(/[\s_-]+/g,"");const dv=normDate39(rv);if(OUT_ORDER.includes(k)&&!statusDates[k]&&dv&&dv<=karachiDate())statusDates[k]=dv;}); /* Cycle 38 (931) + Cycle 39 (937/939) */ /* Cycle 18 (489) */
  if(!statusDates.sent)statusDates.sent=date;
  if(!statusDates[status]){const sd39=normDate39(x.statusDate||x.status_date);statusDates[status]=sd39&&sd39<=karachiDate()?sd39:date;} /* Cycle 18 (489) + Cycle 39 (937) */
  /* Cycle 26 (673): follow-up DM se pehle nahi hota, ulti
     tareekh DM wali tareekh par aa jati hai */
  ["followup","followup2","replied","closed"].forEach(k=>{if(statusDates[k]&&statusDates[k]<statusDates.sent)statusDates[k]=statusDates.sent;});
  if(statusDates.followup&&statusDates.followup2&&statusDates.followup2<statusDates.followup)statusDates.followup2=statusDates.followup;
  /* Cycle 27 (707): jawab/band follow-up se pehle nahi, band jawab se pehle nahi */
  const lastFu=statusDates.followup2||statusDates.followup||statusDates.sent;
  if(statusDates.replied&&statusDates.replied<lastFu)statusDates.replied=lastFu;
  if(statusDates.closed&&statusDates.closed<lastFu)statusDates.closed=lastFu;
  if(statusDates.replied&&statusDates.closed&&statusDates.closed<statusDates.replied)statusDates.closed=statusDates.replied;
  /* Cycle 31 (776): from khali/kharab ho to @pixel_2tech khud nahi
     lagta, ghalat account ke naam DM nahi jata. Khali sach hai. */
  const fromRaw=_str(x.from||x.from_account||"",60).trim();
  const fromClean=(!fromRaw||invisibleHandle(fromRaw))?""
    :(linkLikeAccount(fromRaw)||badHandleShape(fromRaw))
      ?(normBrand(fromRaw)&&!badHandleShape(normBrand(fromRaw))&&!invisibleHandle(normBrand(fromRaw))?normBrand(fromRaw):"")
      :fromRaw;
  return{id:numId(x.id),brand:normBrand(x.brand),from:fromClean,date:statusDates.sent, /* Cycle 19 (521) */status:status,statusDate:statusDates[status],statusDates:statusDates,note:_str(x.note,1000),website_issue:_str(x.website_issue,1000),reply:_str(x.reply,1000),next_action:_str(x.next_action,500)};
}).filter(x=>x.brand&&!(x.brand.startsWith("@")&&badHandleShape(x.brand)))); /* Cycle 26 (687) */
  /* Cycle 13 (369): duplicate brand import mein reh jaye to poora
     sync ruk jata tha, pehla record rehta hai */
  const seenBrand=new Set();return rows.filter(x=>{const k=x.brand.normalize("NFC").toLowerCase(); /* Cycle 25 (663) */
    if(seenBrand.has(k))return false;seenBrand.add(k);return true;}).slice(0,5000); /* Cycle 34 (842) */}
function sanitizeStats(v){
  // Cycle 6 (212): aik platform+tareekh+account ka aik hi record, aakhri jeet-ta hai
  const byKey=new Map();
  _arr(v).slice(0,50000) /* Cycle 34 (842) */.filter(x=>x&&typeof x==="object").forEach(x=>{
    // Cycle 10 (287): mustaqbil ka ya be-had bara record yahan bhi
    // nahi rukta, warna latest ban kar chart aur sync dono kharab hotay thay
    /* Cycle 13 (354): ghalat platform Instagram aur ghalat date aaj
       ban jati thi, jhoota record chart mein aa jata tha. Ab drop hai. */
    if(!resolvePlatform(x.platform)||!normDate39(x.date)||normDate39(x.date)>todayInTz("Asia/Karachi"))return; /* Cycle 18 (489) + Cycle 39 (937) */
    /* Cycle 29 (736): number hi na ho to record 0 ban kar latest
       nahi banta; asal 0 likha ho to wo record rehta hai. */
    /* Cycle 31 (774): number ki jagah true/"abc" ho to wo 0 ban kar
       latest nahi banta; kam az kam aik asal number lazmi hai. */
    if(!["followers","reach","engagement","posts_count","posts"].some(k=>Number.isFinite(_num(x[k]))))return;
    const cap=(n,max)=>Number.isFinite(_num(n))?Math.min(max,Math.max(0,Math.floor(_num(n)))):null; /* Cycle 23 (613) */
    const row={date:normDate39(x.date),platform:resolvePlatform(x.platform) /* Cycle 39 (937) */,account:(linkLikeAccount(_str(x.account,120))||badHandleShape(_str(x.account,120))||/^@+$/.test(normHandle40(_str(x.account,120)) /* Cycle 40 (957) */)||invisibleHandle(_str(x.account,120)))?"":normHandle40(_str(x.account,120)) /* Cycle 40 (957) */ /* Cycle 32 (808) */ /* Cycle 25 (667) + Cycle 26 (672) + Cycle 31 (773) */, /* Cycle 19 (520) */followers:cap(x.followers,1000000000000)??0,reach:cap(x.reach,1000000000000),engagement:cap(x.engagement,1000000000000),posts_count:cap(x.posts_count??x.posts,1000000000),source:normEnum38(x.source,["manual","mcp","bulkpublish","upload-post","postfast","api"],"manual") /* Cycle 38 (931) + Cycle 39 (939) */};
    byKey.set(row.platform+"|"+row.date+"|"+row.account.trim().replace(/^@+/,"") /* Cycle 32 (808) */.normalize("NFC").toLowerCase(),row); /* Cycle 25 (663) */}); /* Cycle 14 (380) */
  return [...byKey.values()].slice(0,5000); /* Cycle 34 (842) */}
const INBOX_LABEL={new:"New",read:"Read",replied:"Reply recorded",closed:"Closed"};
const INBOX_TYPES={unknown:"Unspecified",dm:"DM",comment:"Comment"};
function sanitizeInbox(v){return dedupeIds(_arr(v).slice(0,50000) /* Cycle 34 (842) */.filter(x=>x&&typeof x==="object"&&hasVisible(_str(x.message,5000))) /* Cycle 30 (753) */.map(x=>({id:numId(x.id),server_id:serverId(x.server_id)||null,server_scope:_str(x.server_scope,560),
  message_type:normEnum38(x.message_type,Object.keys(INBOX_TYPES),"unknown"),reply_confirmed:x.reply_confirmed===true||x.reply_confirmed===1,platform:resolvePlatform(x.platform)||"",account:(linkLikeAccount(_str(x.account,120))||badHandleShape(_str(x.account,120))||/^@+$/.test(normHandle40(_str(x.account,120)) /* Cycle 40 (957) */)||invisibleHandle(_str(x.account,120)))?"":normHandle40(_str(x.account,120)) /* Cycle 40 (957) */ /* Cycle 32 (808) */ /* Cycle 25 (667) + Cycle 26 (672) + Cycle 31 (773) */,sender: /* Cycle 19 (520) + Cycle 26 (687) + Cycle 27 (706): link ya sirf @ wala sender naam nahi hai */(linkLikeAccount(_str(x.sender,120))||/^@+$/.test(_str(x.sender,120).trim())||invisibleHandle(_str(x.sender,120))||(_str(x.sender,120).trim().startsWith("@")&&badHandleShape(_str(x.sender,120))))?"":_str(x.sender,120).trim() /* Cycle 32 (808) */ /* Cycle 31 (773) */,message:_str(x.message,5000),reply:_str(x.reply,5000),status:normEnum38(x.status,Object.keys(INBOX_LABEL),"new") /* Cycle 38 (931) */ /* Cycle 25 (654) */,received_at:normDate39(x.received_at)&&normDate39(x.received_at)<=karachiDate()?normDate39(x.received_at):karachiDate() /* Cycle 39 (937) */ /* Cycle 21 (562) */ /* Cycle 18 (489/494) */})).slice(0,5000)); /* Cycle 34 (842) */}
function sanitizeBio(v){const seenBio=new Set();return _arr(v).slice(0,50000) /* Cycle 34 (842) */ /* Cycle 16 (433) */.filter(x=>x&&typeof x==="object"&&safeBioUrl(x.url)&&safeBioUrl(x.url).length<=500&&hasVisible(_str(x.name,120))) /* Cycle 39 (943) */ /* Cycle 22 (573) + Cycle 30 (753) */ /* Cycle 17 (454): khali naam wala link sync nahi girata */.map((x,i)=>({name:_str(x.name,120).trim() /* Cycle 32 (808) */,url:safeBioUrl(x.url),sort:Number.isFinite(_num(x.sort))?Math.min(100000,Math.max(0,Math.round(_num(x.sort)))):i /* Cycle 23 (613) */})).sort((a,b)=>a.sort-b.sort)
  /* Cycle 27 (704): duplicate link import par pehla rehta hai,
     warna poora sync duplicate par girta tha. Path case asal hai,
     sirf host chhota hota hai. Sort dobara 0 se lagta hai. */
  .filter(b=>{let k=b.url;try{const u=new URL(b.url);k=u.protocol+"//"+u.host+u.pathname.replace(/\/$/,"")+u.search+u.hash;}catch(e){}
    if(seenBio.has(k))return false;seenBio.add(k);return true;})
  .slice(0,5000) /* Cycle 34 (842) */.map((b,i)=>({name:b.name,url:b.url,sort:i}));} /* Cycle 13 (354): sort had se bahar ho to sync nahi girta */
function sanitizeNotes(v){const out=Object.create(null); /* Cycle 24 (642): __proto__ wali key bhi asal note rehti hai */if(v&&typeof v==="object"&&!Array.isArray(v))Object.keys(v).slice(0,5000).forEach(k=>{/* Cycle 34 (842): pehli 50 valid keys, kharab key asal ko nahi kaat-ti */if(Object.keys(out).length<50&&charCount(k)<=500)out[k]=_str(v[k],500);});return out;}
const connKey=(platform,handle)=>platform+"|"+String(handle||"").trim().replace(/^@+/,"").normalize("NFC").toLowerCase(); /* Cycle 25 (663) */ /* Cycle 19 (520): @Pixel aur pixel aik account */
const basePlatform=name=>String(name||"").split(" — ")[0];
function defaultAccountFor(platform){
  const rows=PLATFORMS.filter(x=>basePlatform(x.name)===platform);
  if(legacyStarterDefaults&&platform==="Instagram")return "@pixel_2tech";
  if(rows.length&&!isPlaceholderHandle(rows[0].user))return rows[0].user;
  const def=legacyStarterDefaults?PLATFORM_DEFS.find(x=>x.name===platform):null;return def?def.who:"";
}
const ACCOUNT_PLACEHOLDERS={'Group lagana hai':'No group configured','Account lagana hai':'No account configured','Channel lagana hai':'No channel configured','Server lagana hai':'No server configured','Blog lagana hai':'No blog configured'};
const accountDisplayName=h=>Object.hasOwn(ACCOUNT_PLACEHOLDERS,h)?ACCOUNT_PLACEHOLDERS[h]:h;
const isPlaceholderHandle=h=>/lagana hai$/i.test(String(h||"").trim())||["Account","Channel","Group lagana hai"].includes(String(h||"").trim());
function accountsForPlatform(platform,{withFallback=true}={}){
  const out=[];
  const seenH=new Set();
  const pushH=h=>{const k=String(h||"").trim().normalize("NFC").toLowerCase().replace(/^@+/,""); /* Cycle 21 (558) + Cycle 27 (705) */
    if(h&&k&&!seenH.has(k)){seenH.add(k);out.push(h);}};
  PLATFORMS.filter(x=>basePlatform(x.name)===platform).forEach(x=>{
    if(backend.token&&(isPlaceholderHandle(x.user)||isUnconnectedStarterAccount(x)))return;
    pushH(isPlaceholderHandle(x.user)?(PLATFORM_DEFS.find(d=>d.name===platform)||{}).who:x.user);});
  if(typeof connections!=="undefined")connections.filter(c=>c.platform===platform&&c.handle).forEach(c=>pushH(c.handle));
  if(!out.length&&withFallback)pushH(defaultAccountFor(platform));
  return out;
}
function sanitizeConnected(v){
  const out={};
  if(!v||typeof v!=="object")return out;
  Object.keys(v).slice(0,5000).forEach(k=>{ /* Cycle 34 (842) */
    if(!v[k]||Object.keys(out).length>=500)return;
    /* Cycle 13 (369): anjaan platform/handle wala nishaan ginati
       phula deta tha, sirf asal platform aur had wala handle rehta hai */
    if(k.includes("|")){const [plat,...rest]=k.split("|");const handle=rest.join("|");
      const plat38=resolvePlatform(plat);if(plat38&&handle.trim()&&charCount(handle.trim())<=120&&!linkLikeAccount(handle.trim())&&!badHandleShape(handle.trim())&&!invisibleHandle(handle))out[connKey(plat38,handle)]=true;return;} /* Cycle 38 (918) */ /* Cycle 31 (775) */ /* Cycle 19 (520) + Cycle 23 (612) */
    // Purana format: sirf platform naam tha. Us platform ke default account par lagao.
    const plat=resolvePlatform(k); /* Cycle 38 (918) */
    if(plat)out[connKey(plat,defaultAccountFor(plat))]=true;
  });
  return out;
}
const hostedPlanner=!!document.querySelector('meta[name="omni-hosted"]');
let backend=store.get("sm-backend",{url:"",token:"",email:""});
if(!backend||typeof backend!=="object"||Array.isArray(backend))backend={url:"",token:"",email:""};
backend={url:typeof backend.url==="string"?backend.url:"",token:typeof backend.token==="string"?backend.token:"",
  email:typeof backend.email==="string"?backend.email.trim().toLowerCase():""}; /* Cycle 21 (568) */
const isMarkedLocally=(platform,handle)=>!!connected[connKey(platform,handle)];
const isConnectedAccount=(platform,handle)=>isVerifiedWorkspaceConnection(connFor(platform,handle));
const anyConnectedPlatform=platform=>connections.some(c=>c.platform===platform&&isVerifiedWorkspaceConnection(c));
const connectedAccountCount=()=>Object.keys(connected).filter(k=>connected[k]).length;
const loadedPosts=sanitizePosts(posts);
posts=loadedPosts.filter(p=>!p.workspace_id&&!p.workspace_name);
if(posts.length!==loadedPosts.length)try{localStorage.setItem("sm-posts",JSON.stringify(posts));}catch{}
outreach=sanitizeOutreach(outreach);stats=sanitizeStats(stats);bio=sanitizeBio(bio);inbox=sanitizeInbox(inbox);
notes=sanitizeNotes(notes);connected=sanitizeConnected(connected);
/* Cycle 13 (365): server library ki asal had (naam 120, text 5000,
   kind template/note bhi) yahan kat-ti nahi thi to pull ke baad
   agla push server ka data chhota karke ura deta tha */
function sanitizeCustom(v){const seen=new Set();return _arr(v).slice(0,50000) /* Cycle 34 (842) */.filter(x=>x&&typeof x==="object"&&hasVisible(_str(x.name,120))&&hasVisible(_str(x.content,5000))) /* Cycle 30 (753) */ /* Cycle 16 (433): pull par kat kar push mein server data nahi urta */
  .map(x=>({kind:normEnum38(x.kind,["hashtag","prompt","template","note","media"],"hashtag") /* Cycle 38 (931) + Cycle 39 (953): media kind hashtag nahi banta */,name:_str(x.name,120).trim() /* Cycle 32 (808) */,content:_str(x.content,5000)}))
  .filter(x=>{const k=x.kind+"\n"+normSearch(x.name);if(seen.has(k))return false;seen.add(k);return true;}).slice(0,5000); /* Cycle 34 (842) */} /* Cycle 27 (705) */
function sanitizeMedia(v){const seen=new Set();return _arr(v).slice(0,50000) /* Cycle 34 (842) */.filter(x=>x&&typeof x==="object"&&safeUrl(x.url)&&safeUrl(x.url).length<=500&&hasVisible(_str(x.name,113))) /* Cycle 31 (775): na-dikhne wala naam sync nahi girata */ /* Cycle 16 (433) + Cycle 23 (612): lamba media link sync nahi girata */
  .map(x=>({name:_str(x.name,113).trim() /* Cycle 32 (808) */,url:safeUrl(x.url)}))
  .filter(x=>{const k=normSearch(x.name);if(!x.name.trim()||seen.has(k))return false;seen.add(k);return true;}).slice(0,5000); /* Cycle 34 (842) */} /* Cycle 27 (705) */
let customItems=sanitizeCustom(store.get("sm-custom",[]));
let mediaLinks=sanitizeMedia(store.get("sm-media",[]));
/* Cycle 13 (353): duplicate/recycle copy purani post ka result
   (reach/saves/clicks) saath le jati thi, nayi draft par purana
   number dikhta tha. Copy hamesha khali result se shuru hoti hai. */
const clonePost=p=>Object.assign({},p,{
  result_reach:0,result_saves:0,result_clicks:0,
  history:Array.isArray(p.history)?JSON.parse(JSON.stringify(p.history)):[],
  variants:p.variants&&typeof p.variants==="object"?Object.assign({},p.variants):{},
  ...(p.platform_meta&&typeof p.platform_meta==="object"&&Object.keys(p.platform_meta).length?{platform_meta:JSON.parse(JSON.stringify(p.platform_meta))}:{}),
  ...(Array.isArray(p.thread_items)&&p.thread_items.length?{thread_items:JSON.parse(JSON.stringify(p.thread_items))}:{}),
  ...(p.alt_texts&&(Array.isArray(p.alt_texts)?p.alt_texts.length:Object.keys(p.alt_texts).length)?{alt_texts:JSON.parse(JSON.stringify(p.alt_texts))}:{}),
  ...(Array.isArray(p.tag_ids)&&p.tag_ids.length?{tag_ids:p.tag_ids.slice()}:{})});
function sameRepeatDraft(candidate,source,date){
  const fields=p=>JSON.stringify(Object.entries(p.variants||{}).filter(([,text])=>text).sort(([a],[b])=>a.localeCompare(b)));
  return candidate.id!==source.id&&candidate.date===date
    &&isLocalPersonalPost(candidate)&&isLocalPersonalPost(source)
    &&candidate.platform===source.platform&&sameAccount(candidate.account,source.account)
    &&candidate.text===source.text&&(candidate.youtube_title||"")===(source.youtube_title||"")&&(candidate.comment||"")===(source.comment||"")
    &&(candidate.media||"")===(source.media||"")&&(candidate.time||"09:00")===(source.time||"09:00")
    &&(candidate.timezone||"Asia/Karachi")===(source.timezone||"Asia/Karachi")
    &&(candidate.post_type||"post")===(source.post_type||"post")&&fields(candidate)===fields(source);
}
function makeLocalRepeat(source,target,order=nextOrder()){
  const copy=Object.assign(clonePost(source),{id:uid(),order,status:"draft",date:target,
    server_id:null,workspace_id:null,workspace_name:"",history:[]});
  addHistory(copy,"Repeat draft created");return copy;
}
const addHistory=(p,what)=>{if(!Array.isArray(p.history))p.history=[];p.history.push({at:karachiDate(),what:what});p.history=p.history.slice(-30);}; /* Cycle 23 (614) */
const nextOrder=()=>Math.min(100000000,posts.reduce((m,x)=>Math.max(m,+x.order||0),-1)+1); /* Cycle 36 (881): order had se aagay ja kar sync nahi girata */
function snapshotAll(){return JSON.parse(JSON.stringify({posts:posts,outreach:outreach,outreachBlocks:outreachBlocks,stats:stats,bio:bio,notes:notes,connected:connected,customItems:customItems,mediaLinks:mediaLinks,inbox:inbox,employees:employees,assignees:assignees}));}
function restoreAll(snap){posts=snap.posts;outreach=snap.outreach;if(snap.outreachBlocks)outreachBlocks=snap.outreachBlocks;stats=snap.stats;bio=snap.bio;notes=snap.notes;connected=snap.connected;if(snap.customItems)customItems=snap.customItems;if(snap.mediaLinks)mediaLinks=snap.mediaLinks;if(snap.inbox)inbox=snap.inbox;if(snap.employees)employees=snap.employees;if(snap.assignees)assignees=snap.assignees;}
function persistRows(pairs){
  if(storageRecoveryPending){storageError();return false;}
  const staged=[];
  try{
    for(const [key,value] of pairs){
      if(key===ANALYTICS_STORE_KEY&&!analyticsStorageCurrent()||key===INBOX_STORE_KEY&&!inboxStorageCurrent())return false;
      const old=localStorage.getItem(key),raw=JSON.stringify(persistedValue(key,value));
      if(old!==raw){if(unreadableStorage.has(key))throw new Error("Unreadable storage category");staged.push({key,old,raw});}
    }
  }catch(e){storageError(e);return false;}
  if(!staged.length)return true;
  if(staged.length===1)return store.set(staged[0].key,JSON.parse(staged[0].raw));
  const clean=()=>staged.forEach(({key})=>{try{localStorage.removeItem(key+"-tmp");}catch{}});
  try{
    for(const {key,raw} of staged)localStorage.setItem(key+"-tmp",raw);
    localStorage.setItem("sm-save-marker",JSON.stringify(staged.map(x=>x.key)));
  }catch(error){clean();storageError(error);return false;}
  const written=[];
  try{
    for(const entry of staged){localStorage.setItem(entry.key,entry.raw);written.push(entry);}
  }catch(error){
    let rolledBack=true;
    for(const {key,old} of written.reverse())try{if(old===null)localStorage.removeItem(key);else localStorage.setItem(key,old);}catch{rolledBack=false;}
    if(rolledBack){
      try{localStorage.removeItem("sm-save-marker");clean();}
      catch{storageRecoveryPending=true;}
    }else storageRecoveryPending=true;
    storageError(error);return false;
  }
  try{localStorage.removeItem("sm-save-marker");clean();}
  catch(error){storageRecoveryPending=true;storageError(error);return false;}
  const analytics=staged.find(({key})=>key===ANALYTICS_STORE_KEY);
  if(analytics)analyticsStorageBase=analytics.raw;
  const savedInbox=staged.find(({key})=>key===INBOX_STORE_KEY);
  if(savedInbox)inboxStorageBase=savedInbox.raw;
  const accountNotes=staged.find(({key})=>key==="sm-notes");
  if(accountNotes)browserAccountNotesBase=accountNotes.raw;
  for(const {key,raw} of staged)window.recordBackupBaselineKey?.(key,raw);
  return true;
}
function saveAll(extraRows=[],{keepStats=false}={}){
  /* Cycle 6 (213) + Cycle 23 (616): journal only changed records, use consistent startup recovery. */
  const pairs=[["sm-posts",posts],["sm-outreach",outreach],[OUTREACH_BLOCK_KEY,outreachBlocks],["sm-stats",stats],["sm-bio",bio],["sm-notes",notes],["sm-connected",connected],["sm-custom",customItems],["sm-media",mediaLinks],["sm-inbox",inbox],["sm-employees",employees],["sm-assign",assignees]];
  return persistRows([...pairs.filter(([key])=>!keepStats||key!==ANALYTICS_STORE_KEY),...extraRows]);
}
function preserveFocus(fn){const a=document.activeElement;const key=a&&a.dataset?a.dataset.fkey:null;fn();
  if(key){const el=document.querySelector('[data-fkey="'+key+'"]');if(el)el.focus({preventScroll:true});}}
let composerEditTeamVideoBase=null;
function resetEditUI(){editId=null;composerEditTeamVideoBase=null;preEditDraft=null;editBaseline=null;csvEditBase=null;const c=document.getElementById("cancel-edit");if(c)c.hidden=true;
  paintComposerReview();}
function copyText(txt,msg,after,fallbackField){
  const finish=ok=>{toast(ok?msg:"Could not copy automatically. Select the text and copy it manually.");after?.(ok);};
  if(navigator.clipboard&&window.isSecureContext){navigator.clipboard.writeText(txt).then(()=>finish(true),()=>finish(false));return;}
  const ta=fallbackField||document.createElement("textarea");
  if(!fallbackField){ta.value=txt;ta.className="sr-only";document.body.appendChild(ta);}
  ta.select();
  let ok=false;
  try{ok=document.execCommand("copy");}catch{}
  if(!fallbackField)ta.remove();
  finish(ok);
}
function toast(msg,undoFn,actionLabel="Undo"){
  const el=document.getElementById("toast");
  el.textContent=msg;el.classList.add("show");el.classList.toggle("action",!!undoFn);
  if(undoFn){const b=document.createElement("button");b.type="button";b.textContent=actionLabel;
    b.addEventListener("click",()=>{el.classList.remove("show","action");undoFn();});el.appendChild(b);}
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove("show","action"),undoFn?15000:2200);
}
// An actionable notice can cover keyboard focus during the saved-draft journey.
function revealFocusBesideNotice(target,section){
  const notice=document.getElementById("toast");
  if(!notice.matches(".show.action"))return;
  requestAnimationFrame(()=>{
    if(document.activeElement!==target||!target.closest(section)||!notice.matches(".show.action"))return;
    const box=target.getBoundingClientRect(),over=notice.getBoundingClientRect();
    const focusGap=4;
    if(box.right+focusGap>over.left&&box.left-focusGap<over.right&&
       box.bottom+focusGap>over.top&&box.top-focusGap<over.bottom)
      target.scrollIntoView({block:"center",inline:"nearest",behavior:"instant"});
  });
}
document.getElementById("posts").addEventListener("focusin",event=>{
  const target=event.target;
  if(target.matches(":focus-visible"))revealFocusBesideNotice(target,"#s-queue.active");
});
/* Cycle 7 (42): browser confirm/prompt ki jagah apna dialog.
   Esc ya bahar click = Cancel. Password wala prompt type=password. */
let askResolve=null,askBeforeAccept=null;const askQueue=[];
function askField(){const picker=document.getElementById("ask-select");if(picker&&!picker.hidden)return picker;const multi=document.getElementById("ask-textarea");return multi&&!multi.hidden?multi:document.getElementById("ask-input");}
function askDialog(msg,withInput,def,type,safeDefault=false,actions={}){
  // Cycle 8 (237): do dialog aik saath ayein to doosra line mein lagta
  // hai, pehla promise atka nahi rehta
  if(askResolve)return new Promise(resolve=>askQueue.push([msg,withInput,def,type,safeDefault,actions,resolve]));
  return new Promise(resolve=>{
    const dlg=document.getElementById("ask-dialog");
    const single=document.getElementById("ask-input");
    const picker=document.getElementById("ask-select");
    const choosing=withInput&&type==="select";
    picker.hidden=!choosing;
    if(choosing)picker.replaceChildren(new Option(actions.selectPlaceholder||"Choose platform",""), ...actions.choices.map(name=>new Option(name,name)));
    let multi=document.getElementById("ask-textarea");
    if(withInput&&type==="textarea"&&!multi){
      multi=document.createElement("textarea");multi.id="ask-textarea";multi.rows=5;
      multi.setAttribute("aria-labelledby","ask-msg");single.after(multi);
    }
    if(multi)multi.hidden=!withInput||type!=="textarea";
    single.hidden=!withInput||type==="textarea"||choosing;
    single.type=type==="textarea"||choosing?"text":type||"text";
    const input=askField();
    document.getElementById("ask-msg").textContent=msg;
    const detail=document.getElementById("ask-details");
    detail.replaceChildren(...(actions.details?[actions.details]:[]));
    detail.hidden=!actions.details;
    const link=document.getElementById("ask-link"),ok=document.getElementById("ask-ok");
    const href=actions.href||"";
    link.hidden=!href;
    if(href)link.href=href;else link.removeAttribute("href");
    ok.textContent=actions.okLabel||"OK";
    input.value=def||"";
    ok.disabled=choosing&&!input.value;
    askResolve=resolve;askBeforeAccept=typeof actions.beforeAccept==="function"?actions.beforeAccept:null;
    if(!dlg.open)dlg.showModal();
    (withInput?input:href?link:document.getElementById(safeDefault?"ask-cancel":"ask-ok")).focus();
    if(withInput&&!choosing)input.select();
  });
}
function askDone(val){
  const dlg=document.getElementById("ask-dialog");
  if(dlg.open)dlg.close();
  document.getElementById("ask-details").replaceChildren();
  askBeforeAccept=null;
  if(askResolve){const r=askResolve;askResolve=null;r(val);}
  const next=askQueue.shift();
  if(next)askDialog(...next.slice(0,6)).then(next[6]);
}
function acceptAsk(){
  const resolve=askResolve;if(!resolve)return;
  const input=askField(),value=input.hidden?true:input.value;
  if(askBeforeAccept&&askBeforeAccept(value)===false)return;
  if(askResolve===resolve)askDone(value);
}
document.getElementById("ask-ok").addEventListener("click",acceptAsk);
document.getElementById("ask-select").addEventListener("change",event=>{
  document.getElementById("ask-ok").disabled=!event.target.value;
});
document.getElementById("ask-cancel").addEventListener("click",()=>{
  const input=askField();
  askDone(input.hidden?false:null);
});
document.getElementById("ask-dialog").addEventListener("cancel",e=>{
  e.preventDefault();
  const input=askField();
  askDone(input.hidden?false:null);
});
document.getElementById("ask-dialog").addEventListener("click",e=>{
  if(e.target===e.currentTarget){
    const input=askField();
    askDone(input.hidden?false:null);
  }
});
document.getElementById("ask-input").addEventListener("keydown",e=>{
  if(e.key==="Enter"){e.preventDefault();acceptAsk();}
});
const askConfirm=(msg,{safeDefault=false,...actions}={})=>askDialog(msg,false,"","text",safeDefault,actions);
const askPrompt=(msg,def,type)=>askDialog(msg,true,def,type);
const askChoice=(msg,def,choices)=>askDialog(msg,true,def,"select",false,{choices,okLabel:"Continue"});
// Register the same manual-only destination before the first hash or setup check.
const manualInbox={key:"inbox",label:"Inbox",keywords:"Manual inbox DMs messages"};
function mountManualInbox(){
  const {key,label}=manualInbox;
  const row=document.createElement("button");
  row.type="button";row.dataset.s=key;
  row.innerHTML='<svg class="shell-icon" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="vendor/design/lucide-nav.svg#inbox"/></svg><span class="shell-nav-label"></span><span class="count" id="nav-inbox"></span>';
  row.querySelector(".shell-nav-label").textContent=label;
  document.querySelector('#nav [data-s="contacts"]').before(row);
  const more=document.createElement("button");
  more.type="button";more.className="cmd-item";more.dataset.moreSection=key;more.textContent=label;
  more.addEventListener("click",()=>closeAndOpen("more-sheet",key));
  document.querySelector('#more-list [data-more-section="contacts"]').before(more);
  for(const section of [key,"outreach"]){
    const count=document.createElement("span");
    count.id="more-count-"+section;count.className="count";
    document.querySelector('#more-list [data-more-section="'+section+'"]').append(count);
  }
}
mountManualInbox();
{
  const inboxNav=document.querySelector('#nav [data-s="inbox"]');
  const row=inboxNav.cloneNode(true);
  row.dataset.s="comments";
  row.querySelector(".count").remove();
  row.querySelector(".shell-nav-label").textContent="Comments";
  row.querySelector("use").setAttribute("href","vendor/design/lucide-nav.svg#message-circle");
  inboxNav.after(row);
  const more=document.createElement("button");
  more.type="button";more.className="cmd-item";more.dataset.moreSection="comments";more.textContent="Comments";
  more.addEventListener("click",()=>closeAndOpen("more-sheet","comments"));
  document.querySelector('#more-list [data-more-section="inbox"]').after(more);
  const section=document.createElement("section");
  section.id="s-comments";section.className="section";
  section.innerHTML='<div class="pagehead"><div><h1 class="pagetitle" id="comments-title" tabindex="-1">Comments</h1><p class="sub">Read-only: eligible Instagram posts and public YouTube videos. Replies are not sent here.</p></div><button type="button" class="btn" id="comments-signin" hidden>Sign in for Comments</button></div><div id="comments-sources"></div>';
  document.getElementById("s-inbox").after(section);
  document.getElementById("comments-signin").addEventListener("click",()=>openSettings(true,"comments"));
}
function paintCommentsSignIn(){
  document.getElementById("comments-signin").hidden=!!backend.token;
}

function dueCount(){return outreach.filter(isDue).length;}
function setCount(id,txt){const el=document.getElementById(id);if(el)el.textContent=txt;}
function renderNavCounts(){
  const confirmed=connections.filter(isVerifiedWorkspaceConnection).length; /* Cycle 21 (563): count only verified connections in this workspace. */
  setCount("nav-accounts",confirmed?confirmed+" connected":"");
  const freshInbox=needsWorkspaceSetup("inbox")?0:inbox.filter(x=>x.status==="new").length;
  const ready=posts.filter(p=>p.status==="ready").length;
  setCount("nav-queue",ready?ready+" ready":"");
  const due=dueCount();
  for(const prefix of ["nav-","more-count-"]){
    setCount(prefix+"outreach",due?due+" due":"");
    setCount(prefix+"inbox",freshInbox?freshInbox+" new":"");
  }
  const summary=[
    freshInbox?plural(freshInbox,"new manual message","new manual messages"):"",
    due&&!needsWorkspaceSetup("outreach")?plural(due,"outreach follow-up due","outreach follow-ups due"):""
  ].filter(Boolean);
  setCount("bn-due",summary.join(", "));
  document.getElementById("more-open").setAttribute("aria-label",["More sections",...summary].join(", "));
  /* Cycle 23 (614): upcoming post asal due waqt par hai, device tareekh par nahi */
  const upcoming=posts.filter(p=>p.status!=="posted"&&p.date&&!clockProblem(p)&&postDueMs(p)>=Date.now()).length;
  setCount("nav-calendar",upcoming?upcoming+" upcoming":"");
  let draft="";try{const dv2=JSON.parse(localStorage.getItem("sm-composer-draft-v2")||"null");
    draft=dv2&&typeof dv2==="object"?(dv2.text||""):(localStorage.getItem("sm-composer-draft")||"");}catch(e){}
  const teamDraft=document.getElementById("p-workspace")?.value&&document.getElementById("p-text")?.value?.trim();
  setCount("nav-composer",teamDraft?(workspaceDraftFault?"Draft not saved":"Draft in this tab"):draftSaveFault?"Draft not saved":String(draft).trim()?"Draft saved":"");
}

let currentSection="dashboard", connectionScope=null, openedSetupFor="", inviteCopyRecovery=null;
let websiteDraftInFlight=false,websiteDraftDetour=null;
let entryConnectionLookup=null;
let inboxCaptureVisit=0, calendarRouteVisit=0, libraryRouteVisit=0, routeVisit=0;
function cleanConnectionScope(scope){
  if(!scope||typeof scope.handle!=="string"||!Object.hasOwn(LIMITS,scope.platform)||
    !normHandle(scope.handle)||charCount(scope.handle)>120||hasBadChars(scope.handle)||badHandleShape(scope.handle))return null;
  return {platform:scope.platform,handle:scope.handle};
}
const connectionScopeKey=scope=>scope?connKey(scope.platform,scope.handle):"";
const accountDirectoryControls=["acc-search","acc-group","acc-conn"];
const accountDirectoryScope=()=>backend.token?JSON.stringify([backend.url,backend.email,workspaceId]):"local";
function connectionHistoryEntry(value){
  const clean=cleanConnectionScope(value);
  return clean?{...clean,context:typeof value.context==="string"?value.context:""}:null;
}
function activeConnectionScope(){
  return connectionScope&&connectionScope.context===accountDirectoryScope()&&(!backend.token||workspaceId)
    ?connectionScope:null;
}
const connectionHistoryKey=value=>value?JSON.stringify([connectionScopeKey(value),value.context]):"";
const ACCOUNTS_RETURN_SESSION="sm-accounts-return-session";
function accountReturnSession(create=false){
  try{
    let session=sessionStorage.getItem(ACCOUNTS_RETURN_SESSION);
    if(!session&&create){
      session=crypto.getRandomValues(new Uint32Array(4)).join(".");
      sessionStorage.setItem(ACCOUNTS_RETURN_SESSION,session);
    }
    return session||"";
  }catch{return "";}
}
function forgetAccountsReturnSession(){
  try{sessionStorage.removeItem(ACCOUNTS_RETURN_SESSION);}catch{}
}
function rememberAccountsView(){
  const values=accountDirectoryControls.map(id=>document.getElementById(id).value);
  history.replaceState({...history.state,omniAccountsView:{scope:accountDirectoryScope(),values}},"");
}
function restoreAccountsView(){
  const saved=history.state?.omniAccountsView;
  if(!Array.isArray(saved?.values))return false;
  if(saved.scope!==accountDirectoryScope()){
    accountDirectoryControls.forEach(id=>{document.getElementById(id).value="";});
    return false;
  }
  accountDirectoryControls.forEach((id,i)=>{
    const field=document.getElementById(id),value=saved.values[i];
    field.value=typeof value==="string"&&(i===0||[...field.options].some(o=>o.value===value))?value:"";
  });
  return true;
}
function openConnectionDetails(platform,handle){
  const scope=cleanConnectionScope({platform,handle});
  if(scope)openSection("connect",{accountScope:{...scope,context:accountDirectoryScope()}});
}
const connectionsBackButton=document.getElementById("connections-back")||
  document.querySelector(`#s-connect button[data-act="openSection"][data-args='["accounts"]']`);
if(connectionsBackButton&&!connectionsBackButton.id)connectionsBackButton.id="connections-back";
connectionsBackButton?.addEventListener("click",async event=>{
  event.stopPropagation();
  const button=event.currentTarget;
  if(currentSection!=="connect"||button.disabled)return;
  const back=history.state?.omniAccountsBack,nav=window.navigation,current=nav?.currentEntry;
  const previous=current&&typeof nav.entries==="function"?nav.entries()[current.index-1]:null;
  const session=accountReturnSession();
  // Target the proven entry, never an unrestricted history.back() to another page.
  if(typeof nav?.traverseTo==="function"&&back?.key&&previous?.key===back.key&&
      previous.url===new URL("#accounts",location.href).href&&
      session&&back.session===session&&back.scope===accountDirectoryScope()){
    button.disabled=true;
    try{
      const {committed,finished}=nav.traverseTo(back.key);
      await Promise.all([committed,finished]);
      return;
    }catch{
      if(currentSection!=="connect"||nav.currentEntry?.key!==current.key)return;
    }finally{button.disabled=false;}
  }
  exactAccountSearch=null;
  accountDirectoryControls.forEach(id=>{document.getElementById(id).value="";});
  openSection("accounts",{mode:"replace"});
  document.getElementById("accounts-title").focus({preventScroll:true});
});
const scrollMotion=()=>matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth";
document.querySelector(".skip").addEventListener("click",event=>{
  event.preventDefault();
  const main=document.getElementById("main");
  main.focus({preventScroll:true});main.scrollIntoView({block:"start",behavior:"instant"});
});
// The manual log is Personal. A provider can't unlock someone else's data on this browser.
function manualInboxBlock(){
  try{
    const saved=JSON.parse(localStorage.getItem("sm-backend")||"null");
    if(!backend.token&&!saved?.token)return "";
    if(!backend.token||saved?.token!==backend.token||saved.url!==backend.url||saved.email!==backend.email)return "session";
    const owner=localStorage.getItem("sm-local-owner")||"";
    if(owner===backend.url+"|"+backend.email)return "";
    const records=localStorage.getItem("sm-inbox");
    if(owner||localDataTotal()||(records&&records!=="[]"))return "owner";
    return "";
  }catch{return backend.token?"session":"";}
}
function canUseManualInbox({write=false}={}){
  if(manualInboxBlock()){
    if(currentSection==="inbox")refreshWorkspaceEntry();
    toast("Reopen the Manual inbox to review browser access.");
    return false;
  }
  if(write&&backend.token&&localOwnerScope()!==backend.url+"|"+backend.email){
    // Brand-new browsers need a personal owner before the first local write.
    setLocalOwner();
    if(localOwnerScope()!==backend.url+"|"+backend.email){
      toast("The browser did not save ownership. Nothing changed.");return false;
    }
  }
  return true;
}
function needsWorkspaceSetup(name){
  if(name==="inbox"){
    if(manualInboxBlock())return true;
    if(backend.token)return false;
  }
  if(name==="whatsapp"||name==="assistant")return false;
  if(["settings","accounts","connect","team","comments"].includes(name))return false;
  if(backend.token)return !connections.some(isVerifiedWorkspaceConnection);
  if(localDataTotal()||store.get("sm-composer-draft-v2",null)?.text)return false;
  try{return localStorage.getItem("sm-onboard-manual")!=="1";}catch{return true;}
}
function paintRouteLocks(){
  const locked=needsWorkspaceSetup("composer");
  document.querySelectorAll("#nav [data-s],#more-list [data-more-section],#bottomnav [data-s]").forEach(item=>{
    const key=item.dataset.s||item.dataset.moreSection;
    const gated=key==="inbox"?needsWorkspaceSetup(key):
      locked&&key!=="whatsapp"&&key!=="assistant"&&!["settings","accounts","team","connect","comments"].includes(key);
    item.toggleAttribute("data-needs-setup",gated);
    if(gated)item.setAttribute("aria-description",key==="inbox"?
      (backend.token?"Review browser access to the Manual inbox":"Open a local log or sign in"):
      backend.token?"Connect your accounts to continue":"Plan on this device or sign in");
    else item.removeAttribute("aria-description");
  });
}
function refreshWorkspaceEntry(){
  paintCommentsSignIn();
  window.dispatchEvent(new Event("omni:inbox-context-change"));
  paintRouteLocks();
  const gate=document.getElementById("s-entry");
  if(needsWorkspaceSetup(currentSection)!==gate.classList.contains("active")){
    openSection(currentSection,{mode:"route",scroll:false});
  }else if(gate.classList.contains("active"))paintEntry(currentSection);
}
// Setup belongs to this history entry only. Never accept a URL or a selector as a destination.
function entryLabel(key){
  if(["settings","team","accounts","connect"].includes(key))return "";
  const item=[...document.querySelectorAll("#nav button[data-s]")].find(b=>b.dataset.s===key);
  return item?.querySelector(".shell-nav-label")?.textContent.trim()||"";
}
function entryTarget(){
  const state=history.state;
  if(!["settings","connect","team"].includes(currentSection)||state?.omniSection!==currentSection)return "";
  return entryLabel(state.omniSetup)?state.omniSetup:"";
}
function entryNeedsWorkspaceManager(){
  return ["editor","viewer"].includes(workspaceRole(workspaceId));
}
function entryPersonalDrafts(){
  const session=personalSyncScope();
  const ownsDraftStorage=()=>!!backend.token&&!!backend.url&&!!backend.email&&
    personalSyncScope()===session&&localOwnerScope()===backend.url+"|"+backend.email&&!manualInboxBlock();
  if(!ownsDraftStorage())return [];
  const read=(key,fallback)=>{
    try{return JSON.parse(localStorage.getItem(key)||"null")??fallback;}
    catch{return fallback;}
  };
  const textFields=row=>({
    caption:typeof row.text==="string"?row.text:"",
    comment:typeof row.comment==="string"?row.comment:"",
    title:typeof row.youtube_title==="string"?row.youtube_title:""
  });
  const hasText=row=>[row.caption,row.comment,row.title].some(hasVisible);
  const saved=read("sm-posts",[]);
  const rows=Array.isArray(saved)?saved.filter(row=>row?.status==="draft"&&
    !row.workspace_id&&!row.workspace_name&&!row.server_id).map(row=>({
    label:[resolvePlatform(row.platform),typeof row.account==="string"?sliceChars(row.account,60):""].filter(Boolean).join(" · ")||"Saved draft",
    ...textFields(row)
  })).filter(hasText):[];
  const unqueued=read(PERSONAL_DRAFT_KEY,null);
  if(unqueued&&!unqueued.workspace&&!unqueued.workspace_id&&!unqueued.workspace_name&&!unqueued.server_id){
    const row={label:"Unqueued draft",...textFields(unqueued)};
    if(hasText(row))rows.unshift(row);
  }
  // Browser tabs can update the saved account while these records are read.
  return ownsDraftStorage()?rows:[];
}
let entryRecoveryDialog=null;
function closeEntryRecovery(){
  const dialog=entryRecoveryDialog;
  if(!dialog)return;
  entryRecoveryDialog=null;
  if(dialog.open)dialog.close();
  dialog.remove();
}
function openEntryDraftRecovery(){
  if(!document.getElementById("s-entry").classList.contains("active"))return;
  closeEntryRecovery();
  const drafts=entryPersonalDrafts();
  if(!drafts.length){paintEntry(currentSection);return;}
  const dialog=document.createElement("dialog");
  dialog.className="ask employee-dialog";dialog.setAttribute("aria-label","Personal draft recovery");
  dialog.innerHTML='<div class="ask-pad"><h2 class="sheet-title">Personal draft recovery</h2><p class="desc">Review saved text from this browser. This doesn’t edit, sync or publish the draft.</p><label class="flabel">Saved draft<select data-draft-chooser></select></label><label class="flabel">Caption<textarea rows="4" readonly data-recovery-caption></textarea></label><label class="flabel">YouTube title<input readonly data-recovery-title></label><label class="flabel">First comment<textarea rows="2" readonly data-recovery-comment></textarea></label><div class="ask-actions"><button type="button" class="ghost" data-recovery-copy>Copy caption</button><button type="button" class="btn" data-recovery-close>Close</button></div></div>';
  const choice=dialog.querySelector("[data-draft-chooser]");
  const copy=dialog.querySelector("[data-recovery-copy]");
  choice.replaceChildren(...drafts.map((row,index)=>new Option(
    row.label+(row.caption.trim()?" · "+sliceChars(row.caption.trim(),42):""),String(index))));
  const current=()=>{
    const i=Number(choice.value),draft=entryPersonalDrafts()[i];
    if(!draft||JSON.stringify(draft)!==JSON.stringify(drafts[i])){
      closeEntryRecovery();paintEntry(currentSection);return null;
    }
    return draft;
  };
  const show=()=>{
    const draft=current();if(!draft)return;
    for(const key of ["caption","title","comment"]){
      const field=dialog.querySelector("[data-recovery-"+key+"]");
      field.value=draft[key];
      field.closest("label").hidden=key!=="caption"&&!draft[key];
    }
    copy.disabled=!draft.caption;
  };
  choice.addEventListener("change",show);
  copy.addEventListener("click",()=>{const draft=current();if(draft?.caption)copyText(draft.caption,"Caption copied.");});
  dialog.querySelector("[data-recovery-close]").addEventListener("click",()=>dialog.close());
  dialog.addEventListener("close",()=>{
    if(entryRecoveryDialog!==dialog)return;
    closeEntryRecovery();
    document.getElementById("entry-manual").focus({preventScroll:true});
  });
  entryRecoveryDialog=dialog;
  document.body.append(dialog);
  show();if(!entryRecoveryDialog)return;
  dialog.showModal();choice.focus();
}
window.addEventListener("storage",event=>{
  if(event.key!==null&&!["sm-backend","sm-local-owner","sm-posts",PERSONAL_DRAFT_KEY].includes(event.key))return;
  closeEntryRecovery();
  if(document.getElementById("s-entry").classList.contains("active"))paintEntry(currentSection);
});
function entryConnectionRecovery(name){
  if(!backend.token||["inbox","whatsapp"].includes(name))return null;
  const state=entryConnectionLookup;
  if(!state||state.seq!==loadSeq.connections||state.scope!==personalSyncScope())return null;
  return state.workspace==null||state.workspace===workspaceId?state:null;
}
function paintEntry(name){
  const signedIn=!!backend.token,inbox=name==="inbox",block=inbox?manualInboxBlock():"";
  const lookup=entryConnectionRecovery(name),pending=lookup?.state==="pending",failed=lookup?.state==="failed";
  document.getElementById("entry-context").textContent=entryLabel(name)||"Workspace";
  const recovery=signedIn&&!block&&entryPersonalDrafts().length>0,needsManager=signedIn&&entryNeedsWorkspaceManager();
  document.getElementById("entry-local").hidden=!!block||(signedIn&&!recovery);
  const localFirst=!signedIn&&!block;
  document.getElementById("entry-manual").className=localFirst?"btn":"ghost";
  document.getElementById("entry-start").className=localFirst?"ghost":"btn";
  if(!recovery)closeEntryRecovery();
  document.querySelector("#entry-local h2").textContent=recovery?"Recover draft text":inbox?"Keep a personal log":"Plan on this device";
  document.getElementById("entry-manual").textContent=recovery?"Review Personal drafts":inbox?"Open manual inbox":"Plan on this device";
  document.getElementById("entry-workspace").textContent=block==="owner"?"Review browser data":
    block==="session"?"Reload this page":pending||failed?"Check workspace access":signedIn?"Connect a channel":"Use a workspace";
  document.getElementById("entry-start").disabled=pending;
  document.getElementById("entry-start").textContent=pending?"Checking connections…":failed?"Retry connection check":block==="owner"?"Open Settings":
    block==="session"?"Reload inbox":needsManager?"Open Team":signedIn?"Connect your accounts":"Sign in or create account";
  document.getElementById("entry-description").textContent=block==="owner"?
    "This browser has data from another sign-in or from before ownership was set. Review your backup and ownership options in Settings.":
    block==="session"?"OmniSocial could not confirm which sign-in this tab is using. Reload before opening the log.":
    inbox?"Open a personal log on this device without signing in, or choose to sign in. No social connection is needed.":
    pending?"Checking whether this workspace already has a verified connection.":
    failed?(lookup.status===429?"The server is limiting requests. Wait a moment, then retry. This check did not change your connected accounts.":"Could not check your workspace connections. Retry before reconnecting an account."):
    needsManager?"Ask a workspace owner or admin to connect a channel. Open Team to see who manages this workspace.":
    signedIn?"Your workspace needs a provider-confirmed channel. An owner or admin can connect one.":
    name==="whatsapp"?"Sign in with your server address to check WhatsApp access. No publishing channel is required.":
    hostedPlanner&&!backend.url?"Sign in here to connect social accounts and work with teammates. This server is preselected.":
    "Connect social accounts and work with teammates. You’ll need your workspace server address.";
  document.getElementById("entry-local-note").textContent=recovery?
    "Copy text from browser-only Personal drafts. Workspace access remains locked.":name==="whatsapp"?
    "Prepare drafts only. This does not connect WhatsApp or send messages.":
    name==="inbox"?"Keep a manual message log in this browser. Replies are not sent here.":
    "Plan for free without signing in. Drafts stay in this browser and you publish by hand.";
}
function paintEntrySettings(){
  const target=!backend.token&&entryTarget();
  const settings=document.getElementById("s-settings");
  settings.toggleAttribute("data-setup",!!target);
  document.getElementById("settings-title").textContent=target?"Sign in for "+entryLabel(target):"Settings";
  settings.querySelector(".pagehead .sub").textContent=target?
    (target==="whatsapp"?"Next: check WhatsApp access in your workspace.":
      target==="comments"?"Next: return to Comments and choose a source. Nothing loads automatically.":
      target==="inbox"?"Next: open your personal message log. No social connection is needed.":"Next: check your workspace’s channel connections."):
    "Manage sign-in, scheduling and personal data";
  document.getElementById("entry-back").hidden=!target;
}
document.getElementById("entry-start").addEventListener("click",async()=>{
  const recovery=entryConnectionRecovery(currentSection);
  if(recovery?.state==="pending")return;
  if(recovery?.state==="failed"){
    const target=currentSection,scope=personalSyncScope();
    await loadConnections();
    if(target===currentSection&&scope===personalSyncScope()&&!needsWorkspaceSetup(target))
      document.getElementById("main").focus({preventScroll:true});
    return;
  }
  const block=currentSection==="inbox"?manualInboxBlock():"";
  if(block==="session"){location.reload();return;}
  if(block==="owner"){openSettings();return;}
  if(backend.token)openSection(entryNeedsWorkspaceManager()?"team":"connect",{setupFor:currentSection});
  else openSettings(true,currentSection);
});
document.getElementById("entry-back").addEventListener("click",()=>{
  const target=entryTarget();
  if(!target||backend.token)return;
  document.getElementById("be-pass").value="";
  const restoreFocus=()=>{
    if(currentSection!==target)return;
    const gate=document.getElementById("s-entry");
    document.getElementById(gate.classList.contains("active")?"entry-title":"main").focus({preventScroll:true});
  };
  if(history.state?.omniSetupBack&&history.length>1){
    const back=document.getElementById("entry-back");
    if(back.disabled)return;
    back.disabled=true;
    window.addEventListener("popstate",()=>{
      back.disabled=false;restoreFocus();
    },{once:true});
    history.back();
    return;
  }
  openSection(target,{mode:"replace"});
  restoreFocus();
});
document.getElementById("entry-continue").addEventListener("click",()=>{
  if(currentSection!=="connect"||activeConnectionScope()||!canResumeEntry())return;
  openSection(entryTarget()||"dashboard");
  document.getElementById("main").focus({preventScroll:true});
});
const teamInviteReturn=document.getElementById("team-invite-return");
let inviteEntryFocus=false, inviteEntryVisit=0;
function paintTeamInviteReturn(){
  const target=currentSection==="team"&&entryTarget();
  teamInviteReturn.hidden=!target||!backend.token;
  teamInviteReturn.firstElementChild.textContent=target?"Continue to "+entryLabel(target):"";
}
document.getElementById("entry-invite").addEventListener("click",()=>{
  if(currentSection!=="connect"||activeConnectionScope()||!canResumeEntry()||!workspaceManager(workspaceId))return;
  openSection("team",{setupFor:entryTarget()||"dashboard"});
});
teamInviteReturn.firstElementChild.addEventListener("click",event=>withBusy(event.currentTarget,async()=>{
  const target=currentSection==="team"&&entryTarget(),visit=inviteEntryVisit,scope=inviteScope(),ws=workspaceId;
  if(!target||!scope)return;
  await loadConnections();
  if(currentSection!=="team"||entryTarget()!==target||inviteEntryVisit!==visit||scope!==inviteScope()||(ws&&ws!==workspaceId))return;
  if(canResumeEntry())openSection(target);
  else openSection("connect",{setupFor:target});
}));
document.getElementById("entry-manual").addEventListener("click",()=>{
  if(backend.token){openEntryDraftRecovery();return;}
  const inbox=currentSection==="inbox";
  if(inbox&&manualInboxBlock()||!chooseManualPublishing({inbox}))return;
  refreshWorkspaceEntry();
  document.getElementById("main").focus({preventScroll:true});
  window.scrollTo({top:0,behavior:"instant"});
});
function openSection(name,{mode="push",scroll=true,queueScope=null,accountScope=null,setupFor=""}={}){
  const b=[...document.querySelectorAll("#nav button[data-s]")].find(x=>x.dataset.s===name);
  if(!b&&name!=="settings"&&name!=="connect")return; // Connections is a subpage of Accounts.
  let accountsBack=null;
  if(currentSection==="accounts"&&name==="connect"&&mode==="push"&&location.hash==="#accounts"){
    rememberAccountsView();
    const key=window.navigation?.currentEntry?.key;
    if(key&&!history.state?.omniMore){
      const session=accountReturnSession(true);
      if(session)accountsBack={key,session,scope:accountDirectoryScope()};
    }
  }
  const restoreAccountsFocus=name==="accounts"&&mode==="route"&&restoreAccountsView();
  closeEntryRecovery();
  closeInviteCopyRecovery();
  if(name!=="accounts")document.getElementById("account-add-dialog")?.close();
  const page=needsWorkspaceSetup(name)?"entry":name;
  if(currentSection==="calendar"||page==="calendar")calendarRouteVisit++;
  if(currentSection==="inbox"&&page!=="inbox")inboxCaptureVisit++;
  if(currentSection==="library"&&page!=="library")libraryRouteVisit++;
  if(currentSection==="queue"&&page!=="queue")resetClientReviewView();
  if(name==="inbox"&&page==="entry"&&manualInboxBlock())clearBlockedInboxSurface();
  paintRouteLocks();
  if(page==="entry")paintEntry(name);
  const queuePost=name==="queue"?(mode==="route"?queuePostFromHash(location.hash):numId(queueScope?.postId)):0;
  const hash="#"+name+(queuePost?"?post="+queuePost:"");
  const more=document.getElementById("more-sheet");
  if(name==="queue"&&(mode==="route"||queueScope||currentSection!=="queue"||queueEntryPostId)){
    restoreQueueEntry(queuePost?{postId:queuePost}:mode==="route"?history.state?.omniQueue:queueScope);
  }
  if(name==="connect")connectionScope=connectionHistoryEntry(mode==="route"?history.state?.omniAccount:accountScope);
  const changeAccountScope=name==="connect"&&connectionHistoryKey(connectionScope)!==connectionHistoryKey(connectionHistoryEntry(history.state?.omniAccount));
  const setup=["settings","connect","team"].includes(name)&&!accountScope&&entryLabel(setupFor)?setupFor:"";
  if(mode!=="route"&&(location.hash!==hash||history.state?.omniMore||queueScope||changeAccountScope||setup!==entryTarget())){
    const setupBack=name==="settings"&&setup===currentSection&&mode==="push"&&!history.state?.omniMore&&
      (!location.hash&&setup==="dashboard"||location.hash==="#"+setup)&&
      document.getElementById("s-entry").classList.contains("active");
    const state={omniSection:name,...(setup?{omniSetup:setup}:{}),...(setupBack?{omniSetupBack:true}:{}),
      ...(name==="queue"&&queueScope?{omniQueue:queueScope}:{}),
      ...(name==="connect"&&connectionScope?{omniAccount:connectionScope}:{}),
      ...(accountsBack?{omniAccountsBack:accountsBack}:{})};
    if(mode==="replace"||history.state?.omniMore)history.replaceState(state,"",hash);
    else history.pushState(state,"",hash);
  }
  if(more?.open&&!history.state?.omniMore)more.close();
  if(currentSection!==name)routeVisit++;
  currentSection=name;
  openedSetupFor=entryTarget();
  if(websiteDraftDetour&&name!=="composer"&&!(name==="settings"&&openedSetupFor==="composer"))websiteDraftDetour();
  if(name==="composer")queueMicrotask(()=>{if(currentSection==="composer")void applyTryIt();});
  document.querySelectorAll("nav button").forEach(x=>{x.classList.remove("active");x.removeAttribute("aria-current")});
  const navItem=name==="settings"?document.getElementById("nav-settings")
    :name==="connect"?document.querySelector('#nav [data-s="accounts"]'):b;
  if(navItem){
    navItem.classList.add("active");navItem.setAttribute("aria-current","page");
    const tools=navItem.closest("#nav-extra-tools");
    if(tools)tools.open=true;
  }
  document.querySelectorAll(".section").forEach(x=>x.classList.remove("active"));
  const secEl=document.getElementById("s-"+page);if(secEl)secEl.classList.add("active");
  const landmark=document.getElementById("main");
  const pageHeading=secEl?.querySelector("h1");
  if(pageHeading){
    if(!pageHeading.id)pageHeading.id=secEl.id+"-heading";
    landmark.setAttribute("aria-labelledby",pageHeading.id);
  }else landmark.removeAttribute("aria-labelledby");
  const calendarReturn=page==="calendar"&&mode==="route"?restoreCalendarReturn():null;
  // Cycle 6 (124): sirf khula section render hota hai
  ({dashboard:renderDash,queue:renderPosts,calendar:renderCal,outreach:renderOutreach,inbox:renderInbox,
    contacts:()=>window.OmniContacts?.render(),competitors:()=>window.OmniCompetitors?.render(),
    assistant:()=>window.OmniAssistant?.enter(),sites:()=>window.OmniSites?.render(),campaigns:()=>window.OmniCampaigns?.render(),
    accounts:renderAccounts,analytics:renderStats,whatsapp:renderWhatsApp,comments:paintCommentsSignIn,library:()=>{renderBio();renderCustomItems();renderLibrary();window.OmniComposerMedia?.refreshLibrary();}}[page]||(()=>{}))();
  if(["outreach","dashboard","inbox"].includes(page)&&backend.token)refreshOutreachBlocks();
  if(page==="whatsapp"){if(cleanWaUrl(store.get("sm-whatsapp-url","")))checkWhatsApp();else paintWaStatus("Status not checked. Save a companion URL or choose Check again to test "+WA_DEFAULT_URL+".",null,"unchecked");window.OmniWhatsAppInbox?.enter();}
  else window.OmniWhatsAppInbox?.leave();
  if(page==="connect")loadConnections();
  if(page==="team"){inviteEntryVisit++;inviteEntryFocus=!!entryTarget();paintTeamInviteReturn();loadTeam();}
  if(page==="queue"){loadPublishQueue();loadShareLinks();if(backend.token)refreshWorkspaceOnFocus();}
  if(page==="calendar"&&backend.token)refreshWorkspaceOnFocus();
  if(page==="composer"){syncPlatformPicker();renderComposerWorkspace();renderCustomItems();window.__queueTimeHint?.();}
  if(page==="settings"){paintEntrySettings();window.__queueTimeSettings?.();}
  window.OmniTasks?.mount(page);
  syncBottom(name);
  if(name==="settings")requestAnimationFrame(()=>{
    if(currentSection!=="settings")return;
    const target=document.getElementById("settings-title");
    if(entryTarget())window.scrollTo({top:0,behavior:"instant"});
    else target?.scrollIntoView({block:"start"});
    target?.focus({preventScroll:true});
  });
  else if(name==="assistant")requestAnimationFrame(()=>{
    if(currentSection==="assistant")document.getElementById("assistant-title")?.focus({preventScroll:true});
  });
  else if(restoreAccountsFocus)requestAnimationFrame(()=>{
    if(currentSection==="accounts")document.getElementById("accounts-title").focus({preventScroll:true});
  });
  else if(page==="connect")requestAnimationFrame(()=>{
    if(currentSection!=="connect")return;
    window.scrollTo({top:0,behavior:"instant"});
    document.getElementById("connections-title").focus({preventScroll:true});
  });
  else if(calendarReturn&&scroll)requestAnimationFrame(()=>{
    if(currentSection==="calendar"&&location.hash==="#calendar")focusCalendarReturn(calendarReturn);
  });
  else if(page==="comments")requestAnimationFrame(()=>{
    if(currentSection!=="comments")return;
    window.scrollTo({top:0,behavior:"instant"});
    document.getElementById("comments-title").focus({preventScroll:true});
  });
  else if(page==="inbox")requestAnimationFrame(()=>{
    if(!secEl.classList.contains("active"))return;
    window.scrollTo({top:0,behavior:"instant"});
    document.getElementById("manual-inbox-title").focus({preventScroll:true});
  });
  else if(page==="queue"&&queueEntryPostId)requestAnimationFrame(()=>{
    if(currentSection==="queue"&&queueEntryPostId===queuePost){
      window.scrollTo({top:0,behavior:"instant"});
      document.getElementById("q-day-scope").focus({preventScroll:true});
    }
  });
  else if(scroll)window.scrollTo({top:0,behavior:"instant"});
}
function visitNavSection(button,event){
  openSection(button.dataset.s);
  if(event.isTrusted&&event.detail===0)document.getElementById("main").focus({preventScroll:true});
}
document.getElementById("nav").addEventListener("click",e=>{
  const b=e.target.closest("button[data-s]");if(b)visitNavSection(b,e);
});
let incomingInvite=null;
const INVITE_LANDING_KEY="sm-invite-landing-v2";
function inviteServer(raw){
  if(!raw)return "";
  try{
    const u=new URL(raw);
    if((u.protocol!=="https:"&&!(u.protocol==="http:"&&["localhost","127.0.0.1"].includes(u.hostname)))
      ||u.username||u.password||u.hash||u.search)return "";
    return u.origin+u.pathname.replace(/\/+$/,"").replace(/\/api$/i,"");
  }catch(e){return "";}
}
function inviteContext(ws,token,server,until,registrationClosed=false){
  return serverId(ws)&&typeof token==="string"&&/^[A-Za-z0-9_-]{8,200}$/.test(token)
    &&Number(until)>Date.now()?{ws:serverId(ws),token,server:inviteServer(server),until:Number(until),registrationClosed:registrationClosed===true}:null;
}
function inviteAction(area,label,handler){
  const button=document.createElement("button");button.type="button";button.className="ghost small";
  button.textContent=label;button.addEventListener("click",handler);area.appendChild(button);
}
function clearIncomingInvite(){
  incomingInvite=null;
  try{sessionStorage.removeItem(INVITE_LANDING_KEY);}catch(e){}
  for(const id of ["team-accept-ws","team-accept-token"])document.getElementById(id).value="";
  paintIncomingInvite();
}
function paintInviteRegistration(){
  const register=document.getElementById("be-register-btn"),status=document.getElementById("be-status");
  if(!status||!register)return;
  let notice=document.getElementById("invite-registration-note");
  if(!notice){
    notice=document.createElement("p");notice.id="invite-registration-note";notice.className="sub";
    status.after(notice);
  }
  const closed=!!incomingInvite?.registrationClosed&&!!incomingInvite.server&&
    incomingInvite.server===inviteServer(document.getElementById("be-url").value);
  notice.hidden=!closed;
  if(closed&&!notice.textContent)notice.textContent="Account creation is closed on this server. Sign in with the invited email if you already have an account. Otherwise, contact the person who invited you to arrange access. This tab still has your invitation.";
  register.textContent=closed?"Retry account creation":"Create account";
}
function paintTeamLayout(){
  const local=document.getElementById("team-local-panel"),shared=document.getElementById("team-shared-panel");
  const signedIn=!!backend.token,sharedFirst=signedIn||!!incomingInvite;
  const first=sharedFirst?shared:local;
  if(first.parentElement.firstElementChild!==first)first.parentElement.prepend(first);
  document.getElementById("emp-open").className=sharedFirst?"ghost":"btn";
  document.getElementById("team-server-entry").hidden=sharedFirst;
  document.getElementById("team-role-explainer").hidden=!signedIn;
  document.getElementById("team-ws-name").hidden=!signedIn;
  document.getElementById("team-members-title").hidden=!signedIn;
  document.getElementById("team-list").hidden=!signedIn;
  if(!signedIn)document.getElementById("team-status").textContent=incomingInvite
    ?"Use the sign-in action in your invitation below.":"Sign in to invite teammates and manage shared workspace access.";
}
function paintIncomingInvite(){
  paintTeamLayout();
  paintInviteRegistration();
  const det=document.getElementById("team-accept-details");
  let panel=document.getElementById("invite-landing-note");
  if(!panel){panel=document.createElement("div");panel.id="invite-landing-note";det.appendChild(panel);}
  det.classList.toggle("pending-invite",!!incomingInvite);
  det.querySelector("summary").textContent=incomingInvite?"Join the invited workspace":"Have an invitation? Join a workspace";
  const joinButton=det.querySelector('[data-act="acceptInvite"]');
  joinButton.hidden=!!incomingInvite&&!backend.token;
  det.querySelector(".row").hidden=!!incomingInvite&&!backend.token;
  panel.replaceChildren();
  const info=document.createElement("p");info.className="sub";
  const current=backend.token?backend.email:"";
  info.textContent=(incomingInvite?"Invitation for workspace "+incomingInvite.ws+". ":"")+
    (incomingInvite?.server?"Server: "+incomingInvite.server+". ":"")+
    (current?"Signed in as "+current+". Use the email named on the invitation.":incomingInvite?.registrationClosed?"Sign in with the email named on the invitation. Account creation on this server was closed.":"Sign in or create an account using the email named on the invitation.");
  panel.appendChild(info);
  if(incomingInvite&&!current){
    const recovery=document.createElement("p");recovery.className="sub";
    recovery.textContent="If this server does not allow account creation and you do not already have an account, contact the person who invited you to arrange access. Keep this invitation link so you can return after signing in.";
    panel.appendChild(recovery);
  }
  inviteAction(panel,current?"Use another account":incomingInvite?.registrationClosed?"Sign in to invited account":"Sign in or create account",async()=>{
    const given=incomingInvite?.server;
    if(given&&given!==inviteServer(backend.url)
      &&!(await askConfirm("Use the invitation’s server in Settings? "+given+" Only enter your password if you trust this address.",{safeDefault:true})))return;
    openSettings();
    if(given)document.getElementById("be-url").value=given;
    paintInviteRegistration();
    requestAnimationFrame(()=>document.getElementById("be-email").focus({preventScroll:true}));
  });
  if(incomingInvite)inviteAction(panel,"Dismiss invitation",()=>{
    clearIncomingInvite();det.open=false;
    if(currentSection==="team")document.getElementById(backend.token?"workspace-access-title":"emp-open").focus();
  });
}
function restoreIncomingInvite(){
  if(!incomingInvite){
    try{const d=JSON.parse(sessionStorage.getItem(INVITE_LANDING_KEY)||"null");
      if(d)incomingInvite=inviteContext(d.ws,d.token,d.server,d.until,d.registrationClosed);}catch(e){}
  }
  if(!incomingInvite)return;
  if(incomingInvite.until<=Date.now()){clearIncomingInvite();return;}
  document.getElementById("team-accept-ws").value=incomingInvite.ws;
  document.getElementById("team-accept-token").value=incomingInvite.token;
  document.getElementById("team-accept-details").open=true;
  const inviteAddress=document.getElementById("be-url");
  if(currentSection==="settings"&&!backend.token&&incomingInvite.registrationClosed&&
    incomingInvite.server&&inviteAddress&&!inviteAddress.value.trim())inviteAddress.value=incomingInvite.server;
  paintIncomingInvite();
  requestAnimationFrame(()=>{
    if(currentSection!=="team"||!incomingInvite)return;
    const target=document.getElementById("team-accept-details");
    target.scrollIntoView({block:"center"});
    target.querySelector("summary").focus({preventScroll:true});
  });
}
function applyInviteHash(){
  const h=location.hash||"";
  if(!h.startsWith("#team?"))return false;
  const q=new URLSearchParams(h.slice(6)),suggested=q.get("be");
  const sameLink=incomingInvite?.token===q.get("invite_token")&&String(incomingInvite.ws)===q.get("invite_ws")&&
    incomingInvite.server===inviteServer(suggested);
  const next=inviteContext(q.get("invite_ws"),q.get("invite_token"),suggested,Date.now()+30*60*1000,sameLink&&incomingInvite.registrationClosed);
  if(!next||(suggested&&!next.server)){clearIncomingInvite();openSection("team",{mode:"replace"});toast("This invitation link is incomplete or uses an invalid server address.");return true;}
  incomingInvite=next;
  try{sessionStorage.setItem(INVITE_LANDING_KEY,JSON.stringify(next));}catch(e){}
  openSection("team",{mode:"replace"});restoreIncomingInvite();
  toast("Invitation details are ready. Use the intended email and select Join workspace.");
  return true;
}
// First-party browser link intake. Fragment parameters do not travel in HTTP.
function webpageDraftSource(raw,titleRaw=""){
  const source=raw.trim(),title=titleRaw.trim();
  if(source.length>1200||title.length>160||hasBadChars(source+title)
    ||/[\s\\<>]/.test(source)||/[\r\n\t]/.test(title)||!/^https:\/\/[^/]/i.test(source))return null;
  try{
    const parsed=new URL(source),host=parsed.hostname;
    if(parsed.protocol!=="https:"||parsed.username||parsed.password||parsed.port
      ||!/^[a-z0-9][a-z0-9.-]*\.[a-z][a-z0-9-]*$/i.test(host.replace(/\.$/,""))
      ||/\.(local|localhost|internal|lan|home|test)$/i.test(host.replace(/\.$/,""))
      ||[...parsed.searchParams.keys()].some(key=>/^(x-(amz|goog)-|.*(token|password|secret|signature)|api[-_]?key$|code$|sig$|session$|ticket$|auth$)/i.test(key)))return null;
    return {source,title,caption:title?title+"\n"+source:source};
  }catch{return null;}
}
function webpageDraftBlock(){
  try{
    const session=JSON.parse(localStorage.getItem("sm-backend")||"null");
    if(backend.token||session?.token||localOwnerScope())return "Use a separate browser profile without signing in to start from this link. The current sign-in or browser data will not change.";
    if(storageRecoveryPending||personalDraftConflict||readPersonalDraftRaw()!==personalDraftBase)
      return "Your browser draft changed. Reload Compose and review it before trying again.";
    if(editId||addPostBusy||document.getElementById("p-workspace").value||window.__pendingDraft
      ||readPersonalDraftRaw()||localStorage.getItem("sm-composer-draft")||draftHasContent(collectComposerDraft())
      ||window.OmniComposerMedia?.getItems?.().length||waitForDeviceAttachment())
      return "Your current draft or edit is still open. Save it to Queue or finish editing before starting a new draft.";
    return "";
  }catch{return "Browser storage could not be checked. Your current data will not change.";}
}
let webpageDraftVisit=0;
async function reviewWebpageDraft(offer,visit){
  const panel=document.createElement("div");
  const summary=document.createElement("label"),value=document.createElement("textarea");
  summary.className="flabel";summary.textContent="Webpage title and source";value.readOnly=true;value.rows=3;
  value.dir="auto";value.value=offer.caption;summary.append(value);
  const copy=document.createElement("button");
  copy.type="button";copy.className="ghost";copy.textContent="Copy text and link";
  copy.addEventListener("click",()=>copyText(offer.caption,"Webpage text copied.",null,value));
  const feedback=document.createElement("p");feedback.className="hintline";feedback.setAttribute("role","status");
  panel.append(summary,copy,feedback);
  const route=location.href,scope=personalBrowserMutationScope();
  const blocked=webpageDraftBlock();
  let saved;
  feedback.textContent=blocked||"Only this title and link will enter a Personal draft. Nothing is fetched, scheduled or sent.";
  await askConfirm("Review this webpage for Compose",{details:panel,safeDefault:true,
    okLabel:blocked?"Close":"Start Personal draft",beforeAccept:()=>{
      if(blocked)return true;
      if(visit!==webpageDraftVisit||route!==location.href||!scope||scope!==personalBrowserMutationScope()){
        feedback.textContent="This page or browser session changed. No draft was created.";return false;
      }
      const current=webpageDraftBlock();
      if(current){feedback.textContent=current;return false;}
      try{
        if(needsWorkspaceSetup("composer")&&!chooseManualPublishing()){
          feedback.textContent="Browser storage is unavailable. Copy the link or allow storage and try again.";return false;
        }
        const draft=safeBackupDraft({platform:document.getElementById("p-platform").value,text:offer.caption,
          tz:document.getElementById("p-tz").value,status:"draft"});
        if(!draft){feedback.textContent="Choose a valid platform in Compose before trying again.";return false;}
        const savedAt=Date.now(),raw=JSON.stringify({...draft,savedAt});
        localStorage.setItem(PERSONAL_DRAFT_KEY,raw);
        personalDraftBase=raw;draftSavedAt=savedAt;draftSaveFault=false;composerChangedOnPage=true;
        saved=draft;
        return true;
      }catch{
        feedback.textContent="Could not save the draft in this browser. The link is still here to copy.";return false;
      }
    }});
  if(!saved)return;
  openSection("composer",{mode:"replace"});
  applyComposerDraft(saved);
  const recipient=document.getElementById("p-account");
  if([...recipient.options].some(o=>o.value===""))recipient.value="";
  document.getElementById("p-text").focus();renderNavCounts();paintComposerReview();renderPreview();
  toast("Personal draft opened with the source link. Nothing was queued or sent.");
}
function applyWebpageDraftHash(){
  const prefix="#composer?web_link=";
  if(!location.hash.startsWith(prefix))return false;
  const visit=++webpageDraftVisit;
  const q=location.hash.length<=7000?new URLSearchParams(location.hash.slice("#composer?".length)):null;
  const offer=q&&q.getAll("web_link").length===1&&q.getAll("web_title").length<=1
    &&[...q.keys()].every(key=>key==="web_link"||key==="web_title")
    ?webpageDraftSource(q.get("web_link")||"",q.get("web_title")||""):null;
  openSection("composer",{mode:"replace"});
  if(offer)void reviewWebpageDraft(offer,visit);
  else toast("Use a public HTTPS webpage link without sign-in credentials or access parameters.");
  return true;
}
function mountWebpageDraftTool(){
  const toolbar=document.getElementById("lib-search").closest(".toolbar");
  const tool=document.createElement("details");tool.id="webpage-draft-tool";tool.className="workspace-form-band";
  tool.innerHTML=`<summary>Webpage draft link</summary>
    <p class="sub mt2">Make a link that opens a webpage title and URL for review in Personal Compose. Anyone with the preview link can read what you type here. Use only a public page.</p>
    <form novalidate>
      <label class="flabel" for="webpage-source">Public HTTPS webpage</label>
      <input id="webpage-source" type="url" placeholder="https://example.com/article" maxlength="1200" autocomplete="off" spellcheck="false">
      <label class="flabel mt2" for="webpage-title">Page title (optional)</label>
      <input id="webpage-title" maxlength="160" autocomplete="off">
      <div class="row mt2"><button type="submit" class="ghost">Create and copy preview link</button></div>
      <p class="hintline" role="status" id="webpage-link-help" hidden></p>
      <div id="webpage-result" hidden><label class="flabel" for="webpage-copy-value">Preview link</label>
      <textarea readonly id="webpage-copy-value" rows="2"></textarea></div>
    </form>`;
  toolbar.after(tool);
  const status=tool.querySelector("#webpage-link-help"),
    source=tool.querySelector("#webpage-source"),title=tool.querySelector("#webpage-title"),
    result=tool.querySelector("#webpage-result"),field=tool.querySelector("#webpage-copy-value");
  const report=msg=>{status.hidden=!msg;status.textContent=msg;};
  tool.querySelector("form").addEventListener("input",event=>{
    if(event.target!==source&&event.target!==title)return;
    report("");result.hidden=true;field.value="";
  });
  tool.querySelector("form").addEventListener("submit",event=>{
    event.preventDefault();
    const parsed=webpageDraftSource(source.value,title.value);
    if(!parsed){
      report("Enter a public HTTPS page without sign-in credentials or access parameters.");source.focus();return;
    }
    if(!["http:","https:"].includes(location.protocol)){
      report("Open OmniSocial from its web address to make a portable preview link.");return;
    }
    const link=new URL(location.pathname,location.origin),data=new URLSearchParams({web_link:parsed.source});
    if(parsed.title)data.set("web_title",parsed.title);
    link.hash="composer?"+data.toString();
    field.value=link.href;result.hidden=false;
    report("Open this link to review the text before starting a local draft.");
    copyText(field.value,"Preview link copied.",null,field);
  });
}
function mountLibraryForms(){
  function fold(id,label,...nodes){
    if(!nodes[0]||document.getElementById(id))return;
    const group=document.createElement("details"),summary=document.createElement("summary");
    group.id=id;group.className="library-disclosure";
    summary.textContent=label;
    nodes[0].before(group);
    group.append(summary,...nodes.filter(Boolean));
  }
  const bioForm=document.getElementById("bio-name")?.closest(".row");
  const copy=document.getElementById("copy-bio-btn");
  if(bioForm&&copy){
    const actions=document.createElement("div");actions.className="row library-bio-actions";
    bioForm.after(actions);
    actions.append(copy);
  }
  fold("library-bio-form","Add a bio link",bioForm);
  const itemForm=document.getElementById("custom-name")?.closest(".row");
  const itemHint=itemForm?.previousElementSibling,itemHeading=itemHint?.previousElementSibling;
  fold("library-item-form","Create a saved item",itemHint,itemForm);
  if(itemHeading?.matches("h2"))itemHeading.remove();
  fold("library-media-form","Save a media link",document.getElementById("media-name")?.closest(".row"));
  const review=document.getElementById("post-csv-review");
  const csvControls=review?.previousElementSibling,csvHint=csvControls?.previousElementSibling,csvHeading=csvHint?.previousElementSibling;
  fold("library-csv","Import and export CSV",csvHint,csvControls,review);
  if(csvHeading?.matches("h2"))csvHeading.remove();
}
function followSectionLocation(force=false){
  if(applyInviteHash()||applyWebpageDraftHash())return;
  const queuePost=queuePostFromHash(location.hash),request=queuePost?"queue":location.hash.slice(1);
  const known=request==="settings"||request==="connect"||[...document.querySelectorAll("#nav button[data-s]")].some(b=>b.dataset.s===request);
  const route=known?request:"dashboard";
  const queueScope=queuePost?{postId:queuePost}:history.state?.omniQueue;
  if(force||route!==currentSection||openedSetupFor!==entryTarget()||(route==="queue"&&!queueEntryMatches(queueScope))||
    (route==="connect"&&connectionHistoryKey(connectionScope)!==connectionHistoryKey(connectionHistoryEntry(history.state?.omniAccount))))
    openSection(route,{mode:"route",scroll:!force});
  const more=document.getElementById("more-sheet");
  if(history.state?.omniMore&&matchMedia("(max-width:760px)").matches){queueMicrotask(()=>{if(history.state?.omniMore)showMoreSheet();});}
  else if(more.open)more.close();
  if(route==="team"||route==="settings")restoreIncomingInvite();
  if(route==="settings")paintInviteRegistration();
}
window.addEventListener("popstate",()=>followSectionLocation());
window.addEventListener("hashchange",()=>followSectionLocation());

let workspaceAssignees=[],assigneeRosterToken="";
function assignmentMembers(ws){
  return backend.token&&backend.token===assigneeRosterToken
    ?workspaceAssignees.filter(m=>!ws||Number(m.workspace_id)===Number(ws)):[];
}
function workspaceAssignee(p){
  if(!p.workspace_id||!p.assignee_member_id)return null;
  return assignmentMembers(p.workspace_id).find(m=>Number(m.id)===Number(p.assignee_member_id))
    ||(backend.token?{id:p.assignee_member_id,name:"Workspace member"}:null);
}
function localAssignee(p){return p.workspace_id?null:employees.find(x=>x.id===+assignees[p.id])||null;}
function assigneeOf(p){return p.workspace_id?workspaceAssignee(p):localAssignee(p);}
function assigneeChip(p){const e=assigneeOf(p);return e?`<span class="assignee" title="Assigned to ${esc(e.name)}">${esc(e.name)}${e.is_me?" (you)":""}</span>`:"";}
let pendingAssigneeChoice=null;
function composerAssigneeScope(){return document.getElementById("p-workspace").value||"";}
function renderComposerAssignee(choice){
  const sel=document.getElementById("p-assignee"),ws=composerAssigneeScope();
  const old=sel.dataset.workspace===ws?sel.value:"";
  sel.dataset.workspace=ws;
  if(choice!==undefined)pendingAssigneeChoice={ws,value:String(choice||"")};
  if(pendingAssigneeChoice?.ws!==ws)pendingAssigneeChoice=null;
  const desired=pendingAssigneeChoice?.value??old;
  const values=ws?assignmentMembers(ws).map(e=>({id:Number(e.id),name:e.name+(e.is_me?" (you)":"")}))
    :employees;
  sel.innerHTML='<option value="">Unassigned</option>'+values.map(e=>`<option value="${e.id}">${esc(e.name)}</option>`).join("");
  if(values.some(e=>String(e.id)===desired)){sel.value=desired;pendingAssigneeChoice=null;}
  else if(!ws||assigneeRosterToken===backend.token)pendingAssigneeChoice=null;
  const p=editId?posts.find(x=>x.id===editId):null;
  const assignedEdit=ws&&p&&p.workspace_id&&!workspaceManager(ws)&&p.author_id
    &&p.author_id!==sessionUserId&&p.user_id!==sessionUserId;
  const unavailable=ws&&(!backend.token||assigneeRosterToken!==backend.token||workspaceRole(ws)==="viewer");
  sel.disabled=Boolean(assignedEdit||unavailable);
  const add=document.getElementById("p-add-employee");add.hidden=Boolean(ws);
  let manage=document.getElementById("p-team-members");
  if(!manage){manage=document.createElement("button");manage.type="button";manage.className="ghost";manage.id="p-team-members";
    manage.textContent="View workspace members";manage.addEventListener("click",openAssigneeWorkspace);add.after(manage);}
  manage.hidden=!ws;
}
function openAssigneeWorkspace(){
  const ws=Number(composerAssigneeScope());if(!ws||!workspaceRole(ws))return;
  saveComposerDraft();workspaceId=ws;teamMembers=[];
  void window.OmniAutomationsUI?.loadCustomers();
  try{localStorage.setItem("sm-workspace-id",String(ws));}catch(e){}
  openSection("team");
}
const assigneeFilterKey=()=>"sm-assignee-filter-v2|"+(backend.token?(backend.url+"|"+backend.email):"local");
function saveAssigneeFilter(value){
  try{if(value)sessionStorage.setItem(assigneeFilterKey(),value);else sessionStorage.removeItem(assigneeFilterKey());}catch(e){}
}
function renderAssigneeFilter(workspace){
  const el=document.getElementById("q-assignee");if(!el)return;
  let wanted=el.value;
  if(!wanted)try{wanted=sessionStorage.getItem(assigneeFilterKey())||"";}catch(e){}
  const scope=Number(workspace)||0;
  const includeLocal=!workspace||workspace==="personal";
  const includeWorkspace=workspace!=="personal"&&!!backend.token;
  const roster=includeWorkspace?assignmentMembers(scope):[];
  el.innerHTML='<option value="">All assignees</option><option value="none">Unassigned</option>'+
    (roster.some(m=>m.is_me)?'<option value="mine">Assigned to me</option>':"")+
    (includeLocal?employees.map(e=>`<option value="${e.id}">${esc(e.name)} (local)</option>`).join(""):"")+
    roster.map(m=>`<option value="w:${serverId(m.id)}">${esc(m.name)}${scope?"":" · "+esc(workspaces.find(w=>Number(w.id)===Number(m.workspace_id))?.name||"Workspace")}</option>`).join("");
  el.value=[...el.options].some(o=>o.value===wanted)?wanted:"";
  el.hidden=!roster.length&&!(includeLocal&&employees.length);
}
function queueMatchesAssignee(post,filter){
  if(!filter)return true;
  if(filter==="none")return post.workspace_id?!post.assignee_member_id:!localAssignee(post);
  if(filter==="mine")return Boolean(workspaceAssignee(post)?.is_me);
  if(filter.startsWith("w:"))return Boolean(post.workspace_id&&"w:"+post.assignee_member_id===filter);
  return !post.workspace_id&&String(assignees[post.id]||"")===filter;
}
function setQueueAssignee(){
  saveAssigneeFilter(document.getElementById("q-assignee").value);renderPosts();
}
function toggleMyAssignments(){
  const select=document.getElementById("q-assignee");
  if(![...select.options].some(o=>o.value==="mine"))return;
  select.value=select.value==="mine"?"":"mine";setQueueAssignee();
}
function assigneesWith(ids,empId){
  const want=empId&&employees.some(x=>x.id===+empId)?+empId:0;
  const next={...assignees};
  for(const postId of ids){if(want)next[String(postId)]=want;else delete next[String(postId)];}
  return next;
}
function setAssignee(postId,empId){
  const next=assigneesWith([postId],empId);
  if(JSON.stringify(next)===JSON.stringify(assignees))return true;
  if(!store.set("sm-assign",next))return false;
  assignees=next;return true;
}
const workspaceRole=id=>backend.token&&workspaces.find(w=>Number(w.id)===Number(id))?.role||"";
const workspaceManager=id=>["owner","admin"].includes(workspaceRole(id));
function canEditPost(p){
  if(!p?.workspace_id)return true;
  const role=workspaceRole(p.workspace_id);
  if(!p.server_id)return false;
  if(role==="owner"||role==="admin")return true;
  if(role==="editor"&&["draft","review"].includes(p.status)&&workspaceAssignee(p)?.is_me)return true;
  return role==="editor"&&!!sessionUserId&&[p.author_id,p.user_id].some(id=>Number(id)===sessionUserId);
}
function viewPost(p){
  let dialog=document.getElementById("readonly-post");
  if(!dialog){
    dialog=document.createElement("dialog");dialog.id="readonly-post";dialog.className="ask employee-dialog";dialog.setAttribute("aria-label","Read-only post");
    dialog.innerHTML='<div class="ask-pad"><h2 class="sheet-title">Read-only post</h2><p class="desc" data-post-meta></p><label class="flabel">Caption<textarea readonly data-post-caption></textarea></label><p class="desc" data-post-comment></p><div class="ask-actions"><button type="button" class="btn">Close</button></div></div>';
    dialog.querySelector("button").addEventListener("click",()=>dialog.close());
    dialog.addEventListener("click",e=>{if(e.target===dialog)dialog.close();});
    document.body.append(dialog);
  }
  dialog.querySelector("[data-post-meta]").textContent=[p.platform,p.account,p.date,p.time,STATUS_LABEL[p.status]].filter(Boolean).join(" · ");
  dialog.querySelector("[data-post-caption]").value=effectiveVariant(p);
  dialog.querySelector("[data-post-comment]").textContent=p.comment?"First comment: "+p.comment:"";
  if(!dialog.open)dialog.showModal();
  dialog.querySelector("button").focus();
}
function deviceVideoItem(items){
  const item=Array.isArray(items)&&items.length===1?items[0]:null;
  return item?.kind==="video"&&/^[a-z0-9_-]{1,110}$/i.test(item.assetId||"")&&
    ["opfs","idb"].includes(item.storage)&&typeof item.mime==="string"&&
    item.mime.startsWith("video/")&&Object.hasOwn(LOCAL_MEDIA_EXTENSIONS,item.mime)&&
    Number.isSafeInteger(item.size)&&item.size>0&&item.size<=100*1024*1024?item:null;
}
const localQueueVideo=p=>isLocalPersonalPost(p)?deviceVideoItem(p.media_items):null;
function deviceImageItem(items,preview){
  const item=Array.isArray(items)&&items.length===1?items[0]:null;
  return item?.kind==="image"&&/^[a-z0-9_-]{1,110}$/i.test(item.assetId||"")&&
    ["opfs","idb"].includes(item.storage)&&typeof item.mime==="string"&&
    item.mime.startsWith("image/")&&Object.hasOwn(LOCAL_MEDIA_EXTENSIONS,item.mime)&&
    Number.isSafeInteger(item.size)&&item.size>0&&item.size<=100*1024*1024&&
    item.src===preview&&/^data:image\//i.test(preview)&&localMediaExtension(preview)?item:null;
}
const localQueueImage=p=>isLocalPersonalPost(p)?deviceImageItem(p.media_items,p.media):null;
const queueImageKey=p=>{
  const item=p&&localQueueImage(p);
  return item?JSON.stringify([item.assetId,item.storage,item.mime,item.size,item.src]):"";
};
function queueImageHandoff(post,selectable){
  const id=numId(post.id);
  if(!selectable)return `<p class="desc mt2"><a href="#queue?post=${id}">Open image in Queue</a></p>`;
  return `<div class="meta mt2"><span data-queue-photo-status role="status">Original files stay in the browser that saved them.</span><button type="button" class="plain" data-act="downloadPostMedia" data-ev="click" data-args='[${id}]'>Download original image</button><button type="button" class="plain" data-act="downloadPostMedia" data-ev="click" data-args='[${id},true]'>Download preview</button></div>`;
}
const legacyVideoPoster=p=>isLocalPersonalPost(p)&&["video","reel"].includes(p.post_type)&&
  !localQueueVideo(p)&&/^data:image\//i.test(p.media||"");
const missingOriginalVideo="The original video is no longer in this browser. Reattach it or use a direct video link.";
function readyMediaIssue(post,{local=!post.workspace_id&&!post.server_id}={}){
  if(local&&post.post_type==="reel"&&deviceVideoItem(post.media_items))
    return "Check this device video individually before marking the post Ready.";
  return globalThis.OmniPostMedia?.readinessIssue(post,{local}) ??
    (post.post_type==="reel"?"Video requirements did not load. Reload or keep this post as a draft.":"");
}
function teamStatusBlock(p,next){
  if(validTeamVideoId(p.team_video_asset_id)&&next!=="draft")return "Remove the private Team video in Compose before changing this draft’s status.";
  if(!p.workspace_id)return "";
  if(!backend.token||!p.server_id)return "Sign in and load this team post before changing its status.";
  const role=workspaceRole(p.workspace_id);
  if(role==="owner"||role==="admin")return "";
  if(role==="editor"&&!canEditPost(p))return "Only the author or a workspace manager can edit this post.";
  if(role==="editor"&&p.status==="draft"&&next==="review")return "";
  if(role==="editor"&&p.status==="review")return "Waiting for an admin or owner.";
  if(role==="editor")return "Only an admin or owner can make this change.";
  if(role==="viewer")return "You have view-only access to this workspace.";
  return "Workspace permissions are not loaded.";
}
function canUseReadyAccount(platform,handle,scope=null){
  if(!backend.token||isManualConnection(platform))return true;
  if(scope&&Number(scope)!==Number(workspaceId))return false;
  return !!handle&&accountConnectionStatus(platform,handle)==="connected";
}
function queueAccountAvailable(p){
  if(!canUseReadyAccount(p.platform,p.account,p.workspace_id))return false;
  return !!savedPostAccount(p)||!!(backend.token&&connFor(p.platform,p.account)?.status==="connected");
}
function savedPostAccount(p){
  return p.account?PLATFORMS.find(a=>basePlatform(a.name)===p.platform&&sameAccount(a.user,p.account)):null;
}
function isLocalPersonalPost(p){return !p.server_id&&!p.workspace_id;}
function manualQueueThreadParts(p){
  return p&&isLocalPersonalPost(p)&&!isMessageOnly(p.platform)&&p.status!=="posted"
    ?sanitizeRichPostFields(p).thread_items||[]:[];
}

const knownHttpsImage=value=>/\.(png|jpe?g|gif|webp|avif)(\?|#|$)/i.test(value)&&safeUrl(value).startsWith("https:");
function personalSingleImageAlt(p){
  if(!p||!isLocalPersonalPost(p)||["reel","video","carousel"].includes(p.post_type)||
     p.media_items?.length>1||p.media_items?.[0]?.kind==="video")return "";
  return /^data:image\//i.test(p.media||"")||knownHttpsImage(p.media||"")?primaryMediaAlt(p):"";
}
const isMessageOnly=platform=>platform==="WhatsApp Business";
const WHATSAPP_DRAFT_ONLY="WhatsApp uses messages and templates. Save this as a draft or open WhatsApp Automation.";
const waComposerLink=`<button type="button" class="ghost" data-act="openSection" data-ev="click" data-args='["whatsapp"]'>Open WhatsApp Automation</button>`;
const MANUAL_POST_HISTORY="Publication recorded manually";
let heldDeliveryPosts=new Set();
const channelHolds=new Map();
function postChannelHold(post){
  if(post.status!=="ready"||!backend.token||!post.server_id)return "";
  const entry=channelHolds.get(Number(post.server_id));
  if(!entry||Number(entry.workspace_id||0)!==Number(post.workspace_id||0)||
    entry.platform!==post.platform||!sameAccount(entry.account||"",post.account||"")||
    entry.date!==post.date||(entry.time||"")!==(post.time||"")||
    (entry.timezone||"Asia/Karachi")!==(post.timezone||"Asia/Karachi"))return "";
  return entry.reason==="paused"?"Publishing paused. An owner or admin can resume this channel in Connections.":
    entry.reason==="missed"?"This time passed before publishing resumed. Choose a future time in Edit.":
    entry.reason==="retired"?"The workspace that held this post changed. Choose a new future time in Edit.":"";
}
const isDeliveryHeld=p=>Boolean(p?.server_id&&backend.token&&heldDeliveryPosts.has(Number(p.server_id)));
// A past planning date or an unconfirmed delivery is not an overdue schedule.
const isOverdueReadyPost=p=>p.status==="ready"&&!isMessageOnly(p.platform)&&!isDeliveryHeld(p)&&postDueMs(p)<Date.now();
const hasQueueCarousel=p=>p.post_type==="carousel"&&isLocalPersonalPost(p)&&Array.isArray(p.media_items)&&p.media_items.length>=2;
function queueCarouselHandoff(p){
  const slides=p.media_items;
  return `<details class="desc mt2"><summary>Open carousel media (${slides.length})</summary>
    <p>Use these slides in order. Nothing is posted from this list.</p>
    <ol class="queue-carousel-assets">${slides.map((item,index)=>{
      const name=esc(item.name);
      const href=item.assetId?"":safeUrl(item.src);
      const action=item.assetId||localMediaExtension(item.src)
        ?`<button type="button" class="plain" data-act="downloadQueueSlide" data-ev="click" data-args='[${numId(p.id)},${index}]'>Download slide ${index+1}</button>`
        :href?`<a class="plain" href="${esc(href)}" target="_blank" rel="noopener noreferrer">Open slide ${index+1} link</a>`
        :"<span>File unavailable</span>";
      return `<li><span>${name}</span> ${action}</li>`;
    }).join("")}</ol></details>`;
}
function downloadQueueSlide(id,index){
  const post=posts.find(p=>p.id===id&&p.post_type==="carousel"&&isLocalPersonalPost(p));
  const item=post?.media_items?.[index];
  if(!item||(!item.assetId&&!localMediaExtension(item.src))||!window.OmniComposerMedia?.downloadFullAsset)
    return toast("No downloadable file is saved for this slide.");
  return window.OmniComposerMedia.downloadFullAsset(item.assetId,item.src,item.name);
}
function openHostedCarousel(id){
  const post=posts.find(p=>p.id===id);
  if(!post?.server_id||!post.workspace_id||post.post_type!=="carousel"||!backend.token||!workspaceRole(post.workspace_id))return;
  const opened=personalSyncScope(),epoch=authEpoch,openingWorkspace=workspaceId;
  window.OmniHostedCarousel?.open({
    postId:post.server_id,
    mayEdit:canEditPost(post)&&["draft","review"].includes(post.status),
    session:personalSyncScope,
    request:beFetch,
    confirmDiscard:message=>askConfirm(message,{safeDefault:true}),
    onReviewReceipt:receipt=>{
      if(opened!==personalSyncScope()||epoch!==authEpoch||openingWorkspace!==workspaceId
          ||!workspaceManager(post.workspace_id)||receipt?.post_id!==post.server_id||receipt.workspace_id!==post.workspace_id
          ||!/^[a-f0-9]{64}$/.test(receipt.previous||"")||!/^[a-f0-9]{64}$/.test(receipt.current||"")
          ||receipt.current===receipt.previous)return false;
      const card=posts.find(row=>row.id===id&&row.server_id===receipt.post_id&&row.workspace_id===receipt.workspace_id
        &&row.status==="review"&&row.post_type==="carousel"&&row.review_decision_version===receipt.previous);
      if(!card)return false;
      // Keep the exact committed revision as observed in this dialog, not any later revision from a fresh GET.
      card.review_decision_version=receipt.current;
      return true;
    },
  });
}
function syncedPersonalReadyPost(p){
  return !isMessageOnly(p.platform)&&p.status==="ready"&&!p.workspace_id&&!!serverId(p.server_id);
}
function postHTML(p,selectable,canPrioritize=false){
  /* Cycle 30 (759): 70,000 wala caption queue/dashboard mein poora
     nahi chapta, mobile sust ho jata tha. Poora Edit/Copy for details. */
  const effText=effectiveVariant(p); /* Cycle 32 (810): card wahi dikhata hai jo publish hogi */
  const shownText=charCount(effText)>600?sliceChars(effText,600)+"… (open Edit or Copy for the full caption)":effText;
  const heldDelivery=isDeliveryHeld(p);
  const channelNote=heldDelivery?"":postChannelHold(p);
  const timeNote=p.status==="posted"?"":clockProblem(p);
  const messageOnly=isMessageOnly(p.platform);
  const syncedPersonalReady=syncedPersonalReadyPost(p);
  const reviewServerDelivery=heldDelivery||syncedPersonalReady;
  const manualReady=!messageOnly&&p.status==="ready"&&(isLocalPersonalPost(p)||!!p.youtube_title);
  const manualCopyReady=manualReady||syncedPersonalReady;
  const exactProfile=manualReady?savedPostAccount(p):null;
  const manualRecorded=p.status==="posted"&&isLocalPersonalPost(p);
  const manualUrl=exactProfile?profileUrl(exactProfile):"";
  const photoAlt=personalSingleImageAlt(p);
  const editable=canEditPost(p);
  const manages=editable&&(!p.workspace_id||workspaceManager(p.workspace_id)||[p.author_id,p.user_id].some(id=>Number(id)===sessionUserId));
  const title=selectable?p.youtube_title||"":"";
  const threadParts=selectable?manualQueueThreadParts(p):[];
  const shownComment=p.comment&&charCount(p.comment)>300?sliceChars(p.comment,300)+"…":p.comment;
  const next=p.status==="draft"?"review":p.status==="review"?"ready":p.status==="ready"?"posted":"draft";
  const statusBlock=teamStatusBlock(p,next);
  const privateVideo=validTeamVideoId(p.team_video_asset_id);
  const teamCarousel=!!p.workspace_id&&p.post_type==="carousel";
  const reviewContext=messageOnly?WHATSAPP_DRAFT_ONLY:p.status!=="review"?"":p.workspace_id
    ?"Workspace review. "+(statusBlock||(teamCarousel?"Review the shared slides and request changes here. Automatic publishing is not available.":"An admin or owner can review this post and mark it ready."))
    :"Local review marker. No reviewer was notified.";
  const teamDecision=!!p.workspace_id&&p.status==="review"&&!statusBlock;
  const lastReviewDecision=p.workspace_id&&p.status==="draft"
    ?(p.history||[]).slice().reverse().find(h=>h.what?.startsWith("Changes requested:")||h.what==="Approved for publishing"):null;
  const changeNote=lastReviewDecision?.what?.startsWith("Changes requested:")?lastReviewDecision.what:"";
  const carouselHandoff=hasQueueCarousel(p)?(selectable?queueCarouselHandoff(p):
    `<p class="desc mt2"><a href="#queue?post=${numId(p.id)}">See Carousel slides in Queue</a></p>`):"";
  const statusLabel=manualReady?"Mark as posted":p.workspace_id&&p.status==="draft"?"Submit for review":"Change status";
  return `<div class="item${selectable&&selectedPosts.has(p.id)?" selected":""}" data-post-id="${numId(p.id)}">${selectable?`<input type="checkbox" class="pick" aria-label="Select post" ${selectedPosts.has(p.id)?"checked":""} data-act="toggleSelect" data-ev="change" data-args='[${numId(p.id)},"$checked"]'>`:""}${selectable&&editable?'<span class="draghandle" draggable="true" title="Drag to reorder, or use the move buttons" aria-hidden="true">⠿</span>':""}<div class="main">
    <div class="meta"><span>${esc(p.platform)}${p.account?" — "+esc(p.account):""}</span>${p.workspace_id?`<span class="badge review">Team: ${esc(p.workspace_name||("workspace "+p.workspace_id))}</span>`:""}<span>${esc(messageOnly?"Message":({post:"Post",reel:"Reel/Short",story:"Story",carousel:"Carousel",video:"Video",text:"Text"}[p.post_type]||"Post"))}</span><span>${p.date?esc(p.date+" · "+scheduleLabel(p)):"No date"}</span>${isOverdueReadyPost(p)?'<span class="badge due">Overdue</span>':""}${assigneeChip(p)}${window.OmniChannelConnect?.renderCreationMethodBadge?.(p.creation_method)||""}<span class="badge ${esc(heldDelivery||timeNote&&p.status==="ready"?"due":p.status)}">${heldDelivery?"Delivery unconfirmed":messageOnly&&p.status!=="posted"?(p.status==="draft"?"Message draft":"Messaging only"):timeNote&&p.status==="ready"?"Schedule needs review":manualRecorded?"Posted · recorded locally":STATUS_LABEL[p.status]||esc(p.status)}</span></div>
    ${title?`<p class="desc mt2 pv-suggested-title"><b>YouTube title:</b> ${esc(title)} · Manual publishing</p>`:""}
    <div class="text">${esc(shownText)}</div>
    ${p.comment?`<div class="desc mt2">First comment: ${esc(shownComment)}</div>`:""}
    ${reviewContext?`<p class="desc mt2">${esc(reviewContext)}</p>`:""}
    ${timeNote?`<p class="desc mt2">${esc(timeNote)}</p>`:""}
    ${channelNote?`<p class="desc mt2">${esc(channelNote)}</p>`:""}
    ${heldDelivery?'<p class="desc mt2">Check the original attempt before publishing again. OmniSocial has not confirmed delivery.</p>':""}
    ${selectable&&!messageOnly&&!heldDelivery&&!timeNote&&!channelNote&&p.status==="ready"&&!manualReady
      ?'<p class="desc mt2">Ready does not confirm publishing.'+(p.server_id&&backend.token&&(!p.workspace_id||["owner","admin","editor"].includes(workspaceRole(p.workspace_id)))?' Check this post’s delivery record for the latest attempt.':'')+'</p>':""}
    ${changeNote?`<p class="desc mt2">${esc(changeNote)}</p>`:""}
    ${p.recycle?`<div class="desc mt2">Repeat interval: ${esc(p.recycle)} days after ${isLocalPersonalPost(p)?"you record publication":"the server confirms publication"}${p.recycle_until?" · Repeat through "+esc(p.recycle_until)+" ("+esc(p.timezone||"Asia/Karachi")+")":""}</div>`:""}
    ${syncedPersonalReady&&manualReady
      ?'<p class="desc mt2">Copy the title and caption for YouTube. Manual publication can’t be recorded for this synced post.</p>'
      :manualReady?(exactProfile?'<p class="desc mt2">Manual publishing. Copy the caption, publish on the selected account, then record the publication here.</p>':'<p class="desc mt2">Choose an available account in Edit before recording publication.</p>'):""}
    ${(p.result_reach||p.result_saves||p.result_clicks)?`<div class="desc mt2">Result: reach ${Number(p.result_reach||0).toLocaleString("en")}, saves ${Number(p.result_saves||0).toLocaleString("en")}, clicks ${Number(p.result_clicks||0).toLocaleString("en")}</div>`:""}
    ${p.history&&p.history.length?`<details class="desc mt2"><summary>History (${p.history.length})</summary>${p.history.slice().reverse().map(h=>esc(h.at)+" — "+esc(String(h.what||"").replace(/^Result likha: reach /,"Results recorded: reach "))).join("<br>")}</details>`:""}
    ${(/^data:image\//i.test(p.media||"")||(Array.isArray(p.media_items)&&p.media_items.length))?`<div class="q-thumb-row">${/^data:image\//i.test(p.media||"")?`<img class="q-thumb" src="${esc(p.media)}" alt="${esc(photoAlt||"Post media thumbnail")}">`:""}${Array.isArray(p.media_items)&&p.media_items.length>1?`<span class="q-media-pill">${p.media_items.length} carousel slides</span>`:""}</div>`:""}
    ${p.workspace_id&&p.server_id&&validTeamVideoId(p.team_video_asset_id)&&workspaceRole(p.workspace_id)
      ?`<div class="meta mt2"><span>Private Team video · draft only</span><button type="button" class="plain" aria-haspopup="dialog" data-act="previewPostTeamVideo" data-ev="click" data-args='[${numId(p.id)}]'>Preview team video</button></div>`
      :carouselHandoff||(localQueueImage(p)?queueImageHandoff(p,selectable):safeUrl(p.media)?`<div class="meta mt2"><a href="${esc(safeUrl(p.media))}" target="_blank" rel="noopener noreferrer">Open media link</a></div>`
      : localQueueVideo(p)||localMediaExtension(p.media)?`<div class="meta mt2"><span>${legacyVideoPoster(p)?"Poster only. Reattach the original video in Edit.":localQueueVideo(p)?"Video stored in this browser · manual publishing only":isLocalPersonalPost(p)&&/^data:image\//i.test(p.media||"")?"Media stored in this browser · saved preview only":"Media stored in this browser"}</span><button type="button" class="plain" data-act="downloadPostMedia" data-ev="click" data-args='[${numId(p.id)}]'>${localQueueVideo(p)?"Download original video":legacyVideoPoster(p)?"Download poster":"Download media"}</button></div>`:"")}
  </div><div class="acts">
    ${editable?`<button type="button" class="plain" aria-label="Move up in queue" title="Move up" data-act="movePost" data-ev="click" data-args='[${numId(p.id)},-1]'>↑</button>
    <button type="button" class="plain" aria-label="Move down in queue" title="Move down" data-act="movePost" data-ev="click" data-args='[${numId(p.id)},1]'>↓</button>`:""}
    <button type="button" class="plain" data-act="copyPost" data-ev="click" data-args='[${numId(p.id)}]'>${manualCopyReady||title?"Copy caption":"Copy"}</button>
    ${threadParts.length?`<button type="button" class="plain" aria-haspopup="dialog" data-act="openManualQueueThread" data-ev="click" data-args='[${numId(p.id)},"$this"]'>Open thread (${threadParts.length+1} parts)</button>`:""}
    ${title?`<button type="button" class="plain" data-act="copyYoutubeTitle" data-ev="click" data-args='[${numId(p.id)}]'>Copy title</button>`:""}
    ${manualCopyReady&&p.comment?`<button type="button" class="plain" data-act="copyManualComment" data-ev="click" data-args='[${numId(p.id)}]'>Copy first comment</button>`:""}
    ${selectable&&photoAlt?`<button type="button" class="plain" data-act="copyPersonalImageAlt" data-ev="click" data-args='[${numId(p.id)}]' title="Paste this into the platform’s alt text field when posting manually">Copy image alt text</button>`:""}
    ${manualUrl?`<a class="plain" href="${esc(manualUrl)}" target="_blank" rel="noopener noreferrer">Open account</a>`:manualReady?'<span class="desc">No exact profile link saved</span>':""}
    <button type="button" class="plain" data-act="editPost" data-ev="click" data-args='[${numId(p.id)}]'>${!editable?"View post":p.workspace_id&&p.status==="review"&&!statusBlock?"Review post":"Edit"}</button>
    ${selectable&&p.workspace_id&&p.server_id&&p.post_type==="carousel"&&workspaceRole(p.workspace_id)?`<button type="button" class="plain" aria-haspopup="dialog" data-act="openHostedCarousel" data-ev="click" data-args='[${numId(p.id)}]'>Team carousel media</button>`:""}
    ${messageOnly?waComposerLink:""}
    ${selectable&&p.workspace_id&&p.status==="review"&&p.review_input_supported&&["owner","admin","editor"].includes(workspaceRole(p.workspace_id))?
      `<button type="button" class="plain" aria-haspopup="dialog" data-act="recordTeamOpinion" data-ev="click" data-args='[${numId(p.id)},"$this"]'>${p.required_approvals===2?"Team approvals":"Team input"}</button>`:""}
    ${teamDecision?`${messageOnly||teamCarousel?"":`<button type="button" class="plain" data-act="decideTeamReview" data-ev="click" data-args='[${numId(p.id)},"approve","$this"]'>${p.required_approvals===2?"Release to Ready":"Approve"}</button>`}<button type="button" class="plain" data-act="decideTeamReview" data-ev="click" data-args='[${numId(p.id)},"changes","$this"]'>Request changes</button>`:""}
    ${selectable&&p.status==="ready"&&p.required_approvals===2&&!reviewServerDelivery&&workspaceManager(p.workspace_id)
      ?`<button type="button" class="plain" data-act="reopenRequiredReview" data-ev="click" data-args='[${numId(p.id)},"$this"]'>Return to Review</button>`:""}
    ${selectable&&backend.token&&p.server_id&&!reviewServerDelivery&&!messageOnly&&["ready","posted"].includes(p.status)&&(!p.workspace_id||["owner","admin","editor"].includes(workspaceRole(p.workspace_id)))?
      `<button type="button" class="plain" data-act="viewDeliveryStatus" data-ev="click" data-args='[${serverId(p.server_id)}]'>Check delivery record</button>`:""}
    ${p.required_approval_held&&p.status==="ready"?'<p class="desc">Approval no longer valid. Return to Review before publishing.</p>':""}
    ${reviewServerDelivery?(selectable?(backend.token
      ?`<button type="button" class="plain" data-act="viewDeliveryStatus" data-ev="click" data-args='[${serverId(p.server_id)}]'>Review delivery</button>`
      :'<button type="button" class="plain" data-act="openSettings" data-ev="click" data-args="[true]">Sign in to review delivery</button>')
      :'<a class="plain" href="#queue">Review in Queue</a>'):""}
    ${!messageOnly&&!statusBlock&&!teamDecision&&!reviewServerDelivery&&!p.required_approval_held?`<button type="button" class="plain" data-fkey="post-status-${numId(p.id)}" data-act="cycleStatus" data-ev="click" data-args='[${numId(p.id)}]'>${statusLabel}</button>`:""}
    ${editable?`<button type="button" class="plain" aria-haspopup="menu" aria-expanded="false" data-act="toggleMore" data-ev="click" data-args='["$this",${numId(p.id)}]'>More</button>
    <div class="more-menu" role="menu" aria-label="Post actions" hidden>
      ${manages&&!privateVideo?`<button type="button" role="menuitem" tabindex="-1" data-act="dupPost" data-ev="click" data-args='[${numId(p.id)}]'>Duplicate</button>`:""}
      ${manages&&!privateVideo?`<button type="button" role="menuitem" tabindex="-1" data-act="recyclePost" data-ev="click" data-args='[${numId(p.id)}]'>Create repeat draft (${esc(p.recycle||14)} days out)</button>`:""}
      ${p.recycle&&manages?`<button type="button" role="menuitem" tabindex="-1" data-act="stopPostRepeat" data-ev="click" data-args='[ ${numId(p.id)} ]'>Stop repeats on this post</button>`:""}
      ${p.workspace_id?"":`<button type="button" role="menuitem" tabindex="-1" data-act="sendToEmployee" data-ev="click" data-args='[${numId(p.id)}]'>Open WhatsApp draft for assignee</button>`}
      <button type="button" role="menuitem" tabindex="-1" data-act="editPostResult" data-ev="click" data-args='[${numId(p.id)}]'>Record results (reach, saves, clicks)</button>
      ${manages&&!p.youtube_title&&!privateVideo?`<button type="button" role="menuitem" tabindex="-1" data-act="sharePostLink" data-ev="click" data-args='[${numId(p.id)}]'>Share with client</button>`:""}
      <button type="button" role="menuitem" tabindex="-1" data-act="movePost" data-ev="click" data-args='[${numId(p.id)},-1]'>Move up in queue</button>
      <button type="button" role="menuitem" tabindex="-1" data-act="movePost" data-ev="click" data-args='[${numId(p.id)},1]'>Move down in queue</button>
      ${canPrioritize?`<button type="button" role="menuitem" tabindex="-1" data-act="prioritizeLocalDraft" data-ev="click" data-args='[${numId(p.id)},"${escArg(queueAccountKey(p))}"]'>Move draft to front</button>`:""}
      ${manages?`<button type="button" role="menuitem" tabindex="-1" class="danger" data-act="delPost" data-ev="click" data-args='[${numId(p.id)}]'>Delete</button>`:""}
    </div>`:""}
  </div></div>`;
}
const compareManualPosts=(a,b)=>((a.order||0)-(b.order||0))||
  ((a.date||"9999")<(b.date||"9999")?-1:(a.date||"9999")>(b.date||"9999")?1:0)||(a.id-b.id);
function manualOrder(){return [...posts].sort(compareManualPosts);}
function saveOrder(list){
  const prev=new Map(posts.map(p=>[p.id,p.order]));
  list.forEach((p,i)=>{const real=posts.find(x=>x.id===p.id);if(real)real.order=i;});
  if(!store.set("sm-posts",posts)){
    posts.forEach(p=>{if(prev.has(p.id))p.order=prev.get(p.id);});
    return false;
  }
  return true;
}
/* Cycle 19 (519): filter mein move sirf dikhne walon mein hota hai,
   chhupi post se jagah badal kar move ghayab nahi hota */
function saveVisibleOrder(newVisible){
  const full=manualOrder();
  const visibleIds=new Set(newVisible.map(p=>p.id));
  let vi=0;
  const merged=full.map(p=>visibleIds.has(p.id)?newVisible[vi++]:p);
  return saveOrder(merged);
}
function manualSortGate(){ /* Cycle 30 (757): date sort mein move
   manual order chup chaap badalta tha, screen par kuch nahi hota tha */
  const sortEl=document.getElementById("q-sort");
  if(sortEl&&sortEl.value!=="manual"){sortEl.value="manual";renderPosts();
    toast("Switched to manual order. Move the post up or down.");return false;}
  return true;}
function movePost(id,dir){
  if(!manualSortGate())return;
  const visible=manualOrder().filter(p=>lastVisiblePostIds.has(p.id));
  const list=visible.some(p=>p.id===id)?visible:manualOrder();
  const i=list.findIndex(p=>p.id===id);const j=i+dir;
  if(i<0||j<0||j>=list.length)return toast(dir<0?"This post is already first.":"This post is already last.");
  if(!canEditPost(list[i])||!canEditPost(list[j]))return toast("You cannot move a post past a read-only item.");
  if(posts.some(p=>!p.workspace_id)&&!personalQueueWriteAllowed())return;
  const t=list[i];list[i]=list[j];list[j]=t;
  const saved=list===visible?saveVisibleOrder(list):saveOrder(list);
  const sortEl=document.getElementById("q-sort");if(sortEl)sortEl.value="manual";
  preserveFocus(()=>{renderPosts();renderDash();});
  if(saved)toast("Order updated.");
}
function reorderPost(dragId,targetId){
  if(dragId===targetId)return;
  if(!manualSortGate())return; /* Cycle 30 (757) */
  const visible=manualOrder().filter(p=>lastVisiblePostIds.has(p.id));
  const list=(visible.some(p=>p.id===dragId)&&visible.some(p=>p.id===targetId))?visible:manualOrder(); /* Cycle 19 (519) */
  const from=list.findIndex(p=>p.id===dragId),to=list.findIndex(p=>p.id===targetId);
  if(from<0||to<0)return;
  if(!list.slice(Math.min(from,to),Math.max(from,to)+1).every(canEditPost))return toast("You cannot move a post past a read-only item.");
  if(posts.some(p=>!p.workspace_id)&&!personalQueueWriteAllowed())return;
  const moved=list.splice(from,1)[0];list.splice(to,0,moved);
  const saved=list===visible?saveVisibleOrder(list):saveOrder(list);
  const sortEl=document.getElementById("q-sort");if(sortEl)sortEl.value="manual";
  renderPosts();renderDash();if(saved)toast("Order saved.");
}
function paintOverviewCompose(draft){
  // During a queued edit, this action opens the separate stashed draft, not the queued record.
  const target=editId?preEditDraft:draft||collectComposerDraft();
  const resume=target&&draftHasContent({...target,workspace:""});
  document.querySelector("#overview-compose span").textContent=resume?"Continue draft":"New post";
  document.getElementById("s-dashboard").toggleAttribute("data-first-plan",
    !backend.token&&!posts.length&&!outreach.length&&!stats.length&&!connectedAccountCount());
  return resume;
}
function overviewPostStatus(post){
  if(post.status==="review")return "Awaiting review";
  if(post.status==="draft")return "Draft";
  if(isMessageOnly(post.platform))return "Messaging only";
  if(isDeliveryHeld(post))return "Delivery unconfirmed";
  if(postChannelHold(post)||clockProblem(post))return "Schedule needs attention";
  if(isLocalPersonalPost(post)||post.youtube_title)return "Post manually";
  return "Marked ready · check delivery";
}
function overviewPostRow(post,saved){
  const id=numId(post.id),team=serverId(post.workspace_id);
  const persisted=!team&&saved?.personal.find(row=>row.id===id);
  const exact=persisted&&JSON.stringify(persisted)===JSON.stringify(sanitizePosts([post])[0]);
  const carousel=hasQueueCarousel(post);
  const description=`aria-describedby="overview-post-${id}"`;
  const action=exact
    ?`<a class="plain" href="#queue?post=${id}" ${description}>${carousel?"See Carousel slides in Queue":"Open post in Queue"}</a>`
    :team?`<button type="button" class="plain" data-overview-team-queue="${id}" ${description}>Open Team queue</button>`
      :`<a class="plain" href="#queue" ${description}>Open Queue</a>`;
  const caption=String(post.youtube_title||effectiveVariant(post)||"").trim();
  return `<article class="item overview-post-row" data-post-id="${id}">
    <div class="overview-post-body">
      <p class="overview-post-text" id="overview-post-${id}">${esc(sliceChars(caption,126)+(charCount(caption)>126?"…":"")||"Untitled post")}</p>
      <p class="meta-text">${esc([post.platform,post.account,team?post.workspace_name||"Team":"",validDate(post.date)?post.date+" · "+scheduleLabel(post):"No date"].filter(Boolean).join(" · "))}</p>
      <p class="overview-post-status">${esc(overviewPostStatus(post))}</p>
    </div>
    ${action}
  </article>`;
}
document.getElementById("dash-next").addEventListener("click",event=>{
  const button=event.target.closest("[data-overview-team-queue]");
  if(!button||currentSection!=="dashboard")return;
  const post=posts.find(row=>row.id===numId(button.dataset.overviewTeamQueue));
  const team=serverId(post?.workspace_id);
  if(!team||!serverId(post.server_id)||!workspaceRole(team)){
    renderDash();return toast("This Team post is no longer available here.");
  }
  if(validDate(post.date)){
    selectedPosts.clear();
    clearQueueFilters(false);
    openSection("queue",{queueScope:{date:post.date,workspace:String(team),status:post.status,platform:post.platform}});
    if(document.getElementById("s-queue").classList.contains("active"))
      document.getElementById("q-day-scope").focus();
    return;
  }
  openSection("queue");
  if(!document.getElementById("s-queue").classList.contains("active"))return;
  clearQueueFilters(false);
  selectedPosts.clear();
  if(plannerClientId(team))window.OmniAutomationsUI?.setActiveCustomerId?.("");
  document.getElementById("q-workspace").value=String(team);
  document.getElementById("q-filter").value=post.status;
  renderPosts();
  const target=document.querySelector("#s-queue .pagetitle");
  if(target){target.tabIndex=-1;target.focus({preventScroll:true});}
});
function renderDash(){
  const resume=paintOverviewCompose();
  document.getElementById("dash-title").textContent="Overview";
  const visiblePosts=posts.filter(p=>personalCachePost(p)||p.workspace_id&&p.server_id&&workspaceRole(p.workspace_id));
  const counts={draft:0,review:0,ready:0,posted:0};
  visiblePosts.forEach(p=>counts[p.status]=(counts[p.status]||0)+1);
  document.querySelectorAll('#s-dashboard .workspace-action-list button[data-queue-view]').forEach(btn=>{
    const key=btn.dataset.queueView;
    const num=counts[key]||0;
    let end=btn.querySelector(".status-end");
    if(!end){
      const arrow=btn.lastElementChild;
      end=document.createElement("span");
      end.className="status-end";
      const badge=document.createElement("span");
      badge.className="status-count";
      end.append(badge);
      if(arrow&&arrow!==btn.firstElementChild)end.append(arrow);
      btn.append(end);
    }
    const badge=end.querySelector(".status-count");
    if(badge){
      badge.textContent=num.toLocaleString("en");
      badge.classList.toggle("has-items",num>0);
    }
  });
  const dateStr=new Date(karachiDate()+"T12:00:00Z").toLocaleString("en",{weekday:"long",day:"numeric",month:"long",timeZone:"UTC"});
  const needsReconnect=backend.token&&connections.some(c=>serverConnectionStatus(c)==="reconnect_needed");
  document.getElementById("dash-sub").textContent=dateStr+(needsReconnect?" · Reconnect an account from Connections.":visiblePosts.length?"":resume
    ?" · Your draft is ready to continue.":" · Start with a caption.");
  document.querySelector("#s-dashboard .workspace-actions").hidden=!visiblePosts.some(p=>p.status!=="posted");
  const next=visiblePosts.filter(p=>["draft","review","ready"].includes(p.status)).map(post=>{
    const time=postDueMs(post),actionable=post.status==="ready"||post.status==="review";
    return {post,time,priority:Number(!(Number.isFinite(time)&&actionable))*2+Number(!actionable)};
  }).sort((a,b)=>(a.priority-b.priority)||(a.time-b.time)||(b.post.id-a.post.id)).slice(0,4);
  const saved=next.some(({post})=>personalCachePost(post))?loadPersonalReportPosts():null;
  const queueTitle=document.getElementById("next-posts-title");
  queueTitle.textContent=visiblePosts.length?"Next in your queue":resume?"Continue planning":"Plan your first post";
  queueTitle.nextElementSibling.hidden=!visiblePosts.length;
  document.getElementById("dash-next").innerHTML=next.length?next.map(({post})=>overviewPostRow(post,saved)).join(""):
    visiblePosts.length?'<div class="empty"><b>No open posts.</b> View Queue for posts marked published.</div>':
    `<div class="queue-blank">
      <span class="sr-only">No posts yet.</span>
      <ol class="first-plan-steps">
        <li><strong>${resume?"Finish your draft":"Write a caption"}</strong><span>Preview it on your chosen platform.</span></li>
        <li><strong>Choose a date</strong><span>Add it to Queue, then check the date in Calendar.</span></li>
        <li><strong>${backend.token?"Check delivery":"Publish by hand"}</strong><span>${backend.token?"Review the server record before trying again.":"Copy the caption to the social app, then mark the post as published."}</span></li>
      </ol>
      <div class="queue-blank-actions">
        <a href="website/index.html#client-example">Walk through a client example</a>
      </div>
    </div>`;
  const dueList=outreach.filter(isDue).sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:a.id-b.id); /* Cycle 18 (491) */
  /* Cycle 31 (792): dashboard par pehlay 20 due, baqi outreach mein */
  document.getElementById("dash-due").innerHTML=dueList.length?dueList.slice(0,20).map(overviewBrandHTML).join("")+(dueList.length>20?'<div class="empty">'+(dueList.length-20)+' more follow-ups are due. Select View due to see them.</div>':""):
    '<div class="empty"><b>No follow-ups due.</b> Follow-ups due on day 3 appear here.</div>';
  document.getElementById("overview-analytics-source").textContent=stats.length?"Based on the latest saved record for each account.":"";
  renderChart("dash-chart");
  const recent=outreach.filter(item=>!isDue(item)).sort((a,b)=>{const ka=a.statusDate||a.date,kb=b.statusDate||b.date;return kb>ka?1:kb<ka?-1:b.id-a.id;}).slice(0,4); /* Cycle 18 (491) */
  const recentOutreach=document.getElementById("dash-outreach");
  recentOutreach.previousElementSibling.hidden=recentOutreach.hidden=!recent.length;
  recentOutreach.innerHTML=recent.map(overviewBrandHTML).join("");
  renderOnboard();renderNavCounts();
}
function latestStats(){
  const by={};
  /* Cycle 16 (434): '@Pixel'/'pixel' dashboard par bhi aik series hai */
  const normA=a=>String(a||"").trim().replace(/^@+/,"") /* Cycle 34 (839) */.normalize("NFC").toLowerCase(); /* Cycle 25 (663) */
  stats.forEach(x=>{const k=x.platform+"|"+normA(x.account);const cur=by[k];
    if(!cur||String(x.date||"")>=String(cur.date||""))by[k]=x;});
  return Object.keys(by).map(k=>by[k]);
}
function renderChart(elId){
  const el=document.getElementById(elId);if(!el)return;
  const rows=latestStats();
  document.getElementById("overview-metrics").textContent=rows.length?"Open analytics":"Record metrics";
  if(!rows.length){el.innerHTML='<div class="empty"><b>No analytics records yet.</b> Add a follower count to start your chart.</div>';return;}
  // Cycle 6 (10): bar since the last record growth dikhata hai, kul followers
  // nahi, taake bara platform chhotay ko daba na de
  /* Cycle 25 (670): series aik dafa map mein banti hai, har row par
     poori stats list dobara nahi ghumti (mobile par sust tha) */
  const seriesByKey=new Map();
  stats.forEach(y=>{const k=y.platform+"|"+String(y.account||"").trim().replace(/^@+/,"") /* Cycle 34 (839) */.normalize("NFC").toLowerCase();
    if(!seriesByKey.has(k))seriesByKey.set(k,[]);seriesByKey.get(k).push(y);});
  seriesByKey.forEach(s=>s.sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:0));
  const growth=rows.map(x=>{
    const series=seriesByKey.get(x.platform+"|"+String(x.account||"").trim().replace(/^@+/,"") /* Cycle 34 (839) */.normalize("NFC").toLowerCase())||[];
    const prev=series.length>1?series[series.length-2]:null;
    return prev?x.followers-prev.followers:null;});
  const max=Math.max.apply(null,growth.map(g=>Math.abs(g||0)).concat([1]));
  const topGain=Math.max.apply(null,growth.filter(g=>g!==null&&g>0).concat([0]));
  const chartScope=x=>x.platform+" — "+(x.account||"Platform total (all accounts)");
  el.innerHTML='<div class="chart" role="img" aria-label="Followers growth chart: '+rows.map((x,i)=>esc(chartScope(x))+", "+Number(x.followers).toLocaleString("en")+" followers, "+esc(analyticsSource(x.source))+(growth[i]===null?", add another record to see growth":", change since last record: "+growth[i])).join(", ")+'">'+
    rows.map((x,i)=>{
      const bg=growth[i]<0?"var(--color-danger)":(growth[i]>0&&growth[i]===topGain?"var(--color-accent)":"var(--color-text-muted)");
      return '<div class="col"><span class="v">'+(growth[i]===null?"—":(growth[i]>0?"+":"")+Number(growth[i]).toLocaleString("en"))+'</span><i data-dyn="height:'+Math.max(4,Math.round(Math.abs(growth[i]||0)/max*88))+'px;background:'+bg+'"></i><span class="k">'+esc(x.platform)+(x.account?'<br>'+esc(x.account):'')+'<br>'+Number(x.followers).toLocaleString("en")+' followers</span></div>';
    }).join("")+"</div>"
    +'<p class="hintline">Bars show change since each account’s previous record. Totals are listed below.</p>'
    +'<details class="chartdata"><summary>View chart data</summary><table><thead><tr><th scope="col">Platform and account</th><th scope="col">Followers</th><th scope="col">Growth</th><th scope="col">Date</th><th scope="col">Source</th></tr></thead><tbody>'
    +rows.map((x,i)=>'<tr><th scope="row">'+esc(chartScope(x))+'</th><td>'+Number(x.followers).toLocaleString("en")+'</td><td>'+(growth[i]===null?"—":(growth[i]>0?"+":"")+Number(growth[i]).toLocaleString("en"))+'</td><td>'+esc(x.date||"")+'</td><td>'+esc(analyticsSource(x.source))+'</td></tr>').join("")
    +'</tbody></table></details>';
}
const STATUS_ORDER={ready:0,review:1,draft:2,posted:3};
function queueDateLabel(date,rows){
  if(!date)return "No date";
  const zones=new Set(rows.map(p=>p.timezone||"Asia/Karachi"));
  const labels=new Set([...zones].map(tz=>{
    const today=todayInTz(tz);
    return date===today?"Today":date===addDaysISO(today,1)?"Tomorrow":"";
  }));
  const relative=labels.size===1&&labels.values().next().value;
  return relative||new Date(date+"T00:00:00Z").toLocaleDateString("en",{
    weekday:"long",day:"numeric",month:"long",timeZone:"UTC"
  });
}
function renderQueueChips(scope){
  const counts={draft:0,review:0,ready:0,posted:0};scope.forEach(p=>{if(Object.hasOwn(counts,p.status))counts[p.status]++;});
  const cur=document.getElementById("q-filter").value;
  const items=[["","All",scope.length],["ready","Ready",counts.ready],["review","Review",counts.review],["draft","Draft",counts.draft],["posted","Posted",counts.posted]];
  const bar=document.getElementById("q-chips");
  if(!bar.childElementCount){
    bar.innerHTML=items.map(([v,l])=>
      `<button type="button" class="chipbtn" data-q-status="${esc(v)}" data-act="setQueueFilter" data-ev="click" data-args='["${escArg(v)}"]'>${l}<span class="n"></span></button>`).join("");
  }
  // Keep the same buttons mounted while filters and server counts change.
  for(const [v,,n] of items){
    const chip=bar.querySelector('[data-q-status="'+v+'"]');
    if(chip){chip.setAttribute("aria-pressed",String(cur===v));chip.querySelector(".n").textContent=n;}
  }
}
function setQueueFilter(v){document.getElementById("q-filter").value=v;renderPosts();}
let lastVisiblePostIds=new Set();
function pruneSelection(){
  [...selectedPosts].forEach(id=>{if(!lastVisiblePostIds.has(id))selectedPosts.delete(id);});
  renderPosts();
  focusQueueSelection();
}
function focusQueueSelection(){
  const target=document.querySelector("#posts .pick:checked")||document.getElementById("q-count");
  if(!target)return;
  if(target.id==="q-count")target.tabIndex=-1;
  target.focus({preventScroll:true});
}
function renderBulkBar(){
  const bar=document.getElementById("bulkbar");if(!bar)return;
  const alive=[...selectedPosts].filter(id=>posts.some(p=>p.id===id));
  const n=alive.length;
  const hiddenSel=alive.filter(id=>!lastVisiblePostIds.has(id)).length;
  bar.classList.toggle("show",n>0);
  bar.innerHTML=n?`<span class="n">${plural(n,"post selected","posts selected")}${hiddenSel?", including "+hiddenSel+" hidden by these filters. Actions apply to them too.":""}</span>
    ${hiddenSel?'<button type="button" class="ghost small" data-act="pruneSelection" data-ev="click">Deselect hidden posts</button>':""}
    <button type="button" class="ghost small" data-act="bulkStatus" data-ev="click" data-args='["ready"]'>Mark ready</button>
    <button type="button" class="ghost small" data-act="bulkStatus" data-ev="click" data-args='["posted"]'>Mark posted</button>
    <button type="button" class="ghost small" data-act="bulkStatus" data-ev="click" data-args='["draft"]'>Move to draft</button>
    <button type="button" class="ghost small" data-act="bulkCopy" data-ev="click">Copy</button>
    <button type="button" class="ghost small" data-act="bulkDelete" data-ev="click">Delete</button>
    <button type="button" class="plain" data-act="clearSelect" data-ev="click">Clear selection</button>`:"";
}
let queueShowLimit=200,queueShowSig="",queueDate="",queueEntryWorkspace=null,queueEntryPostId=0,queueEntryClient=null; /* Cycle 33 (829) */
function queuePostFromHash(hash){return numId(/^#queue\?post=([1-9][0-9]{0,15})$/.exec(hash)?.[1]);}
function readDatedClient(raw){
  return raw&&typeof raw.id==="string"&&raw.id&&raw.id.length<=80&&
    typeof raw.owner==="string"&&raw.owner.length<=900&&
    (raw.workspace===""||typeof raw.workspace==="string"&&serverId(raw.workspace))
    ? {id:raw.id,owner:raw.owner,workspace:raw.workspace}:null;
}
function replaceDatedClientFilter(entry){
  if(currentSection!=="queue"||!queueDate||queueEntryPostId)return;
  queueEntryClient=readDatedClient(entry);
  selectedPosts.clear();
  saveQueueEntry();
}
function queueClientState(workspace){
  if(queueEntryPostId)return {};
  if(!queueDate)return {id:plannerClientId(workspace)};
  if(!queueEntryClient)return {};
  return window.OmniAutomationsUI?.resolveClientFilter?.(queueEntryClient,workspace)||{state:"loading"};
}
const unresolvedQueueClient=state=>state.state==="loading"||state.state==="unavailable"||state.state==="error";
function queueEntryScope(raw){
  const postId=numId(raw?.postId);
  if(postId)return {date:"",workspace:"personal",postId};
  if(!validDate(raw?.date))return {date:"",workspace:null,postId:0};
  const workspace=String(raw.workspace||"");
  return {date:raw.date,workspace:workspace==="personal"||serverId(workspace)?workspace:"",postId:0,
    platform:PLATFORM_DEFS.some(p=>p.name===raw.platform)?raw.platform:"",
    status:Object.hasOwn(STATUS_LABEL,raw.status)?raw.status:"",client:readDatedClient(raw.client)};
}
function queueEntryMatches(raw){
  const scope=queueEntryScope(raw);
  return queueDate===scope.date&&queueEntryWorkspace===scope.workspace&&queueEntryPostId===scope.postId&&
    (!scope.date||(JSON.stringify(queueEntryClient)===JSON.stringify(scope.client)&&document.getElementById("q-platform").value===scope.platform&&document.getElementById("q-filter").value===scope.status));
}
function restoreQueueEntry(raw){
  const wasDated=!!queueDate;
  const scope=queueEntryScope(raw);
  if(JSON.stringify(queueEntryClient)!==JSON.stringify(scope.client||null))selectedPosts.clear();
  queueDate=scope.date;queueEntryWorkspace=scope.workspace;queueEntryPostId=scope.postId;queueEntryClient=scope.client||null;
  if(queueDate||wasDated){
    document.getElementById("q-platform").value=scope.platform||"";
    document.getElementById("q-filter").value=scope.status||"";
    if(!queueDate)document.getElementById("q-workspace").value="";
  }
}
function saveQueueEntry(){
  if(currentSection!=="queue")return;
  const state={...history.state,omniSection:"queue"};
  if(queueDate)state.omniQueue={date:queueDate,workspace:queueEntryWorkspace||"",client:queueEntryClient,
    platform:document.getElementById("q-platform").value,status:document.getElementById("q-filter").value};
  else delete state.omniQueue;
  history.replaceState(state,"",location.href);
}
function setQueueWorkspace(){
  selectedPosts.clear();
  if(queueDate){
    queueEntryWorkspace=document.getElementById("q-workspace").value;
    saveQueueEntry();
  }
  renderPosts();
}
function queueSummaryButton(id,label,className,action){
  let button=document.getElementById(id);
  if(!button){
    button=document.createElement("button");
    button.type="button";button.id=id;button.className=className;
    button.textContent=label;button.dataset.act=action;button.dataset.ev="click";
    document.getElementById("q-summary").appendChild(button);
  }
  return button;
}
function showMorePosts(){queueShowLimit+=200;renderPosts();}
const queueAccountKey=p=>p.account?(p.workspace_id||"personal")+"|"+connKey(p.platform,p.account):"none";
const priorityDraftFor=(p,key)=>key&&key!=="none"&&isLocalPersonalPost(p)&&!p.workspace_name&&
  p.status==="draft"&&!isMessageOnly(p.platform)&&!isPlaceholderHandle(p.account)&&queueAccountKey(p)===key;
function personalBrowserMutationScope(){
  try{
    if(personalSyncInProgress||localStorage.getItem("sm-save-marker")!==null)return "";
    const saved=JSON.parse(localStorage.getItem("sm-backend")||"null"),own=localOwnerScope();
    if((backend.token||saved?.token)&&(saved?.token!==backend.token||saved?.url!==backend.url||
      saved?.email!==backend.email||own!==backend.url+"|"+backend.email))return "";
    return JSON.stringify([personalSyncScope(),own]);
  }catch{return "";}
}
function saveDraftOrders(key,orders){
  // Do not mutate the working copy until the existing browser store accepts it.
  const next=posts.map(p=>orders.has(p.id)&&priorityDraftFor(p,key)&&orders.get(p.id)!==p.order?{...p,order:orders.get(p.id)}:p);
  if(!store.set("sm-posts",next))return false;
  posts=next;return true;
}
function prioritizeLocalDraft(id,key){
  const currentAccount=()=>document.getElementById("q-account")?.value;
  const inQueue=()=>currentSection==="queue"&&document.getElementById("s-queue").classList.contains("active");
  const browserScope=personalBrowserMutationScope();
  if(!browserScope||!inQueue()||queueDate||key!==currentAccount()||!lastVisiblePostIds.has(id))
    return toast("Open the exact account in Queue before changing its draft order.");
  const lane=()=>manualOrder().filter(p=>priorityDraftFor(p,key));
  const drafts=lane(),at=drafts.findIndex(p=>p.id===id);
  if(at<1)return toast("This draft can no longer be moved to the front of this account.");
  if(!personalQueueWriteAllowed())return;
  const before=new Map(drafts.map(p=>[p.id,p.order]));
  const first=[drafts[at],...drafts.filter(p=>p.id!==id)];
  // Reuse existing slots where distinct. Legacy/imported drafts can tie even
  // at the maximum rank, so reserve enough distinct ranks in this lane only.
  let rank=-1;
  const after=new Map(first.map((p,i)=>{
    rank=Math.max(rank+1,Math.min(drafts[i].order||0,100000000-drafts.length+i+1));
    return [p.id,rank];
  }));
  const repaint=()=>{
    renderPosts();
    if(inQueue()&&currentAccount()===key){
      const focus=document.querySelector('#posts [data-post-id="'+id+'"] button[aria-haspopup="menu"]');
      (focus||document.getElementById(document.getElementById("q-sort").getClientRects().length?
        "q-sort":"q-filter-toggle")).focus();
    }
  };
  if(!saveDraftOrders(key,after))return;
  document.getElementById("q-sort").value="manual";
  repaint();
  const undo=()=>{
    if(personalBrowserMutationScope()!==browserScope)return toast("Undo was not applied. The browser session changed.");
    const current=lane();
    if(current.length!==after.size||current.some(p=>after.get(p.id)!==p.order))
      return toast("Undo was not applied. The draft order changed.");
    if(!personalQueueWriteAllowed({undo:true}))return;
    if(!saveDraftOrders(key,before))return toast("Could not restore the original order. Restore browser storage and try again.",undo,"Retry undo");
    repaint();toast("Original draft order restored.");
  };
  toast("Draft moved to the front for "+drafts[at].account+". Only the manual order changed.",undo);
}
// A caption or status filter may hide a selection, but a reassigned post
// must not travel with it across an exact account boundary.
function plannerClientId(workspace=""){return window.OmniAutomationsUI?.clientGroupForWorkspace?.(workspace)||"";}
function plannerClientMatches(post,id){return window.OmniAutomationsUI?.matchesClientGroup?.(post,id)!==false;}
function queueBulkSelection(){
  const account=document.getElementById("q-account")?.value||"";
  const platform=document.getElementById("q-platform")?.value||"";
  const workspace=queueDate&&queueEntryWorkspace!==null?queueEntryWorkspace:(document.getElementById("q-workspace")?.value||"");
  const state=queueClientState(workspace),client=state.id||"",blocked=unresolvedQueueClient(state);
  const rows=posts.filter(p=>!blocked&&selectedPosts.has(p.id)&&(!client||plannerClientMatches(p,client))&&(!account||(queueAccountKey(p)===account
    &&(!platform||p.platform===platform)&&(!workspace||
      (workspace==="personal"?!p.workspace_id:String(p.workspace_id)===workspace)))));
  if((account||client||blocked)&&rows.length!==selectedPosts.size){
    selectedPosts.clear();
    rows.forEach(p=>selectedPosts.add(p.id));
    renderBulkBar();
  }
  // Exclude large media from the confirmation snapshot.
  const scope=JSON.stringify([account,platform,workspace,client,state.state||"",rows.map(p=>[p.id,p.workspace_id,p.server_id,p.platform,p.account])]);
  return {rows,scope};
}
function renderQueueAccountFilter(rows){
  let select=document.getElementById("q-account");
  if(!select){
    select=document.createElement("select");select.id="q-account";
    select.setAttribute("aria-label","Filter by account");
    select.addEventListener("change",()=>{
      if(selectedPosts.size){selectedPosts.clear();toast("Selection cleared for the new account filter.");}
      renderPosts();
    });
    document.getElementById("q-platform").after(select);
  }
  const old=select.value,labels=new Map();
  for(const post of rows){
    const key=queueAccountKey(post);
    if(labels.has(key))continue;
    const scope=post.workspace_id?(post.workspace_name||workspaceName(post.workspace_id)):"Personal";
    const label=post.account?post.platform+" · "+accountDisplayName(post.account)+" · "+scope:"No account";
    labels.set(key,{label,workspace:post.workspace_id});
  }
  const counts=new Map();
  for(const {label} of labels.values())counts.set(label,(counts.get(label)||0)+1);
  const choices=[...labels].map(([key,{label,workspace}])=>
    [key,counts.get(label)>1&&workspace?label+" #"+workspace:label]);
  choices.sort((a,b)=>a[1].localeCompare(b[1]));
  choices.unshift(["","All accounts"]);
  if(select.options.length!==choices.length||choices.some(([key,label],i)=>
    select.options[i].value!==key||select.options[i].text!==label))
    select.replaceChildren(...choices.map(([key,label])=>new Option(label,key)));
  select.disabled=choices.length===1;
  if(old&&!labels.has(old))selectedPosts.clear();
  select.value=labels.has(old)?old:"";
  return select.value;
}
function renderPosts(){
  document.getElementById("s-queue").classList.toggle("queue-focused-post",!!queueEntryPostId);
  if(queueEntryPostId){window.OmniAutomationsUI?.renderQueueClientBanner?.();renderFocusedQueuePost();return;}
  const q=searchFold((document.getElementById("q-search").value||"").trim()); /* Cycle 26 (682) */
  const qAccount=q.replace(/^@+/,""); /* Cycle 23 (615) + Cycle 24 (640): sirf @ likhne par saari posts nahi atin */
  const f=document.getElementById("q-filter").value||"";
  const pf=(document.getElementById("q-platform")||{}).value||"";
  if(currentSection==="queue"&&queueDate&&
    (history.state?.omniQueue?.status!==f||history.state?.omniQueue?.platform!==pf))saveQueueEntry();
  const sort=(document.getElementById("q-sort")||{}).value||"date";
  const byDateTime=(a,b)=>(postDueMs(a)-postDueMs(b))||0; /* Cycle 19 (518): barabar par manual tartib rehti hai */
  let list=manualOrder();
  if(sort==="date")list.sort(byDateTime);
  else if(sort==="new")list.sort((a,b)=>b.id-a.id);
  else if(sort==="platform")list.sort((a,b)=>a.platform.localeCompare(b.platform)||byDateTime(a,b));
  else if(sort==="status")list.sort((a,b)=>(STATUS_ORDER[a.status]-STATUS_ORDER[b.status])||byDateTime(a,b));
  const wsSel=document.getElementById("q-workspace");
  if(wsSel){const seen=new Map(workspaces.map(w=>[String(w.id),w.name]));posts.forEach(p=>{if(p.workspace_id&&!seen.has(String(p.workspace_id)))seen.set(String(p.workspace_id),p.workspace_name||("workspace "+p.workspace_id));});
    const cur=queueDate&&queueEntryWorkspace!==null?queueEntryWorkspace:wsSel.value;
    wsSel.innerHTML='<option value="">All posts</option><option value="personal">Personal posts</option>'+[...seen].map(([v,l])=>`<option value="${esc(v)}">Team: ${esc(l)}</option>`).join("");
    wsSel.value=[...wsSel.options].some(o=>o.value===cur)?cur:"";}
  // Cycle 10 (284): filter select ke dobara banne ke baad parho, warna
  // ghayab workspace ka purana filter khali list dikhata rehta tha
  const wf=queueDate&&queueEntryWorkspace!==null?queueEntryWorkspace:(wsSel?.value||"");
  const clientState=queueClientState(wf),client=clientState.id||"",blocked=unresolvedQueueClient(clientState);
  window.OmniAutomationsUI?.renderQueueClientBanner?.(wf,queueDate?clientState:null);
  const scope=list.filter(p=>!blocked&&(!client||plannerClientMatches(p,client))&&(!pf||p.platform===pf)&&(!wf||
    (wf==="personal"?!p.workspace_id:String(p.workspace_id)===wf)));
  const accountFilter=renderQueueAccountFilter(scope);
  const firstLocalDraft=accountFilter&&accountFilter!=="none"&&!queueDate&&personalBrowserMutationScope()
    ? scope.reduce((first,p)=>priorityDraftFor(p,accountFilter)&&(!first||compareManualPosts(p,first)<0)?p:first,null):null;
  const renderQueuePost=p=>postHTML(p,true,!!firstLocalDraft&&firstLocalDraft.id!==p.id&&priorityDraftFor(p,accountFilter));
  if((accountFilter||client||blocked)&&selectedPosts.size)queueBulkSelection();
  renderAssigneeFilter(wf);
  const af=(document.getElementById("q-assignee")||{}).value||"";
  const dateBtn=document.getElementById("q-date-clear");
  const dayScope=document.getElementById("q-day-scope");
  dayScope.hidden=!queueDate;
  dateBtn.hidden=!queueDate;
  dateBtn.textContent="Clear date";
  const scopeLabel=wf&&wf!==wsSel?.value?"Selected workspace":wsSel?.selectedOptions[0]?.textContent||"All posts";
  const dayContext=dayScope.querySelector("strong");
  dayContext.id="queue-day-context";
  dayContext.textContent=queueDate?[queueDate,scopeLabel,pf,STATUS_LABEL[f]].filter(Boolean).join(" · "):"";
  const newPost=document.querySelector('#s-queue [data-act="openNewPost"]');
  if(queueDate)newPost.setAttribute("aria-describedby",dayContext.id);
  else newPost.removeAttribute("aria-describedby");
  const queueSig=JSON.stringify([q,f,pf,sort,wf,accountFilter,af,queueDate,recycleOnly,client,clientState.state||""]);
  if(queueSig!==queueShowSig){queueShowSig=queueSig;queueShowLimit=200;} /* Cycle 33 (829) */
  // Cycle 35 (874): har post ke saaray field aik dafa fold hotay
  // hain, har field alag nahi; 5,000 posts par search sust thi.
  // Cycle 13 (371) + Cycle 16 (441) + Cycle 17 (458):
  // recycle/result/history se bhi dhundo hota hai
  const postSearch35=p=>searchFold([p.text,p.youtube_title||"",p.platform,({Instagram:"ig insta","Instagram Standalone":"ig instagram standalone","Facebook Page":"fb facebook","Facebook Group":"fb facebook group","LinkedIn Profile":"li linkedin","LinkedIn Page":"li linkedin page",YouTube:"yt","TikTok":"tt","TikTok Business":"tt tiktok business","X (Twitter)":"x twitter","WhatsApp Business":"whatsapp","Telegram Channel":"telegram","Google Business Profile":"google business gbp",WordPress:"wp blog","Dev.to":"devto forem",Hashnode:"hashnode blog",Listmonk:"listmonk newsletter",Slack:"slack webhook",Lemmy:"lemmy fediverse",Medium:"medium blog",Farcaster:"warpcast farcaster",VK:"vk vkontakte"})[p.platform]||"", /* Cycle 40 (972): ig/fb/yt se bhi milta hai */p.workspace_name||"",p.comment||"",
    STATUS_LABEL[p.status],p.date||"",p.media||"",Object.values(p.variants||{}).join("\n"),
    p.time||"",p.timezone||"",p.post_type||"",String(p.recycle||""),
    [p.result_reach,p.result_saves,p.result_clicks].join(" "),
    (p.history||[]).map(h=>h.what).join("\n")].join("\n"));
  const statusScope=scope.filter(p=>(!queueDate||p.date===queueDate)&&(!recycleOnly||p.recycle)
    &&(!accountFilter||queueAccountKey(p)===accountFilter)
    &&queueMatchesAssignee(p,af)
    &&(!q||postSearch35(p).includes(q)
      ||(qAccount&&searchFold(p.account||"").replace(/^@+/,"").includes(qAccount))));
  list=f?statusScope.filter(p=>p.status===f):statusScope;
  const pageMore=(shown,total)=>{
    const remaining=total-shown;
    return remaining>0?`<div class="empty">Showing ${shown} of ${total} matching posts.<div class="emptyact"><button type="button" class="ghost" data-act="showMorePosts" data-ev="click">Show ${Math.min(200,remaining)} more</button></div></div>`:"";
  };
  let shownList=list.slice(0,queueShowLimit);
  let moreHtml=pageMore(shownList.length,list.length);
  if(blocked){
    document.getElementById("posts").replaceChildren();
  }else if(!list.length){
    document.getElementById("posts").innerHTML=!posts.length?
      '<div class="empty queue-first-post"><b>No posts yet</b> Choose New post to start a draft.</div>':
      '<div class="empty"><b>No results match these filters</b> Clear the filters to see other posts.<div class="emptyact"><button type="button" class="ghost" data-act="clearQueueFilters" data-ev="click">Clear filters</button></div></div>';
  }else if(sort==="date"){
    // Group by the displayed date, then order each group by the actual instant.
    const groups=new Map();
    const groupKey=p=>isOverdueReadyPost(p)?"overdue":(p.date||"");
    for(const post of list){
      const key=groupKey(post);
      if(!groups.has(key))groups.set(key,[]);
      groups.get(key).push(post);
    }
    const rank=key=>key==="overdue"?"0000-00-00":key||"9999-99-99";
    const days=[...groups.keys()].sort((a,b)=>rank(a).localeCompare(rank(b)));
    shownList=[];
    let html="";
    for(const day of days){
      const room=queueShowLimit-shownList.length;
      if(room<=0)break;
      const rows=groups.get(day),label=day==="overdue"?"Overdue":queueDateLabel(day,rows);
      const visible=rows.slice(0,room);
      shownList.push(...visible);
      html+=`<div class="daygroup">${esc(label)}<span>${plural(rows.length,"post","posts")}${day&&day!=="overdue"?" — "+esc(day):""}</span></div>`;
      html+=visible.map(renderQueuePost).join("");
    }
    moreHtml=pageMore(shownList.length,list.length);
    document.getElementById("posts").innerHTML=html+moreHtml;
  }else{
    document.getElementById("posts").innerHTML=shownList.map(renderQueuePost).join("")+moreHtml; /* Cycle 33 (829) */
  }
  lastVisiblePostIds=new Set(shownList.map(p=>p.id)); /* Cycle 33 (829) */
  const activeFilters=[q,f,pf,wf,accountFilter,af,queueDate,recycleOnly,client].filter(Boolean).length;
  const filterButton=document.getElementById("q-filter-toggle");
  const moreFilters=[pf,wf,accountFilter,af,recycleOnly].filter(Boolean).length;
  filterButton.textContent=moreFilters?`More filters (${moreFilters})`:"More filters";
  const clear=queueSummaryButton("q-clear-filters","Clear search and filters","ghost small","clearQueueFilters");
  clear.hidden=!activeFilters;
  const countLabel=list.length===shownList.length
    ?plural(list.length,activeFilters?"matching post":"post",activeFilters?"matching posts":"posts")
    :`Showing ${shownList.length} of ${list.length}${activeFilters?" matching":""} posts`;
  const accountLabel=accountFilter?document.getElementById("q-account").selectedOptions[0]?.text:"";
  setCount("q-count",blocked?(clientState.state==="loading"?"Checking client filter":"Client filter unavailable"):countLabel+(accountLabel?" · "+accountLabel:""));
  const mineButton=queueSummaryButton("q-assigned-mine","Assigned to me","ghost small","toggleMyAssignments");
  mineButton.hidden=![...document.getElementById("q-assignee").options].some(o=>o.value==="mine");
  mineButton.setAttribute("aria-pressed",String(af==="mine"));
  const stopButton=queueSummaryButton("q-stop-repeating","Stop all local repeats","plain","stopAllRecycle");
  stopButton.hidden=!(recycleOnly&&activeFilters===1&&list.some(isLocalPersonalPost));
  renderQueueChips(statusScope);renderBulkBar();wireQueueDrag();
}
let dragPostId=null,recycleOnly=false;
function toggleRecycleOnly(){recycleOnly=!recycleOnly;const b=document.getElementById("q-recycle-btn");if(b)b.setAttribute("aria-pressed",String(recycleOnly));renderPosts();}
async function stopAllRecycle(){
  const targets=posts.filter(p=>p.recycle&&isLocalPersonalPost(p));
  if(!targets.length)return toast("No repeating posts stored only in this browser.");
  if(!(await askConfirm("Stop repeats on "+plural(targets.length,"local post","local posts")+
    "? Existing drafts and server posts will be kept.",{safeDefault:true})))return;
  if(targets.some(p=>!posts.includes(p)||!isLocalPersonalPost(p)||!p.recycle))
    return toast("Posts changed. Review the queue and try again.");
  if(!personalQueueWriteAllowed())return;
  const before=JSON.parse(JSON.stringify(posts));
  targets.forEach(p=>{p.recycle=0;p.recycle_until=undefined;addHistory(p,"Future repeat drafts stopped");});
  if(!store.set("sm-posts",posts)){posts=before;return;}
  renderPosts();renderDash();focusQueueSelection();
  toast("Future repeat drafts stopped on "+plural(targets.length,"local post","local posts")+". Server posts were not changed.");
}
function wireQueueDrag(){
  document.querySelectorAll("#posts .item[data-post-id]").forEach(item=>{
    const handle=item.querySelector(".draghandle");
    if(handle){
      handle.addEventListener("dragstart",e=>{dragPostId=+item.dataset.postId;item.classList.add("dragging");
        try{e.dataTransfer.setData("text/plain",String(dragPostId));e.dataTransfer.effectAllowed="move";}catch(err){}});
      handle.addEventListener("dragend",()=>{dragPostId=null;item.classList.remove("dragging");
        document.querySelectorAll("#posts .dragover").forEach(x=>x.classList.remove("dragover"));});
    }
    item.addEventListener("dragover",e=>{if(dragPostId===null)return;e.preventDefault();
      document.querySelectorAll("#posts .dragover").forEach(x=>x.classList.remove("dragover"));item.classList.add("dragover");});
    item.addEventListener("dragleave",e=>{if(!item.contains(e.relatedTarget))item.classList.remove("dragover");});
    item.addEventListener("drop",e=>{e.preventDefault();item.classList.remove("dragover");
      const id=dragPostId;dragPostId=null;if(id!==null)reorderPost(id,+item.dataset.postId);});
  });
}
let composerErrorField=null;
function showComposerSaveRecovery(message){
  let notice=document.getElementById("composer-save-recovery");
  if(!notice&&message){
    notice=document.createElement("p");
    notice.id="composer-save-recovery";
    notice.setAttribute("role","alert");
    document.getElementById("composer-review-title").parentElement.appendChild(notice);
  }
  if(notice){notice.classList.toggle("field-error",!!message);notice.textContent=message;}
}
function fieldError(msg,el){
  showComposerSaveRecovery("");
  const error=document.getElementById("p-error");
  if(composerErrorField){
    composerErrorField.removeAttribute("aria-invalid");
    const ids=(composerErrorField.getAttribute("aria-describedby")||"").split(/\s+/).filter(id=>id&&id!==error.id);
    if(ids.length)composerErrorField.setAttribute("aria-describedby",ids.join(" "));
    else composerErrorField.removeAttribute("aria-describedby");
  }
  composerErrorField=msg&&el?el:null;
  error.textContent=msg||"";
  if(composerErrorField){
    composerErrorField.setAttribute("aria-invalid","true");
    const ids=(composerErrorField.getAttribute("aria-describedby")||"").split(/\s+/).filter(Boolean);
    composerErrorField.setAttribute("aria-describedby",[...new Set([...ids,error.id])].join(" "));
    for(let group=composerErrorField.closest("details");group;group=group.parentElement.closest("details"))group.open=true;
    composerErrorField.focus();
  }
  if(msg)toast(msg);
}
function clearChangedComposerFieldError(...ids){
  if(composerErrorField&&ids.includes(composerErrorField.id))fieldError("");
}
for(const type of ["input","change"]){
  document.getElementById("s-composer").addEventListener(type,e=>{
    clearChangedComposerFieldError(e.target.id);
    if(e.target.id==="p-recycle"){
      clearChangedComposerFieldError("p-recycle-until");
      paintRepeatLimit();
    }
    if(["p-date","p-time","p-tz"].includes(e.target.id)){paintTzHint();renderPreview();}
  },true);
}
function paintTzHint(){
  const el=document.getElementById("tz-hint");if(!el)return;
  const tz=(document.getElementById("p-tz")||{}).value||"Asia/Karachi";
  const date=document.getElementById("p-date").value,time=document.getElementById("p-time").value;
  const schedule={date,time,timezone:tz};
  el.textContent=date?(clockProblem(schedule)||("Schedule: "+date+" · "+scheduleLabel(schedule)))
    :"Scheduled times use "+tz+". If no time is set, Ready posts use 09:00.";
}
// Mount beside the existing interval. The app shell keeps its HTML size budget.
(function mountRepeatLimit(){
  const field=document.createElement("div");
  field.id="repeat-limit-field";field.className="field";field.hidden=true;
  field.innerHTML=`<label class="flabel" for="p-recycle-until">Repeat through (optional)</label>
    <input id="p-recycle-until" type="date" aria-describedby="repeat-limit-hint" disabled>
    <p class="hintline" id="repeat-limit-hint">Last date for a new repeat draft, in the post's time zone. This does not change existing drafts.</p>`;
  document.getElementById("p-recycle").closest(".field").after(field);
})();
function paintRepeatLimit(){
  const active=Number(document.getElementById("p-recycle").value)>0;
  document.getElementById("repeat-limit-field").hidden=!active;
  document.getElementById("p-recycle-until").disabled=!active;
}
function resetComposerSettings({keepDraftSlides=false}={}){
  const title=document.getElementById("p-youtube-title");if(title)title.value="";
  clearComposerPrimaryAlt();
  draftMediaNeedsReattach=false;personalDestinationChosen=false;
  localMediaName="";mediaRevision++;
  // Post save ke baad agli post chup chaap purani setting mein na jaye:
  // qism, workspace aur file reset, timezone sirf yaad wali pasand par
  // wapis (hint mein saaf likha hai ke ye yaad rehti hai).
  document.getElementById("p-date").value="";document.getElementById("p-time").value="";
  document.getElementById("p-status").value="draft";document.getElementById("p-recycle").value="0";
  document.getElementById("p-recycle-until").value="";paintRepeatLimit();
  pendingAssigneeChoice=null;composerTeamVideo=null;
  document.getElementById("p-media").value="";document.getElementById("p-comment").value="";document.getElementById("p-variant-x").value="";document.getElementById("p-variant-li").value="";document.getElementById("p-variant-li-page").value="";
  extraVariantsCache={};renderExtraVariants({});
  window.OmniChannelConnect?.resetPlatformMeta?.();
  window.OmniComposerRich?.resetState?.();
  const typeEl=document.getElementById("p-type");if(typeEl)typeEl.value="post";
  const fileEl=document.getElementById("p-media-file");if(fileEl)fileEl.value="";
  if(window.OmniComposerMedia)window.OmniComposerMedia.clear({keepDraftSlides});
  const wsEl=document.getElementById("p-workspace");if(wsEl){wsEl.value="";wsEl.dataset.draftScope="";}
  renderComposerAssignee("");
  try{localStorage.removeItem("sm-composer-workspace")}catch(e){}
  const tzEl=document.getElementById("p-tz");
  if(tzEl){const pref=normTz38(store.get("sm-tz","Asia/Karachi"));
    window.OmniChannelConnect?.ensureTimeZoneOption?.(pref);
    tzEl.value=[...tzEl.options].some(o=>o.value===pref)?pref:"Asia/Karachi";}
  paintTzHint();
  if(window.__clearCrossSelection)window.__clearCrossSelection();
}
/* Composer draft poori state hai: caption, platform, account, date,
   time, status, media link, comment, variants, qism, timezone,
   workspace aur cross-post. Reload par sab wapis. Edit ke doran
   draft save nahi hota, warna edit asal draft ko kha jati thi. */
function collectComposerDraft({forStorage=false}={}){
  const v=id=>{const el=document.getElementById(id);return el?el.value:"";};
  const media=v("p-media");
  return {text:v("p-text"),platform:v("p-platform"),account:v("p-account"),
    ...(!editId&&!v("p-workspace")&&personalDestinationChosen?{destinationChosen:true}:{}),
    date:v("p-date"),time:v("p-time"),status:v("p-status"),
    media:forStorage&&/^data:/.test(media)?"":media,
    ...(activeComposerTeamVideo()?{team_video_asset_id:activeComposerTeamVideo().id}:{}),
    mediaName:!forStorage&&/^data:/.test(media)?localMediaName:"",
    mediaDropped:(forStorage&&/^data:/.test(media))||(draftMediaNeedsReattach&&!safeUrl(media.trim())&&!dataMediaOk(media.trim())), /* Cycle 24 (641): phone wali photo draft mein nahi rehti, ye sach saath rehta hai */
    comment:v("p-comment"),
    ...(v("p-youtube-title")?{youtube_title:v("p-youtube-title")}:{}),
    variantX:v("p-variant-x"),variantLi:v("p-variant-li"),variantLiPage:v("p-variant-li-page"),
    variants:Object.fromEntries(Object.entries(readComposerVariants()).filter(([k])=>!Object.hasOwn(VARIANT_FIELDS,k))),
    ...(()=>{const pm=window.OmniChannelConnect?.getPlatformMeta?.();return pm&&Object.keys(pm).length?{platform_meta:pm}:{};})(),
    ...(window.OmniComposerRich?.getDraftFields?.()||composerPrimaryAltFields()),
    type:v("p-type")||"post",tz:v("p-tz")||"Asia/Karachi",
    workspace:v("p-workspace"),assignee:pendingAssigneeChoice?.ws===v("p-workspace")?pendingAssigneeChoice.value:v("p-assignee"),recycle:v("p-recycle")||"0",
    ...(Number(v("p-recycle"))&&v("p-recycle-until")?{recycle_until:v("p-recycle-until")}:{}),
    cross:window.__crossSelection?window.__crossSelection():[],crossAccounts:window.__crossRecipients?window.__crossRecipients():{}};
}
function draftHasContent(d){
  return !!(d&&(d.destinationChosen===true||(d.text||"").trim()||d.youtube_title||d.date||d.time||d.media||(d.comment||"").trim()
    ||(d.variantX||"").trim()||(d.variantLi||"").trim()||(d.variantLiPage||"").trim()
    ||(d.variants&&Object.values(d.variants).some(v=>typeof v==="string"&&v.trim()))
    ||(d.platform_meta&&typeof d.platform_meta==="object"&&Object.keys(d.platform_meta).length>0)
    ||primaryMediaAlt(d)||(Array.isArray(d.thread_items)&&d.thread_items.length>0)
    ||Boolean(d.signature_id||d.customer_id||d.repeat_every_days||d.thread_delay_minutes||(Array.isArray(d.tag_ids)&&d.tag_ids.length))
    ||d.workspace||d.assignee||d.team_video_asset_id
    ||(Array.isArray(d.cross)&&d.cross.length)
    ||d.mediaDropped
    ||(d.status&&d.status!=="draft")||(d.type&&d.type!=="post")
    ||(d.recycle&&d.recycle!=="0")));
}
const TEAM_DRAFT_KEY="sm-verified-team-draft";
const TEAM_DRAFT_ACTIVE_KEY=TEAM_DRAFT_KEY+":active";
let workspaceDraftFault=false,workspaceDraftRestored=false,composerChangedOnPage=false;
function currentDraftMembership(ws){
  if(!backend.token||assigneeRosterToken!==backend.token||!["owner","admin","editor"].includes(workspaceRole(ws)))return null;
  const member=workspaceAssignees.find(m=>m.is_me&&Number(m.workspace_id)===Number(ws));
  return member?{server:backend.url,email:backend.email,member:member.id}:null;
}
const teamDraftSlot=ws=>TEAM_DRAFT_KEY+":"+serverId(ws);
function matchesSavedDraft(saved,ws){
  const member=currentDraftMembership(ws);
  return !!member&&String(saved?.draft?.workspace)===String(ws)&&member.server===saved.server
    &&member.email===saved.email&&member.member===saved.member;
}
function readWorkspaceDraft(ws){
  try{
    const saved=JSON.parse(sessionStorage.getItem(teamDraftSlot(ws))||sessionStorage.getItem(TEAM_DRAFT_KEY)||"null");
    return matchesSavedDraft(saved,ws)?saved.draft:null;
  }catch{return null;}
}
function clearWorkspaceDraftStorage(ws){
  try{
    if(ws){
      sessionStorage.removeItem(teamDraftSlot(ws));
      const recent=JSON.parse(sessionStorage.getItem(TEAM_DRAFT_KEY)||"null");
      if(String(recent?.draft?.workspace)===String(ws))sessionStorage.removeItem(TEAM_DRAFT_KEY);
    }else{
      for(const key of Object.keys(sessionStorage))if(key===TEAM_DRAFT_KEY||key.startsWith(TEAM_DRAFT_KEY+":"))sessionStorage.removeItem(key);
    }
    workspaceDraftFault=false;return true;
  }catch{workspaceDraftFault=true;return false;}
}
function loadVerifiedWorkspaceDraft(){
  if(workspaceDraftRestored||composerChangedOnPage||editId||!backend.token||assigneeRosterToken!==backend.token)return;
  let active=null,saved=null;
  try{
    active=sessionStorage.getItem(TEAM_DRAFT_ACTIVE_KEY);
    if(active==="")return;
    saved=JSON.parse((active?sessionStorage.getItem(teamDraftSlot(active)):null)||sessionStorage.getItem(TEAM_DRAFT_KEY)||"null");
  }catch{}
  const ws=active||saved?.draft?.workspace;
  if(!ws)return;
  if(!matchesSavedDraft(saved,ws)){clearWorkspaceDraftStorage(ws);return;}
  workspaceDraftRestored=true;applyComposerDraft(saved.draft);
}
const PERSONAL_DRAFT_KEY="sm-composer-draft-v2";
const PERSONAL_CONFLICT_KEY="sm-personal-draft-conflict";
let personalDraftBase=null,personalDraftConflict=false;
function readPersonalDraftRaw(){return localStorage.getItem(PERSONAL_DRAFT_KEY);}
function capturePersonalDraftConflict(draft){
  personalDraftConflict=true;
  if(draft)try{sessionStorage.setItem(PERSONAL_CONFLICT_KEY,JSON.stringify(draft))}catch{}
}
function clearPersonalDraftConflict(){
  personalDraftConflict=false;
  try{sessionStorage.removeItem(PERSONAL_CONFLICT_KEY)}catch{}
}
function personalDraftIsCurrent(draft){
  if(!personalDraftConflict&&readPersonalDraftRaw()===personalDraftBase)return true;
  capturePersonalDraftConflict(draft);return false;
}
function loadLatestPersonalDraft(){
  if(waitForDeviceAttachment())return;
  if(editId||collectComposerDraft().workspace)return;
  try{
    const raw=readPersonalDraftRaw(),draft=JSON.parse(raw||"null");
    if(draft?.workspace)throw new Error("Workspace draft is not personal");
    personalDraftBase=raw;clearPersonalDraftConflict();draftSaveFault=false;
    draftSavedAt=Number(draft?.savedAt)||0;
    resetComposerSettings();document.getElementById("p-text").value="";
    applyComposerDraft(draft||{});
    fieldError("");document.getElementById("p-text").focus();renderNavCounts();
    toast(draft?"The saved Personal draft is open.":"There is no saved Personal draft.");
  }catch{toast("Could not load the saved draft. Your changes are still in this tab.");}
}
async function keepThisPersonalDraft(){
  if(editId||collectComposerDraft().workspace||!personalDraftConflict)return;
  try{
    const compared=readPersonalDraftRaw();
    if(!await askConfirm("Replace the saved Personal draft with the version in this tab?",{safeDefault:true}))return;
    if(readPersonalDraftRaw()!==compared)return toast("The saved draft changed again. Review it before replacing it.");
    const draft=collectComposerDraft({forStorage:true});
    if(draftHasContent(draft)){
      if(storageRecoveryPending)throw new Error("Pending storage recovery");
      const savedAt=Date.now(),raw=JSON.stringify({...draft,savedAt});
      localStorage.setItem(PERSONAL_DRAFT_KEY,raw);
      personalDraftBase=raw;draftSavedAt=savedAt;draftSaveFault=false;clearPersonalDraftConflict();
    }else{
      personalDraftBase=compared;clearPersonalDraftConflict();
      if(!clearComposerDraftStorage()){capturePersonalDraftConflict(draft);throw new Error("Draft was not removed");}
    }
    fieldError("");paintDraftState();renderNavCounts();
    document.getElementById("p-text").focus();toast("The version from this tab is now the saved draft.");
  }catch{toast("Could not replace the saved draft. Your changes are still in this tab.");}
}
window.addEventListener("storage",event=>{
  if(event.key!==PERSONAL_DRAFT_KEY&&event.key!==null)return;
  try{if(readPersonalDraftRaw()!==personalDraftBase)capturePersonalDraftConflict();}
  catch{draftSaveFault=true;}
  paintDraftState();
});
function clearComposerDraftStorage(){
  try{
    if(!personalDraftIsCurrent(collectComposerDraft({forStorage:true})))return false;
    localStorage.removeItem("sm-composer-draft");
    localStorage.removeItem(PERSONAL_DRAFT_KEY);
    personalDraftBase=null;draftSaveFault=false;draftSavedAt=0;return true;
  }catch(e){draftSaveFault=true;return false;}
}
function saveComposerDraft(){
  if(editId)return; // Edits must not overwrite the independent new draft.
  const d=collectComposerDraft({forStorage:true});composerChangedOnPage=true;
  document.getElementById("p-workspace").dataset.draftScope=d.workspace;
  try{sessionStorage.setItem(TEAM_DRAFT_ACTIVE_KEY,d.workspace)}catch{}
  if(d.workspace){
    const membership=currentDraftMembership(d.workspace);
    try{
      if(!membership)throw new Error("Workspace has not been verified");
      if(draftHasContent({...d,workspace:""})){
        const json=JSON.stringify({...membership,draft:d});
        sessionStorage.setItem(teamDraftSlot(d.workspace),json);
        sessionStorage.setItem(TEAM_DRAFT_KEY,json);
      }else if(!clearWorkspaceDraftStorage(d.workspace))throw new Error("Draft could not be cleared");
      workspaceDraftFault=false;
    }catch{workspaceDraftFault=true;}
    paintDraftState();renderNavCounts();return;
  }
  if(draftHasContent(d)){
    const savedAt=Date.now();
    try{
      if(storageRecoveryPending)throw new Error("Pending storage recovery");
      if(!personalDraftIsCurrent(d)){paintDraftState();return;}
      const raw=JSON.stringify({...d,savedAt});
      localStorage.setItem(PERSONAL_DRAFT_KEY,raw);
      personalDraftBase=raw;draftSavedAt=savedAt;draftSaveFault=false;
    }catch(e){draftSaveFault=true;}
  }else clearComposerDraftStorage();
  paintDraftState();renderNavCounts();
}
window.__saveComposerDraft=saveComposerDraft;
function applyComposerDraft(d){
  if(!d||typeof d!=="object")return;
  personalDestinationChosen=!d.workspace&&d.destinationChosen===true;
  const set=(id,val)=>{const el=document.getElementById(id);
    if(el&&val!==undefined&&val!==null)el.value=val;};
  if(d.platform&&LIMITS[d.platform])set("p-platform",d.platform);
  renderAccountSelect(d.account||"");
  renderComposerWorkspace();
  const ws=document.getElementById("p-workspace");
  if(ws&&d.workspace&&![...ws.options].some(o=>o.value===String(d.workspace))){
    const opt=document.createElement("option");opt.value=String(d.workspace);
    opt.textContent="Team: workspace "+d.workspace;ws.appendChild(opt);}
  set("p-workspace",d.workspace||"");
  ws.dataset.draftScope=ws.value;
  composerTeamVideo=boundTeamVideo(d.team_video_asset_id,ws.value);
  renderComposerAssignee(d.assignee||"");
  set("p-text",d.text||"");set("p-youtube-title",draftYoutubeTitle(d.youtube_title));set("p-date",d.date||"");set("p-time",d.time||"");
  set("p-status",d.status||"draft");set("p-media",d.media||"");set("cr-main-alt-text",primaryMediaAlt(d));
  draftMediaNeedsReattach=!!d.mediaDropped&&!safeUrl(d.media||"")&&!dataMediaOk(d.media||"");
  mediaRevision++;localMediaName=/^data:/.test(d.media||"")?(d.mediaName||""):"";
  set("p-comment",d.comment||"");set("p-variant-x",d.variantX||"");
  set("p-variant-li",d.variantLi||"");set("p-variant-li-page",d.variantLiPage||"");set("p-type",d.type||"post");
  if(d.tz){const resolvedTz=normTz38(d.tz);window.OmniChannelConnect?.ensureTimeZoneOption?.(resolvedTz);set("p-tz",resolvedTz);}
  const repeat=repeatFields(d);
  set("p-recycle",String(repeat.recycle));
  set("p-recycle-until",repeat.recycle_until||"");paintRepeatLimit();
  if(window.__setCrossSelection)window.__setCrossSelection(Array.isArray(d.cross)?d.cross:[],d.crossAccounts);
  else{window.__pendingCross=Array.isArray(d.cross)?d.cross:[];window.__pendingCrossAccounts=d.crossAccounts;}
  renderExtraVariants(d.variants||{});
  window.OmniChannelConnect?.setPlatformMeta?.(d.platform_meta||{},d.platform||document.getElementById("p-platform")?.value||"");
  window.OmniComposerRich?.setPostFields?.(d);
  paintTzHint();syncPlatformPicker();updateCount();renderPreview();paintDraftState();paintComposerReview();
}
function switchComposerDraftScope(){
  const ws=document.getElementById("p-workspace");
  const target=ws.value,previous=ws.dataset.draftScope||"";
  if(target!==previous&&waitForDeviceAttachment()){ws.value=previous;return;}
  if(editId){ws.dataset.draftScope=target;return;}
  if(target===previous)return;
  ws.value=previous;
  const source=collectComposerDraft();
  if(draftHasContent({...source,workspace:""})){
    if(/^data:/.test(source.media)){
      toast("Remove the local attachment or save this draft to the queue before switching workspaces.");
      return;
    }
    saveComposerDraft();
    if(previous?workspaceDraftFault:(draftSaveFault||personalDraftConflict)){
      toast("This draft could not be saved. Keep this workspace open and copy your work before switching.");
      return;
    }
  }
  const stored=target?readWorkspaceDraft(target):store.get("sm-composer-draft-v2",null);
  const draft=stored&&String(stored.workspace||"")===target?stored:null;
  resetComposerSettings();
  if(!draft){
    document.getElementById("p-text").value="";
    renderAccountSelect("");
  }
  applyComposerDraft(draft||{workspace:target,platform:source.platform});
  try{sessionStorage.setItem(TEAM_DRAFT_ACTIVE_KEY,target)}catch{}
  composerChangedOnPage=true;
  renderNavCounts();
  if(draft)toast(target?"Workspace draft restored.":"Personal draft restored.");
}
function restoreStashOrClear(stash,{persist=true}={}){
  const restoreSlides=!stash?.workspace&&stash?.draftSlides?.items?.length;
  resetComposerSettings({keepDraftSlides:Boolean(restoreSlides)});
  const hasStash=!!stash&&draftHasContent(stash);
  if(!persist)try{sessionStorage.setItem(TEAM_DRAFT_ACTIVE_KEY,hasStash?String(stash.workspace||""):"")}catch{}
  if(hasStash){
    applyComposerDraft(stash);
    if(restoreSlides)window.OmniComposerMedia?.restoreDraftState(stash.draftSlides);
    if(persist)saveComposerDraft();
    return true;
  }
  if(persist)clearComposerDraftStorage();
  document.getElementById("p-text").value="";
  updateCount();renderPreview();paintDraftState();paintComposerReview();renderNavCounts();
  return false;
}
async function openNewPost(){
  if(currentSection==="queue"&&queueDate){
    return calDay(queueDate,queueEntryScope(history.state?.omniQueue));
  }
  const teamFilter=()=>currentSection==="queue"&&!queueDate&&!queueEntryPostId
    &&document.getElementById("s-queue").classList.contains("active")?document.getElementById("q-workspace").value:"";
  const selected=teamFilter(),team=serverId(selected)?selected:"";
  const session=team?personalSyncScope():"";
  const canWrite=()=>["owner","admin","editor"].includes(workspaceRole(team));
  const teamCurrent=()=>team===teamFilter()&&team===String(workspaceId)&&
    session===personalSyncScope()&&canWrite()&&!needsWorkspaceSetup("composer");
  const stale=()=>toast("The Team queue changed. Open the intended workspace and try again.");
  if(team){
    if(!canWrite())return toast("You can’t create posts in this workspace. Choose Personal or a workspace where you can edit.");
    if(team!==String(workspaceId))return toast("Activate "+workspaceName(Number(team))+" in Team first to use its accounts for this post.");
    if(!teamCurrent())return stale();
  }
  if(editId){
    if(waitForDeviceAttachment())return;
    if(addPostBusy||savedComposerCaches.has(editId))
      return toast("Finish saving the current edit in Compose before starting a new post.");
    const editing=editId,from=currentSection,stash=preEditDraft;
    const hasStash=draftHasContent(stash);
    const next=hasStash?"Your separate draft will open.":"A new post will open.";
    const message="Leave the current edit? Unsaved changes to the queued post will be lost. "+next;
    if(!await askConfirm(message,{safeDefault:true,okLabel:"Leave edit"}))return;
    if(editId!==editing||currentSection!==from||addPostBusy)return;
    if(team&&!teamCurrent())return stale();
    resetEditUI();
    if(!restoreStashOrClear(stash,{persist:false})&&stash)applyComposerDraft(stash);
    fieldError("");
  }
  if(team){
    const scope=document.getElementById("p-workspace");
    if(scope.value!==team){
      if(waitForDeviceAttachment())return;
      const draft=collectComposerDraft(),visible=JSON.stringify(draft);
      if(draftHasContent({...draft,workspace:""})){
        const prior=draft.workspace?workspaceName(Number(draft.workspace)):"Personal";
        if(askResolve||!await askConfirm("Open a separate draft for "+workspaceName(Number(team))+
          "? Your current draft will stay in "+prior+".",{safeDefault:true,okLabel:"Open Team draft"}))return;
        if(visible!==JSON.stringify(collectComposerDraft()))return stale();
      }
      if(!teamCurrent()||editId||addPostBusy)return stale();
      scope.value=team;
      switchComposerDraftScope();
      if(scope.value!==team)return;
    }
  }
  openSection("composer");
  document.getElementById("p-text").focus();
}
async function cancelEdit(){
  if(!editId||askResolve||waitForDeviceAttachment())return;
  if(addPostBusy)return toast("Wait for this edit to finish saving.");
  if(composerEditChanged()){
    const editing=editId,session=personalSyncScope(),stash=preEditDraft,opener=document.getElementById("cancel-edit");
    const discard=await askConfirm("Discard your unsaved changes to this queued post? The saved post will not change.",{
      safeDefault:true,okLabel:"Discard changes"
    });
    if(currentSection!=="composer"||editId!==editing||preEditDraft!==stash||session!==personalSyncScope()||addPostBusy)return;
    if(!discard){opener?.focus({preventScroll:true});return;}
    if(waitForDeviceAttachment())return;
  }
  finishComposerCancel();
}
function finishComposerCancel(){
  const stash=preEditDraft;resetEditUI();
  const restored=restoreStashOrClear(stash);
  fieldError("");
  document.getElementById("p-text").focus();
  toast(restored?"Edit canceled. Your previous draft was restored.":"Edit canceled.");
}
async function discardComposerDraft(){
  if(waitForDeviceAttachment())return;
  if(editId||!draftHasContent(collectComposerDraft()))return;
  if(!(await askConfirm("Discard this unsaved post? Posts already in your queue will not change.",{safeDefault:true})))return;
  const workspace=collectComposerDraft().workspace;
  if(!(workspace?clearWorkspaceDraftStorage(workspace):clearComposerDraftStorage())){
    paintDraftState();return toast("Could not discard the draft. Its contents are still here.");
  }
  if(workspace){
    restoreStashOrClear(store.get("sm-composer-draft-v2",null));fieldError("");
    document.getElementById("p-text").focus();return toast("Workspace draft discarded.");
  }
  resetComposerSettings();
  const input=document.getElementById("p-text");
  input.value="";fieldError("");updateCount();renderPreview();paintDraftState();paintComposerReview();renderNavCounts();
  input.focus();toast("Draft discarded.");
}
function paintComposerAccountHint(){
  const sel=document.getElementById("p-account"),hint=document.getElementById("account-hint");
  if(!sel||!hint)return;
  hint.textContent=sel.selectedOptions[0]?.dataset.missing==="true"
    ?"This draft still points to its original account. Select an available account before marking it ready."
    :!sel.value?"Add or select an account before marking a post ready."
    :backend.token?"This post uses the selected account.":"This post uses the selected account. Saving an account does not connect it.";
}
function composerAvailableAccounts(platform){
  return accountsForPlatform(platform,{withFallback:false}).filter(h=>!backend.token||
    accountConnectionStatus(platform,h)==="connected"||
    !STARTER_ACCOUNTS.some(a=>basePlatform(a.name)===platform&&sameAccount(a.user,h)));
}
function renderAccountSelect(keep){
  const sel=document.getElementById("p-account");if(!sel)return;
  const plat=document.getElementById("p-platform").value;
  const samePlatform=sel.dataset.platform===plat;
  const preservingDraft=samePlatform&&!!sel.value&&(!!editId||draftHasContent(collectComposerDraft()));
  const preserveBlank=keep===""||(keep===undefined&&samePlatform&&sel.dataset.unassigned==="true"&&!sel.value);
  const chosen=preserveBlank?"":keep||(preservingDraft?sel.value:"");
  const saved=composerAvailableAccounts(plat);
  const verified=saved.find(h=>accountConnectionStatus(plat,h)==="connected");
  // Cycle 10 (285): edit wali post ka account list mein na ho to wo
  // khamoshi se default par nahi badalta, option ban kar rehta hai
  const exact=chosen?saved.find(h=>sameAccount(h,chosen)):undefined;
  const missing=!!chosen&&!exact;
  const options=missing?[chosen,...saved]:saved;
  let remembered="";try{remembered=localStorage.getItem("sm-account-"+plat)||""}catch(e){}
  sel.dataset.platform=plat;
  sel.dataset.unassigned=String(preserveBlank);
  sel.innerHTML=(preserveBlank&&options.length?'<option value="">Choose an account</option>':"")+(options.length?options.map((h,i)=>{
    const unavailable=missing&&i===0;
    const status=unavailable?"":accountConnectionStatus(plat,h);
    const starter=STARTER_ACCOUNTS.some(a=>basePlatform(a.name)===plat&&sameAccount(a.user,h));
    return `<option value="${esc(h)}"${unavailable?' data-missing="true"':""}>${esc(h)}${unavailable?" — unavailable":status==="connected"?" — connected":status==="local_mark"?" — marked locally":starter?" — starter account":""}</option>`;
  }).join(""):'<option value="">No account selected</option>');
  sel.value=preserveBlank?"":missing?chosen:exact||(verified|| (saved.includes(remembered)?remembered:(saved.includes(defaultAccountFor(plat))?defaultAccountFor(plat):saved[0]||"")));
  paintComposerAccountHint();window.__queueTimeHint?.();
}
function waitForDeviceAttachment(){
  if(!window.OmniComposerMedia?.isSavingDeviceAttachment?.())return false;
  toast("Wait for the attachment to finish saving. You can keep editing the caption.");
  return true;
}
function paintComposerReview(){
  const btn=document.getElementById("add-post-btn"),status=document.getElementById("p-status");
  if(!btn||!status)return;
  const workspace=document.getElementById("p-workspace");
  const team=!!workspace.value,role=workspaceRole(workspace.value);
  const teamCarousel=team&&document.getElementById("p-type").value==="carousel";
  const newTeamCarousel=teamCarousel&&!editId;
  const source=editId?posts.find(p=>p.id===editId):null;
  let carouselHelp=document.getElementById("team-carousel-help");
  document.getElementById("composer-media-field")?.classList.toggle("team-carousel-media",teamCarousel);
  const localMediaHelp=document.getElementById("personal-media-hint");
  if(localMediaHelp){
    localMediaHelp.hidden=teamCarousel;
    if(!carouselHelp&&teamCarousel){
      carouselHelp=document.createElement("p");carouselHelp.id="team-carousel-help";carouselHelp.className="hintline";carouselHelp.tabIndex=-1;
      localMediaHelp.after(carouselHelp);
    }
  }
  if(carouselHelp){
    carouselHelp.hidden=!teamCarousel;
    if(teamCarousel)carouselHelp.textContent=newTeamCarousel
      ?"Save a team draft, then add 2–10 PNG or JPEG slides in Queue. You can preview and download them; automatic publishing is not available."
      :"Add, reorder, or preview shared slides in Queue → Team carousel media. Automatic publishing is not available.";
  }
  if(newTeamCarousel)status.value="draft";
  const messageOnly=isMessageOnly(document.getElementById("p-platform").value);
  document.getElementById("wa-compose-next").hidden=!messageOnly;
  const locked=team&&!["owner","admin","editor"].includes(role);
  const savingAttachment=window.OmniComposerMedia?.isSavingDeviceAttachment?.();
  btn.disabled=locked||!!savingAttachment;
  status.disabled=locked;
  for(const option of status.options)option.disabled=(messageOnly&&option.value!=="draft")||
    (newTeamCarousel&&option.value!=="draft")||
    (teamCarousel&&["ready","posted"].includes(option.value)&&option.value!==source?.status)||
    (role==="editor"&&["ready","posted"].includes(option.value));
  for(const option of workspace.options)option.disabled=!!source?.workspace_id&&!workspaceManager(source.workspace_id)&&Number(option.value)!==Number(source.workspace_id);
  const wsHint=document.getElementById("ws-hint");
  if(locked)wsHint.textContent=role==="viewer"?"You have view-only access. Choose Personal or a workspace where you can edit.":"Workspace permissions are not loaded. Choose Personal or check Team.";
  else if(team&&role==="editor")wsHint.textContent="Editors can save their own drafts or submit them for approval.";
  else if(team)wsHint.textContent="This workspace can save posts and complete reviews.";
  else wsHint.textContent=backend.token?"Personal posts are separate from shared workspaces.":"Sign in to use a team workspace. Until then, posts are personal.";
  const review=status.value==="review";
  const prior=editId?posts.find(p=>p.id===editId):null;
  btn.textContent=savingAttachment?"Saving attachment…":messageOnly?"Save message draft":newTeamCarousel?"Save draft and add slides":editId&&(!review||prior?.status==="review")?"Save changes"
    :review?(team?"Submit for review":"Save for local review"):editId?"Save changes":"Add to queue";
  const hint=document.getElementById("p-assignee-hint");
  hint.textContent=team
    ?"Choose a member of this workspace. They can find the draft under Assigned to me. No notification is sent."
    :review?"Local review is a status saved in this browser. No reviewer is notified.":"Assignments are stored in this browser only.";
}
function renderComposerWorkspace(){
  const profile=channelPreferences();
  const prompts={creator:"Share a lesson about ",brand:"Answer a customer question about ",agency:"Describe a client result related to "};
  document.getElementById("p-text").placeholder=profile.topic?
    prompts[profile.role]+profile.topic:"Write the opening line of your post";
  const sel=document.getElementById("p-workspace");if(!sel)return;
  const cur=sel.value;
  sel.innerHTML='<option value="">Personal</option>'+
    workspaces.map(w=>`<option value="${serverId(w.id)}">Team: ${esc(w.name)} (${esc(w.role)})</option>`).join("");
  if(cur&&![...sel.options].some(o=>o.value===cur)){
    const opt=document.createElement("option");opt.value=cur;
    opt.textContent="Team: workspace "+cur;sel.appendChild(opt);}
  sel.value=cur||"";
  const hint=document.getElementById("ws-hint");
  if(hint)hint.textContent=!backend.token
    ? "Sign in to use a team workspace. Until then, posts are personal."
    : workspaces.length
      ? "Editors submit team posts for review. Admins and owners approve them."
      : "You are signed in. Open Team to load your workspaces.";
  renderComposerAssignee();paintComposerReview();
}
const savedComposerCaches=new Map();
const personalCachePost=p=>Boolean(p&&!p.workspace_id&&!p.workspace_name);
function reconcilePersonalPostCache(changes,{checkOnly=false}={}){
  const postKey="sm-posts",assignKey="sm-assign";
  const postRaw=localStorage.getItem(postKey),assignRaw=localStorage.getItem(assignKey);
  const rows=JSON.parse(postRaw??"[]"),assign=JSON.parse(assignRaw??"{}");
  if(storageRecoveryPending||unreadableStorage.has(postKey)||unreadableStorage.has(assignKey)
    ||!Array.isArray(rows)||!assign||typeof assign!=="object"||Array.isArray(assign))
    throw new Error("Personal storage could not be read. Restore access without resetting your data.");
  const ids=new Set(),serverIds=new Set();
  for(const row of rows){
    const id=numId(row?.id),sid=serverId(row?.server_id);
    if(!personalCachePost(row)||!id||ids.has(id)||(sid&&serverIds.has(sid)))
      throw new Error("Personal storage has conflicting records. Back up your data before changing it.");
    ids.add(id);if(sid)serverIds.add(sid);
  }
  const canonical=row=>JSON.stringify(sanitizePosts([row])[0]);
  let postChanged=false,assignmentChanged=false;
  for(const {source,target,assignee,expectedAssignee,remote} of changes){
    const id=numId(source?.id||target?.id),sid=serverId(source?.server_id||target?.server_id);
    const at=rows.findIndex(r=>numId(r.id)===id||(sid&&serverId(r.server_id)===sid));
    const row=at<0?null:rows[at];
    if(source&&(!row||numId(row.id)!==id||serverId(row.server_id)!==serverId(source.server_id)
       ||canonical(row)!==canonical(source))){
      if(remote&&!row&&!target)continue; // The exact server move was already applied by another tab.
      throw new Error("The affected Personal post changed in another tab. Copy your changes and reopen Queue.");
    }
    if(!source&&row){
      if(remote&&sid&&serverId(row.server_id)===sid)continue; // Keep the existing Personal copy.
      throw new Error("A Personal copy already exists. Open Queue to review it before replacing anything.");
    }
    if(expectedAssignee!==undefined&&Number(assign[id]||0)!==expectedAssignee)
      throw new Error("The affected post's assignment changed in another tab. Reopen Queue before replacing it.");
    if(checkOnly)continue;
    if(target){
      if(at<0){if(rows.length>=5000)throw new Error("The Personal queue is full.");rows.push(target);}
      else rows[at]={...row,...target};
    }
    else if(at>=0)rows.splice(at,1);
    postChanged=true;
    if(assignee!==undefined&&Number(assign[id]||0)!==assignee){
      if(assignee)assign[id]=assignee;else delete assign[id];
      assignmentChanged=true;
    }
  }
  if(checkOnly)return null;
  if(!postChanged)return {rows:sanitizePosts(rows),assign};
  const assertCurrent=expectedAssign=>{
    if(localStorage.getItem(postKey)!==postRaw||localStorage.getItem(assignKey)!==expectedAssign)
      throw new Error("The Personal queue changed while saving. Retry from this tab.");
  };
  const nextPosts=JSON.stringify(rows),nextAssign=JSON.stringify(assign);
  let wroteAssignment=false;
  try{
    assertCurrent(assignRaw);
    if(assignmentChanged){localStorage.setItem(assignKey,nextAssign);wroteAssignment=true;}
    assertCurrent(wroteAssignment?nextAssign:assignRaw);
    localStorage.setItem(postKey,nextPosts);
  }catch(error){
    if(wroteAssignment)try{
      if(localStorage.getItem(assignKey)===nextAssign){
        if(assignRaw===null)localStorage.removeItem(assignKey);
        else localStorage.setItem(assignKey,assignRaw);
      }
    }catch{} // Do not roll back over another tab's assignments.
    throw error;
  }
  return {rows:sanitizePosts(rows),assign};
}
function applySavedComposerCache(cache){
  const {post,delta}=cache;
  const updated=reconcilePersonalPostCache([delta]);
  assignees=updated.assign;
  posts=[...updated.rows,...posts.filter(p=>!personalCachePost(p)&&p.id!==post.id&&p.server_id!==post.server_id)];
  if(!personalCachePost(post))posts.push(post);
}
function savedComposerCacheError(cache,error){
  savedComposerCaches.set(cache.id,cache);
  fieldError("The server saved the post, but this browser copy was not updated. "
    + error.message + " Save changes retries the browser copy only.");
}
function retrySavedComposerCache(cache){
  if(cache.scope!==personalSyncScope()){
    savedComposerCaches.delete(cache.id);
    return fieldError("The earlier server save belongs to a different session. Reopen Queue to review it.");
  }
  try{applySavedComposerCache(cache);}
  catch(error){return savedComposerCacheError(cache,error);}
  savedComposerCaches.delete(cache.id);
  if(JSON.stringify(collectComposerDraft())===cache.form){
    const stash=preEditDraft;resetEditUI();restoreStashOrClear(stash,{persist:false});
    fieldError("");toast("Browser copy updated. No second server save was sent.");
  }else fieldError("The browser has the saved server version. New changes in this form were not sent.");
  renderPosts();renderDash();
}
let addPostBusy=false,postIdem={key:"",fingerprint:""};
async function addPost(){
  // Cycle 11 (319): duplicate confirm khula ho to doosra click doosri
  // post nahi banata
  if(addPostBusy)return;
  if(waitForDeviceAttachment())return;
  if(checkingMediaRevision===mediaRevision)return toast("Wait for the attached file to finish checking before saving.");
  addPostBusy=true;
  try{await addPostInner();}finally{addPostBusy=false;}
}
async function addPostInner(){
  const pendingCache=savedComposerCaches.get(editId);
  if(pendingCache)return retrySavedComposerCache(pendingCache);
  if(!verifyCsvEdit())return;
  const textEl=document.getElementById("p-text"),text=textEl.value; /* Cycle 32 (796) */
  const plat=document.getElementById("p-platform").value,lim=LIMITS[plat]||2200;
  const titleField=document.getElementById("p-youtube-title");
  const youtubeTitle=titleField?.value||"";
  if(youtubeTitle){
    if(document.getElementById("p-workspace").value)
      return fieldError("Separate YouTube titles are Personal only. Save a Personal copy, or clear the title to use Team.",titleField);
    if(!youtubeTitleApplies(plat,document.getElementById("p-type").value))
      return fieldError("To keep the title, choose a primary YouTube account and Long video or Reel / Short. Or clear the title.",titleField);
    const issue=youtubeTitleIssue(youtubeTitle);
    if(issue)return fieldError(issue,titleField);
  }
  if(!editId&&!document.getElementById("p-workspace").value){
    try{if(!personalDraftIsCurrent(collectComposerDraft({forStorage:true}))){
      paintDraftState();return fieldError("Resolve the draft changed in another tab before adding it to the queue.",document.getElementById("load-latest-draft"));
    }}catch{/* Existing queue storage recovery guards handle unavailable storage. */}
  }
  if(isMessageOnly(plat)&&document.getElementById("p-status").value!=="draft")return fieldError(WHATSAPP_DRAFT_ONLY,document.getElementById("p-status"));
  if(!hasVisible(text))return fieldError("Enter a caption before adding this post to the queue.",textEl); /* Cycle 30 (753) */
  /* Cycle 36 (878): control/bidi harf local save ho kar reload par
     badal jata tha aur sync girata tha, yahin rukta hai */
  if(hasBadChars(text))return fieldError("Remove hidden control characters from the caption and try again.",textEl);
  if(charCount(text)>70000)return fieldError("Shorten your caption to 70,000 characters or fewer.",textEl); /* Cycle 28 (722) */
  /* Cycle 16 (431): apnay platform ki variant chhoti ho to lamba asal caption rukawat nahi */
  const variants=readComposerVariants(),selectedCaption=captionChoice(plat,text,variants);
  const effective=selectedCaption.text;
  const captionField=variantFieldFor(selectedCaption.source)||textEl;
  /* Cycle 29 (738): draft/review lambi ho sakti hai, jaisay
     backend/MCP/CSV mein hai; had ready/posted par hai. */
  if(plat===X_PLATFORM&&!globalThis.OmniXText&&["ready","posted"].includes(document.getElementById("p-status").value))
    return fieldError("The X character counter did not load. Reload or save this post as a draft.",textEl);
  if(["ready","posted"].includes(document.getElementById("p-status").value)&&captionLength(plat,effective)>lim)return fieldError(plat===MASTODON_PLATFORM?mastodonReadyHelp():plat+" allows "+lim.toLocaleString("en")+" characters. Your caption is "+(captionLength(plat,effective)-lim)+" characters over. Shorten it, change platform or save a draft.",captionField);
  const mediaEl=document.getElementById("p-media"),privateVideo=activeComposerTeamVideo();
  if(privateVideo&&(document.getElementById("p-status").value!=="draft"||
      document.getElementById("p-type").value!=="reel"||mediaEl.value.trim()))
    return fieldError("A private Team video can only stay on a Reel draft. Remove it before changing format, adding a link or submitting.",document.getElementById("remove-media"));
  if(draftMediaNeedsReattach&&!mediaEl.value.trim()){
    if(draftMediaRestorePending)return toast("Wait for the saved attachment to finish loading before saving this draft.");
    return fieldError("The attachment was not restored. Reattach the file, paste a media link, or choose Continue without media.",mediaEl);
  }
  if(mediaEl.value.trim()&&!safeUrl(mediaEl.value.trim())&&!dataMediaOk(mediaEl.value.trim()))return fieldError("Use an HTTP or HTTPS link, or choose a supported media file within the size limit.",mediaEl); /* Cycle 23 (617) */
  /* Cycle 22 (573): 500 se lamba media link server sync gira deta tha */
  if(safeUrl(mediaEl.value.trim()).length>500)return fieldError("Use a media link of 500 characters or fewer.",mediaEl); /* Cycle 28 (725): asal href ki lambai hai */
  if(document.getElementById("p-status").value==="ready"){
    const postType=document.getElementById("p-type").value;
    const local=!document.getElementById("p-workspace").value&&!posts.find(p=>p.id===editId)?.server_id;
    const item=local&&postType==="reel"?deviceVideoItem(window.OmniComposerMedia?.getItems()):null;
    let issue;
    if(item){
      const before=JSON.stringify(collectComposerDraft()),revision=mediaRevision,editing=editId,scope=personalSyncScope();
      const original=await window.OmniComposerMedia?.readStoredVideo?.(item);
      if(revision!==mediaRevision||editId!==editing||scope!==personalSyncScope()||before!==JSON.stringify(collectComposerDraft()))
        return fieldError("The draft changed while checking the video. Review it and try again.",mediaEl);
      issue=original?"":missingOriginalVideo;
    }else issue=readyMediaIssue({post_type:postType,media:mediaEl.value},{local});
    if(issue)return fieldError(issue,mediaEl.hidden?document.getElementById("p-media-file"):mediaEl);
  }
  const commentEl=document.getElementById("p-comment");
  /* Cycle 31 (773): na-dikhne wala comment/variant yahin rukta hai,
     warna team save/sync server par girta tha */
  if(commentEl.value.trim()&&!hasVisible(commentEl.value))
    return fieldError("Enter visible text in First comment, or leave it blank.",commentEl);
  if(hasBadChars(commentEl.value)) /* Cycle 36 (878) */
    return fieldError("Remove hidden control characters from the first comment.",commentEl);
  for(const vel of [...Object.values(VARIANT_FIELDS).map(vid=>document.getElementById(vid)),...document.querySelectorAll("#p-variants-extra textarea[data-variant-platform]")]){
    if(!vel)continue;
    if(vel.value.trim()&&!hasVisible(vel.value))
      return fieldError("Enter visible text for the variant, or leave it blank.",vel);
    if(hasBadChars(vel.value)) /* Cycle 36 (878) */
      return fieldError("Remove hidden control characters from the variant.",vel);
  }
  /* Cycle 23 (618): pehle comment ki had platform wali hai, har jagah 2,200 nahi */
  /* Cycle 34 (845): draft/review mein bhi comment 5,000 se lamba
     save nahi hota, warna poora sync server par girta tha */
  if(charCount(preserveText(commentEl.value))>5000)return fieldError("Shorten your first comment to 5,000 characters or fewer.",commentEl);
  const commentLim=Math.min(5000,LIMITS[plat]||5000);
  if(["ready","posted"].includes(document.getElementById("p-status").value)&&charCount(preserveText(commentEl.value))>commentLim /* Cycle 32 (796) */)return fieldError("The first comment is too long for "+plat+". Use "+commentLim.toLocaleString("en")+" characters or fewer, or save a draft.",commentEl); /* Cycle 29 (738) */
  const statusVal=document.getElementById("p-status").value,dateVal=document.getElementById("p-date").value;
  const timeVal=document.getElementById("p-time").value;
  const accountEl=document.getElementById("p-account");
  if(statusVal==="review"&&document.getElementById("p-workspace").value&&
      (!accountEl.value||accountEl.selectedOptions[0]?.dataset.missing==="true"))
    return fieldError("Choose an account before submitting for team review, or save a draft.",accountEl);
  const keepingPosted=editId&&posts.some(p=>p.id===editId&&p.status==="posted"&&p.platform===plat&&sameAccount(p.account,accountEl.value));
  if((statusVal==="ready"||(statusVal==="posted"&&!keepingPosted))&&(!accountEl.value||accountEl.selectedOptions[0]?.dataset.missing==="true"))
    return fieldError("Select an available account before changing the publishing status.",accountEl);
  if(statusVal==="ready"&&!canUseReadyAccount(plat,accountEl.value,document.getElementById("p-workspace").value))
    return fieldError("Connect this account in Accounts before marking the post ready. You can still save a draft.",accountEl);
  if(statusVal==="ready"&&!dateVal)return fieldError("Choose a date before marking the post ready.",document.getElementById("p-date"));
  const scheduleInput={date:dateVal,time:timeVal,timezone:document.getElementById("p-tz").value||"Asia/Karachi"};
  const timeIssue=validDate(dateVal)&&(!timeVal||validTime(timeVal))?clockProblem(scheduleInput):"";
  if((statusVal==="ready"||(statusVal==="posted"&&timeVal))&&timeIssue)return fieldError(timeIssue,document.getElementById("p-time"));
  if(statusVal==="posted"&&dateVal&&dateVal>todayInTz((document.getElementById("p-tz")||{}).value))return fieldError("A posted item cannot have a future date. Use Ready to schedule it.",document.getElementById("p-date")); /* Cycle 13 (352) + 15 (399) */
  if(statusVal==="posted"&&dateVal&&timeVal&&validDate(dateVal)&&validTime(timeVal)
    &&postDueMs({date:dateVal,time:timeVal,timezone:(document.getElementById("p-tz")||{}).value||"Asia/Karachi"})>Date.now())
    return fieldError("A posted item cannot have a future time. Use Ready to schedule it.",document.getElementById("p-time")); /* Cycle 27 (692) */
  /* Cycle 25 (660): guzra waqt Ready karne par post foran due hoti
     hai, calendar ki tarah yahan bhi pehle poochha jata hai */
  if(statusVal==="ready"&&dateVal&&validDate(dateVal)
    &&postDueMs({date:dateVal,time:timeVal,timezone:(document.getElementById("p-tz")||{}).value||"Asia/Karachi"})<=Date.now()
    &&!(await askConfirm("This time has passed. Marking the post ready makes it due immediately. Continue?")))return;
  if(dateVal&&!validDate(dateVal))return fieldError("Enter a valid date.",document.getElementById("p-date"));
  if(timeVal&&!validTime(timeVal))return fieldError("Enter a valid time in 24-hour format.",document.getElementById("p-time"));
  fieldError("");
  // Cycle 35 (872): 5,000 par nayi post nahi banti, reload par
  // kat jati thi; purani edit hoti rehti hai
  if(posts.length>=5000&&!(editId&&posts.some(x=>x.id===editId)))
    return fieldError("The queue is full (5,000 posts). Remove old posts to make room.",textEl);
  const accountVal=accountEl.value;
  /* Cycle 30 (756): wahi caption doosray account par duplicate nahi hai */
  if(!editId&&posts.some(x=>x.text===text&&(x.youtube_title||"")===youtubeTitle&&x.platform===plat&&sameAccount(x.account,accountVal))&&!(await askConfirm("This caption is already queued for the same account. Add another copy?")))return;
  const wsVal=document.getElementById("p-workspace").value;
  const wsId=wsVal?+wsVal:null;
  const wsObj=workspaces.find(w=>w.id===wsId);
  const editingPost=editId?posts.find(x=>x.id===editId):null;
  if(editingPost&&!canEditPost(editingPost))return toast("This post is read-only for your role.");
  if(wsId&&(!wsObj||!["editor","admin","owner"].includes(wsObj.role)))
    return fieldError("Choose a workspace where you can edit posts.",document.getElementById("p-workspace"));
  /* Cycle 15 (404): validate each independently editable caption before saving. */
  for(const [platform,val] of Object.entries(variants)){
    if(val&&Object.hasOwn(LIMITS,platform)&&captionLength(platform,val)>LIMITS[platform]){
      return fieldError("Shorten the "+platform+" caption to "+LIMITS[platform].toLocaleString("en")+
        (platform===X_PLATFORM?" weighted":"")+" characters or fewer.",variantFieldFor(platform)||textEl);
    }
  }
  const assigneeField=document.getElementById("p-assignee"),assigneeVal=assigneeField.value||"";
  const rosterReady=!!backend.token&&assigneeRosterToken===backend.token;
  if(wsId&&pendingAssigneeChoice?.value)
    return fieldError("Wait for the workspace assignee to load, or reopen this draft.",assigneeField);
  const carouselItems=window.OmniComposerMedia?.getItems()||[];
  const keepDeviceMedia=!wsId&&!editingPost?.server_id&&
    (deviceVideoItem(carouselItems)||deviceImageItem(carouselItems,mediaEl.value.trim()));
  const teamCarousel=!!wsId&&document.getElementById("p-type").value==="carousel";
  const startTeamCarousel=teamCarousel&&!editingPost;
  if(startTeamCarousel&&statusVal!=="draft")
    return fieldError("Save this Team Carousel as Draft and add its slides before team review.",document.getElementById("p-status"));
  if(teamCarousel&&(carouselItems.length>1||/^data:/i.test(mediaEl.value.trim())||carouselItems.some(item=>item.assetId)))
    return fieldError("These files are stored in this browser. Switch to Personal to keep them here, or remove them and add shared copies in Queue.",document.getElementById("remove-media").hidden?document.getElementById("p-workspace"):document.getElementById("remove-media"));
  if(carouselItems.length>1&&(wsId||editingPost?.server_id))
    return fieldError("This workspace or synced post supports one media link. Keep one slide, or start a new Personal draft to keep all slides on this device.",document.getElementById("media-add-slides"));
  const recycle=Number(document.getElementById("p-recycle").value);
  const endInput=document.getElementById("p-recycle-until"),repeatEnd=recycle?endInput.value:"";
  if(recycle&&(endInput.validity.badInput||(repeatEnd&&!validDate(repeatEnd))))
    return fieldError("Choose a valid repeat end date or leave it blank.",endInput);
  const platformMeta=window.OmniChannelConnect?.getPlatformMeta?.()||{};
  const hasPlatformMeta=Object.keys(platformMeta).length>0;
  const richFields=sanitizeRichPostFields(window.OmniComposerRich?.getPostFields?.()||composerPrimaryAltFields());
  const data={platform:plat,account:accountVal,youtube_title:youtubeTitle||undefined,date:dateVal,time:timeVal||(statusVal==="ready"?"09:00":""),status:statusVal,
    text:text,media:dataMediaOk(mediaEl.value.trim())?mediaEl.value.trim():safeUrl(mediaEl.value.trim()), /* Cycle 37 (904): link asal href shakl mein save hota hai, phone photo waisi hi */
    ...(carouselItems.length>1||keepDeviceMedia||editingPost?.media_items?.length
      ?{media_items:carouselItems.length>1||keepDeviceMedia?carouselItems:[]}:{}),
    comment:preserveText(commentEl.value), /* Cycle 32 (796) */recycle,recycle_until:repeatEnd||undefined,
    workspace_id:wsId,workspace_name:wsObj?wsObj.name:"",variants:variants,
    ...(hasPlatformMeta?{platform_meta:platformMeta}:{}),
    ...richFields,
    ...(editingPost?.creation_method&&editingPost.creation_method!=="ui"?{creation_method:editingPost.creation_method}:{}),
    post_type:(document.getElementById("p-type")||{}).value||"post",timezone:(document.getElementById("p-tz")||{}).value||"Asia/Karachi",
    history:editingPost&&Array.isArray(editingPost.history)?editingPost.history.slice():[]};
  if(data.status==="posted"&&!keepingPosted&&isDeliveryHeld(editingPost))
    return fieldError("Delivery is unconfirmed. Review the original attempt before recording publication.",document.getElementById("p-status"));
  if(data.status==="posted"&&!data.date)data.date=todayInTz(data.timezone);
  const correctingPosted=keepingPosted&&data.status==="posted"&&editingPost&&
    (editingPost.date!==data.date||editingPost.time!==data.time||editingPost.timezone!==data.timezone);
  if(correctingPosted&&!(await askConfirm("Correct the recorded publication time from "+
    [editingPost.date,editingPost.time,editingPost.timezone].filter(Boolean).join(" ")+" to "+
    [data.date,data.time,data.timezone].filter(Boolean).join(" ")+"? This changes history only. It does not publish again.",{safeDefault:true})))return;
  addHistory(data,correctingPosted?"Publication date or time corrected":data.status==="posted"&&!keepingPosted?MANUAL_POST_HISTORY:editId?"Post edited":"Post created ("+STATUS_LABEL[statusVal]+")"); /* Cycle 20 (534) */
  // Team post: server par jati hai, approval rule wahi lagta hai (issue 50)
  if(wsId||(editingPost&&editingPost.server_id)){
    /* Cycle 15 (405): phone wali photo server par nahi jati, team
       post ke liye link lazmi hai, ye pehle saaf batao */
    if(/^data:/.test(data.media))return fieldError("Local files stay in this browser. Remove the file and use an HTTPS media link for a team post.",document.getElementById("remove-media"));
    if(!backend.token)return fieldError("Sign in to save a team post, or switch to Personal.",document.getElementById("p-workspace"));
    if(wsObj&&wsObj.role==="viewer")return fieldError("Viewers cannot create posts. Ask an admin to change your role.",document.getElementById("p-workspace"));
    if(wsObj&&wsObj.role==="editor"&&["ready","posted"].includes(data.status))
      return fieldError("Editors can submit a post for review. Only an admin or owner can mark it ready.",document.getElementById("p-status"));
    const cross=window.__crossSelection?.()||[];
    if(cross.length&&!await askConfirm("Team posts can only be queued for one account. Save only "+data.platform+" "+data.account+"? No side posts will be saved.",{safeDefault:true}))return;
    if(wsId&&editingPost?.status==="review"&&data.status==="ready"){
      if(!data.time)return fieldError("Choose a time before approving this team post.",document.getElementById("p-time"));
      if(!(await askConfirm("Approve this team post for "+data.platform+" ("+data.account+") on "+data.date+" at "+data.time+" "+data.timezone+"? It will be Ready, not Posted.",{safeDefault:true})))return;
    }
    if(data.status==="posted"&&!keepingPosted&&!(await askConfirm(postedConfirmation(data),{safeDefault:true})))return;
    if(!verifyCsvEdit())return;
    if(privateVideo&&(activeComposerTeamVideo()!==privateVideo||privateVideo.workspace!==Number(wsId)))
      return fieldError("The workspace video changed. Review the attachment and save again.");
    const source=personalCachePost(editingPost)?structuredClone(editingPost):null;
    const expectedAssignee=source?Number(assignees[source.id]||0):undefined;
    if(source)try{reconcilePersonalPostCache([{source,expectedAssignee}],{checkOnly:true});}
    catch(error){return fieldError(error.message);}
    const savedForm=JSON.stringify(collectComposerDraft()),startedEditId=editId;
    const btn=document.getElementById("add-post-btn"),saveScope=personalSyncScope();btn.disabled=true;
    try{
      const payload={platform:data.platform,account:data.account,text:data.text,comment:data.comment,
        media:data.media,date:data.date,time:data.time,status:data.status,recycle:data.recycle,post_type:data.post_type,timezone:data.timezone,history:JSON.stringify(data.history),variants:JSON.stringify(data.variants), /* Cycle 15 (399) */
        workspace_id:wsId,
        ...(privateVideo||composerEditTeamVideoBase?{team_video_asset_id:privateVideo?.id||null,
          ...(editingPost?.server_id?{expected_team_video_asset_id:composerEditTeamVideoBase}:{})}:{}),
        ...((hasPlatformMeta||(editingPost?.platform_meta&&Object.keys(editingPost.platform_meta).length))?{platform_meta:platformMeta}:{}),
        ...((richFields.thread_items?.length||editingPost?.thread_items?.length)?{thread_items:richFields.thread_items||[]}:{}),
        ...((richFields.alt_texts||editingPost?.alt_texts)?{alt_texts:richFields.alt_texts||[]}:{}),
        ...((richFields.post_group_id||editingPost?.post_group_id)?{post_group_id:richFields.post_group_id||null}:{}),
        ...((richFields.signature_id||editingPost?.signature_id)?{signature_id:richFields.signature_id||null}:{}),
        ...((richFields.customer_id||editingPost?.customer_id)?{customer_id:richFields.customer_id||null}:{}),
        ...((richFields.repeat_every_days||editingPost?.repeat_every_days)?{repeat_every_days:richFields.repeat_every_days||null}:{}),
        ...((richFields.thread_delay_minutes||editingPost?.thread_delay_minutes)?{thread_delay_minutes:richFields.thread_delay_minutes||0}:{}),
        ...((richFields.tag_ids?.length||editingPost?.tag_ids?.length)?{tag_ids:richFields.tag_ids||[]}:{}),
        ...((data.recycle_until||editingPost?.recycle_until)?{recycle_until:repeatEnd}:{}),
        ...((data.youtube_title||editingPost?.youtube_title)?{youtube_title:data.youtube_title||null}:{}),
        ...(wsId&&rosterReady&&!assigneeField.disabled?{assignee_member_id:serverId(assigneeVal)||null}:{}),
        sort_order:editingPost?Math.min(100000000,Math.max(0,Math.round(+editingPost.order||0))):nextOrder()}; /* Cycle 36 (881) */
      // Slow internet par timeout ke baad dobara dabao to server wahi
      // post wapis karega, duplicate nahi banegi. Caption badal jaye to
      // nayi key banti hai.
      const fingerprint=JSON.stringify(payload);
      if(postIdem.fingerprint!==fingerprint){
        postIdem={key:(crypto.randomUUID?crypto.randomUUID():"k"+Date.now()+"-"+Math.random().toString(36).slice(2)),fingerprint};
      }
      const saved=editingPost&&editingPost.server_id
        ? await beFetch("/api/posts/"+editingPost.server_id,{method:"PUT",body:JSON.stringify(payload)})
        : await beFetch("/api/posts",{method:"POST",body:JSON.stringify(payload),headers:{"Idempotency-Key":postIdem.key}});
      if(Object.hasOwn(payload,"team_video_asset_id")&&(saved.team_video_asset_id??null)!==payload.team_video_asset_id)
        throw new Error("The server did not confirm the private video reference. Reopen the draft in Queue to check what saved.");
      if(Object.hasOwn(payload,"youtube_title")&&(saved.youtube_title??null)!==payload.youtube_title)
        throw new Error("This server did not confirm the title. The title and your text are still in the form.");
      if(Object.hasOwn(payload,"recycle_until")&&saved.recycle_until!==repeatEnd)
        throw new Error("This server did not confirm the repeat end date. Your values are still in the form.");
      postIdem={key:"",fingerprint:""};
      const localData=Object.assign({},data,{server_id:saved.id,workspace_id:saved.workspace_id||null,
        team_video_asset_id:validTeamVideoId(saved.team_video_asset_id)?saved.team_video_asset_id:null,
        workspace_name:wsObj?wsObj.name:(saved.workspace_id?data.workspace_name:""),assignee_member_id:serverId(saved.assignee_member_id)||null,
        review_decision_version:undefined,
        author_id:serverId(saved.author_id)||editingPost?.author_id||sessionUserId,user_id:serverId(saved.user_id)||editingPost?.user_id||sessionUserId});
      if(saveScope!==personalSyncScope()){
        toast("The server saved the post before your session changed. Reopen the original workspace to review it.");
        return;
      }
      const localPost=Object.assign({},editingPost||{id:uid(),order:nextOrder()},localData);
      const affectsPersonal=personalCachePost(localPost)||!!source;
      if(affectsPersonal){
        const assignee=!wsId&&employees.some(x=>x.id===+assigneeVal)?+assigneeVal:0;
        const cache={id:editingPost.id,scope:saveScope,form:savedForm,post:localPost,
          delta:{source,target:personalCachePost(localPost)?localPost:null,assignee,expectedAssignee}};
        try{applySavedComposerCache(cache);}
        catch(error){savedComposerCacheError(cache,error);return;}
        if(editId!==startedEditId||JSON.stringify(collectComposerDraft())!==savedForm){
          renderPosts();renderDash();
          toast("The server saved the submitted version. New edits in this form were not sent.");
          return;
        }
      }else if(editingPost)Object.assign(editingPost,localData);
      else posts.push(localPost);
      if(!editId&&wsId)clearWorkspaceDraftStorage(wsId);
      const teamStash=preEditDraft||store.get("sm-composer-draft-v2",null);
      resetEditUI();
      const teamRestored=restoreStashOrClear(teamStash,{persist:false});
      renderPosts();renderDash();
      window.OmniComposerRich?.onPostSaved?.(localPost,{isServer:true,editing:!!editingPost});
      const reviewSaved=wsId&&data.status==="review";
      if(reviewSaved)mergeTeamPosts(); // Pair the next review token with the exact server row, not submitted form data.
      if(startTeamCarousel&&saveScope===personalSyncScope()&&currentSection==="composer"){
        openSection("queue");
        const selector='#posts [data-post-id="'+numId(localPost.id)+'"] button[data-act="openHostedCarousel"]';
        let entry=document.querySelector(selector);
        if(!entry){
          clearQueueFilters(false);
          document.getElementById("q-workspace").value=String(wsId);
          document.getElementById("q-sort").value="new";
          saveQueueEntry();renderPosts();
          entry=document.querySelector(selector);
        }
        entry?.focus();
        openHostedCarousel(localPost.id);
        toast("Team draft saved. Add shared slides to this draft.");
      }else toast((reviewSaved?"Team post saved for review. An admin or owner can find it in the workspace queue."
        :wsId?"Team post saved ("+STATUS_LABEL[data.status]+")":"Post moved to Personal.")
        +(teamRestored?" Previous draft restored.":""),
        reviewSaved?()=>editPost(localPost.id):undefined,"Open post");
    }catch(e){
      if(e.code==="team_video_changed"){
        void mergeTeamPosts();
        fieldError("The Team video changed in another session. Copy any unsaved caption changes, cancel this edit, then reopen the latest draft from Queue.");
      }else fieldError("Could not save team post: "+e.message);
    }
    finally{btn.disabled=false;}
    return;
  }
  const cross=editId?{copies:[],issues:[]}:window.__planCrossPost?.(data)||{copies:[],issues:[]};
  if(cross.issues.length&&!(await askConfirm("Not queued: "+cross.issues.join("; ")+". Save "+
    (cross.copies.length?data.platform+" and the "+cross.copies.length+" eligible side destination(s)": "only "+data.platform+" "+data.account)+"?",{safeDefault:true})))return;
  if(data.status==="posted"&&!keepingPosted&&!(await askConfirm(postedConfirmation(data),{safeDefault:true})))return;
  if(!verifyCsvEdit())return;
  // Personal saves replace the whole queue. Recheck siblings after all async
  // confirmations, before changing posts, assignments, or the open form.
  try{
    if(!csvQueueMatches(localStorage.getItem("sm-posts"),{allowLegacy:true}))
      return fieldError("The Personal queue changed in another tab. Copy your changes before reloading, then reopen the latest post in Queue or start a new draft.");
  }catch{
    return fieldError("Could not check your Personal queue. Copy your changes, restore browser storage access, then reload and try again.");
  }
  const snapshot=JSON.parse(JSON.stringify(posts)),prevEdit=editId,stash=preEditDraft;
  const wasPosted=editId?(posts.find(x=>x.id===editId)||{}).status==="posted":false;
  let msg,savedId;
  if(editId){const cur=posts.find(x=>x.id===editId);
    if(cur){Object.assign(cur,data);savedId=cur.id;msg="Post updated.";}else{const np=Object.assign({id:uid(),order:nextOrder()},data);posts.push(np);savedId=np.id;msg="The original post was gone. A new copy was saved.";}}
  else{const np=Object.assign({id:uid(),order:nextOrder()},data);posts.push(np);savedId=np.id;msg=isMessageOnly(plat)?"WhatsApp message draft saved. No message was sent.":"Added to queue.";}
  const sideIds=[];
  for(const copy of cross.copies){
    const id=uid();
    const side=clonePost(data);delete side.youtube_title;
    const enriched=window.OmniComposerRich?.applyDetachedOverrides?.(Object.assign(side,{id,order:nextOrder(),platform:copy.platform,
      account:copy.account,server_id:null,workspace_id:null,workspace_name:""}),copy.platform)||side;
    posts.push(enriched);
    sideIds.push(id);
  }
  if(sideIds.length)msg+=" "+plural(sideIds.length,"side post","side posts")+" added.";
  if(cross.issues.length)msg+=" Not queued: "+cross.issues.join("; ")+".";

  if(data.status==="posted"&&data.recycle&&!wasPosted){
    /* Cycle 23 (619): agli copy aaj se ginni jati hai, purani date se nahi */
    const {date:target,ended}=nextRepeatDraft(data);
    if(ended)msg+=" "+REPEAT_LIMIT_MESSAGE;
    else if(target&&posts.length<5000 /* Cycle 37 (910): recycle copy bhi had mein hai */
        &&!posts.some(x=>sameRepeatDraft(x,data,target))) /* Cycle 30 (756) */
      {posts.push(makeLocalRepeat(data,target));msg+=" Repeat draft saved for "+target+".";}
    else if(target&&posts.length>=5000)msg+=" No repeat copy was made because the queue is full.";
  }
  const nextAssignments=assigneesWith([savedId,...sideIds],assigneeVal);
  const saved=JSON.stringify(nextAssignments)===JSON.stringify(assignees)
    ?store.set("sm-posts",posts):persistRows([["sm-posts",posts],["sm-assign",nextAssignments]]);
  if(!saved){
    posts=snapshot;editId=prevEdit;renderPosts();renderDash();
    showComposerSaveRecovery(storageRecoveryPending
      ?"The queue save was interrupted. Copy your changes, restore storage access, then reload to finish recovery."
      :"Post not saved. Your changes are still here. Free browser space or restore storage access, then try saving again.");
    return;
  }
  assignees=nextAssignments;
  resetEditUI();
  const restoredDraft=restoreStashOrClear(stash);
  renderPosts();renderDash();
  window.OmniComposerRich?.onPostSaved?.(data,{isServer:false,editing:!!prevEdit});
  const localReview=data.status==="review";
  const savedDraft=data.status==="draft"&&posts.some(post=>post.id===savedId&&isLocalPersonalPost(post)&&!post.workspace_name);
  toast(msg+(localReview?" Saved for local review. No reviewer was notified.":"")+
    (restoredDraft?" Previous draft restored.":"")+(draftSaveFault?" The browser could not update the saved Composer draft.":""),
    localReview?()=>editPost(savedId):savedDraft?()=>openSection("queue",{queueScope:{postId:savedId}}):undefined,
    localReview?"Open post":"Open in Queue");
}
function composerEditChanged(){
  return !!editId&&JSON.stringify(collectComposerDraft())!==editBaseline;
}
const csvQueueChanged="The queue changed. Reload and find the current draft in Queue.";
function csvQueueMatches(raw,{allowLegacy=false}={}){
  const current=persistedValue("sm-posts",posts);
  if((raw??"[]")===JSON.stringify(current))return true;
  if(!allowLegacy)return false;
  try{
    const stored=JSON.parse(raw??"[]");
    const normalize=rows=>JSON.stringify(persistedValue("sm-posts",sanitizePosts(rows)));
    return Array.isArray(stored)&&normalize(stored)===normalize(current);
  }catch{return false;}
}
function personalQueueWriteAllowed({undo=false}={}){
  // Queue actions replace the Personal list, not just the row they touch.
  const unchanged=undo?"Undo was not applied.":"This action was not applied.";
  try{
    if(csvQueueMatches(localStorage.getItem("sm-posts"),{allowLegacy:true}))return true;
  }catch{
    toast("Could not check your Personal queue. "+unchanged+" Restore browser storage access, then reload.");
    return false;
  }
  toast("The Personal queue changed in another tab. "+unchanged+" Reload to review the latest posts.");
  return false;
}
function csvOpenIssue(p,baseline=null){
  if(!p||!isLocalPersonalPost(p)||p.workspace_name||p.status!=="draft")
    return "This imported post is no longer a Personal draft. Check Queue for its current status.";
  try{
    if(csvQueueMatches(localStorage.getItem("sm-posts"))&&
       (baseline===null||baseline===JSON.stringify(p)))return "";
  }catch{/* Fail closed when current storage cannot be verified. */}
  return csvQueueChanged;
}
function verifyCsvEdit(){
  if(csvEditBase===null)return true;
  const issue=csvOpenIssue(posts.find(p=>p.id===editId),csvEditBase);
  if(!issue)return true;
  fieldError(issue+" Copy any unsaved edits before reloading.");
  return false;
}
async function editPost(id,{fromCsvReview=false}={}){
  if(waitForDeviceAttachment())return;
  const caption=document.getElementById("p-text");
  const keyboardQueueEdit=document.activeElement?.matches('#s-queue.active #posts button[data-act="editPost"]:focus-visible');
  const focusCaption=()=>{
    caption.focus();
    if(keyboardQueueEdit)revealFocusBesideNotice(caption,"#s-composer.active");
  };
  let p=posts.find(x=>x.id===id);
  if(fromCsvReview){
    const issue=csvOpenIssue(p);
    if(issue)return toast(issue);
  }
  if(!p)return toast("This post no longer exists.");
  if(!canEditPost(p))return viewPost(p);
  if(editId===id){
    if(fromCsvReview&&csvEditBase===null)csvEditBase=JSON.stringify(p);
    openSection("composer");focusCaption();return;
  }
  if(composerEditChanged()&&!(await askConfirm("Leave the post you are editing and open this one? Unsaved changes to the current post will be lost.",{safeDefault:true})))return;
  if(fromCsvReview){
    p=posts.find(x=>x.id===id);
    const issue=csvOpenIssue(p);
    if(issue)return toast(issue);
  }
  if(!editId){
    preEditDraft=collectComposerDraft();
    if(!preEditDraft.workspace)preEditDraft.draftSlides=window.OmniComposerMedia?.captureDraftState();
  }
  fieldError("");
  csvEditBase=fromCsvReview?JSON.stringify(p):null;
  editId=id;document.getElementById("cancel-edit").hidden=false;
  document.getElementById("add-post-btn").textContent="Save changes";
  draftMediaNeedsReattach=false;paintDraftState();
  document.getElementById("p-platform").value=normPlatform(p.platform);
  renderAccountSelect(p.account||"");
  renderComposerWorkspace();
  const wsSel=document.getElementById("p-workspace");
  if(p.workspace_id&&![...wsSel.options].some(o=>o.value===String(p.workspace_id))){
    const opt=document.createElement("option");opt.value=String(p.workspace_id);
    opt.textContent="Team: "+(p.workspace_name||("workspace "+p.workspace_id));wsSel.appendChild(opt);}
  wsSel.value=p.workspace_id?String(p.workspace_id):"";wsSel.dataset.draftScope=wsSel.value;
  composerTeamVideo=boundTeamVideo(p.team_video_asset_id,wsSel.value);
  composerEditTeamVideoBase=composerTeamVideo?.id||null;
  document.getElementById("p-date").value=p.date||"";
  document.getElementById("p-time").value=p.time||"";
  document.getElementById("p-status").value=p.status;
  document.getElementById("p-text").value=p.text;
  document.getElementById("p-youtube-title").value=p.youtube_title||"";
  mediaRevision++;localMediaName="";
  document.getElementById("p-media").value=p.media||"";
  if(window.OmniComposerMedia){
    if(Array.isArray(p.media_items)&&p.media_items.length)window.OmniComposerMedia.setItems(p.media_items);
    else if(p.media)window.OmniComposerMedia.syncSingle(p.media,"Attached media");
    else window.OmniComposerMedia.clear();
  }
  document.getElementById("p-comment").value=p.comment||"";
  document.getElementById("p-recycle").value=p.recycle||0;
  document.getElementById("p-recycle-until").value=p.recycle_until||"";paintRepeatLimit();
  renderComposerAssignee(p.workspace_id?p.assignee_member_id:localAssignee(p)?.id);
  if(document.getElementById("p-type"))document.getElementById("p-type").value=p.post_type||"post";
  if(document.getElementById("p-tz")&&p.timezone){const tzVal=normTz38(p.timezone);window.OmniChannelConnect?.ensureTimeZoneOption?.(tzVal);document.getElementById("p-tz").value=tzVal;}
  document.getElementById("p-variant-x").value=(p.variants&&p.variants["X (Twitter)"])||"";
  document.getElementById("p-variant-li").value=p.variants?.["LinkedIn Profile"]||"";
  document.getElementById("p-variant-li-page").value=p.variants?.["LinkedIn Page"]||""; /* Cycle 21 (560) */
  if(window.__clearCrossSelection)window.__clearCrossSelection();
  renderExtraVariants(p.variants||{});
  window.OmniChannelConnect?.setPlatformMeta?.(p.platform_meta||{},normPlatform(p.platform));
  window.OmniComposerRich?.setPostFields?.(p);
  syncPlatformPicker();paintTzHint();paintComposerReview();
  document.querySelector('[data-s="composer"]').click();updateCount();renderPreview();
  editBaseline=JSON.stringify(collectComposerDraft());
  focusCaption();
}
function dupPost(id){const p=posts.find(x=>x.id===id);if(!p)return toast("This post no longer exists.");
  if(validTeamVideoId(p.team_video_asset_id))return toast("Remove the private Team video before duplicating this draft.");
  if(posts.length>=5000)return toast("The queue is full (5,000 posts). Remove old posts to make room."); /* Cycle 35 (872) */
  if(!personalQueueWriteAllowed())return;
  posts.push(Object.assign(clonePost(p),{id:uid(),order:nextOrder(),status:"draft",server_id:null,workspace_id:null,workspace_name:""}));
  if(!store.set("sm-posts",posts)){posts.pop();return;}
  renderPosts();renderDash();toast("Duplicate saved as a draft.");}
function openManualQueueThread(id,opener){
  if(currentSection!=="queue"||document.getElementById("manual-queue-thread"))return;
  const post=posts.find(row=>row.id===id),parts=manualQueueThreadParts(post);
  if(!parts.length)return toast("This Personal thread is no longer available.");
  let raw,scope,shown;
  try{
    raw=localStorage.getItem("sm-posts");
    if(!csvQueueMatches(raw,{allowLegacy:true}))return toast(csvQueueChanged);
    scope=outreachMutationScope();
    shown=JSON.stringify(post);
  }catch{return toast(csvQueueChanged);}
  const dialog=document.createElement("dialog");
  dialog.id="manual-queue-thread";dialog.className="ask employee-dialog";
  dialog.setAttribute("aria-labelledby","manual-queue-thread-title");
  const pad=document.createElement("div");pad.className="ask-pad";dialog.append(pad);
  const add=(parent,tag,content,cls)=>{
    const node=document.createElement(tag);node.textContent=content;
    if(cls)node.className=cls;
    parent.append(node);return node;
  };
  const title=add(pad,"h2","Manual thread","sheet-title");title.id="manual-queue-thread-title";
  add(pad,"p",post.platform+" · "+(post.account||"No account selected"),"desc");
  add(pad,"p","Copy each part to your platform in order. Nothing is sent here.","desc");
  const close=add(pad,"button","Close","btn");close.type="button";
  close.addEventListener("click",()=>dialog.close());
  function current(){
    try{
      return currentSection==="queue"&&scope===outreachMutationScope()
        &&raw===localStorage.getItem("sm-posts")
        &&shown===JSON.stringify(posts.find(row=>row.id===id));
    }catch{return false;}
  }
  function closeIfChanged(){
    if(dialog.open&&!current()){dialog.close();toast(csvQueueChanged);}
  }
  const fields=[{text:effectiveVariant(post),media:safeUrl(post.media||""),alt_text:personalSingleImageAlt(post)},...parts];
  fields.forEach((part,index)=>{
    const group=add(pad,"section","","manual-thread-part");
    const name="Part "+(index+1);
    add(group,"h3",name);
    for(const [key,label] of [["text","text"],["media","media URL"],["alt_text","alt text"]]){
      if(!part[key])continue;
      const field=add(group,"label",label,"flabel");
      const value=add(field,"textarea","");
      value.readOnly=true;value.rows=2;value.value=part[key];
      value.setAttribute("aria-label",name+" "+label);
      const copy=add(group,"button","Copy "+label,"plain");
      copy.type="button";copy.setAttribute("aria-label","Copy "+name+" "+label);
      const receipt=add(group,"span","","desc manual-thread-receipt");
      receipt.setAttribute("role","status");
      copy.addEventListener("click",()=>{
        if(!current()){closeIfChanged();return;}
        dialog.querySelectorAll(".manual-thread-receipt").forEach(node=>node.textContent="");
        copyText(part[key],name+" "+label+" copied.",ok=>{
          if(!dialog.open||!current())return;
          receipt.textContent=ok?"Copied.":"Could not copy. Copy the selected text manually.";
          if(!ok){value.focus();value.select();}
        },value);
      });
    }
  });
  if(!fields[0].media&&post.media)add(pad,"p","For the opening post’s local media, use its media controls in Queue.","desc");
  dialog.addEventListener("close",()=>{
    window.removeEventListener("storage",closeIfChanged);
    window.removeEventListener("hashchange",closeIfChanged);
    dialog.remove();
    if(opener?.isConnected&&currentSection==="queue")opener.focus();
  },{once:true});
  document.body.append(dialog);
  window.addEventListener("storage",closeIfChanged);
  window.addEventListener("hashchange",closeIfChanged);
  dialog.showModal();close.focus();
}
function copyPost(id){const p=posts.find(x=>x.id===id);if(!p)return toast("This post no longer exists.");const own=effectiveVariant(p);copyText(own+ /* Cycle 19 (501) */ /* Cycle 14 (382): apnay platform ki variant copy hoti hai */(p.comment&&!syncedPersonalReadyPost(p)&&!(p.status==="ready"&&(isLocalPersonalPost(p)||p.youtube_title))?"\n\nFirst comment: "+p.comment:""),"Caption copied.");}
function copyYoutubeTitle(id){
  const p=posts.find(x=>x.id===id);
  if(p?.youtube_title)copyText(p.youtube_title,"YouTube title copied.");
}
function copyManualComment(id){const p=posts.find(x=>x.id===id);if(p?.comment)copyText(p.comment,"First comment copied.");}
function copyPersonalImageAlt(id){
  const value=personalSingleImageAlt(posts.find(x=>x.id===id));
  if(currentSection==="queue"&&value)copyText(value,"Image alt text copied. Paste it into the platform when posting manually.");
}
async function editPostResult(id){
  const p=posts.find(x=>x.id===id);if(!p)return toast("This post no longer exists.");
  const askNum=async(label,cur)=>{
    const v=await askPrompt(label+" (leave blank to keep the existing value)",cur?String(cur):"");
    if(v===null)return null;
    if(v.trim()==="")return cur||0;
    if(!/^\d+$/.test(v.trim()))return -1;
    return +v.trim();
  };
  const reach=await askNum("Reach",p.result_reach);if(reach===null)return;
  const saves=await askNum("Saves",p.result_saves);if(saves===null)return;
  const clicks=await askNum("Clicks",p.result_clicks);if(clicks===null)return;
  if(reach<0||saves<0||clicks<0)return toast("Enter a whole number of zero or more.");
  if(reach>1000000000000||saves>1000000000000||clicks>1000000000000)
    return toast("This number is too large. Check it and try again.");
  // Cycle 9 (270): team post ka result sirf yahan save hota tha, server
  // par jata hi nahi tha aur pull par ur jata tha
  if(p.workspace_id&&p.server_id){
    if(!backend.token)return toast("Sign in to record results for a team post.");
    const teamHist=[...(Array.isArray(p.history)?p.history:[]),
      {at:karachiDate(),what:"Results recorded: reach "+reach+", saves "+saves+", clicks "+clicks}].slice(-30);
    try{await beFetch("/api/posts/"+p.server_id,{method:"PUT",
      body:JSON.stringify({result_reach:reach,result_saves:saves,result_clicks:clicks,
        history:JSON.stringify(teamHist)})}); /* Cycle 20 (540): history bhi server jati hai */
      p.history=teamHist;}
    catch(e){return toast("Could not save the result to the server: "+e.message);}
  }
  if(posts.find(x=>x.id===id)!==p)return toast("This post no longer exists.");
  if(!(p.workspace_id&&p.server_id)&&!personalQueueWriteAllowed())return;
  const before={r:p.result_reach,s:p.result_saves,c:p.result_clicks,h:Array.isArray(p.history)?[...p.history]:[]};
  p.result_reach=reach;p.result_saves=saves;p.result_clicks=clicks;
  if(!(p.workspace_id&&p.server_id))addHistory(p,"Results recorded: reach "+reach+", saves "+saves+", clicks "+clicks);
  if(!store.set("sm-posts",posts)){
    /* Cycle 20 (540): team post server par badal chuki hai, local
       purana number wapis lagana jhoot hai. Personal par wapis lagta hai. */
    if(!(p.workspace_id&&p.server_id)){p.result_reach=before.r;p.result_saves=before.s;p.result_clicks=before.c;p.history=before.h;}
    renderPosts();renderDash();return;}
  renderPosts();renderDash();toast("Result saved.");
}
const shareCreationInProgress=new Set();
function showCreatedShareLink(link,expiry,{privateSlides=false,versionBound=false}={}){
  let dlg=document.getElementById("share-created");
  if(!dlg){
    dlg=document.createElement("dialog");dlg.id="share-created";dlg.className="ask";
    dlg.setAttribute("aria-labelledby","share-created-title");
    dlg.innerHTML='<div class="ask-pad"><h2 id="share-created-title" class="sheet-title">Client review link</h2><p class="sub" data-link-scope></p><input readonly aria-label="Client review link"><p role="status" class="meta-text" data-copy-result></p><div class="ask-actions"><button type="button" class="ghost" data-link-done>Done</button><button type="button" class="btn" data-link-copy>Copy link</button></div></div>';
    const input=dlg.querySelector("input"),status=dlg.querySelector("[data-copy-result]");
    const clearLink=()=>{input.value="";status.textContent="";};
    const dismiss=()=>{clearLink();dlg.close();};
    dlg.querySelector("[data-link-done]").addEventListener("click",dismiss);
    dlg.addEventListener("click",e=>{if(e.target===dlg)dismiss();});
    dlg.addEventListener("cancel",e=>{e.preventDefault();dismiss();});
    dlg.querySelector("[data-link-copy]").addEventListener("click",async()=>{
      const link=input.value;
      const current=()=>dlg.open&&!!link&&input.value===link;
      try{await navigator.clipboard.writeText(link);if(current())status.textContent="Share link copied.";}
      catch(e){if(current()){input.select();status.textContent="Could not copy automatically. Copy the selected link manually.";}}
    });
    dlg.addEventListener("close",()=>{if(!dlg.open)clearLink();});
    document.body.append(dlg);
  }
  const input=dlg.querySelector("input");
  dlg.querySelector("[data-link-scope]").textContent="Expires "+expiry+". "+(privateSlides
    ?"Anyone with the link can leave feedback, but Team Carousel slides are not shared. "
    :"Anyone with the link can review this post. ")+
    (versionBound?"If you change the post, create a new link for the revised version. ":"This server has not confirmed that the link is tied to this version. ")+
    "Copy it before closing; it will not be shown again.";
  input.value=link;
  if(!dlg.open)dlg.showModal();
  input.focus();input.select();
}
async function sharePostLink(id){
  const p=posts.find(x=>x.id===id);if(!p)return toast("This post no longer exists.");
  if(validTeamVideoId(p.team_video_asset_id))return toast("Remove the private Team video before creating a client link.");
  if(!canEditPost(p))return toast("This workspace post is read-only for your role.");
  const serverId=p.server_id;
  if(!backend.token||!serverId)return toast("Sign in and sync the post to the server before creating a share link.");
  const epoch=authEpoch,server=backend.url,token=backend.token,lock=epoch+":"+serverId;
  const current=()=>epoch===authEpoch&&server===backend.url&&token===backend.token;
  if(shareCreationInProgress.has(lock))return;
  shareCreationInProgress.add(lock);
  try{
    const privateSlides=!!p.workspace_id&&p.post_type==="carousel";
    const reviewScope=privateSlides
      ?"Anyone with the link can review the caption, first comment and any separate media link. The Team Carousel slides stay private."
      :"Anyone with the link can see the caption and media and leave a decision.";
    if(!(await askConfirm("Create a 14-day client review link for "+p.platform+(p.account?" ("+p.account+")":"")+
      "? "+reviewScope+" Client feedback will not schedule or publish the post. The link is shown once.",{safeDefault:true})))return;
    if(!current())return;
    const d=await beFetch("/api/posts/"+serverId+"/share",{method:"POST",body:JSON.stringify({days:14,feedback_only:true})});
    if(!current())return;
    if(!d.token||d.feedback_only!==true){
      const unexpectedId=Number(d.id);
      if(Number.isSafeInteger(unexpectedId)&&unexpectedId>0){try{await beFetch("/api/share/"+unexpectedId,{method:"DELETE"});}catch(e){}}
      return toast("The server did not confirm a feedback-only link. Update the server before sharing.");
    }
    const link=location.origin+location.pathname+"?share="+encodeURIComponent(d.token)+"&be="+encodeURIComponent(server);
    showCreatedShareLink(link,String(d.expires_at||"").slice(0,10),{privateSlides,versionBound:d.review_version==="current"});
    loadShareLinks();
  }catch(e){if(current())toast("Could not create a feedback-only review link. Check your server and try again.");}
  finally{shareCreationInProgress.delete(lock);}
}
let shareListSeq=0;
const reviewLabels={approve:"Client approved",changes:"Client requested changes",comment:"Client comment"};
const reviewTimestamp=value=>{
  const raw=String(value||"").trim();
  if(!raw)return null;
  const date=new Date(raw.replace(" ","T")+(/Z$|[+-]\d{2}:?\d{2}$/.test(raw)?"":"Z"));
  if(!Number.isFinite(date.getTime()))return null;
  return {iso:date.toISOString(),label:new Intl.DateTimeFormat("en",{dateStyle:"medium",timeStyle:"short",timeZone:"UTC"}).format(date)+" UTC"};
};
function reviewTime(value){
  const d=reviewTimestamp(value);
  return d?'<time datetime="'+d.iso+'">'+esc(d.label)+'</time>':"Date unavailable";
}
function readReviewSeen(key){
  try{
    const raw=JSON.parse(localStorage.getItem(key)||"{}");
    return raw&&typeof raw==="object"&&!Array.isArray(raw)?raw:{};
  }catch{return {};}
}
function resetClientReviewView(){
  shareListSeq++;
  document.getElementById("share-links-list")?.replaceChildren();
}
function reviewLinkState(link){
  if(link.revoked)return "Revoked";
  if(reviewTimestamp(link.expires_at)?.iso<=new Date().toISOString())return "Expired";
  return link.review_version==="changed"?"Earlier version":"Active";
}
function reviewCount(link){
  return [link.comments,link.inline_comments].reduce((total,value)=>{
    const count=Number(value);
    return Number.isSafeInteger(count)&&count>=0?total+count:total;
  },0);
}
function renderClientReviewCard(entry,key){
  const id=serverId(entry.id), scope=entry.post?.workspace_id;
  const old=entry.review_version==="changed", state=reviewLinkState(entry), count=reviewCount(entry);
  const seenKey=[id,entry.post_id,entry.created_at||""].join(":");
  const fresh=Math.max(0,count-(Number(readReviewSeen(key)[seenKey])||0));
  const location=scope?"Team: "+workspaceName(Number(scope)):"Personal";
  const summary=old?"Post #"+serverId(entry.post_id):[(entry.post?.platform||"Post"),entry.post?.account].filter(Boolean).join(" · ");
  const revoke=!entry.revoked?`<button type="button" class="plain" data-act="revokeShareLink" data-ev="click" data-args='[${id},"$this"]'>Revoke</button>`:"";
  return `<div class="item" data-review-link="${id}"><div class="main">
    <div class="meta"><strong data-review-title>${esc(summary)}</strong><span>${esc(location)}</span>
      <span data-review-state>${state}</span>${entry.feedback_only?"<span>Feedback only</span>":""}</div>
    <div class="desc mt2" data-review-count>${plural(count,"client response","client responses")}${fresh?", "+fresh+" new":""}</div>
    ${entry.expires_at?'<div class="desc">Expires '+reviewTime(entry.expires_at)+'</div>':""}
    <div class="desc mt2" data-review-preview>${old?"This feedback is from an earlier version. Create a new link to review the updated post."
      :esc(sliceChars(entry.post?.text||"",160))}</div>
    ${!old&&entry.post?.status?'<div class="desc" data-review-queue>Queue: '+esc(STATUS_LABEL[entry.post.status]||entry.post.status)+'</div>':""}
    <details class="desc mt2" data-review-history><summary>Review history</summary><div data-review-events class="mt2"></div></details>
    </div><div class="acts">${revoke}</div></div>`;
}
function wireClientReviewHistory(el,entries,isCurrent,seenKey){
  el.querySelectorAll("[data-review-link]").forEach(card=>{
    const id=Number(card.dataset.reviewLink), entry=entries.get(id);
    const details=card.querySelector("[data-review-history]"), target=details.querySelector("[data-review-events]");
    const summary=details.querySelector("summary");
    if(!entry)return;
    let visit=0;
    const load=async()=>{
      const seq=++visit;
      const current=()=>isCurrent()&&card.isConnected&&details.open&&seq===visit;
      if(!current())return;
      // A retry removes the old button. Keep keyboard position in this disclosure.
      if(target.contains(document.activeElement))summary.focus({preventScroll:true});
      target.innerHTML='<p role="status">Loading review history…</p>';
      try{
        const data=await beFetch("/api/share-links/"+id+"/comments");
        if(!current())return;
        const exact=data.share_link;
        const inline=data.inline_comments===undefined?[]:data.inline_comments;
        if(serverId(exact?.id)!==id||serverId(exact?.post_id)!==serverId(entry.post_id)
          ||(exact.post?.workspace_id??null)!==(entry.post?.workspace_id??null)
          ||!Array.isArray(data.comments)||data.comments.length>200||!Array.isArray(inline)||inline.length>200)
          throw new Error("Unconfirmed review response");
        const events=data.comments,count=events.length+inline.length;
        if(exact.review_version==="changed"){
          card.querySelector("[data-review-title]").textContent="Post #"+serverId(exact.post_id);
          card.querySelector("[data-review-preview]").textContent="This feedback is from an earlier version. Create a new link to review the updated post.";
          card.querySelector("[data-review-queue]")?.remove();
        }
        card.querySelector("[data-review-state]").textContent=reviewLinkState(exact);
        if(exact.revoked)card.querySelector('[data-act="revokeShareLink"]')?.remove();
        target.innerHTML=(exact.review_version==="legacy"?'<p>Older link: these responses are not tied to a specific version.</p>':"")
          +(events.length?'<ol class="mt2">'+events.map(event=>
              '<li class="mb3"><strong>'+esc(reviewLabels[event.decision]||"Client feedback")+'</strong>'
              +(event.name?' · '+esc(event.name):"")+' · '+reviewTime(event.created_at)
              +(event.body?'<p class="mt2">'+esc(event.body).replace(/\r?\n/g,"<br>")+'</p>':"")+'</li>').join("")+'</ol>'
              :"")
          +(inline.length?'<div data-review-inline class="mt2"><h3 class="meta-text">Inline notes</h3><ol>'+inline.map(note=>
              '<li class="mb3"><strong>'+(note.parent_comment_id?"Inline reply":"Inline note")+'</strong>'
              +(note.author_name?' · '+esc(note.author_name):"")+' · '+reviewTime(note.created_at)
              +(note.quote_text?'<blockquote class="cr-inline-quote">'+esc(note.quote_text)+'</blockquote>':"")
              +'<p class="mt2">'+esc(note.body||"").replace(/\r?\n/g,"<br>")+'</p></li>').join("")+'</ol></div>':"")
          +(count?"":'<p>No responses have been recorded for this link.</p>');
        card.querySelector("[data-review-count]").textContent=plural(count,"client response","client responses");
        const seen=readReviewSeen(seenKey), index=[id,entry.post_id,entry.created_at||""].join(":");
        seen[index]=count;
        try{localStorage.setItem(seenKey,JSON.stringify(Object.fromEntries(Object.entries(seen).slice(-300))))}catch{}
      }catch(error){
        if(!current())return;
        if(error?.status===403||error?.status===404){
          const replaceFocus=card.contains(document.activeElement), main=card.querySelector(".main");
          main.innerHTML='<p role="status" tabindex="-1">This review is no longer available to this account. Refresh the list.</p>';
          card.querySelector(".acts")?.replaceChildren();
          if(replaceFocus)main.firstElementChild.focus({preventScroll:true});
          return;
        }
        target.innerHTML='<p role="status">Could not load this review history.</p><button type="button" class="ghost small">Try again</button>';
        target.querySelector("button").addEventListener("click",load);
      }
    };
    details.addEventListener("toggle",()=>{
      if(!details.open){visit++;target.replaceChildren();return;}
      el.querySelectorAll("[data-review-history][open]").forEach(other=>{
        if(other!==details){other.open=false;other.querySelector("[data-review-events]")?.replaceChildren();}
      });
      void load();
    });
  });
}
// The Queue stays usable for local planning. Server-only tools share one entry.
function paintQueueServerTools(signedIn){
  const page=document.getElementById("s-queue");
  if(!page)return;
  let access=document.getElementById("queue-server-access");
  if(!access&&!signedIn){
    const heading=[...page.children].find(node=>node.matches("h2.sectitle"));
    if(!heading)return;
    access=document.createElement("div");
    access.id="queue-server-access";
    access.innerHTML='<p class="sub">Client reviews and automatic publishing need a workspace server. You can still plan and post manually.</p><button type="button" class="plain" data-act="openSettings" data-ev="click" data-args="[true]">Sign in to the server</button>';
    heading.before(access);
  }
  if(access)access.hidden=signedIn;
}
async function loadShareLinks(offset=0){
  const el=document.getElementById("share-links-list");if(!el)return;
  const refreshRow=document.getElementById("share-refresh-row");
  if(refreshRow)refreshRow.hidden=!backend.token;
  paintQueueServerTools(Boolean(backend.token));
  const seq=++shareListSeq;
  if(!backend.token){
    el.innerHTML='<p class="queue-server-note sub">Sign in to view review history.</p>';
    return;
  }
  offset=Number.isSafeInteger(offset)&&offset>=0?offset:0;
  const session=JSON.stringify([authEpoch,backend.url,backend.email,backend.token]), limit=50;
  const seenKey="sm-review-seen-v2:"+JSON.stringify([backend.url,backend.email]);
  const isCurrent=()=>seq===shareListSeq&&document.getElementById("s-queue").classList.contains("active")
    &&session===JSON.stringify([authEpoch,backend.url,backend.email,backend.token]);
  if(!isCurrent())return;
  el.innerHTML='<p class="sub" role="status">Loading client review links…</p>';
  try{
    const data=await beFetch("/api/share-links?limit="+limit+"&offset="+offset);
    if(!isCurrent())return;
    if(!Array.isArray(data.share_links))throw new Error("Unconfirmed review link list");
    if(data.review_scope_version!==1){
      el.innerHTML='<div class="empty"><b>Update your server to see review history.</b> This version cannot confirm the original workspace of each link.</div>';
      return;
    }
    const rows=data.share_links.filter(r=>serverId(r.id)&&r.post);
    const entries=new Map(rows.map(r=>[Number(r.id),r]));
    const total=Number.isSafeInteger(data.total)?data.total:rows.length;
    const pageButton=(text,next)=>`<button type="button" class="ghost small" data-act="loadShareLinks" data-ev="click" data-args='[${next}]'>${text}</button>`;
    if(!rows.length&&offset>0)return loadShareLinks(0);
    el.innerHTML=rows.length?rows.map(row=>renderClientReviewCard(row,seenKey)).join("")
      +((offset||offset+limit<total)?'<div class="row">'+(offset?pageButton("Newer links",Math.max(0,offset-limit)):"")
        +(offset+limit<total?pageButton("Older links",offset+limit):"")+'</div>':"")
      :'<div class="empty"><b>No share links yet.</b> Use Share with client in a post’s More menu.</div>';
    wireClientReviewHistory(el,entries,isCurrent,seenKey);
  }catch{
    if(!isCurrent())return;
    el.innerHTML='<div class="empty"><b>Could not load share links.</b> Check your server and retry.<div class="emptyact"><button type="button" class="ghost" data-act="loadShareLinks" data-ev="click">Refresh</button></div></div>';
  }
}
async function revokeShareLink(id,btn){
  const epoch=authEpoch,token=backend.token,url=backend.url;
  const current=()=>epoch===authEpoch&&token===backend.token&&url===backend.url;
  if(!token)return;
  if(!(await askConfirm("Revoke this link? The client will lose access to the post.")))return;
  if(!current())return;
  return withBusy(btn,async()=>{
    try{
      await beFetch("/api/share/"+id,{method:"DELETE"}); /* Cycle 20 (525): asal revoke rasta yehi hai */
      if(!current())return;
      toast("Share link revoked.");await loadShareLinks();
    }catch(e){if(current())toast("Could not revoke the link: "+e.message);}
  });
}
const copyDialog=document.getElementById("copy-dialog"),copyPreview=document.getElementById("copy-preview");
const copyOptions=document.getElementById("copy-options");
const copyButton=copyDialog.querySelector('[data-act="doCopySelected"]');
const copyStatus=document.createElement("p");
copyStatus.id="copy-selection-status";
copyStatus.className="hintline";
copyStatus.setAttribute("role","status");
copyPreview.before(copyStatus);
copyPreview.setAttribute("aria-describedby",copyStatus.id);
copyButton.setAttribute("aria-describedby",copyStatus.id);
let copyVisit=0,copyPending=false;
function manualYoutubeFields(caption,title){
  return title?"YouTube title:\n"+title+"\n\nDescription:\n"+caption:caption;
}
function copyAllPlatforms(){
  if(copyDialog.open)return;
  const t=document.getElementById("p-text").value;if(!hasVisible(t))return toast("Enter a caption first.");
  const copyVariants=readComposerVariants(),comment=preserveText(document.getElementById("p-comment").value);
  copyOptions.innerHTML=Object.keys(LIMITS).map(k=>{
    let label="Full text. Check your server before posting.";
    if(k!==MASTODON_PLATFORM){
      const cut=captionLength(k,captionChoice(k,t,copyVariants).text)>LIMITS[k];
      const cmCut=charCount(comment)>firstCommentLimit(k);
      label=LIMITS[k]+" chars"+(cut?", caption will be shortened":"")+(cmCut?", first comment will be shortened":"");
    }
    return `<label class="copy-pick-row"><input type="checkbox" class="copy-pick" value="${esc(k)}" checked> ${esc(k)} <span class="meta-text">${esc(label)}</span></label>`;
  }).join("");
  copyOptions.querySelectorAll(".copy-pick").forEach(c=>c.addEventListener("change",paintCopyPreview));
  copyVisit++;copyPending=false;
  paintCopyPreview();
  copyDialog.showModal();
}
function copySelection(){
  const t=document.getElementById("p-text").value,cm=preserveText(document.getElementById("p-comment").value);
  const variants=readComposerVariants();
  const picks=[...copyDialog.querySelectorAll(".copy-pick:checked")].map(c=>c.value);
  const primary=document.getElementById("p-platform").value;
  const title=picks.includes("YouTube")&&primary==="YouTube"?document.getElementById("p-youtube-title").value:"";
  const titleIssue=title&&(document.getElementById("p-workspace").value
      ||!youtubeTitleApplies(primary,document.getElementById("p-type").value)
    ?"A separate title needs a Personal YouTube video or Short."
    :youtubeTitleIssue(title));
  const issue=titleIssue?"YouTube: "+titleIssue+" Uncheck YouTube to copy the other platforms.":!picks.length?"Select at least one platform.":"";
  const text=picks.filter(k=>k!=="YouTube"||!titleIssue).map(k=>{
    const selected=captionChoice(k,t,variants).text;
    if(k===MASTODON_PLATFORM)
      return "--- Mastodon (check your server) ---\n"+selected+(cm?"\n\nReply (paste in Mastodon): "+cm:"");
    const caption=captionExcerpt(k,selected,LIMITS[k]);
    return "--- "+k+" ("+LIMITS[k]+" chars) ---\n"+manualYoutubeFields(caption,k==="YouTube"?title:"")
      +(cm?"\n\nFirst comment: "+sliceChars(cm,firstCommentLimit(k)):"");
  }).join("\n\n");
  return {text,issue};
}
function paintCopyPreview(){
  const selection=copySelection();
  copyPreview.value=selection.text;
  copyStatus.textContent=selection.issue;
  copyButton.disabled=copyPending||!!selection.issue;
  return selection;
}
function doCopySelected(){
  if(!copyDialog.open||copyPending)return;
  const {text,issue}=paintCopyPreview();
  if(issue||!text)return;
  const visit=copyVisit;
  copyPending=true;copyButton.disabled=true;
  const currentOptions=[...copyOptions.querySelectorAll(".copy-pick")];
  currentOptions.forEach(option=>{option.disabled=true;});
  copyText(text,"Copied for the selected platforms.",ok=>{
    if(visit!==copyVisit)return;
    copyPending=false;
    currentOptions.forEach(option=>{option.disabled=false;});
    if(!copyDialog.open)return;
    if(ok)copyDialog.close();
    else{
      copyStatus.textContent="Could not copy automatically. Copy the selected text manually.";
      copyButton.disabled=!!copySelection().issue;
      if(copyPreview.value===text){copyPreview.focus();copyPreview.select();}
    }
  },copyPreview);
}
function hookHelp(){
  // Issue 146: tool ke andar pehli line ki madad, koi jhoota AI dawa nahi,
  // caption ke apnay alfaaz se teen saaf option bante hain
  const el=document.getElementById("p-text"),t=el.value.trim();
  if(!t)return toast("Enter a caption before requesting opening line suggestions.");
  const firstFull=t.split("\n")[0].replace(/[.?!…]+$/,"");
  const first=sliceChars(firstFull,120); /* Cycle 30 (767): lambi pehli line poora button nahi banti */
  const rest=t.split("\n").slice(1).join("\n");
  const firstParts=charParts(first);
  const lowerFirst=firstParts.length?firstParts[0].toLowerCase()+firstParts.slice(1).join(""):first;
  const options=[first+".", "Wait — "+lowerFirst+".",
    first+", here is how it works."];
  const panel=document.getElementById("hook-panel");
  panel.innerHTML=options.map((o,i)=>`<button type="button" class="chipbtn" data-i="${i}">${esc(o)}</button>`).join("");
  panel.querySelectorAll("button").forEach(b=>b.addEventListener("click",()=>{
    el.value=options[+b.dataset.i]+(rest?"\n"+rest:"");
    el.dispatchEvent(new Event("input"));panel.innerHTML="";el.focus();
    toast("Opening line inserted. Edit it to fit your post.");}));
}
function postedConfirmation(p){
  return "Has this post already been published on "+p.platform+(p.account?" ("+p.account+")":"")+
    "? This only records the status in OmniSocial.";
}
const teamReviewLocks=new Set(),teamReviewNotes=new Map();
async function recordTeamOpinion(id,button){
  const post=posts.find(p=>p.id===id);
  if(!post?.workspace_id||!post.server_id||post.status!=="review"||!post.review_input_supported||
    !["owner","admin","editor"].includes(workspaceRole(post.workspace_id)))return;
  const key=serverId(post.server_id),version=post.review_decision_version,session=personalSyncScope(),epoch=authEpoch,visit=routeVisit;
  if(!key||!/^[a-f0-9]{64}$/.test(version||"")||teamReviewLocks.has(key))return;
  const current=()=>epoch===authEpoch&&session===personalSyncScope()&&visit===routeVisit&&posts.some(p=>
    p.id===id&&serverId(p.server_id)===key&&p.workspace_id===post.workspace_id&&p.status==="review"&&p.review_decision_version===version);
  const matches=r=>r?.post_id===key&&r.workspace_id===post.workspace_id&&r.review_decision_version===version&&
    Number.isSafeInteger(r.support)&&r.support>=0&&Number.isSafeInteger(r.changes)&&r.changes>=0;
  const summary=r=>`${r.support} support · ${r.changes} suggest changes.`;
  const path="/api/posts/"+key+"/review-opinion";
  teamReviewLocks.add(key);button?.setAttribute("aria-busy","true");
  try{
    const active=await beFetch(path,{quietRead:true,cache:"no-store"});
    if(!current())return;
    if(!matches(active))return toast("Refresh Queue to see input on the current draft.");
    const formal=active.required_approvals===2;
    const wording=formal?`${active.support} of 2 approvals · ${active.changes} request changes.`:summary(active);
    if(active.can_record!==true){
      await askConfirm(wording+(formal?" Two other teammates must approve your exact draft.":" A teammate can record input on your draft. Final approval is separate."),{safeDefault:true,okLabel:"Done"});
      return;
    }
    const support=formal?"Approve this draft":"Support this draft",changes=formal?"Request changes":"Suggest changes";
    const chosen=await askDialog(wording+(formal?" Your decision applies to this saved version. Final release is separate.":" Record input on this saved draft. This does not approve or publish it."), true,
      active.my_opinion==="support"?support:active.my_opinion==="changes"?changes:"","select",true,
      {choices:[support,changes],selectPlaceholder:formal?"Choose your decision":"Choose your input",okLabel:formal?"Save decision":"Save input"});
    if(chosen!==support&&chosen!==changes)return;
    if(!current())return toast("The review changed. Refresh Queue and review the latest draft.");
    const result=await beFetch(path,{method:"POST",body:JSON.stringify({opinion:chosen===support?"support":"changes",review_decision_version:version,...(formal?{formal:true}:{})})});
    if(!current())return;
    if(!matches(result))return toast("The server did not confirm this input. Check the current review before retrying.");
    toast(formal?`Decision saved. ${result.support} of 2 approvals. The draft is still in review.`:"Team input saved. "+summary(result)+" The draft is still in review.");
  }catch(e){
    if(current())toast(e?.status===409?"The review changed. Refresh Queue before recording input.":"Could not save or read Team input. Check the workspace and try again.");
  }finally{
    teamReviewLocks.delete(key);
    button?.removeAttribute("aria-busy");
  }
}
async function reopenRequiredReview(id,button){
  const p=posts.find(post=>post.id===id),version=p?.review_decision_version,epoch=authEpoch,visit=routeVisit,scope=personalSyncScope();
  if(p?.status!=="ready"||p.required_approvals!==2||!workspaceManager(p.workspace_id)||
    !/^[a-f0-9]{64}$/.test(version||"")||teamReviewLocks.has(p.server_id))return;
  const current=()=>authEpoch===epoch&&routeVisit===visit&&scope===personalSyncScope()&&posts.some(row=>
    row.id===id&&row.server_id===p.server_id&&row.review_decision_version===version&&row.status==="ready");
  teamReviewLocks.add(p.server_id);button?.setAttribute("aria-busy","true");
  try{
    if(!await askConfirm("Return this post to Review? It will leave the publishing queue and need two approvals again.",
      {safeDefault:true,okLabel:"Return to Review"})||!current())return;
    const result=await beFetch("/api/posts/"+p.server_id+"/review-decision",{method:"POST",
      body:JSON.stringify({decision:"reopen",review_decision_version:version})});
    if(!current())return;
    if(result.id!==p.server_id||result.workspace_id!==p.workspace_id||result.status!=="review")
      return toast("The server did not confirm the change. Refresh Queue.");
    await mergeTeamPosts();
    toast("Post returned to Review. Two new approvals are required.");
  }catch(e){if(current())toast(e.message||"Could not return this post to Review.");}
  finally{teamReviewLocks.delete(p.server_id);button?.removeAttribute("aria-busy");}
}
async function decideTeamReview(id,decision,button){
  const p=posts.find(item=>item.id===id);
  if(!p?.workspace_id||!p.server_id||p.status!=="review"||!["approve","changes"].includes(decision))return;
  if(decision==="approve"&&isMessageOnly(p.platform))return toast(WHATSAPP_DRAFT_ONLY);
  if(decision==="approve"&&p.post_type==="carousel")return toast("Team Carousels cannot be marked ready for automatic publishing.");
  const blocked=teamStatusBlock(p,"ready");
  if(blocked)return toast(blocked);
  const key=p.server_id,version=p.review_decision_version,session=personalSyncScope(),epoch=authEpoch,section=currentSection;
  if(!/^[a-f0-9]{64}$/.test(version||""))return toast("Refresh Queue to review this post. If no review version is available, update the server before deciding.");
  const sessionCurrent=()=>session===personalSyncScope()&&epoch===authEpoch;
  const observedPost=()=>posts.find(item=>item.id===id&&item.server_id===key&&item.workspace_id===p.workspace_id&&
    item.status==="review"&&item.review_decision_version===version);
  if(teamReviewLocks.has(key))return;
  teamReviewLocks.add(key);
  if(button)button.setAttribute("aria-busy","true");
  try{
    const label=p.platform+(p.account?" ("+p.account+")":"");
    const payload={decision,review_decision_version:version};
    if(decision==="approve"){
      if(!p.account)return toast("Open Review post and choose an account before approving.");
      if(!canUseReadyAccount(p.platform,p.account,p.workspace_id))return toast("Open the matching workspace and connect this account before approving.");
      const mediaIssue=readyMediaIssue(p);if(mediaIssue)return toast(mediaIssue);
      if(!p.date||!p.time||!p.account)return toast("Open Review post and choose an account, date and time before approving.");
      const issue=clockProblem(p);if(issue)return toast(issue);
      const past=postDueMs(p)<=Date.now();
      if(!(await askConfirm("Approve "+label+" for "+p.date+" at "+p.time+" "+p.timezone+"?"+
        (past?" This time has passed. The post will be due immediately.":" The post will be Ready, not Posted."),{safeDefault:true})))return;
      payload.confirm_due=past;
    }else{
      const note=await askPrompt("What should change on this "+label+" post? Enter up to 100 characters. The post returns to Draft.",teamReviewNotes.get(key)||"");
      if(note===null)return;
      payload.note=note.trim();
      if(!hasVisible(payload.note)||payload.note.length>100||hasBadChars(payload.note))return toast("Enter a short note of 100 characters or fewer.");
      teamReviewNotes.set(key,payload.note);
    }
    if(!sessionCurrent()||section!==currentSection||!observedPost())
      return toast("The review or session changed. Open Queue and review the current post before deciding.");
    const result=await beFetch("/api/posts/"+key+"/review-decision",{method:"POST",body:JSON.stringify(payload)});
    if(!sessionCurrent())return;
    const next=decision==="approve"?"ready":"draft";
    if(Number(result.id)!==Number(key)||Number(result.workspace_id)!==Number(p.workspace_id)||result.status!==next){
      await mergeTeamPosts();
      if(sessionCurrent())toast("The server did not confirm this review decision. Check the queue before retrying.");
      return;
    }
    const current=observedPost();
    if(!current){
      await mergeTeamPosts();
      if(sessionCurrent())toast("The decision was saved. Check the current post in Queue.");
      return;
    }
    current.status=result.status;current.review_decision_version="";
    try{const h=typeof result.history==="string"?JSON.parse(result.history):result.history;if(Array.isArray(h))current.history=h;}catch(e){}
    teamReviewNotes.delete(key);
    const saved=store.set("sm-posts",posts);
    preserveFocus(()=>{renderPosts();renderDash();});
    const row=document.querySelector('#posts [data-post-id="'+id+'"]');
    row?.querySelector('button[data-act="editPost"]')?.focus({preventScroll:true});
    toast((decision==="approve"?"Approved. The post is Ready, not Posted.":"Changes requested. The draft and feedback are in the workspace queue.")
      +(saved?"":" This browser could not save its local copy. Refresh to reload from the server."));
  }catch(e){
    if(!sessionCurrent())return;
    if(e.status===409)await mergeTeamPosts();
    if(!sessionCurrent())return;
    toast(e.status===403?"Only a workspace owner or admin can decide this review."
      :e.status===400||e.status===409?e.message:"Could not save the review decision. Check the queue and try again.");
  }finally{
    teamReviewLocks.delete(key);
    if(button)button.removeAttribute("aria-busy");
  }
}
const postActionBusy=new Set();
async function cycleStatus(id){
  if(postActionBusy.has(id))return;
  const p=posts.find(x=>x.id===id);if(!p)return toast("This post no longer exists.");
  if(isMessageOnly(p.platform))return toast(WHATSAPP_DRAFT_ONLY);
  if(isDeliveryHeld(p))return viewDeliveryStatus(p.server_id);
  const next=p.status==="draft"?"review":p.status==="review"?"ready":p.status==="ready"?"posted":"draft";
  const blocked=teamStatusBlock(p,next);
  if(blocked)return toast(blocked);
  if(p.workspace_id&&next==="review"&&!p.account)
    return toast("Edit this draft and choose an account before submitting for team review.");
  if(p.workspace_id&&p.status==="review")return decideTeamReview(id,"approve");
  postActionBusy.add(id);
  try{
  const beforeStatus=JSON.stringify(p);
  if(p.status==="posted"&&!(await askConfirm("Move this published post back to draft? Existing repeat copies will not change.",{safeDefault:true})))return;
  if(next==="ready"&&!canUseReadyAccount(p.platform,p.account,p.workspace_id))return toast("Connect this account in its workspace before marking the post ready.");
  if(next==="ready"){
    const item=p.post_type==="reel"?localQueueVideo(p):null;
    if(item){
      const scope=personalSyncScope();
      const original=await window.OmniComposerMedia?.readStoredVideo?.(item);
      if(scope!==personalSyncScope()||posts.find(x=>x.id===id)!==p||JSON.stringify(p)!==beforeStatus)
        return toast("The post changed while checking its video. Reopen it before trying again.");
      if(!original)return toast(missingOriginalVideo);
    }else{const mediaIssue=readyMediaIssue(p);if(mediaIssue)return toast(mediaIssue);}
  }
  if(next==="ready"&&!p.date)return toast("Edit the post and choose a date before marking it ready.");
  if(next==="ready"&&isLocalPersonalPost(p)&&!queueAccountAvailable(p))return toast("Choose an available account in Edit before marking this post ready.");
  const issue=clockProblem(p);if(issue&&["ready","posted"].includes(next))return toast(issue);
  if(["ready","posted"].includes(next)&&captionLength(p.platform,effectiveVariant(p))>(LIMITS[p.platform]||70000))return toast(p.platform===MASTODON_PLATFORM?mastodonReadyHelp():"The caption is too long for "+p.platform+". Shorten it or add a platform caption before marking it "+STATUS_LABEL[next]+"."); /* Cycle 29 (740) */
  if(["ready","posted"].includes(next)&&charCount(p.comment||"")>Math.min(5000,LIMITS[p.platform]||5000))return toast("The first comment is too long for "+p.platform+". Shorten it before marking the post "+STATUS_LABEL[next]+"."); /* Cycle 28 (722) */
  if(next==="ready"&&postDueMs(p)<=Date.now()&&!(await askConfirm("This time has passed. Marking the post ready makes it due immediately. Continue?",{safeDefault:true})))return; /* Cycle 25 (660) */
  if(next==="posted"&&p.date&&p.date>todayInTz(p.timezone))return toast("This post has a future date. Mark it posted once it is published."); /* Cycle 15 (399) */
  if(next==="posted"&&p.date&&postDueMs(p)>Date.now())return toast("This post is scheduled for a future time. Mark it posted after publication."); /* Cycle 27 (692) */
  if(next==="posted"){
    if(p.server_id&&!p.workspace_id)return toast("This is a synced post. Check its delivery status before recording it as posted.");
    if(isLocalPersonalPost(p)&&!queueAccountAvailable(p))return toast("Choose an available account in Edit before recording publication.");
    const beforeConfirm=JSON.stringify(p);
    if(!(await askConfirm(postedConfirmation(p),{safeDefault:true})))return;
    if(posts.find(x=>x.id===id)!==p||JSON.stringify(p)!==beforeConfirm
      ||(isLocalPersonalPost(p)&&!queueAccountAvailable(p)))
      return toast("This post changed. Review it before recording publication.");
  }
  if(p.workspace_id&&p.server_id){
    if(!backend.token)return toast("Sign in to change a team post’s status.");
    try{
      /* Cycle 22 (576): posted honay par date server ko bhi jati hai */
      await beFetch("/api/posts/"+p.server_id,{method:"PUT",body:JSON.stringify(next==="posted"&&!p.date?{status:next,date:todayInTz(p.timezone)}:{status:next})});
    }catch(e){return toast(e.message);}
    const prevStatus=p.status;
    p.status=next;p.review_decision_version="";
    addHistory(p,"Status "+STATUS_LABEL[prevStatus]+" to "+STATUS_LABEL[next]);
    if(next==="posted"&&!p.date)p.date=todayInTz(p.timezone); /* Cycle 20 (534) */
    if(next==="review")mergeTeamPosts();
    store.set("sm-posts",posts);
    preserveFocus(()=>{renderPosts();renderDash();});loadPublishQueue();
    return toast("Team post: "+STATUS_LABEL[next]+(next==="ready"?" — approved":""),async()=>{
      if(!backend.token)return toast("Sign in to undo this team post change.");
      try{await beFetch("/api/posts/"+p.server_id,{method:"PUT",body:JSON.stringify({status:prevStatus})});
        p.status=prevStatus;
        if(prevStatus==="review")mergeTeamPosts();
        store.set("sm-posts",posts);renderPosts();renderDash();loadPublishQueue();}
      catch(e){toast("Could not undo: "+e.message);}});
  }
  if(posts.find(x=>x.id===id)!==p||JSON.stringify(p)!==beforeStatus)
    return toast("This post changed. Review it before changing its status.");
  if(!personalQueueWriteAllowed())return;
  const before=JSON.parse(beforeStatus),prevStatus=p.status;let recycleCopyId=null;
  p.status=next;addHistory(p,next==="posted"?MANUAL_POST_HISTORY:"Status "+STATUS_LABEL[prevStatus]+" to "+STATUS_LABEL[next]);let note="";
  if(next==="posted"){
    if(!p.date)p.date=todayInTz(p.timezone); /* Cycle 20 (534) */
    if(p.recycle){const {date:target,ended}=nextRepeatDraft(p);
      if(ended)note=REPEAT_LIMIT_MESSAGE;
      else if(!target)note="The repeat date was out of range. No copy was made.";
      else if(posts.length>=5000)note="No repeat copy was made because the queue is full."; /* Cycle 37 (910) */
      else if(posts.some(x=>sameRepeatDraft(x,p,target)) /* Cycle 30 (756) */)
        note="A matching post already exists for "+target+".";
      else{const copy=makeLocalRepeat(p,target);
        recycleCopyId=copy.id;posts.push(copy);
        note="Repeat saved as a draft for "+target+".";}}
  }
  if(!store.set("sm-posts",posts)){Object.assign(p,before);
    if(recycleCopyId)posts=posts.filter(x=>x.id!==recycleCopyId);return;}
  preserveFocus(()=>{renderPosts();renderDash();});
  if(backend.token)loadPublishQueue();
  // Cycle 12 (337): Undo sirf yehi tabdeeli wapis karta hai. Pehle
  // posts ki list purani lambai par kat jati thi, beech mein bani
  // nayi posts Undo dabane par ur jati theen.
  const recorded=JSON.stringify(p),repeatRecord=recycleCopyId?JSON.stringify(posts.find(x=>x.id===recycleCopyId)):null;
  const baseToast=next==="posted"?"Publication recorded in OmniSocial.":("Status: "+STATUS_LABEL[next]);
  toast(note?(baseToast+(baseToast.endsWith(".")?" ":". ")+note):baseToast,()=>{
    const cur=posts.find(x=>x.id===id);
    if(!cur||JSON.stringify(cur)!==recorded)return toast("This post has changed. Undo did not overwrite it.");
    if(!personalQueueWriteAllowed({undo:true}))return;
    const snapshot=JSON.parse(JSON.stringify(posts));
    Object.assign(cur,before);
    if(recycleCopyId)posts=posts.filter(x=>x.id!==recycleCopyId||JSON.stringify(x)!==repeatRecord);
    if(store.set("sm-posts",posts)){renderPosts();renderDash();}else posts=snapshot;
  });
  }finally{postActionBusy.delete(id);}
}
async function commitServerRepeat(source,action,date){
  if(!backend.token||!source.server_id||!canEditPost(source))
    return toast("Sign in with editing access to change repeats on this server post.");
  const serverPostId=source.server_id;
  try{
    const result=await beFetch("/api/posts/"+serverPostId+"/repeat",{method:"POST",body:JSON.stringify({action,...(date?{date}:{}),...(date&&source.recycle_until?{recycle_until:source.recycle_until}:{})})});
    const row=result.post;
    if(!row||!serverId(row.id)||String(row.workspace_id||"")!==String(source.workspace_id||"")
      ||(row.youtube_title??null)!==(source.youtube_title??null)
      ||(action==="stop"&&row.recycle_until||action==="draft"&&result.created&&(row.recycle_until||"")!==(source.recycle_until||""))
      ||(action==="stop"?(+row.id!==+serverPostId||Number(row.recycle)!==0):((+row.id===+serverPostId)||!Object.hasOwn(STATUS_LABEL,row.status)||(result.created&&row.status!=="draft")||row.date!==date)))
      return toast("The server did not confirm this repeat change. Refresh before trying again.");
    const match=posts.find(p=>Number(p.server_id)===Number(row.id));
    const updated=sanitizePosts([{...row,id:match?.id||uid(),server_id:row.id,order:row.sort_order||0,
      workspace_name:source.workspace_name||""}])[0];
    if(!updated)return toast("The server saved the result. Refresh this workspace to see it.");
    if(match)Object.assign(match,updated);else posts.push(updated);
    const saved=store.set("sm-posts",posts);
    renderPosts();renderDash();
    toast((action==="stop"?"Future repeat drafts stopped on this post. Existing drafts were kept."
      :result.created?"Repeat draft saved for "+updated.date+" in "+(source.workspace_id?"this workspace.":"your server queue.")
      :"A matching post already exists for "+updated.date+". No duplicate was made.")
      +(saved?"":" Refresh to reload the server copy."));
  }catch(e){toast(e.status===403?"You do not have permission to change repeats in this workspace."
    :e.status===409?e.message:"Could not confirm the repeat change. Refresh the queue before trying again.");}
}
async function stopPostRepeat(id){
  const p=posts.find(x=>x.id===id);if(!p?.recycle)return;
  if(!(await askConfirm("Stop future repeat drafts on this post? Existing drafts will be kept.",{safeDefault:true})))return;
  if(!posts.includes(p)||!p.recycle)return toast("This post changed. Review it before stopping repeats.");
  if(!isLocalPersonalPost(p))return commitServerRepeat(p,"stop");
  if(!personalQueueWriteAllowed())return;
  const before=JSON.parse(JSON.stringify(p));
  p.recycle=0;p.recycle_until=undefined;addHistory(p,"Future repeat drafts stopped");
  if(!store.set("sm-posts",posts)){Object.assign(p,before);return;}
  renderPosts();renderDash();focusQueueSelection();
  toast("Future repeat drafts stopped on this post. Existing drafts were kept.");
}
async function recyclePost(id){
  const p=posts.find(x=>x.id===id);if(!p)return toast("This post no longer exists.");
  const days=+p.recycle||14;
  /* Cycle 22 (588): repeat date is relative to today in the source time zone. */
  const {date:target,ended}=nextRepeatDraft(p,days);
  if(ended)return toast(REPEAT_LIMIT_MESSAGE);
  if(!target)return toast("The repeat date is out of range. No copy was made.");
  if(!isLocalPersonalPost(p)){
    if(!(await askConfirm("Create one repeat draft for "+target+" in "+(p.workspace_id?"this workspace":"your server queue")+"? It will not be published.",{safeDefault:true})))return;
    return commitServerRepeat(p,"draft",target);
  }
  if(posts.some(x=>sameRepeatDraft(x,p,target)))
    return toast("A matching post already exists for "+target+". No duplicate was made.");
  if(posts.length>=5000)return toast("The queue is full (5,000 posts). Remove old posts to make room."); /* Cycle 35 (872) */
  if(!personalQueueWriteAllowed())return;
  posts.push(makeLocalRepeat(p,target));
  if(!store.set("sm-posts",posts)){posts.pop();return;}
  renderPosts();renderDash();
  toast("Repeat draft saved for "+target+". It will not publish automatically.");
}
// Guidance is published in Pakistan time. Convert the instant, not just its label.
// Custom account slots have their own zone-aware action and are never changed here.
function postingSuggestion({platform,date,tz}){
  const sourceTime=BEST[platform],today=todayInTz(tz);
  if(!sourceTime||(date&&!validDate(date)))return null;
  const start=date&&date>today?date:today;
  const format=new Intl.DateTimeFormat("en-CA",{timeZone:tz,year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"});
  // Allow either side of midnight and one complete week of guidance.
  for(let offset=-1;offset<=8;offset++){
    const sourceDate=addDaysISO(start,offset);
    if(!sourceDate)continue;
    if(platform.startsWith("LinkedIn ")&&![2,3,4].includes(new Date(sourceDate+"T00:00:00Z").getUTCDay()))continue;
    const instant=postDueMs({date:sourceDate,time:sourceTime,timezone:"Asia/Karachi"});
    if(!Number.isFinite(instant)||instant<=Date.now())continue;
    const parts=Object.fromEntries(format.formatToParts(instant).map(p=>[p.type,p.value]));
    const local={date:parts.year+"-"+parts.month+"-"+parts.day,time:parts.hour+":"+parts.minute,timezone:tz};
    if(local.date<start||postDueMs(local)!==instant)continue;
    return {...local,sourceDate,sourceTime,instant};
  }
  return null;
}
async function bestTime(){
  const active=()=>currentSection==="composer"&&document.getElementById("s-composer").classList.contains("active");
  if(!active()||askResolve)return;
  const button=document.querySelector('[data-act="bestTime"]');
  button.scrollIntoView({block:"center",behavior:"instant"});
  button.focus({preventScroll:true});
  const draft=collectComposerDraft({forStorage:true}),editing=editId;
  const {platform,account,workspace,date,time,tz}=draft;
  if(isMessageOnly(platform)){
    document.querySelector("#wa-compose-next button").focus();
    return toast("WhatsApp uses messages, not feed posts. Open WhatsApp Automation for messaging.");
  }
  if(draft.status==="posted")return toast("Use the actual publication time for a posted item.");
  const available=()=>!addPostBusy&&!document.getElementById("add-post-btn").disabled&&
    (!workspace||!!currentDraftMembership(workspace));
  if(!available())return toast("Check your editing access or wait for the current save to finish.");
  const pick=postingSuggestion(draft);
  if(!pick)return toast("No valid suggestion found. Choose a date and time manually.");
  const current=[date,time].filter(Boolean).join(" ");
  const label=platform+(account?" "+account:"");
  const source=tz==="Asia/Karachi"?"":pick.sourceDate+" "+pick.sourceTime+" Pakistan time. ";
  const question="Use "+pick.date+" "+pick.time+" ("+tz+") for "+label+"?"+
    (current?"\nCurrent: "+current+".":"")+"\n"+source+"General guidance, not account analytics."+
    (editing?" Save changes to update the queued post.":"");
  const review=askConfirm(question,{safeDefault:true,okLabel:"Use time"});
  // A browser Back must not leave the Compose prompt in front of another screen.
  const ownDialog=askResolve;
  const leave=()=>{if(askResolve===ownDialog&&!active())askDone(false);};
  window.addEventListener("popstate",leave);
  window.addEventListener("hashchange",leave);
  const accepted=await review;
  window.removeEventListener("popstate",leave);
  window.removeEventListener("hashchange",leave);
  if(!accepted)return;
  if(!active()||editing!==editId||!available()||pick.instant<=Date.now()||
    JSON.stringify(collectComposerDraft({forStorage:true}))!==JSON.stringify(draft))
    return toast("The suggestion is no longer current. Review your schedule again.");
  if(!editing&&!workspace){
    try{
      if(!personalDraftIsCurrent(draft)){
        paintDraftState();
        return toast("Your draft changed in another tab. Review it before choosing a time.");
      }
    }catch{return toast("Browser storage is unavailable. Your schedule has not changed.");}
  }
  document.getElementById("p-date").value=pick.date;
  const field=document.getElementById("p-time");
  field.value=pick.time;
  clearChangedComposerFieldError("p-date","p-time");
  paintTzHint();renderPreview();paintComposerReview();saveComposerDraft();
  field.focus({preventScroll:true});
  if(!editing&&(workspace?workspaceDraftFault:draftSaveFault||personalDraftConflict))
    return toast("Time changed in this tab only. Keep it open until the draft can be saved.");
  toast("Selected "+pick.date+" "+pick.time+" ("+tz+").");
}
function updateBulkCount(){
  const el=document.getElementById("bulk-text"),out=document.getElementById("bulk-count");
  if(!el||!out)return;
  const n=el.value.split("\n").filter(x=>hasVisible(x)).length; /* Cycle 32 (814) */
  out.textContent=n?plural(n,"line","lines")+", one per line":"";
}
function bulkAdd(){
  if(!personalQueueWriteAllowed())return;
  const ta=document.getElementById("bulk-text");
  const rawLines=ta.value.split("\n");
  const entries=rawLines.map((raw,i)=>({lineNo:i+1,raw:raw,line:raw.trim()})).filter(e=>e.line);
  if(!entries.length)return toast("Enter one post per line.");
  const snapshot=JSON.parse(JSON.stringify(posts));
  /* Cycle 34 (844): duplicate jaanch date aur account bhi dekhti
     hai, wahi caption doosri date par asal schedule hai */
  const bulkKey=(plat,date,account,text)=>plat+"\n"+(date||"")+"\n"+String(account||"").trim().replace(/^@+/,"").normalize("NFC").toLowerCase()+"\n"+text;
  const seen=new Set(posts.map(x=>bulkKey(x.platform,x.date,x.account,x.text)));
  const bulkTz0=(document.getElementById("p-tz")||{}).value||"Asia/Karachi";
  const targetPlatform=document.getElementById("p-platform").value;
  const targetAccount=document.getElementById("p-account").value;
  const activeWs=document.getElementById("p-workspace")?.value||"";
  const skipped=[];const notes=[];let added=0,past=0,draftUnconnected=0;
  if(activeWs)notes.push("Bulk composer creates Personal queue posts in this browser. Move or submit Team posts individually.");
  const today=todayInTz((document.getElementById("p-tz")||{}).value||"Asia/Karachi"); /* Cycle 22 (589) */
  entries.forEach(e=>{
    const parts=e.line.split("|").map(x=>x.trim());
    let date="",bulkTime="",plat=document.getElementById("p-platform").value,text=e.raw.replace(/\r$/,""),platformRaw=null,explicitAccount=null; /* Cycle 32 (814): aam line asal shakl mein */
    /* Cycle 38 (934): 20-12-2026, 20/12/2026, 20 Dec 2026 aur
       date ke saath 9:00 PM bhi asal bulk line hai. Platform
       pehle ya date pehle, dono tartib chalti hain. */
    const parseBulkDate38=raw=>{
      const m=/^(\d{4})-(\d{2})-(\d{2})(?:[ T](.+))?$/.exec(raw)
        ||/^(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})(?:[ T](.+))?$/.exec(raw);
      if(m){
        const y=m[1].length===4?m[1]:m[3],mo=m[1].length===4?m[2]:(+m[2]<10?"0":"")+ +m[2],
          d=m[1].length===4?m[3]:(+m[1]<10?"0":"")+ +m[1];
        const ds=y+"-"+mo+"-"+d;
        if(!validDate(ds))return null;
        if(m[4]&&!normTime(m[4]))return null;
        return {date:ds,time:m[4]?normTime(m[4]):""};
      }
      const months38={jan:"01",feb:"02",mar:"03",apr:"04",may:"05",jun:"06",jul:"07",aug:"08",sep:"09",oct:"10",nov:"11",dec:"12"};
      const mm=/^(\d{1,2})\s+([A-Za-z]{3,9})\s+(\d{4})(?:[ T](.+))?$/.exec(raw);
      if(mm&&months38[mm[2].slice(0,3).toLowerCase()]){
        const ds=mm[3]+"-"+months38[mm[2].slice(0,3).toLowerCase()]+"-"+String(+mm[1]).padStart(2,"0");
        if(!validDate(ds)||(mm[4]&&!normTime(mm[4])))return null;
        return {date:ds,time:mm[4]?normTime(mm[4]):""};
      }
      /* Cycle 40 (971): 3rd Feb 2026 noon / Feb 3rd, 2026 bhi asal line hai */
      const tail40=/^(.*?)\s+(noon|midnight|\d{1,2}(?::\d{2})?\s*(?:am|pm))$/i.exec(raw);
      const d40=normDate39(raw)||(tail40?normDate39(tail40[1]):"");
      if(d40)return{date:d40,time:tail40&&normDate39(tail40[1])?normTime(tail40[2]):""};
      return null;
    };
    /* Cycle 39 (951): kal/tomorrow/aaj aur Monday jaisi line bhi
       asal schedule hai; semicolon wali line bhi wahi hai */
    const relDate39=raw=>{
      const t=String(raw||"").trim().toLowerCase();
      const base=today;
      if(["aaj","today"].includes(t))return{date:base,time:""};
      if(["kal","tomorrow"].includes(t))return{date:addDaysISO(base,1),time:""};
      const days39={sunday:0,monday:1,tuesday:2,wednesday:3,thursday:4,friday:5,saturday:6,
        sun:0,mon:1,tue:2,wed:3,thu:4,fri:5,sat:6};
      const wm=/^(?:next\s+)?([a-z]{3,9})(?:\s+(.+))?$/.exec(t);
      if(wm&&wm[1] in days39){
        const cur=new Date(base+"T12:00:00Z").getUTCDay();
        let off=(days39[wm[1]]-cur+7)%7;if(off===0)off=7;
        if(wm[2]&&!normTime(wm[2]))return null;
        return{date:addDaysISO(base,off),time:wm[2]?normTime(wm[2]):""};
      }
      return null;
    };
    let parts39=parts;
    if(parts.length===1&&e.line.includes(";")){
      const semi=e.line.split(";").map(x=>x.trim());
      if(semi.length>=2&&(parseBulkDate38(semi[0])||relDate39(semi[0])||resolvePlatform(semi[0])))parts39=semi;
    }
    const firstDate38=parts39.length>=2?(parseBulkDate38(parts39[0])||relDate39(parts39[0])):null;
    const secondDate38=parts39.length>=3?(parseBulkDate38(parts39[1])||relDate39(parts39[1])):null;
    const bulkCaption=()=>{
      const rawAccount=parts39.length>=4?/^account:\s*(.+)$/i.exec(parts39[2]):null;
      if(rawAccount)explicitAccount=rawAccount[1].trim();
      return parts39.slice(rawAccount?3:2).join(" | ").trim();
    };
    if(firstDate38){
      date=firstDate38.date;bulkTime=firstDate38.time;
      if(parts39.length>=3){platformRaw=parts39[1];text=bulkCaption();}
      else text=(parts39[1]||"").trim();
    }else if(secondDate38&&resolvePlatform(parts39[0])){
      platformRaw=parts39[0];date=secondDate38.date;bulkTime=secondDate38.time;
      text=bulkCaption();
    }
    if(!hasVisible(text)){skipped.push({e:e,why:"caption has no visible text"});return;} /* Cycle 32 (814) */
    if(hasBadChars(text)){skipped.push({e:e,why:"caption contains hidden control characters; paste plain text"});return;} /* Cycle 36 (878) */
    if(date&&!validDate(date)){skipped.push({e:e,why:"invalid date"});return;}
    if(platformRaw!==null){
      const resolved=resolvePlatform(platformRaw);
      if(!resolved){skipped.push({e:e,why:"unrecognized platform ("+platformRaw+")"});return;}
      plat=resolved;
      if(["linkedin","facebook"].includes(platformRaw.trim().toLowerCase()))
        notes.push("Line "+e.lineNo+": used "+plat+" for \""+platformRaw+"\". For a Page, use "+plat.replace("Profile","Page")+".");
    }
    if(posts.length>=5000){skipped.push({e:e,why:"the queue is full (5,000 posts)"});return;} /* Cycle 34 (844) */
    if(isMessageOnly(plat)){
      skipped.push({e,why:"WhatsApp Business uses messages and templates. Open WhatsApp Automation instead."});return;
    }
    const candidates=accountsForPlatform(plat,{withFallback:false}).filter(account=>savedPostAccount({platform:plat,account})&&!isPlaceholderHandle(account));
    const accountChoice=explicitAccount||(plat===targetPlatform?targetAccount:"");
    const bulkAccount=accountChoice?candidates.find(account=>sameAccount(account,accountChoice))||""
      :plat!==targetPlatform&&candidates.length===1?candidates[0]:"";
    if(!bulkAccount&&(date||explicitAccount)){
      skipped.push({e,why:"choose a saved "+plat+" account in Compose or include Account: handle in this line"});return;
    }
    if(seen.has(bulkKey(plat,date,bulkAccount,text))){skipped.push({e:e,why:"duplicate caption for "+plat+" on the same date and account"});return;}
    const time=bulkTime||BEST[plat]||"";
    const schedule={date,time,timezone:bulkTz0};
    const issue=clockProblem(schedule);
    if(issue){skipped.push({e,why:issue});return;}
    /* Cycle 24 (648): past slots are kept as drafts. Use the same
       absolute time and validation as the single-post composer. */
    const bulkPast=!!date&&postDueMs(schedule)<=Date.now(); /* Cycle 38 (934) */ /* Cycle 34 (844) */
    /* Cycle 29 (739): draft banne wali lambi line skip nahi hoti,
       sirf ready banne wali par platform had hai. */
    if(charCount(text)>70000||(date&&!bulkPast&&captionLength(plat,text)>LIMITS[plat])){skipped.push({e:e,why:plat+" allows "+LIMITS[plat]+" characters; this entry is "+(captionLength(plat,text)-LIMITS[plat])+" over."});return;}
    if(bulkPast)past++;
    seen.add(bulkKey(plat,date,bulkAccount,text));
    const bulkPost={id:uid(),order:nextOrder(),platform:plat,account:bulkAccount,date:date,time:time, /* Cycle 38 (934) */status:date&&!bulkPast?"ready":"draft",text:text,media:"",comment:"",recycle:0,workspace_id:null,workspace_name:"",server_id:null,
      /* Cycle 20 (547): bulk post bhi poori shakl mein banti hai */
      post_type:"post",timezone:(document.getElementById("p-tz")||{}).value||"Asia/Karachi",
      history:[{at:karachiDate(),what:"Added by bulk import"}],variants:{},
      result_reach:0,result_saves:0,result_clicks:0};
    if(bulkPost.status==="ready"&&!canUseReadyAccount(plat,bulkAccount,null)){bulkPost.status="draft";draftUnconnected++;}
    posts.push(bulkPost);
    added++;
  });
  const skippedBox=document.getElementById("bulk-skipped");
  const showSkipped=()=>{if(skippedBox)skippedBox.textContent=
    (skipped.length?"Fix these skipped lines and try again:\n"+skipped.map(x=>"Line "+x.e.lineNo+": "+x.why).join("\n"):"")
    +(notes.length?(skipped.length?"\n":"")+notes.join("\n"):"");};
  if(added&&!store.set("sm-posts",posts)){posts=snapshot;showSkipped();return;}
  if(added){ta.value=skipped.map(x=>x.e.raw).join("\n");updateBulkCount();renderPosts();renderCal();renderDash();}
  showSkipped();
  if(!added)return toast("No posts added. "+plural(skipped.length,"line","lines")+" skipped. See the details below.");
  toast(plural(added,"post","posts")+" added to the queue"+
    (skipped.length?", "+plural(skipped.length,"line","lines")+" skipped and kept in the input field":"")+
    (past?". "+plural(past,"post","posts")+" had past dates and were kept as drafts. Choose a new date to mark them ready.":"")+
    (draftUnconnected?". "+plural(draftUnconnected,"post","posts")+" stayed as draft because the account is not connected on this server yet.":"")); /* Cycle 24 (648) */
}
async function delPost(id){
  if(postActionBusy.has(id))return;
  const initialIdx=posts.findIndex(x=>x.id===id);if(initialIdx<0)return;
  const removed=posts[initialIdx];
  if(!canEditPost(removed))return toast("This post is read-only for your role.");
  postActionBusy.add(id);
  try{
    if(removed.workspace_id&&removed.server_id){
      if(!backend.token)return toast("Sign in to delete a team post.");
      if(!(await askConfirm("Delete this team post from the server?")))return;
      try{await beFetch("/api/posts/"+removed.server_id,{method:"DELETE"});}
      catch(e){return toast("Could not delete the post: "+e.message);}
    }else if(!personalQueueWriteAllowed())return;
    // Re-resolve post index after async confirm/network calls so concurrent array
    // mutations never splice a different post.
    const i=posts.findIndex(x=>x.id===id);
    if(i>=0)posts.splice(i,1);
    if(!store.set("sm-posts",posts)){
      /* Cycle 20 (541): server se delete ho chuki team post local
         wapis nahi ati, warna wo ghayab post lagti rehti hai */
      if(!(removed.workspace_id&&removed.server_id)&&i>=0)posts.splice(i,0,removed);
      renderPosts();renderDash();return;}
    if(editId===id){const stash=preEditDraft;resetEditUI();restoreStashOrClear(stash);}
    preserveFocus(()=>{renderPosts();renderDash();});
    if(removed.workspace_id&&removed.server_id){toast("Team post deleted.");return;}
    const restorePos=i>=0?i:initialIdx;
    const undo=()=>{
      if(posts.some(p=>p.id===removed.id))return toast("This post is already in the queue.");
      if(!personalQueueWriteAllowed({undo:true}))return;
      const next=posts.slice();next.splice(Math.min(restorePos,next.length),0,removed);
      if(!store.set("sm-posts",next))return toast("Could not restore the post. Free browser storage, then retry Undo.",undo,"Retry undo");
      posts=next;renderPosts();renderDash();toast("Post restored.");
    };
    toast("Post deleted.",undo);
  }finally{postActionBusy.delete(id);}
}

let calAnchor="",calView="month";
const calendarDate=()=>calAnchor||karachiDate();
function calendarActionContext(){
  if(currentSection!=="calendar"||!document.getElementById("s-calendar").classList.contains("active"))return "";
  return JSON.stringify([calendarRouteVisit,calView,calendarDate(),document.getElementById("cal-workspace").value]);
}
function syncNativeCalendarButtons(){
  document.getElementById("cal-view-month").setAttribute("aria-pressed",String(calView==="month"));
  document.getElementById("cal-view-week").setAttribute("aria-pressed",String(calView==="week"));
  document.getElementById("cal-prev").textContent=calView==="week"?"Previous week":"Previous month";
  document.getElementById("cal-next").textContent=calView==="week"?"Next week":"Next month";
}
function setCalView(v){calView=v;syncNativeCalendarButtons();renderCal();}
const calendarReturnFilters=["cal-workspace","cal-platform","cal-status"];
function rememberCalendarReturn(date,postId=0){
  if(backend.token||currentSection!=="calendar"||location.hash!=="#calendar"||
    document.getElementById("cal").hidden||!validDate(date))return;
  const values=calendarReturnFilters.map(id=>document.getElementById(id)?.value||"");
  const view={mode:calView,anchor:calendarDate(),date,postId,values};
  if(!["","personal"].includes(values[0])||plannerClientId(values[0]))return;
  try{history.replaceState({...history.state,omniCalendar:view},"");}
  catch{/* The user can still open the requested date or post if history cannot be saved. */}
}
function restoreCalendarReturn(){
  const view=history.state?.omniCalendar;
  if(backend.token||location.hash!=="#calendar"||document.getElementById("cal").hidden||
    !view||!["month","week"].includes(view.mode)||!validDate(view.anchor)||!validDate(view.date)||
    !Array.isArray(view.values)||view.values.length!==calendarReturnFilters.length||
    !["","personal"].includes(view.values[0])||plannerClientId(view.values[0]))return null;
  ensureCalendarControls();
  const fields=calendarReturnFilters.map(id=>document.getElementById(id));
  if(!fields.every((field,i)=>[...field.options].some(option=>option.value===view.values[i])))return null;
  calAnchor=view.anchor;calView=view.mode;
  fields.forEach((field,i)=>{field.value=view.values[i];});
  syncNativeCalendarButtons();
  return {anchor:view.anchor,date:view.date,postId:numId(view.postId),mode:view.mode};
}
function discardCalendarReturn(){
  if(location.hash!=="#calendar"||!history.state?.omniCalendar)return;
  const next={...history.state};
  delete next.omniCalendar;
  try{history.replaceState(next,"");}catch{}
}
function discardStaleCalendarReturn(){
  const view=history.state?.omniCalendar;
  if(currentSection!=="calendar"||!view)return;
  if(backend.token||plannerClientId(document.getElementById("cal-workspace")?.value||"")||
    calView!==view.mode||calendarDate()!==view.anchor||
    calendarReturnFilters.some((id,i)=>document.getElementById(id)?.value!==view.values?.[i]))
    discardCalendarReturn();
}
document.getElementById("s-calendar").addEventListener("click",event=>{
  if(event.target.closest("#cal-view-day,#cal-view-list"))discardCalendarReturn();
});
function focusCalendarReturn(view){
  if(document.getElementById("cal").hidden||calView!==view.mode||calendarDate()!==view.anchor)return;
  const day=document.querySelector('#cal .day[data-date="'+view.date+'"]');
  const targets=[view.postId?day?.querySelector('button[data-post-id="'+view.postId+'"]'):null,
    day?.querySelector(".month-summary"),day?.querySelector(".day-more"),day?.querySelector(".daybtn")];
  const target=targets.find(e=>e?.getClientRects().length)||document.getElementById("cal-view-"+view.mode);
  target.scrollIntoView({block:"center",behavior:"instant"});
  target.focus({preventScroll:true});
}
function calMove(d){
  const today=karachiDate();
  if(d===0)calAnchor="";
  else if(calView==="week"){
    const next=addDaysISO(calendarDate(),d*7),limit=addDaysISO(today,(d>0?1:-1)*520*7);
    if(next&&(!limit||(d>0?next<=limit:next>=limit)))calAnchor=next;
  }else{
    const month=new Date(calendarDate().slice(0,7)+"-01T12:00:00Z"),[year,m]=today.split("-").map(Number);
    month.setUTCMonth(month.getUTCMonth()+d);
    const next=month.toISOString().slice(0,10);
    const distance=(month.getUTCFullYear()-year)*12+(month.getUTCMonth()+1-m);
    if(validDate(next)&&Math.abs(distance)<=120)calAnchor=next;
  }
  renderCal();
}
async function calDay(ds,queueScope=null){
  const calendarContext=queueScope?"":calendarActionContext();
  if(!queueScope&&!calendarContext)return;
  const queueDayIsCurrent=()=>currentSection==="queue"&&queueScope.date===ds
    &&queueEntryMatches(queueScope)&&queueEntryMatches(history.state?.omniQueue)
    &&!unresolvedQueueClient(queueClientState(queueScope.workspace))
    &&!needsWorkspaceSetup("composer");
  const stale=()=>toast("The queue date or draft changed. Reopen the day in Calendar and try again.");
  if(queueScope){
    if(!queueDayIsCurrent())return stale();
    if(askResolve||waitForDeviceAttachment())return;
    if(addPostBusy||savedComposerCaches.has(editId))
      return toast("Finish saving the current edit in Compose before starting a new post.");
  }
  const readDraft=()=>editId?preEditDraft:collectComposerDraft();
  const current=readDraft(),editing=editId,session=personalSyncScope();
  // Compare strings directly, not by serializing a potentially large file.
  const sameDraft=(before,after)=>before===after||!!before&&!!after
    &&Object.keys(before).length===Object.keys(after).length
    &&Object.keys(before).every(key=>before[key]===after[key]||
      (before[key]&&after[key]&&typeof before[key]==="object"&&typeof after[key]==="object"
        &&JSON.stringify(before[key])===JSON.stringify(after[key])));
  const hasDraft=draftHasContent({...current,workspace:""});
  const scope=queueScope?.workspace??document.getElementById("cal-workspace").value;
  const draftWorkspace=current?.workspace||"";
  const selectedWorkspace=scope==="personal"?"":scope;
  const freshWorkspace=!hasDraft&&(scope||queueScope)?selectedWorkspace:draftWorkspace;
  const authorized=ws=>!ws||["owner","admin","editor"].includes(workspaceRole(ws));
  const noAccess=()=>toast("You cannot create a post in this workspace. Choose Personal or a workspace where you can edit.");
  if((queueScope||!hasDraft)&&!authorized(freshWorkspace)||queueScope&&!authorized(selectedWorkspace))return noAccess();
  const readDestination=()=>!hasDraft&&freshWorkspace!==draftWorkspace
    ?(freshWorkspace?readWorkspaceDraft(freshWorkspace):store.get("sm-composer-draft-v2",null)):null;
  const savedDestination=readDestination();
  const targetDraft=savedDestination&&String(savedDestination.workspace||"")===freshWorkspace?savedDestination:null;
  const destination=hasDraft?current:targetDraft;
  const changing=!!destination&&destination.date!==ds;
  const scopeDiff=hasDraft&&!!scope&&selectedWorkspace!==draftWorkspace;
  const tz=destination?.tz||store.get("sm-tz","Asia/Karachi");
  const guard=()=>{
    if(!queueScope){
      if(calendarContext===calendarActionContext()&&session===personalSyncScope()&&editId===editing)return true;
      toast("Calendar changed. No draft date was changed.");return false;
    }
    if(!queueDayIsCurrent()||session!==personalSyncScope()||editId!==editing||addPostBusy||
      savedComposerCaches.has(editId)||!sameDraft(current,readDraft())||!sameDraft(savedDestination,readDestination())){
      stale();return false;
    }
    if(!authorized(freshWorkspace)||!authorized(selectedWorkspace)){noAccess();return false;}
    return !waitForDeviceAttachment();
  };
  /* Cycle 22 (590): use the destination draft's timezone when checking the date. */
  const past=ds<todayInTz(tz);
  if(editId&&(!(await askConfirm("Leave this edit? The queued post will not change.",{safeDefault:!!queueScope}))||!guard()))return;
  const destinationLabel=workspaces.find(w=>String(w.id)===freshWorkspace)?.name||(freshWorkspace?"workspace "+freshWorkspace:"Personal");
  const action=targetDraft?"Open your saved draft in "+destinationLabel+" and use "+ds+"? Its content will stay unchanged."
    :hasDraft?"Use "+ds+" for your current draft?":"Create a post for "+ds+"?";
  if((changing||past||scopeDiff)&&!(await askConfirm(action+
    (scopeDiff?" Your draft will stay in "+destinationLabel+".":"")+
    (past?" This date has passed. Marking the post ready makes it due immediately.":""),{safeDefault:true})))return;
  if(!guard())return;
  if(editId){
    if(queueScope){
      resetEditUI();
      if(!restoreStashOrClear(current,{persist:false})&&current)applyComposerDraft(current);
      fieldError("");
    }else{
      if(waitForDeviceAttachment())return;
      finishComposerCancel();
    }
  }
  openSection("composer");
  if(targetDraft)applyComposerDraft(targetDraft);
  else if(!hasDraft){
    if(queueScope&&freshWorkspace!==draftWorkspace){
      // A date and a new workspace do not imply the old account or assignee.
      applyComposerDraft({workspace:freshWorkspace,platform:current?.platform,tz});
    }else{
      renderComposerWorkspace();
      const workspaceSelect=document.getElementById("p-workspace");
      workspaceSelect.value=freshWorkspace;workspaceSelect.dataset.draftScope=workspaceSelect.value;
      paintComposerReview();
      window.__renderCross?.();
    }
  }
  const date=document.getElementById("p-date");
  date.value=ds;
  // Calendar picked an exact day. Keep its existing local default without invoking the interactive suggestion.
  const time=document.getElementById("p-time");
  if(!time.value)time.value=BEST[document.getElementById("p-platform").value]||"19:00";
  clearChangedComposerFieldError("p-date","p-time");
  paintTzHint();renderPreview();saveComposerDraft();
  if(queueScope)document.getElementById("p-text").focus();
  toast(ds+(hasDraft?" selected for your draft.":" selected for the new post."));
}
function openCalPost(id){
  const post=posts.find(p=>p.id===id);
  if(post)rememberCalendarReturn(post.date,id);
  editPost(id);
}
function openQueueDay(ds){
  rememberCalendarReturn(ds);
  selectedPosts.clear();
  clearQueueFilters(false);
  const workspace=document.getElementById("cal-workspace").value;
  openSection("queue",{queueScope:{date:ds,workspace,client:window.OmniAutomationsUI?.snapshotClientFilter?.()||null,
    platform:document.getElementById("cal-platform")?.value||"",status:document.getElementById("cal-status")?.value||""}});
  document.getElementById("q-day-scope").focus();
}
function clearQueueDate(){
  if(queueEntryPostId)openSection("queue",{mode:"replace"});
  else{queueDate="";queueEntryWorkspace=null;queueEntryClient=null;saveQueueEntry();renderPosts();}
  const input=document.getElementById("q-search");
  (input.getClientRects().length?input:document.querySelector("#s-queue .qfilter-btn")).focus();
}
let calBestTimes=false;
function ensureCalendarControls(){
  const wsSel=document.getElementById("cal-workspace");
  const calEl=document.getElementById("cal");
  if(!wsSel||!calEl)return;
  if(!document.getElementById("cal-platform")){
    const pf=document.createElement("select");
    pf.id="cal-platform";pf.setAttribute("aria-label","Filter calendar by platform");
    pf.innerHTML='<option value="">All platforms</option>'+PLATFORM_DEFS.map(p=>`<option value="${esc(p.name)}">${esc(p.name)}</option>`).join("");
    pf.addEventListener("change",()=>renderCal());
    wsSel.after(pf);
    const sf=document.createElement("select");
    sf.id="cal-status";sf.setAttribute("aria-label","Filter calendar by status");
    sf.innerHTML='<option value="">All statuses</option><option value="ready">Ready</option><option value="review">In review</option><option value="draft">Draft</option><option value="posted">Posted</option>';
    sf.addEventListener("change",()=>renderCal());
    pf.after(sf);
    const bt=document.createElement("button");
    bt.type="button";bt.id="cal-best-toggle";bt.className="ghost small cal-best-toggle";
    bt.setAttribute("aria-pressed",String(calBestTimes));
    bt.dataset.act="toggleCalBestTimes";bt.dataset.ev="click";
    bt.textContent="Best times";
    sf.after(bt);
    const ex=document.createElement("button");
    ex.type="button";ex.id="cal-export-ics";ex.className="ghost small";
    ex.dataset.act="exportCalendarICS";ex.dataset.ev="click";
    ex.textContent="Export .ics";
    bt.after(ex);
  }
  if(!document.getElementById("cal-summary")){
    const sum=document.createElement("div");
    sum.id="cal-summary";sum.className="cal-summary";sum.setAttribute("role","status");
    calEl.before(sum);
  }
  if(!document.getElementById("cal-unscheduled")){
    const tray=document.createElement("div");
    tray.id="cal-unscheduled";tray.className="cal-unscheduled";tray.hidden=true;
    calEl.after(tray);
  }
}
function toggleCalBestTimes(){
  calBestTimes=!calBestTimes;
  const btn=document.getElementById("cal-best-toggle");
  if(btn)btn.setAttribute("aria-pressed",String(calBestTimes));
  renderCal();
}
function clearCalFilters(){
  const pf=document.getElementById("cal-platform");if(pf)pf.value="";
  const sf=document.getElementById("cal-status");if(sf)sf.value="";
  if(plannerClientId(document.getElementById("cal-workspace")?.value))window.OmniAutomationsUI.setActiveCustomerId("");
  else renderCal();
}
function calBestHintFor(ds){
  if(!calBestTimes||ds<karachiDate())return null;
  const chosen=(document.getElementById("cal-platform")||{}).value||"Instagram";
  const def=PLATFORM_DEFS.find(p=>p.name===chosen)||PLATFORM_DEFS[0];
  if(!def||!def.best||isMessageOnly(def.name))return null;
  const dow=new Date(ds+"T12:00:00Z").getUTCDay();
  if(def.name.startsWith("LinkedIn ")&&![2,3,4].includes(dow))return null;
  const shortName=def.name.replace(" Profile","").replace(" Page","").replace(" (Twitter)","");
  const compactTime=String(def.bestLabel||def.best).replace(/^Tue–Thu,\s*/i,"");
  return {platform:def.name,time:def.best,label:shortName+" · "+compactTime};
}
async function calBestDay(ds,platform,time){
  await calDay(ds);
  if(currentSection!=="composer")return;
  if(platform&&PLATFORM_DEFS.some(p=>p.name===platform)){
    const sel=document.getElementById("p-platform");
    if(sel&&sel.value!==platform){sel.value=platform;renderAccountSelect();renderExtraVariants();updateCount();}
  }
  const timeEl=document.getElementById("p-time");
  if(timeEl&&time)timeEl.value=time;
  clearChangedComposerFieldError("p-date","p-time");
  paintTzHint();renderPreview();saveComposerDraft();
}
function icsEscape(v){
  return String(v||"").replace(/\\/g,"\\\\").replace(/\r\n|\r|\n/g,"\\n").replace(/;/g,"\\;").replace(/,/g,"\\,");
}
function icsUtcStamp(ms){
  return new Date(ms).toISOString().replace(/[-:]/g,"").replace(/\.\d{3}Z$/,"Z");
}
function exportCalendarICS(){
  const dated=posts.filter(p=>validDate(p.date)&&calVisible(p))
    .sort((a,b)=>(postDueMs(a)-postDueMs(b))||(a.id-b.id));
  if(!dated.length)return toast("No dated posts match the current Calendar filters.");
  const stamp=icsUtcStamp(Date.now());
  const lines=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//OmniSocial//Content Calendar//EN","CALSCALE:GREGORIAN","METHOD:PUBLISH"];
  for(const p of dated){
    const startMs=postDueMs(p);
    const caption=effectiveVariant(p);
    const status=STATUS_LABEL[p.status]||p.status||"Draft";
    const summary="["+p.platform+" · "+status+"] "+sliceChars(caption.replace(/\s+/g," ").trim(),72);
    const descParts=[caption];
    if(p.account)descParts.push("Account: "+p.account);
    if(p.comment)descParts.push("First comment: "+p.comment);
    descParts.push("Status: "+status);
    lines.push("BEGIN:VEVENT");
    lines.push("UID:omnisocial-post-"+numId(p.id)+"@omnisocial.local");
    lines.push("DTSTAMP:"+stamp);
    if(Number.isFinite(startMs)){
      lines.push("DTSTART:"+icsUtcStamp(startMs));
      lines.push("DTEND:"+icsUtcStamp(startMs+30*60*1000));
    }else{
      const ymd=p.date.replace(/-/g,"");
      lines.push("DTSTART;VALUE=DATE:"+ymd);
    }
    lines.push("SUMMARY:"+icsEscape(summary));
    lines.push("DESCRIPTION:"+icsEscape(descParts.join("\n")));
    lines.push("STATUS:"+(p.status==="posted"||p.status==="ready"?"CONFIRMED":"TENTATIVE"));
    lines.push("END:VEVENT");
  }
  lines.push("END:VCALENDAR");
  const blob=new Blob([lines.join("\r\n")+"\r\n"],{type:"text/calendar;charset=utf-8"});
  const url=URL.createObjectURL(blob),a=document.createElement("a");
  a.href=url;a.download="omnisocial-calendar.ics";document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1500);
  toast("Exported "+plural(dated.length,"post","posts")+" to omnisocial-calendar.ics.");
}
function scheduleCalDraftNextSlot(id){
  const p=posts.find(x=>x.id===id);
  if(!canDragCalendarPost(p)||p.date)return;
  if(!personalQueueWriteAllowed())return;
  if(!p.account||isPlaceholderHandle(p.account))return toast("Choose an account in Compose to find its next queue time.");
  const slot=nextConfiguredQueueTime(p.platform,p.account,"",p.timezone||store.get("sm-tz","Asia/Karachi"),id);
  if(!slot)return toast(NO_OPEN_QUEUE_SLOT);
  const {date,time}=slot;
  const oldDate=p.date||"",oldTime=p.time||"",oldHistory=p.history;
  p.history=[...(p.history||[])];
  p.date=date;p.time=time;
  addHistory(p,"Scheduled to next open slot: "+date+" "+time);
  const nextHistory=p.history;
  if(!store.set("sm-posts",posts)){p.date=oldDate;p.time=oldTime;p.history=oldHistory;renderCal();return;}
  renderCal();renderPosts();renderDash();
  toast("Scheduled for "+date+" at "+time+".",()=>{
    if(posts.find(x=>x.id===id)!==p||p.date!==date||p.history!==nextHistory)
      return toast("The post changed after scheduling. Open it to edit.");
    if(!personalQueueWriteAllowed({undo:true}))return;
    p.date=oldDate;p.time=oldTime;p.history=oldHistory;
    if(store.set("sm-posts",posts)){renderCal();renderPosts();renderDash();}
    else{p.date=date;p.time=time;p.history=nextHistory;}
  });
}
function renderCalMeta(visibleDates){
  const sumEl=document.getElementById("cal-summary");
  if(sumEl){
    const dateSet=new Set(visibleDates);
    const inView=posts.filter(p=>p.date&&dateSet.has(p.date)&&calVisible(p));
    const counts={ready:0,review:0,draft:0,posted:0};
    inView.forEach(p=>{if(Object.hasOwn(counts,p.status))counts[p.status]++;});
    const undatedCount=posts.filter(p=>!p.date&&calVisible(p)).length;
    const hasFilter=Boolean(plannerClientId(document.getElementById("cal-workspace")?.value)||(document.getElementById("cal-platform")||{}).value||(document.getElementById("cal-status")||{}).value);
    const parts=[
      `<strong>${plural(inView.length,"scheduled post","scheduled posts")}</strong>`,
      counts.ready?`<span class="cal-sum-pill cal-state-ready">${counts.ready} Ready</span>`:"",
      counts.review?`<span class="cal-sum-pill cal-state-review">${counts.review} In review</span>`:"",
      counts.draft?`<span class="cal-sum-pill cal-state-draft">${counts.draft} Draft</span>`:"",
      counts.posted?`<span class="cal-sum-pill cal-state-posted">${counts.posted} Posted</span>`:"",
      undatedCount?`<span class="meta-text">· ${plural(undatedCount,"undated draft","undated drafts")}</span>`:""
    ].filter(Boolean).join(" ");
    sumEl.innerHTML=`<span class="cal-sum-items">${parts}</span>${hasFilter?'<button type="button" class="plain cal-sum-clear" data-act="clearCalFilters" data-ev="click">Clear filters</button>':""}`;
  }
  const tray=document.getElementById("cal-unscheduled");
  if(tray){
    const undated=posts.filter(p=>!p.date&&calVisible(p)).slice(0,18);
    if(!undated.length){tray.hidden=true;tray.innerHTML="";return;}
    tray.hidden=false;
    tray.innerHTML=`<div class="cal-unsched-head"><div><strong>Undated drafts (${undated.length})</strong> <span class="meta-text">Drag onto any calendar date or click Next slot</span></div></div>
      <div class="cal-unsched-list">${undated.map(p=>{
        const caption=effectiveVariant(p),short=sliceChars(caption,56);
        const clr=pvInfo(p.platform)?.color||"#8b5cf6";
        const canMove=canDragCalendarPost(p);
        const st=STATUS_LABEL[p.status]||"Draft";
        return `<div class="cal-draft-chip cal-state-${esc(p.status||"draft")}" draggable="${canMove}" data-post-id="${numId(p.id)}" data-dyn="border-inline-start:3px solid ${esc(clr)}">
          <div class="cal-draft-main"><div class="cal-draft-cap">${esc(short)}${charCount(caption)>56?"…":""}</div><div class="cal-draft-meta">${esc(p.platform)} · ${esc(st)}</div></div>
          <div class="cal-draft-acts">${canMove?`<button type="button" class="ghost small" data-act="scheduleCalDraftNextSlot" data-ev="click" data-args='[${numId(p.id)}]'>Next slot</button>`:""}<button type="button" class="plain" data-act="openCalPost" data-ev="click" data-args='[${numId(p.id)}]'>Edit</button></div>
        </div>`;
      }).join("")}</div>`;
  }
}
function calVisible(p){
  const wf=(document.getElementById("cal-workspace")||{}).value||"";
  const pf=(document.getElementById("cal-platform")||{}).value||"";
  const sf=(document.getElementById("cal-status")||{}).value||"";
  return (!wf||(wf==="personal"?!p.workspace_id:String(p.workspace_id)===wf))
    &&(!pf||p.platform===pf)&&(!sf||p.status===sf)&&(!plannerClientId(wf)||plannerClientMatches(p));
}
const canDragCalendarPost=p=>!!p&&!p.workspace_id&&!p.server_id&&p.status!=="posted";
function calCell(ds,d,extra){
  const dayPosts=posts.filter(p=>p.date===ds&&calVisible(p)).sort((a,b)=>(postDueMs(a)-postDueMs(b))||(a.id-b.id)); /* Cycle 18 (491) + Cycle 19 (518) */
  const today=ds===karachiDate(); /* Cycle 23 (614) */
  const byStatus=Object.create(null);dayPosts.forEach(p=>{const status=STATUS_LABEL[p.status]||p.status;byStatus[status]=(byStatus[status]||0)+1;});
  const statusText=Object.entries(byStatus).map(([status,count])=>count+" "+status).join(", ");
  const populated=dayPosts.length>0,limit=calView==="week"?5:3,countLabel=plural(dayPosts.length,"post","posts");
  const chipKey=p=>JSON.stringify([p.platform,p.time||"09:00",searchFold(sliceChars(effectiveVariant(p),32))]);
  const groups=new Map();
  for(const post of dayPosts){
    const k=chipKey(post),group=groups.get(k)||[];
    group.push(post);groups.set(k,group);
  }
  const chip=p=>{
    const caption=effectiveVariant(p),short=sliceChars(caption,60),schedule=scheduleLabel(p);
    const status=STATUS_LABEL[p.status]||"Unknown status";
    const peers=groups.get(chipKey(p));
    const account=p.account?accountDisplayName(p.account):"No account";
    const repeated=peers.filter(other=>searchFold(accountDisplayName(other.account||"No account"))===searchFold(account)).length>1;
    const ref=repeated||charCount(account)>18?"#"+numId(p.id):"";
    const identity=peers.length>1?[ref,account].filter(Boolean).join(" · "):"";
    const mediaTag=Array.isArray(p.media_items)&&p.media_items.length>1?`<span class="cal-media-tag">${p.media_items.length} slides</span>`
      :/^data:video\//i.test(p.media||"")?'<span class="cal-media-tag">Vid</span>'
      :(p.media?'<span class="cal-media-tag">Img</span>':"");
    const chipColor=pvInfo(p.platform)?.color||"#8b5cf6";
    const stateCls="cal-state-"+esc(p.status||"draft");
    return `<button type="button" class="chip day-post ${stateCls}" draggable="${canDragCalendarPost(p)}" data-post-id="${numId(p.id)}" data-dyn="border-inline-start:3px solid ${esc(chipColor)}" title="${esc([status,schedule,identity].filter(Boolean).join(" · "))}" aria-label="Open ${esc(p.platform)} post: ${esc(short)} · ${esc(status)} · ${esc(schedule)}${identity?" · "+esc(identity):""}" data-act="openCalPost" data-ev="click" data-args='[${numId(p.id)}]'><span class="cal-caption">${esc(short)}${charCount(caption)>60?"…":""}</span><span class="cal-post-meta"><b class="cal-post-state">${esc(status)}</b> · ${esc(p.time||"09:00")} · <b class="cal-plat">${esc(p.platform)}</b>${mediaTag}</span>${identity?'<span class="cal-post-identity">'+esc(identity)+'</span>':""}</button>`;
  };

  const weekday=calView==="week"?new Date(ds+"T12:00:00Z").toLocaleDateString("en",{weekday:"long",timeZone:"UTC"}):"";
  const label=esc(ds+(today?", today":"")+", "+countLabel+(populated?", "+statusText:""));
  const hint=calBestHintFor(ds);
  return `<div class="day ${today?"today":""}${populated?" populated":""}" data-date="${ds}">
    <button type="button" class="daybtn" aria-label="${esc((weekday?weekday+" ":"")+(extra||d))}, ${label}. Create a post" data-act="calDay" data-ev="click" data-args='["${escArg(ds)}"]'>
      <span class="dnum">${weekday?`<span class="week-day-name">${esc(weekday)} </span>`:""}${esc(extra||d)}${today?'<span class="cal-today-text"> (today)</span>':""}</span>
      ${populated?`<span class="chip chip-count">${countLabel}</span>`:'<span class="addhint">+ Add post</span>'}</button>
    ${hint?`<button type="button" class="cal-best-hint" title="Schedule at best time (${esc(hint.time)})" data-act="calBestDay" data-ev="click" data-args='["${escArg(ds)}","${escArg(hint.platform)}","${escArg(hint.time)}"]'>★ ${esc(hint.label)}</button>`:""}
    ${populated&&calView==="month"?`<button type="button" class="month-summary" aria-label="${label}. View posts in queue" data-act="openQueueDay" data-ev="click" data-args='["${escArg(ds)}"]'>
      <span class="dnum">${esc(d)}</span><span class="month-count">${dayPosts.length.toLocaleString("en")}</span></button>`:""}
    ${dayPosts.slice(0,limit).map(chip).join("")}
    ${dayPosts.length>limit?`<button type="button" class="chip chip-count day-more" aria-label="View all ${dayPosts.length} posts on ${esc(ds)} in queue" data-act="openQueueDay" data-ev="click" data-args='["${escArg(ds)}"]'>+${dayPosts.length-limit} more</button>`:""}</div>`;
}
function renderCal(){
  ensureCalendarControls();
  const cal=document.getElementById("cal");cal.classList.toggle("week",calView==="week");cal.classList.toggle("month",calView==="month");
  // Cycle 7 (147): calendar bhi brand/team wise filter hota hai
  const wsSel=document.getElementById("cal-workspace");
  if(wsSel){const seen=new Map(workspaces.map(w=>[String(w.id),w.name]));posts.forEach(p=>{if(p.workspace_id&&!seen.has(String(p.workspace_id)))seen.set(String(p.workspace_id),p.workspace_name||("workspace "+p.workspace_id));});
    const cur=wsSel.value;
    wsSel.innerHTML='<option value="">All posts</option><option value="personal">Personal posts</option>'+[...seen].map(([v,l])=>`<option value="${esc(v)}">Team: ${esc(l)}</option>`).join("");
    wsSel.value=[...wsSel.options].some(o=>o.value===cur)?cur:"";}
  window.OmniAutomationsUI?.renderCalendarClientFilter?.();
  discardStaleCalendarReturn();
  const anchor=calendarDate();
  if(calView==="week"){
    // Civil dates follow Karachi's Today, not the browser's clock or DST.
    const weekday=new Date(anchor+"T12:00:00Z").getUTCDay();
    const monday=addDaysISO(anchor,-((weekday+6)%7))||anchor;
    const days=[...Array(7)].map((_,i)=>addDaysISO(monday,i)).filter(Boolean);
    const last=days[days.length-1],acrossYear=monday.slice(0,4)!==last.slice(0,4);
    const label=(day,year)=>new Date(day+"T12:00:00Z").toLocaleDateString("en",{
      day:"numeric",month:"long",timeZone:"UTC",...(year?{year:"numeric"}:{})
    });
    document.getElementById("cal-title").textContent=label(monday,acrossYear)+" to "+label(last,true)+
      ". Dates follow each post’s time zone. Today uses Karachi time.";
    cal.innerHTML=["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map(d=>`<div class="head">${d}</div>`).join("")+
      days.map(ds=>calCell(ds,+ds.slice(-2))).join("");
    renderCalMeta(days);
    wireCalDrag();return;
  }
  const now=new Date(anchor.slice(0,7)+"-01T12:00:00Z");
  const y=now.getUTCFullYear(),m=now.getUTCMonth(),last=new Date(now);
  last.setUTCMonth(m+1,0);
  document.getElementById("cal-title").textContent=now.toLocaleString("en",{month:"long",year:"numeric",timeZone:"UTC"})+". Dates follow each post’s time zone. Today uses Karachi time.";
  const first=(now.getUTCDay()+6)%7,days=last.getUTCDate();
  let html=["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map(d=>`<div class="head">${d}</div>`).join("");
  for(let i=0;i<first;i++)html+='<div class="day blank"></div>';
  const monthDates=[];
  for(let d=1;d<=days;d++){
    const ds=String(y).padStart(4,"0")+"-"+String(m+1).padStart(2,"0")+"-"+String(d).padStart(2,"0"); /* Cycle 28 (726) */
    monthDates.push(ds);
    html+=calCell(ds,d);
  }
  cal.innerHTML=html;
  renderCalMeta(monthDates);
  wireCalDrag();
}
let dragCalId=null;
function wireCalDrag(){
  document.querySelectorAll('#cal .chip[draggable="true"], #cal-unscheduled .cal-draft-chip[draggable="true"]').forEach(chip=>{
    chip.addEventListener("dragstart",e=>{dragCalId=+chip.dataset.postId;chip.classList.add("dragging");e.stopPropagation();
      try{e.dataTransfer.setData("text/plain",String(dragCalId));e.dataTransfer.effectAllowed="move";}catch(err){}});
    chip.addEventListener("dragend",()=>{dragCalId=null;chip.classList.remove("dragging");
      document.querySelectorAll("#cal .dragover").forEach(x=>x.classList.remove("dragover"));});
  });
  document.querySelectorAll("#cal .day[data-date]").forEach(day=>{
    day.addEventListener("dragover",e=>{if(dragCalId===null)return;e.preventDefault();day.classList.add("dragover");});
    day.addEventListener("dragleave",e=>{if(!day.contains(e.relatedTarget))day.classList.remove("dragover");});
    day.addEventListener("drop",async e=>{e.preventDefault();day.classList.remove("dragover"); /* Cycle 28 (730) */
      const id=dragCalId;dragCalId=null;if(id===null)return;
      const p=posts.find(x=>x.id===id),target=day.dataset.date;
      if(!canDragCalendarPost(p)||!validDate(target)||p.date===target)return; /* Cycle 10 (283): team/posted dates require explicit editing. */
      const oldDate=p.date||"",oldTime=p.time||"",oldStatus=p.status,context=calendarActionContext(),session=personalSyncScope();
      if(!context)return;
      const nextTime=oldTime||(!oldDate?(BEST[p.platform]||"19:00"):"");
      const issue=clockProblem({...p,date:target,time:nextTime});
      if(oldStatus==="ready"&&issue)return toast(issue);
      if(oldStatus==="ready"&&postDueMs({...p,date:target,time:nextTime})<=Date.now()
        &&!(await askConfirm("This time has passed. Moving this ready post to "+target+" ("+
          scheduleLabel({...p,date:target,time:nextTime})+") makes it due immediately. Change the date?",{safeDefault:true})))return; /* Cycle 28 (730) */
      if(context!==calendarActionContext()||session!==personalSyncScope())
        return toast("Calendar changed. No post was moved.");
      if(posts.find(x=>x.id===id)!==p||(p.date||"")!==oldDate||p.status!==oldStatus)return;
      if(!personalQueueWriteAllowed())return;
      const oldHistory=p.history;
      p.history=[...(p.history||[])];
      p.date=target; /* Cycle 24 (649): moving a date must not change readiness. */
      if(!oldDate&&nextTime)p.time=nextTime;
      addHistory(p,oldDate?"Scheduled date moved from "+oldDate+" to "+target:"Scheduled from undated drafts to "+target);
      const movedHistory=p.history;
      if(!store.set("sm-posts",posts)){p.date=oldDate;p.time=oldTime;p.history=oldHistory;renderCal();return;}
      renderCal();renderPosts();renderDash();
      toast((oldDate?"Date moved to ":"Scheduled for ")+target+". Status stays "+STATUS_LABEL[oldStatus]+".",()=>{
        if(posts.find(x=>x.id===id)!==p||p.date!==target||p.history!==movedHistory||p.status!==oldStatus)
          return toast("The post changed after the move. Open it to choose a date.");
        if(!personalQueueWriteAllowed({undo:true}))return;
        p.date=oldDate;p.time=oldTime;p.history=oldHistory;
        if(store.set("sm-posts",posts)){renderCal();renderPosts();renderDash();}
        else{p.date=target;p.time=nextTime;p.history=movedHistory;}
      });});
  });
}
function saveNote(i,el){const prev=el.dataset.prev??notes[i]??"";
  /* Cycle 16 (439): lamba note reload par chup chaap nahi kat-ta */
  if(charCount(el.value)>500) /* Cycle 18 (490) */{el.value=prev;return toast("Use 500 characters or fewer. The note was not saved.");}
  if(hasBadChars(el.value)){el.value=prev;return toast("Remove hidden control characters. The note was not saved.");} /* Cycle 36 (878) */
  const account=PLATFORMS[i];
  const scope=personalBrowserMutationScope();
  if(!scope||scope!==shownAccountNotesScope)
    return toast("The browser session changed. Your note was not saved. Copy it before reloading.");
  // Note keys in existing browser data are list positions, not account IDs.
  // Confirm that both the row order and full note map are the ones we loaded.
  try{
    if(storageRecoveryPending||unreadableStorage.has("sm-notes")||localStorage.getItem("sm-save-marker")!==null)
      return toast("Saved account notes are unavailable. Your note was not saved. Copy it before reloading.");
    if(currentSection!=="accounts"||!el.isConnected||!account||el.dataset.accountNote!==connKey(basePlatform(account.name),account.user)
      ||localStorage.getItem("sm-accounts-list")!==browserAccountListBase
      ||localStorage.getItem("sm-notes")!==browserAccountNotesBase)
      return toast("Social accounts or their notes changed. Your note was not saved. Copy it, then reload this page.");
  }catch{return toast("Could not read saved account notes. Your note was not saved. Copy it before reloading.");}
  const updated=Object.assign(Object.create(null),notes,{[i]:el.value});
  if(store.set("sm-notes",updated)){notes=updated;el.dataset.prev=el.value;toast("Note saved.");}
}
function profileMatchesHandle(platform,handle,url){
  const rules={
    "Instagram":[["instagram.com","www.instagram.com"],false],
    "X (Twitter)":[["x.com","www.x.com","twitter.com","www.twitter.com"],false],
    "TikTok":[["tiktok.com","www.tiktok.com"],true],
    "Threads":[["threads.net","www.threads.net","threads.com","www.threads.com"],true]
  };
  if(!Object.hasOwn(rules,platform))return true;
  try{
    const u=new URL(url),[hosts,atPrefix]=rules[platform];
    const path=u.pathname.split("/").filter(Boolean);
    const identity=path.length===1?decodeURIComponent(path[0]):"";
    return u.protocol==="https:"&&!u.username&&!u.password&&!u.port&&hosts.includes(u.hostname)
      &&!!identity&&identity.startsWith("@")===atPrefix&&sameAccount(identity,handle);
  }catch(e){return false;}
}
function profileUrl(p){
  // Open link asal profile par jaye, warna link hi na dikhe.
  const existing=safeUrl(p.url);
  const generic=["https://www.linkedin.com/","https://www.facebook.com/","https://www.youtube.com/",
    "https://www.tiktok.com/","https://x.com/","https://www.threads.net/","https://www.facebook.com/groups/",
    "https://www.pinterest.com/","https://www.snapchat.com/","https://business.whatsapp.com/",
    "https://telegram.org/","https://discord.com/","https://www.reddit.com/","https://business.google.com/",
    "https://bsky.app/","https://mastodon.social/","https://www.tumblr.com/"];
  if(existing&&!generic.includes(existing)&&profileMatchesHandle(basePlatform(p.name),p.user,existing))return existing;
  const plat=basePlatform(p.name);
  let h=String(p.user||"").trim().replace(/^@+/,"").replace(/^u\//i,""); /* Cycle 21 (558) */
  if(!h||isPlaceholderHandle(p.user)||/\s/.test(h))return "";
  h=h.replace(/\/+$/,"");
  const enc=encodeURIComponent(h);
  if(plat==="Mastodon"&&h.includes("@")){const parts=h.split("@");
    if(parts.length!==2)return "";
    const [u,inst]=parts;
    /* Cycle 21 (567): instance sirf asal hostname hai, path wala
       handle doosri jagah ka link nahi banata */
    if(!/^[A-Za-z0-9._-]+$/.test(u)||!/^[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)+$/.test(inst))return "";
    return "https://"+inst+"/@"+encodeURIComponent(u);}
  const map={"Instagram":"https://www.instagram.com/"+enc+"/",
    "Instagram Standalone":"https://www.instagram.com/"+enc+"/",
    "TikTok":"https://www.tiktok.com/@"+enc,
    "TikTok Business":"https://www.tiktok.com/@"+enc,
    "X (Twitter)":"https://x.com/"+enc,
    "Threads":"https://www.threads.net/@"+enc,
    "YouTube":"https://www.youtube.com/@"+enc,
    "Pinterest":"https://www.pinterest.com/"+enc+"/",
    "Reddit":"https://www.reddit.com/user/"+enc,
    "Telegram Channel":"https://t.me/"+enc,
    "Snapchat":"https://www.snapchat.com/add/"+enc,
    "Farcaster":"https://warpcast.com/"+enc,
    "Dribbble":"https://dribbble.com/"+enc,
    "Twitch":"https://www.twitch.tv/"+enc,
    "Kick":"https://kick.com/"+enc,
    "VK":"https://vk.com/"+enc,
    "Tumblr":/^[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?$/.test(h)?"https://"+enc+".tumblr.com":"", /* Cycle 37 (914): underscore/dot wala subdomain asal nahi banta */
    "Bluesky":(/^[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)+$/.test(h)
      ?"https://bsky.app/profile/"+enc
      :/^[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?$/.test(h)?"https://bsky.app/profile/"+enc+".bsky.social":"")};
  return map[plat]||"";
}
window.profileUrl=profileUrl;
window.exactProfileUrl=profileUrl;
function savedOutreachAccounts(){
  return [...new Map(PLATFORMS.filter(x=>x.user&&!isPlaceholderHandle(x.user))
    .map(x=>[searchFold(x.user).replace(/^@+/,""),x.user])).values()];
}
function fillOutreachFrom(){
  const el=document.getElementById("o-from");if(!el)return;
  const cur=el.value,users=savedOutreachAccounts();
  el.innerHTML='<option value="">'+(users.length?"Choose an account":"No saved accounts")+'</option>'
    +users.map(u=>`<option value="${esc(u)}">${esc(u)}</option>`).join("");
  el.value=users.includes(cur)?cur:"";
  document.getElementById("o-open-accounts").hidden=users.length>0;
}
function refreshAccountDropdowns(){
  renderAccountSelect();fillOutreachFrom();window.__renderCross?.();
  if(window.__renderInboxAccount)window.__renderInboxAccount(true);
  if(window.__renderAnalyticsAccount)window.__renderAnalyticsAccount(true);
}
let exactAccountSearch=null;
function isUnconnectedStarterAccount(account){
  return STARTER_ACCOUNTS.some(starter=>starter.name===account.name&&sameAccount(starter.user,account.user))
    &&accountConnectionStatus(basePlatform(account.name),account.user)!=="connected";
}
window.isUnconnectedStarterAccount=isUnconnectedStarterAccount;
// Generated names already include the handle. Render the exact handle once, without
// changing the stored name used for sync or dropping a custom display name.
function accountRowName(name,handle){
  const platform=basePlatform(name);
  return name===platform+" — "+String(handle).replace(/^@+/,"")?platform:name;
}
// Search shorthand maps to the existing platform; stored identities and provider slugs stay unchanged.
const matchesAccountPlatformAlias=(platform,query)=>(platform==="Google Business Profile"&&(query==="gbp"||query==="gmb"))||(platform==="WordPress"&&query==="wp")||(platform==="Dev.to"&&(query==="devto"||query==="forem"))||(platform==="Farcaster"&&(query==="warpcast"||query==="wrapcast"))||(platform==="VK"&&query==="vkontakte");
function revealSavedAccount(){
  exactAccountSearch=null;
  for(const id of accountDirectoryControls)document.getElementById(id).value="";
  renderAccounts();
}
function renderAccounts(){
  shownAccountNotesScope=personalBrowserMutationScope();
  const starterNote=document.getElementById("account-sample-note");
  if(starterNote)starterNote.hidden=!!backend.token||!PLATFORMS.some(isUnconnectedStarterAccount);
  const q=searchFold(((document.getElementById("acc-search")||{}).value||"").trim()); /* Cycle 26 (682) */
  const grp=(document.getElementById("acc-group")||{}).value||"";
  const connF=(document.getElementById("acc-conn")||{}).value||"";
  const groups={video:["Instagram","Instagram Standalone","YouTube","TikTok","TikTok Business","Snapchat","Twitch","Kick"],text:["LinkedIn Profile","LinkedIn Page","X (Twitter)","Threads","Reddit","Bluesky","Mastodon","Tumblr","Pinterest","Facebook Page","Facebook Group","Google Business Profile","WordPress","Dev.to","Hashnode","Listmonk","Lemmy","Medium","Nostr","Farcaster","Dribbble","Whop","VK","MeWe","Moltbook"],chat:["WhatsApp Business","Telegram Channel","Discord","Slack"]};
  if(exactAccountSearch&&q!==searchFold(exactAccountSearch.user))exactAccountSearch=null;
  const available=PLATFORMS.map((p,i)=>({p,i})).filter(({p})=>!backend.token||!isUnconnectedStarterAccount(p));
  // Server channels have no local list index. Never route them through local note or delete handlers.
  if(backend.token)for(const c of connections){
    if(!c.handle||available.some(({p})=>basePlatform(p.name)===c.platform&&sameAccount(p.user,c.handle)))continue;
    available.push({p:{name:c.platform,user:c.handle},i:null});
  }
  const rows=available.filter(({p,i})=>
    (!exactAccountSearch||(p.name===exactAccountSearch.name&&sameAccount(p.user,exactAccountSearch.user)))
    &&(!q||matchesAccountPlatformAlias(basePlatform(p.name),q)||searchFold(p.name) /* Cycle 32 (811) */.includes(q) /* Cycle 26 (682) */||searchFold(p.user) /* Cycle 32 (811) */.includes(q) /* Cycle 26 (682) */||searchFold(accountDisplayName(p.user)).includes(q)||searchFold(String(notes[i]||"")) /* Cycle 32 (811) */.includes(q) /* Cycle 26 (682) */)
    &&(!grp||(groups[grp]||[]).includes(basePlatform(p.name)))
    &&matchesConnectionFilter(connF,accountConnectionStatus(basePlatform(p.name),p.user)));
  setCount("acc-count",rows.length+" / "+available.length+" accounts");
  if(!available.length){document.getElementById("accounts-list").innerHTML=
    '<div class="empty"><b>No accounts yet.</b> Use Add account above to get started.</div>';
    renderNavCounts();return;}
  const accStatusLabel=CONNECTION_LABEL;
  document.getElementById("accounts-list").innerHTML=rows.length?rows.map(({p,i})=>{
    const st=accountConnectionStatus(basePlatform(p.name),p.user);
    const platform=basePlatform(p.name),handle=p.user;
    const liveConn=backend.token?connFor(platform,handle):null;
    const healthBadges=(liveConn?.publishing_queue?.paused?' <span class="badge ready">Publishing paused</span>':"")
      +(liveConn?.expiry_state==="expiring_soon"?' <span class="badge due">Token expiring</span>':"");
    const access=`<button type="button" class="ghost small" aria-label="Connection details for ${esc(platform)} ${esc(handle)}"
      data-connection-platform="${esc(platform)}" data-connection-handle="${esc(handle)}">Connection details</button>`;
    if(i===null){
      const identity=String(handle||"").trim();
      const deterministic=["Instagram","TikTok","X (Twitter)","Threads"].includes(platform)
        &&/^@?[a-z0-9._]{1,64}$/i.test(identity)&&/[a-z]/i.test(identity);
      const proposed=deterministic&&isVerifiedWorkspaceConnection(liveConn)?profileUrl(p):"";
      const nativeProfile=proposed&&profileMatchesHandle(platform,handle,proposed)
        ?`<a class="ghost small" aria-label="Open ${esc(platform)} ${esc(handle)} profile" href="${esc(proposed)}" target="_blank" rel="noopener noreferrer">Open profile</a>`:"";
      return `<div class="item"><div class="main"><div class="title">${esc(accountRowName(p.name,p.user))} <span class="meta-text">${esc(accountDisplayName(p.user))}</span>
      <span class="badge ${st==="connected"?"posted":"draft"}">${esc(accStatusLabel[st]||"Not connected")}</span>${healthBadges}</div>
      <div class="desc">Workspace account</div></div><div class="acts acts-center">${access}${nativeProfile}</div></div>`;
    }
    return `
   <div class="item"><div class="main">
     <div class="title">${esc(accountRowName(p.name,p.user))} <span class="meta-text">${esc(accountDisplayName(p.user))}</span>${isUnconnectedStarterAccount(p)?' <span class="meta-text">· Sample account</span>':""} <span class="badge ${st==="connected"?"posted":st==="reconnect_needed"?"due":"draft"}">${accStatusLabel[st]||esc(st)}</span>${healthBadges}</div>
     <input aria-label="${esc(p.name)} note" placeholder="Add a note" value="${esc(notes[i]||"")}" class="note-input" data-account-note="${esc(connKey(platform,handle))}"
       data-act="saveNote" data-ev="change" data-args='[${i},"$this"]' data-act2="rememberPrev" data-ev2="focus" data-args2='["$this"]'>
   </div>
   <div class="acts acts-center">${access}<button type="button" class="ghost small" data-edit-account="${i}">Edit</button><button type="button" class="ghost small danger-text" data-delete-account="${i}">Delete</button>${profileUrl(p)?`<a class="ghost small" aria-label="Open ${esc(p.name)} profile" href="${esc(profileUrl(p))}" target="_blank" rel="noopener noreferrer">Open</a>`:""}</div></div>`;}).join(""):
   '<div class="empty"><b>No matching accounts</b> Try a different search.</div>';
  renderNavCounts();
}
document.getElementById("accounts-list").addEventListener("click",e=>{
  const button=e.target.closest("button[data-connection-platform]");
  if(button)openConnectionDetails(button.dataset.connectionPlatform,button.dataset.connectionHandle);
});
document.getElementById("conn-all").addEventListener("click",()=>{
  document.getElementById("conn-search").value="";
  document.getElementById("conn-filter").value="";
  openSection("connect");
});
let connections=[],myRole="",workspaceId=null,teamMembers=[],workspaces=[],auditLog=[],sessionUserId=null;
let teamOwnerInfo=null;
const currentTeamOwner=()=>teamOwnerInfo?.workspace===workspaceId&&teamOwnerInfo?.token===backend.token?teamOwnerInfo:null;
const onlyWorkspaceOwner=()=>workspaceRole(workspaceId)==="owner"&&currentTeamOwner()?.count===1;
let loadSeq={connections:0,team:0,queue:0,merge:0}; /* Cycle 12 (338): purana jawab naye ko nahi dabata */
// Cycle 11 (321): record mein code nahi, saaf Reply language likha ata hai
const AUDIT_LABEL={
  "whatsapp.note_added":"Internal note added","whatsapp.note_removed":"Internal note removed",
  "publishing.paused":"Publishing paused","publishing.resumed":"Publishing resumed","workspace.created":"Workspace created","workspace.renamed":"Workspace renamed","team.left":"Member left", /* Cycle 33 (823) */"team.invited":"Invitation created","team.invite_canceled":"Invitation canceled","team.joined":"Member joined","team.role_changed":"Role changed","team.removed":"Member removed","connection.started":"Connection started","connection.connected":"Account connected","connection.disconnected":"Account disconnected","connection.expired":"Token expired","connection.reconnect_needed":"Reconnect required","connection.refreshed":"Token refreshed","connection.refresh_failed":"Token could not be refreshed","connection.unverified":"Connection not confirmed","post.approved":"Post approved","post.changes_requested":"Changes requested","post.shared":"Share link created","post.share_approve":"Client approved","post.share_changes":"Client requested changes","post.share_comment":"Client commented"};
/* Cycle 13 (358): '@handle' aur 'handle' aik hi account hai */
const normHandle=h=>String(h||"").trim().replace(/^@+/,"").normalize("NFC").toLowerCase(); /* Cycle 25 (663) */ /* Cycle 21 (558) */
const connFor=(platform,handle)=>connections.find(c=>c.platform===platform&&normHandle(c.handle)===normHandle(handle));
function connectRows(){
  const rows=PLATFORMS.filter(p=>!backend.token||!isUnconnectedStarterAccount(p)).map(p=>({platform:basePlatform(p.name),handle:p.user,label:p.name}));
  connections.forEach(c=>{
    if(!rows.some(r=>r.platform===c.platform&&normHandle(r.handle)===normHandle(c.handle)))
      rows.push({platform:c.platform,handle:c.handle,label:c.platform});
  });
  if(!backend.token)Object.entries(connected).forEach(([key,marked])=>{
    if(!marked)return;
    const at=key.indexOf("|"),platform=key.slice(0,at),handle=key.slice(at+1);
    if(!cleanConnectionScope({platform,handle})||(isManualConnection(platform)&&platform!=="Reddit")||
       rows.some(r=>connKey(r.platform,r.handle)===key))return;
    rows.push({platform,handle,label:platform,orphanMark:true});
  });
  return rows;
}
const CONNECTION_LABEL={connected:"Connected",local_mark:"Marked locally",manual:"Manual only",
  reconnect_needed:"Reconnect required",pending:"Pending verification",disabled:"Disabled",disconnected:"Not connected"};
const CONNECTION_FACT={
  connected:"Provider confirmed this exact account. Publishing, messages, comments and analytics each need their own access.",
  local_mark:"Marked in this browser. This is not a verified connection.",
  manual:"Prepare a draft here, then post it on the platform yourself.",
  reconnect_needed:"Reconnect to restore provider access. Saved drafts and records are still available.",
  pending:"Provider confirmation is still missing. This account cannot publish through OmniSocial.",
  disabled:"This connection is disabled. An owner or admin can enable it under Direct Connect.",
  disconnected:"No verified connection. You can still plan and record metrics manually."
};
function connectionCapabilityNotes(status,platform,policy){
  const verified=status==="connected";
  const needsConnection=verified?"Check provider permissions":"Connection not verified";
  const publishing=policy?.paused?"Paused":platform==="WhatsApp Business"?"Messaging only; no feed publishing":
    status==="manual"?"Post manually":verified?"Check delivery on the exact post":"Plan here; post manually";
  const instagram=["Instagram","Instagram Standalone"].includes(platform);
  const dms=platform==="WhatsApp Business"?"Separate WhatsApp setup":instagram||platform==="Facebook Page"
    ?`${needsConnection}. <a href="#inbox">Open Inbox</a>`:"No connected reader";
  const comments=platform==="YouTube"?'Public video lookup. <a href="#comments">Open Comments</a>':instagram
    ?`${needsConnection}. <a href="#comments">Open Comments</a>`:"No connected reader";
  return `<dl class="connection-capabilities">
    <div><dt>Publishing</dt><dd>${esc(publishing)}</dd></div>
    <div><dt>Direct messages</dt><dd>${dms}</dd></div>
    <div><dt>Comments</dt><dd>${comments}</dd></div>
    <div><dt>Analytics</dt><dd>Provider access is checked separately. <a href="#analytics">Open Analytics</a></dd></div>
  </dl>`;
}
const connectionProvider=platform=>{
  const method=PLATFORM_DEFS.find(p=>p.name===platform)?.mcp||"";
  return method.includes("Direct")?"direct":method.includes("OAuth2")||method.includes("Web3")||method.includes("Claim")?"oauth2":method.includes("BulkPublish")?"bulkpublish":method.includes("Upload-Post")?"upload-post":"manual";
};
const isManualConnection=platform=>connectionProvider(platform)==="manual";
function serverConnectionStatus(row){
  if(!backend.token||!workspaceId||row?.workspace_id!==workspaceId)return "disconnected";
  if(isManualConnection(row.platform)||row.provider==="manual")return "manual";
  if(!["connected","pending","reconnect_needed"].includes(row.status))return "disconnected";
  if(row.disabled)return "disabled";
  return row.status==="connected"&&row.expiry_state==="expired"?"reconnect_needed":row.status;
}
function isVerifiedWorkspaceConnection(row){return serverConnectionStatus(row)==="connected";}
const accountConnectionStatus=(platform,handle)=>isManualConnection(platform)?"manual":
  backend.token?serverConnectionStatus(connFor(platform,handle)):isMarkedLocally(platform,handle)?"local_mark":"disconnected";
const connStatus=row=>accountConnectionStatus(row.platform,row.handle);
const matchesConnectionFilter=(filter,status)=>!filter||filter===status;
function channelScope(){
  return JSON.stringify(["sm-channel-preferences",backend.token?backend.url:"local",backend.token?backend.email:"",workspaceId]);
}
function channelPreferences(){
  let value;
  try{value=JSON.parse(sessionStorage.getItem(channelScope()));}catch{}
  return {
    role:["agency","brand","creator"].includes(value?.role)?value.role:"creator",
    topic:typeof value?.topic==="string"?sliceChars(value.topic,64):"",
    channels:new Set(Array.isArray(value?.channels)?value.channels:[])
  };
}
const channelForm=document.getElementById("channel-form");
let loadedChannelScope="";
function loadChannelForm(profile){
  const scope=channelScope();
  if(scope===loadedChannelScope)return;
  loadedChannelScope=scope;
  channelForm.elements.namedItem("role").value=profile.role;
  channelForm.elements.namedItem("topic").value=profile.topic;
  document.getElementById("channel-options").replaceChildren(...PLATFORM_DEFS.map(({name})=>{
    const label=document.createElement("label"),input=document.createElement("input");
    input.type="checkbox";input.name="channel";input.value=name;input.checked=profile.channels.has(name);
    label.append(input,name);
    return label;
  }));
  document.getElementById("profile-feedback").textContent="Optional · Saved in this tab only";
}
channelForm.addEventListener("submit",event=>{
  event.preventDefault();
  if(loadedChannelScope!==channelScope()){renderConnect();return;}
  const data=new FormData(channelForm);
  const feedback=document.getElementById("profile-feedback");
  try{
    sessionStorage.setItem(channelScope(),JSON.stringify({
      role:data.get("role"),topic:sliceChars(data.get("topic").trim(),64),channels:data.getAll("channel")
    }));
  }catch{feedback.textContent="Browser storage is unavailable. Preferences were not saved.";return;}
  renderConnect();
  feedback.textContent="Saved for this tab. Preferred channels appear first within each status.";
});
let connectionCheck=null;
function canResumeEntry(){
  return !!backend.token&&!!workspaceId&&connectionCheck?.seq===loadSeq.connections&&
    connectionCheck.workspace===workspaceId&&connections.some(isVerifiedWorkspaceConnection);
}
function renderConnect(){
  refreshWorkspaceEntry();
  const profile=channelPreferences();
  loadChannelForm(profile);
  const canManage=!backend.token||workspaceManager(workspaceId);
  const scope=activeConnectionScope();
  const add=document.querySelector('#s-connect [data-act="addAccountConnect"]');
  if(add){
    add.hidden=!canManage;
    add.textContent=backend.token?"Connect account":"Mark local account";
    add.className=backend.token&&!connections.some(isVerifiedWorkspaceConnection)?"btn":"ghost small";
  }
  document.querySelector('#s-connect [data-act="openSettings"]').hidden=!!backend.token;
  const next=document.getElementById("connection-next");
  next.hidden=!!scope||!canResumeEntry();
  next.lastElementChild.hidden=!canManage;
  const target=entryTarget(),destination=entryLabel(target);
  document.getElementById("entry-continue").textContent=destination?"Continue to "+destination:"Open overview";
  const allRows=connectRows();
  document.getElementById("s-connect").toggleAttribute("data-entry-empty",!!target&&!!backend.token&&!scope&&!allRows.length);
  const done=allRows.filter(r=>connStatus(r)===(backend.token?"connected":"local_mark")).length;
  const need=allRows.filter(r=>connStatus(r)==="reconnect_needed").length;
  document.getElementById("connect-summary").textContent=
    (backend.token?"Connections are marked Connected only after the provider confirms them. ":"An account saved on this device is not connected. Sign in to verify and save a connection. ")+
    done+" / "+allRows.length+(backend.token?" accounts connected.":" accounts marked locally.")+(need?" "+need+" need fresh authorization.":"")+(connections.some(c=>c.expiry_state==="expiring_soon"&&!isManualConnection(c.platform))?" Some connection tokens expire within seven days.":"")
    +(!canManage?" View only. A workspace admin or owner manages connections.":"")
    +(window._lastPublish?" Last publish: "+window._lastPublish+".":"");
  const label=CONNECTION_LABEL;
  const title=document.getElementById("connections-title");
  title.textContent=scope?"Connection details":"Connections";
  title.parentElement.querySelector(".sub").textContent=scope
    ?scope.platform+" · "+accountDisplayName(scope.handle)
    :target&&backend.token?(next.hidden?
      (canManage?"Connect a channel to continue to ":"Ask an owner or admin to connect a channel before opening ")+destination+".":
      "Your workspace has a confirmed channel. You can open "+destination+" or invite teammates later."):
      connectionScope?"This detail belongs to a different workspace or sign-in. Showing current connections.":"Manage provider access for each account. Never enter a social account password here.";
  document.getElementById("conn-all").hidden=!scope;
  document.getElementById("conn-toolbar").hidden=!!scope;
  document.getElementById("connect-context").hidden=!!scope&&!!backend.token;
  document.getElementById("channel-profile").hidden=!!scope;
  document.getElementById("connect-summary").hidden=!!scope;
  document.getElementById("connect-context-label").hidden=!!scope;
  document.getElementById("s-connect").toggleAttribute("data-account-scope",!!scope);
  const q=searchFold((document.getElementById("conn-search")?.value||"").trim()); /* Cycle 26 (682) */
  const f=document.getElementById("conn-filter")?.value||"";
  const rank={connected:0,local_mark:1,reconnect_needed:2,pending:3,disabled:4,disconnected:5,manual:6};
  const rows=allRows
    .filter(r=>{if(scope)return connectionScopeKey(r)===connectionScopeKey(scope);
      const c=connFor(r.platform,r.handle);const info=PLATFORM_DEFS.find(x=>x.name===r.platform)||{};
      return (!q||matchesAccountPlatformAlias(r.platform,q)||searchFold([r.platform,r.handle,r.label,connStatus(r),label[connStatus(r)]||"",c?c.provider:"",info.hint||"",info.mcp||""].join(" ")) /* Cycle 32 (811) */.includes(q) /* Cycle 26 (682) */) /* Cycle 18 (492) */
      &&matchesConnectionFilter(f,connStatus(r));})
    .slice().sort((a,b)=>rank[connStatus(a)]-rank[connStatus(b)]||
      Number(profile.channels.has(b.platform))-Number(profile.channels.has(a.platform))||
      a.platform.localeCompare(b.platform)||a.handle.localeCompare(b.handle));
  const cc=document.getElementById("conn-count");if(cc)cc.textContent=rows.length+" / "+allRows.length+" accounts";
  const groupLabel=label;
  let lastGroup=null;
  document.getElementById("connect-list").innerHTML=rows.length?rows.map(r=>{
    const st=connStatus(r),c=connFor(r.platform,r.handle);
    const info=PLATFORM_DEFS.find(x=>x.name===r.platform)||{};
    const args='["'+escArg(r.platform)+'","'+escArg(r.handle)+'","$this"]';
    const exactArgs=args.slice(0,-1)+',true]';
    const action=(name,label,actionArgs=args)=>`<button type="button" class="plain" data-act="${name}" data-ev="click" data-args='${actionArgs}'>${label}</button>`;
    const needsReconnect=st==="pending"||st==="reconnect_needed"||
      (st==="connected"&&(c?.pending_reconnect||["expiring_soon","expired"].includes(c?.expiry_state)));
    // Keep old provider records removable without presenting manual routes as active.
    const oldProvider=st==="manual"&&backend.token&&c&&c.provider!=="manual"&&c.status!=="disconnected";
    const oldLocalMark=st==="manual"&&!backend.token&&r.platform==="Reddit"&&isMarkedLocally(r.platform,r.handle);
    const shownProvider=st==="manual"?null:c;
    const acts=!canManage?"":st==="manual"?(oldProvider?action("disconnectPlatform","Disconnect old connection"):
      oldLocalMark?action("disconnectPlatform","Remove old local mark"):""):st==="disabled"?action("disconnectPlatform","Disconnect"):st==="local_mark"
      ? action("disconnectPlatform","Remove local mark")
      : needsReconnect
        ? action("connectPlatform",st==="pending"?"Finish verification":"Reconnect",exactArgs)+action("disconnectPlatform","Disconnect")
        : st==="connected"
          ? action("disconnectPlatform","Disconnect")
          : action("connectPlatform",backend.token?"Connect account":"Mark locally",scope?exactArgs:args);
    const policy=st==="connected"&&backend.token&&c.workspace_id===workspaceId&&
      typeof c.publishing_queue?.paused==="boolean"&&Number.isSafeInteger(c.publishing_queue.revision)
      ?c.publishing_queue:null;
    const publishing=policy&&canManage
      ?`<button type="button" class="plain" data-publishing-id="${serverId(c.id)}" data-revision="${policy.revision}"
        aria-label="${policy.paused?"Resume":"Pause"} publishing for ${esc(r.platform)} ${esc(r.handle)}">${policy.paused?"Resume":"Pause"} publishing</button>`:"";
    const refreshBtn=st==="connected"&&backend.token&&canManage&&c?.refresh_supported
      ?`<button type="button" class="plain" data-refresh-connection-id="${serverId(c.id)}"
        aria-label="Refresh token for ${esc(r.platform)} ${esc(r.handle)}">Refresh token</button>`:"";
    const whatsappLink=r.platform==="WhatsApp Business"
      ?`<button type="button" class="plain" data-act="openSection" data-ev="click" data-args='["whatsapp"]'>Open WhatsApp</button>`:"";
    const head=!scope&&st!==lastGroup?`<div class="conn-group">${groupLabel[st]||esc(st)}</div>`:"";lastGroup=st;
    return head+`<div class="item"><div class="main">
     <div class="title">${esc(accountRowName(r.label,r.handle))} <span class="meta-text">${esc(accountDisplayName(r.handle))}</span> <span class="badge ${st==="connected"?"posted":st==="reconnect_needed"?"due":"draft"}">${label[st]||esc(st)}</span>${shownProvider?.pending_reconnect?' <span class="badge ready">Reconnect unfinished; the previous connection is still active</span>':""}${shownProvider?.expiry_state==="expiring_soon"?' <span class="badge due">Token expiring</span>':""}</div>
     <p class="meta-text connection-fact">${esc(CONNECTION_FACT[st]||CONNECTION_FACT.disconnected)}${r.orphanMark?" Not saved as an account for drafts.":""}${oldProvider?" An old provider record remains, but it cannot publish here.":""}</p>
     ${policy?.paused?'<p class="meta-text connection-fact">OmniSocial publishing is paused. The account stays connected.</p>':
       shownProvider?.publishing_pause_retained?'<p class="meta-text connection-fact">Publishing stays paused. Reconnect through BulkPublish to resume.</p>':""}
     ${scope?connectionCapabilityNotes(st,r.platform,policy):""}
     <div class="desc">${esc(info.hint||"")} — MCP: ${esc(info.mcp||"")}${shownProvider?.connected_at?" — connected: "+esc(String(shownProvider.connected_at).slice(0,10)):""}${shownProvider?.token_expires_at?" — token expires: "+esc(String(shownProvider.token_expires_at).slice(0,10)):""}</div>
   </div><div class="acts acts-center">${whatsappLink}${refreshBtn}${publishing}${acts}</div></div>`;}).join("")
    :scope?'<div class="empty"><b>This account is not in this connection list.</b> Return to Accounts or view all connections.</div>'
    :!allRows.length?'<div class="empty"><b>No connections yet.</b> '+(canManage?"Choose a platform and enter your handle.":"Ask an admin or owner to connect a channel.")+'</div>':'<div class="empty"><b>No matching accounts.</b> Change the search or select All statuses.</div>';
  renderNavCounts();renderBestTimes();window.OmniChannelConnect?.onConnectRendered?.();
}
document.getElementById("connect-list").addEventListener("click",event=>{
  const refreshBtn=event.target.closest("button[data-refresh-connection-id]");
  if(refreshBtn){
    withBusy(refreshBtn,async()=>{
      const id=serverId(refreshBtn.dataset.refreshConnectionId),scope=personalSyncScope(),ws=workspaceId;
      const active=()=>backend.token&&scope===personalSyncScope()&&ws===workspaceId&&currentSection==="connect";
      try{
        const res=await beFetch("/api/connections/"+id+"/refresh",{method:"POST",body:"{}"});
        if(!active())return;
        toast(res?.refreshed?"Token refreshed successfully.":localizeServerError(res?.note||res?.error||"Token refresh did not complete."));
      }catch(e){
        if(!active())return;
        toast(e.message||"Could not refresh the token. Try reconnecting this account.");
      }
      await loadConnections();
    });
    return;
  }
  const btn=event.target.closest("button[data-publishing-id]");
  if(!btn)return;
  withBusy(btn,async()=>{
    const id=serverId(btn.dataset.publishingId),scope=personalSyncScope(),ws=workspaceId;
    const c=connections.find(item=>item.id===id&&item.workspace_id===ws);
    const policy=c?.publishing_queue;
    const active=()=>backend.token&&scope===personalSyncScope()&&ws===workspaceId&&currentSection==="connect";
    const current=()=>active()&&btn.isConnected&&connections.includes(c)&&workspaceManager(ws)&&
      c?.status==="connected"&&typeof policy?.paused==="boolean"&&policy.revision===Number(btn.dataset.revision);
    if(!current())return toast("Refresh Connections before changing publishing.");
    const paused=!policy.paused,verb=paused?"Pause":"Resume";
    const why=paused
      ?"OmniSocial will hold new submissions here and matching Personal posts. It cannot recall requests already handed off or stop posts scheduled elsewhere."
      :"Only future slots can run. Missed posts stay in Queue until you choose a future time in Edit.";
    if(!await askConfirm(verb+" publishing for "+c.platform+" "+c.handle+"? "+why,
      {safeDefault:true,okLabel:verb+" publishing"}))return;
    if(!current())return toast("The connection changed. Check it again.");
    try{
      const response=await beFetch("/api/connections/"+id+"/publishing",{method:"POST",
        body:JSON.stringify({workspace_id:ws,revision:policy.revision,paused})});
      if(!active())return;
      const saved=response.connection;
      if(saved?.id!==id||saved.workspace_id!==ws||saved.platform!==c.platform||saved.handle!==c.handle||
        saved.publishing_queue?.paused!==paused||saved.publishing_queue.revision!==policy.revision+1)throw new Error();
      toast(paused?"Publishing paused for "+c.handle+".":"Pause lifted for "+c.handle+". Missed posts remain on hold.");
    }catch(e){
      if(!active())return;
      toast(e.status===409?"The queue changed. Review the latest setting.":e.status===403?
        "Only an owner or admin can change publishing.":"Publishing change unconfirmed. Check Connections before trying again.");
    }
    await loadConnections();
    if(active())document.querySelector('#connect-list [data-publishing-id="'+id+'"]')?.focus({preventScroll:true});
  });
});
async function loadConnections(){
  const seq=++loadSeq.connections;
  if(!backend.token){entryConnectionLookup=null;connections=[];renderConnect();renderAccountSelect();window.OmniChannelConnect?.onConnectionsLoaded?.();return;}
  const lookup={state:"pending",scope:personalSyncScope(),seq,workspace:workspaceId};
  entryConnectionLookup=lookup;
  if(document.getElementById("s-entry").classList.contains("active"))paintEntry(currentSection);
  document.getElementById("connection-next").hidden=true;
  if(currentSection==="connect"&&entryTarget()){
    document.querySelector("#s-connect .pagehead .sub").textContent="Checking workspace access for "+entryLabel(entryTarget())+"…";
    document.getElementById("connect-summary").textContent="";
    document.getElementById("conn-toolbar").hidden=true;
    document.querySelector('#s-connect [data-act="openSettings"]').hidden=true;
  }
  document.getElementById("connect-list").innerHTML=skeletonRows();
  try{
    if(!workspaceId)await loadWorkspaces();
    if(seq!==loadSeq.connections)return;
    const askedWs=workspaceId;
    const d=await beFetch("/api/connections"+(askedWs?"?workspace_id="+askedWs:""));
    /* Cycle 13 (356): jawab anay tak workspace badal gaya ho to
       purana jawab naye workspace par nahi lagta */
    if(seq!==loadSeq.connections||workspaceId!==askedWs)return;
    if(askedWs&&d.workspace_id!=null&&askedWs!==d.workspace_id)throw new Error("The workspace changed. Check its connections again.");
    connections=d.connections||[];myRole=d.role||myRole;workspaceId=d.workspace_id||workspaceId;
    connectionCheck={seq,workspace:workspaceId};
    if(entryConnectionLookup===lookup)entryConnectionLookup=null;
  }catch(e){if(seq!==loadSeq.connections)return;
    if(entryConnectionLookup===lookup&&lookup.scope===personalSyncScope()){
      entryConnectionLookup={...lookup,state:"failed",status:e.status,workspace:workspaceId};
    }
    renderConnect();
    if(currentSection==="connect"&&entryTarget()){
      document.querySelector("#s-connect .pagehead .sub").textContent="Check your workspace access again to continue to "+entryLabel(entryTarget())+".";
      document.getElementById("connect-summary").textContent="";
      document.getElementById("conn-toolbar").hidden=true;
    }
    document.getElementById("connect-list").innerHTML=errorRow("Could not load connections.",e.message,"loadConnections");
    return;}
  renderConnect();renderAccountSelect();window.OmniChannelConnect?.onConnectionsLoaded?.();
  // Inbox capture can open before its workspace account read completes.
  // Keep the form and selected receiving account intact; update only its picker.
  if(document.getElementById("s-inbox").classList.contains("active")&&
    inboxView()==="capture"&&!manualInboxBlock())renderInboxAccountSelect(true);
  if(currentSection==="accounts")renderAccounts();
}
function connectionSetupContext(){
  const session=personalSyncScope(),epoch=authEpoch,ws=workspaceId,visit=routeVisit;
  const detail=connectionScopeKey(activeConnectionScope());
  return {ws,current:()=>session===personalSyncScope()&&epoch===authEpoch&&
    ws===workspaceId&&visit===routeVisit&&detail===connectionScopeKey(activeConnectionScope())&&
    (!backend.token||workspaceManager(ws))};
}
function restartConnectionSetup(){
  toast("The setup context changed. Start again from Connections.");
}
async function addAccountConnect(btn){
  if(askResolve)return;
  const context=connectionSetupContext();
  if(backend.token&&!workspaceManager(workspaceId))return toast("Only an admin or owner can manage workspace connections.");
  const priorities=channelPreferences().channels;
  const choices=PLATFORM_DEFS.map(p=>p.name).sort((a,b)=>Number(priorities.has(b))-Number(priorities.has(a)));
  const platInput=await askChoice("Choose a platform","",choices);
  if(platInput===null)return;
  if(!context.current())return restartConnectionSetup();
  const plat=resolvePlatform(platInput);
  if(!plat)return toast("Choose a platform from the list.");
  if(isManualConnection(plat))return toast(plat+" supports manual publishing only.");
  const handleInput=await askPrompt(plat+": enter your account handle","");
  if(handleInput===null)return;
  if(!context.current())return restartConnectionSetup();
  const handle=handleInput.trim();
  if(!handle)return toast("Enter a handle.");
  await connectPlatform(plat,handle,btn,true);
}
async function connectPlatform(name,presetHandle,btn,useExactHandle=false){
  if(askResolve)return;
  const context=connectionSetupContext();
  if(backend.token&&!workspaceManager(workspaceId))return toast("Only an admin or owner can manage workspace connections.");
  const provider=connectionProvider(name);
  if(provider==="direct"){window.OmniChannelConnect?.openDirectDialog?.(name,isPlaceholderHandle(presetHandle)?"":presetHandle,btn);return;}
  if(provider==="manual")return toast(name+" is manual only. Prepare the post here and publish it yourself.");
  const handleInput=useExactHandle?presetHandle:await askPrompt(name+": enter the account handle, e.g. @example",isPlaceholderHandle(presetHandle)?"":(presetHandle||""));
  if(handleInput===null)return;
  if(!context.current())return restartConnectionSetup();
  const handle=normHandle40(handleInput.trim());
  if(!handle)return toast("Enter a handle so OmniSocial can identify the account.");
  if(charCount(handle)>120)return toast("Use 120 characters or fewer for the handle.");
  if(/:\/\//.test(handle)||/\.(com|net|org|io|social)\//i.test(handle)||badHandleShape(handle)||/^@+$/.test(handle)||invisibleHandle(handle))return toast("Enter a handle such as @example, not a full profile URL.");
  if(btn)btn.disabled=true;
  try{
    if(!backend.token){
      if(await askConfirm("Mark "+handle+" on "+name+" in this browser? This does not verify or connect the account.")){
        if(!context.current())return restartConnectionSetup();
        const key=connKey(name,handle),prev=connected[key];connected[key]=true;
        if(!store.set("sm-connected",connected)){connected[key]=prev;renderConnect();return;}
        renderConnect();renderAccountSelect();toast(handle+" was marked locally. This does not connect the account.");
      }
      return;
    }
    const matches=row=>!!row&&row.workspace_id===context.ws&&row.platform===name&&
      row.provider===provider&&connKey(row.platform,row.handle)===connKey(name,handle);
    const start=await beFetch("/api/connections/start",{method:"POST",body:JSON.stringify({platform:name,handle,provider,workspace_id:context.ws})});
    if(!context.current())return restartConnectionSetup();
    if(!matches(start)||!serverId(start.connection_id)||typeof start.state!=="string"||!start.state.trim())
      throw new Error("Connection setup did not match this account.");
    let setupUrl="";
    try {
      if(start.connect_url){
        const url=new URL(start.connect_url);
        if(url.protocol==="https:"&&!url.username&&!url.password)setupUrl=url.href;
      }
    } catch {}
    if(!setupUrl){
      await loadConnections();
      if(!context.current())return;
      toast("No secure provider setup link is available. Ask your workspace admin to check the server’s provider settings.");
      return;
    }
    if(!(await askConfirm(name+" "+handle+": open the provider setup in a new tab and approve this exact account. Return here to verify the connection.",{href:setupUrl,okLabel:"Verify connection"}))){
      if(!context.current())return;
      toast("Connection was not verified. An existing connection stays active.");
      await loadConnections();return;
    }
    if(!context.current())return restartConnectionSetup();
    const response=await beFetch("/api/connections/complete",{method:"POST",body:JSON.stringify({connection_id:start.connection_id,state:start.state})});
    if(!context.current())return;
    const saved=response?.connection;
    const confirmed=matches(saved)&&saved.id===start.connection_id&&saved.status==="connected"&&saved.pending_reconnect!==true;
    await loadConnections();
    if(!context.current())return;
    toast(confirmed?handle+" is connected. The provider confirmed it.":
      "Connection not confirmed. Check the account status in Connections before trying again.");
  }catch(e){
    if(!context.current())return;
    const providerName=provider==="bulkpublish"?"BulkPublish":"Upload-Post";
    toast(e.status===409?"Could not confirm the connection for "+handle+" on "+name+". Connect that exact account in "+providerName+", then verify it again."
      :"Could not confirm the connection. Check your server connection and try again.");
    await loadConnections();
  }finally{if(btn)btn.disabled=false;}
}
async function disconnectPlatform(name,handle,btn){
  const onlyLocal=!backend.token,session=personalSyncScope(),epoch=authEpoch,ws=workspaceId;
  const detail=connectionScopeKey(activeConnectionScope()),key=connKey(name,handle);
  const c=onlyLocal?null:connFor(name,handle),id=serverId(c?.id);
  if(!onlyLocal&&!workspaceManager(ws))return toast("Only an admin or owner can manage workspace connections.");
  // Cycle 13 (357): a missing connection is not a successful removal.
  if(!onlyLocal&&(!id||c.workspace_id!==ws))
    return toast("The server did not return this connection. Refresh Connections and try again.");
  const active=()=>session===personalSyncScope()&&epoch===authEpoch&&ws===workspaceId;
  const unchangedRow=row=>row.id===id&&row.workspace_id===ws&&
    ["provider","platform","handle","status","updated_at","connected_at","last_checked_at","last_refreshed_at",
      "token_expires_at","pending_reconnect","has_token","refresh_supported"].every(field=>row[field]===c[field])&&
    row.publishing_queue?.revision===c.publishing_queue?.revision&&row.publishing_pause_retained===c.publishing_pause_retained;
  const stillCurrent=()=>active()&&currentSection==="connect"&&detail===connectionScopeKey(activeConnectionScope())&&
    (!btn||btn.isConnected)&&(onlyLocal?!!connected[key]:workspaceManager(ws)&&connFor(name,handle)===c);
  if(askResolve||!stillCurrent())return;
  return withBusy(btn,async()=>{
    // Cycle 14 (386): confirm the same captured row once, never re-resolve a different row after the dialog.
    if(!(await askConfirm(onlyLocal?"Remove the local mark for "+handle+"? This does not change any provider account.":
      "Disconnect "+handle+" on "+name+"? Only this account is affected; its stored connection token will be removed.",
      {safeDefault:true,okLabel:onlyLocal?"Remove local mark":"Disconnect"})))return;
    if(!stillCurrent())return toast("The account or session changed. Nothing was disconnected.");
    if(onlyLocal){
      const previous=connected[key];connected[key]=false;
      if(!store.set("sm-connected",connected)){connected[key]=previous;renderConnect();return;}
      await loadConnections();
      if(active())toast(handle+" is no longer marked locally.");
      return;
    }
    try{
      // Reads begun before this DELETE cannot repaint the connection.
      loadSeq.connections++;
      const receipt=await beFetch("/api/connections/"+id,{method:"DELETE"});
      if(!active())return;
      const saved=receipt.connection;
      if(receipt.ok!==true||saved?.id!==id||saved.workspace_id!==ws||saved.platform!==c.platform||
        saved.provider!==c.provider||saved.handle!==c.handle||saved.status!=="disconnected"||
        saved.has_token===true||saved.refresh_supported===true||saved.pending_reconnect===true)throw new Error();
      // Also retire reads started while the DELETE was in flight.
      loadSeq.connections++;
      if(connections.some(unchangedRow)){
        const confirmed={...saved,...(c.publishing_queue?.paused||c.publishing_pause_retained
          ?{publishing_pause_retained:true}:{})};
        connections=connections.map(row=>unchangedRow(row)?confirmed:row);
        renderConnect();renderAccountSelect();
        if(currentSection==="accounts")renderAccounts();
      }
      await loadConnections();
      if(active())toast(handle+" was disconnected.");
    }catch(e){
      if(!active())return;
      await loadConnections();
      if(active())toast(e.status===403?"Could not disconnect "+handle+". Ask a workspace owner or admin to manage this connection.":
        "Could not confirm disconnect for "+handle+". Check Connections before trying again.");
    }
  });
}
/* ---- WhatsApp tool (whatsapp-tool folder): alag chalta hai, yahan sirf haal aur raasta ---- */
const WA_DEFAULT_URL="http://localhost:4000";
const WA_LOCAL_HOSTS=["localhost","127.0.0.1"];
function cleanWaUrl(v){
  try{const u=new URL(String(v||"").trim());
    if(!/^https?:$/.test(u.protocol)||u.username||u.password||u.href.includes("?")||u.href.includes("#"))return "";
    if(u.protocol==="http:"&&!["localhost","127.0.0.1"].includes(u.hostname))return "";
    return u.origin+u.pathname.replace(/\/+$/,"");}catch(e){return "";}
}
function waUrl(){return cleanWaUrl(store.get("sm-whatsapp-url",""))||WA_DEFAULT_URL;}
function paintWaStatus(text,facts,state="unavailable"){
  const panel=document.querySelector(".wa-setup");
  if(panel){
    panel.dataset.waState=state;
    panel.querySelector('[data-act="saveWhatsAppUrl"]').disabled=state==="checking";
    panel.querySelector('[data-act="checkWhatsApp"]').disabled=state==="checking"||state==="unsaved";
  }
  const action=document.getElementById("wa-open");
  const location=document.getElementById(state==="reachable"?"wa-ready-action":"wa-manual-action");
  if(action){
    action.hidden=state==="unsaved";
    if(location&&action.parentElement!==location)location.append(action);
  }
  const st=document.getElementById("wa-status"),box=document.getElementById("wa-facts");
  if(st)st.textContent=text;
  if(box)box.innerHTML=(facts||[]).length?`<dl class="facts">${facts.map(([k,v])=>`<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join("")}</dl>`:"";
}
let waCheckSeq=0;
const waUrlField=document.getElementById("wa-url");
function waServiceAddressEdited(){
  const raw=waUrlField.value.trim();
  return (raw?cleanWaUrl(raw):WA_DEFAULT_URL)!==waUrl();
}
function paintWaServiceAddressEdit(){
  const state=document.querySelector(".wa-setup").dataset.waState;
  if(waServiceAddressEdited()){
    if(state!=="unsaved"){
      waCheckSeq++;
      paintWaStatus("Service URL changed. Choose Save and check to test this address.",null,"unsaved");
    }
  }else if(state==="unsaved"){
    paintWaStatus("Saved service URL restored. Choose Check again to test it.",null,"unchecked");
  }
}
waUrlField.addEventListener("input",paintWaServiceAddressEdit);
waUrlField.addEventListener("change",paintWaServiceAddressEdit);
async function checkWhatsApp(){
  if(waServiceAddressEdited()){paintWaServiceAddressEdit();return;}
  const base=waUrl(),seq=++waCheckSeq;
  const open=document.getElementById("wa-open");
  if(open){open.href=base+"/";open.textContent=WA_LOCAL_HOSTS.includes(new URL(base).hostname)?"Open local dashboard":"Open dashboard";}
  paintWaStatus("Checking…",null,"checking");
  const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),5000);
  try{
    const r=await fetch(base+"/ready",{signal:ctl.signal,cache:"no-store"});
    const d=await r.json().catch(()=>null);
    if(seq!==waCheckSeq)return;
    if(waServiceAddressEdited()){paintWaServiceAddressEdit();return;}
    if(d?.service!=="whatsapp-automation-tool-api"||!["live","stub"].includes(d.mode)||!["ready","not_ready"].includes(d.status)){
      paintWaStatus("The address did not return a WhatsApp readiness response. Check the service base URL and try again.");
      return;
    }
    if(!r.ok||d.status!=="ready"){
      paintWaStatus("WhatsApp service is not ready. Check the service and database, then try again.");
      return;
    }
    const live=d.mode==="live",checks=d.checks||{};
    const warnings=Array.isArray(d.configWarnings)?d.configWarnings.filter(w=>typeof w==="string").slice(0,3):[];
    paintWaStatus(
      live?"Service is ready. Meta Cloud API settings are present; the number and message delivery are not verified.":"Service is ready in test mode. No live WhatsApp messages are sent.",
      [["Mode",live?"Cloud API configured":"Test mode"],
       ["Database",({ok:"OK",memory:"In-memory only; restarting clears data",error:"Error"})[checks.database]||"Unknown"],
       ["AI assistant",({fixture:"Sample replies only",live:"Live assistant configured",off:"Off"})[checks.aiMode]||"Unknown"],
       ["Store",checks.storeBackend==="fixture"?"Sample products only":(["http","shopify","woocommerce","live"].includes(checks.storeBackend)?"Store configured; availability not checked":"Unknown")],
       ["Reply approval","Check the reply approval settings in the companion dashboard."]].concat(warnings.map(w=>["Service warning",w.slice(0,200)])),"reachable");
  }catch(e){
    if(seq!==waCheckSeq)return;
    if(waServiceAddressEdited()){paintWaServiceAddressEdit();return;}
    paintWaStatus("Service unavailable ("+base+"). Check the address and make sure the service is running, then try again.");
  }finally{clearTimeout(timer);}
}
function saveWhatsAppUrl(){
  const el=document.getElementById("wa-url"),raw=el.value.trim(),clean=cleanWaUrl(raw);
  if(raw&&!clean){el.focus();return toast("Use an HTTPS base URL or local HTTP (localhost or 127.0.0.1), without a login, query or fragment.");}
  if(!store.set("sm-whatsapp-url",clean))return;
  el.value=clean||WA_DEFAULT_URL;
  toast(clean?"Service URL saved.":"Default service URL restored.");
  return checkWhatsApp();
}
function renderWhatsApp(){
  const base=waUrl();
  const el=document.getElementById("wa-url");
  if(el&&document.activeElement!==el&&document.querySelector(".wa-setup")?.dataset.waState!=="unsaved")el.value=base;
  const open=document.getElementById("wa-open");
  if(open){open.href=base+"/";open.textContent=WA_LOCAL_HOSTS.includes(new URL(base).hostname)?"Open local dashboard":"Open dashboard";}
}
/* ---- Employees: browser mein, backend ke baghair ---- */
let employeeEditingId=null, employeeFromComposer=false, empOpener=null, empSavedClose=false;
{const empDlg=document.getElementById("emp-dialog");if(empDlg){
  empDlg.addEventListener("click",e=>{if(e.target===empDlg)empDlg.close();});
  empDlg.addEventListener("close",()=>{const back=empSavedClose?null:empOpener;empOpener=null;empSavedClose=false;if(back&&back.isConnected)back.focus({preventScroll:true});});
}}
function employeeFormError(message="",field){
  const err=document.getElementById("emp-error");
  err.textContent=message;err.hidden=!message;
  for(const input of document.querySelectorAll("#emp-form input")){input.removeAttribute("aria-invalid");input.removeAttribute("aria-describedby");}
  if(field){field.setAttribute("aria-invalid","true");field.setAttribute("aria-describedby","emp-error");field.focus();}
}
function showEmployeeForm(employee=null,fromComposer=false){
  const dialog=document.getElementById("emp-dialog");
  if(dialog.open)return;
  empOpener=document.activeElement instanceof HTMLElement?document.activeElement:null;
  empSavedClose=false;
  employeeEditingId=employee?.id??null;
  employeeFromComposer=fromComposer;
  for(const key of ["name","job","email","phone","role"]){
    const input=document.getElementById("emp-"+key);
    input.value=employee?.[key]??(key==="role"?"editor":"");
  }
  document.getElementById("emp-form-title").textContent=employee?"Edit local assignee":"Add local assignee";
  employeeFormError();
  dialog.showModal();
}
function toggleEmployeeForm(force){
  const dialog=document.getElementById("emp-dialog");
  if(force===false){if(dialog.open)dialog.close();return;}
  showEmployeeForm();
}
function openEmployeeFromComposer(){if(!composerAssigneeScope())showEmployeeForm(null,true);}
function addEmployee(){
  const nameEl=document.getElementById("emp-name"),jobEl=document.getElementById("emp-job");
  const emailEl=document.getElementById("emp-email"),phoneEl=document.getElementById("emp-phone");
  const name=nameEl.value.trim().replace(/\s+/g," "),job=jobEl.value.trim().replace(/\s+/g," ");
  const email=emailEl.value.trim(),phoneRaw=phoneEl.value.trim(),phone=cleanPhone(phoneRaw);
  const role=document.getElementById("emp-role").value;
  if(!name)return employeeFormError("Enter the assignee’s name.",nameEl);
  if(charCount(name)>80)return employeeFormError("Use no more than 80 characters for the name.",nameEl);
  if(charCount(job)>80)return employeeFormError("Use no more than 80 characters for the job title.",jobEl);
  if(email&&(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||charCount(email)>120))return employeeFormError("Enter a valid email address or leave it blank.",emailEl);
  if(phoneRaw&&(!phone||phone.startsWith("0")))return employeeFormError("Enter a number with its country code, or leave it blank.",phoneEl);
  const existing=employees.find(e=>e.id===employeeEditingId);
  if(employeeEditingId&&!existing)return employeeFormError("This local assignee is no longer on the list.");
  if(!existing&&employees.length>=EMP_LIMIT)return employeeFormError("The local assignee list is full.");
  const others=employees.filter(e=>e.id!==employeeEditingId);
  if(others.some(e=>e.name.toLowerCase()===name.toLowerCase()))return employeeFormError("A local assignee already has this name.",nameEl);
  if(email&&others.some(e=>e.email.toLowerCase()===email.toLowerCase()))return employeeFormError("This email is already used by a local assignee.",emailEl);
  const person={id:existing?.id??uid(),name,job,email,phone,role:Object.hasOwn(EMP_ROLES,role)?role:"editor",added:existing?.added??karachiDate()};
  const next=existing?employees.map(e=>e.id===person.id?person:e):[...employees,person];
  if(!store.set("sm-employees",next))return employeeFormError("Could not save these details. Try again.");
  employees=next;
  const assign=employeeFromComposer;
  empSavedClose=true;
  document.getElementById("emp-dialog").close();
  renderEmployees();
  if(assign){
    const select=document.getElementById("p-assignee");
    select.value=String(person.id);saveComposerDraft();select.focus();
  }else if(existing){
    renderPosts();
    document.querySelector(`[data-employee-id="${person.id}"] [data-act="editEmployee"]`)?.focus();
  }else document.getElementById("emp-open").focus();
  toast(assign?"Local assignee added to this post. No invitation was sent.":existing?"Local assignee updated in this browser.":"Local assignee added in this browser. No invitation was sent.");
}
async function removeEmployee(id){
  const e=employees.find(x=>x.id===+id);if(!e)return;
  const scope=personalBrowserMutationScope();
  if(!scope)return toast("Reload Team or review browser ownership in Settings before removing the assignee.");
  const sessionChanged=undo=>toast("The browser session changed. "+(undo?"Undo was not applied.":"Nothing was removed.")+" Reload Team.");
  const keys=["sm-employees","sm-assign"];
  const conflict=undo=>toast("Local assignees or assignments changed. "+
    (undo?"Undo was not applied. ":"Nothing was removed. ")+"Reload Team and review the latest list.");
  const storageMatches=(undo=false)=>{
    try{
      const saved=readBackupBaseline(keys);
      if(JSON.stringify(sanitizeEmployees(JSON.parse(saved.get(keys[0])??"[]")))===JSON.stringify(employees)&&
        JSON.stringify(JSON.parse(saved.get(keys[1])??"{}"))===JSON.stringify(assignees))return true;
      conflict(undo);
    }catch(error){storageError(error);}
    return false;
  };
  if(!storageMatches())return;
  const prevEmp=employees,prevAssign={...assignees},assignmentBefore=JSON.stringify(prevAssign);
  const unassigned=Object.entries(prevAssign).filter(([,value])=>+value===e.id);
  if(!(await askConfirm("Remove "+e.name+" from this device? "+
    (unassigned.length?plural(unassigned.length,"post","posts")+" will be unassigned. ":"No posts will change. ")+
    "Workspace access will not change.",{safeDefault:true,okLabel:"Remove assignee"})))return;
  if(scope!==personalBrowserMutationScope())return sessionChanged(false);
  if(currentSection!=="team"||employees!==prevEmp||JSON.stringify(assignees)!==assignmentBefore)return conflict(false);
  if(!storageMatches())return;
  const nextEmp=employees.filter(x=>x.id!==e.id),nextAssign={...assignees};
  for(const [key] of unassigned)delete nextAssign[key];
  if(!persistRows([[keys[0],nextEmp],[keys[1],nextAssign]]))return;
  employees=nextEmp;assignees=nextAssign;
  const assignmentAfter=JSON.stringify(nextAssign);
  renderEmployees();renderPosts();
  document.getElementById("emp-open").focus({preventScroll:true});
  toast(e.name+" was removed from this device.",()=>{
    if(scope!==personalBrowserMutationScope())return sessionChanged(true);
    if(employees!==nextEmp||JSON.stringify(assignees)!==assignmentAfter)return conflict(true);
    if(!storageMatches(true)||!persistRows([[keys[0],prevEmp],[keys[1],prevAssign]]))return;
    employees=prevEmp;assignees=prevAssign;renderEmployees();renderPosts();
    if(currentSection==="team")document.querySelector(`[data-employee-id="${e.id}"] [data-act="editEmployee"]`)?.focus();
    toast(e.name+" and their post assignments were restored.");
  });
}
function editEmployee(id){
  const employee=employees.find(e=>e.id===+id);
  if(employee)showEmployeeForm(employee);
}
function sendToEmployee(id){
  const p=posts.find(x=>x.id===+id);if(!p)return toast("This post no longer exists.");
  const e=localAssignee(p);
  if(!e)return toast("Choose a local assignee before opening a WhatsApp draft.");
  if(!e.phone)return toast(e.name+" does not have a WhatsApp number. Add one in Team.");
  const cap=effectiveVariant(p),short=charCount(cap)>600?sliceChars(cap,600)+"...":cap;
  const text=["Hi "+e.name+", this post has been assigned to you.","",
    p.platform+(p.account?" "+p.account:"")+" — "+(p.date||"no date")+(p.time?" "+p.time:""),"",short,
    ...(safeUrl(p.media)?["","Media: "+safeUrl(p.media)]:[])].join("\n");
  window.open("https://wa.me/"+e.phone+"?text="+encodeURIComponent(text),"_blank","noopener");
  toast("WhatsApp draft opened. No message was sent.");
}
function filterByEmployee(id){
  clearQueueFilters(false);
  openSection("queue");
  const sel=document.getElementById("q-assignee");if(sel){sel.value=String(id);setQueueAssignee();}
}
function renderEmployees(){
  /* Hati hui posts ke assign kiye hue ishaaray saaf */
  const live=new Set(posts.map(p=>String(p.id)));
  const stale=Object.keys(assignees).filter(k=>!live.has(k));
  if(stale.length){stale.forEach(k=>delete assignees[k]);store.set("sm-assign",assignees);}
  const counts={};
  posts.forEach(p=>{const e=localAssignee(p);if(!e)return;const c=counts[e.id]||(counts[e.id]={open:0,done:0});if(p.status==="posted")c.done++;else c.open++;});
  const list=document.getElementById("emp-list");
  if(list){
    list.innerHTML=employees.length?employees.map(e=>{const c=counts[e.id]||{open:0,done:0};return `<div class="item employee-copy" lang="en" data-employee-id="${e.id}"><div class="main">
      <div class="title"><bdi>${esc(e.name)}</bdi>${e.job?` <bdi class="meta-text">${esc(e.job)}</bdi>`:""}</div>
      <div class="desc">Local role: ${esc(EMP_ROLES[e.role])}</div>
      <div class="desc">${e.email?`<bdi>${esc(e.email)}</bdi> · `:""}${e.phone?`<bdi>${esc(e.phone)}</bdi> · `:""}${c.open} open, ${c.done} posted</div></div>
      <div class="acts acts-center">
        <button type="button" class="plain" data-act="filterByEmployee" data-ev="click" data-args='[${e.id}]'>View posts</button>
        <button type="button" class="plain" data-act="editEmployee" data-ev="click" data-args='[${e.id}]'>Edit</button>
        <button type="button" class="plain danger-text" data-act="removeEmployee" data-ev="click" data-args='[${e.id}]'>Remove</button>
      </div></div>`;}).join("")
      :'<div class="empty employee-copy" lang="en"><b>No local assignees yet.</b> Add someone to assign work in Personal Compose.</div>';
  }
  const title=document.getElementById("emp-title");if(title)title.textContent="Local assignees"+(employees.length?" ("+employees.length+")":"");
  renderComposerAssignee();
  renderAssigneeFilter(document.getElementById("q-workspace").value||"");
  const nav=document.getElementById("nav-team");
  if(nav&&!backend.token)nav.textContent=employees.length?employees.length+" local":"";
}
// A workspace selector change is immediate; its confirmed roster is not.
let teamInviteRoster=null,teamInviteFormSession="",teamInviteFormWorkspace=null;
const teamInviteDrafts=new Map();
const teamInviteSession=()=>JSON.stringify([authEpoch,personalSyncScope()]);
function currentTeamRoster(){
  const loaded=teamInviteRoster;
  return loaded&&Number(workspaceId)===loaded.workspace&&teamInviteSession()===loaded.session?loaded:null;
}
function currentTeamInviteRoster(){
  const loaded=currentTeamRoster();
  return loaded&&["admin","owner"].includes(loaded.role)&&workspaceRole(loaded.workspace)===loaded.role?loaded:null;
}
function syncTeamInviteForm(){
  const email=document.getElementById("team-email"),role=document.getElementById("team-role");
  const session=teamInviteSession(),selected=backend.token?Number(workspaceId)||null:null;
  if(session!==teamInviteFormSession){
    teamInviteDrafts.clear();teamInviteFormWorkspace=null;teamInviteFormSession=session;
    email.value="";role.value="editor";
  }
  if(selected!==teamInviteFormWorkspace){
    if(teamInviteFormWorkspace)teamInviteDrafts.set(teamInviteFormWorkspace,{email:email.value,role:role.value});
    const draft=teamInviteDrafts.get(selected);
    email.value=draft?.email||"";role.value=draft?.role||"editor";
    teamInviteFormWorkspace=selected;
  }
  const loaded=currentTeamInviteRoster(),canInvite=!!loaded;
  email.disabled=!canInvite;role.disabled=!canInvite;
  const button=document.querySelector('#team-invite-controls [data-act="inviteMember"]');
  button.disabled=!canInvite||button.getAttribute("aria-busy")==="true";
  document.getElementById("team-invite-controls").hidden=!canInvite;
  if(loaded){
    const owner=loaded.role==="owner";
    for(const opt of role.options)if(opt.value==="admin")opt.disabled=!owner;
    if(!owner&&role.value==="admin")role.value="editor";
  }
  document.getElementById("online-invite-scope").textContent=loaded?
    "Create a link to "+workspaceName(loaded.workspace)+" for their email address. Share it yourself; OmniSocial does not send an email.":
    "Create a link for their email address, then share it yourself. OmniSocial does not send an email.";
}
/* Cycle 14 (385): owner ko neeche karna bhi UI se hota hai */
let billingSession=null;
function renderBilling(){
  const prior=document.getElementById("billing-preview");
  const scope=workspaceId, token=backend.token;
  const allowed=document.querySelector('meta[name="omni-hosted"]')?.content==="test" &&
    token && backend.url===location.origin && sessionUserId && currentTeamOwner()?.primary===sessionUserId;
  if(!allowed){prior?.remove();billingSession=null;return;}
  if(prior?.dataset.workspace===String(scope)&&billingSession===token)return;
  prior?.remove();
  const box=document.createElement("details");
  box.id="billing-preview";
  box.className="workspace-surface";
  box.dataset.workspace=scope;
  billingSession=token;
  box.innerHTML=`<summary>Test subscription · Primary owner</summary>
    <p class="sub">Stripe sandbox only. Use test payment details. No real charge or change to access.</p>
    <div class="row">
      <label>Plan<select name="plan"><option value="essentials">Essentials</option><option value="team">Team</option></select></label>
      <label>Period<select name="period"><option value="month">Monthly</option><option value="year">Yearly</option></select></label>
      <label>Channels<input name="channels" type="number" value="1" min="1" max="9999" required></label>
    </div>
    <p class="billing-quote"></p><p role="status"></p>
    <div class="row"><button class="btn" type="button" disabled>Open test checkout</button>
    <button class="ghost" type="button" hidden>Manage or cancel</button>
    <button class="ghost" type="button">Refresh status</button></div>`;
  document.getElementById("team-status").after(box);
  const [plan,period,count]=box.querySelectorAll('select,input');
  const [checkout,portal,refresh]=box.querySelectorAll('button');
  const note=box.querySelector('[role=status]');
  const current=()=>box.isConnected && scope===workspaceId && token===backend.token && backend.url===location.origin;
  let state="", busy=false;
  function update(){
    const valid=Number.isInteger(count.valueAsNumber)&&count.valueAsNumber>=1&&count.valueAsNumber<=9999;
    const existing=["open","pending"].includes(state);
    const available=["none","expired","canceled","incomplete_expired"].includes(state);
    for(const field of [plan,period,count])field.disabled=busy||!available;
    checkout.hidden=!existing&&!available;
    checkout.disabled=busy||!valid;
    checkout.textContent=existing?"Resume test checkout":"Open test checkout";
    portal.hidden=!["active","canceling","past_due","trialing","unpaid","paused"].includes(state);
    refresh.disabled=portal.disabled=busy;
    box.querySelector(".billing-quote").textContent=valid?
      "$"+channelPrice(plan.value,period.value,count.valueAsNumber)+" USD per "+period.value+" for this workspace. Provider costs excluded.":
      "Enter a whole number from 1 to 9,999.";
  }
  async function request(action=""){
    if(busy||!current())return;
    const body=action==="checkout"?{plan:plan.value,period:period.value,channels:count.valueAsNumber}:{};
    busy=true;note.textContent="Checking test subscription…";update();
    try{
      const data=await beFetch("/api/workspaces/"+scope+"/billing"+(action?"/"+action:""),
        action?{method:"POST",body:JSON.stringify(body)}:{});
      if(!current())return;
      if(action){
        const expected=action==="portal"?"https://billing.stripe.com/":"https://checkout.stripe.com/";
        if(!data.url?.startsWith(expected))throw Error("Invalid test checkout destination.");
        try{sessionStorage.setItem("omni-test-billing","open");}catch{}
        location.assign(data.url);return;
      }
      if(data.plan){plan.value=data.plan;period.value=data.period;count.value=data.channels;}
      state=data.state;
      note.textContent=state==="none"?"No test subscription.":"Test subscription · "+state.replaceAll("_"," ");
    }catch(error){state="";note.textContent=error.message;}
    finally{busy=false;if(current())update();}
  }
  box.addEventListener("input",update);
  checkout.onclick=()=>request("checkout");
  portal.onclick=()=>request("portal");
  refresh.onclick=()=>request();
  box.ontoggle=()=>{if(box.open)request();};
  if(location.hash==="#team" && consumeBillingReturn()){
    box.open=true;
    box.scrollIntoView({block:"center"});
  }
}
function consumeBillingReturn(){
  try{
    if(sessionStorage.getItem("omni-test-billing")!=="open")return false;
    sessionStorage.removeItem("omni-test-billing");
    return true;
  }catch{return false;}
}

function renderReviewPolicy(roster,loading=false){
  const access=document.getElementById("team-access-status");
  if(!access)return;
  let tile=document.getElementById("team-review-policy");
  if(!tile){
    tile=document.createElement("section");
    tile.id="team-review-policy";
    tile.setAttribute("aria-labelledby","team-review-policy-title");
    tile.innerHTML=`<div class="team-policy-copy"><h2 id="team-review-policy-title">Two-person approval</h2>
      <p id="team-approval-state" role="status"></p><p id="team-approval-help"></p></div>
      <button type="button" class="ghost" id="team-approval-policy" aria-describedby="team-approval-help" hidden></button>`;
    access.after(tile);
  }
  const button=tile.querySelector("button"),state=tile.querySelector("#team-approval-state"),help=tile.querySelector("#team-approval-help");
  const configured=[0,2].includes(roster?.requiredApprovals),enabled=roster?.requiredApprovals===2;
  const signedIn=Boolean(backend.token);
  state.textContent=!signedIn?"Sign in required":!roster?(loading?"Checking workspace":"Workspace not available"):
    !configured?"Backend update required":enabled?"Required":"Off";
  help.textContent=!signedIn?"Sign in to see the approval rule for your workspace.":!roster?
    (loading?"Loading the selected workspace’s approval rule.":"Refresh Team to check the rule for this workspace."):
    !configured?"This server does not report a two-person approval setting.":
    enabled?"Two teammates other than the author must approve the saved draft before an admin or owner can release it in Queue.":
      "An admin or owner can release a draft without two teammate approvals.";
  button.hidden=!signedIn||!configured||roster?.role!=="owner"||workspaceRole(roster.workspace)!=="owner";
  button.onclick=null;
  if(button.hidden)return;
  button.textContent=enabled?"Turn off two-person approval":"Require two-person approval";
  button.onclick=async()=>{
    if(button.disabled)return;
    button.disabled=true;
    try{
      const agree=await askConfirm(enabled?"Turn off required two-person approval for this workspace? This clears prior Team approvals.":"Require two teammates other than the author to approve each saved draft before final release? Resolve any Ready posts first.",
        {safeDefault:true,okLabel:enabled?"Turn off requirement":"Require two approvals"});
      if(!agree||currentTeamRoster()!==roster)return;
      const result=await beFetch("/api/workspaces/"+roster.workspace+"/two-person-approval",
        {method:"PUT",body:JSON.stringify({enabled:!enabled})});
      if(currentTeamRoster()!==roster)return;
      if(result.workspace_id!==roster.workspace||result.required_approvals!==(enabled?0:2))return toast("The server did not confirm the approval rule. Refresh Team.");
      const loaded=await loadTeam(),resolved=currentTeamRoster();
      if(loaded&&resolved?.workspace===roster.workspace&&resolved.session===roster.session){
        if(resolved.requiredApprovals!==result.required_approvals)return toast("The approval rule changed again. Check the current setting in Team.");
        toast(enabled?"Standard approval restored.":"Two-person approval is required in this workspace.");
      }
    }catch(e){if(currentTeamRoster()===roster)toast(e.message||"Could not save the approval rule.");}
    finally{button.disabled=false;}
  };
}
function renderTeam(){
  renderBilling();
  renderEmployees();paintIncomingInvite();paintInviteOut();paintTeamInviteReturn();
  const roster=currentTeamRoster(),owner=roster?.role==="owner",canManage=!!currentTeamInviteRoster();
  renderReviewPolicy(roster);
  for(const id of ["ws-rename-btn","ws-delete-btn"])document.getElementById(id).hidden=!owner;
  const leave=document.getElementById("ws-leave-btn");
  leave.hidden=!roster;
  leave.disabled=onlyWorkspaceOwner();
  if(leave.disabled)leave.title="Promote another owner before leaving.";
  else leave.removeAttribute("title");
  const wsActions=document.getElementById("ws-actions");
  if(wsActions)wsActions.hidden=!owner&&leave.hidden;
  const auditWrap=document.getElementById("team-audit-wrap");
  if(auditWrap)auditWrap.hidden=!canManage;
  syncTeamInviteForm();
  const el=document.getElementById("team-list");if(!el)return;
  const st=document.getElementById("team-status");
  document.getElementById("team-online-controls").hidden=!backend.token;

  if(!backend.token){
    st.textContent=incomingInvite?"Use the sign-in action in your invitation below.":"Sign in to invite teammates and manage shared workspace access.";
    el.replaceChildren();
    const au=document.getElementById("team-audit");if(au)au.innerHTML="";
    return;
  }
  st.textContent="Your role: "+(WORKSPACE_ROLE_LABEL[myRole]||myRole||"loading")+". "
    +(onlyWorkspaceOwner()?"You’re the only owner. Promote another owner before leaving or changing your own role.":"Editors submit drafts for review. Admins and owners approve posts.");
  el.innerHTML=teamMembers.length?teamMembers.map(m=>`<div class="item"><div class="main">
    <div class="title">${esc(m.name||m.email)}${m.status==="active"&&m.role==="owner"&&Number(m.user_id)===currentTeamOwner()?.primary?" · Primary owner":""} <span class="badge ${m.status==="active"?"posted":"ready"}">${m.status==="active"?"Active":inviteExpired(m.invite_expires_at)?"Expired":"Invited"}</span></div>
    <div class="desc">${esc(m.email)} — role: ${esc(WORKSPACE_ROLE_LABEL[m.role]||m.role)}${m.status!=="active"&&m.invite_expires_at?" — invitation expires: "+esc(String(m.invite_expires_at).slice(0,10)):""}</div></div>
   <div class="acts acts-center">
    ${myRole==="owner"&&m.status==="active"?`<select aria-label="${esc(m.email)} role" data-act="changeRole" data-ev="change" data-args='[${serverId(m.id)},"$value","$this"]' class="wauto"${m.role==="owner"&&onlyWorkspaceOwner()?" disabled":""}>
      ${["owner","admin","editor","viewer"].map(r=>`<option value="${r}"${m.role===r?" selected":""}>${WORKSPACE_ROLE_LABEL[r]||r}</option>`).join("")}</select>`:""}
    ${owner&&m.status==="active"&&m.role==="owner"&&currentTeamOwner()?.primary&&Number(m.user_id)!==currentTeamOwner().primary
      ?`<button type="button" class="plain" data-act="transferPrimaryOwner" data-ev="click" data-args='[${serverId(m.id)},"$this"]'>Make primary owner</button>`:""}
    ${canManage&&m.status==="invited"&&(owner||m.role!=="admin")?`
      ${cachedInviteFor(m)?`<button type="button" class="plain" data-invite-copy="${serverId(m.id)}" data-act="copyPendingInvite" data-ev="click" data-args='["${escArg(m.email)}","$this"]'>Copy invitation link</button><button type="button" class="plain" data-invite-email="${serverId(m.id)}" data-invite-revision="${esc(m.invite_revision)}" data-act="emailPendingInvite" data-ev="click" data-args='["${escArg(m.email)}","$this"]'>Share by email</button>`:""}
      <button type="button" class="plain" data-act="replacePendingInvite" data-ev="click" data-args='[${serverId(m.id)},"$this"]'>Replace link</button>`:""}
    ${m.role!=="owner"&&(owner||canManage&&m.role!=="admin")?`<button type="button" class="plain danger-text" data-act="removeMember" data-ev="click" data-args='[${serverId(m.id)},"${escArg(m.email)}","$this",${m.status!=="active"}]'>${m.status!=="active"?"Cancel invitation":"Remove"}</button>`:""}
   </div></div>`).join("")
   :'<div class="empty"><b>You are the only member</b> Invite your first team member above.</div>';
  const nav=document.getElementById("nav-team");
  const activeMembers=teamMembers.filter(m=>m.status==="active").length;
  if(nav)nav.textContent=activeMembers?activeMembers+(activeMembers===1?" member":" members"):"";
  const au=document.getElementById("team-audit");
  if(au)au.innerHTML=auditLog.length?auditLog.slice(0,30).map(a=>`<div class="item"><div class="main">
    <div class="title">${esc(AUDIT_LABEL[a.action]||a.action)} <span class="meta-text">${esc(String(a.created_at||"").slice(0,16).replace("T"," "))}</span></div>
    <div class="desc">${esc(a.actor_email||"")} — ${esc(a.target||"")}${a.detail?" — "+esc(a.detail):""}</div></div></div>`).join("")
    :'<div class="empty"><b>No team activity</b> '+(myRole==="admin"||myRole==="owner"?"Connections, invitations and approvals will appear here.":"Only admins and owners can view this log.")+'</div>';
  renderComposerWorkspace();

}
async function loadWorkspaces(){
  if(!backend.token){workspaces=[];renderComposerWorkspace();return workspaces;}
  const token=backend.token;
  const d=await beFetch("/api/workspaces");
  if(token!==backend.token)return workspaces;
  workspaces=d.workspaces||[];
  workspaceAssignees=Array.isArray(d.assignment_members)?d.assignment_members:[];
  assigneeRosterToken=Array.isArray(d.assignment_members)?token:"";
  const beforeWs=workspaceId;
  let saved=null;try{saved=+localStorage.getItem("sm-workspace-id")||null}catch(e){}
  if(!workspaces.some(w=>w.id===workspaceId))
    workspaceId=workspaces.some(w=>w.id===saved)?saved:(workspaces[0]?workspaces[0].id:null);
  const cur=workspaces.find(w=>w.id===workspaceId);
  myRole=cur?.role||"";
  void window.OmniAutomationsUI?.loadCustomers();
  if(beforeWs!==workspaceId){window.OmniChannelConnect?.onAnalyticsContextChanged?.();window.OmniYouTubeComments?.reset();teamOwnerInfo=null;teamMembers=[];auditLog=[];teamInviteRoster=null;syncTeamInviteForm();}
  try{if(workspaceId)localStorage.setItem("sm-workspace-id",String(workspaceId));else localStorage.removeItem("sm-workspace-id");}catch(e){}
  const sel=document.getElementById("team-ws-select");
  if(sel){
    sel.innerHTML=workspaces.map(w=>`<option value="${serverId(w.id)}">${esc(w.name)} (${esc(WORKSPACE_ROLE_LABEL[w.role]||w.role)})</option>`).join("");
    if(workspaceId)sel.value=String(workspaceId);
  }
  renderComposerWorkspace();loadVerifiedWorkspaceDraft();
  if(beforeWs!==workspaceId&&currentSection==="assistant")window.OmniAssistant?.enter();
  if(document.getElementById("s-queue").classList.contains("active"))preserveFocus(renderPosts);
  if(document.getElementById("s-calendar").classList.contains("active"))preserveFocus(renderCal);
  return workspaces;
}
async function switchWorkspace(id){
  window.OmniYouTubeComments?.reset();
  closeInviteCopyRecovery();
  window.OmniHostedCarousel?.leave();
  window.OmniWhatsAppInbox?.leave();
  connections=[];loadSeq.connections++;workspaceId=+id||null;void window.OmniAutomationsUI?.loadCustomers();window.OmniChannelConnect?.onAnalyticsContextChanged?.();window.OmniCopilotUI?.resetConversationContext?.();refreshWorkspaceEntry();teamOwnerInfo=null;teamMembers=[];paintInviteOut();
  teamInviteRoster=null;syncTeamInviteForm();
  try{workspaceId?localStorage.setItem("sm-workspace-id",String(workspaceId)):localStorage.removeItem("sm-workspace-id")}catch(e){}
  const cur=workspaces.find(w=>w.id===workspaceId);if(cur)myRole=cur.role;
  await loadTeam();await loadConnections();
  if(document.getElementById("s-whatsapp")?.classList.contains("active"))void window.OmniWhatsAppInbox?.enter();
}
async function mergeTeamPosts(){
  const seq=++loadSeq.merge;
  const token=backend.token,server=backend.url;
  if(!token)return;
  try{
    /* Cycle 23 (622): team posts saari pages se ati hain, pehli
       5,000 ke baad wali ghayab nahi rehti */
    let allServerPosts=[],mergeTotal=0;
    for(let offset=0;;offset+=5000){
      const page=await beFetch("/api/posts?limit=5000&offset="+offset);
      if(seq!==loadSeq.merge||token!==backend.token||server!==backend.url)return;
      const rows=page.posts||[];
      const viewer=serverId(page.viewer_user_id);
      if(viewer){sessionUserId=viewer;renderBilling();}
      allServerPosts=allServerPosts.concat(rows);
      mergeTotal=typeof page.total==="number"?page.total:allServerPosts.length;
      if(!rows.length||allServerPosts.length>=mergeTotal)break;
    }
    const d={posts:allServerPosts,total:mergeTotal};
    const wsName=id=>(workspaces.find(w=>w.id===id)||{}).name||"";
    let changed=false,view=posts.slice();
    const moves=[];
    const serverTeam=(d.posts||[]).filter(x=>x.workspace_id);
    const serverIds=new Set(serverTeam.map(x=>x.id));
    /* Cycle 13 (355): team post personal ho jaye to wo yahan se
       ghayab ho jati thi. Server par personal hui wahi post local
       copy ko personal bana deti hai, duplicate bhi nahi banti. */
    const parseJsonEarly=(v,fallback)=>{try{const o=typeof v==="string"?JSON.parse(v):v;
      if(Array.isArray(fallback))return Array.isArray(o)?o:fallback;
      return o&&typeof o==="object"&&!Array.isArray(o)?o:fallback;}catch(e){return fallback;}};
    const serverPersonal=new Map((d.posts||[]).filter(x=>!x.workspace_id).map(x=>[x.id,x]));
    view=view.map(p=>{
      if(p.workspace_id&&p.server_id&&serverPersonal.has(p.server_id)){
        const x=serverPersonal.get(p.server_id);
        const target=Object.assign({},p,{platform:normPlatform(x.platform),account:x.account||"",text:x.text,
          comment:x.comment||"",media:x.media||"",date:x.date||"",time:x.time||"",
          status:x.status,...repeatFields(x),recycle_until:invalidRepeatLimit(x)?undefined:x.recycle_until||undefined,workspace_id:null,workspace_name:"",assignee_member_id:null,
          post_type:x.post_type||"post",timezone:x.timezone||"Asia/Karachi",review_decision_version:undefined,team_video_asset_id:undefined,
          history:parseJsonEarly(x.history,[]),variants:parseJsonEarly(x.variants,{}),
          ...(Object.keys(parseJsonEarly(x.platform_meta,{})).length?{platform_meta:parseJsonEarly(x.platform_meta,{})}:{}),
          ...sanitizeRichPostFields(x),
          ...(x.creation_method&&x.creation_method!=="ui"?{creation_method:window.OmniChannelConnect?.normalizeCreationMethod?.(x.creation_method)||x.creation_method}:{}),
          result_reach:+x.result_reach||0,result_saves:+x.result_saves||0,result_clicks:+x.result_clicks||0}); /* Cycle 15 (399) */
        moves.push({target,remote:true});changed=true;return target;
      }
      return p;
    });
    // Cycle 9 (261): server se delete hui team post yahan pari rehti thi
    const beforeLen=view.length;
    // Cycle 11 (310): list adhoori ho (5000 se zyada) to ghayab team
    // post yahan se delete nahi hoti, wo sirf agli page par hai
    const completeList=!(typeof d.total==="number"&&d.total>(d.posts||[]).length);
    if(completeList)view=view.filter(p=>!p.workspace_id||!p.server_id||serverIds.has(p.server_id));
    if(view.length!==beforeLen)changed=true;
    const parseJson=(v,fallback)=>{try{const o=typeof v==="string"?JSON.parse(v):v;
      /* Cycle 13 (355): history array aur variants object hi chalta
         hai, ulta shape render gira deta tha */
      if(Array.isArray(fallback))return Array.isArray(o)?o:fallback;
      return o&&typeof o==="object"&&!Array.isArray(o)?o:fallback;}catch(e){return fallback;}};
    serverTeam.forEach(x=>{
      const local={platform:normPlatform(x.platform),account:x.account||"",text:x.text,comment:x.comment||"",
        media:x.media||"",date:x.date||"",time:x.time||"",status:x.status,...repeatFields(x),recycle_until:invalidRepeatLimit(x)?undefined:x.recycle_until||undefined,
        order:x.sort_order||0,workspace_id:x.workspace_id,workspace_name:wsName(x.workspace_id),server_id:x.id,assignee_member_id:serverId(x.assignee_member_id)||null,
        review_decision_version:typeof x.review_decision_version==="string"?x.review_decision_version:"",
        review_input_supported:x.review_input_supported===true,
        required_approvals:x.required_approvals===2?2:0,
        required_approval_held:x.required_approval_held===true,
        team_video_asset_id:validTeamVideoId(x.team_video_asset_id)?x.team_video_asset_id:undefined,
        author_id:serverId(x.author_id)||null,user_id:serverId(x.user_id)||null,
        post_type:x.post_type||"post",timezone:x.timezone||"Asia/Karachi", /* Cycle 15 (399) */
        history:parseJson(x.history,[]),variants:parseJson(x.variants,{}),
        ...(Object.keys(parseJson(x.platform_meta,{})).length?{platform_meta:parseJson(x.platform_meta,{})}:{}),
        ...sanitizeRichPostFields(x),
        ...(x.creation_method&&x.creation_method!=="ui"?{creation_method:window.OmniChannelConnect?.normalizeCreationMethod?.(x.creation_method)||x.creation_method}:{}),
        result_reach:+x.result_reach||0,result_saves:+x.result_saves||0,result_clicks:+x.result_clicks||0};
      const at=view.findIndex(p=>p.server_id===x.id),existing=view[at];
      if(existing){
        const updated=Object.assign({},existing,local);
        if(JSON.stringify(updated)!==JSON.stringify(existing)){
          if(personalCachePost(existing))moves.push({source:existing,remote:true});
          view[at]=updated;changed=true;
        }
      }else{view.push(Object.assign({id:uid()},local));changed=true;}
    });
    if(moves.length)try{
      const updated=reconcilePersonalPostCache(moves);
      if(updated){assignees=updated.assign;view=[...updated.rows,...view.filter(p=>!personalCachePost(p))];}
    }catch(error){
      toast("A post changed workspace on the server. Its browser copy was not updated. "+error.message);
      return;
    }
    posts=view;
    if(changed||document.getElementById("s-queue").classList.contains("active")){renderPosts();renderDash();}
    if(changed&&document.getElementById("s-calendar").classList.contains("active"))preserveFocus(renderCal);
  }catch(e){/* team posts na ayen to local queue waisi hi chalti hai */}
}
let reviewableDeliveryAttempts=new Map(),activeDeliveryDecision=null;
function openSupportDesk(openerId){
  const old=document.getElementById("support-desk");
  if(old?.open)return;
  const scope=personalSyncScope(),signedIn=!!backend.token&&!!backend.url;
  const dialog=document.createElement("dialog");
  const opener=document.getElementById(openerId)||document.activeElement;
  if(openerId==="more-open")document.getElementById("more-sheet")?.close();
  dialog.id="support-desk";dialog.className="ask employee-dialog";dialog.setAttribute("aria-label","Help and support");
  dialog.innerHTML=`<div class="ask-pad">
    <h2 class="sheet-title">Help and support</h2>
    <p><a href="help.html" target="_blank" rel="noopener">Open the help guide</a></p>
    <p class="hintline" id="support-availability"></p>
    <div class="row mb3" id="support-staff-switch" hidden><button type="button" class="ghost" aria-pressed="false">Staff inbox</button></div>
    <form id="support-form" hidden>
      <label class="flabel">Category<select name="category" required><option value="account">Account and team</option><option value="connections">Social connections</option><option value="inbox">Inbox</option><option value="publishing">Publishing</option><option value="analytics">Analytics</option><option value="billing">Provider billing</option><option value="other">Something else</option></select></label>
      <label class="flabel">Subject<input name="subject" required maxlength="120"></label>
      <label class="flabel">What happened?<textarea name="message" rows="4" required maxlength="4000" aria-describedby="support-privacy"></textarea></label>
      <p id="support-privacy" class="hintline">Don’t include passwords, tokens, or client information.</p>
      <button type="submit" class="btn">Save support record</button>
    </form>
    <p id="support-status" role="status"></p>
    <div id="support-records"></div>
    <div class="ask-actions"><button type="button" class="ghost" id="support-signin" hidden>Open sign-in settings</button><button type="button" class="ghost" id="support-reload" hidden>Refresh records</button><button type="button" class="btn" id="support-close">Close</button></div>
  </div>`;
  const form=dialog.querySelector("#support-form"),availability=dialog.querySelector("#support-availability");
  const status=dialog.querySelector("#support-status"),records=dialog.querySelector("#support-records");
  const reload=dialog.querySelector("#support-reload"),signIn=dialog.querySelector("#support-signin");
  const save=form.querySelector("button[type=submit]"),close=dialog.querySelector("#support-close");
  const staffSwitch=dialog.querySelector("#support-staff-switch"),staffButton=staffSwitch.querySelector("button");
  let seq=0,ticketKey="",fingerprint="",busy=false,restoreFocus=true,staffMode=false,staffOffset=0,staffNext=null;
  let recordWrites=0,closePrompt=null,replyEdits=0,ownReceipts=0;
  const hasUnsentReply=()=>Array.from(records.querySelectorAll("textarea")).some(field=>field.value.trim());
  records.addEventListener("input",event=>{
    if(event.target instanceof HTMLTextAreaElement&&!event.target.readOnly)replyEdits++;
  });
  const endpoint=()=>staffMode?"/api/support/staff/tickets":"/api/support/tickets";
  const current=()=>dialog.open&&scope===personalSyncScope();
  const showAvailability=value=>{
    const staffed=value?.staff_available===true,notify=value?.notifications_available===true;
    staffSwitch.hidden=value?.viewer_is_staff!==true&&!staffMode;
    availability.textContent=staffed
      ?(staffMode?"You are viewing this installation’s private staff inbox.":"Only you and this server’s configured support staff can read your records.")+(notify?"":" This server does not send notifications.")
      :"This server has no support staff available. You can save a private record, but no reply or notification will be sent.";
  };
  const drawRecords=(items,{insertOnly=false}={})=>{
    if(!insertOnly||!records.firstElementChild){
      records.replaceChildren();
      const title=document.createElement("h3");title.className="sectitle";title.textContent=staffMode?"Staff inbox":"Your support records";
      records.append(title);
    }
    if(!items.length){const empty=document.createElement("p");empty.className="hintline";empty.dataset.supportEmpty="";
      empty.textContent="No support records yet.";records.append(empty);return;}
    for(const item of items){
      if(typeof item?.reference!=="string"||!/^[A-Za-z0-9_-]{5,80}$/.test(item.reference))continue;
      if(insertOnly&&records.querySelector('[data-support-reference="'+item.reference+'"]'))continue;
      const row=document.createElement("div");row.className="item";row.dataset.supportReference=item.reference;
      const lead=document.createElement("div");lead.className="main";
      const label=document.createElement("strong");label.className="title";label.textContent=String(item.subject||"Support record");
      const ref=document.createElement("p");ref.className="desc";ref.textContent=item.reference+" · "+(item.state==="open"?"Open":item.state==="closed"?"Closed":"Recorded");
      const detail=document.createElement("div");detail.hidden=true;detail.className="support-detail";
      const open=document.createElement("button");open.type="button";open.className="ghost small";open.textContent="View record";
      const path=endpoint()+"/"+encodeURIComponent(item.reference);
      let ticket=null,readSeq=0,writeLock=false,actionKey="",actionBody="";
      const visible=()=>current()&&row.isConnected&&!detail.hidden;
      const paint=(value,support,unsent="")=>{
        ticket=value;detail.replaceChildren();
        ref.textContent=item.reference+" · "+(value.state==="open"?"Open":value.state==="closed"?"Closed":"Recorded");
        const original=document.createElement("p");original.className="text";original.textContent=value.message;
        detail.append(original);
        for(const event of Array.isArray(value.thread)?value.thread:[]){
          if(!["reply","closed","reopened"].includes(event.type))continue;
          const node=document.createElement("div");node.className="desc mt2";
          const actor=event.actor==="staff"?"Support":"Requester";
          const line=document.createElement("strong");line.textContent=actor+
            (event.type==="closed"?" closed this record":event.type==="reopened"?" reopened this record":" replied");
          const copy=document.createElement("p");copy.className="text";copy.textContent=String(event.message||"");
          node.append(line,copy);detail.append(node);
        }
        if(!Number.isSafeInteger(value.revision)||!["open","closed"].includes(value.state))return;
        const note=document.createElement("p");note.className="hintline";note.setAttribute("role","status");
        const reply=document.createElement("textarea");reply.rows=3;reply.maxLength=4000;reply.value=unsent;
        if(support?.staff_available!==true||staffMode&&support.viewer_is_staff!==true){
          const reason=support?.staff_available===false?"No support staff are available.":"Follow-ups are not available on this server.";
          if(unsent){
            reply.readOnly=true;reply.setAttribute("aria-label","Unsent support reply");detail.append(reply);
          }
          note.textContent=reason+" "+(unsent?"You can copy your unsent reply.":"This record is read-only.");
          detail.append(note);return;
        }
        reply.setAttribute("aria-label","Reply to support");
        const buttons=document.createElement("div");buttons.className="row";
        const replyButton=document.createElement("button");replyButton.type="button";replyButton.className="btn";
        replyButton.textContent="Save reply";
        const stateButton=document.createElement("button");stateButton.type="button";stateButton.className="ghost";
        const transition=staffMode?"close":"reopen";
        stateButton.textContent=staffMode?"Close record":"Reopen record";
        const isOpen=value.state==="open";
        const controls=()=>[reply,replyButton,stateButton].forEach(el=>{el.disabled=writeLock;});
        const write=async(method)=>{
          if(!visible()||writeLock||!ticket)return;
          const message=reply.value.trim();
          if(method==="replies"&&!message){note.textContent="Enter a reply first.";return;}
          if(method!=="replies"&&!(await askConfirm(staffMode?"Close this support record? The requester can reopen it."
            :"Reopen this support record? This records the request without notifying anyone.",{safeDefault:true,
              okLabel:stateButton.textContent})))return;
          if(!visible()||writeLock||ticket!==value)return;
          const captured=reply.value,payload={revision:ticket.revision,...(method==="replies"?{message}:{})};
          const body=JSON.stringify(payload),signature=method+body;
          if(signature!==actionBody){actionBody=signature;actionKey=crypto.randomUUID();}
          writeLock=true;recordWrites++;controls();note.textContent="Saving…";
          try{
            const response=await beFetch(path+"/"+method,{method:"POST",headers:{"Idempotency-Key":actionKey},body});
            if(!visible())return;
            if(response.ticket?.reference!==item.reference||!Number.isSafeInteger(response.ticket?.revision))throw Error("Support update was not confirmed.");
            const keep=method==="replies"&&reply.value===captured?"":reply.value;
            actionKey="";actionBody="";paint(response.ticket,response.support,keep);
            status.textContent=method==="replies"?"Reply recorded. No notification was sent."
              :staffMode?"Record closed.":"Record reopened. No notification was sent.";
          }catch(error){
            if(visible()){
              if(error.code==="support_staff_unavailable"){
                const unavailable={staff_available:false,viewer_is_staff:false,notifications_available:false};
                showAvailability(unavailable);paint(ticket,unavailable,reply.value);
                status.textContent="No support staff are available. Your record is still private.";
              }else if(error.status===409){
                await loadDetail(reply.value);
                if(visible())status.textContent="This record changed. Check the latest state before retrying.";
              }else note.textContent="The update wasn’t confirmed. Your reply is still here.";
            }
          }finally{recordWrites--;writeLock=false;controls();}
        };
        replyButton.addEventListener("click",()=>{void write("replies");});
        stateButton.addEventListener("click",()=>{void write(transition);});
        if(isOpen){detail.append(reply);buttons.append(replyButton);}
        else if(unsent){reply.readOnly=true;detail.append(reply);note.textContent="This record is closed. You can copy your unsent reply.";}
        if(staffMode===isOpen)buttons.append(stateButton);
        detail.append(buttons,note);
      };
      const loadDetail=async(unsent="")=>{
        const id=++readSeq;
        open.disabled=true;
        try{
          const result=await beFetch(path,{quietRead:true,cache:"no-store"});
          if(!current()||!row.isConnected||id!==readSeq)return;
          if(result.ticket?.reference!==item.reference||typeof result.ticket.message!=="string")throw Error("Support record was not confirmed.");
          paint(result.ticket,result.support,unsent);detail.hidden=false;open.textContent="Hide record";open.setAttribute("aria-expanded","true");
        }catch(error){if(current()&&row.isConnected&&id===readSeq)status.textContent=error.status===404?"This record is no longer available.":"Could not open this record. Try again.";}
        finally{if(id===readSeq)open.disabled=false;}
      };
      open.addEventListener("click",async()=>{
        if(!current()||!row.isConnected||writeLock)return;
        if(!detail.hidden){
          const pending=detail.querySelector("textarea")?.value;
          if(pending&&!(await askConfirm("Hide the record and discard this unsaved reply?",{safeDefault:true})))return;
          if(!row.isConnected||!current())return;
          detail.hidden=true;detail.replaceChildren();ticket=null;open.textContent="View record";
          open.setAttribute("aria-expanded","false");return;
        }
        await loadDetail();
      });
      open.setAttribute("aria-expanded","false");lead.append(label,ref,open,detail);row.append(lead);
      if(insertOnly){
        records.querySelector("[data-support-empty]")?.remove();
        records.firstElementChild.after(row);
      }else records.append(row);
    }
  };
  const loadRecords=async({offset=staffOffset}={})=>{
    const id=++seq,editsAtStart=replyEdits,receiptsAtStart=ownReceipts;
    reload.disabled=true;
    status.textContent="Checking for support records…";
    try{
      const data=await beFetch(endpoint()+(staffMode&&offset?"?offset="+offset:""),{quietRead:true,cache:"no-store"});
      if(!current()||id!==seq)return;
      if(!Array.isArray(data.tickets)||!data.support)throw Error("Support records are not available.");
      if(staffMode&&data.support.viewer_is_staff!==true)
        throw Object.assign(Error("Support staff access changed."),{status:403});
      if(!staffMode&&ownReceipts!==receiptsAtStart)return;
      showAvailability(data.support);form.hidden=staffMode;reload.hidden=false;
      if(replyEdits!==editsAtStart&&hasUnsentReply()){
        status.textContent="Refresh paused to keep your unsaved reply. Save it or finish editing before refreshing.";
        return;
      }
      staffOffset=offset;
      status.textContent="";
      drawRecords(data.tickets);
      staffNext=Number.isSafeInteger(data.next_offset)&&data.next_offset>staffOffset?data.next_offset:null;
      if(staffMode&&(staffOffset||staffNext!==null)){
        const paging=document.createElement("div");paging.className="row mt2";paging.setAttribute("aria-label","Staff inbox pages");
        for(const [label,offset] of [["Previous records",Math.max(0,staffOffset-100)],["Next records",staffNext]]){
          if((label==="Previous records"&&!staffOffset)||offset===null)continue;
          const more=document.createElement("button");more.type="button";more.className="ghost";more.textContent=label;
          more.addEventListener("click",async()=>{if(current()&&await mayLeaveRecords()&&current()&&staffMode)await loadRecords({offset});});
          paging.append(more);
        }
        records.append(paging);
      }
    }catch(error){
      if(!current()||id!==seq)return;
      if((!error.status||error.status>=500)&&records.querySelector("[data-support-reference]")){
        if(staffMode||ownReceipts===receiptsAtStart)
          status.textContent="Could not refresh support records. The previous list and unsaved replies are still here.";
        return;
      }
      availability.textContent="Support records are unavailable on this server. The help guide is still available.";
      status.textContent=error.status===404?"This server does not have private support records enabled.":"Could not load support records.";
      form.hidden=true;records.replaceChildren();reload.hidden=false;
    }finally{if(id===seq)reload.disabled=false;}
  };
  form.addEventListener("submit",async event=>{
    event.preventDefault();
    if(!current()||busy||form.hidden)return;
    const {category,subject,message}=form.elements;
    const payload={category:category.value,subject:subject.value.trim(),message:message.value.trim()};
    if(!payload.subject||!payload.message){status.textContent="Enter a subject and describe what happened.";return;}
    const next=JSON.stringify(payload);
    if(next!==fingerprint){fingerprint=next;ticketKey=crypto.randomUUID();}
    busy=true;save.disabled=true;status.textContent="Saving this private record…";
    try{
      const data=await beFetch("/api/support/tickets",{method:"POST",headers:{"Idempotency-Key":ticketKey},body:next});
      if(!current())return;
      if(typeof data.ticket?.reference!=="string"||!/^[A-Za-z0-9_-]{5,80}$/.test(data.ticket.reference)
        ||typeof data.ticket.subject!=="string"||data.ticket.status!=="recorded")throw Error("Support save was not confirmed.");
      ticketKey="";fingerprint="";
      if(subject.value.trim()===payload.subject&&message.value.trim()===payload.message&&category.value===payload.category)form.reset();
      status.textContent="Record "+data.ticket.reference+" saved. No message was sent.";
      if(!staffMode){
        ownReceipts++;
        if(data.support)showAvailability(data.support);
        // The save returns the exact new record. Do not redraw unrelated open replies.
        drawRecords([data.ticket],{insertOnly:true});
      }
    }catch(error){
      if(current())status.textContent=error.status===400||error.code==="support_limit_reached"?error.message:"Save was not confirmed. Retry with the same text or check your records.";
    }finally{save.disabled=false;busy=false;}
  });
  const mayLeaveRecords=async()=>!hasUnsentReply()
    || await askConfirm("Leave these records and discard your unsaved reply?",{safeDefault:true});
  staffButton.addEventListener("click",async()=>{
    if(!current()||staffSwitch.hidden||!(await mayLeaveRecords())||!current())return;
    staffMode=!staffMode;staffOffset=0;staffNext=null;staffButton.textContent=staffMode?"Your support records":"Staff inbox";
    staffButton.setAttribute("aria-pressed",String(staffMode));form.hidden=true;records.replaceChildren();
    await loadRecords();
  });
  reload.addEventListener("click",async()=>{if(current()&&await mayLeaveRecords()&&current())void loadRecords();});
  signIn.addEventListener("click",()=>{restoreFocus=false;dialog.close();openSettings(true);});
  const requestClose=async()=>{
    if(!current()||closePrompt)return;
    if(busy||recordWrites){
      status.textContent="A support save is still in progress. Keep this open until you see the result.";
      return;
    }
    const unsentRequest=[form.elements.subject,form.elements.message].some(field=>field.value.trim());
    const unsentReply=hasUnsentReply();
    if(unsentRequest||unsentReply){
      if(askResolve)return;
      const unsent=unsentRequest?(unsentReply?"request and reply":"request"):"reply";
      const answer=askConfirm("Discard your unsaved "+unsent+" and close Help and support?",{
        safeDefault:true,okLabel:"Discard and close"
      });
      closePrompt=askResolve;
      const discard=await answer;
      closePrompt=null;
      if(!discard||!current()||busy||recordWrites)return;
    }
    dialog.close();
  };
  close.addEventListener("click",()=>{void requestClose();});
  dialog.addEventListener("cancel",event=>{event.preventDefault();void requestClose();});
  dialog.addEventListener("close",()=>{
    if(closePrompt&&closePrompt===askResolve)askDone(false);
    dialog.remove();if(restoreFocus&&opener?.isConnected)opener.focus({preventScroll:true});
  },{once:true});
  document.body.append(dialog);dialog.showModal();close.focus();
  if(signedIn)void loadRecords();
  else{availability.textContent="Sign in to your server to save or view private support records. Nothing is submitted before you sign in.";signIn.hidden=false;}
}
document.getElementById("nav-support")?.addEventListener("click",()=>openSupportDesk("nav-support"));
document.getElementById("more-support")?.addEventListener("click",()=>openSupportDesk("more-open"));
function exactDeliveryActivityPost(postId,workspace){
  if(!backend.token||!postId||!(workspace
    ?["owner","admin","editor"].includes(workspaceRole(workspace))
    :localOwnerScope()===backend.url+"|"+backend.email))return null;
  // Browser ids belong to a different namespace from the server's post id.
  const matches=posts.filter(p=>serverId(p.server_id)===postId&&serverId(p.workspace_id)===workspace);
  const post=matches.length===1?matches[0]:null;
  return post&&posts.filter(p=>p.id===post.id).length===1?post:null;
}
function useDeliveryActivityPost(postId,workspace,seq,copy){
  const post=currentSection==="queue"&&seq===loadSeq.queue?exactDeliveryActivityPost(postId,workspace):null;
  if(!post)return toast("This exact post is not loaded in Queue. Open its delivery review again.");
  if(copy)return copyPost(post.id);
  if(!canEditPost(post))return toast("This workspace post is read-only for your role.");
  return editPost(post.id);
}
async function viewDeliveryStatus(postId){
  const el=document.getElementById("publish-queue");
  if(!el||!backend.token||!serverId(postId))return;
  el.tabIndex=-1;
  el.scrollIntoView({block:"start"});el.focus({preventScroll:true});
  await loadPublishQueue(postId);
}
async function loadPublishQueue(postId){
  const seq=++loadSeq.queue;
  reviewableDeliveryAttempts.clear();
  const exact=serverId(postId);
  const el=document.getElementById("publish-queue");if(!el)return;
  const token=backend.token;
  paintQueueServerTools(Boolean(token));
  const back='<div class="row mb4"><button type="button" class="ghost small" data-act="loadPublishQueue" data-ev="click">Show all delivery activity</button></div>';
  if(!token){
    heldDeliveryPosts.clear();channelHolds.clear();
    el.innerHTML='<p class="queue-server-note sub">Without a connected publisher, post from the social platform directly.</p>';
    return;
  }
  try{
    const d=await beFetch("/api/queue"+(exact?"?post_id="+exact:""));
    if(seq!==loadSeq.queue||token!==backend.token)return;
    const all=Array.isArray(d.queue)?d.queue:[];
    const rows=exact?all.filter(row=>Number(row.post_id)===exact):all;
    if(exact)channelHolds.delete(exact);else channelHolds.clear();
    for(const slot of Array.isArray(d.channel_holds)?d.channel_holds:[]){
      const id=serverId(slot?.post_id);
      if(id&&(!exact||id===exact))channelHolds.set(id,slot);
    }
    const verifiedHolds=Array.isArray(d.delivery_holds)?d.delivery_holds.map(Number):[];
    rows.forEach(row=>{if(row.verification_required)verifiedHolds.push(Number(row.post_id));});
    if(exact){heldDeliveryPosts.delete(exact);if(verifiedHolds.includes(exact))heldDeliveryPosts.add(exact);}
    else{
      heldDeliveryPosts=new Set(verifiedHolds);
      const lastPub=rows.find(q=>q.state==="published");
      window._lastPublish=lastPub?String(lastPub.processed_at||lastPub.due_at||"").slice(0,16):"";
    }
    preserveFocus(()=>{renderPosts();renderDash();});
    const label={published:"Published",copy_paste:"Manual publishing required",failed:"Failed",queued:"Queued"};

    const html=rows.length?rows.slice(0,20).map(q=>{
      const verification=q.verification_required;
      const detail=String(q.detail||"").replace(/^delivery-verification-required:\s*/,"");
      const evidenceId=detail.match(/provider_post_id:\s*([^|\s()]+)/)?.[1];
      const summary=verification?"Check the original provider record before publishing again.":"";
      const operatorRecorded=q.state==="published"&&!verification&&detail.startsWith("Operator confirmed published");
      const receipt=operatorRecorded?
        `<div class="delivery-receipt"><strong>Publication recorded by an operator · Post #${esc(String(q.post_id))}</strong>
        ${q.processed_at?"<span>Recorded "+esc(String(q.processed_at))+"</span>":""}
        <span>No provider verification was performed for this record.</span></div>`:q.state==="published"&&!verification?
        `<div class="delivery-receipt"><strong>Delivery record · Post #${esc(String(q.post_id))}</strong>
        ${q.processed_at?"<span>Processed "+esc(String(q.processed_at))+"</span>":""}
        <span>${evidenceId?"Provider post ID: "+esc(evidenceId):"No provider ID recorded. Confirm on the social account."}</span></div>`:"";
      const activityPost=serverId(q.post_id), activityWorkspace=serverId(q.workspace_id);
      const localMatch=(q.workspace_id===null||activityWorkspace)?exactDeliveryActivityPost(activityPost,activityWorkspace):null;
      const canHandoff=q.state==="copy_paste"||q.state==="failed";
      const quickActs=[];
      const reviewId=serverId(q.id);
      if(d.hold_resolution_schema===1&&verification&&q.can_resolve_hold===true&&reviewId){
        if(exact){
          const destination=q.account&&q.platform?String(q.platform)+" ("+String(q.account)+")":"";
          const canConfirmPublished=q.can_confirm_published===true&&Boolean(destination);
          reviewableDeliveryAttempts.set(reviewId,{post:exact,reviewId,seq,scope:personalSyncScope(),workspace:workspaceId,
            postWorkspace:serverId(q.workspace_id),destination,canConfirmPublished});
          if(canConfirmPublished)quickActs.push(`<button type="button" class="plain" aria-haspopup="dialog" data-act="recordPublishedAttempt" data-ev="click" data-args='[${reviewId},"$this"]'>Record as published</button>`);
          quickActs.push(`<button type="button" class="plain" aria-haspopup="dialog" data-act="recordUnpublishedAttempt" data-ev="click" data-args='[${reviewId},"$this"]'>Record as not published</button>`);
        }else{
          quickActs.push(`<button type="button" class="plain" data-act="viewDeliveryStatus" data-ev="click" data-args='[${serverId(q.post_id)}]'>Review delivery record</button>`);
        }
      }
      if(q.can_retry===true&&q.state==="failed"&&!verification&&!heldDeliveryPosts.has(Number(q.post_id))){
        quickActs.push(`<button type="button" class="plain" data-act="retryPublish" data-ev="click" data-args='[${serverId(q.post_id)},"$this",${exact||0}]'>Retry publishing</button>`);
      }
      if(canHandoff&&localMatch){
        quickActs.push(`<button type="button" class="plain" data-act="useDeliveryActivityPost" data-ev="click" data-args='[${activityPost},${activityWorkspace},${seq},true]'>Copy caption</button>`);
        if(canEditPost(localMatch))quickActs.push(`<button type="button" class="plain" data-act="useDeliveryActivityPost" data-ev="click" data-args='[${activityPost},${activityWorkspace},${seq},false]'>Edit post</button>`);
      }
      return `<div class="item"><div class="main">
        <div class="meta"><span class="badge ${verification||q.state==="failed"?"due":q.state==="published"?"posted":"ready"}">${verification?"Delivery unconfirmed":q.operator_retry_required===true?"Retry required":operatorRecorded?"Recorded as published":label[q.state]||esc(q.state)}</span><span>${esc(q.due_at||"")}</span></div>
        <div class="text">Current saved post: ${esc(q.platform)}${q.account?" — "+esc(q.account):""}</div>
        <div class="desc">${esc(sliceChars(String(q.text||""),120))}</div>
        ${receipt}
        ${exact&&canHandoff&&!localMatch?'<p class="desc">The exact post isn’t loaded in Queue. You can review this delivery here, but copy and edit are unavailable.</p>':""}
        ${q.operator_retry_required===true&&!verification?'<p class="desc">No automatic retry. An authorized user must choose Retry publishing.</p>':""}
        ${verification?`<div class="desc">${summary}${evidenceId?" Provider post ID: "+esc(evidenceId):""} ${q.can_confirm_published===true&&exact?"A matching submission was saved. Publication still needs your own check.":"The saved post may differ from what was submitted."}</div>`
          :detail?`<div class="desc">${esc((receipt?detail.replace(/\s*\|?\s*provider_post_id:\s*[^|\s()]+/,""):detail).replace(/provider_post_id:/g,"Provider post ID:").replace(/provider_post_url:/g,"Post URL:"))}</div>`:""}</div>
        ${quickActs.length?`<div class="acts">${quickActs.join("")}</div>`:""}</div>`;
    }).join(""):'<div class="empty"><b>No delivery activity found.</b> The scheduler has not reported an attempt for this selection.</div>';
    el.innerHTML=(exact?back:"")+html;
  }catch(e){
    if(seq!==loadSeq.queue||token!==backend.token)return;
    el.innerHTML=(exact?back:"")+errorRow("Could not load publishing status.",exact?"Try again for this post, or switch back to all delivery activity.":"Refresh to check the latest server activity.","loadPublishQueue",exact?[exact]:null);
  }
}
function recordUnpublishedAttempt(reviewId,btn){return recordDeliveryDecision(reviewId,btn,false);}
function recordPublishedAttempt(reviewId,btn){return recordDeliveryDecision(reviewId,btn,true);}
async function recordDeliveryDecision(reviewId,btn,published){
  const attempt=reviewableDeliveryAttempts.get(serverId(reviewId));
  const sameView=()=>attempt&&attempt.scope===personalSyncScope()&&attempt.workspace===workspaceId
    &&currentSection==="queue"&&document.getElementById("s-queue").classList.contains("active");
  const current=()=>sameView()&&attempt===reviewableDeliveryAttempts.get(attempt.reviewId)&&attempt.seq===loadSeq.queue;
  if(!current()||(published&&!attempt.canConfirmPublished))return toast("Refresh the delivery record before recording a result.");
  if(activeDeliveryDecision)return;
  const resolution=published?"confirmed_published":"confirmed_not_published";
  activeDeliveryDecision=attempt;
  let canceled=false;
  try{
    await withBusy(btn,async()=>{
      const checked=await askConfirm(published?
        "Did you independently check "+attempt.destination+" and find the exact post from attempt #"+attempt.reviewId+
          "? Match the caption and media before recording this. OmniSocial records your check only. It will not send or retry the post or verify it with the provider.":
        "Did you check the original social account and confirm attempt #"+attempt.reviewId+
          " did not publish? The current saved caption may differ. This records your check only. It will not send or retry the post.",
        {safeDefault:true,okLabel:published?"Record published":"Record not published"});
      if(!checked){canceled=true;return;}
      if(!current())return toast("The delivery record changed. Refresh it and check again.");
      try{
        const result=await beFetch("/api/queue/"+attempt.post+"/resolve-hold",{method:"POST",
          body:JSON.stringify({resolution,expected_hold_id:attempt.reviewId})});
        if(!current())return;
        if(result.ok!==true||Number(result.post_id)!==attempt.post||result.resolution!==resolution
          ||(published&&(result.post_status!=="posted"||result.resolved_holds!==1||result.can_retry!==false)))
          throw new Error("The server did not confirm this result.");
        toast(published?"Recorded as published from your check. No post or retry was sent."
          :"Recorded as not published. No retry or send was started.");
      }catch(e){
        if(!current())return;
        toast(e.status===403?"Only an owner or admin can record this result."
          :published&&["DELIVERY_RECEIPT_UNAVAILABLE","DELIVERY_REVISION_CHANGED"].includes(e.code)
          ?"This attempt no longer matches the saved post. The hold was kept."
          :e.status===409?"This attempt changed or is still running. Check the latest delivery record."
          :"Could not confirm that the check was saved. Reloading this delivery record without sending or retrying.");
      }
      if(current()){
        await loadPublishQueue(attempt.post);
        if(published&&attempt.postWorkspace&&sameView())await mergeTeamPosts();
        if(sameView()&&document.activeElement===document.body)
          document.getElementById("publish-queue").focus({preventScroll:true});
      }
    });
  }finally{
    activeDeliveryDecision=null;
    if(canceled&&current()&&btn?.isConnected&&!document.querySelector("dialog[open]"))btn.focus({preventScroll:true});
  }
}
async function retryPublish(postId,btn,returnScope){
  if(heldDeliveryPosts.has(Number(postId)))return toast("Delivery is unconfirmed. Review the original attempt before publishing again.");
  return withBusy(btn,async()=>{
    if(!(await askConfirm("Queue another publishing attempt for this post? The scheduler may send it when eligible.",{safeDefault:true})))return;
    try{const d=await beFetch("/api/queue/"+postId+"/retry",{method:"POST",body:"{}"});
      const detailNote=d.note?localizeServerError(d.note):"";
      toast(d.cleared>0?"Post queued for another publishing attempt.":(detailNote||"No new attempt was queued."));await loadPublishQueue(returnScope);
    }catch(e){
      toast(e.status===403?"Only an owner or admin can retry a team post."
        :e.code==="CHANNEL_HOLD"?"This channel or slot is on hold. Check the post in Queue."
        :e.status===409?"Delivery is unconfirmed. Review the original attempt before publishing again."
        :e.status===400?"This post is no longer eligible to retry."
        :"Could not queue another attempt. Refresh publishing status.");
      await loadPublishQueue(returnScope);
    }
  });
}
function focusInviteTarget(el){
  if(currentSection!=="team"||!el?.getClientRects().length)return;
  el.scrollIntoView({block:"center",behavior:"instant"});el.focus({preventScroll:true});
}
async function loadTeam(btn){if(btn)return withBusy(btn,()=>loadTeam());
  paintTeamLayout();
  const seq=++loadSeq.team,token=backend.token;
  if(!backend.token){renderTeam();return;}
  syncTeamInviteForm();
  const loading=()=>{
    if(!workspaceId)return;
    const name=workspaceName(workspaceId);
    document.getElementById("team-ws-name").textContent=name+" (workspace "+workspaceId+")";
    document.getElementById("team-status").textContent="Loading Team for "+name+"…";
    renderReviewPolicy(null,true);
    document.getElementById("ws-actions").hidden=true;
    document.getElementById("team-audit-wrap").hidden=true;
  };
  if(!currentTeamRoster())loading();
  document.getElementById("team-list").innerHTML=skeletonRows();
  document.getElementById("team-invite-out").replaceChildren();
  try{
    await loadWorkspaces();
    if(seq!==loadSeq.team||token!==backend.token)return;
    if(!workspaceId)throw new Error("Workspace not found.");
    const askedWs=workspaceId,session=teamInviteSession();
    if(!currentTeamRoster())loading();
    const d=await beFetch("/api/workspaces/"+askedWs+"/members");
    if(seq!==loadSeq.team||workspaceId!==askedWs||token!==backend.token||session!==teamInviteSession())return;
    if(Number(d.workspace?.id)!==Number(askedWs))throw new Error("The server returned a different workspace. Refresh Team.");
    teamMembers=d.members||[];myRole=d.role||myRole;
    teamOwnerInfo=Number.isInteger(d.owner_count)&&d.owner_count>0
      ?{workspace:askedWs,token,count:d.owner_count,primary:serverId(d.workspace?.owner_id)}:null;
    document.getElementById("team-ws-name").textContent=d.workspace.name+" (workspace "+d.workspace.id+")";
    auditLog=[];
    if(myRole==="admin"||myRole==="owner"){
      try{const a=await beFetch("/api/workspaces/"+askedWs+"/audit");
        if(seq!==loadSeq.team||workspaceId!==askedWs||token!==backend.token)return;
        auditLog=a.audit||[];}catch(e){if(seq!==loadSeq.team)return;auditLog=[];}
    }
    if(seq!==loadSeq.team||workspaceId!==askedWs||token!==backend.token||session!==teamInviteSession())return;
    teamInviteRoster={workspace:Number(askedWs),session,role:d.role,requiredApprovals:d.workspace.required_approvals};
  }catch(e){if(seq!==loadSeq.team)return;teamInviteRoster=null;renderTeam();
    if(inviteEntryFocus&&currentSection==="team")document.getElementById("team-invite-controls").hidden=true;
    document.getElementById("team-list").innerHTML=errorRow("Could not load the team.",e.message,"loadTeam");
    if(inviteEntryFocus&&currentSection==="team")focusInviteTarget(document.querySelector('#team-list [data-act="loadTeam"]'));
    return false;}
  renderTeam();
  if(inviteEntryFocus&&currentSection==="team"){
    inviteEntryFocus=false;
    focusInviteTarget(workspaceManager(workspaceId)?document.getElementById("team-invite-title"):teamInviteReturn.firstElementChild);
  }
  mergeTeamPosts();
  return true;
}
let nextWorkspaceRecheck=0,workspaceRecheckBusy=false;
async function refreshWorkspaceOnFocus(){
  if(!backend.token||document.visibilityState==="hidden"||document.querySelector("dialog[open]")
    ||workspaceRecheckBusy||Date.now()<nextWorkspaceRecheck)return;
  const active=document.querySelector(".section.active")?.id;
  if(!["s-team","s-queue","s-composer","s-accounts","s-connect","s-calendar"].includes(active))return;
  nextWorkspaceRecheck=Date.now()+1500;workspaceRecheckBusy=true;
  try{
    if(active==="s-team")await loadTeam();
    else{await loadWorkspaces();await mergeTeamPosts();}
  }catch(e){}finally{workspaceRecheckBusy=false;}
}
window.addEventListener("focus",refreshWorkspaceOnFocus);
document.addEventListener("visibilitychange",refreshWorkspaceOnFocus);
async function createWorkspace(btn){return withBusy(btn,()=>createWorkspaceInner());}
async function createWorkspaceInner(){
  const name=document.getElementById("team-new-ws").value.trim();
  if(!name)return toast("Enter a workspace name.");
  if(!backend.token)return toast("Sign in to the server first.");
  try{const d=await beFetch("/api/workspaces",{method:"POST",body:JSON.stringify({name:name})});
    workspaceId=d.workspace.id;void window.OmniAutomationsUI?.loadCustomers();try{localStorage.setItem("sm-workspace-id",String(workspaceId))}catch(e){}document.getElementById("team-new-ws").value="";
    const newWorkspace=workspaceId;
    const loaded=await loadTeam();await loadConnections();toast("Workspace created: "+name);
    if(loaded&&workspaceId===newWorkspace&&workspaceManager(workspaceId))focusInviteTarget(document.getElementById("team-invite-title"));
  }catch(e){toast("Could not create workspace: "+e.message);}
}
const INVITE_LINKS_KEY="sm-invite-links-v2";
const inviteScope=()=>backend.token?(inviteServer(backend.url)+"|"+String(backend.email||"").trim().toLowerCase()):"";
const inviteEmail=e=>String(e||"").trim().toLowerCase();
function inviteExpired(date){
  const ms=Date.parse(String(date||"").replace(" ","T").replace(/Z?$/,"Z"));
  return !Number.isFinite(ms)||ms<=Date.now();
}
function inviteLinkFor(wsId,token,server){
  return location.origin+location.pathname+"#team?invite_ws="+encodeURIComponent(wsId)
    +"&invite_token="+encodeURIComponent(token)+"&be="+encodeURIComponent(server);
}
function pendingInvites(){
  try{localStorage.removeItem("sm-pending-invites");
    const v=JSON.parse(sessionStorage.getItem(INVITE_LINKS_KEY)||"[]");
    return Array.isArray(v)?v.filter(x=>x?.token&&x.workspace_id&&x.scope&&x.revision&&!inviteExpired(x.expires_at)):[];}catch(e){return[];}
}
let transientInvite=null;
function savePendingInvite(inv){
  const list=pendingInvites().filter(x=>!(x.scope===inv.scope&&x.workspace_id===inv.workspace_id&&inviteEmail(x.email)===inviteEmail(inv.email)));
  transientInvite=inv;list.push(inv);
  try{sessionStorage.setItem(INVITE_LINKS_KEY,JSON.stringify(list.slice(-20)));}catch(e){}
}
function cachedInviteFor(member){
  if(!workspaceManager(workspaceId)||member?.status!=="invited"||!member.invite_revision||inviteExpired(member.invite_expires_at))return null;
  const scope=inviteScope();
  return [...pendingInvites(),transientInvite].find(x=>x&&x.scope===scope&&x.workspace_id===Number(workspaceId)
    &&inviteEmail(x.email)===inviteEmail(member.email)&&x.revision===member.invite_revision&&!inviteExpired(x.expires_at))||null;
}
function dropPendingInvite(wsId,email,revision){
  const scope=inviteScope(),matches=x=>x?.scope===scope&&x.workspace_id===Number(wsId)&&inviteEmail(x.email)===inviteEmail(email)
    &&(revision===undefined||x.revision===revision);
  if(matches(transientInvite))transientInvite=null;
  try{sessionStorage.setItem(INVITE_LINKS_KEY,JSON.stringify(pendingInvites().filter(x=>!matches(x))));}catch(e){}
}
function clearOutgoingInvites(scope){
  if(transientInvite?.scope===scope)transientInvite=null;
  try{sessionStorage.setItem(INVITE_LINKS_KEY,JSON.stringify(pendingInvites().filter(x=>x.scope!==scope)));}catch(e){}
}
function paintInviteOut(){
  const out=document.getElementById("team-invite-out");if(!out)return;
  out.replaceChildren();
  if(!workspaceManager(workspaceId))return;
  const pending=teamMembers.filter(m=>m.status==="invited"&&(workspaceRole(workspaceId)==="owner"||m.role!=="admin"));
  const chosen=pending.map(m=>({member:m,link:cachedInviteFor(m)})).filter(x=>x.link)
    .sort((a,b)=>b.link.saved_at-a.link.saved_at)[0];
  if(chosen){
    out.textContent="Invitation ready for "+chosen.member.email+" ("+chosen.member.role+"). No email was sent. ";
    out.append("Use Share by email or Copy invitation link on their member row.");
  }else if(pending.length)out.textContent="No current invitation link is saved in this tab. Use Replace link if you need a new one.";
}
function activeInviteCopy(request){
  return currentSection==="team"&&request.visit===inviteEntryVisit&&request.ws===Number(workspaceId)
    &&request.scope===inviteScope()&&workspaceManager(workspaceId);
}
async function verifiedInviteCopy(request){
  if(!activeInviteCopy(request))return null;
  const d=await beFetch("/api/workspaces/"+request.ws+"/members");
  if(!activeInviteCopy(request)||request.ws!==serverId(d.workspace?.id)||!["owner","admin"].includes(d.role))return null;
  const member=(d.members||[]).find(m=>serverId(m.id)===request.member&&inviteEmail(m.email)===request.email);
  if(!member||(d.role==="admin"&&["owner","admin"].includes(member.role)))return null;
  const inv=cachedInviteFor(member);
  if(!inv||inv.server!==inviteServer(backend.url)||(request.revision&&inv.revision!==request.revision))return null;
  if(!/^https?:$/.test(location.protocol))return null;
  return {revision:inv.revision,expires:Date.parse(String(inv.expires_at).replace(" ","T").replace(/Z?$/,"Z")),
    link:inviteLinkFor(request.ws,inv.token,inv.server)};
}
function closeInviteCopyRecovery(){
  const recovery=inviteCopyRecovery;
  if(!recovery)return;
  inviteCopyRecovery=null;clearTimeout(recovery.timer);
  if(recovery.field)recovery.field.value="";
  if(document.getElementById("ask-details").contains(recovery.panel))askDone(false);
}
window.addEventListener("pagehide",closeInviteCopyRecovery);
document.addEventListener("visibilitychange",()=>{if(document.hidden)closeInviteCopyRecovery();});
async function revealInviteCopy(request){
  if(!activeInviteCopy(request)||document.querySelector("dialog[open]"))return;
  const panel=document.createElement("div"),reveal=document.createElement("button"),status=document.createElement("p");
  panel.id="invite-copy-recovery";
  reveal.type="button";reveal.className="btn";reveal.textContent="Reveal link";
  status.className="sub";status.setAttribute("role","status");
  status.textContent="Only reveal on a private screen. Share the link with the invited email address only. No email was sent.";
  panel.append(status,reveal);
  const recovery={panel,field:null,timer:null};
  inviteCopyRecovery=recovery;
  reveal.addEventListener("click",()=>withBusy(reveal,async()=>{
    try{
      const current=await verifiedInviteCopy(request);
      if(inviteCopyRecovery!==recovery||!activeInviteCopy(request))return;
      if(!current){
        status.textContent="That invitation is no longer current. Close this dialog and refresh Team before trying again.";
        reveal.hidden=true;document.getElementById("ask-ok").focus();return;
      }
      const field=document.createElement("input");
      field.type="text";field.dir="ltr";field.readOnly=true;field.autocomplete="off";field.spellcheck=false;
      field.setAttribute("aria-label","Invitation link");
      field.value=current.link;recovery.field=field;
      status.textContent="The link is selected. Press Ctrl+C or Command+C, or touch and hold it to copy. No email was sent.";
      reveal.hidden=true;panel.append(field);field.focus();field.select();
      recovery.timer=setTimeout(closeInviteCopyRecovery,Math.min(60000,Math.max(0,current.expires-Date.now())));
    }catch{
      if(inviteCopyRecovery===recovery)status.textContent="Could not verify this invitation. Try Reveal link again.";
    }
  }));
  try{
    await askConfirm("This browser couldn’t copy the invitation automatically.",{details:panel,okLabel:"Close"});
  }finally{
    if(inviteCopyRecovery===recovery)closeInviteCopyRecovery();
  }
}
async function copyPendingInvite(email,btn){
  const request={email:inviteEmail(email),member:serverId(btn?.dataset.inviteCopy),ws:Number(workspaceId),
    scope:inviteScope(),visit:inviteEntryVisit};
  if(!request.member||!activeInviteCopy(request))return toast("Only an admin or owner can manage this invitation.");
  await withBusy(btn,async()=>{
    try{
      const verified=await verifiedInviteCopy(request);
      if(!activeInviteCopy(request))return;
      if(!verified){dropPendingInvite(request.ws,email);await loadTeam();return toast("This link is no longer available. Refresh or replace it from the member list.");}
      request.revision=verified.revision;
      try{
        if(!window.isSecureContext||!navigator.clipboard)throw new Error("Clipboard unavailable");
        await navigator.clipboard.writeText(verified.link);
      }catch{
        if(activeInviteCopy(request))await revealInviteCopy(request);
        return;
      }
      if(activeInviteCopy(request))toast("Invitation link copied. No email was sent.");
    }catch{if(activeInviteCopy(request))toast("Could not verify this invitation. Refresh before copying its link.");}
  });
  if(activeInviteCopy(request)&&btn?.isConnected&&document.activeElement===document.body)btn.focus({preventScroll:true});
}
async function emailPendingInvite(email,btn){
  const request={email:inviteEmail(email),member:serverId(btn?.dataset.inviteEmail),ws:Number(workspaceId),
    scope:inviteScope(),visit:inviteEntryVisit,revision:btn?.dataset.inviteRevision};
  if(!request.member||!request.revision||!activeInviteCopy(request))return toast("Only an admin or owner can manage this invitation.");
  let verified;
  try{verified=await withBusy(btn,()=>verifiedInviteCopy(request));}
  catch{if(activeInviteCopy(request))toast("Could not verify this invitation. Refresh before sharing it by email.");return;}
  if(!activeInviteCopy(request))return;
  if(!verified)return toast("This invitation has changed. Refresh Team before sharing it by email.");
  if(document.querySelector("dialog[open]"))return;
  const details=document.createElement("div"),status=document.createElement("p"),open=document.createElement("a");
  details.id="invite-email-review";
  status.className="sub";status.setAttribute("role","status");
  status.textContent="Your email app opens a draft addressed to "+request.email+". Review it there before sending. OmniSocial does not send an email.";
  open.className="btn";open.href="mailto:";open.textContent="Open email draft";
  details.append(status,open);
  const cutoff=Math.min(verified.expires,Date.now()+30_000);
  open.addEventListener("click",event=>{
    const member=teamMembers.find(m=>serverId(m.id)===request.member&&inviteEmail(m.email)===request.email);
    const current=cachedInviteFor(member);
    if(!activeInviteCopy(request)||!current||current.revision!==verified.revision||
       current.server!==inviteServer(backend.url)||Date.now()>=cutoff){
      event.preventDefault();
      status.textContent="This invitation is no longer current in this preview. Close it and try Share by email again.";
      return;
    }
    const recipient=encodeURIComponent(request.email).replace("%40","@");
    const subject=encodeURIComponent("OmniSocial workspace invitation");
    const body=encodeURIComponent("You’re invited to join an OmniSocial workspace. Open this link and sign in using the email address that received the invitation:\r\n\r\n"+verified.link);
    open.href="mailto:"+recipient+"?subject="+subject+"&body="+body;
    setTimeout(()=>{open.href="mailto:";},0);
  });
  await askConfirm("Share this workspace invitation by email?",{details,okLabel:"Close",safeDefault:true});
}
async function createInviteLink(email,role,replace,revision){
  const loaded=currentTeamInviteRoster(),ws=Number(workspaceId),scope=inviteScope(),server=inviteServer(backend.url);
  if(!loaded||!ws||!server||!scope)return toast("Wait for the selected workspace to load before creating an invitation link.");
  if(role==="admin"&&loaded.role!=="owner")return toast("Only an owner can invite an admin.");
  const stillCurrent=()=>loaded.session===teamInviteSession()&&Number(workspaceId)===ws&&scope===inviteScope();
  try{
    const d=await beFetch("/api/workspaces/"+ws+"/invite",{method:"POST",body:JSON.stringify({email,role,replace,...(replace?{revision}: {})})});
    if(!stillCurrent())return;
    if(!d.invite_token||!d.invite_revision)return toast("The server did not return a current link. Refresh the member list.");
    savePendingInvite({email,role,workspace_id:ws,token:d.invite_token,revision:d.invite_revision,
      expires_at:d.invite_expires_at,scope,server,saved_at:Date.now()});
    if(!replace)document.getElementById("team-email").value="";
    const refreshed=await loadTeam();
    if(!stillCurrent())return;
    if(refreshed&&currentTeamInviteRoster()){
      const member=teamMembers.find(m=>inviteEmail(m.email)===email&&m.invite_revision===d.invite_revision);
      if(member)focusInviteTarget(document.querySelector('#team-list [data-invite-copy="'+serverId(member.id)+'"]'));
    }
    toast(replace?"New link created. The previous link no longer works. No email was sent."
      :"Invitation link created. No email was sent.");
  }catch(e){
    if(!stillCurrent())return;
    if(e.status===409)await loadTeam();
    if(!stillCurrent())return;
    toast(replace&&e.status===400?"This server could not confirm safe link replacement. Update the backend or refresh Team."
      :e.status===400||e.status===409?e.message:"Could not create an invitation link.");
  }
}
async function inviteMember(btn){
  try{return await withBusy(btn,async()=>{
    const field=document.getElementById("team-email"),email=inviteEmail(field.value);
    if(!field.validity.valid||!email)return toast("Enter a valid email address.");
    return createInviteLink(email,document.getElementById("team-role").value,false);
  });}finally{syncTeamInviteForm();}
}
async function replacePendingInvite(memberId,btn){return withBusy(btn,async()=>{
  const ws=workspaceId,theScope=inviteScope();
  const member=teamMembers.find(m=>m.id===memberId&&m.status==="invited");
  if(!member||!workspaceManager(ws))return;
  if(!(await askConfirm("Replace the invitation link for "+member.email+"? The old link will stop working. No email will be sent.",{safeDefault:true})))return;
  if(ws!==workspaceId||theScope!==inviteScope()||!teamMembers.includes(member))return;
  return createInviteLink(member.email,member.role,true,member.invite_revision??null);
});}
async function acceptInvite(btn){return withBusy(btn,()=>acceptInviteInner());}
async function acceptInviteInner(){
  const wsId=document.getElementById("team-accept-ws").value.trim();
  const token=document.getElementById("team-accept-token").value.trim();
  if(!serverId(wsId)||!token)return toast("Enter the workspace number and invitation token.");
  if(!backend.token)return toast("Sign in or create an account with the intended email first.");
  if(incomingInvite?.server&&incomingInvite.server!==inviteServer(backend.url))
    return toast("This invitation is for a different server. Use the server shown in the invitation.");
  const scope=personalSyncScope(),epoch=authEpoch;
  const isCurrent=()=>scope===personalSyncScope()&&epoch===authEpoch&&
    document.getElementById("team-accept-ws").value.trim()===wsId&&
    document.getElementById("team-accept-token").value.trim()===token;
  const openJoinedWorkspace=async (role,already)=>{
    clearIncomingInvite();document.getElementById("team-accept-details").open=false;
    if(currentSection==="team")history.replaceState(null,"","#team");
    await switchWorkspace(wsId);
    if(scope===personalSyncScope()&&epoch===authEpoch)
      toast((already?"You are already a member of this workspace.":"Workspace joined.")+" Your role: "+role);
  };
  try{
    const d=await beFetch("/api/workspaces/"+wsId+"/accept",{method:"POST",body:JSON.stringify({token})});
    if(!isCurrent())return;
    if(!d.ok||Number(d.workspace_id)!==Number(wsId))return toast("The server did not confirm the requested workspace.");
    await openJoinedWorkspace(d.role,false);
  }catch(e){
    if(!isCurrent())return;
    if(e.status===400){
      try{
        // An invitation redeemed in another tab must stay invalid. Only open
        // the workspace if the current account independently has membership.
        const d=await beFetch("/api/workspaces");
        if(!isCurrent())return;
        const membership=(d.workspaces||[]).find(w=>Number(w.id)===Number(wsId)&&["owner","admin","editor","viewer"].includes(w.role));
        if(membership){await openJoinedWorkspace(membership.role,true);return;}
      }catch{}
    }
    if(isCurrent())toast(e.status===400?e.message:"Could not join the workspace. Check your server and try again.");
  }
}
const WORKSPACE_ROLE_LABEL={owner:"Owner",admin:"Admin",editor:"Editor",viewer:"Viewer"};
const workspaceName=id=>workspaces.find(x=>Number(x.id)===Number(id))?.name||"this workspace";
function roleChangeImpact(member,role){
  const impacts=[];
  if(["owner","admin"].includes(member.role)&&!["owner","admin"].includes(role))
    impacts.push("Their workspace social connections will be disconnected.");
  if(member.role!=="viewer"&&role==="viewer")
    impacts.push("Their assigned posts will be unassigned and their client share links revoked.");
  if(member.role==="owner"&&role!=="owner"&&Number(member.user_id)===currentTeamOwner()?.primary)
    impacts.push("Another owner will become primary, which can change server publishing access.");
  if(role==="owner")impacts.push("They will become a co-owner. The primary owner and publishing account stay unchanged.");
  return impacts.join(" ");
}
async function changeRole(memberId,role,el){
  const ws=workspaceId,scope=inviteScope(),member=teamMembers.find(m=>m.id===memberId&&m.status==="active");
  if(el&&member)el.value=member.role;
  if(workspaceRole(ws)!=="owner"||!member)return toast("Only a workspace owner can change roles.");
  if(!Object.hasOwn(WORKSPACE_ROLE_LABEL,role)||role===member.role)return;
  if(member.role==="owner"&&onlyWorkspaceOwner())return toast("Promote another owner before changing the only owner’s role.");
  const name=member.email||member.name;
  if(!(await askConfirm("Change "+name+" from "+WORKSPACE_ROLE_LABEL[member.role]+" to "+WORKSPACE_ROLE_LABEL[role]+
    " in "+workspaceName(ws)+"? "+roleChangeImpact(member,role),{safeDefault:true})))return;
  if(ws!==workspaceId||scope!==inviteScope()||!teamMembers.includes(member))return toast("The workspace changed. Confirm the member’s current role and try again.");
  if(el)el.disabled=true;
  try{
    await beFetch("/api/workspaces/"+ws+"/members/"+memberId,{method:"PUT",body:JSON.stringify({role,primary:false,from_role:member.role})});
    await loadTeam();toast(name+" is now "+WORKSPACE_ROLE_LABEL[role]+" in "+workspaceName(ws)+".");
  }catch(e){toast("Could not change role: "+e.message);await loadTeam();}
  finally{if(el)el.disabled=false;}
}
async function transferPrimaryOwner(memberId,btn){return withBusy(btn,async()=>{
  const ws=workspaceId,scope=inviteScope(),member=teamMembers.find(m=>m.id===memberId&&m.role==="owner"&&m.status==="active");
  if(!member||workspaceRole(ws)!=="owner"||Number(member.user_id)===currentTeamOwner()?.primary)return;
  if(!(await askConfirm("Make "+(member.email||member.name)+" primary owner of "+workspaceName(ws)+
    "? Other owners keep their role. This can change which account is authorized for server publishing.",{safeDefault:true})))return;
  if(ws!==workspaceId||scope!==inviteScope()||!teamMembers.includes(member))return;
  try{
    await beFetch("/api/workspaces/"+ws+"/members/"+memberId,{method:"PUT",body:JSON.stringify({role:"owner",primary:true,from_role:"owner"})});
    await loadTeam();toast("Primary owner changed for "+workspaceName(ws)+".");
  }catch(e){toast("Could not change the primary owner: "+e.message);}
});}
async function removeMember(memberId,email,btn,isInvite){
  const ws=workspaceId,scope=inviteScope();
  const target=teamMembers.find(m=>m.id===memberId);
  if(!target||!workspaceManager(workspaceId)||target.role==="owner"||
    target.role==="admin"&&workspaceRole(workspaceId)!=="owner")return toast("You cannot remove this member.");
  if((isInvite&&target.status!=="invited")||(!isInvite&&target.status!=="active"))return toast("The member list changed. Refresh Team.");
  const revision=target.invite_revision??null;
  if(!(await askConfirm(isInvite?email+": cancel the invitation? The link will stop working.":email+": remove from "+workspaceName(ws)+"? They will lose access. Their assigned posts will be unassigned, their workspace connections disconnected, and their share links revoked.",{safeDefault:true})))return;
  if(ws!==workspaceId||scope!==inviteScope()||!teamMembers.includes(target))return;
  if(btn)btn.disabled=true;
  try{
    const path="/api/workspaces/"+ws+(isInvite?"/invitations/":"/members/")+memberId;
    await beFetch(path,{method:"DELETE",...(isInvite?{body:JSON.stringify({revision})}:{})});
    if(ws!==workspaceId||scope!==inviteScope())return;
    if(isInvite)dropPendingInvite(ws,email,revision);
    await loadTeam();toast(isInvite?"Invitation canceled.":"Member removed.");
  }catch(e){
    if(ws!==workspaceId||scope!==inviteScope())return;
    if(isInvite&&(e.status===409||e.status===404))await loadTeam();
    if(ws===workspaceId&&scope===inviteScope())toast((isInvite?"Could not cancel invitation: ":"Could not remove member: ")+e.message);
  }
  finally{if(btn)btn.disabled=false;}
}

const OUTREACH_BLOCK_KEY="sm-outreach-opt-outs";
const outreachKey=brand=>normSearch(String(brand||"").trim().replace(/^@+/,"").replace(/\s+/g," "));
function cleanOutreachBlocks(entries){
  const map=new Map();
  for(const value of (Array.isArray(entries)?entries:[]).slice(0,10000)){
    const brand=normBrand(typeof value==="string"?value:value?.brand);
    if(!brand||hasBadChars(brand))continue;
    if(map.size>=5000&&!map.has(outreachKey(brand)))break;
    map.set(outreachKey(brand),{brand});
  }
  return [...map.values()];
}
let outreachBlocks=cleanOutreachBlocks(store.get(OUTREACH_BLOCK_KEY,[]));
let remoteOutreachBlocks=[],outreachBlockToken="";
window.addEventListener("storage",event=>{
  if(event.key!==OUTREACH_BLOCK_KEY)return;
  outreachBlocks=cleanOutreachBlocks(store.get(OUTREACH_BLOCK_KEY,[]));
  renderOutreach();renderDash();
});
function allOutreachBlocks(local=outreachBlocks){
  return cleanOutreachBlocks([...local,...(outreachBlockToken===backend.token?remoteOutreachBlocks:[])]);
}
const outreachBlockIndex=new WeakMap();
function blockKeys(rows){
  if(!outreachBlockIndex.has(rows))outreachBlockIndex.set(rows,new Set(rows.map(x=>outreachKey(x.brand))));
  return outreachBlockIndex.get(rows);
}
function isOutreachBlocked(brand){
  const key=outreachKey(brand);
  return !!key&&(blockKeys(outreachBlocks).has(key)
    ||(outreachBlockToken===backend.token&&blockKeys(remoteOutreachBlocks).has(key)));
}
async function fetchOutreachBlocks(){
  const token=backend.token;
  if(!token)return true;
  try{
    const data=await beFetch("/api/outreach/opt-outs");
    if(token!==backend.token||!Array.isArray(data.opt_outs))return false;
    remoteOutreachBlocks=cleanOutreachBlocks(data.opt_outs);
    outreachBlockToken=token;
    return true;
  }catch(e){return false;}
}
async function refreshOutreachBlocks(){
  if(await fetchOutreachBlocks()){renderOutreach();renderDash();}
}
async function allowOutreachStatus(brand){
  if(backend.token&&!await fetchOutreachBlocks()){
    toast("Could not check the server’s do-not-contact list. No contact status was changed.");return false;
  }
  if(isOutreachBlocked(brand)){toast(brand+" is on the do-not-contact list.");return false;}
  return true;
}
function renderOutreachBlocks(){
  let section=document.getElementById("outreach-opt-outs");
  if(!section){
    section=document.createElement("details");section.id="outreach-opt-outs";section.className="mb4";
    document.getElementById("outreach-list").after(section);
  }
  const rows=allOutreachBlocks();
  section.innerHTML='<summary>Do not contact ('+rows.length+')</summary>'+
    '<p class="sub">These stops apply across sending accounts and stay in place if you delete a brand record.</p>'+
    '<button type="button" class="ghost small" data-act="blockOutreachByName" data-ev="click">Add a do-not-contact brand</button>'+
    (rows.length?rows.map(({brand})=>`<div class="opt-out-row"><span>${esc(brand)}</span><button type="button" class="plain" data-act="setOutreachBlock" data-ev="click" data-args='["${escArg(brand)}",false]'>Remove stop for ${esc(brand)}</button></div>`).join("")
      :'<p class="hintline mt3">No brands on the do-not-contact list</p>');
}
function focusOutreachBlocks(){
  const section=document.getElementById("outreach-opt-outs");
  if(!section)return;
  section.open=true;
  section.scrollIntoView({behavior:scrollMotion(),block:"nearest"});
  section.querySelector("summary")?.focus({preventScroll:true});
}
// A palette selection is a record, not a substring query. Keep identity in
// memory only; the URL and persisted list never receive navigation state.
let exactOutreachResult=null;
document.getElementById("o-search").addEventListener("input",()=>{exactOutreachResult=null;});
function focusOutreachRecord(id,expectedBrand){
  const record=outreach.find(row=>row.id===id);
  const saved=store.get("sm-outreach",null);
  const baseline=JSON.stringify(outreach);
  if(!record||(expectedBrand!==undefined&&record.brand!==expectedBrand)||!Array.isArray(saved)||
      (JSON.stringify(saved)!==baseline&&JSON.stringify(sanitizeOutreach(saved))!==baseline)){
    toast("Outreach changed or could not be read. Reload before opening this brand.");
    return false;
  }
  if(needsWorkspaceSetup("outreach")){openSection("outreach");return true;}
  clearTimeout(_debTimers.renderOutreach);
  exactOutreachResult={id,brand:record.brand};
  document.getElementById("o-filter").value="";
  document.getElementById("o-search").value=record.brand;
  openSection("outreach");
  const title=document.querySelector("#outreach-list .item .text");
  if(title){
    title.scrollIntoView({block:"center",behavior:"instant"});
    title.focus({preventScroll:true});
  }
  return true;
}
function clearOutreachFilters(){
  const s=document.getElementById("o-search"),f=document.getElementById("o-filter");
  if(s)s.value="";if(f)f.value="";
  renderOutreach();
}
function saveManualSourceToContacts(payload,button){
  const container=button?.closest(".item")?.querySelector(".main")||button?.closest(".in-actions");
  const existing=container?.querySelector("[data-contact-save-feedback]");
  const result=window.OmniContacts?.saveManualSource?.(payload);
  if(result?.ok){
    existing?.remove();
    toast("Saved "+payload.name+" to this browser’s Contacts"+(payload.optedOut?" (Do not contact)":"")+".");
    return;
  }
  const copy={
    read:"Contact not saved. We couldn’t read the existing list. Reload and try again. Your source record is unchanged.",
    capacity:"Contact not saved. This browser has reached the 2,000-contact limit. Back up Contacts before removing old entries, then try again.",
    quota:"Contact not saved. Browser storage is full. Back up your data before freeing space, then try again.",
    write:"Contact not saved. Check that this browser allows storage, then try again."
  };
  const message=copy[result?.reason]||"Contact not saved. Contacts is unavailable. Reload and try again.";
  if(!container)return toast(message);
  const alert=existing||document.createElement("p");
  alert.className="hintline";
  alert.setAttribute("role","alert");
  alert.setAttribute("data-contact-save-feedback","");
  alert.textContent=message;
  if(!existing)container.append(alert);
}
function saveOutreachToContacts(id,button){
  const o=outreach.find(x=>x.id===id);if(!o)return toast("This brand no longer exists.");
  const blocked=isOutreachBlocked(o.brand);
  saveManualSourceToContacts({
    name:o.brand,
    handle:o.brand.startsWith("@")?o.brand:"",
    channel:"Instagram",
    source:"Outreach",
    stage:blocked?"opted_out":(o.status==="replied"?"qualified":"lead"),
    optedOut:blocked,
    tags:["outreach",o.status],
    note:[o.website_issue?"Website issue: "+o.website_issue:"",o.note?"Note: "+o.note:"",o.reply?"Reply: "+o.reply:""].filter(Boolean).join(" | ")
  },button);
}
function closeBlockedHistory(brand){
  const key=outreachKey(brand);
  const old=JSON.parse(JSON.stringify(outreach));
  let changed=false;
  outreach.forEach(o=>{
    if(outreachKey(o.brand)!==key||!["sent","followup","followup2"].includes(o.status))return;
    o.status="closed";o.statusDate=karachiDate();o.statusDates={...(o.statusDates||{}),closed:o.statusDate};changed=true;
  });
  if(changed&&!store.set("sm-outreach",outreach)){outreach=old;return false;}
  return true;
}
async function blockOutreachByName(){
  const entered=await askPrompt("Brand name or handle to mark Do not contact","");
  if(entered!==null)return setOutreachBlock(entered,true);
}
let changingOutreachBlock=false;
async function setOutreachBlock(value,blocked){
  const brand=normBrand(value);
  if(!brand||hasBadChars(brand))return toast("Enter a brand name or handle, not a link.");
  if(changingOutreachBlock)return;
  const currentToken=backend.token,key=outreachKey(brand);
  if(!(await askConfirm(blocked?"Stop contact with "+brand+" across all sending accounts? Existing history will be kept."
    :"Remove the do-not-contact stop for "+brand+"? Do this only if contact is appropriate again. Closed records stay closed.",
    {safeDefault:true})))return;
  if(currentToken!==backend.token)return toast("The signed-in account changed. No stop was changed.");
  if(changingOutreachBlock)return;
  changingOutreachBlock=true;
  try{
    if(blocked){
      if(!outreachBlocks.some(x=>outreachKey(x.brand)===key)&&outreachBlocks.length>=5000)
        return toast("The browser’s do-not-contact list is full.");
      const combined=cleanOutreachBlocks([...outreachBlocks,{brand}]);
      if(!store.set(OUTREACH_BLOCK_KEY,combined))return toast("Could not save the do-not-contact stop.");
      outreachBlocks=combined;closeBlockedHistory(brand);
    }else if(!closeBlockedHistory(brand))return toast("Could not close the existing record. The stop is still active.");
    if(currentToken){
      try{
        const result=await beFetch("/api/outreach/opt-outs",{method:"POST",body:JSON.stringify({brand,blocked})});
        if(currentToken!==backend.token||result.ok!==true||result.blocked!==blocked)
          throw new Error("The server did not confirm the change.");
        await fetchOutreachBlocks();
        if(currentToken!==backend.token)return;
        if(!blocked)remoteOutreachBlocks=remoteOutreachBlocks.filter(x=>outreachKey(x.brand)!==key);
      }catch(e){
        return toast(blocked?"Do not contact saved in this browser. Server sync failed.":"Could not remove the server stop. It is still active here.");
      }
    }
    if(!blocked){
      const next=outreachBlocks.filter(x=>outreachKey(x.brand)!==key);
      if(!store.set(OUTREACH_BLOCK_KEY,next))return toast("The stop could not be removed from this browser.");
      outreachBlocks=next;
    }
    toast(blocked?"Do not contact saved for "+brand+". No message was sent.":"Stop removed for "+brand+". Closed records stayed closed.");
  }finally{
    changingOutreachBlock=false;
    preserveFocus(()=>{renderOutreach();renderDash();});
  }
}

async function addOutreach(){
  const brandEl=document.getElementById("o-brand");
  const brand=normBrand(brandEl.value);
  if(!brand){brandEl.focus();return toast(/\/|:\/\//.test(brandEl.value)?"Enter a brand name or handle, not a profile URL.":"Enter the brand name.");} /* Cycle 34 (841) */
  if(charCount(brand)>120||charCount(preserveText(document.getElementById("o-issue").value))>1000 /* Cycle 32 (799) */) /* Cycle 18 (490) */
    return toast("Use at most 120 characters for the brand and 1,000 for the website issue."); /* Cycle 14 (384) */
  if(brand.startsWith("@")&&badHandleShape(brand))return toast("Enter a brand name or a valid @handle."); /* Cycle 37 (901) */
  if(hasBadChars(brandEl.value)||hasBadChars(document.getElementById("o-issue").value)) /* Cycle 36 (878) */
    return toast("Remove hidden control characters or paste plain text.");
  const from=document.getElementById("o-from"),sender=from.value;
  if(!savedOutreachAccounts().includes(sender)){
    from.focus();return toast("Choose a saved sending account before recording a message.");
  }
  if(!await allowOutreachStatus(brand))return;
  if(sender!==from.value||!savedOutreachAccounts().includes(sender))
    return toast("The sending account changed. Choose the correct account and try again.");
  // Cycle 7 (225): duplicate brand add nahi hota. Pehle confirm par
  // add ho jata tha, phir backend sync poora ruk jata tha.
  if(outreach.some(x=>normSearch(normBrand(x.brand))===normSearch(brand))) /* Cycle 27 (705) */
    return toast(brand+" is already on the list.");
  const dateEl=document.getElementById("o-date");
  const today=(dateEl&&dateEl.value)||karachiDate();
  if(!validDate(today)||today>karachiDate())return toast("Enter today’s date or an earlier message date."); /* Cycle 21 (562) */
  if(outreach.length>=5000)return toast("The brand list is full (5,000). Remove old entries first."); /* Cycle 34 (853) */
  outreach.push({id:uid(),brand:brand,from:sender,
    date:today,status:"sent",statusDate:today,statusDates:{sent:today},
    website_issue:preserveText(document.getElementById("o-issue").value),note:"",reply:"",next_action:""}); /* Cycle 32 (799) */
  if(!store.set("sm-outreach",outreach)){outreach.pop();return;}
  brandEl.value="";document.getElementById("o-issue").value="";
  if(dateEl)dateEl.value=karachiDate();
  renderOutreach();renderDash();brandEl.focus();
  toast("Sent message recorded for "+brand+". OmniSocial did not send it.");
}
function followUpLabel(o,due){
  if(!due)return "";
  const today=karachiDate();
  return (o.status==="sent"?"First follow-up":"Second follow-up")+" · "+
    (due<today?"Overdue":due===today?"Due today":"Upcoming")+" · "+due;
}
function overviewBrandHTML(o){
  const status=isOutreachBlocked(o.brand)?"Do not contact":
    followUpLabel(o,outreachDueDate(o))||((OUT_LABEL[o.status]||o.status)+" · "+(o.statusDate||o.date));
  return `<button type="button" class="item clickrow overview-brand" data-act="focusOutreachRecord" data-ev="click"
    data-args='[${numId(o.id)},"$datasetT"]' data-t="${esc(o.brand)}">
    <span class="main"><span class="sr-only">Open in Outreach: </span><span class="text dblock">${esc(o.brand)}</span>
    <span class="desc dblock">${esc(o.from||"No account recorded")}</span>
    <span class="desc dblock">${esc(status)}</span></span>
    <span aria-hidden="true">→</span></button>`;
}
function outreachHTML(o){
  const days=daysSince(o.date);
  const blocked=isOutreachBlocked(o.brand),due=outreachDueDate(o);
  const dueText=followUpLabel(o,due);
  const badgeCls=o.status==="replied"?"posted":o.status==="closed"?"closed":"ready";
  const showStatusDate=o.status!=="sent"||(o.statusDate&&o.statusDate!==o.date);
  return `<div class="item"><div class="main">
    <div class="meta"><span>${o.from?esc(o.from):"No account recorded"}</span><span>DM: ${esc(o.date)}</span><span>${days===0?"Today":plural(days,"day ago","days ago")}</span>
    <span class="badge ${badgeCls}">${OUT_LABEL[o.status]||esc(o.status)}</span>
    ${showStatusDate?`<span>${esc(OUT_LABEL[o.status]||o.status)}: ${esc(o.statusDate||o.date)}</span>`:""}
    ${blocked?'<span class="badge blocked">Do not contact</span>':due?`<span class="badge ${isDue(o)?"due":"ready"}">${dueText}</span>`:""}</div>
    <div class="text">${esc(o.brand)}</div>
    ${o.website_issue?`<div class="desc mt2">Website issue: ${esc(o.website_issue)}</div>`:""}
    ${o.note?`<div class="desc mt2">Note: ${esc(o.note)}</div>`:""}
    ${o.reply?`<div class="desc mt2">Reply: ${esc(o.reply)}</div>`:""}
    ${o.next_action?`<div class="desc mt2">Next step: ${esc(o.next_action)}</div>`:""}</div>
  <div class="acts acts-center">
    <select aria-label="${esc(o.brand)} status"${blocked?" disabled":""} data-fkey="out-status-${numId(o.id)}" data-act="setOutreachStatus" data-ev="change" data-args='[${numId(o.id)},"$value"]' class="wauto">
      ${OUT_ORDER.map(k=>`<option value="${k}"${o.status===k?" selected":""}>${OUT_LABEL[k]}</option>`).join("")}
    </select>
    <button type="button" class="plain" data-act="editOutreachDate" data-ev="click" data-args='[${numId(o.id)}]'>Change message date</button>
    ${blocked?'<button type="button" class="plain" data-act="focusOutreachBlocks" data-ev="click">Manage stop</button>':`<button type="button" class="plain" data-act="setOutreachBlock" data-ev="click" data-args='["${escArg(o.brand)}",true]'>Do not contact</button>`}
    <button type="button" class="plain" data-act="editOutreachNote" data-ev="click" data-args='[${numId(o.id)}]'>Add a note</button>
    <button type="button" class="plain" data-act="saveOutreachToContacts" data-ev="click" data-args='[${numId(o.id)},"$this"]'>Save to Contacts</button>
    <button type="button" class="plain danger-text" data-fkey="out-del-${numId(o.id)}" data-act="delOutreach" data-ev="click" data-args='[${numId(o.id)}]'>Delete</button></div></div>`;
}
function renderOutreach(){
  const el=document.getElementById("outreach-list");
  const restoreTitle=exactOutreachResult&&document.activeElement===el.querySelector(".item .text");
  const q=searchFold(((document.getElementById("o-search")||{}).value||"").trim()).replace(/^@+/,""); /* Cycle 21 (558) + Cycle 26 (682) */
  const filter=document.getElementById("o-filter");
  if(!filter.querySelector('[value="blocked"]'))filter.add(new Option("Do not contact","blocked"));
  const f=filter.value||"";
  const sort=(document.getElementById("o-sort")||{}).value||"due";
  if(exactOutreachResult&&(f||document.getElementById("o-search").value!==exactOutreachResult.brand))exactOutreachResult=null;
  let list=exactOutreachResult?outreach.filter(o=>o.id===exactOutreachResult.id&&o.brand===exactOutreachResult.brand):
    [...outreach].filter(o=>(!q||searchFold(o.brand) /* Cycle 32 (811) */.replace(/^@+/,"").includes(q)||searchFold(String(o.from||"")) /* Cycle 32 (811) */.includes(q) /* Cycle 26 (682) */||searchFold([o.website_issue,o.note,o.reply,o.next_action,OUT_LABEL[o.status]||"",o.date||"",o.statusDate||""].join(" ")) /* Cycle 32 (811) */.includes(q) /* Cycle 26 (682) */) /* Cycle 16 (442) + Cycle 18 (492) */&&(!f||(f==="due"?isDue(o):f==="blocked"?isOutreachBlocked(o.brand):o.status===f)));
  if(sort==="new")list.sort((a,b)=>b.id-a.id);
  else if(sort==="old")list.sort((a,b)=>a.id-b.id);
  else if(sort==="brand")list.sort((a,b)=>a.brand.localeCompare(b.brand)||a.id-b.id); /* Cycle 18 (491) */
  else list.sort((a,b)=>(outreachDueDate(a)||"9999").localeCompare(outreachDueDate(b)||"9999")||b.id-a.id);
  const shownOut=list.slice(0,200); /* Cycle 34 (853): 5,000 card mobile par nahi bantay */
  setCount("o-count",shownOut.length+" / "+plural(outreach.length,"brand","brands")+" shown"+(list.length>shownOut.length?"; export CSV from Library for all records":""));
  el.innerHTML=list.length?shownOut.map(outreachHTML).join(""):
    outreach.length?'<div class="empty"><b>No results match these filters</b> Clear search or select All statuses.<div class="emptyact"><button type="button" class="ghost" data-act="clearOutreachFilters" data-ev="click">Clear filters</button></div></div>':
    '<div class="empty"><b>No brands yet</b> Add a brand you contacted above.</div>';
  if(exactOutreachResult&&shownOut.length){
    const title=el.querySelector(".item .text");
    title.tabIndex=-1;
    title.setAttribute("role","heading");
    title.setAttribute("aria-level","2");
    if(restoreTitle)title.focus({preventScroll:true});
  }
  renderOutreachBlocks();
}
const OUTREACH_NOTE_FIELDS=[
  ["website_issue","Website issue",1000],["note","Note",1000],
  ["reply","Reply",1000],["next_action","Next step",500]
];
function outreachNoteSnapshot(){
  try{
    const saved=outreachDeleteSnapshot();
    return saved&&!unreadableStorage.has(OUTREACH_BLOCK_KEY)
      ? {...saved,blocks:localStorage.getItem(OUTREACH_BLOCK_KEY)} : null;
  }catch{return null;}
}
function outreachScopeMatches(expected){
  try{return outreachMutationScope()===expected;}catch{return false;}
}
async function recoverOutreachNote(values,scope,message){
  if(!outreachScopeMatches(scope))return toast("The browser account changed. The note was not saved.");
  const field=document.createElement("textarea");
  field.rows=6;field.readOnly=true;field.setAttribute("aria-label","Unsaved Outreach note");
  field.value=OUTREACH_NOTE_FIELDS.filter(([key])=>Object.hasOwn(values,key))
    .map(([key,label])=>label+": "+values[key]).join("\n\n");
  const checkScope=()=>{
    if(outreachScopeMatches(scope))return;
    field.value="";
    if(document.getElementById("ask-details").contains(field))askDone(false);
  };
  window.addEventListener("storage",checkScope);
  window.addEventListener("omni:inbox-context-change",checkScope);
  try{
    const review=askConfirm(message,{details:field,okLabel:"Close"});
    if(field.isConnected){field.focus();field.select();}
    await review;
  }finally{
    field.value="";
    window.removeEventListener("storage",checkScope);
    window.removeEventListener("omni:inbox-context-change",checkScope);
  }
}
async function editOutreachNote(id){
  const o=outreach.find(x=>x.id===id);
  if(!o||currentSection!=="outreach")return;
  const reviewed=outreachNoteSnapshot(),stopped=isOutreachBlocked(o.brand);
  if(!reviewed)return outreachDeleteChanged();
  const values={};
  const questions=[o.brand+": what was the website issue?","Note","What was their reply?","Next step"];
  for(let i=0;i<OUTREACH_NOTE_FIELDS.length;i++){
    const [key]=OUTREACH_NOTE_FIELDS[i];
    const value=await askPrompt(questions[i],o[key]||"");
    if(value===null)return;
    values[key]=value;
    if(!outreachScopeMatches(reviewed.scope))return toast("The browser account changed. The note was not saved.");
    const latest=outreachNoteSnapshot();
    if(currentSection!=="outreach"||!outreach.includes(o)||!latest||latest.raw!==reviewed.raw||
        latest.view!==reviewed.view||latest.blocks!==reviewed.blocks||stopped!==isOutreachBlocked(o.brand)){
      return recoverOutreachNote(values,reviewed.scope,
        "Nothing was saved. Outreach changed while you were editing. Copy your unsaved text, then reload Outreach and reopen this brand.");
    }
  }
  if(OUTREACH_NOTE_FIELDS.some(([key,,limit])=>charCount(preserveText(values[key]))>limit))
    return toast("Use up to 1,000 characters for the issue, note and reply, and 500 for the next action. Nothing was saved.");
  if(Object.values(values).some(hasBadChars))
    return toast("Remove hidden control characters. Nothing was saved.");
  const fields=Object.fromEntries(Object.entries(values).map(([key,value])=>[key,preserveText(value)]));
  const next=outreach.map(row=>row===o?{...row,...fields}:row);
  if(!store.set("sm-outreach",next))return recoverOutreachNote(values,reviewed.scope,
    "The note could not be saved. Copy your unsaved text before trying again.");
  outreach=next;
  renderOutreach();renderDash();toast("Note saved.");
}
async function setOutreachStatus(id,status){
  const o=outreach.find(x=>x.id===id);if(!o)return toast("This brand no longer exists.");
  if(!OUT_ORDER.includes(status)||o.status===status){renderOutreach();return;}
  const reviewed=outreachDeleteSnapshot();
  const stillCurrent=()=>{
    if(!reviewed||currentSection!=="outreach"||!outreach.includes(o))return false;
    const current=outreachDeleteSnapshot();
    return !!current&&current.raw===reviewed.raw&&current.view===reviewed.view&&current.scope===reviewed.scope;
  };
  const changed=()=>{renderOutreach();outreachDeleteChanged();};
  if(!stillCurrent())return changed();
  if(!await allowOutreachStatus(o.brand)){renderOutreach();return;}
  if(!stillCurrent())return changed();
  const wasClosed=o.status==="closed";
  if(wasClosed&&["sent","followup","followup2"].includes(status)){
    if(!(await askConfirm(o.brand+(status==="sent"?" is closed. Start a new attempt and reset the follow-up dates?":" is closed. Reopen this record and resume follow-up reminders?"),{safeDefault:true}))){ /* Cycle 17 (470) + Cycle 30 (754) */
      renderOutreach();return;
    }
    if(!stillCurrent())return changed();
    if(!await allowOutreachStatus(o.brand)){renderOutreach();return;}
  }
  if(!stillCurrent())return changed();
  // A stop written in another tab may not have delivered its storage event yet.
  try{
    const saved=JSON.parse(localStorage.getItem(OUTREACH_BLOCK_KEY)??"[]");
    if(unreadableStorage.has(OUTREACH_BLOCK_KEY)||!Array.isArray(saved))
      throw new Error("Cannot check saved stops");
    const freshStops=cleanOutreachBlocks(saved);
    if(blockKeys(freshStops).has(outreachKey(o.brand))){
      outreachBlocks=freshStops;renderOutreach();renderDash();
      return toast(o.brand+" is on the do-not-contact list.");
    }
  }catch{
    renderOutreach();return toast("Could not check the browser’s do-not-contact list. No contact status was changed.");
  }
  const before=JSON.parse(JSON.stringify(o));
  const today=karachiDate(); /* Cycle 21 (562) */
  if(!o.statusDates||typeof o.statusDates!=="object")o.statusDates={sent:o.date};
  /* Cycle 21 (561): peeche status theek karna nayi DM nahi hai;
     asal DM tareekh waisi rehti hai, sirf band brand dobara
     shuru karne par nayi tareekh lagti hai */
  if(status==="sent"&&!wasClosed){
    o.date=o.statusDates.sent||o.date;o.statusDates.sent=o.date;o.statusDate=o.date;
  }else if(status==="sent"){
    o.date=today;o.statusDates={sent:today};o.statusDate=today; /* Cycle 30 (754) */
  }else{
    const back=OUT_ORDER.indexOf(status)<OUT_ORDER.indexOf(before.status);
    const when=back&&validDate(o.statusDates[status])?o.statusDates[status]:today;
    o.statusDates[status]=when;o.statusDate=when;
  }
  o.status=status;
  if(!store.set("sm-outreach",outreach)){Object.assign(o,before);renderOutreach();return;}
  preserveFocus(()=>{renderOutreach();renderDash();});
  toast(o.brand+": "+OUT_LABEL[status]+" ("+o.statusDate+")"); /* Cycle 30 (754): peeche wala status apni asal tareekh kehta hai */
}
async function editOutreachDate(id){
  const o=outreach.find(x=>x.id===id);if(!o)return;
  const val=await askPrompt(o.brand+": when was the message sent? Use YYYY-MM-DD.",o.date);
  if(val===null)return;
  const ds=val.trim();
  if(!validDate(ds))return toast("Enter a valid date in YYYY-MM-DD format.");
  if(ds>karachiDate())return toast("The message date cannot be in the future."); /* Cycle 21 (562) */
  /* Cycle 21 (561): DM tareekh follow-up/jawab se aagay nahi jati */
  const laterDates=o.statusDates?Object.entries(o.statusDates).filter(([k,v])=>k!=="sent"&&validDate(v)).map(([,v])=>v):[];
  if(laterDates.some(v=>ds>v))return toast("The message date must precede the follow-up or reply.");
  const before=JSON.parse(JSON.stringify(o));
  o.date=ds;
  if(!o.statusDates||typeof o.statusDates!=="object")o.statusDates={};
  o.statusDates.sent=ds;
  if(o.status==="sent")o.statusDate=ds;
  if(!store.set("sm-outreach",outreach)){Object.assign(o,before);return;}
  renderOutreach();renderDash();
  toast("Message date updated to "+ds+" for "+o.brand+". Follow-ups use this date.");
}
function outreachMutationScope(){
  return JSON.stringify([personalSyncScope(),localStorage.getItem("sm-local-owner"),localStorage.getItem("sm-backend")]);
}
// Outreach records are shared across tabs. Never change a different saved list
// or browser owner/session than was reviewed.
function outreachDeleteSnapshot(){
  try{
    if(storageRecoveryPending||unreadableStorage.has("sm-outreach")||localStorage.getItem("sm-save-marker")!==null)
      return null;
    const raw=localStorage.getItem("sm-outreach"),view=JSON.stringify(outreach);
    if(raw!==view){
      const saved=JSON.parse(raw??"[]");
      if(!Array.isArray(saved)||saved.length!==outreach.length||JSON.stringify(sanitizeOutreach(saved))!==view)
        return null;
    }
    return {raw,view,scope:outreachMutationScope()};
  }catch{return null;}
}
function outreachDeleteChanged(){
  toast("Outreach changed or could not be read. Reload Outreach before trying again.");
}
async function delOutreach(id){
  const record=outreach.find(x=>x.id===id);
  if(!record)return;
  const before=outreachDeleteSnapshot();
  if(!before)return outreachDeleteChanged();
  const sender=record.from?" ("+record.from+")":"";
  if(!await askConfirm("Delete the Outreach record for "+record.brand+sender+
      "? Original messages and any do-not-contact stop won’t change.",{safeDefault:true,okLabel:"Delete"}))return;
  const current=outreachDeleteSnapshot(),i=outreach.indexOf(record);
  if(currentSection!=="outreach"||i<0||!current||current.raw!==before.raw||current.view!==before.view||current.scope!==before.scope)
    return outreachDeleteChanged();
  const next=outreach.filter(row=>row!==record);
  if(!store.set("sm-outreach",next))return;
  outreach=next;
  preserveFocus(()=>{renderOutreach();renderDash();});
  toast("Outreach record deleted.",()=>{
    const saved=outreachDeleteSnapshot();
    if(!saved||saved.scope!==before.scope||outreach.some(row=>row.id===id||outreachKey(row.brand)===outreachKey(record.brand)))
      return outreachDeleteChanged();
    const restored=outreach.slice();restored.splice(Math.min(i,restored.length),0,record);
    if(store.set("sm-outreach",restored)){outreach=restored;renderOutreach();renderDash();}
  });
}

// ---- Manual inbox: user-recorded comments and DMs, no provider delivery ----
/* Cycle 37 (905): only saved exact receiving accounts are usable. */
function inboxAccounts(platform){
  const accounts=[...PLATFORMS.filter(a=>basePlatform(a.name)===platform).map(a=>a.user),
    ...connections.filter(a=>a.platform===platform&&a.status==="connected").map(a=>a.handle)];
  return accounts.filter((h,i)=>h&&!isPlaceholderHandle(h)&&accounts.findIndex(v=>sameAccount(v,h))===i);
}
function renderInboxAccountSelect(keep){
  const sel=document.getElementById("in-account");if(!sel)return;
  const plat=document.getElementById("in-platform").value;
  const accounts=inboxAccounts(plat);
  const cur=keep?accounts.find(h=>sameAccount(h,sel.value)):"";
  sel.innerHTML='<option value="">Choose a receiving account</option>'
    +accounts.map(h=>`<option value="${esc(h)}">${esc(h)}${STARTER_ACCOUNTS.some(a=>basePlatform(a.name)===plat&&sameAccount(a.user,h))?" (starter account)":""}</option>`).join("");
  sel.value=cur||"";
  const add=document.getElementById("in-add-account"),hint=document.getElementById("in-account-hint");
  if(add)add.textContent=accounts.length?"Add another receiving account":"Add receiving account";
  if(hint){hint.hidden=Boolean(accounts.length);hint.textContent="Add a local account for "+plat+". You do not need to connect it.";}
}
window.__renderInboxAccount=renderInboxAccountSelect;
function inboxLabel(x){
  if(x.status==="replied"&&!x.reply_confirmed)return "Reply status unverified";
  if(x.reply&&!x.reply_confirmed&&x.status!=="closed")return "Reply draft saved";
  return INBOX_LABEL[x.status]||"New";
}
function inboxReceivingKey(x){
  return x.platform+"|"+String(x.account||"").trim().replace(/^@+/,"").normalize("NFC").toLowerCase();
}
// Reader and capture share one address. Keep private text and handles out of history.
const INBOX_PAGE_SIZE=200; /* Cycle 34 (853): cap rendered rows, not reachable records. */
let inboxPage=0,inboxFilterKey=null,focusInboxPage=false;
let inboxAppliedDates={from:"",to:""};
function inboxView(){
  return location.hash==="#inbox" ? history.state?.manualInbox : undefined;
}
function inboxHasReaderParent(){
  return Boolean(inboxView())&&history.state?.manualInboxHasReaderParent===true;
}
function inboxCaptureSnapshot(){
  if(inboxView()!=="capture"||!document.getElementById("s-inbox").classList.contains("active"))return null;
  return JSON.stringify([inboxCaptureVisit,backend.url,backend.token,workspaceId,sessionUserId,
    ...["platform","account","sender","message","type","date"].map(id=>document.getElementById("in-"+id).value)]);
}
function openInboxView(view){
  if(!canUseManualInbox())return;
  inboxCaptureVisit++;
  const previous=inboxView();
  // Keep the exact reader behind a capture. Replacing that capture on save
  // preserves the same parent; never put a handle or message into history.
  const fromReader=view==="capture"&&Boolean(numId(previous));
  const method=previous&&!fromReader?"replaceState":"pushState";
  history[method]({...history.state,manualInbox:view,manualInboxHasReaderParent:fromReader||inboxHasReaderParent()},"",location.href);
  renderInbox();
  const target=document.getElementById(view==="capture"?"in-platform":"in-reader-title");
  target?.focus({preventScroll:true});
  document.querySelector("#inbox-list [aria-current]")?.scrollIntoView({block:"nearest"});
  (view==="capture"?target:document.getElementById("in-back"))?.scrollIntoView({block:"nearest"});
}
function closeInboxView(){
  if(inboxView()){inboxCaptureVisit++;history.back();}
}
function wireInboxReader(){
  const screen=document.getElementById("s-inbox"),list=document.getElementById("inbox-list");
  document.getElementById("in-log").addEventListener("click",()=>openInboxView("capture"));
  document.getElementById("in-cancel").addEventListener("click",closeInboxView);
  document.getElementById("in-reader").addEventListener("click",e=>{
    if(e.target.closest("#in-back"))closeInboxView();
  });
  list.addEventListener("click",e=>{
    const row=e.target.closest("[data-inbox-id]");
    if(row)openInboxView(numId(row.dataset.inboxId));
  });
  document.getElementById("in-pages").addEventListener("click",e=>{
    const button=e.target.closest("button[data-page-step]");
    if(!button||button.disabled)return;
    inboxPage+=Number(button.dataset.pageStep);
    if(inboxView()){focusInboxPage=true;closeInboxView();return;}
    renderInbox();
    list.querySelector("[data-inbox-id]")?.focus();
  });
  screen.addEventListener("keydown",e=>{
    if(e.key!=="Escape"||e.defaultPrevented||e.isComposing||!inboxView()
       ||e.target.matches("select,input[type=search]")||document.querySelector("dialog[open]"))return;
    e.preventDefault();
    closeInboxView();
  });
  window.addEventListener("popstate",()=>{
    if(!screen.classList.contains("active")||location.hash!=="#inbox"||history.state?.omniMore)return;
    const previous=screen.dataset.inboxView;
    if(previous===String(inboxView()||""))return;
    inboxCaptureVisit++;
    renderInbox();
    const pageTarget=focusInboxPage?list.querySelector("[data-inbox-id]"):null;
    focusInboxPage=false;
    const target=inboxView()==="capture"?document.getElementById("in-platform")
      :inboxView()?document.getElementById("in-reader-title")
      :previous==="capture"?document.getElementById("in-log")
      :list.querySelector('[data-inbox-id="'+numId(previous)+'"]');
    (pageTarget||target||document.getElementById("in-search")).focus();
  });
}

function renderInboxMessage(x){
  const action=(name,label,style="plain")=>
    `<button type="button" class="${style}" data-act="${name}" data-ev="click" data-args='[${numId(x.id)}${name==="saveInboxToContacts"?',"$this"':""}]'>${label}</button>`;
  const statusAction=x.status==="new"?"Mark read":x.status==="closed"?"Reopen":"Close";
  const recorded=x.reply_confirmed;
  const canRecord=x.reply&&!recorded&&x.account&&x.sender;
  return `<div class="in-line">
    <button type="button" class="plain" id="in-back">${inboxHasReaderParent()?"Back to previous message":"Back to messages"}</button>
    ${action("cycleInbox",statusAction,"ghost")}</div>
    <h2 id="in-reader-title" tabindex="-1">${esc(x.sender||"Sender not recorded")}</h2>
    <p class="in-meta">${esc(x.platform)} · ${esc(x.account||"Account not recorded")} · ${esc(INBOX_TYPES[x.message_type]||"Unspecified")} · <time>${esc(x.received_at)}</time></p>
    <p class="in-status">${esc(inboxLabel(x))}</p>
    <p class="in-body" dir="auto">${esc(x.message)}</p>
    <div class="in-response">
      ${x.reply?`<h3>${recorded?"Reply recorded as sent":"Reply draft"}</h3>
      <p class="in-body" dir="auto">${esc(x.reply)}</p>`:""}
      <p class="in-meta">${recorded?"Recorded manually. Delivery isn’t verified.":x.reply?"Copy the reply and send it in the original app before recording it here.":"Drafts stay here. Send replies in the original app."}</p>
      <div class="in-actions">
      ${x.reply?action("copyInboxReply","Copy reply","btn"):""}
      ${!recorded?action("replyInbox",x.reply?"Edit reply draft":"Write reply draft",x.reply?"ghost":"btn"):""}
      ${canRecord?action("recordInboxReply","Record as sent","ghost"):""}
      </div>
    </div>
    <div class="in-actions">
      ${action("saveInboxToContacts","Save to Contacts")}
      ${!recorded?action("editInboxAccount","Change account"):""}
      ${action("delInbox","Delete","plain danger-text")}
    </div>`;
}

function inboxResult(x,selected){
  const snippet=Array.from(x.message.slice(0,240)).slice(0,120).join("");
  return `<button type="button" class="in-result" data-inbox-id="${numId(x.id)}" aria-controls="in-reader"
    ${x.id===selected?'aria-current="true"':""}>
    <span class="in-line"><strong>${esc(x.sender||"Sender not recorded")}</strong>
    <span class="in-status">${esc(inboxLabel(x))}</span></span>
    <span class="in-meta">${esc(x.platform)} · ${esc(x.account||"Account not recorded")}</span>
    <span class="in-snippet" dir="auto">${esc(snippet)}${snippet.length<x.message.length?"…":""}</span>
    <span class="in-meta">${esc(INBOX_TYPES[x.message_type]||"Unspecified")} · ${esc(x.received_at)}</span>
  </button>`;
}

function ensureInboxControls(){
  const sender=document.getElementById("in-sender");
  if(document.getElementById("in-type"))return;
  const extra=document.createElement("div");extra.className="grow160";
  extra.innerHTML='<label class="flabel" for="in-type">Message type</label><select id="in-type"><option value="dm">Direct message</option><option value="comment">Comment</option></select>';
  sender.parentElement.before(extra);
  const date=document.createElement("div");date.className="grow160";
  date.innerHTML='<label class="flabel" for="in-date">Received date</label><input type="date" id="in-date">';
  sender.parentElement.before(date);
  const inDate=date.querySelector("input");inDate.max=karachiDate();inDate.value=karachiDate();
  const setup=document.createElement("button");setup.type="button";setup.id="in-add-account";setup.className="plain inbox-manage-accounts";
  setup.textContent="Add receiving account";
  const hint=document.createElement("p");hint.id="in-account-hint";hint.className="hintline";hint.hidden=true;
  const select=document.getElementById("in-account");
  select.setAttribute("aria-describedby",hint.id);select.after(hint,setup);
  const filter=document.createElement("select");filter.id="in-account-filter";filter.setAttribute("aria-label","Filter by receiving account");
  filter.addEventListener("change",renderInbox);document.getElementById("in-filter").after(filter);
  const kind=document.createElement("select");kind.id="in-kind";kind.setAttribute("aria-label","Filter inbox by message type");
  kind.innerHTML='<option value="">All message types</option><option value="comment">Comments</option><option value="dm">Direct messages</option><option value="unknown">Unspecified</option>';
  kind.addEventListener("change",renderInbox);filter.after(kind);
  const dates=document.createElement("details");dates.id="in-date-range";
  dates.innerHTML=`<summary>Received date <span class="meta-text" id="in-date-caption"></span></summary>
    <div class="in-date-fields">
      <label class="flabel">Start date<input type="date" id="in-from-date" aria-describedby="in-date-error"></label>
      <label class="flabel">End date<input type="date" id="in-to-date" aria-describedby="in-date-error"></label>
      <p class="meta-text" id="in-date-error" role="status" hidden></p>
    </div>`;
  dates.addEventListener("change",renderInbox);kind.after(dates);
  const count=document.getElementById("in-count"),result=document.createElement("div");
  result.className="in-filter-summary";count.before(result);result.append(count);
  const clear=document.createElement("button");clear.type="button";clear.className="plain";clear.id="in-clear";clear.textContent="Clear filters";
  clear.hidden=true;clear.addEventListener("click",clearInboxFilters);result.append(clear);
  const pages=document.createElement("div");pages.id="in-pages";pages.setAttribute("role","group");pages.setAttribute("aria-label","Message pages");pages.hidden=true;
  document.getElementById("inbox-list").before(pages);
  wireInboxReader();
}
function addInbox(){
  ensureInboxControls();
  const msgEl=document.getElementById("in-message"),senderEl=document.getElementById("in-sender"),accountEl=document.getElementById("in-account");
  const message=msgEl.value,platform=document.getElementById("in-platform").value,senderVal=senderEl.value.trim();
  const inAccount=inboxAccounts(platform).find(h=>sameAccount(h,accountEl.value));
  const received=document.getElementById("in-date").value;
  if(!hasVisible(message)){msgEl.focus();return toast("Enter the message.");}
  if(!inAccount){
    if(!inboxAccounts(platform).length){
      document.getElementById("in-add-account").focus();
      return toast("Add a receiving account for "+platform+" first. No message was logged.");
    }
    accountEl.focus();return toast("Choose the exact receiving account.");
  }
  if(!hasVisible(senderVal)){senderEl.focus();return toast("Enter the sender name or handle.");}
  if(charCount(message)>5000||charCount(senderVal)>120)
    return toast("Use at most 5,000 characters for the message and 120 for the sender’s name.");
  if(hasBadChars(message)||hasBadChars(senderVal))return toast("Remove hidden control characters from the message or name.");
  /* Cycle 37 (905): a manually recorded sender is a name or handle, not a profile URL. */
  if(linkLikeAccount(senderVal)||/^@+$/.test(senderVal)||invisibleHandle(senderVal)||(senderVal.startsWith("@")&&badHandleShape(senderVal)))
    return toast("Enter a sender name or handle, not a URL or an empty @.");
  if(!validDate(received)||received>karachiDate())return toast("Enter today’s date or an earlier received date.");
  if(inbox.length>=5000)return toast("The inbox is full (5,000 messages). Remove old messages first."); /* Cycle 34 (853) */
  if(!canUseManualInbox({write:true}))return;
  const saved={id:uid(),platform,account:inAccount,sender:senderVal,message,
    message_type:document.getElementById("in-type").value,reply:"",reply_confirmed:false,status:"new",received_at:received}; /* Cycle 21 (562) */
  inbox.unshift(saved);
  if(!store.set("sm-inbox",inbox)){inbox.shift();return;}
  msgEl.value="";senderEl.value="";
  const fromReader=inboxHasReaderParent();
  clearInboxFilters();renderNavCounts();
  if(fromReader)openInboxView(saved.id);
  else closeInboxView();
  toast("Added to the manual inbox.");
}
function clearInboxFilters(){
  const returnFocus=document.activeElement?.id==="in-clear";
  for(const id of ["in-search","in-filter","in-account-filter","in-kind","in-from-date","in-to-date"]){
    const field=document.getElementById(id);if(field)field.value="";
  }
  inboxAppliedDates={from:"",to:""};inboxPage=0;
  renderInbox();
  if(returnFocus)document.getElementById("in-search")?.focus();
}
function inboxDateRange(){
  const start=document.getElementById("in-from-date"),end=document.getElementById("in-to-date");
  const from=start.value,to=end.value;
  const invalidStart=start.validity.badInput||Boolean(from&&!validDate(from));
  const invalidEnd=end.validity.badInput||Boolean(to&&!validDate(to));
  const reversed=!invalidStart&&!invalidEnd&&from&&to&&from>to;
  const error=document.getElementById("in-date-error");
  const problem=invalidStart||invalidEnd?"Enter a valid received date.":reversed?"End date must be on or after the start date.":"";
  error.hidden=!problem;error.textContent=problem?problem+" Still showing the last valid range.":"";
  start.removeAttribute("aria-invalid");end.removeAttribute("aria-invalid");
  if(invalidStart)start.setAttribute("aria-invalid","true");
  if(invalidEnd||reversed)end.setAttribute("aria-invalid","true");
  if(!problem)inboxAppliedDates={from,to};
  const applied=inboxAppliedDates;
  document.getElementById("in-date-caption").textContent=applied.from&&applied.to?
    (applied.from===applied.to?applied.from:applied.from+" to "+applied.to):
    applied.from?"From "+applied.from:applied.to?"Through "+applied.to:"";
  return applied;
}
function saveInboxToContacts(id,button){
  if(!canUseManualInbox())return;
  const x=inbox.find(y=>y.id===id);if(!x)return toast("This message no longer exists.");
  const sender=String(x.sender||"").trim()||"Inbox contact";
  const blocked=isOutreachBlocked(sender);
  saveManualSourceToContacts({
    name:sender,
    handle:sender.startsWith("@")?sender:"",
    channel:x.platform||"Instagram",
    source:"Manual inbox",
    stage:blocked?"opted_out":"lead",
    optedOut:blocked,
    tags:["inbox",x.message_type||"dm"],
    note:(x.message_type==="comment"?"Comment: ":"DM: ")+String(x.message||"").slice(0,180)
  },button);
}
function renderInbox(){
  const el=document.getElementById("inbox-list");if(!el||manualInboxBlock())return;
  ensureInboxControls();
  const inDateEl=document.getElementById("in-date");if(inDateEl)inDateEl.max=karachiDate();
  const select=document.getElementById("in-account-filter"),old=select.value;
  const accounts=new Map(inbox.filter(x=>x.account).map(x=>[inboxReceivingKey(x),x.platform+" · "+x.account]));
  select.innerHTML='<option value="">All receiving accounts</option>'+[...accounts].sort((a,b)=>a[1].localeCompare(b[1]))
    .map(([k,name])=>`<option value="${esc(k)}">${esc(name)}</option>`).join("");
  select.value=accounts.has(old)?old:"";
  select.hidden=!accounts.size;
  const f=(document.getElementById("in-filter")||{}).value||"";
  const q=searchFold(((document.getElementById("in-search")||{}).value||"").trim()); /* Cycle 26 (682) */
  const kind=document.getElementById("in-kind").value,{from,to}=inboxDateRange();
  document.getElementById("in-clear").hidden=!(f||select.value||q||kind||from||to||!document.getElementById("in-date-error").hidden);
  const filterKey=JSON.stringify([f,select.value,q,kind,from,to]);
  const filtersChanged=inboxFilterKey!==null&&inboxFilterKey!==filterKey;
  if(filtersChanged)inboxPage=0;
  inboxFilterKey=filterKey;
  const list=inbox.filter(x=>(!f||x.status===f)&&(!select.value||select.value===inboxReceivingKey(x))
    &&(!kind||x.message_type===kind)&&(!from||x.received_at>=from)&&(!to||x.received_at<=to)
    &&(!q||searchFold([x.platform,x.account,x.sender,x.message,x.reply,inboxLabel(x),INBOX_TYPES[x.message_type]||"",x.received_at||""]
      .join(" ")) /* Cycle 32 (811) */.includes(q) /* Cycle 26 (682) */));
  const fresh=inbox.filter(x=>x.status==="new").length;
  const screen=document.getElementById("s-inbox"),reader=document.getElementById("in-reader");
  const previous=screen.dataset.inboxView;
  const focusedAction=reader.contains(document.activeElement)?document.activeElement.dataset.act:null;
  const capture=inboxView()==="capture";
  const selectedIndex=filtersChanged||capture?-1:list.findIndex(x=>x.id===inboxView());
  const selected=list[selectedIndex];
  if(selected)inboxPage=Math.floor(selectedIndex/INBOX_PAGE_SIZE);
  const showReader=Boolean(selected);
  if(inboxView()&&!capture&&!selected){
    // Exit an active record lost to a filter or deletion. A stale Forward entry
    // is different: invalidate it in place so Forward cannot bounce back forever.
    if(previous===String(inboxView())&&screen.classList.contains("active"))closeInboxView();
    else history.replaceState({...history.state,manualInbox:null,manualInboxHasReaderParent:false},"",location.href);
  }
  screen.dataset.inboxView=String(inboxView()||"");
  const log=document.getElementById("in-log");
  log.hidden=capture;
  log.className=showReader?"ghost":"btn";
  document.getElementById("manual-inbox-title").textContent=capture?"Log message":"Manual inbox";
  document.getElementById("in-capture").hidden=!capture;
  document.getElementById("in-desk").hidden=capture;
  if(capture){
    document.getElementById("in-cancel").textContent=inboxHasReaderParent()?"Back to message":"Back to messages";
    renderInboxAccountSelect(true);return;
  }
  const pageCount=Math.max(1,Math.ceil(list.length/INBOX_PAGE_SIZE));
  inboxPage=Math.max(0,Math.min(inboxPage,pageCount-1));
  const start=inboxPage*INBOX_PAGE_SIZE;
  const shownIn=list.slice(start,start+INBOX_PAGE_SIZE);
  const range=shownIn.length===1?String(start+1):(start+1)+"–"+(start+shownIn.length);
  setCount("in-count",(pageCount>1?range+" of ":"")+plural(list.length,"message","messages")+(fresh?" · "+fresh+" new in inbox":""));
  const pages=document.getElementById("in-pages");
  pages.hidden=pageCount===1;
  pages.innerHTML=pages.hidden?"":`<button type="button" class="ghost" data-page-step="-1"${inboxPage===0?" disabled":""}>Previous</button>
    <span>Page ${inboxPage+1} of ${pageCount}</span>
    <button type="button" class="ghost" data-page-step="1"${inboxPage+1===pageCount?" disabled":""}>Next</button>`;
  reader.hidden=!showReader;
  reader.innerHTML=selected?renderInboxMessage(selected):"";
  el.innerHTML=list.length?shownIn.map(x=>inboxResult(x,selected?.id)).join("")
    :inbox.length?'<div class="empty"><b>No results match these filters</b> Try a different search or change the filters.</div>'
    :'<div class="empty"><b>No manual records yet</b> Log a message to save it here. This list does not fetch or send messages.</div>';
  if(focusedAction&&showReader){
    (reader.querySelector('[data-act="'+focusedAction+'"]')||document.getElementById("in-reader-title")).focus({preventScroll:true});
  }else if(previous&&!showReader&&document.activeElement===document.body&&screen.classList.contains("active")){
    document.getElementById("in-search").focus();
  }
}
function cycleInbox(id){
  if(!canUseManualInbox({write:true}))return;
  const x=inbox.find(y=>y.id===id);if(!x)return;
  const before=x.status;
  x.status=x.status==="new"?"read":x.status==="closed"?(x.reply_confirmed?"replied":"read"):"closed";
  if(!store.set("sm-inbox",inbox)){x.status=before;return;}
  preserveFocus(()=>{renderInbox();renderNavCounts();});
  toast("Inbox: "+inboxLabel(x));
}
async function replyInbox(id){
  if(!canUseManualInbox())return;
  const x=inbox.find(y=>y.id===id);if(!x||x.reply_confirmed)return;
  const initial=x.reply||"",before=JSON.stringify(x),visit=inboxCaptureVisit,raw=inboxStorageBase;
  const scope=personalSyncScope(),owner=localOwnerScope(),epoch=authEpoch;
  const error=document.createElement("p");
  error.className="hintline";error.setAttribute("role","alert");error.hidden=true;
  const fail=text=>{
    error.textContent=text;error.hidden=false;
    document.getElementById("ask-textarea").focus();
    return false;
  };
  const reply=await askDialog("Reply draft for "+(x.sender||"this sender")+" · "+x.platform+" ("+(x.account||"account not recorded")+"). Nothing will be sent.",
    true,initial,"textarea",false,{okLabel:"Save draft",details:error,beforeAccept:reply=>{
      if(scope!==personalSyncScope()||owner!==localOwnerScope()||epoch!==authEpoch||manualInboxBlock()){
        document.getElementById("ask-textarea").value="";
        askDone(null);
        if(currentSection==="inbox")refreshWorkspaceEntry();
        return false;
      }
      if(currentSection!=="inbox"||inboxView()!==id||visit!==inboxCaptureVisit||!inbox.includes(x)||JSON.stringify(x)!==before)
        return fail("The message changed. Copy this reply before leaving, then reopen the original message.");
      if(charCount(preserveText(reply))>5000)return fail("Use no more than 5,000 characters. The reply was not saved.");
      if(hasBadChars(reply))return fail("Remove hidden control characters. The reply was not saved.");
      if(!inboxStorageCurrent(raw))
        return fail("Could not use the latest Inbox records. Copy this reply before reloading.");
      if(!canUseManualInbox({write:true}))return false;
      const updated={...x,reply:hasVisible(reply)?preserveText(reply):"",reply_confirmed:false}; /* Cycle 32 (799) */
      if(x.status==="replied"||x.status==="new")updated.status="read"; /* Cycle 24 (644): editing a draft does not record delivery. */
      const next=inbox.map(row=>row===x?updated:row);
      if(!store.set(INBOX_STORE_KEY,next))return fail("Reply not saved. Your text is still here; retry or copy it before leaving.");
      inbox=next;
      return true;
    }});
  if(reply===null)return;
  renderInbox();renderNavCounts();
  toast(hasVisible(reply)?"Reply draft saved. Nothing was sent.":"Reply draft cleared.");
}
function copyInboxReply(id){
  if(!canUseManualInbox())return;
  const x=inbox.find(y=>y.id===id);
  if(x?.reply&&inboxStorageCurrent(inboxStorageBase,{copy:true}))copyText(x.reply,"Reply copied. Nothing was sent.");
}
async function recordInboxReply(id){
  if(!canUseManualInbox())return;
  const x=inbox.find(y=>y.id===id);
  if(!x?.reply||!x.account||!x.sender||x.reply_confirmed)return;
  const before=JSON.stringify(x);
  if(!(await askConfirm("Have you already sent this reply to "+x.sender+" on "+x.platform+" ("+x.account+")? This only updates the record. OmniSocial will not send it.",{safeDefault:true})))return;
  if(inboxView()!==id||!inbox.includes(x)||JSON.stringify(x)!==before)return toast("The reply changed. Check it before recording.");
  if(!canUseManualInbox({write:true}))return;
  if(x.status!=="closed")x.status="replied";
  x.reply_confirmed=true;
  if(!store.set("sm-inbox",inbox)){Object.assign(x,JSON.parse(before));return;}
  renderInbox();renderNavCounts();toast("Marked as sent manually. Delivery was not verified.");
}
async function editInboxAccount(id){
  if(!canUseManualInbox())return;
  const x=inbox.find(y=>y.id===id);if(!x)return;
  const accounts=inboxAccounts(x.platform);
  if(!accounts.length)return toast("Add a receiving account for "+x.platform+" in Accounts.");
  const accountBase=browserAccountListBase,accountList=JSON.stringify(accounts);
  const scope=personalBrowserMutationScope(),visit=inboxCaptureVisit,before=JSON.stringify(x);
  const savedAccountsCurrent=()=>{
    try{return !storageRecoveryPending&&!unreadableStorage.has("sm-accounts-list")
      &&browserAccountListBase===accountBase&&localStorage.getItem("sm-accounts-list")===accountBase
      &&JSON.stringify(inboxAccounts(x.platform))===accountList;}
    catch{return false;}
  };
  const changed=()=>toast("Saved accounts changed or are unavailable. Reload Inbox and choose again.");
  if(!scope||!savedAccountsCurrent())return changed();
  const val=await askPrompt(x.platform+": enter a saved receiving account ("+accounts.join(", ")+").",x.account||"");
  if(val===null)return;
  if(scope!==personalBrowserMutationScope()||currentSection!=="inbox"||inboxView()!==id||
    inboxCaptureVisit!==visit||!inbox.includes(x)||JSON.stringify(x)!==before)
    return toast("The message changed. Reopen it before changing its account.");
  if(!savedAccountsCurrent())return changed();
  const account=inboxAccounts(x.platform).find(h=>sameAccount(h,val));
  if(!account)return toast("Choose an existing receiving account in Accounts.");
  if(sameAccount(x.account,account))return;
  if(x.reply_confirmed)return toast("This reply was recorded on the original account. Add a separate inbox entry if needed.");
  if(!canUseManualInbox({write:true}))return;
  const previous=x.account;x.account=account;
  if(!store.set("sm-inbox",inbox)){x.account=previous;return;}
  renderInbox();toast("Receiving account saved.");
}
async function delInbox(id){
  if(!canUseManualInbox())return;
  const record=inbox.find(y=>y.id===id);if(!record)return;
  const original=JSON.stringify(record);
  if(!await askConfirm("Delete this manual record from "+(record.sender||"this sender")+"? The original message in "+record.platform+" won’t change.",{safeDefault:true,okLabel:"Delete"}))return;
  const i=inbox.indexOf(record);if(inboxView()!==id||i<0||original!==JSON.stringify(record))return toast("The message changed. Check it before deleting.");
  if(!canUseManualInbox({write:true}))return;
  const removed=inbox[i];inbox.splice(i,1);
  if(!store.set("sm-inbox",inbox)){inbox.splice(i,0,removed);return;}
  preserveFocus(()=>{renderInbox();renderNavCounts();});
  toast("Message deleted.",()=>{
    if(!canUseManualInbox({write:true}))return;
    const next=inbox.slice();next.splice(Math.min(i,next.length),0,removed);
    if(store.set("sm-inbox",next)){inbox=next;renderInbox();renderNavCounts();}});
}

function clearBlockedInboxSurface(){
  const dialog=document.getElementById("ask-dialog");
  if(currentSection==="inbox"&&document.getElementById("s-inbox").classList.contains("active")&&askResolve&&dialog.open){
    askDone(null);
    if(!dialog.open){
      document.getElementById("ask-msg").textContent="";
      for(const id of ["ask-input","ask-textarea"])if(document.getElementById(id))document.getElementById(id).value="";
    }
  }
  for(const id of ["inbox-list","in-reader","in-account-filter","in-account"])
    document.getElementById(id)?.replaceChildren();
  for(const id of ["in-sender","in-message"])document.getElementById(id).value="";
  document.getElementById("in-reader").hidden=true;
}
window.addEventListener("storage",event=>{
  if(event.key!==null&&event.key!=="sm-backend"&&event.key!=="sm-local-owner")return;
  if(currentSection==="inbox"&&manualInboxBlock()){
    refreshWorkspaceEntry();
    document.getElementById("entry-title").focus({preventScroll:true});
  }
  renderNavCounts();
});

// ---- Analytics: har platform ka card, tafseel, muqabla ----
// Data abhi manual record + backend stats se ata hai. Live number MCP/BulkPublish
// connect honay ke baad backend /api/analytics/refresh se ayega.
let analyticsRange=30, analyticsPlatform="", analyticsCustomDates=null,analyticsAccountSet=new Map(),analyticsAccountSession="";
const PICK_ANALYTICS_ACCOUNTS="choose-accounts",ACTIVE_ANALYTICS_SET="selected-accounts",MAX_ANALYTICS_ACCOUNTS=10;
const fmtNum=n=>n==null?"—":Number(n).toLocaleString("en");
const analyticsSource=s=>({manual:"Manual record",api:"Provider record",mcp:"MCP record",bulkpublish:"BulkPublish record","upload-post":"Upload-Post record",postfast:"PostFast record"})[s]||"Manual record";
const analyticsKey=(platform,account)=>connKey(platform,account);
const metricRate=r=>r.reach>0&&r.engagement!=null?Math.round(r.engagement/r.reach*1000)/10:null;
function paintAnalyticsDateSelection(){
  document.querySelectorAll(".an-range [data-range]").forEach(b=>
    b.setAttribute("aria-pressed",String(!analyticsCustomDates&&+b.dataset.range===analyticsRange)));
  document.getElementById("an-custom-dates")?.setAttribute("aria-pressed",String(!!analyticsCustomDates));
}
function setAnalyticsRange(days){
  analyticsRange=days;
  analyticsCustomDates=null;
  paintAnalyticsDateSelection();
  renderStats();
}
function analyticsDateBounds(today=karachiDate()){
  return analyticsCustomDates?.report||{from:analyticsRange?addDaysISO(today,1-analyticsRange):"",to:today};
}
// A dialog closes synchronously, but its close event runs in a later task.
function canOpenReportPicker(id){
  if(currentSection!=="analytics")return false;
  const previous=document.getElementById(id);
  if(previous?.open)return false;
  previous?.remove();
  return true;
}
function chooseAnalyticsDates(trigger){
  if(!canOpenReportPicker("an-dates-dialog"))return;
  const dialog=document.createElement("dialog"),today=karachiDate(),active=analyticsDateBounds(today);
  dialog.id="an-dates-dialog";
  dialog.className="ask an-dates-dialog";
  dialog.setAttribute("aria-labelledby","an-dates-title");
  dialog.setAttribute("aria-describedby","an-dates-help");
  dialog.innerHTML=`<form class="ask-pad" novalidate>
    <h2 id="an-dates-title" class="sheet-title">Custom dates</h2>
    <p id="an-dates-help" class="sub">Dates use Karachi time. Downloads contain the report dates only.</p>
    <fieldset><legend>Report dates</legend><div class="an-dates-grid">
      <label>Report start<input name="report-from" type="date" required autofocus></label>
      <label>Report end<input name="report-to" type="date" required></label>
    </div></fieldset>
    <fieldset><legend>Comparison dates (optional)</legend>
      <p class="sub">For one selected account or platform total. Leave both dates blank to skip.</p>
      <div class="an-dates-grid">
        <label>Comparison start<input name="prior-from" type="date"></label>
        <label>Comparison end<input name="prior-to" type="date"></label>
      </div>
    </fieldset>
    <p class="danger-text" id="an-dates-error" role="alert" hidden></p>
    <div class="ask-actions"><button type="button" class="ghost">Cancel</button><button type="submit" class="btn">Apply dates</button></div>
  </form>`;
  const form=dialog.querySelector("form"),error=dialog.querySelector("#an-dates-error");
  const dateInput=name=>form.elements.namedItem(name);
  const start=dateInput("report-from"),end=dateInput("report-to"),priorStart=dateInput("prior-from"),priorEnd=dateInput("prior-to");
  const fields=[start,end,priorStart,priorEnd];
  start.value=active.from||addDaysISO(today,-29);end.value=active.to;
  priorStart.value=analyticsCustomDates?.comparison?.from||"";priorEnd.value=analyticsCustomDates?.comparison?.to||"";
  for(const field of fields)field.max=today;
  const clearError=()=>{
    error.hidden=true;
    error.textContent="";
    for(const field of fields){
      field.removeAttribute("aria-invalid");
      field.removeAttribute("aria-describedby");
    }
  };
  const invalid=(field,message)=>{
    field.setAttribute("aria-invalid","true");field.setAttribute("aria-describedby",error.id);
    error.hidden=false;error.textContent=message;
    field.focus();
  };
  form.addEventListener("input",clearError);
  form.addEventListener("submit",event=>{
    event.preventDefault();clearError();
    if(currentSection!=="analytics"){dialog.close();return;}
    const from=start.value,to=end.value,earlierFrom=priorStart.value,earlierTo=priorEnd.value;
    if(!validDate(from))return invalid(start,"Enter a report start date.");
    if(!validDate(to))return invalid(end,"Enter a report end date.");
    if(to>karachiDate())return invalid(end,"Choose a report end date no later than today.");
    if(from>to)return invalid(start,"Report start must be on or before report end.");
    if(earlierFrom||earlierTo){
      if(!validDate(earlierFrom))return invalid(priorStart,"Enter both comparison dates or leave both blank.");
      if(!validDate(earlierTo))return invalid(priorEnd,"Enter both comparison dates or leave both blank.");
      if(earlierFrom>earlierTo)return invalid(priorStart,"Comparison start must be on or before comparison end.");
      if(earlierTo>=from)return invalid(priorEnd,"Comparison must end before the report starts.");
    }
    analyticsCustomDates={report:{from,to},comparison:earlierFrom?{from:earlierFrom,to:earlierTo}:null};
    paintAnalyticsDateSelection();renderStats();dialog.close();
  });
  form.querySelector('button[type="button"]').addEventListener("click",()=>dialog.close());
  const closeOnRoute=()=>{if(location.hash!=="#analytics"&&dialog.open)dialog.close();};
  window.addEventListener("hashchange",closeOnRoute);
  dialog.addEventListener("close",()=>{
    window.removeEventListener("hashchange",closeOnRoute);
    if(!dialog.isConnected)return;
    dialog.remove();
    if(currentSection==="analytics"&&trigger.isConnected)trigger.focus({preventScroll:true});
  },{once:true});
  document.body.append(dialog);dialog.showModal();
}
function selectAnalyticsPlatform(name){
  const source=document.activeElement;
  const scope=source?.matches('button[data-act="selectAnalyticsPlatform"]')&&source.closest('#an-cards');
  const args=scope&&source.dataset.args;
  const keyboard=scope&&source.matches(':focus-visible');
  analyticsAccountSet=new Map();
  analyticsPlatform=analyticsPlatform===name?"":name;
  renderStats();
  if(scope){
    Array.from(scope.querySelectorAll('button[data-act="selectAnalyticsPlatform"]'))
      .find(button=>button.dataset.args===args)?.focus({preventScroll:true});
  }
  const d=document.querySelector("#s-analytics .analytics-workbench");
  if(d&&!keyboard)d.scrollIntoView({behavior:scrollMotion(),block:"start"});
}
function statsInRange(bounds=analyticsDateBounds()){
  return stats.filter(x=>(!bounds.from||x.date>=bounds.from)&&x.date<=bounds.to);
}
function platformSeries(name,rows){return rows.filter(x=>x.platform===name).slice().sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:0);}
function growthOf(series){
  if(series.length<2)return null;
  const latest=series[series.length-1],prev=series[series.length-2];
  const diff=latest.followers-prev.followers;
  return {diff:diff,pct:prev.followers>0?Math.round(diff/prev.followers*1000)/10:null};
}
function growthHTML(g){
  if(!g)return '<span class="lbl">Add another record to see growth</span>';
  if(g.diff>0)return `<span class="an-up">+${fmtNum(g.diff)}${g.pct!==null?" ("+g.pct+"%)":""}</span> since the last matching record`;
  if(g.diff<0)return `<span class="an-down">-${fmtNum(Math.abs(g.diff))}${g.pct!==null?" ("+g.pct+"%)":""}</span> since the last matching record`;
  return "No change since the last matching record";
}
function sparkline(series,color){
  if(series.length<2)return "";
  /* Cycle 31 (792): sparkline aakhri 60 record par hai, hazaaron
     points ki polyline mobile par nahi banti */
  const vals=series.slice(-60).map(x=>x.followers),max=Math.max.apply(null,vals),min=Math.min.apply(null,vals);
  const w=160,h=36,span=(max-min)||1;
  const pts=vals.map((v,i)=>Math.round(i/(vals.length-1)*w)+","+(h-3-Math.round((v-min)/span*(h-6)))).join(" ");
  return `<svg class="spark" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="Followers over time, from ${fmtNum(vals[0])} to ${fmtNum(vals[vals.length-1])}"><polyline points="${pts}" fill="none" stroke="${esc(color||"var(--color-accent)")}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
}
const scopeLabel=(name,account)=>account?name+" — "+account:name+" — Platform total (all accounts)";
const reportKey=row=>analyticsKey(row.platform,row.account);
function analyticsMatcher(){
  const q=searchFold(document.getElementById("a-search").value.trim());
  const handle=/^@+([^@\s]\S*)$/.exec(q)?.[1];
  const platform=document.getElementById("a-filter").value;
  return row=>(!platform||row.platform===platform)&&(!q||
    [row.platform,row.account||"Platform total",row.date,row.source,analyticsSource(row.source)].some(v=>searchFold(v).includes(q))||
    (handle&&row.account&&searchFold(row.account).replace(/^@+/,"").startsWith(handle)));
}
// Scope is platform + canonical handle. Never silently broaden a selection
// when its last observation disappears or another report filter is applied.
function analyticsAccountChoices(rankedPosts=[]){
  const choices=new Map();
  for(const row of [...rankedPosts,...stats])choices.set(reportKey(row),{platform:row.platform,account:row.account,
    label:scopeLabel(row.platform,row.account)});
  return choices;
}
function analyticsScopeSelected(key){
  return analyticsAccountSet.size?analyticsAccountSet.has(key):analyticsPlatform===key;
}
function analyticsScopeIncludes(key){
  return (!analyticsAccountSet.size&&!analyticsPlatform)||analyticsScopeSelected(key);
}
function analyticsScopeTitle(fallback){
  if(analyticsAccountSet.size)return analyticsAccountSet.size+" selected accounts";
  return analyticsPlatform?document.getElementById("a-scope").selectedOptions[0]?.textContent||"Selected account":fallback;
}
function renderAnalyticsScopes(rankedPosts=[]){
  const platform=document.getElementById("a-filter").value;
  const selector=document.getElementById("a-scope"),choices=analyticsAccountChoices(rankedPosts);
  const options=[new Option("All accounts and totals","")];
  if(analyticsAccountSet.size)options.push(new Option(analyticsScopeTitle(""),ACTIVE_ANALYTICS_SET));
  if(analyticsAccountSet.size||[...choices.values()].filter(row=>row.account).length>=2)
    options.push(new Option(analyticsAccountSet.size?"Edit selected accounts…":"Choose accounts…",PICK_ANALYTICS_ACCOUNTS));
  for(const [key,row] of [...choices].sort((a,b)=>a[1].label.localeCompare(b[1].label)))
    if(!platform||row.platform===platform)options.push(new Option(row.label,key));
  if(analyticsPlatform&&!options.some(option=>option.value===analyticsPlatform))
    options.push(new Option("Selection unavailable",analyticsPlatform));
  selector.replaceChildren(...options);
  selector.value=analyticsAccountSet.size?ACTIVE_ANALYTICS_SET:analyticsPlatform;
}
function chooseAnalyticsAccounts(selector){
  selector.value=analyticsAccountSet.size?ACTIVE_ANALYTICS_SET:analyticsPlatform;
  if(!canOpenReportPicker("an-accounts-dialog"))return;
  const choices=analyticsAccountChoices(analyticsQueueAccounts(loadPersonalReportPosts()));
  const named=new Map([...choices].filter(([,row])=>row.account));
  const current=analyticsPlatform&&named.get(analyticsPlatform);
  const pending=new Map(analyticsAccountSet.size?analyticsAccountSet:current?[[analyticsPlatform,current]]:[]);
  const candidates=[...new Map([...pending,...named])].sort((a,b)=>a[1].label.localeCompare(b[1].label));
  const session=personalSyncScope();
  const dialog=document.createElement("dialog");
  dialog.id="an-accounts-dialog";dialog.className="ask an-accounts-dialog";
  dialog.setAttribute("aria-labelledby","an-accounts-title");
  dialog.setAttribute("aria-describedby","an-accounts-help");
  dialog.innerHTML=`<form class="ask-pad">
    <h2 class="sheet-title" id="an-accounts-title">Choose report accounts</h2>
    <p class="sub" id="an-accounts-help">Choose up to 10 named accounts. Platform, dates and search in Analytics narrow your selection.</p>
    <label class="an-account-search">Find accounts<input type="search" autofocus placeholder="Network or handle"></label>
    <p class="meta-text an-account-count" role="status"></p>
    <div class="an-account-options" role="group" aria-label="Available report accounts"></div>
    <div class="ask-actions"><button type="button" class="ghost">Cancel</button><button type="submit" class="btn">Apply selection</button></div>
  </form>`;
  const form=dialog.querySelector("form"),search=form.querySelector("input");
  const options=form.querySelector(".an-account-options"),count=form.querySelector(".an-account-count");
  const apply=form.querySelector('[type="submit"]');
  const update=()=>{
    count.textContent=pending.size+" of "+MAX_ANALYTICS_ACCOUNTS+" selected";
    apply.disabled=!pending.size;
    options.querySelectorAll("input").forEach(input=>input.disabled=!input.checked&&pending.size>=MAX_ANALYTICS_ACCOUNTS);
  };
  const show=()=>{
    const q=searchFold(search.value.trim()),handle=/^@+([^@\s]\S*)$/.exec(q)?.[1];
    const visible=candidates.filter(([,row])=>!q||searchFold(row.label).includes(q)
      ||(handle&&searchFold(row.account).replace(/^@+/,"").startsWith(handle)));
    const shown=[...visible.filter(([key])=>pending.has(key)),...visible.filter(([key])=>!pending.has(key))].slice(0,120);
    options.replaceChildren(...shown.map(([key,row])=>{
      const label=document.createElement("label"),input=document.createElement("input"),text=document.createElement("span");
      input.type="checkbox";input.checked=pending.has(key);
      text.textContent=row.label+(named.has(key)?"":" · No saved records");
      label.append(input,text);
      input.addEventListener("change",()=>{if(input.checked)pending.set(key,row);else pending.delete(key);update();});
      return label;
    }));
    if(!visible.length||visible.length>shown.length){
      const hint=document.createElement("p");hint.className="sub";
      hint.textContent=visible.length?"Showing "+shown.length+" matching accounts. Search to find another.":"No accounts match this search.";
      options.append(hint);
    }
    update();
  };
  search.addEventListener("input",show);
  search.addEventListener("keydown",event=>{if(event.key==="Enter"&&!event.isComposing)event.preventDefault();});
  form.querySelector('[type="button"]').addEventListener("click",()=>dialog.close());
  form.addEventListener("submit",event=>{
    event.preventDefault();
    if(currentSection!=="analytics"||personalSyncScope()!==session){dialog.close();return;}
    if(!pending.size||pending.size>MAX_ANALYTICS_ACCOUNTS)return;
    // A single checked account uses the existing single-account path.
    const only=pending.size===1?[...pending.values()][0]:null;
    const platform=document.getElementById("a-filter");
    if(only&&platform.value&&platform.value!==only.platform)platform.value="";
    analyticsPlatform=only?[...pending.keys()][0]:"";
    analyticsAccountSet=only?new Map():new Map(pending);
    analyticsAccountSession=session;
    renderStats();dialog.close();
  });
  const closeOnRoute=()=>{if(location.hash!=="#analytics"&&dialog.open)dialog.close();};
  window.addEventListener("hashchange",closeOnRoute);
  dialog.addEventListener("close",()=>{
    window.removeEventListener("hashchange",closeOnRoute);
    if(!dialog.isConnected)return;
    dialog.remove();
    if(currentSection==="analytics"&&selector.isConnected)selector.focus({preventScroll:true});
  },{once:true});
  show();document.body.append(dialog);dialog.showModal();
}
const analyticsMetrics=[["followers","Followers"],["reach","Reach"],["engagement","Engagement"],["posts_count","Posts"]];
function analyticsRollup(latest){
  const hasNamedHandle=row=>Boolean(String(row.account||"").trim().replace(/^@+/,""));
  const named=new Set(latest.filter(hasNamedHandle).map(row=>row.platform));
  const excluded=latest.filter(row=>!hasNamedHandle(row)&&named.has(row.platform));
  const contributed=latest.filter(row=>hasNamedHandle(row)||!named.has(row.platform));
  const metrics=analyticsMetrics.map(([key,label])=>{
    const reported=contributed.filter(row=>row[key]!=null);
    return {label,value:reported.length?reported.reduce((sum,row)=>sum+row[key],0):null,
      reported:reported.length,subjects:contributed.length};
  });
  return {contributed,excludedTotals:excluded.map(row=>row.platform),metrics};
}
function analyticsPeriod(bounds){
  return bounds.from?bounds.from+" to "+bounds.to:"Through "+bounds.to;
}
// Compare observations rather than summing rolling snapshots. A prior sample
// must be from this exact scope, the immediately preceding window, and the
// current sample's source; absence is not a zero or a total.
function analyticsPriorPeriod(observations,current,today,bounds){
  const days=analyticsRange,window=analyticsCustomDates?analyticsCustomDates.comparison:days
    ?{from:addDaysISO(today,1-2*days),to:addDaysISO(today,-days)}:null;
  if(!window?.from||!window.to||!current||current.date<bounds.from||current.date>bounds.to)return "";
  const currentSource=current.source||"manual";
  const prior=observations.findLast(row=>row.date>=window.from&&row.date<=window.to&&(row.source||"manual")===currentSource);
  const windowLabel=analyticsPeriod(window);
  if(!prior)return '<p class="sub an-sub">No matching prior-period record from '+esc(analyticsSource(current.source))+' ('+esc(windowLabel)+').</p>';
  const currentName=analyticsSource(current.source);
  const metricValues=analyticsMetrics.map(([key,label])=>{
    const a=current[key],b=prior[key];
    let delta="Change unavailable";
    if(a!=null&&b!=null){
      const sign=a>b?"+":a<b?"−":"";
      delta=sign+fmtNum(Math.abs(a-b))+" change";
    }
    return '<li><strong>'+esc(label)+'</strong>: '+fmtNum(a)+' vs '+fmtNum(b)+' · '+delta+'</li>';
  }).join("");
  const heading=analyticsCustomDates?"Compare with "+windowLabel:"Compare with the previous "+days+" days";
  return '<div class="an-prior-period"><h4>'+esc(heading)+'</h4>'+
    '<p class="sub an-sub">'+esc(current.date)+' vs '+esc(prior.date)+' · '+esc(currentName)+
    '. Latest matching observations, not period totals. Reach, engagement and posts are 7-day snapshots.</p>'+
    '<ul>'+metricValues+'</ul></div>';
}
function analyticsSources(rows){
  const counts=new Map();
  for(const row of rows){
    const label=analyticsSource(row.source);
    counts.set(label,(counts.get(label)||0)+1);
  }
  return [...counts].map(([source,count])=>fmtNum(count)+" "+(/^(Manual|Provider) /.test(source)?source.toLowerCase():source)+(count===1?"":"s")).join(" · ");
}
function renderAnalytics(reportRows,futureCount,today,bounds,hasQueueReports){
  const matches=analyticsMatcher();
  const cardsEl=document.getElementById("an-cards"),totEl=document.getElementById("an-totals"),
        detEl=document.getElementById("an-detail"),cmpEl=document.getElementById("an-compare");
  // The comparison remains a switcher. Each series includes only matching
  // observations for its own canonical platform + account, never another handle.
  const grouped=new Map(),inRange=new Set(statsInRange(bounds));
  for(const row of stats){
    if(row.date>bounds.to||!matches(row))continue;
    const key=reportKey(row);
    if(!grouped.has(key))grouped.set(key,[]);
    grouped.get(key).push(row);
  }
  const data=[];
  for(const [key,observations] of grouped){
    observations.sort((a,b)=>a.date.localeCompare(b.date));
    const latest=observations.at(-1),series=observations.filter(row=>inRange.has(row));
    data.push({key,def:{name:latest.platform},account:latest.account||"",latest,series,observations,
      stale:!series.length,growth:series.length?growthOf(observations):null});
  }
  data.sort((a,b)=>Number(a.stale)-Number(b.stale)||b.latest.followers-a.latest.followers);
  const report=data.filter(item=>analyticsScopeIncludes(item.key));
  const current=report.filter(item=>!item.stale);
  const rollup=analyticsRollup(current.map(item=>item.latest));
  const included=new Set(rollup.contributed),withData=current.filter(item=>included.has(item.latest));
  const staleCount=report.length-current.length,{excludedTotals}=rollup;
  const evidence=document.getElementById("an-evidence");
  const platform=document.getElementById("a-filter").value;
  const selection=analyticsScopeTitle(platform?platform+" report":"Performance overview");
  const coverage=analyticsSources(reportRows.map(({s})=>s)),period=analyticsPeriod(bounds);
  evidence.innerHTML=`<h2>${esc(selection)}</h2><p>${esc(period)} · Karachi time</p>
    <p>${coverage?esc(coverage)+" · CSV includes every matching record.":"No observations in this report."}</p>`
    +(analyticsAccountSet.size&&platform?"<p>Showing only selected accounts on "+esc(platform)+".</p>":"")
    +(analyticsCustomDates?.comparison&&!analyticsPlatform?"<p>Choose one account or platform total to see the date comparison.</p>":"");
  document.getElementById("an-switcher").hidden=!data.length;
  let firstRecord=document.getElementById("an-first-record");
  if(!firstRecord){
    firstRecord=document.createElement("p");
    firstRecord.id="an-first-record";
    firstRecord.className="sub";
    firstRecord.textContent="No metrics saved yet. Record numbers yourself or check whether the Personal report has a provider source.";
    document.querySelector("#s-analytics .pagehead").after(firstRecord);
  }
  firstRecord.hidden=!!stats.length;
  document.querySelector("#s-analytics .an-report-head a").hidden=!stats.length;
  document.querySelector("#s-analytics .an-history").hidden=!stats.length;
  totEl.hidden=!stats.length;
  document.querySelector("#s-analytics .analytics-workbench").classList.toggle("an-start",!stats.length&&!hasQueueReports);
  totEl.innerHTML=rollup.metrics.map(({label,value,reported,subjects})=>`<div><div class="n">${fmtNum(value)}</div>
    <div class="l">${label}${reported!==subjects||!reported?" · "+reported+" of "+subjects+" reported":""}</div></div>`).join("")
    +`<p>Totals use each account’s latest matching record. Reach, engagement and posts use the latest 7-day snapshots.</p>`
    +(staleCount?`<p>${staleCount} older ${staleCount===1?"record is":"records are"} outside this date range and excluded from totals.</p>`:"")
    +(excludedTotals.length?`<p>${esc(excludedTotals.join(", "))}: Platform totals are excluded to avoid double-counting. The CSV includes these rows.</p>`:"")
    +(futureCount?`<p>Future-dated records are excluded from totals and exports. Review dates below (${futureCount}).</p>`:"");
  cardsEl.innerHTML=data.map(({def,account,key,series,latest,growth,stale})=>{
    const sel=analyticsPlatform===key;
    const rate=metricRate(latest);
    return `<button type="button" class="an-card" aria-pressed="${sel}" data-act="selectAnalyticsPlatform" data-ev="click" data-args='["${escArg(key)}"]'>
      <span class="pname">${esc(scopeLabel(def.name,account))}</span>
      <span class="big dblock">${fmtNum(latest.followers)}</span>
      <span class="lbl">followers · ${growthHTML(growth)}</span>
      <span class="mini"><span>Reach <b>${fmtNum(latest.reach)}</b></span><span>Engagement <b>${fmtNum(latest.engagement)}</b>${rate!==null?" ("+rate+"%)":""}</span><span>Posts <b>${fmtNum(latest.posts_count)}</b></span></span>
      ${sparkline(series,"var(--color-accent)")}
      <span class="lbl lbl-block">${stale?"Record before the selected date range: ":"Latest record "}${esc(latest.date)} · ${esc(analyticsSource(latest.source))}${stale?". Add a new record to update this view.":""}</span>
    </button>`;
  }).join("");
  const chosen=withData[0]||report[0];
  if(withData.length>1){
    const peak=withData[0].latest.followers||1;
    detEl.innerHTML=`<div class="an-detail">
      <h3 class="an-title">Followers by account</h3>
      ${withData.length>5?'<p class="an-sub sub">Showing the five largest audiences. Compare all accounts below.</p>':""}
      <ul class="an-ranking">${withData.slice(0,5).map(({latest})=>`<li>
        <span>${esc(scopeLabel(latest.platform,latest.account))}</span>
        <span class="bar" aria-hidden="true"><i data-dyn="width:${100*latest.followers/peak}%"></i></span>
        <b>${fmtNum(latest.followers)}</b>
        <span class="an-origin">${esc(analyticsSource(latest.source))} · ${esc(latest.date)}</span>
      </li>`).join("")}</ul></div>`;
  }else if(chosen?.stale){
    detEl.innerHTML=`<div class="panel an-detail">
      <div class="title an-title">${esc(scopeLabel(chosen.def.name,chosen.account))}</div>
      <p class="sub an-sub">${esc(analyticsSource(chosen.latest.source))} · ${esc(chosen.latest.date)} is outside this range. It reported ${fmtNum(chosen.latest.followers)} followers. Add a record to update the trend.</p>
      <div class="emptyact"><button type="button" class="btn" data-act="focusStatForm" data-ev="click" data-args='["${escArg(chosen.def.name)}","${escArg(chosen.account)}"]'>Add record</button></div></div>`;
  }else if(chosen){
    const detailSeries=chosen.series.slice(-60); /* Cycle 30 (771): hazaaron column nahi bantay */
    const max=Math.max.apply(null,detailSeries.map(x=>x.followers).concat([1]));
    detEl.innerHTML=`<div class="panel an-detail">
      <h3 class="title an-title">${esc(scopeLabel(chosen.def.name,chosen.account))}</h3>
      <p class="sub an-sub">${fmtNum(chosen.latest.followers)} followers · ${growthHTML(chosen.growth)}</p>
      <p class="sub an-sub">${esc(analyticsSource(chosen.latest.source))} · ${esc(chosen.latest.date)}</p>
      ${chosen.series.length>60?`<p class="sub an-sub">The chart shows the latest 60 of ${chosen.series.length} records.</p>`:""}
      ${detailSeries.length>1?`<div class="chart" tabindex="0" role="img" aria-label="${esc(scopeLabel(chosen.def.name,chosen.account))} followers chart: ${detailSeries.map(x=>esc(x.date)+" "+fmtNum(x.followers)).join(", ")}">
      ${detailSeries.map((x,idx)=>`<div class="col"><span class="v">${fmtNum(x.followers)}</span><i data-dyn="height:${Math.max(4,Math.round(x.followers/max*88))}px;background:${idx===detailSeries.length-1?"var(--color-accent)":"var(--color-text-muted)"}"></i><span class="k">${esc(x.date.slice(5))}</span></div>`).join("")}
      </div>`:""}
      ${analyticsPlatform?analyticsPriorPeriod(chosen.observations,chosen.latest,today,bounds):""}</div>`;
  }else if(stats.length){
    detEl.innerHTML='<p class="empty">No matching trend. Change the period, search or account above.</p>';
  }else{
    detEl.replaceChildren();
  }
  const switcher=document.getElementById("an-switcher");
  cmpEl.hidden=!data.length;
  let hint=document.getElementById("an-table-hint");
  if(!hint){
    hint=document.createElement("p");hint.id="an-table-hint";hint.className="hintline";
    cmpEl.before(hint);
  }
  hint.hidden=!data.length;
  if(data.length&&!hint.textContent)hint.textContent="Scroll sideways if more metrics are offscreen.";
  cmpEl.innerHTML=data.length?`<table class="an-table"><caption class="sr-only">Platform analytics comparison</caption><thead><tr>
    <th scope="col">Platform</th><th scope="col" class="num">Followers</th><th scope="col" class="num">Growth</th><th scope="col" class="num">Reach</th>
    <th scope="col" class="num">Engagement</th><th scope="col" class="num">Engagement %</th><th scope="col" class="num">Posts</th><th scope="col">Last record</th></tr></thead>
    <tbody>${data.map(({def,account,key,latest,growth,stale})=>`<tr class="${analyticsScopeSelected(key)?"sel":""}">
      <td>${esc(scopeLabel(def.name,account))}${analyticsScopeSelected(key)?'<span class="lbl-block">In report</span>':""}</td>
      <td class="num">${fmtNum(latest.followers)}</td>
      <td class="num">${growth?(growth.diff>0?`<span class="an-up">+${fmtNum(growth.diff)}</span>`:growth.diff<0?`<span class="an-down">-${fmtNum(Math.abs(growth.diff))}</span>`:"0"):"—"}</td>
      <td class="num">${fmtNum(latest.reach)}</td><td class="num">${fmtNum(latest.engagement)}</td>
      <td class="num">${metricRate(latest)!==null?metricRate(latest)+"%":"—"}</td>
      <td class="num">${fmtNum(latest.posts_count)}</td><td>${esc(latest.date)}${stale?" (outside range)":""}</td></tr>`).join("")}</tbody></table>`:"";
}
const ANALYTICS_PLATFORM_TOTAL="__platform_total__";
function renderAnalyticsAccountSelect(keep){
  const sel=document.getElementById("a-account");if(!sel||sel.tagName!=="SELECT")return;
  const plat=document.getElementById("a-platform").value,cur=keep?sel.value:"";
  const accounts=[];
  const add=h=>{if(h&&!isPlaceholderHandle(h)&&!accounts.some(x=>sameAccount(x,h)))accounts.push(h);};
  PLATFORMS.filter(x=>basePlatform(x.name)===plat&&!STARTER_ACCOUNTS.some(y=>y.name===x.name&&y.user===x.user)).forEach(x=>add(x.user));
  if(typeof connections!=="undefined")connections.filter(x=>x.platform===plat).forEach(x=>add(x.handle));
  stats.filter(x=>x.platform===plat).forEach(x=>add(x.account));
  sel.innerHTML='<option value="">Choose an account</option><option value="'+ANALYTICS_PLATFORM_TOTAL+'">Platform total (all accounts)</option>'
    +accounts.map(h=>`<option value="${esc(h)}">${esc(h)}</option>`).join("");
  sel.value=[...sel.options].some(o=>o.value===cur)?cur:"";
  const date=document.getElementById("a-date");
  date.max=karachiDate();if(!date.value)date.value=date.max;
}
window.__renderAnalyticsAccount=renderAnalyticsAccountSelect;
function prepareStatEntry(platform,account){
  // Changing the report never redirects a partially typed manual record.
  const pending=["a-followers","a-reach","a-engagement","a-posts"].some(id=>document.getElementById(id).value!=="");
  if(editingStat||pending)return toast("Finish the current entry before starting another.");
  if(!platform)return;
  document.getElementById("a-platform").value=platform;
  renderAnalyticsAccountSelect(false);
  const acc=document.getElementById("a-account");
  if(account!==undefined)acc.value=account===""?ANALYTICS_PLATFORM_TOTAL:[...acc.options].find(o=>sameAccount(o.value,account))?.value||"";
}
function focusStatForm(platform,account){
  prepareStatEntry(platform||document.getElementById("a-filter").value,account);
  const f=document.getElementById(document.getElementById("a-account").value?"a-followers":"a-account");
  f?.scrollIntoView({behavior:scrollMotion(),block:"center"});f?.focus({preventScroll:true});
}
function matchingAnalyticsRecords(bounds=analyticsDateBounds()){
  const matches=analyticsMatcher();
  const sort=document.getElementById("a-sort")?.value||"new";
  const inRange=new Set(statsInRange(bounds));
  const rows=stats.map((s,idx)=>({s,idx})).filter(({s})=>inRange.has(s)&&matches(s)&&analyticsScopeIncludes(reportKey(s)));
  const newest=(a,b)=>b.s.date.localeCompare(a.s.date)||b.idx-a.idx;
  if(sort==="followers")rows.sort((a,b)=>b.s.followers-a.s.followers||newest(a,b));
  else if(sort==="reach")rows.sort((a,b)=>(b.s.reach??-1)-(a.s.reach??-1)||newest(a,b));
  else rows.sort(newest);
  return rows;
}
function exportAnalyticsCSV(){
  if(!analyticsStorageCurrent())return;
  const bounds=analyticsDateBounds(),rows=matchingAnalyticsRecords(bounds).map(({s})=>s); /* Cycle 18 (491) */
  if(!rows.length)return toast("No records match the current filters.");
  // Cycle 9 (264): account '=...' se shuru ho to spreadsheet formula
  // ban jata tha, csvCell wali rok yahan bhi hai
  const csv=["\uFEFFdate,platform,account,followers,reach,engagement,posts,source", /* Cycle 35 (867): Excel Urdu sahi parhta hai */
    ...rows.map(r=>[r.date,r.platform,r.account||"",r.followers,r.reach,r.engagement,r.posts_count,r.source||"manual"].map(csvCell).join(","))].join("\n")+"\n";
  const a=document.createElement("a");
  a.href=URL.createObjectURL(new Blob([csv],{type:"text/csv"}));
  const platform=(document.getElementById("a-filter")?.value||"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/-$/,"");
  const period=analyticsCustomDates?bounds.from+"-to-"+bounds.to:analyticsRange?analyticsRange+"-days":"all-time";
  a.download="omnisocial-analytics-"+period+(analyticsAccountSet.size?"-selected-accounts":"")+(platform?"-"+platform:"")+(analyticsCustomDates?"":"-"+bounds.to)+".csv";a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),4000);
  toast(plural(rows.length,"matching record","matching records")+" downloaded as CSV.");
}
function analyticsPrintReport(rows,bounds){
  const platform=document.getElementById("a-filter").value,
    search=document.getElementById("a-search").value.trim(),
    order=document.getElementById("a-sort").selectedOptions[0].textContent,
    scope=analyticsScopeTitle((platform||"All platforms")+" · all accounts and platform totals");
  const today=karachiDate(),latest=new Map();
  for(const row of rows){
    const key=reportKey(row);
    if(!latest.has(key)||latest.get(key).date<row.date||
      (latest.get(key).date===row.date&&latest.get(key).idx<row.idx))latest.set(key,row);
  }
  const rollup=analyticsRollup([...latest.values()]);
  return `<header class="an-pdf-header">
      <p>OmniSocial</p><h2>Social performance report</h2>
      <p class="an-pdf-scope">${esc(scope)}</p>
      <p>${esc(analyticsPeriod(bounds))} · Karachi time</p>
      ${search?`<p>Search filter: ${esc(search)}</p>`:""}
      <p>${fmtNum(rows.length)} ${rows.length===1?"observation":"observations"} · Order: ${esc(order)} · Prepared ${esc(today)}</p>
    </header>
    <section><h3>Latest recorded metrics</h3>
      <dl class="an-pdf-metrics">${rollup.metrics.map(({label,value,reported,subjects})=>`<div><dt>${label}</dt>
        <dd>${fmtNum(value)}<small>${fmtNum(reported)} of ${fmtNum(subjects)} reporting groups</small></dd></div>`).join("")}</dl>
      <p>Totals use each group’s latest matching record. Reach, engagement and posts are 7-day snapshots, not totals for the report period.</p>
      ${rollup.excludedTotals.length?`<p>${esc(rollup.excludedTotals.join(", "))}: Platform totals are excluded from the summary to avoid double-counting named accounts. They remain in the observations below.</p>`:""}
    </section>
    <section><h3>Observations and sources</h3>
      <p>${esc(analyticsSources(rows))}. Saved observations only; this report does not refresh or verify provider data. A dash means not recorded; 0 means zero was recorded.</p>
      <div class="an-pdf-table" tabindex="0" role="region" aria-label="Report observations">
        <table>
          <caption class="sr-only">Matching observations</caption>
          <thead><tr><th scope="col">Date</th><th scope="col">Account</th><th scope="col">Followers</th><th scope="col">Reach</th><th scope="col">Engagement</th><th scope="col">Posts</th><th scope="col">Source</th></tr></thead>
          <tbody>${rows.map(row=>`<tr>
              <td>${esc(row.date)}</td><td>${esc(row.platform)}<small>${esc(row.account||"Platform total")}</small></td>
              <td>${fmtNum(row.followers)}</td><td>${fmtNum(row.reach)}</td><td>${fmtNum(row.engagement)}</td><td>${fmtNum(row.posts_count)}</td>
              <td>${esc(analyticsSource(row.source))}</td></tr>`).join("")}</tbody>
        </table>
      </div>
    </section>`;
}
// A server attachment must describe the reviewed Personal rows, not a second
// independently refreshed dataset or the current team's records.
function addAnalyticsServerReports(dialog,rows,storageBase,bounds){
  if(!backend.token||!backend.url||!backend.email||!window.crypto?.subtle)return;
  const session=personalSyncScope(),owner=backend.url+"|"+backend.email;
  const status=document.createElement("p");
  status.setAttribute("role","status");
  dialog.querySelector(".an-pdf-toolbar > div").append(status);
  const ownsReport=()=>{
    try{
      const saved=JSON.parse(localStorage.getItem("sm-backend")||"null");
      return session===personalSyncScope()&&owner===localOwnerScope()&&
        saved?.token===backend.token&&saved.url===backend.url&&saved.email===backend.email;
    }catch{return false;}
  };
  if(!ownsReport()){
    status.textContent="Review browser ownership in Settings before using server exports.";
    return;
  }
  const query=new URLSearchParams({to:bounds.to,sort:document.getElementById("a-sort").value});
  if(bounds.from)query.set("from",bounds.from);
  const platform=analyticsPlatform?rows[0].platform:document.getElementById("a-filter").value;
  if(platform)query.set("platform",platform);
  if(analyticsPlatform)query.set("account",rows[0].account||""); // Empty = explicit platform total.
  const subset=analyticsAccountSet.size>0;
  if(subset)query.set("accounts",JSON.stringify([...analyticsAccountSet.values()].map(row=>[row.platform,row.account])));
  const search=document.getElementById("a-search").value.trim();
  if(search)query.set("q",search);
  const current=()=>dialog.open&&currentSection==="analytics"&&ownsReport()&&analyticsStorageCurrent(storageBase);
  const formats=[
    {label:"Markdown",ext:"md",mime:"text/markdown",max:5000},
    {label:"PowerPoint",ext:"pptx",mime:"application/vnd.openxmlformats-officedocument.presentationml.presentation",max:240},
    {label:"Excel",ext:"xlsx",mime:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",max:5000},
  ];
  const maxMessage=format=>format.label+" supports up to "+fmtNum(format.max)+" observations. Narrow the report filters to download it.";
  const available=formats.some(format=>rows.length<=format.max);
  const readyMessage=available?"Downloads use matching records on your Personal server.":
    "Server downloads support up to 5,000 observations. Narrow the filters or use local CSV.";
  const group=document.createElement("div"), label=document.createElement("label"),
    caption=document.createElement("span"), picker=document.createElement("select"), button=document.createElement("button");
  group.className="an-pdf-download";
  caption.textContent="Report format";
  label.append(caption,picker);
  for(const format of formats){
    const option=new Option(format.label,format.ext);
    option.disabled=rows.length>format.max;
    picker.add(option);
  }
  if(!available)picker.selectedIndex=0;
  picker.disabled=!available;
  button.type="button";button.className="ghost";button.textContent="Download";button.disabled=!available;
  status.id="an-report-download-status";
  picker.setAttribute("aria-describedby",status.id);
  const getFormat=()=>formats.find(format=>format.ext===picker.value);
  const syncAction=()=>{
    const format=getFormat();
    button.setAttribute("aria-label",format?"Download "+format.label:"Download report");
    status.textContent=readyMessage+(available&&rows.length>formats[1].max?" PowerPoint is limited to 240 observations.":"");
  };
  syncAction();
  picker.addEventListener("change",syncAction);
  group.append(label,button);
  dialog.querySelector(".an-pdf-toolbar .btn").before(group);
  button.addEventListener("click",()=>withBusy(button,async()=>{
    if(!current()){dialog.close();return;}
    const format=getFormat();
    if(!format||rows.length>format.max)return;
    const {label,ext,mime}=format;
    if(search.length>120){status.textContent="Shorten the search to 120 characters or fewer for this download.";return;}
    picker.disabled=true;
    status.textContent="Checking this preview against your saved records…";
    try{
      const tuples=rows.map(r=>[r.date,r.platform,r.account||"",r.followers,r.reach,r.engagement,r.posts_count,r.source]);
      const hash=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(JSON.stringify(tuples)));
      query.set("snapshot",Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,"0")).join(""));
      if(subset&&query.toString().length>6700){status.textContent="These account names make the server request too long. Choose fewer accounts or use the local CSV or Print.";return;}
      if(!current()){dialog.close();return;}
      const file=await beFetch("/api/analytics/export."+ext+"?"+query,{redirect:"error",cache:"no-store"},"blob");
      if(session===personalSyncScope())syncIdle();
      if(!current()){dialog.close();return;}
      if(!file.size||file.type.split(";")[0].toLowerCase()!==mime){
        status.textContent="This server did not return "+label+". Use Print or the local CSV instead.";
        return;
      }
      const a=document.createElement("a");
      const period=analyticsCustomDates?bounds.from+"-to-"+bounds.to:bounds.to;
      a.href=URL.createObjectURL(file);a.download="omnisocial-analytics-"+period+"."+ext;a.click();
      setTimeout(()=>URL.revokeObjectURL(a.href),4000);
      status.textContent=label+" download started for the records in this preview.";
    }catch(err){
      if(!dialog.open)return;
      if(err.status===401){status.textContent="Sign in again in Settings to download "+label+".";return;}
      if(!current()){dialog.close();return;}
      if(err.code==="report_changed"||err.code==="report_empty"){
        syncIdle();
        status.textContent="The server records differ from this preview. Review sync in Settings, or use Print for this copy.";
      }else if(err.code==="report_too_large"||err.code==="report_busy"){
        syncIdle();
        status.textContent=err.code==="report_too_large"?maxMessage(format):"The server is preparing other reports. Try again in a moment.";
      }else if(subset&&err.status===400){
        status.textContent="This server did not accept the selected accounts. Choose one account, or use local CSV or Print for these rows.";
      }else status.textContent=label+" is unavailable on this server. Try again or use Print for this copy.";
    }finally{picker.disabled=false;}
  }));
}
function previewAnalyticsReport(){
  if(currentSection!=="analytics"||document.getElementById("an-pdf-dialog")?.open||!analyticsStorageCurrent())return;
  const reportStorageBase=analyticsStorageBase,bounds=analyticsDateBounds();
  const rows=matchingAnalyticsRecords(bounds).map(({s,idx})=>({...s,idx}));
  if(!rows.length)return toast("No records match the current filters.");
  const trigger=document.getElementById("an-pdf-open"),dialog=document.createElement("dialog"),
    printable=document.createElement("article");
  dialog.id="an-pdf-dialog";
  dialog.setAttribute("aria-labelledby","an-pdf-title");
  dialog.innerHTML=`<div class="an-pdf-toolbar">
      <div><h2 id="an-pdf-title">Report preview</h2><p>Choose Save as PDF in your browser’s print dialog, if available.</p></div>
      <div><button type="button" class="ghost" autofocus>Close</button><button type="button" class="btn">Print / Save as PDF</button></div>
    </div><label class="report-brand">Name on the printed report
      <input maxlength="80" autocomplete="off" placeholder="OmniSocial"></label>
    <article class="an-pdf-paper"></article>`;
  const paper=dialog.querySelector(".an-pdf-paper");
  paper.innerHTML=analyticsPrintReport(rows,bounds);
  printable.id="an-print-copy";
  printable.className="an-pdf-paper";
  printable.setAttribute("aria-hidden","true");
  printable.replaceChildren(...Array.from(paper.childNodes,child=>child.cloneNode(true)));
  const [close,print]=dialog.querySelectorAll("button");
  const brand=dialog.querySelector(".report-brand input");
  brand.addEventListener("input",()=>{
    for(const output of [paper,printable]){
      output.querySelector(".an-pdf-header p").textContent=brand.value.trim()||"OmniSocial";
    }
  });
  addAnalyticsServerReports(dialog,rows,reportStorageBase,bounds);
  close.addEventListener("click",()=>dialog.close());
  print.addEventListener("click",()=>{
    if(!analyticsStorageCurrent(reportStorageBase)){dialog.close();return;}
    window.print();
  });
  const closeOnStorageChange=event=>{
    if(event.key===ANALYTICS_STORE_KEY&&event.newValue!==reportStorageBase){
      dialog.close();
      analyticsChanged();
    }else if(event.key===null||event.key==="sm-backend"||event.key==="sm-local-owner")dialog.close();
  };
  window.addEventListener("storage",closeOnStorageChange);
  dialog.addEventListener("close",()=>{
    window.removeEventListener("storage",closeOnStorageChange);
    printable.remove();
    dialog.remove();
    if(trigger?.isConnected&&!trigger.disabled)trigger.focus({preventScroll:true});
  },{once:true});
  document.body.append(dialog,printable);
  dialog.showModal();
}
function paintAnalyticsReportButton(exportButton,count){
  let trigger=document.getElementById("an-pdf-open");
  if(!trigger){
    const actions=document.createElement("div");
    actions.className="an-export-actions";
    trigger=document.createElement("button");
    trigger.type="button";trigger.className="ghost";trigger.id="an-pdf-open";
    trigger.textContent="Preview report";trigger.setAttribute("aria-haspopup","dialog");
    trigger.addEventListener("click",previewAnalyticsReport);
    exportButton.before(actions);actions.append(exportButton,trigger);
  }
  trigger.disabled=!count;
}
async function refreshLiveAnalytics(btn){return withBusy(btn,()=>refreshLiveAnalyticsInner());}
async function refreshLiveAnalyticsInner(){
  const status=document.getElementById("analytics-refresh-status");
  const message=document.getElementById("analytics-refresh-message");
  const links=status.querySelector(".workspace-context-links");
  const show=(value,action="")=>{
    status.hidden=false;message.textContent=value;
    links.hidden=!action;
    links.querySelector('[data-act="openSection"]').hidden=action!=="connections";
    links.querySelector('[data-act="openSettings"]').hidden=action!=="settings";
  };
  if(!backend.token) return show("Sign in to check a provider source. You can record metrics manually without signing in.","settings");
  const {url,token,email}=backend;
  const scope=(url||"")+"|"+(email||"");
  const sameSession=()=>backend.url===url&&backend.token===token&&backend.email===email;
  const ownerMatches=()=>!localDataTotal()||localOwnerScope()===scope;
  if(!ownerMatches()) return show("This browser’s records aren’t confirmed for this account. Review local data before refreshing.","settings");
  if(!analyticsStorageCurrent())return;
  show("Checking your analytics connection…");
  try{
    // A legacy server must never receive an unscoped refresh from this UI.
    const capability=await beFetch("/api/analytics/summary?days=7");
    if(!sameSession())return;
    if(!capability.configured||capability.refresh_scope!=="verified_owner")
      return show("No live analytics source verified for this Personal report. A publishing connection does not confirm analytics access.","connections");
    if(!analyticsStorageCurrent())return show("Browser Analytics records changed. Reload before refreshing.");
    const data=await beFetch("/api/analytics/refresh",{method:"POST",body:"{}"});
    if(!sameSession())return;
    if(!data.ok||!Array.isArray(data.records))
      return show("The provider returned no new records to save. Existing records are unchanged.");
    if(!ownerMatches()) return show("Server records were saved, but the browser data changed accounts. Nothing was merged.");
    const byKey=new Map(stats.map(row=>[statRecordKey(row),row]));
    let merged=0, kept=0;
    for(const record of data.records.slice(0,100)){
      const [row]=sanitizeStats([record?.row]);
      if(!row||row.source!=="api")continue;
      const key=statRecordKey(row), current=byKey.get(key);
      if(current){
        const [previous]=sanitizeStats([record.previous]);
        if(editingStat===current||current.source!=="api"||!previous||
            JSON.stringify(current)!==JSON.stringify(previous)){kept++;continue;}
      }else if(byKey.size>=5000){kept++;continue;}
      byKey.set(key,row);merged++;
    }
    if(merged){
      const next=[...byKey.values()];
      if(!store.set("sm-stats",next)) return show("Server refreshed, but this browser could not save the results. Local records were not replaced.");
      stats=next;setLocalOwner();renderStats();renderDash();
    }
    show((merged?plural(merged,"live record","live records")+" updated in Analytics.":"No local records were replaced.")+
      (kept?" Existing local records were kept.":"")+
      (data.skipped?.length?" The server skipped some records.":""));
  }catch(error){
    const expired=backend.url===url&&backend.email===email&&!backend.token&&error.analyticsSessionExpired===true;
    if(!sameSession()&&!expired)return;
    if(error.status===401||expired){
      show("Your session expired. Sign in again. Local records are unchanged.","settings");
    }else{
      show("Live refresh could not finish. Try again or review Connections. Local records are unchanged.","connections");
    }
  }
}

// The existing result cells cannot distinguish default zero from recorded zero.
const RANKED_POST_METRICS=[["result_reach","Reach"],["result_saves","Saves"],["result_clicks","Clicks"]];
let personalReportPosts=null;
const queueResultHistory=/^(?:Results recorded|Result likha): reach (\d{1,13}), saves (\d{1,13}), clicks (\d{1,13})$/;
function manualPostRecordingDay(post){
  const history=post.history||[];
  for(let i=history.length-1;i>=0;i--){
    const entry=history[i];
    if(entry.what===MANUAL_POST_HISTORY)return validDate(entry.at)?entry.at:"";
    // Other history may change the published identity. Do not assign an
    // older marker to the current account after such a change.
    if(entry.what!=="Future repeat drafts stopped"&&!queueResultHistory.test(entry.what))return "";
  }
  return "";
}
function resultHistoryEvidence(post){
  const last=post.history?.at(-1);
  const match=queueResultHistory.exec(last?.what||"");
  return match&&validDate(last.at)&&RANKED_POST_METRICS.every(([field],i)=>post[field]===+match[i+1])?last.at:"";
}
function loadPersonalReportPosts(){
  const scope=personalBrowserMutationScope();
  if(!scope||storageRecoveryPending||unreadableStorage.has("sm-posts")){
    personalReportPosts=null;return null;
  }
  try{
    const raw=localStorage.getItem("sm-posts")||"[]";
    if(personalReportPosts?.scope===scope&&personalReportPosts.raw===raw)return personalReportPosts;
    const saved=JSON.parse(raw);
    if(!Array.isArray(saved))return null;
    const personal=sanitizePosts(saved).filter(p=>personalCachePost(p));
    const ranked=personal.filter(p=>p.id&&p.status==="posted"&&validDate(p.date)&&p.account
      &&!isPlaceholderHandle(p.account)&&!isMessageOnly(p.platform)
      &&RANKED_POST_METRICS.some(([field])=>p[field]>0)&&resultHistoryEvidence(p));
    const activity=[];
    for(const post of personal){
      if(!post.id||!isLocalPersonalPost(post)||post.status!=="posted"||!post.account
        ||isPlaceholderHandle(post.account)||isMessageOnly(post.platform))continue;
      const recordedDay=manualPostRecordingDay(post);
      if(recordedDay)activity.push({...post,recordedDay});
    }
    return personalReportPosts={scope,raw,personal,ranked,activity};
  }catch{personalReportPosts=null;return null;}
}
function renderFocusedQueuePost(){
  const scopeNode=document.getElementById("q-day-scope"),clear=document.getElementById("q-date-clear");
  const target=document.getElementById("posts"),saved=loadPersonalReportPosts();
  const source=saved?.personal.find(p=>p.id===queueEntryPostId);
  const current=posts.find(p=>p.id===queueEntryPostId&&personalCachePost(p));
  scopeNode.hidden=false;clear.hidden=false;clear.textContent="Return to Queue";
  scopeNode.querySelector("strong").textContent="Personal post";
  lastVisiblePostIds=new Set();
  if(!source||!current){
    target.innerHTML='<p class="empty">'+(saved?"This Personal post is no longer available here.":"Review browser access in Settings before opening this Personal post.")+'</p>';
    return;
  }
  if(JSON.stringify(source)!==JSON.stringify(sanitizePosts([current])[0])){
    target.innerHTML='<p class="empty">This post changed in another tab. Reload to see the latest saved version.</p>';
    return;
  }
  lastVisiblePostIds.add(current.id);
  target.innerHTML=postHTML(current,true);
}
function renderAnalyticsTopPosts(source,bounds,matches){
  let section=document.getElementById("an-top-posts");
  if(!section){
    section=document.createElement("section");
    section.id="an-top-posts";section.className="workspace-form-band an-top-posts";
    section.setAttribute("aria-labelledby","an-top-posts-title");
    section.innerHTML=`<div class="an-top-head"><div><h2 class="sectitle" id="an-top-posts-title">Top posts</h2>
      <p class="sub">Rank Personal posts by results recorded in Queue, not live provider data.</p></div>
      <label>Rank by<select id="an-top-metric">${RANKED_POST_METRICS.map(([field,label])=>'<option value="'+field+'">'+label+'</option>').join("")}</select></label>
      </div><p class="an-top-scope sub" aria-live="polite"></p><div class="an-top-list"></div>`;
    section.querySelector("select").addEventListener("change",renderStats);
    document.getElementById("s-analytics").append(section);
  }
  const metric=section.querySelector("select").value,label=RANKED_POST_METRICS.find(([field])=>field===metric)?.[1];
  const list=section.querySelector(".an-top-list"),context=section.querySelector(".an-top-scope");
  const platform=document.getElementById("a-filter").value;
  const scopeName=analyticsScopeTitle(platform||"All accounts");
  context.textContent=scopeName+" · Saved post dates: "+analyticsPeriod(bounds);
  const rank=source?.ranked.filter(post=>post[metric]>0&&post.date<=bounds.to&&(!bounds.from||post.date>=bounds.from)
    &&analyticsScopeIncludes(reportKey(post))&&matches({...post,source:"manual"}))
    .sort((a,b)=>b[metric]-a[metric]||b.date.localeCompare(a.date)||a.id-b.id)||[];
  if(!rank.length){
    const empty=!source
      ?"Review browser access before showing Personal results."
      :analyticsPlatform.endsWith("|")
        ?"A platform total is not an individual post account. Choose a named account or All accounts and totals."
        :"No current positive "+(label||"metric").toLowerCase()+" results match this report. In Queue, open a Posted Personal post’s More menu and choose Record results.";
    list.innerHTML='<div class="empty">'+esc(empty)+' <a href="'+(source?"#queue":"#settings")+'">'+(source?"Open Queue":"Open Settings")+'</a></div>';
    return;
  }
  list.innerHTML='<ol>'+rank.slice(0,10).map(post=>{
    const thumbnail=post.media?.startsWith("data:image/")?post.media:"";
    const caption=effectiveVariant(post),short=sliceChars(caption,132)+(charCount(caption)>132?"…":"");
    const number=post[metric];
    return `<li class="an-top-item">${thumbnail?'<img src="'+esc(thumbnail)+'" alt="" loading="lazy">':""}<div class="an-top-post">
      <p class="an-top-caption">${esc(short)}</p>
      <p class="meta-text">${esc(post.platform+" · "+post.account+" · "+post.date)}</p>
      <p class="meta-text">Recorded in Queue · ${esc(resultHistoryEvidence(post))}${!thumbnail&&(post.media||post.media_items?.length)?" · Media in Queue":""}</p>
    </div><div class="an-top-score">
      <strong>${fmtNum(number)} <span>${esc(label.toLowerCase())}</span></strong>
      <a class="ghost small" href="#queue?post=${post.id}" aria-label="Open in Queue: ${esc(sliceChars(caption,64))}">Open in Queue</a>
    </div></li>`;
  }).join("")+'</ol>'+(rank.length>10?'<p class="sub">Showing 10 of '+fmtNum(rank.length)+' matching posts.</p>':"")
    +'<p class="hintline">Only positive recorded values are ranked. An older result is excluded after a post is edited; review and record it again in Queue. These are separate from account exports.</p>';
}
window.addEventListener("storage",event=>{
  if(event.key!==null&&!["sm-posts","sm-backend","sm-local-owner","sm-save-marker"].includes(event.key))return;
  if(currentSection==="analytics"&&document.getElementById("s-analytics").classList.contains("active"))renderStats();
  if(currentSection==="queue"&&queueEntryPostId)renderPosts();
});
function analyticsQueueAccounts(source){
  return [...(source?.activity||[]),...(source?.ranked||[])];
}
function renderAnalyticsActivity(source,bounds,matches){
  let panel=document.getElementById("an-posting-activity");
  if(!panel){
    panel=document.createElement("section");
    panel.id="an-posting-activity";panel.className="workspace-form-band an-posting-activity";
    panel.setAttribute("aria-labelledby","an-activity-title");
    panel.innerHTML=`<h2 class="sectitle" id="an-activity-title">Recorded posting activity</h2>
      <p class="sub">Personal posts you marked as posted on this device, by the day you recorded them in Karachi time. Not a provider publication count.</p>
      <p class="sub an-activity-summary" aria-live="polite"></p><div class="an-activity-body"></div>`;
    document.getElementById("s-analytics").append(panel);
  }
  const scope=analyticsScopeTitle(document.getElementById("a-filter").value||"All accounts");
  const summary=panel.querySelector(".an-activity-summary"),target=panel.querySelector(".an-activity-body");
  const days=new Map(),networkNames=new Set();
  let total=0;
  for(const post of source?.activity||[]){
    if(post.recordedDay>bounds.to||(bounds.from&&post.recordedDay<bounds.from)
       ||!analyticsScopeIncludes(reportKey(post))||!matches({...post,date:post.recordedDay,source:"manual"}))continue;
    if(!days.has(post.recordedDay))days.set(post.recordedDay,new Map());
    const counts=days.get(post.recordedDay);
    counts.set(post.platform,(counts.get(post.platform)||0)+1);
    networkNames.add(post.platform);total++;
  }
  summary.textContent=scope+" · "+analyticsPeriod(bounds)+(total?" · "+plural(total,"recorded post","recorded posts"):"");
  if(!days.size){
    target.innerHTML='<p class="empty">'+(!source?"Review browser access in Settings before showing local posting history.":
      analyticsPlatform.endsWith("|")?"Choose a named account or All accounts and totals to see individual post activity.":
      "No matching manual recordings. In Queue, choose Mark as posted after you publish a Personal post.")+'</p>';
    return;
  }
  const networks=[...networkNames].sort((a,b)=>a.localeCompare(b));
  const shown=[...days].sort(([a],[b])=>b.localeCompare(a)).slice(0,30);
  const peak=shown.reduce((max,[,counts])=>Math.max(max,...counts.values()),1);
  target.innerHTML=`<div class="an-tablewrap an-activity-scroll" role="region" tabindex="0" aria-label="Manual posting activity by network">
    <table class="an-table"><caption class="sr-only">Manual recordings per day and network</caption>
      <thead><tr><th scope="col">Day recorded</th>${networks.map(name=>`<th scope="col" class="num">${esc(name)}</th>`).join("")}</tr></thead>
      <tbody>${shown.map(([day,counts])=>`<tr><th scope="row"><time datetime="${day}">${day}</time></th>
        ${networks.map(name=>{
          const count=counts.get(name);
          return count?`<td class="num"><span class="an-activity-meter" aria-hidden="true"><i data-dyn="width:${Math.round(count/peak*100)}%"></i></span><strong>${fmtNum(count)}</strong></td>`
            :'<td class="num"><span aria-label="No saved recording">—</span></td>';
        }).join("")}</tr>`).join("")}</tbody>
    </table></div>
    ${days.size>shown.length?'<p class="sub">Showing the 30 latest of '+fmtNum(days.size)+' recorded days. Choose a shorter date range to review older records.</p>':""}
    <p class="hintline">A dash means no saved recording. Networks without a match are omitted. Ambiguous marks, synced posts and Team posts are not counted. Separate from account exports.</p>`;
}
function renderStats(){
  if(analyticsAccountSet.size&&analyticsAccountSession!==personalSyncScope())analyticsAccountSet=new Map();
  const el=document.getElementById("stats"),reportPosts=loadPersonalReportPosts(),queueAccounts=analyticsQueueAccounts(reportPosts);
  renderAnalyticsScopes(queueAccounts);
  const today=karachiDate(),bounds=analyticsDateBounds(today),matches=analyticsMatcher();
  if(analyticsReceiptRecord&&(analyticsReceiptScope!==personalSyncScope()||!stats.includes(analyticsReceiptRecord)
    ||!onlyAnalyticsDateExcludes(analyticsReceiptRecord,bounds,matches)))clearAnalyticsDateReceipt();
  renderAnalyticsActivity(reportPosts,bounds,matches);
  renderAnalyticsTopPosts(reportPosts,bounds,matches);
  const rows=matchingAnalyticsRecords(bounds);
  const future=stats.map((s,idx)=>({s,idx})).filter(({s})=>s.date>today&&matches(s)&&analyticsScopeIncludes(reportKey(s)));
  renderAnalytics(rows,future.length,today,bounds,!!queueAccounts.length);
  const exportButton=document.querySelector('[data-act="exportAnalyticsCSV"]');
  if(exportButton){
    exportButton.disabled=!rows.length;
    exportButton.textContent=rows.length?"Export CSV ("+rows.length+")":"Export CSV";
    paintAnalyticsReportButton(exportButton,rows.length);
  }
  const futureBox=document.getElementById("analytics-future");
  futureBox.hidden=!future.length;
  if(!stats.length){futureBox.replaceChildren();el.replaceChildren();setCount("a-count","");renderNavCounts();return;}
  const max=Math.max.apply(null,rows.map(({s})=>s.followers).concat([1]));
  /* Cycle 31 (792): record list pehlay 200, search/filter se baqi */
  const shownRows=rows.slice(0,200);
  setCount("a-count","Showing "+shownRows.length+" of "+plural(rows.length,"matching record","matching records")+(rows.length>shownRows.length?"; CSV includes all matching records":""));
  // Cycle 11 (320): pichla record har row par poori list se nahi
  // dhunda jata, aik dafa map banta hai
  const prevByIdx=new Map();
  const byKey=new Map();
  stats.map((x,idx)=>({x,idx})).filter(({x})=>matches(x))
    .sort((a,b)=>a.x.date<b.x.date?-1:a.x.date>b.x.date?1:a.idx-b.idx)
    .forEach(({x,idx})=>{
      const k=x.platform+"\n"+String(x.account||"").trim().replace(/^@+/,"") /* Cycle 34 (839) */.normalize("NFC").toLowerCase(); /* Cycle 15 (406) + Cycle 26 (676) */
      prevByIdx.set(idx,byKey.get(k)||null);
      byKey.set(k,x);
    });
  const mainRows=shownRows.length?shownRows.map(({s,idx})=>{ /* Cycle 31 (792) */
    const prev=prevByIdx.get(idx);
    const diff=prev?(+s.followers)-(+prev.followers):null;
    const growth=diff===null?"":diff>0?`, change since last matching record: <span class="ok">${diff.toLocaleString("en")} more</span>`:diff<0?`, change since last matching record: <span class="an-down">${Math.abs(diff).toLocaleString("en")} fewer</span>`:", no change since the last matching record";
    return `<div class="item"><div class="main">
    <div class="meta"><span>${esc(s.date)}</span><span>${esc(s.platform)}</span><span>${esc(s.account||"Platform total")}</span><span>${esc(analyticsSource(s.source))}</span></div>
    <div class="text"><b class="fwmed">${Number(s.followers).toLocaleString("en")}</b> followers, reach ${fmtNum(s.reach)}, engagement ${fmtNum(s.engagement)}, posts ${fmtNum(s.posts_count)}${growth}</div>
    <div class="bar mw420" role="img" aria-label="${esc(s.platform)} followers ${Number(s.followers).toLocaleString("en")}"><i data-dyn="width:${Math.max(0,Math.min(100,Math.round((+s.followers||0)/max*100)))}%"></i></div>
  </div><div class="acts"><button type="button" class="plain" data-act="editStat" data-ev="click" data-args='[${idx}]'>Edit</button><button type="button" class="plain" data-fkey="stat-del-${idx}" data-act="delStat" data-ev="click" data-args='[${idx}]'>Delete</button></div></div>`;}).join(""):
    '<div class="empty"><b>No matching records.</b> Try changing the date range, search or filters.</div>';
  const delayed=future.slice(0,50);
  el.innerHTML=mainRows;
  futureBox.innerHTML=future.length?`<details class="panel"><summary>Review future-dated records (${future.length})</summary><p class="hintline">These are not included in analytics or CSV exports until their dates are no longer in the future.</p>${delayed.map(({s,idx})=>`<div class="row"><div class="main"><span>${esc(s.date)} · ${esc(s.platform)} · ${esc(s.account||"Platform total")}</span></div><button type="button" class="plain" data-act="editStat" data-ev="click" data-args='[${idx}]'>Edit date</button></div>`).join("")}${future.length>delayed.length?`<p class="hintline">The first 50 are shown.</p>`:""}</details>`:"";
  renderNavCounts();
}
function delStat(idx){
  const removed=stats[idx];if(!removed||!analyticsStorageCurrent())return;
  const next=stats.filter(row=>row!==removed);
  if(!store.set(ANALYTICS_STORE_KEY,next))return;
  stats=next;
  if(editingStat===removed)cancelStatEdit();
  preserveFocus(()=>{renderStats();renderDash();});
  toast("Record deleted.",()=>{
    if(!analyticsStorageCurrent())return;
    if(stats.some(s=>statRecordKey(s)===statRecordKey(removed)))return toast("A replacement record already exists for this account and date.");
    const restored=stats.slice();
    restored.splice(Math.min(idx,stats.length),0,removed);
    if(store.set(ANALYTICS_STORE_KEY,restored)){stats=restored;renderStats();renderDash();}
  });
}
let editingStat=null; /* Cycle 13 (359): move the old record only after confirmation and storage. */
const statRecordKey=s=>analyticsKey(s.platform,s.account)+"\n"+s.date;
const analyticsDateReceipt=document.createElement("div");
analyticsDateReceipt.className="row an-date-receipt";
analyticsDateReceipt.innerHTML='<p class="hintline" role="status"></p><button type="button" class="ghost small" hidden>Go to date range</button>';
document.querySelector("#s-analytics .analytics-entry").append(analyticsDateReceipt);
const [analyticsReceiptStatus,analyticsReceiptAction]=analyticsDateReceipt.children;
let analyticsReceiptRecord=null,analyticsReceiptScope="";
function clearAnalyticsDateReceipt(){
  analyticsReceiptRecord=null;analyticsReceiptScope="";
  analyticsReceiptAction.hidden=true;analyticsReceiptStatus.textContent="";
}
function onlyAnalyticsDateExcludes(row,bounds=analyticsDateBounds(),matches=analyticsMatcher()){
  return matches(row)&&analyticsScopeIncludes(reportKey(row))&&!statsInRange(bounds).includes(row);
}
analyticsReceiptAction.addEventListener("click",()=>{
  const ranged=document.querySelector('#s-analytics.active .an-range button[aria-pressed="true"]');
  if(currentSection!=="analytics"||analyticsReceiptAction.hidden||!ranged?.getClientRects().length)return;
  ranged.scrollIntoView({block:"center",inline:"nearest",behavior:"instant"});
  ranged.focus({preventScroll:true});
});
function cancelStatEdit(){
  editingStat=null;
  for(const id of ["a-followers","a-reach","a-engagement","a-posts"])document.getElementById(id).value="";
  document.querySelector('[data-act="addStat"]').textContent="Save";
  document.getElementById("a-cancel-edit").hidden=true;
}
function editStat(idx){
  const s=stats[idx];if(!s||!analyticsStorageCurrent())return;
  editingStat=s;
  document.getElementById("a-platform").value=s.platform;
  document.getElementById("a-date").value=s.date;
  renderAnalyticsAccountSelect(false);
  document.getElementById("a-account").value=s.account
    ?[...document.getElementById("a-account").options].find(o=>sameAccount(o.value,s.account))?.value||""
    :ANALYTICS_PLATFORM_TOTAL;
  document.getElementById("a-followers").value=s.followers;
  document.getElementById("a-reach").value=s.reach??"";
  document.getElementById("a-engagement").value=s.engagement??"";
  document.getElementById("a-posts").value=s.posts_count??"";
  document.querySelector('[data-act="addStat"]').textContent="Save changes";
  document.getElementById("a-cancel-edit").hidden=false;
  document.getElementById("a-followers").focus();
}
async function addStat(){
  const expected=analyticsStorageBase;
  if(!analyticsStorageCurrent(expected))return;
  const fEl=document.getElementById("a-followers"),rEl=document.getElementById("a-reach"),
        eEl=document.getElementById("a-engagement"),pEl=document.getElementById("a-posts");
  const fRaw=fEl.value.trim(),rRaw=rEl.value.trim(),eRaw=eEl.value.trim(),pcRaw=pEl.value.trim(); /* Cycle 39 (946) */
  /* Cycle 39 (946): 1,000 aur 12.5k bhi asal number hain */
  const num39=v=>{const n=_num(v);return Number.isFinite(n)&&n>=0&&Number.isInteger(n)?String(n):null;};
  const f=num39(fRaw),r=rRaw===""?"":num39(rRaw),e=eRaw===""?"":num39(eRaw),pc=pcRaw===""?"":num39(pcRaw);
  if(f===null)return toast("Enter a follower count such as 1200, 1,200 or 12.5k.");
  for(const [v,label] of [[r,"Reach"],[e,"Engagement"],[pc,"Posts"]])
    if(v===null)return toast(label+": enter a value such as 1200, 1,200 or 12.5k.");
  const plat=document.getElementById("a-platform").value;
  const today=document.getElementById("a-date").value||karachiDate(); /* Cycle 21 (562) */
  if(!validDate(today))return toast("Enter a valid date.");
  // Cycle 9 (265): mustaqbil ka record latest ban jata tha, be-had bara
  // number sync par girta tha
  if(today>karachiDate())return toast("Use today’s date or an earlier date.");
  if(+f>1000000000000||+(r||0)>1000000000000||+(e||0)>1000000000000||+(pc||0)>1000000000)
    return toast("This number is too large. Check it and try again.");
  const selection=document.getElementById("a-account").value.trim();
  if(!selection){document.getElementById("a-account").focus();return toast("Choose an account or select the platform total.");}
  const account=selection===ANALYTICS_PLATFORM_TOTAL?"":selection;
  if(charCount(account)>120) /* Cycle 18 (490) */return toast("Use no more than 120 characters for the account."); /* Cycle 14 (380/384) */
  if(hasBadChars(account)||linkLikeAccount(account)||badHandleShape(account)
      ||/^@+$/.test(account)||invisibleHandle(account)) /* Cycle 36 (878) + Cycle 37 (905) */
    return toast("Enter a handle without links or hidden characters.");
  const manual={date:today,platform:plat,account,followers:+f,
    reach:r===""?null:+r,engagement:e===""?null:+e,posts_count:pc===""?null:+pc,source:"manual"};
  const old=editingStat,duplicate=stats.find(x=>x!==old&&statRecordKey(x)===statRecordKey(manual));
  if(!old&&!duplicate&&stats.length>=5000)return toast("The record list is full (5,000). Remove old records first.");
  const baseline=stats;
  const duplicateLabel=plat+" ("+(account||"platform total")+")";
  if(duplicate&&!(await askConfirm("Replace the record for "+duplicateLabel+" on "+today+"? Empty optional fields will be saved as not recorded.",{safeDefault:true})))return;
  if(!duplicate&&old&&old.source&&old.source!=="manual"
    &&!(await askConfirm("Save this provider record as a manual record?",{safeDefault:true})))return;
  if(baseline!==stats||editingStat!==old||(old&&!stats.includes(old))||(duplicate&&!stats.includes(duplicate)))
    return toast("The record changed. Reopen it before saving.");
  if(!analyticsStorageCurrent(expected))return;
  const updated=stats.filter(x=>x!==old&&x!==duplicate).concat(manual);
  if(!store.set("sm-stats",updated))return;
  stats=updated;cancelStatEdit();
  renderStats();renderDash();
  const visible=matchingAnalyticsRecords().some(({s})=>s===manual);
  const receipt=old||duplicate?"Record updated.":"Record saved.";
  clearAnalyticsDateReceipt();
  if(!visible&&currentSection==="analytics"&&onlyAnalyticsDateExcludes(manual)){
    analyticsReceiptRecord=manual;analyticsReceiptScope=personalSyncScope();
    analyticsReceiptStatus.textContent=receipt+" "+manual.date+" is outside this report’s date range.";
    analyticsReceiptAction.hidden=false;
  }else toast(receipt+(visible?"":" It falls outside this report."));
}

function renderBio(){const el=document.getElementById("bio-list");
  const copyBtn=document.getElementById("copy-bio-btn");if(copyBtn)copyBtn.disabled=!bio.length;
  el.innerHTML=(bio.length?bio.slice(0,200).map((b,i)=> /* Cycle 34 (853) */`<div class="item"><div class="main">
    <div class="title">${esc(b.name)}</div><div class="desc">${safeBioUrl(b.url)?`<a href="${esc(safeBioUrl(b.url))}"${/^https?:/.test(safeBioUrl(b.url))?' target="_blank" rel="noopener noreferrer"':""}>${esc(b.url)}</a>`:esc(b.url)}</div></div>
    <div class="acts"><button type="button" class="plain" aria-label="Move up" data-fkey="bio-up-${i}"${i===0?" disabled":""} data-act="moveBio" data-ev="click" data-args='[${i},-1]'>↑</button>
    <button type="button" class="plain" aria-label="Move down" data-fkey="bio-dn-${i}"${i===bio.length-1?" disabled":""} data-act="moveBio" data-ev="click" data-args='[${i},1]'>↓</button>
    <button type="button" class="plain" data-act="editBio" data-ev="click" data-args='[${i}]'>Edit</button>
    <button type="button" class="plain" data-act="copyBioLink" data-ev="click" data-args='[${i}]'>Copy</button>
    <button type="button" class="plain danger-text" data-act="delBio" data-ev="click" data-args='[${i}]'>Delete</button></div></div>`).join(""):
    '<div class="empty"><b>No links yet</b> Add a link above to start your list.</div>')+(bio.length>200?`<div class="empty">Showing 200 of ${bio.length} links.</div>`:"");} /* Cycle 34 (853) */
function bioMutationSnapshot(){
  try{
    const scope=personalBrowserMutationScope();
    if(!scope||storageRecoveryPending||unreadableStorage.has("sm-bio"))return null;
    const raw=localStorage.getItem("sm-bio"),view=JSON.stringify(bio);
    if(raw!==view){
      const saved=JSON.parse(raw??"[]");
      if(!Array.isArray(saved)||saved.length!==bio.length||JSON.stringify(sanitizeBio(saved))!==view)
        return null;
    }
    return {scope,raw,view};
  }catch{return null;}
}
function bioMutationStillCurrent(reviewed){
  const current=bioMutationSnapshot();
  return !!reviewed&&!!current&&reviewed.scope===current.scope&&reviewed.raw===current.raw&&reviewed.view===current.view;
}
function bioLinksChanged(){
  toast("Bio links changed or could not be read. Reload Library before trying again.");
}
function addBio(){
  const nameEl=document.getElementById("bio-name"),urlEl=document.getElementById("bio-url");
  const name=nameEl.value.trim(),url=urlEl.value.trim();
  if(!name||!url)return toast("Enter both a name and a link.");
  if(hasBadChars(name))return toast("Remove hidden control characters from the name."); /* Cycle 36 (878) */
  if(charCount(name)>120) /* Cycle 18 (490) + Cycle 24 (645): had har jagah 120 hai */return toast("Use no more than 120 characters for the name.");
  if(url.length>500)return toast("Use no more than 500 characters for the link."); /* Cycle 14 (384) */
  const clean=safeBioUrl(url); /* Cycle 39 (943) */
  if(!clean||clean.length>500)return toast("Enter a valid link, email address or phone number within 500 characters."); /* Cycle 28 (725) */
  const norm=u=>{try{const x=new URL(safeBioUrl(u));return x.protocol+"//"+x.host+x.pathname.replace(/\/$/,"")+x.search+x.hash;}catch(e){return safeBioUrl(u);}}; /* Cycle 26 (685) */
  if(bio.some(b=>norm(b.url)===norm(clean)))return toast("This link is already on the list.");
  if(bio.length>=5000)return toast("The link list is full (5,000). Remove old links first."); /* Cycle 34 (853) */
  if(!bioMutationSnapshot())return bioLinksChanged();
  const next=bio.concat({name,url:clean,sort:bio.reduce((m,b)=>Math.max(m,+b.sort||0),-1)+1}); /* Cycle 27 (704) */
  if(!store.set("sm-bio",next))return;
  bio=next;
  nameEl.value="";urlEl.value="";renderBio();renderLibrary();nameEl.focus();
  toast("Link added.");
}
async function editBio(i){
  const b=bio[i];if(!b)return;
  const reviewed=bioMutationSnapshot();
  const current=()=>currentSection==="library"&&bio[i]===b&&bioMutationStillCurrent(reviewed);
  if(!current())return bioLinksChanged();
  const name=await askPrompt("Link name",b.name);if(name===null)return;
  if(!current())return bioLinksChanged();
  const url=await askPrompt("Link URL",b.url);if(url===null)return;
  if(!current())return bioLinksChanged();
  if(!name.trim()||!url.trim())return toast("Enter both a name and a link.");
  if(hasBadChars(name))return toast("Remove hidden control characters from the name."); /* Cycle 36 (878) */
  if(charCount(name.trim())>120||charCount(url.trim())>500) /* Cycle 18 (490) + Cycle 24 (645) */return toast("Use at most 120 characters for the name and 500 for the link.");
  const clean=safeBioUrl(url.trim()); /* Cycle 39 (943) */
  if(!clean||clean.length>500)return toast("Enter a valid link, email address or phone number within 500 characters."); /* Cycle 28 (725) */
  const norm=u=>{try{const x=new URL(safeBioUrl(u));return x.protocol+"//"+x.host+x.pathname.replace(/\/$/,"")+x.search+x.hash;}catch(e){return safeBioUrl(u);}}; /* Cycle 26 (685) */
  if(bio.some((x,j)=>j!==i&&norm(x.url)===norm(clean)))return toast("This link is already on the list.");
  const next=bio.map((entry,index)=>index===i?{...entry,name:name.trim(),url:clean}:entry);
  if(!store.set("sm-bio",next))return;
  bio=next;
  renderBio();renderLibrary();toast("Link updated.");
}
function moveBio(i,dir){
  const j=i+dir;if(j<0||j>=bio.length)return toast(dir<0?"This link is already first.":"This link is already last.");
  if(!bioMutationSnapshot())return bioLinksChanged();
  const next=bio.map((_,index)=>({...bio[index===i?j:index===j?i:index],sort:index}));
  if(!store.set("sm-bio",next))return;
  bio=next;
  preserveFocus(()=>{renderBio();renderLibrary();});
  toast("Order updated.");
}
function delBio(i){
  const removed=bio[i];if(!removed)return;
  if(!bioMutationSnapshot())return bioLinksChanged();
  const next=bio.filter((_,index)=>index!==i);
  if(!store.set("sm-bio",next))return;
  bio=next;
  const deletion=bioMutationSnapshot();
  renderBio();renderLibrary();
  toast("Link deleted.",()=>{
    if(!bioMutationStillCurrent(deletion))return bioLinksChanged();
    const restored=bio.slice();restored.splice(Math.min(i,restored.length),0,removed);
    if(store.set("sm-bio",restored)){bio=restored;renderBio();renderLibrary();}
  });
}
function copyBioLink(i){const b=bio[i];if(!b)return;
  const u=safeBioUrl(b.url);if(!u)return toast("This link is invalid and was not copied."); /* Cycle 39 (943) */
  copyText(u,"Link copied.");}
function copyBio(){
  const rows=bio.map(b=>({name:b.name,url:safeBioUrl(b.url)})).filter(b=>b.url); /* Cycle 39 (943) */
  if(!rows.length)return toast("Add a valid link first.");
  copyText(rows.map(b=>b.name+": "+b.url).join("\n"),
    "All links copied."+(rows.length<bio.length?" "+plural(bio.length-rows.length,"invalid link","invalid links")+" skipped.":""));
}
function personalBackupPost(p){
  const {server_id,workspace_id,workspace_name,assignee_member_id,author_id,user_id,...local}=p;
  return local;
}
function safeBackupDraft(value){
  if(!value||typeof value!=="object"||Array.isArray(value)||value.workspace||!resolvePlatform(value.platform))return null;
  const plain=(v,max)=>typeof v==="string"&&!hasBadChars(v)&&charCount(v)<=max?v:"";
  const account=val=>{const a=normHandle40(plain(val,120));return !a||linkLikeAccount(a)||badHandleShape(a)||invisibleHandle(a)||/^@+$/.test(a)?"":a;};
  const media=safeUrl(value.media),alt=primaryMediaAlt(value),cross=Array.isArray(value.cross)
    ?[...new Set(value.cross.map(resolvePlatform).filter(Boolean))]:[];
  return {text:plain(value.text,70000),platform:resolvePlatform(value.platform),account:account(value.account),
    ...(value.destinationChosen===true?{destinationChosen:true}:{}),
    date:normDate39(value.date),time:normTime(value.time),status:"draft",
    media:media.length<=500?media:"",mediaDropped:!!value.mediaDropped||/^data:/.test(String(value.media||"")),
    ...(alt?{alt_texts:[alt]}:{}),
    ...(draftYoutubeTitle(value.youtube_title)?{youtube_title:draftYoutubeTitle(value.youtube_title)}:{}),
    comment:plain(value.comment,5000),variantX:plain(value.variantX,70000),variantLi:plain(value.variantLi,70000),
    variantLiPage:plain(value.variantLiPage,70000),
    variants:(value.variants&&typeof value.variants==="object"&&!Array.isArray(value.variants))
      ?Object.fromEntries(Object.entries(value.variants).map(([k,val])=>[resolvePlatform(k),plain(val,70000)]).filter(([k,val])=>k&&!Object.hasOwn(VARIANT_FIELDS,k)&&hasVisible(val)).slice(0,19)):{},
    type:normEnum38(value.type,["post","reel","story","carousel","video","text"],"post"),
    tz:normTz38(value.tz),workspace:"",assignee:"",recycle:String(repeatFields(value).recycle),
    ...(repeatFields(value).recycle_until?{recycle_until:repeatFields(value).recycle_until}:{}),
    cross,crossAccounts:Object.fromEntries(cross.map(plat=>[plat,account(value.crossAccounts?.[plat])]))};
}
const ACCOUNT_QUEUE_TIMES_KEY="sm-account-queue-times";
const QUEUE_WEEKDAYS=[[1,"Mon","Monday"],[2,"Tue","Tuesday"],[3,"Wed","Wednesday"],[4,"Thu","Thursday"],
  [5,"Fri","Friday"],[6,"Sat","Saturday"],[0,"Sun","Sunday"]];
/* Cycle 29 (743): kharab queue slot record screen nahi girata */
const cleanSlots29=v=>{const out=Array.isArray(v)?[...new Set(v.map(t=>normTime(t)).filter(Boolean))].sort().slice(0,24):[]; /* Cycle 38 (935) */
  return out.length?out:["09:00","13:00","19:00"];};
const readAccountQueueTimes=()=>cleanAccountQueueTimes(store.get(ACCOUNT_QUEUE_TIMES_KEY,[]));
function queueTimeAccounts(){
  const options=new Map();
  for(const item of PLATFORMS){
    const platform=resolvePlatform(basePlatform(item.name)),account=item.user;
    if(!platform||!account||isPlaceholderHandle(account)||isUnconnectedStarterAccount(item))continue;
    const key=connKey(platform,account);
    if(!options.has(key))options.set(key,{platform,account});
  }
  return options;
}
function queueTimePlan(platform,account,workspace){
  const key=connKey(platform,account);
  const custom=!workspace&&account&&queueTimeAccounts().has(key)
    ?readAccountQueueTimes().find(entry=>connKey(entry.platform,entry.account)===key):null;
  return {custom,slots:custom?.slots||cleanSlots29(store.get("sm-queue-slots",null))}; /* Cycle 29 (743) */
}
const NO_OPEN_QUEUE_SLOT="No open slot was found. Add time slots in Settings or choose a date manually.";
function nextConfiguredQueueTime(platform,account,workspace,timezone,excludeId){
  const {slots,custom}=queueTimePlan(platform,account,workspace);
  const now=Date.now(),today=todayInTz(timezone); /* Cycle 21 (569): anchor the search in the draft time zone. */
  // Cycle 23 (624): same destination and workspace only. Compare actual instants across time zones.
  const taken=new Set(posts.filter(p=>p.id!==excludeId&&p.date&&p.status!=="posted"
    &&String(p.workspace_id||"")===workspace&&p.platform===platform&&sameAccount(p.account,account))
    .map(p=>postDueMs(p)));
  for(let offset=0;offset<=14;offset++){
    const date=addDaysISO(today,offset);if(!date)continue; /* Cycle 33 (832): bounded valid calendar days. */
    const weekday=new Date(date+"T00:00:00Z").getUTCDay();
    if(custom?.days&&!custom.days.includes(weekday))continue;
    const time=(custom?.daySlots?.[weekday]||slots).find(t=>{
      const instant=postDueMs({date,time:t,timezone});
      return Number.isFinite(instant)&&instant>now&&!taken.has(instant);
    });
    if(time)return {date,time};
  }
  return null;
}
function cleanQueueDaySlots(value,days){
  if(value===undefined)return {};
  if(!value||typeof value!=="object"||Array.isArray(value))return null;
  const daySlots={};
  for(const [key,times] of Object.entries(value)){
    if(!/^[0-6]$/.test(key)||(days&&!days.includes(Number(key)))
      ||!Array.isArray(times)||!times.length||times.length>24)return null;
    const normalized=times.map(t=>typeof t==="string"?normTime(t):"");
    if(normalized.some(t=>typeof t!=="string"||!t))return null;
    daySlots[key]=[...new Set(normalized)].sort();
  }
  return daySlots;
}
function cleanAccountQueueTimes(value){
  if(!Array.isArray(value))return [];
  const seen=new Set(),result=[];
  for(const entry of value.slice(0,100)){
    if(!entry||typeof entry.platform!=="string"||typeof entry.account!=="string")continue;
    const platform=resolvePlatform(entry.platform),account=entry.account.trim();
    if(!platform||!account||charCount(account)>120||!hasVisible(account)||hasBadChars(account)
      ||linkLikeAccount(account)||badHandleShape(account)||invisibleHandle(account)||/^@+$/.test(account)||isPlaceholderHandle(account))continue;
    if(!Array.isArray(entry.slots)||!entry.slots.length||entry.slots.length>24||entry.slots.some(t=>typeof t!=="string"||!normTime(t)))continue;
    if(entry.days!==undefined&&(!Array.isArray(entry.days)||!entry.days.length||entry.days.length>7
      ||entry.days.some(day=>!Number.isInteger(day)||day<0||day>6)))continue;
    const days=entry.days===undefined?null:QUEUE_WEEKDAYS.map(([day])=>day).filter(day=>entry.days.includes(day));
    const daySlots=cleanQueueDaySlots(entry.daySlots,days);
    const key=connKey(platform,account);
    if(!daySlots||seen.has(key))continue;
    seen.add(key);
    result.push({platform,account,slots:[...new Set(entry.slots.map(normTime))].sort(),
      ...(days&&days.length<7?{days}:{}),...(Object.keys(daySlots).length?{daySlots}:{})});
  }
  return result;
}
function validatePersonalIdeasBackup(value){
  if(!Array.isArray(value)||value.length>200)return null;
  const validField=(field,limit)=>typeof field==="string"&&field.length<=limit&&!hasBadChars(field);
  const iso=field=>typeof field==="string"&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(field)
    &&Number.isFinite(Date.parse(field))&&new Date(field).toISOString()===field;
  const seen=new Set(),ideas=[];
  for(const row of value){
    if(!row||typeof row!=="object"||Array.isArray(row)||typeof row.id!=="string"
      ||!/^[a-z0-9._-]{1,100}$/i.test(row.id)||seen.has(row.id)
      ||!validField(row.title,160)||!hasVisible(row.title)
      ||!validField(row.channel,80)||!validField(row.notes,2000)
      ||!["unassigned","todo","in_progress","ready"].includes(row.stage)
      ||!iso(row.createdAt)||!iso(row.updatedAt))return null;
    const {id,title,channel,notes,stage,createdAt,updatedAt}=row;
    seen.add(id);ideas.push({id,title,channel,notes,stage,createdAt,updatedAt});
  }
  return ideas;
}
const BACKUP_EXTRA_KEYS=["sm-custom-accounts","sm-account-overrides","sm-accounts-list","sm-queue-slots","sm-account-queue-times","sm-tz",
  "sm-contacts","sm-competitors","sm-competitors-meta","sm-sites","sm-campaigns","sm-ai-dm","sm-media-library","sm-wa-local-threads",
  "sm-wa-saved-replies","sm-wa-thread-meta","sm-signatures","sm-streak-goal"];
const BACKUP_STORAGE_KEYS=[...STORAGE_DATA_KEYS,...BACKUP_EXTRA_KEYS,"sm-theme",PERSONAL_DRAFT_KEY,"sm-composer-draft","sm-save-marker"];
function readPersonalBackupSnapshot(){
  const read=()=>BACKUP_STORAGE_KEYS.map(key=>localStorage.getItem(key));
  const raw=read(),check=read();
  if(storageRecoveryPending||raw.some((value,i)=>value!==check[i])||raw.at(-1)!==null)
    throw new Error("unstable backup storage");
  const byKey=new Map(BACKUP_STORAGE_KEYS.map((key,i)=>[key,raw[i]]));
  const object=value=>!!value&&typeof value==="object"&&!Array.isArray(value);
  const value=(key,fallback)=>{
    const rawValue=byKey.get(key);
    if(rawValue===null)return fallback;
    const parsed=JSON.parse(rawValue);
    if(STORAGE_DATA_KEYS.includes(key)&&!(STORAGE_MAP_KEYS.has(key)?object(parsed):Array.isArray(parsed)))
      throw new Error("unreadable backup category");
    return parsed;
  };
  const extra=Object.fromEntries(BACKUP_EXTRA_KEYS.filter(key=>byKey.get(key)!==null).map(key=>[key,value(key)]));
  const personal=sanitizePosts(value("sm-posts",[])).filter(p=>!p.workspace_id&&!p.workspace_name);
  const localIds=new Set(personal.map(x=>String(x.id)));
  const localBlocks=cleanOutreachBlocks(value(OUTREACH_BLOCK_KEY,[]));
  const localDraft=value(PERSONAL_DRAFT_KEY,null)||
    (byKey.get("sm-composer-draft")?{platform:"Instagram",text:byKey.get("sm-composer-draft")}:null);
  const draft=safeBackupDraft(localDraft);
  const theme=byKey.get("sm-theme");
  const ideas=validatePersonalIdeasBackup(value(PERSONAL_IDEAS_KEY,[]));
  if(!ideas)throw new Error("unreadable ideas");
  return {version:1,scope:"personal",exportedAt:new Date().toISOString(),posts:personal.map(personalBackupPost),
    notes:sanitizeNotes(value("sm-notes",{})),stats:sanitizeStats(value("sm-stats",[])),
    outreach:sanitizeOutreach(value("sm-outreach",[])),outreachOptOuts:allOutreachBlocks(localBlocks),
    connected:sanitizeConnected(value("sm-connected",{})),bio:sanitizeBio(value("sm-bio",[])),
    customItems:sanitizeCustom(value("sm-custom",[])),mediaLinks:sanitizeMedia(value("sm-media",[])),
    inbox:sanitizeInbox(value("sm-inbox",[])).map(({server_id,server_scope,...message})=>message),
    employees:sanitizeEmployees(value("sm-employees",[])),assignees:Object.fromEntries(
      Object.entries(value("sm-assign",{})).filter(([id])=>localIds.has(id))),
    extra,settings:theme?{theme}:{},...(byKey.get(PERSONAL_IDEAS_KEY)!==null?{ideas}:{}),...(draft&&draftHasContent(draft)?{draft}:{})};
}
function composerBackupMediaWarning(draft){
  if(draft?.mediaDropped&&!draft.media)
    return " This backup excludes the Composer draft’s device files. Reattach them in Compose.";
  if(draft?.type==="carousel"&&draft.media)
    return " Only the saved media link transfers with the Composer draft, not its slide set. Review the slides in Compose.";
  return "";
}
function exportData(){
  let backup;
  try{backup=readPersonalBackupSnapshot();}
  catch{return toast("Backup not downloaded. Browser data could not be read safely. Reload or restore storage access and try again. Nothing was changed.");}
  const blob=new Blob([JSON.stringify(backup,null,2)],{type:"application/json"});
  if(blob.size>10485760)return toast("This backup is over 10 MB and cannot be restored as one file. Export personal posts as CSV or remove large device attachments first.");
  const a=document.createElement("a");
  a.href=URL.createObjectURL(blob);
  a.download="omnisocial-backup-"+karachiDate()+".json";document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),4000);try{localStorage.setItem("sm-last-backup",karachiDate())}catch(e){}
  renderBackupNote();toast("Personal backup downloaded. Team posts and sign-in settings were not included."
    +(backup.posts.some(p=>localQueueImage(p))?" The backup includes saved previews, not original image files. Save originals from Queue.":"")
    +composerBackupMediaWarning(backup.draft)
    +(draftSaveFault||personalDraftConflict?" Only saved Composer changes were included. Review your draft before closing this tab.":""));
}
function renderBackupNote(){const el=document.getElementById("backup-note");if(!el)return;
  let last="";try{last=localStorage.getItem("sm-last-backup")||""}catch(e){}
  el.textContent=last?"Last export: "+last+".":"No backup exported yet.";}
function validateBackupPreferences(extra){
  const okAcc=c=>c&&typeof c.name==="string"&&typeof c.user==="string"&&hasVisible(c.name)&&c.user.trim()&&!invisibleHandle(c.user) /* Cycle 31 (775) */&&charCount(c.name)<=120&&charCount(c.user)<=120&&!hasBadChars(c.name)&&!hasBadChars(c.user)&&!linkLikeAccount(c.user)&&!badHandleShape(c.user)&&!/^@+$/.test(c.user.trim()); /* Cycle 28 (728) */
  const isPlainObj=v=>!!v&&typeof v==="object"&&!Array.isArray(v);
  const badKeys=new Set(["__proto__","constructor","prototype"]);
  const badProtoUrl=/^\s*(?:javascript|vbscript|file):|^\s*data:\s*(?!image\/(?:png|jpeg|webp|gif);base64,)/i;
  const urlKeys=new Set(["url","src","thumbSrc","media","formAction","href","website","link","avatar"]);
  const stripCtrl=(s,max)=>String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g,"").slice(0,max);
  const cleanNode=(val,depth,keyHint)=>{
    if(depth>8)return undefined;
    if(val===null||typeof val==="boolean")return val;
    if(typeof val==="number")return Number.isFinite(val)?val:0;
    if(typeof val==="string"){
      const lim=keyHint==="customHtml"||keyHint==="customCss"||keyHint==="customJs"||keyHint==="thumbSrc"||keyHint==="src"?120000:8000;
      const cleaned=stripCtrl(val,lim);
      if(urlKeys.has(keyHint)&&badProtoUrl.test(cleaned))return "";
      return cleaned;
    }
    if(Array.isArray(val)){
      const out=[];
      const cap=depth===0?2000:200;
      for(let i=0;i<val.length&&i<cap;i++){
        const item=cleanNode(val[i],depth+1,"");
        if(item!==undefined)out.push(item);
      }
      return out;
    }
    if(isPlainObj(val)){
      const out={};
      const maxKeys=depth===0?500:64;
      let n=0;
      for(const [k,v] of Object.entries(val)){
        if(badKeys.has(k)||n>=maxKeys)continue;
        const cleaned=cleanNode(v,depth+1,k);
        if(cleaned!==undefined){out[k]=cleaned;n++;}
      }
      return out;
    }
    return undefined;
  };
  const safeCount=n=>{const num=Number(n);return Number.isSafeInteger(num)&&num>=0?num:0;};
  const sanitizeSites=list=>list.map(raw=>{
    const proj=cleanNode(raw,1,"");
    if(!isPlainObj(proj))return null;
    if(Object.hasOwn(proj,"kind")&&!["website","funnel","bio"].includes(proj.kind))proj.kind="website";
    if(Object.hasOwn(proj,"accent")&&!/^#[0-9a-f]{6}$/i.test(String(proj.accent||"")))proj.accent="#6d28d9";
    if(Array.isArray(proj.versions)){
      proj.versions=proj.versions.filter(isPlainObj).slice(0,50).map((ver,idx)=>({
        ...ver,
        num:Number.isSafeInteger(Number(ver.num))&&Number(ver.num)>0?Number(ver.num):(idx+1)
      }));
    }
    if(Array.isArray(proj.pages)){
      proj.pages=proj.pages.filter(isPlainObj).slice(0,30).map(pg=>{
        const next={...pg};
        if(Object.hasOwn(next,"mode")&&next.mode!=="code")next.mode="visual";
        if(Object.hasOwn(next,"leads"))next.leads=safeCount(next.leads);
        if(isPlainObj(next.ab)){
          const ab={...next.ab};
          if(Object.hasOwn(ab,"active")&&ab.active!=="B")ab.active="A";
          if(isPlainObj(ab.leads)){
            ab.leads={A:safeCount(ab.leads.A),B:safeCount(ab.leads.B)};
          }
          next.ab=ab;
        }
        return next;
      });
    }
    return proj;
  }).filter(Boolean);
  const sanitizeObjList=(list,cap)=>list.slice(0,cap).map(item=>cleanNode(item,1,"")).filter(isPlainObj);
  const okObjList=(v,cap)=>Array.isArray(v)&&v.length<=cap&&v.every(isPlainObj);
  const parseStreak=v=>{
    const raw=isPlainObj(v)&&v.weeklyGoal!==undefined?v.weeklyGoal:v;
    const n=typeof raw==="number"?raw:typeof raw==="string"&&/^\s*\d+\s*$/.test(raw)?Number.parseInt(raw,10):NaN;
    return Number.isSafeInteger(n)&&n>=1&&n<=50?n:null;
  };
  const okExtra={"sm-custom-accounts":v=>Array.isArray(v)&&v.length<=100&&v.every(okAcc),
        "sm-accounts-list":v=>Array.isArray(v)&&v.length<=100&&v.every(okAcc), /* Cycle 29 (742) */
        /* Cycle 29 (751): override asal mein {name,user} hota hai,
           purani jaanch string maang kar sab rok deti thi. */
        "sm-account-overrides":v=>v&&typeof v==="object"&&!Array.isArray(v)&&Object.keys(v).length<=100&&Object.entries(v).every(([k,val])=>/^\d+$/.test(k)&&val&&typeof val==="object"&&typeof val.name==="string"&&typeof val.user==="string"&&hasVisible(val.name)&&!invisibleHandle(val.user)&&charCount(val.name)<=120&&charCount(val.user)<=120&&!!val.user.trim() /* Cycle 31 (775) */&&!hasBadChars(val.name)&&!hasBadChars(val.user)),
        "sm-account-queue-times":v=>Array.isArray(v)&&v.length<=100&&cleanAccountQueueTimes(v).length===v.length,
        "sm-queue-slots":v=>Array.isArray(v)&&v.length<=24&&v.every(t=>normTime(t)), /* Cycle 38 (935) */
        "sm-tz":v=>typeof v==="string"&&(!!window.OmniChannelConnect?.isValidTimeZone?.(v.trim())||(normTz38(v)&&["asia/karachi","asia_karachi","karachi_pakistan","asia/dubai","asia_dubai","dubai_uae" /* Cycle 40 (963) */,"europe/london","america/new_york","america/los_angeles","utc","pkt","karachi","dubai","london","nyc","new_york","los_angeles","la","gmt","utc+5","utc+05:00","gmt+5","pakistan_time","utc+4","utc+04:00","utc+0"] /* Cycle 39 (941) */.includes(v.trim().toLowerCase().replace(/\s*\/\s*/g,"/").replace(/[\s-]+/g,"_")))),
        "sm-contacts":v=>okObjList(v,2000),
        "sm-competitors":v=>okObjList(v,200),
        "sm-competitors-meta":v=>isPlainObj(v)&&Object.keys(v).length<=64,
        "sm-sites":v=>okObjList(v,100),
        "sm-campaigns":v=>okObjList(v,200),
        "sm-ai-dm":v=>isPlainObj(v)&&Object.keys(v).length<=64,
        "sm-media-library":v=>okObjList(v,40),
        "sm-wa-local-threads":v=>okObjList(v,200),
        "sm-wa-saved-replies":v=>okObjList(v,100),
        "sm-wa-thread-meta":v=>isPlainObj(v)&&Object.keys(v).length<=500,
        "sm-signatures":v=>okObjList(v,50),
        "sm-streak-goal":v=>parseStreak(v)!==null}; /* Cycle 38 (920) */
  const cleanExtra=(k,value)=>{
    if(k==="sm-account-queue-times")return cleanAccountQueueTimes(value);
    if(k==="sm-queue-slots")return [...new Set(value.map(t=>normTime(t)))].sort();
    if(k==="sm-tz")return normTz38(value);
    if(k==="sm-sites")return sanitizeSites(value);
    if(k==="sm-streak-goal")return parseStreak(value);
    if(["sm-contacts","sm-competitors","sm-campaigns","sm-media-library","sm-wa-local-threads","sm-wa-saved-replies","sm-signatures"].includes(k))
      return sanitizeObjList(value,k==="sm-contacts"?2000:k==="sm-media-library"?40:k==="sm-signatures"?50:k==="sm-wa-saved-replies"?100:200);
    if(["sm-competitors-meta","sm-ai-dm","sm-wa-thread-meta"].includes(k))
      return cleanNode(value,0,"")||{};
    return value;
  };
  return Object.fromEntries(Object.entries(extra||{}).filter(([k,value])=>Object.hasOwn(okExtra,k)&&okExtra[k](value))
    .map(([k,value])=>[k,cleanExtra(k,value)]));
}
const BACKUP_EXTRA_LABELS={
  "sm-custom-accounts":"custom accounts","sm-account-overrides":"account overrides",
  "sm-accounts-list":"saved accounts","sm-queue-slots":"queue time slots","sm-account-queue-times":"Personal account queue times","sm-tz":"posting time zone",
  "sm-contacts":"Contacts","sm-competitors":"competitor records","sm-competitors-meta":"competitor settings",
  "sm-sites":"Sites and Funnels","sm-campaigns":"campaign drafts","sm-ai-dm":"AI drafting settings",
  "sm-media-library":"media library records","sm-wa-local-threads":"local WhatsApp conversations",
  "sm-wa-saved-replies":"WhatsApp saved replies","sm-wa-thread-meta":"WhatsApp thread notes",
  "sm-signatures":"caption signatures","sm-streak-goal":"weekly posting goal"
};
function readBackupBaseline(keys){
  return new Map(keys.map(key=>[key,localStorage.getItem(key)]));
}
try{restoreObserved=readBackupBaseline(BACKUP_STORAGE_KEYS);}catch{/* Restore will need readable storage. */}
function recordBackupBaseline(key,raw){
  if(BACKUP_STORAGE_KEYS.includes(key))restoreObserved.set(key,raw);
}
if(typeof window!=="undefined")window.recordBackupBaseline=recordBackupBaseline;
function recordPersonalIdeaBackupBaseline(raw){restoreObserved.set(PERSONAL_IDEAS_KEY,raw);}
function recordBackupBaselineKey(key,raw){if(BACKUP_STORAGE_KEYS.includes(key))restoreObserved.set(key,raw);}
if(typeof window!=="undefined")window.recordBackupBaselineKey=recordBackupBaselineKey;
const sameBackupBaseline=(before,after)=>[...before].every(([key,value])=>value===after.get(key));
function savedBackupCategorySize(key,raw){
  if(raw===null)return 0;
  if(key==="sm-theme"||key==="sm-composer-draft")return raw?1:0;
  const value=JSON.parse(raw);
  if(key==="sm-posts"){
    if(!Array.isArray(value))throw new Error("Unreadable post category");
    return persistedValue(key,value).length;
  }
  if(STORAGE_DATA_KEYS.includes(key)&&
     (STORAGE_MAP_KEYS.has(key)?(!value||typeof value!=="object"||Array.isArray(value)):!Array.isArray(value)))
    throw new Error("Unreadable backup category");
  if(key===PERSONAL_DRAFT_KEY)return value&&draftHasContent(value)?1:0;
  return Array.isArray(value)?value.length:value&&typeof value==="object"?Object.keys(value).length:value===null?0:1;
}
const restoreCount=(n,label)=>n+" "+(n===1?label.replace(/ies$/,"y").replace(/s$/,""):label);
function importData(input){
  const file=input.files[0];input.value="";
  if(!file)return;
  if(file.size>10485760)return toast("Choose a backup under 10 MB.");
  if(!file.size)return toast("The file is empty. Select an OmniSocial backup.");
  file.text().then(async t=>{
    let d;try{d=JSON.parse(t.replace(/^\uFEFF/,""));}catch{return toast("Invalid backup. The JSON could not be read.");}
    const object=v=>!!v&&typeof v==="object"&&!Array.isArray(v);
    if(!object(d))return toast("Invalid backup file.");
    if(d.version!==undefined&&d.version!==1)return toast("This backup requires a newer version. Nothing was imported.");
    const arrays=["posts","stats","outreach","outreachOptOuts","bio","customItems","mediaLinks","inbox","employees"];
    const maps=["notes","connected","assignees","settings","extra","draft"];
    const bad=[...arrays.filter(k=>Object.hasOwn(d,k)&&!Array.isArray(d[k])),...maps.filter(k=>Object.hasOwn(d,k)&&!object(d[k]))];
    if(bad.length)return toast("Invalid backup category: "+bad[0]+". Nothing was imported.");
    const has=k=>Object.hasOwn(d,k);
    const restoredIdeas=has("ideas")?validatePersonalIdeasBackup(d.ideas):null;
    if(has("ideas")&&!restoredIdeas)return toast("Invalid content ideas in this backup. Nothing was imported.");
    const categories=[],replaced=[];
    let dropped=0,teamIgnored=0,paused=0;
    const team=posts.filter(p=>p.workspace_id);
    const personalRows=(d.posts||[]).filter(x=>{
      if(x?.workspace_id||x?.workspace_name){teamIgnored++;return false;}return true;
    });
    if(personalRows.some(invalidRepeatLimit)||invalidRepeatLimit(d.draft))
      return toast("Check the repeat end dates in this backup. Nothing was imported.");
    if(personalRows.some(row=>row&&Object.hasOwn(row,"youtube_title")
        &&(youtubeTitleIssue(row.youtube_title)||(row.youtube_title&&!Object.hasOwn(youtubeTitleFields(row,normEnum38(row.post_type,["video","reel"],"")),"youtube_title"))))
      ||(d.draft&&Object.hasOwn(d.draft,"youtube_title")&&draftYoutubeTitle(d.draft.youtube_title)!==d.draft.youtube_title))
      return toast("Check the YouTube titles in this backup. Nothing was imported.");
    const originalIds=new Set(),existingTeamIds=new Set(team.map(x=>x.id)),importedIds=new Map();
    const distinct=personalRows.filter(x=>{
      const id=numId(x?.id);
      if(!id||!resolvePlatform(x?.platform)||!hasVisible(x?.text))return true;
      if(originalIds.has(id))return false;
      originalIds.add(id);return true;
    });
    const restoredPosts=sanitizePosts(distinct).slice(0,Math.max(0,5000-team.length)).map(p=>{
      const local={...personalBackupPost(p),workspace_id:null,workspace_name:"",server_id:null,assignee_member_id:null};
      while(existingTeamIds.has(local.id)||local.id!==p.id&&originalIds.has(local.id))local.id=uid();
      importedIds.set(String(p.id),String(local.id));existingTeamIds.add(local.id);
      if(local.status!=="draft"){paused++;addHistory(local,"Restored as draft (backup status: "+STATUS_LABEL[local.status]+")");local.status="draft";}
      return local;
    });
    const newInbox=sanitizeInbox(d.inbox).map(({server_id,server_scope,...row})=>row); /* Cycle 31 (778) */
    const copyIn={
      posts:[restoredPosts,"personal posts","sm-posts",posts],
      outreach:[sanitizeOutreach(d.outreach),"brand histories","sm-outreach",outreach],
      outreachOptOuts:[cleanOutreachBlocks(d.outreachOptOuts),"do-not-contact entries",OUTREACH_BLOCK_KEY,outreachBlocks],
      stats:[sanitizeStats(d.stats),"analytics records","sm-stats",stats],
      bio:[sanitizeBio(d.bio),"bio links","sm-bio",bio],
      notes:[sanitizeNotes(d.notes),"notes","sm-notes",notes],
      connected:[sanitizeConnected(d.connected),"local connection marks","sm-connected",connected],
      inbox:[newInbox,"inbox messages","sm-inbox",inbox],
      customItems:[sanitizeCustom(d.customItems),"saved items","sm-custom",customItems],
      mediaLinks:[sanitizeMedia(d.mediaLinks),"media links","sm-media",mediaLinks],
      employees:[sanitizeEmployees(d.employees),"employees","sm-employees",employees],
    };
    const count=v=>Array.isArray(v)?v.length:Object.keys(v||{}).length;
    const targetRows=[];
    for(const [key,[values,label,storageKey,current]] of Object.entries(copyIn)){
      if(!has(key))continue;
      const raw=key==="posts"?personalRows:d[key];
      if(count(raw)&&!count(values))return toast("No valid "+label+" in this backup. Nothing was imported.");
      if(key==="posts"&&teamIgnored&&!personalRows.length)continue;
      dropped+=Math.max(0,count(raw)-count(values));
      categories.push(restoreCount(count(values),label));
      targetRows.push({storageKey,label,current,merge:key==="outreachOptOuts"});
    }
    if(restoredIdeas){
      categories.push(restoreCount(restoredIdeas.length,"content ideas"));
      targetRows.push({storageKey:PERSONAL_IDEAS_KEY,label:"content ideas"});
    }
    const liveDraft=editId?preEditDraft:collectComposerDraft();
    let restoredDraft=has("draft")?safeBackupDraft(d.draft):null;
    const draftDeferred=!!liveDraft?.workspace&&draftHasContent(restoredDraft);
    if(!draftHasContent(restoredDraft)||draftDeferred)restoredDraft=null;
    if(restoredDraft)categories.push("1 Composer draft");
    // Cycle 13 (360): The backup file is not a source of trusted server addresses or identity. Legacy URL/email are ignored.
    const theme=["light","dark"].includes(d.settings?.theme)?d.settings.theme:null;
    const preferences=validateBackupPreferences(d.extra);
    const prefKeys=Object.keys(preferences);
    for(const storageKey of prefKeys){
      const label=BACKUP_EXTRA_LABELS[storageKey];
      categories.push(label);targetRows.push({storageKey,label});
    }
    if(theme){categories.push("theme");targetRows.push({storageKey:"sm-theme",label:"theme"});}
    if(!categories.length)return toast(draftDeferred?"Switch the Composer to Personal, then choose the backup again to restore its draft. Your Team draft has not changed.":"No restorable personal data found. Nothing was imported.");
    if(has("employees")||has("assignees")||(has("posts")&&(!teamIgnored||personalRows.length))){
      categories.push("local assignments");
      targetRows.push({storageKey:"sm-assign",label:"local assignments",current:assignees});
    }
    const draftKeys=restoredDraft?[PERSONAL_DRAFT_KEY,"sm-composer-draft"]:[];
    const observedKeys=[...new Set([...STORAGE_DATA_KEYS,...targetRows.map(row=>row.storageKey),...draftKeys,"sm-save-marker"])];
    let storageBaseline;
    try{
      storageBaseline=readBackupBaseline(observedKeys);
      if(storageRecoveryPending||storageBaseline.get("sm-save-marker")!==null)
        return toast("A browser save is unfinished. Reload before restoring this backup. Nothing was changed.");
      for(const {storageKey,label,current,merge} of targetRows){
        const saved=storageBaseline.get(storageKey);
        const changed=saved!==restoreObserved.get(storageKey)&&
          (current===undefined||saved!==JSON.stringify(persistedValue(storageKey,current)));
        if(changed)return toast("Saved "+label.toLowerCase()+" changed since this tab loaded. Reload and review before restoring. Nothing was changed.");
        const existing=savedBackupCategorySize(storageKey,saved);
        if(existing&&!merge)replaced.push(restoreCount(existing,label));
      }
      if(restoredDraft){
        const savedDraft=storageBaseline.get(PERSONAL_DRAFT_KEY),legacy=storageBaseline.get("sm-composer-draft");
        if(savedDraft!==personalDraftBase||legacy!==restoreObserved.get("sm-composer-draft")||personalDraftConflict)
          return toast("The saved Composer draft changed in another tab. Review or copy your draft before reloading and restoring. Nothing was changed.");
        if(savedBackupCategorySize(PERSONAL_DRAFT_KEY,savedDraft)||legacy||draftHasContent(liveDraft))
          replaced.push("the current Composer draft");
      }
    }catch(error){storageError(error);return;}
    const savedState=JSON.stringify(snapshotAll());
    const currentComposer=JSON.stringify(liveDraft);
    const inlineMedia=restoredPosts.filter(p=>/^data:/.test(p.media||""));
    const mediaPreviews=inlineMedia.filter(p=>p.media_items?.some(item=>item.assetId)).length;
    const embeddedMedia=inlineMedia.length-mediaPreviews;
    const draftMediaWarning=composerBackupMediaWarning(restoredDraft);
    if(!(await askConfirm("Restore "+categories.join(", ")+"?"
      +(replaced.length?" This replaces "+replaced.join(", ")+".":"")
      +(dropped?" "+plural(dropped,"invalid or duplicate record","invalid or duplicate records")+" will be skipped.":"")
      +(mediaPreviews?" Includes "+plural(mediaPreviews,"saved attachment preview","saved attachment previews")+".":"")
      +(embeddedMedia?" Includes "+plural(embeddedMedia,"embedded media item","embedded media items")+".":"")
      +((restoredPosts.some(post=>post.media_items?.some(item=>item.assetId))||preferences["sm-media-library"]?.some(item=>item?.assetId))
        ?" Full-resolution files stored on the original device are not included. Only saved previews and links can transfer.":"")
      +draftMediaWarning
      +(teamIgnored?" "+plural(teamIgnored,"Team post is","Team posts are")+" excluded.":"")
      +(draftDeferred?" The Personal draft will be skipped. To restore it, cancel and switch the Composer to Personal first.":"")
      +(paused?" "+plural(paused,"queued post returns","queued posts return")+" as drafts.":"")
      +" Unlisted categories and sign-in settings stay unchanged.",{safeDefault:true})))return;
    const snapshot=snapshotAll();
    let storageUnchanged;
    try{storageUnchanged=sameBackupBaseline(storageBaseline,readBackupBaseline(observedKeys));}
    catch(error){storageError(error);return;}
    if(!storageUnchanged||JSON.stringify(snapshot)!==savedState||JSON.stringify(editId?preEditDraft:collectComposerDraft())!==currentComposer)
      return toast("Local data changed while this backup was open. Choose the file again to review.");
    // Only categories explicitly present are replaced. Opt-outs merge, never remove protection.
    if(has("posts")&&(!teamIgnored||personalRows.length))posts=[...team,...restoredPosts];
    if(has("outreach"))outreach=copyIn.outreach[0];
    if(has("outreachOptOuts"))outreachBlocks=cleanOutreachBlocks([...outreachBlocks,...copyIn.outreachOptOuts[0]]);
    if(has("stats"))stats=copyIn.stats[0];
    if(has("bio"))bio=copyIn.bio[0];
    if(has("notes"))notes=copyIn.notes[0];
    if(has("connected"))connected=copyIn.connected[0];
    if(has("inbox"))inbox=newInbox;
    if(has("customItems"))customItems=copyIn.customItems[0];
    if(has("mediaLinks"))mediaLinks=copyIn.mediaLinks[0];
    if(has("employees"))employees=copyIn.employees[0];
    if(has("employees")||has("assignees")||has("posts")){
      const okIds=new Set(employees.map(e=>e.id)), ids=new Set(posts.filter(p=>!p.workspace_id).map(p=>String(p.id)));
      const from=has("assignees")?d.assignees:assignees;
      assignees={};
      Object.entries(from).forEach(([k,v])=>{const id=importedIds.get(k)||k;if(ids.has(id)&&okIds.has(+v))assignees[id]=+v;});
    }
    const coreWrites=[
      ["posts","sm-posts",posts],["outreach","sm-outreach",outreach],
      ["outreachOptOuts",OUTREACH_BLOCK_KEY,outreachBlocks],["stats","sm-stats",stats],
      ["bio","sm-bio",bio],["notes","sm-notes",notes],["connected","sm-connected",connected],
      ["customItems","sm-custom",customItems],["mediaLinks","sm-media",mediaLinks],
      ["inbox","sm-inbox",inbox],["employees","sm-employees",employees]
    ].filter(([category])=>has(category)&&!(category==="posts"&&teamIgnored&&!personalRows.length))
      .map(([,key,value])=>[key,value]);
    if(has("employees")||has("assignees")||(has("posts")&&(!teamIgnored||personalRows.length)))
      coreWrites.push(["sm-assign",assignees]);
    if(restoredIdeas)coreWrites.push([PERSONAL_IDEAS_KEY,restoredIdeas]);
    if(!persistRows(coreWrites)){restoreAll(snapshot);renderAll();return;}
    let changedPrefs=false,settingsFailed=false;
    if(theme){try{saveOmniTheme(theme);document.documentElement.dataset.theme=theme;paintTheme();}catch{settingsFailed=true;}}
    for(const [k,value] of Object.entries(preferences)){
      if(store.set(k,value)){
        changedPrefs=true;
        if(k==="sm-accounts-list"){
          const cleanList=value.map(c=>({name:c.name,user:c.user.trim(),url:safeUrl(c.url)||"",
            color:/^#[0-9a-f]{6}$/i.test(c.color||"")?c.color:"#888"}));
          PLATFORMS.splice(0,PLATFORMS.length,...cleanList);
          try{browserAccountListBase=localStorage.getItem("sm-accounts-list");}catch{}
        }
      }else settingsFailed=true;
    }
    if(restoredDraft){
      if(editId)resetEditUI();
      restoreStashOrClear(restoredDraft);
    }else if(editId&&!posts.some(p=>p.id===editId)){
      resetEditUI();restoreStashOrClear(liveDraft);
    }
    try{
      for(const key of [...targetRows.map(row=>row.storageKey),...draftKeys])
        restoreObserved.set(key,localStorage.getItem(key));
    }catch{/* A later restore will require a readable baseline. */}
    renderAll();
    if(restoredIdeas)window.OmniComposerMedia?.refreshIdeas?.();
    if(changedPrefs){
      window.OmniContacts?.render?.();
      window.OmniCompetitors?.render?.();
      window.OmniSites?.render?.();
      window.OmniCampaigns?.render?.();
      window.OmniWhatsAppInbox?.refresh?.();
      window.OmniComposerMedia?.refreshLibrary?.();
      window.OmniShellChrome?.refresh?.();
    }
    toast("Backup restored."
      +draftMediaWarning
      +(draftDeferred?" The Personal draft was skipped; switch the Composer to Personal before restoring it.":"")
      +(settingsFailed?" Some preferences could not be saved.":"")
      +(restoredDraft&&draftSaveFault?" Copy the restored draft before closing this tab.":""));
  }).catch(()=>toast("Could not import the file. Check it and try again."));
}
function updateCount(){
  const plat=document.getElementById("p-platform").value,lim=LIMITS[plat]||2200;
  /* Cycle 23 (618): ginati usi shakl par hai jo asal mein jayegi */
  const measured=captionLength(plat,captionChoice(plat,document.getElementById("p-text").value,readComposerVariants()).text);
  const n=Number.isFinite(measured)?measured:0;
  const el=document.getElementById("p-count"),mastodon=plat===MASTODON_PLATFORM;
  /* Cycle 39 (947): #123 aur link wala # hashtag nahi hai, pehlay
     comment walay hashtag bhi ginati mein hain, preview jaisa hisaab */
  const tagCount=([document.getElementById("p-text").value,document.getElementById("p-comment").value].join("\n")
    .match(/(^|[^\p{L}\p{N}_\/:.;#])(#(?=[\p{L}\p{N}_]*[\p{L}_])[\p{L}\p{N}_]+)/gmu)||[]).length;
  el.textContent=!Number.isFinite(measured)?"X character count unavailable.":n.toLocaleString("en")+" / "+lim.toLocaleString("en")+(plat===X_PLATFORM?" weighted characters, ":" characters, ")+plat+(tagCount?", "+tagCount+" hashtags":"")+(mastodon?". OmniSocial’s scheduling limit; your Mastodon server may differ.":"")
    +(n>lim?(mastodon?" Save a draft to copy the full text.":". Shorten the caption to fit the limit."):"");
  el.classList.toggle("danger-text",n>lim);
  const c=charCount(preserveText(document.getElementById("p-comment").value)),max=firstCommentLimit(plat);
  const commentCount=document.getElementById("first-comment-count");
  if(commentCount)commentCount.textContent=c.toLocaleString("en")+" / "+max.toLocaleString("en")+" first-comment characters (OmniSocial limit)"+(c>max?". Shorten the first comment before marking Ready.":"");
  const bar=document.getElementById("p-bar");
  bar.style.width=Math.min(100,Math.round(n/lim*100))+"%";
  bar.classList.toggle("over",n>lim);const meter=document.getElementById("p-bar-wrap");
  meter.setAttribute("aria-valuenow",Math.min(100,Math.round(n/lim*100)));
  meter.setAttribute("aria-valuetext",Number.isFinite(measured)?n+" of "+lim+" characters"+(n>lim?", "+(n-lim)+" over the limit":"")+(mastodon?". OmniSocial scheduling limit, not the server’s limit.":""):"Character count unavailable");
  const ring=document.getElementById("p-ring"),rv=document.getElementById("p-ring-val");
  if(ring&&rv){rv.style.strokeDashoffset=String(50.3*(1-Math.min(1,n/lim)));ring.classList.toggle("over",n>lim);}
  const info=pvInfo(plat),hint=document.getElementById("best-hint");
  if(hint)hint.textContent=plat+" suggested posting time: "+info.bestLabel+" (Pakistan time). This is a suggestion. Adjust it using your own analytics.";
  try{syncPlatformPicker()}catch(e){}
}
function openComposerUtm(){
  const edit=document.getElementById("p-text"),builder=document.getElementById("sig-utm-bar");
  const link=document.getElementById("utm-url");
  if(!builder||!link)return toast("The link builder is not ready. Try again in Compose.");
  builder.open=true;
  if(!link.value.trim()){
    const matches=edit?.value.match(/(?:https?:\/\/|www\.)[^\s<>"']+/i);
    if(matches){
      let url=matches[0].replace(/[.,!?;:'"]+$/,"");
      while(url.endsWith(")")&&(url.match(/\)/g)||[]).length>(url.match(/\(/g)||[]).length)url=url.slice(0,-1);
      if(safeUrl(url)||url.startsWith("www.")){link.value=url;link.dispatchEvent(new Event("input",{bubbles:true}));}
    }
  }
  document.getElementById("utm-panel")?.scrollIntoView({block:"start"});
  link.focus({preventScroll:true});
}
let previewPlatform=null;
const avatarTextColor=hex=>{
  const m=/^#([0-9a-f]{6})$/i.exec(String(hex||""));if(!m)return "#fff";
  const light=n=>{const v=n/255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;};
  const n=parseInt(m[1],16),l=.2126*light(n>>16&255)+.7152*light(n>>8&255)+.0722*light(n&255);
  return (l+.05)/.05>=1.05/(l+.05)?"#000":"#fff";
};
function localMediaExtension(value){
  if(!dataMediaOk(value))return "";
  const mime=value.slice(5,value.indexOf(";")).toLowerCase();
  return Object.hasOwn(LOCAL_MEDIA_EXTENSIONS,mime)?LOCAL_MEDIA_EXTENSIONS[mime]:"";
}
async function downloadPostMedia(id,preview=false){
  const post=posts.find(p=>p.id===id),image=post&&localQueueImage(post);
  if(image){
    const scope=personalSyncScope(),epoch=authEpoch,key=queueImageKey(post);
    const current=()=>{
      try{
        if(storageRecoveryPending||scope!==personalSyncScope()||epoch!==authEpoch||
           queueImageKey(posts.find(row=>row.id===id))!==key)return false;
        const saved=JSON.parse(localStorage.getItem("sm-posts")||"[]");
        return Array.isArray(saved)&&queueImageKey(saved.find(row=>numId(row?.id)===id))===key;
      }catch{return false;}
    };
    const changed="This attachment changed or could not be checked. Reload and reopen the post before downloading.";
    if(!current())return toast(changed);
    if(preview){
      const ext=localMediaExtension(post.media);
      downloadQueueMediaFile(post.media,"omnisocial-post-"+id+"-preview."+ext);
      return;
    }
    const original=await window.OmniComposerMedia?.readStoredImage?.(image);
    if(!current())return toast(changed);
    if(!original){
      const note="Original image unavailable in this browser. Download the preview or reattach the image in Edit.";
      const status=document.querySelector('#posts [data-post-id="'+numId(id)+'"] [data-queue-photo-status]');
      if(status)status.textContent=note;
      return toast(note);
    }
    const url=URL.createObjectURL(original),ext=LOCAL_MEDIA_EXTENSIONS[image.mime];
    const label=String(image.name||"image").replace(/[\\/:*?"<>|\u0000-\u001f]/g,"-").slice(0,160);
    const correctExtension=label.toLowerCase().endsWith("."+ext)||(ext==="jpg"&&/\.jpe?g$/i.test(label));
    downloadQueueMediaFile(url,correctExtension?label:label+"."+ext);
    setTimeout(()=>URL.revokeObjectURL(url),5000);
    return;
  }
  if(preview)return toast("This attachment changed. Reopen the post in Queue.");
  const item=post&&localQueueVideo(post);
  if(item){
    const scope=personalSyncScope(), before=JSON.stringify(item);
    const original=await window.OmniComposerMedia?.readStoredVideo?.(item);
    const current=posts.find(p=>p.id===id);
    if(scope!==personalSyncScope()||!current||JSON.stringify(localQueueVideo(current))!==before)
      return toast("This attachment changed. Reopen the post before downloading.");
    if(!original)return toast(missingOriginalVideo);
    const url=URL.createObjectURL(original),link=document.createElement("a");
    const ext=LOCAL_MEDIA_EXTENSIONS[item.mime];
    const label=String(item.name||"video").replace(/[\\/:*?"<>|\u0000-\u001f]/g,"-").slice(0,160);
    link.href=url;link.download=label.toLowerCase().endsWith("."+ext)?label:label+"."+ext;
    document.body.appendChild(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(url),5000);
    return;
  }
  const ext=localMediaExtension(post?.media);
  if(!ext)return toast("No downloadable file is stored for this post.");
  downloadQueueMediaFile(post.media,"omnisocial-post-"+id+"."+ext);
}
function downloadQueueMediaFile(href,name){
  const link=document.createElement("a");
  link.href=href;link.download=name;
  document.body.appendChild(link);link.click();link.remove();
}
function validTeamVideoId(id){return typeof id==="string"&&/^med_[a-f0-9]{18}$/.test(id);}
function boundTeamVideo(id,workspace,name=""){
  const ws=serverId(workspace);
  if(!validTeamVideoId(id)||!ws||!backend.token||!workspaceRole(ws))return null;
  return {id,workspace:ws,scope:personalSyncScope(),name:String(name||"").slice(0,160)};
}
function activeComposerTeamVideo(){
  const item=composerTeamVideo;
  return item&&item.scope===personalSyncScope()&&item.workspace===serverId(document.getElementById("p-workspace")?.value)
    &&workspaceRole(item.workspace)?item:null;
}
async function attachTeamVideoFromStudio(asset){
  const item=boundTeamVideo(asset?.id,asset?.workspace_id,asset?.filename);
  if(!item||!["editor","admin","owner"].includes(workspaceRole(item.workspace))||
      asset.media_kind!=="video"||asset.status!=="ready"){
    toast("Choose a stored video in a workspace where you can edit drafts.");
    return false;
  }
  if(editId&&(!isCurrentTeamVideoDraft(item.workspace)||document.getElementById("p-type").value!=="reel")){
    toast("Open a Reel draft in this workspace before attaching a private Team video.");
    return false;
  }
  const ws=document.getElementById("p-workspace");
  const original=ws.value;
  if(!editId&&serverId(original)!==item.workspace){
    if(![...ws.options].some(o=>serverId(o.value)===item.workspace)){
      toast("Open Compose in the matching workspace before attaching this video.");return false;
    }
    ws.value=String(item.workspace);switchComposerDraftScope();
    if(serverId(ws.value)!==item.workspace)return false;
  }
  if(document.getElementById("p-status").value!=="draft"){
    toast("Choose Draft before attaching a private Team video.");return false;
  }
  const before=JSON.stringify(collectComposerDraft()), revision=mediaRevision;
  if(document.getElementById("p-media").value.trim()||activeComposerTeamVideo()){
    if(!await askConfirm("Replace the current attachment with this private Team video?",{safeDefault:true}))return false;
  }
  if(item.scope!==personalSyncScope()||serverId(ws.value)!==item.workspace||revision!==mediaRevision||
      before!==JSON.stringify(collectComposerDraft()))return false;
  mediaRevision++; draftMediaNeedsReattach=false; localMediaName="";
  document.getElementById("p-media").value="";
  document.getElementById("p-media-file").value="";
  window.OmniComposerMedia?.clear();
  composerTeamVideo=item;
  document.getElementById("p-type").value="reel";
  document.getElementById("p-type").dispatchEvent(new Event("change",{bubbles:true}));
  openSection("composer");renderPreview();saveComposerDraft();
  toast("Private Team video attached to the draft. Nothing was sent.");
  return true;
}
function isCurrentTeamVideoDraft(workspace){
  const post=posts.find(p=>p.id===editId);
  return !!post&&post.workspace_id===workspace&&post.status==="draft"&&canEditPost(post);
}
async function previewTeamVideoAsset(item,stillCurrent){
  if(!item||!stillCurrent())return;
  try{
    const data=await beFetch("/api/media/"+item.id,{quietRead:true,cache:"no-store",redirect:"error"});
    if(!stillCurrent())return;
    const asset=data?.item;
    if(asset?.id!==item.id||Number(asset.workspace_id)!==item.workspace||asset.media_kind!=="video"||asset.status!=="ready")
      throw Error("The server did not confirm this workspace video.");
    const size=Number(asset.size_bytes);
    const maxPreview=20*1024*1024,maxDownload=100*1024*1024;
    if(!Number.isSafeInteger(size)||size<1||size>maxDownload)
      throw Error("This video is outside the supported browser download size. The draft is unchanged.");
    const path="/api/media/"+item.id+"/blob";
    const read=async()=>{
      const blob=await beFetch(path,{quietRead:true,cache:"no-store",redirect:"error",blobLimit:size},"blob");
      if(blob.size!==size||blob.type!==asset.mime_type)throw Error("The server did not return the complete original video.");
      return blob;
    };
    const small=size<=maxPreview,blob=small?await read():null;
    if(!stillCurrent())return;
    const old=document.getElementById("team-video-preview");
    old?.close();
    const dialog=document.createElement("dialog");
    dialog.id="team-video-preview";dialog.className="ask";dialog.setAttribute("aria-label","Team video preview");
    const title=document.createElement("h2");title.className="sheet-title";title.textContent="Team video preview";
    const note=document.createElement("p");note.className="hintline";
    note.textContent=small?"Private workspace draft. This preview is not a publishing link."
      :"This video is over the 20 MB preview limit. Download the private original to play it.";
    const mediaBox=document.createElement("div");
    let video=null,url=null;
    if(blob){
      video=document.createElement("video");
      url=URL.createObjectURL(blob);video.controls=true;video.preload="metadata";video.src=url;
      video.setAttribute("aria-label",String(asset.filename||"Team video"));
      mediaBox.className="pv-media-box";mediaBox.append(video);
    }else{
      const download=document.createElement("button");download.className="btn";download.type="button";
      download.textContent="Download original";
      download.addEventListener("click",async()=>{
        if(!dialog.open||!stillCurrent())return;
        download.disabled=true;
        try{
          const original=await read();
          if(!dialog.open||!stillCurrent())return;
          const href=URL.createObjectURL(original),link=document.createElement("a");
          link.href=href;link.download=String(asset.filename||"team-video").replace(/[^a-z0-9._ -]/gi,"_");
          document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(href),30000);
        }catch(error){
          if(dialog.open&&stillCurrent())note.textContent=error?.message||"Could not download the private original.";
        }finally{download.disabled=false;}
      });
      mediaBox.append(download);
    }
    const close=document.createElement("button");
    close.className="btn";close.type="button";close.textContent="Close";close.addEventListener("click",()=>dialog.close());
    const pad=document.createElement("div");pad.className="ask-pad";pad.append(title,note,mediaBox,close);
    const opener=document.activeElement;
    dialog.append(pad);document.body.append(dialog);
    const check=()=>{if(dialog.open&&!stillCurrent())dialog.close();};
    window.addEventListener("omni:inbox-context-change",check);
    dialog.addEventListener("close",()=>{
      window.removeEventListener("omni:inbox-context-change",check);
      if(video){video.removeAttribute("src");video.load();URL.revokeObjectURL(url);}
      dialog.remove();if(opener?.isConnected)opener.focus();
    },{once:true});
    dialog.showModal();close.focus();
  }catch(error){
    if(stillCurrent())toast(error?.status===404?"This video is no longer available. Select it again in Media Studio or remove it from the draft.":error?.message||"Could not open this Team video.");
  }
}
function previewPostTeamVideo(id){
  const p=posts.find(row=>row.id===id);
  const item=p&&boundTeamVideo(p.team_video_asset_id,p.workspace_id);
  if(!item||!p.server_id||p.status!=="draft")return;
  return previewTeamVideoAsset(item,()=>item.scope===personalSyncScope()&&!!workspaceRole(item.workspace)
    &&posts.some(row=>row.id===id&&row.server_id===p.server_id&&row.workspace_id===item.workspace&&row.team_video_asset_id===item.id&&row.status==="draft"));
}
let paintedPrimaryMedia="";
function paintComposerMedia(value){
  if(!value) localMediaName="";
  const local=/^data:/i.test(value),teamVideo=activeComposerTeamVideo(),hasMedia=local||!!safeUrl(value)||!!teamVideo;
  paintedPrimaryMedia=hasMedia?value.trim():"";
  const link=document.getElementById("p-media"),remove=document.getElementById("remove-media");
  const altField=document.getElementById("composer-primary-alt-field");
  if(altField){
    const input=document.getElementById("cr-main-alt-text"),help=document.getElementById("composer-primary-alt-help");
    const detached=!hasMedia&&draftMediaNeedsReattach&&!draftMediaRestorePending&&hasVisible(input.value);
    altField.hidden=!hasMedia&&!detached;
    input.readOnly=detached;
    const message=detached
      ?"Saved description for the missing image. Copy it for reference before choosing a file. A new attachment starts with blank alt text."
      :"Describe the main image for people who can’t see it. Replacing it clears this description.";
    if(help.textContent!==message)help.textContent=message;
  }
  const picker=document.getElementById("p-media-file");
  if(picker){
    if(teamVideo)picker.disabled=true;
    else if(picker.dataset.privateDisabled)picker.disabled=false;
    if(teamVideo)picker.dataset.privateDisabled="1";else delete picker.dataset.privateDisabled;
  }
  link.hidden=!!teamVideo||local||(!value&&document.getElementById("composer-media-field")?.classList.contains("team-carousel-media"));
  const awaitingAttachment=!value&&draftMediaNeedsReattach&&draftMediaRestorePending;
  remove.hidden=!teamVideo&&!value&&(!draftMediaNeedsReattach||awaitingAttachment);
  remove.textContent=!value&&draftMediaNeedsReattach?"Continue without media":"Remove media";
  document.getElementById("attached-media").textContent=local
    ?(localMediaName||(/^data:video\//i.test(value)?"Attached video":"Attached image"))+" · stored in this browser only"
    :awaitingAttachment?"Checking the saved attachment…"
    :!value&&draftMediaNeedsReattach?"Your previous attachment was not restored. Reattach it or add a media link.":"";
  let preview=document.getElementById("composer-team-video-preview");
  if(teamVideo){
    remove.textContent="Remove media";
    document.getElementById("attached-media").textContent=(teamVideo.name||"Team video")+" · private draft only";
    if(!preview){
      preview=document.createElement("button");preview.type="button";preview.className="plain";
      preview.id="composer-team-video-preview";preview.textContent="Preview team video";preview.setAttribute("aria-haspopup","dialog");
      preview.addEventListener("click",()=>{const original=activeComposerTeamVideo();
        if(original)void previewTeamVideoAsset(original,()=>activeComposerTeamVideo()===original);});
      remove.before(preview);
    }
  }else preview?.remove();
}
function removeComposerMedia(){
  if(waitForDeviceAttachment())return;
  const missing=draftMediaNeedsReattach&&!document.getElementById("p-media").value;
  mediaRevision++;localMediaName="";draftMediaNeedsReattach=false;composerTeamVideo=null;
  const link=document.getElementById("p-media");
  link.value="";
  clearComposerPrimaryAlt();
  document.getElementById("p-media-file").value="";
  if(window.OmniComposerMedia)window.OmniComposerMedia.clear();
  clearChangedComposerFieldError("p-media","remove-media");
  renderPreview();saveComposerDraft();(link.hidden?document.getElementById("team-carousel-help"):link)?.focus();toast(missing?"This post will be saved without media.":"Media removed.");
}
function loadMediaPreview(btn){
  const box=btn.closest(".pv-media-box");
  if(!box||btn.getAttribute("aria-disabled")==="true")return;
  const source=safeUrl(btn.dataset.url);
  if(!source.startsWith("https://"))return;
  let status=box.querySelector('[role="status"]');
  if(!status){status=document.createElement("p");status.setAttribute("role","status");box.append(status);}
  box.querySelector("img")?.remove();
  box.classList.remove("pv-media-loaded");
  btn.setAttribute("aria-disabled","true");
  status.textContent="Loading image preview…";
  const img=document.createElement("img");
  img.alt=btn.dataset.imageAlt||"Post image preview";img.className="pv-img";img.referrerPolicy="no-referrer";
  img.onload=()=>{
    btn.removeAttribute("aria-disabled");btn.textContent="Reload image preview";
    status.textContent="";box.classList.add("pv-media-loaded");box.prepend(img);
  };
  img.onerror=()=>{
    btn.removeAttribute("aria-disabled");btn.textContent="Retry image preview";
    status.textContent="Could not load the image. Check the link or try again.";
  };
  img.src=source;
}
const pvInfo=plat=>PLATFORM_DEFS.find(p=>p.name===plat)||PLATFORM_DEFS[0];
const pvTags=t=>esc(t).replace(/(^|[^\p{L}\p{N}_\/:.;#])(#(?=[\p{L}\p{N}_]*[\p{L}_])[\p{L}\p{N}_]+)/gu,'$1<span class="pv-tag">$2</span>'); /* Cycle 35 (856): URL/email wala # aur #123 hashtag nahi, lookbehind bhi nahi (purana Safari) */
const PV_SVG={
  heart:'<svg class="pv-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.4 4.9 13.5a4.8 4.8 0 0 1 6.8-6.8L12 7l.3-.3a4.8 4.8 0 0 1 6.8 6.8z"/></svg>',
  comment:'<svg class="pv-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 11.5a8.5 8.5 0 0 1-12.5 7.5L3 20.5l1.6-4.9A8.5 8.5 0 1 1 21 11.5Z"/></svg>',
  share:'<svg class="pv-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M22 3 11 14"/><path d="M22 3 15 21l-4-7-7-4z"/></svg>',
  shareCurved:'<svg class="pv-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M14 5l7 7-7 7v-4.5C8.5 14.5 5 16.5 3 20c.8-5.5 4.2-10 11-10.5z"/></svg>',
  bookmark:'<svg class="pv-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4z"/></svg>',
  thumbUp:'<svg class="pv-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11v9H4v-9z"/><path d="M7 11l4-7a2 2 0 0 1 3 1.7V10h5.2a2 2 0 0 1 1.9 2.5l-1.3 5.5a2 2 0 0 1-1.9 1.5H7"/></svg>',
  thumbDown:'<svg class="pv-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M17 13V4h3v9z"/><path d="M17 13l-4 7a2 2 0 0 1-3-1.7V14H4.8a2 2 0 0 1-1.9-2.5l1.3-5.5A2 2 0 0 1 6.1 4.5H17"/></svg>',
  repost:'<svg class="pv-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M17 2l4 4-4 4"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg>',
  views:'<svg class="pv-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 20V11"/><path d="M10 20V4"/><path d="M15 20v-7"/><path d="M20 20v-11"/></svg>',
  globe:'<svg class="pv-ico pv-ico-xs" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3.6 9h16.8M3.6 15h16.8M12 3a13 13 0 0 1 0 18M12 3a13 13 0 0 0 0 18"/></svg>',
  users:'<svg class="pv-ico pv-ico-xs" viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 19a6.5 6.5 0 0 1 13 0"/><circle cx="17" cy="9" r="2.5"/><path d="M16.5 14a5 5 0 0 1 5 5"/></svg>',
  dotsH:'<svg class="pv-ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1.7" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.7" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.7" fill="currentColor" stroke="none"/></svg>',
  dotsV:'<svg class="pv-ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="5" r="1.7" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.7" fill="currentColor" stroke="none"/><circle cx="12" cy="19" r="1.7" fill="currentColor" stroke="none"/></svg>',
  music:'<svg class="pv-ico pv-ico-xs" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18V6l11-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/></svg>',
  checkDouble:'<svg class="pv-ico pv-ico-xs" viewBox="0 0 24 24" aria-hidden="true"><path d="m2 13 4 4L15 8"/><path d="m9 13 4 4 9-9"/></svg>',
  up:'<svg class="pv-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4 4 13h5v7h6v-7h5z"/></svg>',
  down:'<svg class="pv-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20 4 11h5V4h6v7h5z"/></svg>',
  eye:'<svg class="pv-ico pv-ico-xs" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.8-6.5 10-6.5S22 12 22 12s-3.8 6.5-10 6.5S2 12 2 12Z"/><circle cx="12" cy="12" r="2.7"/></svg>',
  star:'<svg class="pv-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2l1.1-6.2L3 9.6l6.2-.9z"/></svg>',
  upload:'<svg class="pv-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V4"/><path d="m7 9 5-5 5 5"/><path d="M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/></svg>'
};
const PV_SLUGS={
  "Instagram":"instagram","Instagram Standalone":"instagram-standalone","Facebook Page":"facebook","Facebook Group":"facebook-group",
  "LinkedIn Profile":"linkedin","LinkedIn Page":"linkedin-page","YouTube":"youtube",
  "TikTok":"tiktok","TikTok Business":"tiktok-business","X (Twitter)":"x","Threads":"threads","Pinterest":"pinterest",
  "Snapchat":"snapchat","WhatsApp Business":"whatsapp","Telegram Channel":"telegram",
  "Discord":"discord","Reddit":"reddit","Google Business Profile":"gbp",
  "Bluesky":"bluesky","Mastodon":"mastodon","Tumblr":"tumblr",
  "WordPress":"wordpress","Dev.to":"devto","Hashnode":"hashnode",
  "Listmonk":"listmonk","Slack":"slack","Lemmy":"lemmy","Medium":"medium","Nostr":"nostr",
  "Farcaster":"farcaster","Dribbble":"dribbble","Twitch":"twitch","Kick":"kick",
  "Whop":"whop","VK":"vk","MeWe":"mewe","Moltbook":"moltbook"
};
function pvPlatformSpec(plat,postType,chosenAccount,info,connNote){
  const slug=PV_SLUGS[plat]||"generic";
  const previewLabel="Preview";
  const isStory=postType==="story"&&["instagram","instagram-standalone","facebook","facebook-group","snapchat"].includes(slug);
  const isReel=postType==="reel"&&["instagram","instagram-standalone","facebook","facebook-group","youtube","tiktok","tiktok-business"].includes(slug);
  const isVertical=slug==="tiktok"||slug==="tiktok-business"||slug==="snapchat"||isStory||isReel;
  const isCarousel=postType==="carousel"&&!isVertical;
  const act=(ico,label)=>`<span class="pv-act">${PV_SVG[ico]}${label?`<span>${label}</span>`:""}</span>`;
  let metaHtml="",rightHtml=`<span class="pv-more" aria-hidden="true">${PV_SVG.dotsH}</span>`,actionsHtml="",railHtml="",topBarHtml="",bottomExtraHtml="";
  if(slug==="instagram"||slug==="instagram-standalone"){
    metaHtml=`${isReel?"Reel · ":isStory?"Story · ":isCarousel?"Carousel · ":""}${previewLabel}${esc(connNote)}`;
    if(isStory){
      topBarHtml=`<div class="pv-story-bars" aria-hidden="true"><span class="pv-story-seg pv-story-seg-on"></span><span class="pv-story-seg"></span><span class="pv-story-seg"></span></div>`;
      actionsHtml=`<div class="pv-actions pv-actions-story" aria-hidden="true"><span class="pv-story-reply">Send message</span>${act("heart","")}${act("share","")}</div>`;
    }else if(isReel){
      rightHtml=`<span class="pv-pill-follow" aria-hidden="true">Follow</span>`;
      railHtml=`<div class="pv-vrail" aria-hidden="true">${act("heart","Like")}${act("comment","Comment")}${act("share","Share")}${act("dotsH","")}</div>`;
      bottomExtraHtml=`<div class="pv-audio-bar" aria-hidden="true">${PV_SVG.music}<span>Original audio</span></div>`;
    }else{
      actionsHtml=`<div class="pv-actions pv-actions-ig" aria-hidden="true"><span class="pv-act-group">${act("heart","")}${act("comment","")}${act("share","")}</span>${act("bookmark","")}</div>`;
    }
  }else if(slug==="facebook"||slug==="facebook-group"){
    const scope=slug==="facebook-group"?`Group · ${previewLabel} · ${PV_SVG.users}`:`${previewLabel} · ${PV_SVG.globe}`;
    metaHtml=`${scope}${esc(connNote)}`;
    if(isStory){
      topBarHtml=`<div class="pv-story-bars" aria-hidden="true"><span class="pv-story-seg pv-story-seg-on"></span><span class="pv-story-seg"></span></div>`;
      actionsHtml=`<div class="pv-actions pv-actions-story" aria-hidden="true"><span class="pv-story-reply">Send message</span>${act("thumbUp","")}${act("heart","")}</div>`;
    }else if(isReel){
      rightHtml=`<span class="pv-pill-follow" aria-hidden="true">Follow</span>`;
      railHtml=`<div class="pv-vrail" aria-hidden="true">${act("thumbUp","Like")}${act("comment","Comment")}${act("shareCurved","Share")}${act("dotsH","")}</div>`;
    }else{
      actionsHtml=`<div class="pv-actions pv-actions-bar pv-actions-3" aria-hidden="true">${act("thumbUp","Like")}${act("comment","Comment")}${act("shareCurved","Share")}</div>`;
    }
  }else if(slug==="linkedin"||slug==="linkedin-page"){
    metaHtml=`${slug==="linkedin-page"?"Company":"Profile"} · ${previewLabel} · ${PV_SVG.globe}${esc(connNote)}`;
    rightHtml=`<span class="pv-li-follow" aria-hidden="true">+ Follow</span>`;
    actionsHtml=`<div class="pv-actions pv-actions-bar pv-actions-4" aria-hidden="true">${act("thumbUp","Like")}${act("comment","Comment")}${act("repost","Repost")}${act("share","Send")}</div>`;
  }else if(slug==="youtube"){
    metaHtml=`${isReel?"Shorts":postType==="video"?"Video":"Channel"} · ${previewLabel}${esc(connNote)}`;
    if(isReel){
      rightHtml=`<span class="pv-yt-sub" aria-hidden="true">Subscribe</span>`;
      railHtml=`<div class="pv-vrail" aria-hidden="true">${act("thumbUp","Like")}${act("thumbDown","Dislike")}${act("comment","Comment")}${act("shareCurved","Share")}</div>`;
    }else{
      rightHtml=`<span class="pv-more" aria-hidden="true">${PV_SVG.dotsV}</span>`;
      actionsHtml=`<div class="pv-actions pv-actions-chips" aria-hidden="true"><span class="pv-chip-act">${PV_SVG.thumbUp}<span>Like</span></span><span class="pv-chip-act">${PV_SVG.shareCurved}<span>Share</span></span><span class="pv-chip-act">${PV_SVG.bookmark}<span>Save</span></span></div>`;
    }
  }else if(slug==="tiktok"||slug==="tiktok-business"){
    metaHtml=`${postType==="carousel"?"Photo mode":"For You"} · ${previewLabel}${esc(connNote)}`;
    rightHtml=`<span class="pv-pill-follow" aria-hidden="true">Follow</span>`;
    railHtml=`<div class="pv-vrail" aria-hidden="true">${act("heart","Like")}${act("comment","Comment")}${act("bookmark","Save")}${act("shareCurved","Share")}<span class="pv-disc" aria-hidden="true">${PV_SVG.music}</span></div>`;
    bottomExtraHtml=`<div class="pv-audio-bar" aria-hidden="true">${PV_SVG.music}<span>Original sound — ${esc(chosenAccount)}</span></div>`;
  }else if(slug==="x"){
    const handleStr=chosenAccount.startsWith("@")?previewLabel:`@${chosenAccount.toLowerCase().replace(/[^a-z0-9_]+/g,"")} · ${previewLabel}`;
    metaHtml=`${esc(handleStr)}${esc(connNote)}`;
    actionsHtml=`<div class="pv-actions pv-actions-icons" aria-hidden="true">${act("comment","")}${act("repost","")}${act("heart","")}${act("views","")}<span class="pv-act-group">${act("bookmark","")}${act("upload","")}</span></div>`;
  }else if(slug==="threads"){
    metaHtml=`${previewLabel}${esc(connNote)}`;
    actionsHtml=`<div class="pv-actions pv-actions-threads" aria-hidden="true">${act("heart","")}${act("comment","")}${act("repost","")}${act("share","")}</div>`;
  }else if(slug==="pinterest"){
    metaHtml=`Pin preview${esc(connNote)}`;
    actionsHtml=`<div class="pv-actions pv-actions-pin" aria-hidden="true"><span class="pv-pin-save">Save</span><span class="pv-act-group">${act("upload","")}${act("dotsH","")}</span></div>`;
  }else if(slug==="snapchat"){
    metaHtml=`Public Story · ${previewLabel}${esc(connNote)}`;
    actionsHtml=`<div class="pv-actions pv-actions-story" aria-hidden="true"><span class="pv-story-reply">Send a chat</span>${act("share","")}</div>`;
  }else if(slug==="whatsapp"){
    metaHtml=`Business Account${esc(connNote)}`;
    rightHtml=`<span class="pv-more" aria-hidden="true">${PV_SVG.dotsV}</span>`;
    bottomExtraHtml=`<div class="pv-chat-stamp" aria-hidden="true"><span>${previewLabel}</span>${PV_SVG.checkDouble}</div>`;
  }else if(slug==="telegram"){
    metaHtml=`Channel${esc(connNote)}`;
    rightHtml=`<span class="pv-more" aria-hidden="true">${PV_SVG.dotsV}</span>`;
    bottomExtraHtml=`<div class="pv-chat-stamp" aria-hidden="true">${PV_SVG.eye}<span>${previewLabel}</span></div>`;
  }else if(slug==="discord"){
    metaHtml=`${previewLabel}${esc(connNote)}`;
    rightHtml=`<span class="pv-dc-tag" aria-hidden="true">APP</span>`;
    actionsHtml=`<div class="pv-actions pv-actions-chips" aria-hidden="true"><span class="pv-chip-act">${PV_SVG.comment}<span>Reply</span></span><span class="pv-chip-act">${PV_SVG.shareCurved}<span>Forward</span></span></div>`;
  }else if(slug==="reddit"){
    metaHtml=`r/community · ${previewLabel}${esc(connNote)}`;
    actionsHtml=`<div class="pv-actions pv-actions-chips" aria-hidden="true"><span class="pv-chip-act">${PV_SVG.up}<span>Vote</span>${PV_SVG.down}</span><span class="pv-chip-act">${PV_SVG.comment}<span>Comment</span></span><span class="pv-chip-act">${PV_SVG.shareCurved}<span>Share</span></span></div>`;
  }else if(slug==="gbp"){
    metaHtml=`Business update · ${previewLabel}${esc(connNote)}`;
    rightHtml=`<span class="pv-more" aria-hidden="true">${PV_SVG.dotsV}</span>`;
    actionsHtml=`<div class="pv-actions pv-actions-gbp" aria-hidden="true"><span class="pv-gbp-cta">Learn more</span>${act("shareCurved","Share")}</div>`;
  }else if(slug==="bluesky"){
    metaHtml=`${previewLabel}${esc(connNote)}`;
    actionsHtml=`<div class="pv-actions pv-actions-icons" aria-hidden="true">${act("comment","")}${act("repost","")}${act("heart","")}${act("dotsH","")}</div>`;
  }else if(slug==="mastodon"){
    metaHtml=`Public · ${previewLabel}${esc(connNote)}`;
    actionsHtml=`<div class="pv-actions pv-actions-icons" aria-hidden="true">${act("comment","")}${act("repost","")}${act("star","")}${act("bookmark","")}${act("dotsH","")}</div>`;
  }else if(slug==="tumblr"){
    metaHtml=`${previewLabel}${esc(connNote)}`;
    rightHtml=`<span class="pv-li-follow" aria-hidden="true">Follow</span>`;
    actionsHtml=`<div class="pv-actions pv-actions-icons" aria-hidden="true">${act("upload","")}${act("comment","")}${act("repost","")}${act("heart","")}</div>`;
  }else{
    metaHtml=`${esc(plat)}${esc(connNote)}`;
  }
  return {slug,isVertical,isStory,isReel,isCarousel,metaHtml,rightHtml,actionsHtml,railHtml,topBarHtml,bottomExtraHtml};
}
// Keep the live region mounted as the preview card is rerendered.
const primaryAltField=document.createElement("div");
primaryAltField.id="composer-primary-alt-field";
primaryAltField.className="field";
primaryAltField.hidden=true;
primaryAltField.innerHTML='<label class="flabel" for="cr-main-alt-text">Primary media alt text</label><input id="cr-main-alt-text" type="text" maxlength="1000" aria-describedby="composer-primary-alt-help"><p class="hintline" id="composer-primary-alt-help">Describe the main image for people who can’t see it. Replacing it clears this description.</p>';
document.getElementById("composer-media-field").after(primaryAltField);
const youtubeTitleStatus=document.createElement("p");
youtubeTitleStatus.id="pv-youtube-title-warning";
youtubeTitleStatus.className="pv-title-warning pv-over";
youtubeTitleStatus.setAttribute("role","status");
youtubeTitleStatus.setAttribute("aria-atomic","true");
document.getElementById("pv-body").before(youtubeTitleStatus);
const youtubeTitleField=document.createElement("div");
youtubeTitleField.className="field";
youtubeTitleField.hidden=true;
youtubeTitleField.innerHTML='<label class="flabel" for="p-youtube-title">YouTube title</label><input id="p-youtube-title" type="text" aria-describedby="p-youtube-title-help"><p class="hintline" id="p-youtube-title-help"></p>';
document.querySelector('#s-composer [for="p-text"]').before(youtubeTitleField);
const youtubeTitleInput=document.getElementById("p-youtube-title");
const youtubeTitleHelp=document.getElementById("p-youtube-title-help");
youtubeTitleInput.maxLength=YOUTUBE_TITLE_DRAFT_CAP;
youtubeTitleInput.addEventListener("input",()=>{renderPreview();saveComposerDraft();});
function paintYoutubeTitleField(){
  const plat=document.getElementById("p-platform").value;
  const applicable=youtubeTitleApplies(plat,document.getElementById("p-type").value);
  const local=!document.getElementById("p-workspace").value;
  const title=youtubeTitleInput.value;
  youtubeTitleField.hidden=plat!=="YouTube"&&!title;
  youtubeTitleInput.disabled=!title&&(!applicable||!local);
  youtubeTitleHelp.textContent=!local
    ?"Separate YouTube titles are available only for Personal posts."
    :!applicable
      ?"Choose YouTube as the primary platform and Long video or Reel / Short to use a manual title."
      :youtubeTitleIssue(title)||"Optional. Save up to 100 characters here, then copy the title from Queue when you publish manually.";
  return applicable&&local?title:"";
}
function previewYoutubeTitle(plat,postType,caption){
  if(plat!=="YouTube"||(postType!=="video"&&postType!=="reel"))return null;
  const [line]=caption.split(/\r\n?|\n/,1);
  if(!hasVisible(line))return {line:"",overLimit:false};
  // Count code points without splitting emoji or measuring the rest of a long caption.
  let count=0;
  for(const codePoint of line)if(++count>YOUTUBE_TITLE_LIMIT)return {line:"",overLimit:true};
  return {line,overLimit:false};
}
function pvSpecific(plat,youtubeTitle){
  if(plat==="YouTube"){
    if(!youtubeTitle)return "";
    if(youtubeTitle.explicit)return youtubeTitle.line
      ?`<div class="pv-specific"><b>Video title:</b> <span class="pv-suggested-title" data-explicit-youtube-title>${esc(youtubeTitle.line)}</span><br>Copy this title from Queue when you publish on YouTube.</div>`
      :'<div class="pv-specific">Check your YouTube title before saving.</div>';
    const suggestion=youtubeTitle.line
      ? `<b>Suggested title:</b> <span class="pv-suggested-title">${esc(youtubeTitle.line)}</span><br>`
      : youtubeTitle.overLimit?"":"Write a first line to see a title suggestion.<br>";
    return `<div class="pv-specific">${suggestion}This preview does not set a YouTube title.</div>`;
  }
  const map={"Pinterest":"<b>Board:</b> Choose the destination board in Pinterest.<br>Suggested image size: 1000 × 1500 (2:3).",
    "Reddit":"<b>Subreddit:</b> Choose the subreddit in Reddit and follow its rules.",
    "Instagram":"<b>Photo/Reel:</b> Use 1080 × 1350 for photos or 1080 × 1920 for reels. You can put hashtags in the first comment.",
    "TikTok":"<b>Video:</b> Use 1080 × 1920 for vertical video. Make the point clear in the first two seconds.",
    "LinkedIn Profile":"<b>Tone:</b> Lead with the point, then share the details.",
    "X (Twitter)":"<b>Short caption:</b> Use 280 weighted characters or fewer. Links and some characters count differently.",
    "WhatsApp Business":"<b>WhatsApp:</b> Use WhatsApp Automation for messages and templates. This is not a feed preview."};
  return map[plat]?'<div class="pv-specific">'+map[plat]+"</div>":"";
}
const MEDIA_SIZES={"Instagram":"1080x1350 photo, 1080x1920 reel","Instagram Standalone":"1080x1350 photo, 1080x1920 reel","YouTube":"1280x720 thumbnail, video 1920x1080","TikTok":"1080x1920 video","TikTok Business":"1080x1920 video","Pinterest":"1000x1500 pin","LinkedIn Profile":"1200x627 photo","Facebook Page":"1200x630 photo","X (Twitter)":"1600x900 photo","Dribbble":"800x600 or 400x300 shot"};
function renderPreview(){
  paintComposerReview();
  const plat=previewPlatform||document.getElementById("p-platform").value;
  const postType=document.getElementById("p-type")?.value||"post";
  const info=pvInfo(plat),lim=info.limit;
  const choice=captionChoice(plat,document.getElementById("p-text").value,readComposerVariants()),text=choice.text;
  const writtenTitle=paintYoutubeTitleField();
  const youtubeTitle=plat==="YouTube"&&writtenTitle
    ?{explicit:true,line:youtubeTitleIssue(writtenTitle)?"":writtenTitle}
    :previewYoutubeTitle(plat,postType,text);
  const titleMessage=youtubeTitle?.overLimit
    ? "The first line is over "+YOUTUBE_TITLE_LIMIT+" characters. Shorten it before using it as a YouTube title."
    : "";
  if(youtubeTitleStatus.textContent!==titleMessage)youtubeTitleStatus.textContent=titleMessage;
  const media=document.getElementById("p-media").value.trim();
  paintComposerMedia(media);
  const comment=preserveText(document.getElementById("p-comment").value); /* Cycle 32 (798) */
  const date=document.getElementById("p-date").value,time=document.getElementById("p-time").value;
  document.getElementById("pv-who").textContent=plat+" preview";
  const targetPlatform=document.getElementById("p-platform").value;
  const sideSelected=plat!==targetPlatform&&window.__crossSelection?.().includes(plat);
  const sideAccount=sideSelected?window.__crossRecipientFor?.(plat):"";
  document.getElementById("pv-route").textContent=
    (plat===targetPlatform?"Queue caption: ":sideSelected
      ?"Side destination: "+plat+(sideAccount?" "+sideAccount:" (select an account)")+". Showing "
      :"Preview only. Queue destination: "+targetPlatform+". Showing ")+
    (choice.source===X_PLATFORM?"X caption":choice.source?choice.source+" caption":"main caption")+
    (plat==="LinkedIn Page"&&choice.source==="LinkedIn Profile"?" (inherited)":"")+".";

  const mh=document.getElementById("media-hint");
  if(mh)mh.textContent=MEDIA_SIZES[plat]?plat+" recommended media size: "+MEDIA_SIZES[plat]+".":"";
  const pvSel=document.getElementById("pv-select");if(pvSel&&pvSel.value!==plat)pvSel.value=plat;
  /* Cycle 30 (764): preview sirf limit+280 tak segment karta hai,
     poora 70,000 har key par nahi ghumta */
  const headParts=(()=>{const out=[];if(_segmenter){for(const part of _segmenter.segment(text)){if(out.length>=lim+280)break;out.push(part.segment);}}else out.push(...[...text].slice(0,lim+280));return out;})(); /* Cycle 33 (819) */
  let visible=headParts.slice(0,lim).join(""),cut=headParts.slice(lim,lim+280).join("");
  const textCount=captionLength(plat,text);
  let previewOmitted=charCount(text)>lim+280;
  if(plat===X_PLATFORM&&globalThis.OmniXText){
    const normalized=text.normalize();
    const parsed=globalThis.OmniXText.parseTweet(normalized);
    const end=parsed.weightedLength<=lim?normalized.length:parsed.validRangeEnd+1;
    visible=normalized.slice(0,end);
    const overflow=normalized.slice(end);
    cut=sliceChars(overflow,280);previewOmitted=overflow.length>cut.length;
  }
  const commentCount=charCount(comment),commentMax=firstCommentLimit(plat);
  const chosenAccount=(plat===document.getElementById("p-platform").value
    ? document.getElementById("p-account").value : sideAccount)||"No account selected";
  const initials=chosenAccount.replace(/^@+/,"") /* Cycle 21 (558) */.split(/[\s._-]+/).filter(Boolean).slice(0,2).map(x=>firstGrapheme(x).toUpperCase()) /* Cycle 32 (813) */.join("")||"OS";
  const connNote=isConnectedAccount(plat,chosenAccount)?" — connected":accountConnectionStatus(plat,chosenAccount)==="local_mark"?" — marked locally":"";
  const spec=pvPlatformSpec(plat,postType,chosenAccount,info,connNote);
  const slideState=window.OmniComposerMedia?.activeSlide();
  const activeMedia=slideState&&slideState.total>1&&slideState.item?.src?slideState.item.src:media;
  const slideTotal=slideState&&slideState.total>1?slideState.total:0;
  const slideIdx=slideState?slideState.index:0;
  const isBlobMedia=activeMedia&&/^blob:/i.test(activeMedia);
  const isImgMedia=activeMedia&&(/^data:image\//i.test(activeMedia)||(isBlobMedia&&slideState?.item?.kind!=="video"));
  const isVidMedia=activeMedia&&((/^data:video\//i.test(activeMedia)&&localMediaExtension(activeMedia))||(isBlobMedia&&slideState?.item?.kind==="video")||(/\.(mp4|webm|mov|m4v|ogv)(\?|#|$)/i.test(activeMedia)&&safeUrl(activeMedia).startsWith("https://")));
  const isRemoteImg=activeMedia&&knownHttpsImage(activeMedia);
  const imageAlt=slideIdx===0?(composerPrimaryAltFields().alt_texts?.[0]||""):"";
  const mediaOverlay=isImgMedia?(
    slideTotal>1?`<span class="pv-carousel-pill" aria-hidden="true">${slideIdx+1}/${slideTotal}</span><span class="pv-carousel-nav"><button type="button" data-pv-slide-step="-1" aria-label="Previous slide">‹</button><button type="button" data-pv-slide-step="1" aria-label="Next slide">›</button></span><span class="pv-carousel-dots" aria-hidden="true">${Array.from({length:slideTotal},(_,i)=>`<i class="${i===slideIdx?"on":""}" data-pv-slide-dot="${i}"></i>`).join("")}</span>`:
    spec.slug==="youtube"&&!spec.isVertical?`<span class="pv-yt-badge" aria-hidden="true">${postType==="video"?"HD":"Video"}</span>`:
    spec.slug==="pinterest"?`<span class="pv-pin-badge" aria-hidden="true">Save</span>`:""
  ):"";
  const mediaHtml=!activeMedia?"":isImgMedia
    ?`<div class="pv-media-box pv-media-asset"><img src="${esc(activeMedia)}" alt="${esc(imageAlt||"Attached image preview")}" class="pv-img">${mediaOverlay}</div>` /* Cycle 15 (405): base64 ka poora text preview mein nahi chapta */
    :isVidMedia
    ?`<div class="pv-media-box pv-media-video"><video class="pv-img" controls preload="metadata" aria-label="Attached video preview" src="${esc(activeMedia)}"></video></div>`
    :isRemoteImg
    ?`<div class="pv-media-box pv-media-remote"><button type="button" class="ghost pv-remote-btn" data-url="${esc(safeUrl(activeMedia))}" data-image-alt="${esc(imageAlt)}" data-act="loadMediaPreview" data-ev="click" data-args='["$this"]'>Load image preview from its source</button></div>`
    :`<div class="pv-media-box pv-media-placeholder"><span class="pv-media-label">Photo / video</span><span class="pv-media-ref">${esc(/^data:/.test(activeMedia)?"File stored in this browser only":activeMedia)}</span></div>`;
  const captionInner=text?pvTags(visible)+(cut?`<span class="pv-cut" title="This section exceeds the character limit.">${pvTags(cut)}${previewOmitted?"…":""}</span>`:""):'<span class="placeholder">Write a caption to see the preview</span>';
  const cardCls=["pv-card","pv-native","pv-plat-"+spec.slug,spec.isVertical?"pv-vertical":"",spec.isStory?"pv-story":"",spec.isReel?"pv-reel":"",spec.isCarousel?"pv-carousel":"",isImgMedia?"pv-has-img":"",isVidMedia?"pv-has-vid":"",isRemoteImg?"pv-has-remote":"",media?"pv-has-media":"pv-no-media"].filter(Boolean).join(" ");
  const pvAvatarPalette={"facebook":"#1466d6","facebook-group":"#1466d6","instagram":"#c13584","youtube":"#cc0000","whatsapp":"#075e54"};
  const avBg=pvAvatarPalette[spec.slug]||info.color;
  const profileInner=`<span class="pv-avatar-wrap"><span class="pv-avatar" data-dyn="background:${esc(avBg)};color:${avatarTextColor(avBg)}" aria-hidden="true">${esc(initials)}</span></span><span class="pv-identity"><span class="pv-name">${esc(chosenAccount)}</span><span class="pv-handle">${spec.metaHtml}</span></span>${spec.rightHtml}`;
  const commentHtml=comment?`<div class="pv-comment"><b>${esc(chosenAccount)}</b> ${pvTags(sliceChars(comment,500))}${charCount(comment)>500?"…":""}</div>`:"";
  /* Keep .pv-profile as child 1 and .pv-caption as child 2 (div:nth-child(2)) for contract compatibility. */
  document.getElementById("pv-body").innerHTML=`<div class="${cardCls}" data-platform="${esc(plat)}" data-post-type="${esc(postType)}"><div class="pv-profile">${profileInner}</div><div class="pv-caption">${captionInner}</div>${spec.topBarHtml}${mediaHtml}${spec.railHtml}${spec.bottomExtraHtml}${spec.actionsHtml}${commentHtml}</div>${pvSpecific(plat,youtubeTitle)}`;
  const mediaEl=document.getElementById("pv-media");if(mediaEl){mediaEl.hidden=true;mediaEl.textContent="";}
  document.getElementById("pv-count").innerHTML=!Number.isFinite(textCount)?"X character count unavailable.":textCount.toLocaleString("en")+" / "+lim.toLocaleString("en")+" characters"+
    (plat===MASTODON_PLATFORM?" for OmniSocial scheduling. Your Mastodon server may differ.":"")+
    (textCount>lim?' <span class="pv-over">'+(textCount-lim).toLocaleString("en")+' over the '+(plat===MASTODON_PLATFORM?"OmniSocial ":"")+'limit; red text is the overflow</span>':"");
  const previewSchedule={date,time,timezone:document.getElementById("p-tz").value||"Asia/Karachi"};
  const scheduleContext=document.getElementById("composer-schedule-context");
  if(scheduleContext){
    const status=document.getElementById("p-status").value;
    const target=serverId(document.getElementById("p-workspace").value);
    const scope=target?(workspaces.find(w=>w.id===target)?.name||"Team"):"Personal";
    scheduleContext.textContent=[scope,STATUS_LABEL[status]||"Draft",date&&date+" · "+scheduleLabel(previewSchedule)].filter(Boolean).join(" · ");
  }
  document.getElementById("pv-when").textContent=date?("Schedule: "+date+" · "+scheduleLabel(previewSchedule)
    +(clockProblem(previewSchedule)?" · Check time":"")):"No date";
  document.getElementById("pv-comment").textContent=comment
    ? "First comment: "+commentCount.toLocaleString("en")+" / "+commentMax.toLocaleString("en")+" characters."
      +(commentCount>commentMax?" Over OmniSocial’s first-comment limit.":"")
      +(commentCount>500?" Preview shows the first 500 characters only.":"")
    :"";
}
function fillPlatformSelect(id,all){const el=document.getElementById(id);if(!el)return;const cur=el.value;
  el.innerHTML=(all?'<option value="">All platforms</option>':"")+PLATFORM_DEFS.map(p=>`<option>${esc(p.name)}</option>`).join("");
  if([...el.options].some(o=>o.value===cur))el.value=cur;}
["p-platform","a-platform","in-platform"].forEach(id=>fillPlatformSelect(id,false));
["q-platform","a-filter"].forEach(id=>fillPlatformSelect(id,true));
document.getElementById("pv-select").innerHTML=PLATFORM_DEFS.map(p=>`<option>${esc(p.name)}</option>`).join("");
document.getElementById("q-platform").innerHTML='<option value="">All platforms</option>'+PLATFORM_DEFS.map(p=>`<option>${esc(p.name)}</option>`).join("");
let showAllTimes=false;
function renderBestTimes(){
  const el=document.getElementById("best-times");if(!el)return;
  const sorted=PLATFORM_DEFS.slice().sort((a,b)=>(anyConnectedPlatform(b.name)?1:0)-(anyConnectedPlatform(a.name)?1:0));
  const rows=showAllTimes?sorted:sorted.slice(0,7);
  el.innerHTML=rows.map(p=>`<div><span>${esc(p.name)}${anyConnectedPlatform(p.name)?" — connected":""}</span><b>${esc(p.bestLabel)}</b></div>`).join("")
    +(PLATFORM_DEFS.length>7?`<button type="button" class="more-times" data-act="toggleAllTimes" data-ev="click">${showAllTimes?"Show fewer":"Show "+(PLATFORM_DEFS.length-7)+" more platforms"}</button>`:"");
}
renderBestTimes();
document.getElementById("pv-select").addEventListener("change",e=>{previewPlatform=e.target.value;renderPreview();});
document.getElementById("p-type")?.addEventListener("change",renderPreview);
["p-text","cr-main-alt-text","p-comment","p-date","p-time","p-variant-x","p-variant-li","p-variant-li-page"].forEach(id=>{
  document.getElementById(id)?.addEventListener("input",renderPreview);
});
document.getElementById("p-media").addEventListener("input",event=>{
  const value=event.target.value.trim();
  if((paintedPrimaryMedia&&paintedPrimaryMedia!==value)||(draftMediaNeedsReattach&&safeUrl(value)))clearComposerPrimaryAlt();
  renderPreview();
});
function markPersonalComposerDestination(){
  if(!editId&&!document.getElementById("p-workspace").value)personalDestinationChosen=true;
}
document.getElementById("p-platform").addEventListener("change",event=>{
  if(event.target.value!==event.target.dataset.previous)markPersonalComposerDestination();
  pickPlatform(event.target.value);paintComposerReview();
});
document.getElementById("p-variants-extra")?.addEventListener("input",e=>{
  const el=e.target.closest("textarea[data-variant-platform]");
  if(!el)return;
  const plat=el.dataset.variantPlatform;
  if(hasVisible(el.value))extraVariantsCache[plat]=el.value;
  else delete extraVariantsCache[plat];
  updateCount();renderPreview();saveComposerDraft();
});
document.getElementById("p-account").addEventListener("change",e=>{
  markPersonalComposerDestination();
  try{localStorage.setItem("sm-account-"+document.getElementById("p-platform").value,e.target.value)}catch(err){}
  paintComposerAccountHint();renderPreview();});
["p-text","p-comment","p-variant-x","p-variant-li","p-variant-li-page"].forEach(id=>document.getElementById(id).addEventListener("input",updateCount));
document.getElementById("p-platform").addEventListener("change",updateCount);
function savedItemMutationRead(){
  try{
    const scope=personalBrowserMutationScope();
    if(!scope||storageRecoveryPending||unreadableStorage.has("sm-custom"))return null;
    const raw=localStorage.getItem("sm-custom"),stored=JSON.parse(raw??"[]");
    if(!Array.isArray(stored))return null;
    const items=sanitizeCustom(stored);
    if(items.length!==stored.length)return null;
    return {scope,raw,items,view:JSON.stringify(items)};
  }catch{return null;}
}
function savedItemMutationCurrent(reviewed){
  const current=savedItemMutationRead();
  if(!current||current.view!==JSON.stringify(customItems)||
    (reviewed&&(reviewed.scope!==current.scope||reviewed.raw!==current.raw||reviewed.view!==current.view)))return null;
  return current;
}
function savedItemsChanged(){
  const latest=savedItemMutationRead();
  if(!latest)return toast("Saved items could not be read. No changes were made.");
  customItems=latest.items;
  renderCustomItems();renderLibrary();
  toast("Saved items changed. Review the refreshed list and try again.");
}
function addCustomItem(){
  const kind=document.getElementById("custom-kind").value;
  const name=document.getElementById("custom-name").value.trim();
  const content=preserveText(document.getElementById("custom-content").value); /* Cycle 32 (799) */
  if(!name||!content)return toast("Enter both a name and some text.");
  if(hasBadChars(name)||hasBadChars(content))return toast("Remove hidden control characters from the name or text."); /* Cycle 36 (878) */
  if(charCount(name)>120||charCount(content)>5000) /* Cycle 18 (490) */return toast("Use at most 120 characters for the name and 5,000 for the text."); /* Cycle 14 (384) */
  if(!savedItemMutationCurrent())return savedItemsChanged();
  if(customItems.some(x=>x.kind===kind&&normSearch(x.name)===normSearch(name))) /* Cycle 27 (705) */
    return toast("A saved item already has that name. Choose another.");
  if(customItems.length>=5000)return toast("The saved item list is full (5,000). Remove old items first."); /* Cycle 34 (853) */
  customItems.push({kind:kind,name:name,content:content});
  if(!store.set("sm-custom",customItems)){customItems.pop();return;}
  document.getElementById("custom-name").value="";document.getElementById("custom-content").value="";
  renderCustomItems();renderLibrary();toast("Item saved.");}
async function editCustomItem(i){
  const x=customItems[i];if(!x)return;
  const reviewed=savedItemMutationCurrent();
  if(!reviewed)return savedItemsChanged();
  const name=await askPrompt("Item name",x.name);if(name===null)return;
  if(currentSection!=="library")return;
  if(!savedItemMutationCurrent(reviewed))return savedItemsChanged();
  const content=await askPrompt("Item text",x.content,"textarea");if(content===null)return;
  if(currentSection!=="library")return;
  if(!savedItemMutationCurrent(reviewed))return savedItemsChanged();
  if(!name.trim()||!hasVisible(content))return toast("Enter both a name and some text."); /* Cycle 32 (799) */
  if(hasBadChars(name)||hasBadChars(content))return toast("Remove hidden control characters from the name or text."); /* Cycle 36 (878) */
  if(charCount(name.trim())>120||charCount(preserveText(content))>5000) /* Cycle 18 (490) */return toast("Use at most 120 characters for the name and 5,000 for the text.");
  if(customItems.some((y,j)=>j!==i&&y.kind===x.kind&&normSearch(y.name)===normSearch(name.trim()))) /* Cycle 27 (705) */
    return toast("A saved item already has that name. Choose another.");
  const before={name:x.name,content:x.content};
  x.name=name.trim();x.content=preserveText(content); /* Cycle 32 (799) */
  if(!store.set("sm-custom",customItems)){Object.assign(x,before);return;}
  renderCustomItems();renderLibrary();toast("Item updated.");
}
async function editBuiltinItem(kind,idx){
  const item=(kind==="hashtag"?TAGSETS:PROMPTS)[idx];if(!item)return;
  const reviewed=savedItemMutationCurrent();
  if(!reviewed)return savedItemsChanged();
  const candidate=item[0]+" (custom)";
  const previous=customItems.findIndex(x=>x.kind===kind&&x.name===candidate);
  if(previous>=0)return editCustomItem(previous);
  const input=await askPrompt("Item name",candidate);if(input===null)return;
  if(currentSection!=="library")return;
  if(!savedItemMutationCurrent(reviewed))return savedItemsChanged();
  const value=await askPrompt("Item text",item[1],"textarea");if(value===null)return;
  if(currentSection!=="library")return;
  if(!savedItemMutationCurrent(reviewed))return savedItemsChanged();
  const name=input.trim(),content=preserveText(value);
  if(!name||!content)return toast("Enter both a name and some text.");
  if(hasBadChars(name)||hasBadChars(content))return toast("Remove hidden control characters from the name or text.");
  if(charCount(name)>120||charCount(content)>5000)return toast("Use at most 120 characters for the name and 5,000 for the text.");
  if(customItems.some(x=>x.kind===kind&&normSearch(x.name)===normSearch(name)))return toast("A saved item already has that name.");
  if(customItems.length>=5000)return toast("The saved item list is full (5,000). Remove old items first.");
  const next=customItems.concat({kind,name,content});
  if(!store.set("sm-custom",next))return;
  customItems=next;renderCustomItems();renderLibrary();toast("Copy saved. The example is unchanged.");
}
function delCustomItem(i){const removed=customItems[i];if(!removed)return;
  if(!savedItemMutationCurrent())return savedItemsChanged();
  customItems.splice(i,1);
  if(!store.set("sm-custom",customItems)){customItems.splice(i,0,removed);return;}
  const deletion=savedItemMutationCurrent();
  renderCustomItems();renderLibrary();
  toast("Item deleted.",()=>{
    if(!deletion||!savedItemMutationCurrent(deletion))return savedItemsChanged();
    const next=customItems.slice();next.splice(Math.min(i,next.length),0,removed);
    if(store.set("sm-custom",next)){customItems=next;renderCustomItems();renderLibrary();}});}
function renderLibrarySavedItems(q){
  const tagBox=document.getElementById("tags"),promptBox=document.getElementById("prompts");
  if(!tagBox||!promptBox)return;
  const baseTags=TAGSETS.map(([n,t],i)=>`<div class="item clickrow flexrow"><button type="button" class="plain grow-left" data-act="copyText" data-ev="click" data-args='["$datasetT","Hashtags copied."]' data-t="${esc(t)}"><span class="title">${esc(n)}</span><span class="desc dblock">${esc(t)}</span></button><button type="button" class="plain" data-act="editBuiltinItem" data-ev="click" data-args='["hashtag",${i}]'>Edit</button></div>`).join("");
  const basePrompts=PROMPTS.map(([n,t],i)=>`<div class="item clickrow flexrow"><button type="button" class="plain grow-left" data-act="copyText" data-ev="click" data-args='["$datasetT","Prompt copied."]' data-t="${esc(t)}"><span class="title">${esc(n)}</span><span class="desc dblock">${esc(t)}</span></button><button type="button" class="plain" data-act="editBuiltinItem" data-ev="click" data-args='["prompt",${i}]'>Edit</button></div>`).join("");
  const baseTemplates=TEMPLATES.map(([n,t])=>`<div class="item clickrow flexrow" data-caption-example><div class="main"><span class="title">${esc(n)}</span><span class="desc dblock library-text">${esc(t)}</span></div><button type="button" class="plain" data-act="useTemplate" data-ev="click" data-args='["$this"]' data-t="${esc(t)}">Use in Composer</button></div>`).join("");
  const groups=new Map();
  for(const [i,x] of customItems.entries()){
    const name=searchFold(x.name.trim());
    if(q&&!name.includes(q)&&!searchFold(x.content).includes(q))continue;
    if(!groups.has(x.kind))groups.set(x.kind,{exact:[],other:[]});
    groups.get(x.kind)[q&&name===q?"exact":"other"].push({x,i});
  }
  let visible=0,omitted=0;
  const mine=kind=>{
    const group=groups.get(kind);
    if(!group)return "";
    const matches=[...group.exact,...group.other],rows=matches.slice(0,200);
    visible+=rows.length;omitted+=matches.length-rows.length;
    return rows.map(({x,i})=>
    `<div class="item clickrow flexrow" data-library-saved><button type="button" class="plain grow-left" data-act="copyText" data-ev="click" data-args='["$datasetT","Copied."]' data-t="${esc(x.content)}"><span class="title">${esc(x.name)}</span><span class="desc dblock library-text">${esc(x.content)}</span></button>${x.kind==="template"||x.kind==="hashtag"?`<button type="button" class="plain" data-act="${x.kind==="template"?"useTemplate":"addTagSet"}" data-ev="click" data-args='["$this"]' data-t="${esc(x.content)}">${x.kind==="template"?"Use in Composer":"Add to first comment"}</button>`:""}<button type="button" class="plain" data-act="editCustomItem" data-ev="click" data-args='[${i}]'>Edit</button><button type="button" class="plain" data-act="delCustomItem" data-ev="click" data-args='[${i}]'>Delete</button></div>`).join("");
  };
  tagBox.innerHTML=mine("hashtag")+baseTags;
  promptBox.innerHTML=mine("template")+baseTemplates+mine("prompt")+mine("note")+mine("media")+basePrompts; /* Cycle 13 (365) + Cycle 39 (953) */
  return {visible,omitted};
}
function renderCustomItems(){
  const sug=document.getElementById("tag-suggest");
  if(sug)sug.innerHTML=[...customItems.filter(x=>x.kind==="hashtag").slice(0,200) /* Cycle 34 (853) */.map(x=>[x.name+" (custom)",x.content]),...TAGSETS]
    .map(([n,t])=>`<button type="button" class="chipbtn" aria-label="Add ${esc(n)} to first comment" data-act="addTagSet" data-ev="click" data-args='["$this"]' data-t="${esc(t)}">${esc(n)}</button>`).join("");
}
function addMediaLink(){
  const name=document.getElementById("media-name").value.trim();
  const url=safeUrl(document.getElementById("media-url").value.trim());
  if(!name||!url.startsWith("https://"))return toast("Enter a name and a valid HTTPS link.");
  if(hasBadChars(name))return toast("Remove hidden control characters from the name."); /* Cycle 36 (878) */
  if(charCount(name)>113||charCount(url)>500) /* Cycle 18 (490) */return toast("Use at most 113 characters for the name and 500 for the link."); /* Cycle 14 (384) */
  const normMedia=u=>{try{const x=new URL(safeUrl(u));return x.protocol+"//"+x.host+x.pathname.replace(/\/$/,"")+x.search+x.hash;}catch(e){return safeUrl(u);}}; /* Cycle 37 (909): bio jaisa duplicate hisaab, path ke harf asal hain */
  if(mediaLinks.some(x=>normMedia(x.url)===normMedia(url)))return toast("This link is already saved.");
  if(mediaLinks.some(x=>normSearch(x.name)===normSearch(name))) /* Cycle 27 (705) */return toast("A media link already has this name. Choose another.");
  if(mediaLinks.length>=5000)return toast("The media link list is full (5,000). Remove old links first."); /* Cycle 34 (853) */
  mediaLinks.push({name:name,url:url});
  if(!store.set("sm-media",mediaLinks)){mediaLinks.pop();return;}
  document.getElementById("media-name").value="";document.getElementById("media-url").value="";
  renderLibrary();toast("Media link saved.");}
function delMediaLink(i){const removed=mediaLinks[i];if(!removed)return;
  mediaLinks.splice(i,1);
  if(!store.set("sm-media",mediaLinks)){mediaLinks.splice(i,0,removed);return;}
  renderLibrary();
  toast("Media link deleted.",()=>{
    if(mediaLinks.some(x=>normSearch(x.name)===normSearch(removed.name)||x.url===removed.url))return;
    const next=mediaLinks.slice();next.splice(Math.min(i,mediaLinks.length),0,removed);
    if(store.set("sm-media",next)){mediaLinks=next;renderLibrary();}
  });}
function renderMediaLinks(q=""){
  const el=document.getElementById("media-list");if(!el)return {visible:0,omitted:0};
  const normMedia2=u=>{try{const x=new URL(safeUrl(u));return x.protocol+"//"+x.host+x.pathname.replace(/\/$/,"")+x.search+x.hash;}catch(e){return safeUrl(u);}}; /* Cycle 37 (909) */
  const savedURLs=new Set(mediaLinks.map(x=>normMedia2(x.url)));
  const fromPosts=[...new Map(posts.map(p=>safeUrl(p.media)).filter(Boolean).map(u=>[normMedia2(u),u])).values()]
    .filter(u=>!savedURLs.has(normMedia2(u))).map(u=>({name:"Used in a post",url:u,post:true}));
  const exact=[],other=[];
  for(const x of [...mediaLinks.map((x,i)=>({...x,i})),...fromPosts]){
    const name=searchFold(x.name.trim()),url=searchFold(x.url);
    if(q&&!name.includes(q)&&!url.includes(q))continue;
    (q&&(q===name||q===url)?exact:other).push(x);
  }
  const matches=[...exact,...other],rows=matches.slice(0,200);
  el.innerHTML=rows.length?rows.map(x=>`<div class="item"><div class="main"><div class="title">${esc(x.name)}</div>
    <div class="desc"><a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">${esc(x.url)}</a></div></div>
    <div class="acts"><button type="button" class="plain" data-act="useMediaInComposer" data-ev="click" data-args='["${escArg(x.url)}"]'>Use in Composer</button><button type="button" class="plain" data-act="copyText" data-ev="click" data-args='["${escArg(x.url)}","Media link copied."]'>Copy</button>
    ${x.post?"":`<button type="button" class="plain" data-act="delMediaLink" data-ev="click" data-args='[${x.i}]'>Delete</button>`}</div></div>`).join("")
    :q?'<div class="empty">No media links match this search.</div>':'<div class="empty"><b>No media links yet.</b> Add a link above.</div>';
  return {visible:rows.length,omitted:matches.length-rows.length};
}
async function useMediaInComposer(url){
  if(!safeUrl(url).startsWith("https://"))return toast("Composer requires an HTTPS media link.");
  if(askResolve||addPostBusy||waitForDeviceAttachment())return;
  const el=document.getElementById("p-media"),alt=document.getElementById("cr-main-alt-text");
  const draft=collectComposerDraft({forStorage:true}),initialMedia=el.value,initialAlt=alt?.value||"";
  const initialName=localMediaName,initialMissing=draftMediaNeedsReattach;
  const slides=()=>window.OmniComposerMedia?.getItems?.()||[];
  if(activeComposerTeamVideo()||slides().length>1||slides().some(s=>s.assetId)||/^data:|^blob:/.test(initialMedia))
    return toast("Keep the current attachments, or remove them in Compose before adding this link.");
  if(initialMissing&&draftMediaRestorePending)
    return toast("The saved attachment is still being checked. Try again in Compose.");
  if(draft.workspace&&!["owner","admin","editor"].includes(workspaceRole(draft.workspace)))
    return toast("You can’t edit this workspace draft.");
  if(needsWorkspaceSetup("composer")){openSection("composer");return;}
  const personal=!editId&&!draft.workspace,origin=currentSection,visit=libraryRouteVisit;
  const snapshot=()=>JSON.stringify([personalBrowserMutationScope(),authEpoch,workspaceId,
    editId,mediaRevision,el.value,draftMediaNeedsReattach,collectComposerDraft({forStorage:true}),slides()]);
  const initial=snapshot();
  const sameSavedDraft=()=>{
    try{return !personal||(readPersonalDraftRaw()===personalDraftBase&&!personalDraftConflict&&!storageRecoveryPending);}
    catch{return false;}
  };
  const stale=()=>toast("The saved draft changed or could not be checked. Open Compose to review it before retrying.");
  if(!personalBrowserMutationScope()||!sameSavedDraft())return stale();
  if((initialMissing||(initialMedia.trim()&&initialMedia.trim()!==url))
    &&!(await askConfirm("The composer already has media. Replace it with this link?",{safeDefault:true})))return;
  if(currentSection!==origin||libraryRouteVisit!==visit||snapshot()!==initial||!sameSavedDraft()
    ||addPostBusy||needsWorkspaceSetup("composer"))return stale();
  if(waitForDeviceAttachment())return;
  openSection("composer");
  if(!document.getElementById("s-composer").classList.contains("active")||snapshot()!==initial||!sameSavedDraft())return stale();
  if((initialMedia.trim()||initialMissing)&&initialMedia.trim()!==url)clearComposerPrimaryAlt();
  el.value=url;mediaRevision++;localMediaName="";draftMediaNeedsReattach=false;
  saveComposerDraft();
  if(!editId&&(draft.workspace?workspaceDraftFault:(draftSaveFault||personalDraftConflict))){
    el.value=initialMedia;if(alt)alt.value=initialAlt;
    mediaRevision++;localMediaName=initialName;draftMediaNeedsReattach=initialMissing;
    renderPreview();paintDraftState();el.focus();
    return toast("Media link not saved. The previous attachment is unchanged.");
  }
  if(initialMedia.trim()!==url&&slides().length)window.OmniComposerMedia?.clear();
  document.getElementById("p-media-file").value="";
  clearChangedComposerFieldError("p-media","remove-media");renderPreview();el.focus();
  toast(editId?"Media link added to this edit. Save changes to update the queued post.":"Media link added to Composer.");
}
const csvCell=v=>{let t=String(v??"");if(/^'?\s*[=+\-@|]/.test(t)||/^'?[\t\r]/.test(t))t="'"+t; /* Cycle 36 (893): | se shuru value bhi spreadsheet formula nahi banti */ /* Cycle 32 (815) */ /* Cycle 17 (457) */
  return /[",\n\r]/.test(t)?'"'+t.replace(/"/g,'""')+'"':t;};
function downloadText(name,text,type){
  const a=document.createElement("a");
  a.href=URL.createObjectURL(new Blob(["\uFEFF"+text],{type:type||"text/csv;charset=utf-8"})); /* Cycle 35 (867) */
  a.download=name;document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),4000);}
function mountPostsCsvTemplate(){
  const importer=document.querySelector('#s-library input[data-act="importCSV"][data-args*="posts"]')?.closest("label");
  if(!importer||document.getElementById("posts-csv-template"))return;
  const button=document.createElement("button");
  button.id="posts-csv-template";button.type="button";button.className="plain small";
  button.textContent="Download posts CSV template";
  button.addEventListener("click",()=>{
    // Fixed example: never read user data or invent a destination or schedule.
    const rows=[
      ["platform","text","account","date","time","timezone","status","comment"],
      ["Instagram","Example draft: replace this caption, then add your own posts.","","","","UTC","draft",""]
    ];
    downloadText("omnisocial-posts-template.csv",rows.map(row=>row.map(csvCell).join(",")).join("\r\n")+"\r\n");
  });
  importer.after(button);
}
mountPostsCsvTemplate();
function exportCSV(kind){
  if(kind==="posts"){
    const personal=posts.filter(p=>!p.workspace_id);
    if(!personal.length)return toast("No personal posts to export. Team posts are not included.");
    /* Cycle 15 (411): qism, timezone, variant aur result bhi CSV
       mein jatay hain, wapis import par post adhoori nahi banti.
       Phone wali photo CSV mein nahi jati (base64 se file phoolti hai). */
    const rows=[["date","time","platform","account","status","text","comment","media","recycle","post_type","timezone","variants","result_reach","result_saves","result_clicks","youtube_title","recycle_until"],
      ...personal.map(p=>[p.date,p.time,p.platform,p.account,p.status,p.text,p.comment,/^data:/.test(p.media||"")?"":p.media,p.recycle,p.post_type||"post",p.timezone||"Asia/Karachi",JSON.stringify(p.variants||{}),p.result_reach||0,p.result_saves||0,p.result_clicks||0,p.youtube_title||"",p.recycle_until||""])];
    downloadText("omnisocial-posts-"+karachiDate()+".csv",rows.map(r=>r.map(csvCell).join(",")).join("\n")+"\n"); /* Cycle 24 (646) */
    /* Cycle 30 (768): jo CSV mein nahi gaya, wo saaf kaha jata hai */
    const photoN=personal.filter(p=>/^data:/.test(p.media||"")).length;
    toast(plural(personal.length,"personal post","personal posts")+" exported. Team posts were not included."
      +(photoN?" "+plural(photoN,"device attachment","device attachments")+" omitted; use a backup to include them.":""));
  }else{
    /* Cycle 29 (744): status ki tareekhein bhi jatay hain */
    const historyBrands=new Set(outreach.map(o=>outreachKey(o.brand)));
    const rows=[["brand","from_account","date","status","website_issue","note","reply","next_action","status_date","status_dates","do_not_contact","block_only"],
      ...outreach.map(o=>[o.brand,o.from,o.date,o.status,o.website_issue||"",o.note||"",o.reply||"",o.next_action||"",o.statusDate||"",JSON.stringify(o.statusDates||{}),isOutreachBlocked(o.brand)?"yes":"",""]),
      ...allOutreachBlocks().filter(x=>!historyBrands.has(outreachKey(x.brand)))
        .map(x=>[x.brand,"","","","","","","","","","yes","yes"])];
    downloadText("omnisocial-brands-"+karachiDate()+".csv",rows.map(r=>r.map(csvCell).join(",")).join("\n")+"\n"); /* Cycle 24 (646) */
    const protectedBrands=allOutreachBlocks().length;
    toast(plural(outreach.length,"brand history","brand histories")+" and "+plural(protectedBrands,"do-not-contact entry","do-not-contact entries")+" exported.");
  }
}
function parseCSV(text){
  text=String(text||"").replace(/^\uFEFF/,""); // Cycle 9 (263): Excel BOM se pehla header kharab hota tha
  /* Cycle 26 (684): purani CR wali line bhi asal line hai, aur
     quoted cell ke andar CRLF caption mein CR nahi chhorta */
  text=text.replace(/\r\n/g,"\n").replace(/\r/g,"\n");
  /* Cycle 38 (929): Excel wali semicolon/tab CSV bhi asal CSV hai.
     Pehli line mein quote ke bahar jo nishan sab se zyada ho wahi hai. */
  const firstLine=text.split("\n").find(x=>x.trim())||"";
  const countDelim=d=>{let n=0,q=false;for(let i=0;i<firstLine.length;i++){const c=firstLine[i];if(c==='"'){if(q&&firstLine[i+1]==='"')i++;else q=!q;}else if(!q&&c===d)n++;}return n;};
  const delim=[",",";","\t","|"].sort((a,b)=>countDelim(b)-countDelim(a))[0]; /* Cycle 40 (970): pipe wali CSV bhi asal hai */
  const rows=[];let row=[],cell="",quoted=false,afterQuote=false,line=1,rowStart=1;
  const finishRow=()=>{row.push(cell);row.sourceLine=rowStart;rows.push(row);row=[];cell="";afterQuote=false;};
  for(let i=0;i<text.length;i++){const c=text[i];
    if(c==="\n")line++;
    if(quoted){if(c==='"'){if(text[i+1]==='"'){cell+='"';i++;}else{quoted=false;afterQuote=true;}}else cell+=c;}
    /* Cycle 37 (911): cell se pehle walay space ke baad quote bhi
       quoted cell hai, caption comma par nahi toot-ta */
    else if(c==='"'&&cell.trim()===""){cell="";quoted=true;}
    else if(afterQuote&&(c===" "||(c==="\t"&&delim!=="\t"))){/* band quote ke baad walay space caption nahi hain */}
    else if(c===delim){row.push(cell);cell="";afterQuote=false;}
    else if(c==="\n"){finishRow();rowStart=line;}
    /* Cycle 38 (930): "abc"x ya "abc" "def" kharab CSV hai,
       chup chaap abc x nahi banta, poora import rukta hai */
    else if(afterQuote)return null;
    else{cell+=c;afterQuote=false;}} /* Cycle 16 (436): beech wala quote caption ka hisa hai */
  if(quoted)return null; /* Cycle 37 (911): band na hua quote poori file kharab hai, aadha import nahi */
  if(cell||row.length)finishRow();
  return rows.filter(r=>r.some(c=>String(c).trim()));
}
function buildPostCsvReview(items,saved=false){
  const section=document.createElement("section");
  section.className="csv-review";
  const heading=document.createElement("h3");
  heading.textContent="Review CSV rows";
  const group=document.createElement("ol");
  group.className="csv-review-rows";
  const controls=document.createElement("div");
  controls.className="row";
  const prev=document.createElement("button"), next=document.createElement("button");
  const pageNote=document.createElement("span");
  pageNote.setAttribute("aria-live","polite");
  pageNote.className="meta-text";
  for(const button of [prev,next]){button.type="button";button.className="ghost small";}
  prev.textContent="Previous rows";next.textContent="Next rows";
  const pageSize=8;
  let page=0;
  function paint(){
    const start=page*pageSize,end=Math.min(start+pageSize,items.length);
    pageNote.textContent=(start+1)+"–"+end+" of "+items.length+" rows";
    prev.disabled=page===0;next.disabled=end>=items.length;
    group.replaceChildren(...items.slice(start,end).map(item=>{
      const row=document.createElement("li"),label=document.createElement("strong"),detail=document.createElement("span");
      label.textContent="Line "+item.line+" · "+item.result;
      detail.textContent=item.reason;
      row.append(label,detail);
      if(item.caption){
        const caption=document.createElement("p");
        caption.textContent=item.caption;
        row.append(caption);
      }
      if(saved && item.postId!=null){
        const open=document.createElement("button");
        open.type="button";
        open.className="ghost small";
        open.textContent="Open post";
        open.setAttribute("aria-label","Open post from line "+item.line);
        open.addEventListener("click",()=>editPost(item.postId,{fromCsvReview:true}));
        row.append(open);
      }
      return row;
    }));
  }
  prev.addEventListener("click",()=>{page--;paint();if(prev.disabled)next.focus();});
  next.addEventListener("click",()=>{page++;paint();if(next.disabled)prev.focus();});
  controls.append(prev,pageNote,next);
  section.append(heading,group);
  if(items.length>pageSize)section.append(controls);
  paint();
  return section;
}
const POST_CSV_MAPPING_FIELDS=[
  ["platform","Platform",true],["text","Caption",true],["account","Account"],["date","Date"],
  ["time","Time"],["timezone","Time zone"]
];
const POST_CSV_DIRECT_FIELDS=new Set(["status","comment","media","recycle","post_type","variants",
  "result_reach","result_saves","result_clicks","youtube_title","recycle_until",
  "workspace","workspace_id","workspace_name","team","team_id"]);
let postsCsvAttempt=0;
function postsCsvContext(){
  try{return JSON.stringify([currentSection,libraryRouteVisit,personalSyncScope(),localStorage.getItem("sm-backend"),
    localStorage.getItem("sm-local-owner")]);}catch{return "";}
}
async function mapPostsCsvHeaders(raw,known){
  const details=document.createElement("div"), grid=document.createElement("div"), hint=document.createElement("p"),
    error=document.createElement("p");
  grid.className="post-csv-map-fields";
  hint.className="sub";
  hint.textContent="Choose the source for each field. Recognized columns like status and first comment stay as they are. Other unmapped columns are ignored. Dates without a time zone use Asia/Karachi.";
  error.className="field-error";error.setAttribute("role","alert");error.hidden=true;
  const fields=POST_CSV_MAPPING_FIELDS.map(([key,name,required])=>{
    const label=document.createElement("label"), span=document.createElement("span"), select=document.createElement("select");
    span.className="flabel";span.textContent=name;select.setAttribute("aria-required",String(!!required));
    select.add(new Option(required?"Choose a column":"Do not import",""));
    for(let i=0;i<raw.length;i++){
      if(POST_CSV_DIRECT_FIELDS.has(known[i]))continue;
      const name=String(raw[i]).trim().slice(0,100)||"No header";
      select.add(new Option("Column "+(i+1)+": "+name,String(i)));
    }
    const match=known.indexOf(key);
    if(match>=0)select.value=String(match);
    select.addEventListener("change",()=>{error.hidden=true;});
    label.append(span,select);grid.append(label);
    return {key,name,select,required};
  });
  details.append(hint,grid,error);
  let mapped=null;
  const accept=await askConfirm("Match columns in this Posts CSV",{details,safeDefault:true,okLabel:"Review drafts",
    beforeAccept(){
      const used=new Set(),result=known.map(key=>POST_CSV_DIRECT_FIELDS.has(key)?key:"");
      for(const {key,name,select,required} of fields){
        const position=select.value;
        if((required&&!position)||(position&&used.has(position))){
          error.textContent=position?"Use a different column for "+name+".":"Choose a column for "+name+".";
          error.hidden=false;select.focus();return false;
        }
        if(position){used.add(position);result[Number(position)]=key;}
      }
      mapped=result;return true;
    }});
  return accept?mapped:null;
}
function importCSV(input,kind){
  const file=input.files[0];input.value="";if(!file)return;
  const outcome=kind==="posts"?document.getElementById("post-csv-review"):null;
  const attempt=outcome?++postsCsvAttempt:0,context=outcome?postsCsvContext():"";
  const customCurrent=()=>context&&currentSection==="library"&&context===postsCsvContext()&&attempt===postsCsvAttempt;
  const mappingChanged=()=>toast("The Library or browser account changed. Choose the file again. No posts were added.");
  if(outcome){outcome.hidden=true;outcome.replaceChildren();}
  if(file.size>10485760)return toast("Choose a file under 10 MB.");
  file.text().then(async t=>{
    const rows=parseCSV(t);
    if(!rows)return toast("The CSV has invalid quotes. Fix the file and try again. Nothing was imported."); /* Cycle 38 (930) */ /* Cycle 37 (911) */
    if(rows.length<2)return toast("The CSV contains no rows after the header.");
    const headAliases38={caption:"text",post_text:"text",content:"text",message:"text",platform_name:"platform",channel:"platform",network:"platform",account_handle:"account",account_name:"account",handle:"account",username:"account",first_comment:"comment",media_link:"media",media_url:"media",image_url:"media",video_url:"media",image:"media",photo_url:"media",posttype:"post_type",type:"post_type",time_zone:"timezone",tz:"timezone",from:"from_account",sender_account:"from_account",website:"website_issue",issue:"website_issue",next:"next_action",reach:"result_reach",saves:"result_saves",clicks:"result_clicks",scheduled_date:"date",schedule_date:"date",publish_date:"date",post_date:"date",scheduled_time:"time",publish_time:"time",brand_name:"brand",company:"brand",dm_date:"date",sent_date:"date",caption_text:"text",post_caption:"text",social_platform:"platform",social_network:"platform",account_username:"account",profile_handle:"account",brand_handle:"brand",scheduled_at:"date",publish_at:"date"}; /* Cycle 40 (970) */ /* Cycle 39 (952): doosray tools walay header bhi chaltay hain */
    let head=rows[0].map(h=>{const k=String(h).trim().toLowerCase().replace(/[\s-]+/g,"_");return Object.hasOwn(headAliases38,k)?headAliases38[k]:k;}); /* Cycle 38 (928): Post Type / First comment walay header bhi chaltay hain */
    /* Cycle 25 (664): duplicate header par pehla column chup chaap
       jeet jata tha, doosra data ghayab ho jata tha */
    const dupHead=head.filter((h,i)=>h&&head.indexOf(h)!==i);
    if(dupHead.length)return toast("Duplicate CSV header: "+dupHead[0]+". Keep one of each header and import again.");
    const required=kind==="posts"?["platform","text"]:["brand"];
    const absent=required.filter(h=>!head.includes(h)),mapped=kind==="posts"&&absent.length>0;
    if(mapped){
      if(!customCurrent())return mappingChanged();
      if(head.length>80)return toast("For custom mapping, choose a CSV with 80 columns or fewer.");
      head=await mapPostsCsvHeaders(rows[0],head);
      if(!customCurrent())return mappingChanged();
      if(!head)return toast("Column mapping canceled. No posts were added.");
    }else if(absent.length)return toast("Missing CSV column"+(absent.length===1?": ":"s: ")+absent.join(", ")+". Nothing was imported.");
    /* Cycle 26 (683): export par formula rok ke liye laga
       apostrophe wapis import par caption ka hisa nahi banta */
    /* Cycle 34 (854): " '=x" aur "'=x" export par do apostrophe
       walay bantay hain, wapis import par sirf guard wala utarta hai */
    const unGuard=v=>(/^'\s*[=+\-@|]/.test(v)||/^''\s*[=+\-@|]/.test(v) /* Cycle 36 (893) */
      ||/^'\s+'[=+\-@|]/.test(v)||/^'[\t\r]/.test(v))?v.slice(1):v;
    const get=(r,name)=>{const i=head.indexOf(name);
      return unGuard(i>=0?String(r[i]||"").trim():"");};
    /* Cycle 29 (745): caption/comment/note ke kinare walay spaces
       asal hain, trim nahi hotay; formula wala ' utar jata hai. */
    const getRaw=(r,name)=>{const i=head.indexOf(name);
      return unGuard(i>=0?String(r[i]||""):"");};
    let added=0,skipped=0,duplicates=0,prevented=0,teamRows=0;
    if(kind==="posts"){
      const baseline=JSON.stringify(posts),personal=posts.filter(p=>!p.workspace_id),stage=[],firstOrder=nextOrder();
      const storedBaseline=localStorage.getItem("sm-posts"),rowReview=[];
      if(!csvQueueMatches(storedBaseline,{allowLegacy:true}))
        return toast("The queue changed. Reload and choose the CSV again to review a fresh import.");
      const issue=(row,result,reason)=>rowReview.push({line:row.sourceLine,result,reason});
      function publishReview(saved=false){
        outcome.hidden=false;outcome.replaceChildren(buildPostCsvReview(rowReview,saved));
        if(currentSection==="library"){
          const tools=outcome.closest("details");
          if(tools)tools.open=true;
          const heading=outcome.querySelector("h3");
          heading.tabIndex=-1;heading.focus();
        }
      }
      const postCsvKey=(platform,text,date,account,time,zone,title)=>{
        const instant=postDueMs({date,time,timezone:zone});
        const schedule=Number.isFinite(instant)?["instant",instant]:["wall",date,time,zone];
        return JSON.stringify([connKey(platform,account),text,schedule,title||""]);
      };
      const seenCsv=new Set(personal.map(x=>postCsvKey(x.platform,x.text,x.date||"",x.account,x.time||"",x.timezone||"Asia/Karachi",x.youtube_title))); /* Cycle 30 (756) */
      const availableAccounts=new Map();
      const accountAvailable=(platform,account)=>{
        if(!availableAccounts.has(platform))
          availableAccounts.set(platform,new Set(composerAvailableAccounts(platform).map(h=>connKey(platform,h))));
        return availableAccounts.get(platform).has(connKey(platform,account));
      };
      let missingAccounts=0,unavailableAccounts=0,scheduleChecks=0;
      rows.slice(1).forEach(r=>{
        const invalid=reason=>{skipped++;issue(r,"Not imported",reason);};
        if(r.length>head.length){invalid("This row has more fields than the header. Quote captions containing commas.");return;} /* Cycle 25 (664): extra column wala data chup chaap nahi urta */
        const text=getRaw(r,"text"),plat=resolvePlatform(get(r,"platform")); /* Cycle 29 (745) */
        if(["workspace","workspace_id","workspace_name","team","team_id"].some(field=>{const v=get(r,field);return v&&v!=="0";})){teamRows++;issue(r,"Not imported","Team rows cannot be imported into Personal.");return;}
        /* Cycle 31 (777): na-dikhne wala caption/comment/account aur
           5,000 se zyada post import nahi hotay, sync nahi girta */
        if(posts.length+stage.length>=5000){invalid("The workspace has reached the 5,000-post import limit.");return;}
        if(!text.trim()||!hasVisible(text)||!plat){invalid("Add a visible caption and choose a supported platform.");return;}
        if(getRaw(r,"comment").trim()&&!hasVisible(getRaw(r,"comment"))){invalid("The first comment contains no visible text.");return;}
        if(invisibleHandle(get(r,"account"))){invalid("Remove invisible characters from the account.");return;}
        // Cycle 14 (389): duplicate, scheduled in the future posted, kharab
        // date/media chup chaap theek nahi hotay, line skip hoti hai
        const csvDate39=get(r,"date")?(normDate39(get(r,"date"))||normDate39(get(r,"date").split(/[ T]/)[0])):""; /* Cycle 39 (937) + Cycle 40 (970): scheduled_at */
        if(get(r,"date")&&!csvDate39){invalid("Use a valid date, such as 2027-01-18.");return;} /* Cycle 39 (937) */
        if(get(r,"media")&&(!safeUrl(get(r,"media"))||safeUrl(get(r,"media")).length>500)){invalid("Use a valid media link of 500 characters or fewer.");return;} /* Cycle 22 (573) + Cycle 28 (725) */
        /* Cycle 15 (411): ghalat status/time/recycle/qism/timezone
           chup chaap theek nahi hotay, line skip hoti hai */
        const csvStatus38=get(r,"status")?normEnum38(get(r,"status"),Object.keys(STATUS_LABEL),""):"draft";if(get(r,"status")&&!csvStatus38){invalid("Use Draft, Review, Ready or Posted in the status column. All accepted rows import as Draft.");return;} /* Cycle 38 (928) */ /* Cycle 25 (654) */
        const embeddedTime=get(r,"date").match(/^\d{4}-\d{2}-\d{2}[ T](.*)$/i)?.[1]||"";
        // Do not reinterpret a UTC or offset timestamp as the workspace's wall clock.
        if(/[zZ]$|[+-]\d{2}:?\d{2}$/.test(embeddedTime)){invalid("Put the local date and time in separate columns and specify the time zone, for example UTC.");return;}
        const csvTime38=get(r,"time")?normTime(get(r,"time")):normTime(embeddedTime);
        if((get(r,"time")||embeddedTime)&&!csvTime38){invalid("Enter a valid time, such as 14:30.");return;} /* Cycle 38 (922) + Cycle 40 (970) */
        /* Cycle 23 (623): recycle saaf number ho, account grapheme par */
        const csvRecycle38=normRecycle39(get(r,"recycle"));if(get(r,"recycle")&&!/^(0|7|14|30)(\s*days?)?$|^every\s+(7|14|30)\s+days?$|^(none|off|never|no|weekly|fortnightly|monthly|every week|1 week|2 weeks|every month|1 month)$/i /* Cycle 40 (965) */.test(get(r,"recycle").trim())){invalid("Use 0, 7, 14 or 30 days for recycling.");return;} /* Cycle 38 (928) + Cycle 39 (945) */
        if(charCount(normHandle40(get(r,"account")))>120||linkLikeAccount(normHandle40(get(r,"account")))||badHandleShape(normHandle40(get(r,"account")))||/^@+$/.test(normHandle40(get(r,"account")))){invalid("Use a valid account handle of 120 characters or fewer.");return;} /* Cycle 40 (957) */ /* Cycle 20 (535) + Cycle 26 (672) + Cycle 28 (724) */
        const csvType38=get(r,"post_type")?normEnum38(get(r,"post_type"),["post","reel","story","carousel","video","text"],""):"post";if(get(r,"post_type")&&!csvType38){invalid("Choose a supported post type, such as post, reel or carousel.");return;} /* Cycle 38 (928) */
        const repeatEnd=getRaw(r,"recycle_until");
        if(invalidRepeatLimit({recycle:csvRecycle38,recycle_until:repeatEnd})){invalid("Use a repeat interval and an ISO date for recycle_until.");return;}
        const csvTitle=getRaw(r,"youtube_title"),titleIssue=youtubeTitleIssue(csvTitle);
        if(titleIssue){invalid(titleIssue);return;}
        if(csvTitle&&!youtubeTitleApplies(plat,csvType38)){invalid("Use youtube_title only for a YouTube Long video or Reel / Short.");return;}
        const csvTz38=get(r,"timezone")?normTz38(get(r,"timezone")):"Asia/Karachi";
        if(get(r,"timezone")&&!["asia/karachi","asia/dubai","europe/london","america/new_york","america/los_angeles","utc","pkt","karachi","dubai","london","nyc","new_york","los_angeles","la","gmt","utc+5","utc+05:00","gmt+5","pakistan_time","utc+4","utc+04:00","utc+0"] /* Cycle 39 (941) */.includes(get(r,"timezone").trim().toLowerCase().replace(/\s*\/\s*/g,"/").replace(/[\s-]+/g,"_"))){invalid("Choose a supported time zone, such as UTC or Europe/London.");return;} /* Cycle 38 (920/928) */
        let csvVariants={};
        if(get(r,"variants")){try{csvVariants=JSON.parse(get(r,"variants"));}catch(e){invalid("Check the variants column: it must contain valid JSON.");return;}
          if(csvVariants&&typeof csvVariants==="object"&&!Array.isArray(csvVariants)){
            const nv38={};let dup38=false;
            for(const [rk,rv] of Object.entries(csvVariants)){const ck=resolvePlatform(rk);if(!ck||Object.hasOwn(nv38,ck)){dup38=true;break;}nv38[ck]=rv;}
            csvVariants=dup38?null:nv38; /* Cycle 38 (921) */}
          if(!csvVariants||typeof csvVariants!=="object"||Array.isArray(csvVariants)
            ||Object.entries(csvVariants).some(([k,v])=>!Object.hasOwn(LIMITS,k)||typeof v!=="string"||hasBadChars(v)||captionLength(k,v)>LIMITS[k]||(v.trim()&&!hasVisible(v)))){invalid("Fix the variant platform or caption. Each variant needs a supported platform and caption within its limit.");return;} /* Cycle 31 (777) */ /* Cycle 25 (654) + Cycle 28 (724) */} /* Cycle 20 (535): anjaan platform variant nahi */
        const csvNum=n=>{const v=_num(get(r,n));return get(r,n)&&Number.isFinite(v)&&v>=0&&Number.isInteger(v)&&v<=1000000000000?v:(get(r,n)?-1:0);}; /* Cycle 39 (946): 1,000 / 12.5k */
        if(csvNum("result_reach")<0||csvNum("result_saves")<0||csvNum("result_clicks")<0){invalid("Use non-negative whole numbers in the result columns.");return;}
        if(hasBadChars(text)||hasBadChars(getRaw(r,"comment"))||charCount(text)>70000||charCount(getRaw(r,"comment"))>5000){invalid("Check the caption and comment for unsupported characters or excess length.");return;}
        const csvAccount=normHandle40(get(r,"account"))||"";
        const csvKey=postCsvKey(plat,text,csvDate39,csvAccount,csvTime38,csvTz38,csvTitle);
        if(seenCsv.has(csvKey)){duplicates++;issue(r,"Duplicate","The same destination, caption, title and time are already in the queue or this file.");return;}
        const unavailable=!!csvAccount&&!accountAvailable(plat,csvAccount);
        if(!csvAccount)missingAccounts++;
        if(unavailable)unavailableAccounts++;
        const clockIssue=csvDate39?clockProblem({date:csvDate39,time:csvTime38,timezone:csvTz38}):"";
        if(clockIssue)scheduleChecks++;
        issue(r,"Draft",[
          plat+(csvAccount?" · "+csvAccount:" · No account"),
          csvDate39?csvDate39+" "+(csvTime38||"09:00 (default)")+" · "+csvTz38:"No date",
          csvTitle?"YouTube title: "+csvTitle:"",repeatEnd?"Repeat through "+repeatEnd:"",clockIssue?"Time needs review: "+clockIssue:"",
          unavailable?"Account unavailable on "+plat+". Add it in Accounts or choose another in Compose before marking Ready.":""
        ].filter(Boolean).join(" · "));
        rowReview[rowReview.length-1].caption=Array.from(text.slice(0,245)).slice(0,120).join("")+(text.length>120?"…":"");
        const p={id:uid(),order:Math.min(100000000,firstOrder+stage.length),platform:plat,account:csvAccount, /* Cycle 40 (957) */
          date:csvDate39,time:csvTime38, /* Cycle 39 (937) */
          status:"draft",text:text, /* Cycle 38 (922/928) */
          comment:getRaw(r,"comment"),media:safeUrl(get(r,"media")), /* Cycle 29 (745) */
          recycle:csvRecycle38,...(repeatEnd?{recycle_until:repeatEnd}:{}),post_type:csvType38,...(csvTitle?{youtube_title:csvTitle}:{}),
          timezone:csvTz38, /* Cycle 38 (920/928) */
          result_reach:csvNum("result_reach"),result_saves:csvNum("result_saves"),result_clicks:csvNum("result_clicks"),
          workspace_id:null,workspace_name:"",server_id:null,history:[{at:karachiDate(),what:"Imported as draft"+(csvStatus38!=="draft"?" (CSV status: "+STATUS_LABEL[csvStatus38]+")":"")}],variants:csvVariants}; /* Cycle 15 (411) */
        seenCsv.add(csvKey); /* Cycle 24 (650): only stage a duplicate key after admitting a valid row. */
        rowReview[rowReview.length-1].postId=p.id;
        stage.push(p);});
      if(stage.length){
        const title="Import "+plural(stage.length,"personal draft","personal drafts")+"? Account, date and caption should be reviewed. Nothing will be sent or marked Posted."
          +(missingAccounts?" "+plural(missingAccounts,"record has","records have")+" no account.":"")
          +(unavailableAccounts?" "+plural(unavailableAccounts,"record has an unavailable account","records have unavailable accounts")+".":"")
          +(scheduleChecks?" "+plural(scheduleChecks,"schedule needs","schedules need")+" review.":"")
          +(skipped||duplicates||teamRows?" "+plural(skipped+duplicates+teamRows,"row is","rows are")+" excluded (invalid, duplicate or Team).":"");
        const accepted=await askConfirm(title,{safeDefault:true,okLabel:"Import drafts",details:buildPostCsvReview(rowReview)});
        if(mapped&&!customCurrent())return mappingChanged();
        if(!accepted){publishReview();return toast("Import canceled. No posts were added.");}
        if(JSON.stringify(posts)!==baseline||localStorage.getItem("sm-posts")!==storedBaseline){
          publishReview();return toast("The queue changed. Reload and choose the CSV again to review a fresh import.");
        }
        const next=[...posts,...stage];if(!store.set("sm-posts",next))return;
        posts=next;added=stage.length;renderPosts();renderDash();
      }
      publishReview(added>0);
    }else{
      const snap=JSON.parse(JSON.stringify(outreach)),csvBlocks=[];
      const knownBrands=new Set(outreach.map(o=>outreachKey(o.brand)));
      rows.slice(1).forEach(r=>{
        if(r.length>head.length){skipped++;return;} /* Cycle 25 (664): extra column wala data chup chaap nahi urta */
        const brand=normBrand(get(r,"brand"));
        const block=brand&&["yes","true","1"].includes(get(r,"do_not_contact").toLowerCase());
        if(block)csvBlocks.push({brand});
        if(["yes","true","1"].includes(get(r,"block_only").toLowerCase())){
          if(!block)skipped++;return;
        }
        if(outreach.length>=5000){skipped++;return;} /* Cycle 31 (777) */
        if(!brand){skipped++;return;}
        if(knownBrands.has(outreachKey(brand))){duplicates++;return;} /* Cycle 27 (705) */
        const csvOutDate39=get(r,"date")?normDate39(get(r,"date")):"";if(get(r,"date")&&(!csvOutDate39||csvOutDate39>karachiDate())){skipped++;return;} /* Cycle 14 (389) + Cycle 39 (937) */
        const csvOutStatus38=get(r,"status")?normEnum38(get(r,"status"),OUT_ORDER,""):"sent";if(get(r,"status")&&!csvOutStatus38){skipped++;return;} /* Cycle 38 (928) */ /* Cycle 15 (411) */
        if(charCount(brand)>120||(brand.startsWith("@")&&badHandleShape(brand))||charCount(get(r,"from_account"))>60||linkLikeAccount(get(r,"from_account"))||badHandleShape(get(r,"from_account"))||/^@+$/.test(get(r,"from_account"))||invisibleHandle(get(r,"from_account"))||hasBadChars(getRaw(r,"website_issue")) /* Cycle 31 (777) */||hasBadChars(getRaw(r,"note"))||hasBadChars(getRaw(r,"reply"))||hasBadChars(getRaw(r,"next_action"))||charCount(getRaw(r,"website_issue"))>1000 /* Cycle 28 (724) + Cycle 29 (745) */
          ||charCount(getRaw(r,"note"))>1000||charCount(getRaw(r,"reply"))>1000
          ||charCount(getRaw(r,"next_action"))>500){skipped++;return;} /* Cycle 22 (579) */
        const date=csvOutDate39||karachiDate(); /* Cycle 22 (579) + Cycle 39 (937) */
        const status=csvOutStatus38; /* Cycle 38 (928) */
        /* Cycle 29 (744): status tareekhein wapis atay hain, ghalat
           tartib/mustaqbil wali line skip hoti hai. */
        let csvDates={sent:date};
        if(get(r,"status_dates")){try{csvDates=JSON.parse(get(r,"status_dates"));}catch(e){skipped++;return;}
          if(csvDates&&typeof csvDates==="object"&&!Array.isArray(csvDates)){
            const nd38={};let dupD38=false;
            for(const [rk,rv] of Object.entries(csvDates)){const ck=String(rk).trim().toLowerCase().replace(/[\s_-]+/g,"");if(Object.hasOwn(nd38,ck)){dupD38=true;break;}nd38[ck]=normDate39(rv)||rv;} /* Cycle 39 (937/939) */
            csvDates=dupD38?null:nd38; /* Cycle 38 (928) */}
          if(!csvDates||typeof csvDates!=="object"||Array.isArray(csvDates)
            ||Object.entries(csvDates).some(([k,v])=>!OUT_ORDER.includes(k)||!validDate(v)||v>karachiDate())
            ||(csvDates.sent&&csvDates.sent!==date)){skipped++;return;}
          let prev="";for(const k of OUT_ORDER){if(csvDates[k]){if(csvDates[k]<prev){skipped++;return;}prev=csvDates[k];}}
          if(!csvDates.sent)csvDates.sent=date;}
        if(get(r,"status_date")){const csvSd39=normDate39(get(r,"status_date"));if(!csvSd39||csvSd39>karachiDate()
          ||csvSd39<date||(csvDates[status]&&csvDates[status]!==csvSd39)){skipped++;return;}
          csvDates[status]=csvSd39;} /* Cycle 39 (937) */
        if(!csvDates[status])csvDates[status]=date;
        let previous="";for(const step of OUT_ORDER){if(csvDates[step]&&csvDates[step]<previous){skipped++;return;}if(csvDates[step])previous=csvDates[step];}
        knownBrands.add(outreachKey(brand));
        outreach.push({id:uid(),brand:brand,from:get(r,"from_account")||"" /* Cycle 31 (776) */,date:date,
          status:status,statusDate:csvDates[status],statusDates:csvDates,
          website_issue:getRaw(r,"website_issue"),note:getRaw(r,"note"),
          reply:getRaw(r,"reply"),next_action:getRaw(r,"next_action")});
        added++;});
      if(csvBlocks.length){
        const already=new Set(allOutreachBlocks().map(o=>outreachKey(o.brand)));
        const next=cleanOutreachBlocks([...outreachBlocks,...csvBlocks]);
        prevented=next.filter(o=>!already.has(outreachKey(o.brand))).length;
        if(!store.set(OUTREACH_BLOCK_KEY,next)){outreach=snap;return toast("Could not save the do-not-contact records. No brand history was imported.");}
        outreachBlocks=next;
      }
      if(added&&!store.set("sm-outreach",outreach)){outreach=snap;
        if(prevented)toast("No histories imported. "+plural(prevented,"do-not-contact entry was","do-not-contact entries were")+" saved.");
        return;
      }
      renderOutreach();renderDash();
    }
    toast(added+" added"+(kind==="posts"?" as personal drafts":(" · "+plural(prevented,"new do-not-contact entry","new do-not-contact entries")))
      +(skipped?" · "+plural(skipped,"invalid row","invalid rows")+" skipped":"")
      +(duplicates?" · "+plural(duplicates,"duplicate","duplicates")+" skipped":"")
      +(teamRows?" · "+plural(teamRows,"Team row","Team rows")+" not imported":""));
  }).catch(()=>toast("Could not read the CSV. Check the file and try again."));
}
async function enableNotifications(btn){
  const state=document.getElementById("notify-state");
  if(!("Notification" in window)){if(state)state.textContent="This browser does not support notifications.";return;}
  const perm=await Notification.requestPermission();
  if(state)state.textContent=perm==="granted"?"Notifications are on. Due follow-ups will appear here.":"Notification permission was not granted.";
  if(perm==="granted")checkNotifications(true);
}
function checkNotifications(force){
  if(!("Notification" in window)||Notification.permission!=="granted")return;
  const due=dueCount();
  const expiring=connections.filter(c=>c.expiry_state==="expiring_soon"||c.status==="reconnect_needed").length;
  let last="";try{last=localStorage.getItem("sm-notify-day")||""}catch(e){}
  if(!force&&last===karachiDate())return; /* Cycle 24 (646) */
  if(due||expiring){
    new Notification("OmniSocial",{body:(due?due+" follow-ups are due. ":"")+(expiring?expiring+" accounts need reconnecting.":"")});
    try{localStorage.setItem("sm-notify-day",karachiDate())}catch(e){} /* Cycle 24 (646) */
  }
}
function renderLibrary(){
  const q=searchFold(((document.getElementById("lib-search")||{}).value||"").trim()); /* Cycle 26 (682) */
  const saved=renderLibrarySavedItems(q),links=renderMediaLinks(q);
  let shown=saved.visible+links.visible;
  const omitted=saved.omitted+links.omitted;
  document.querySelectorAll("#tags .clickrow:not([data-library-saved]), #prompts .clickrow:not([data-library-saved])").forEach(el=>{
    const hit=!q||searchFold(el.textContent) /* Cycle 32 (811) */.includes(q) /* Cycle 26 (682) */;
    el.hidden=!hit;if(hit)shown++;
  });
  document.querySelectorAll("#bio-list .item, #lib-media-assets .media-lib-card").forEach(el=>{ /* Cycle 15 (420) */
    const hit=!q||searchFold(el.textContent) /* Cycle 32 (811) */.includes(q) /* Cycle 26 (682) */;
    el.hidden=!hit;if(hit)shown++;
  });
  setCount("lib-count",omitted
    ?"Showing "+shown+" of "+(shown+omitted)+(q?" matching items.":" items.")+" Search by name or text to narrow the list."
    :q?plural(shown,"matching item","matching items"):"");
}
function assistantTeamQueueReady(team){
  return Boolean(backend.token&&team&&team===workspaceId&&
    ["owner","admin","editor"].includes(workspaceRole(team))&&!needsWorkspaceSetup("queue"));
}
async function openAssistantTeamDraft(receipt){
  const {workspace,id}=receipt||{};
  if(currentSection!=="assistant"||!serverId(id)||!assistantTeamQueueReady(workspace))return;
  const epoch=authEpoch,scope=personalSyncScope();
  await mergeTeamPosts();
  if(epoch!==authEpoch||scope!==personalSyncScope()||currentSection!=="assistant"||!assistantTeamQueueReady(workspace))return;
  const draft=posts.find(p=>p.server_id===id&&p.workspace_id===workspace);
  openSection("queue");
  if(currentSection!=="queue"||!document.getElementById("s-queue").classList.contains("active"))return;
  clearQueueFilters(false);
  document.getElementById("q-workspace").value=String(workspace);
  document.getElementById("q-filter").value=draft&&draft.status!=="draft"?draft.status:"draft";
  document.getElementById("q-sort").value="new";
  renderPosts();
  const row=draft&&document.querySelector('#posts [data-post-id="'+numId(draft.id)+'"]');
  if(row){row.tabIndex=-1;row.focus();}
  else toast("Draft saved on the server. Refresh Queue if it isn't listed.");
}
async function useAssistantCaption(caption, workspace){
  const requested=Number(workspace)||null;
  if(!backend.token||requested!==(Number(workspaceId)||null)||editId||
     (requested&&!["owner","admin","editor"].includes(workspaceRole(requested)))||
     (Number(document.getElementById("p-workspace").value)||null)!==requested){
    toast("Open a new Compose draft in this same workspace before using the reply.");
    return;
  }
  return useTemplate({dataset:{t:caption}},{assistant:true});
}
async function useTemplate(el,{assistant=false}={}){
  const label=assistant?"Reply text":"Template";
  const t=document.getElementById("p-text"),caption=el.dataset.t;
  if(!hasVisible(caption))return;
  const before=t.value,source=currentSection;
  const scope=()=>JSON.stringify([authEpoch,personalSyncScope(),workspaceId,
    document.getElementById("p-workspace").value,document.getElementById("p-platform").value,
    document.getElementById("p-account").value,editId,libraryRouteVisit]);
  const target=scope(),draftRaw=()=>{
    try{return [true,readPersonalDraftRaw()];}catch{return [false,null];}
  };
  const personal=!editId&&!document.getElementById("p-workspace").value;
  const stored=personal?draftRaw():null;
  let action=true;
  if(before.trim()&&before!==caption){
    if(askResolve)return;
    const append=document.createElement("button");
    append.type="button";append.className="ghost";append.textContent="Append to caption";
    append.addEventListener("click",()=>askDone("append"));
    action=await askConfirm((assistant?"Use this reply after your caption":"Use this template after your caption")+", or replace the caption? Platform captions and the first comment will not change.",
      {safeDefault:true,details:append,okLabel:"Replace caption"});
    if(!action)return;
  }
  if(currentSection!==source||target!==scope()||before!==t.value)
    return toast("The draft changed. Open the "+(assistant?"reply":"template")+" again to continue.");
  const latest=personal?draftRaw():null;
  if(personal&&(personalDraftConflict||!stored[0]||!latest[0]||latest[1]!==stored[1]||stored[1]!==personalDraftBase))
    return toast("The saved draft changed or is unavailable. Review it in Compose before retrying.");
  const next=action==="append"?before+"\n\n"+caption:caption;
  if(charCount(next)>70000)return toast("The caption would exceed 70,000 characters. Shorten it before adding the template.");
  if(!document.getElementById("s-composer").classList.contains("active"))openSection("composer");
  if(!document.getElementById("s-composer").classList.contains("active"))return;
  t.value=next;t.dispatchEvent(new Event("input"));
  if(!editId&&(document.getElementById("p-workspace").value?workspaceDraftFault:(draftSaveFault||personalDraftConflict))){
    t.value=before;updateCount();renderPreview();paintDraftState();t.focus();
    return toast(label+" not saved. The previous caption is unchanged.");
  }
  updateCount();renderPreview();t.focus();
  toast(editId?"Template added to this edit. Save changes to update the queued post.":
    action==="append"?label+" appended to the main caption.":label+" added to the main caption.");
}
renderCustomItems();renderMediaLinks();
document.getElementById("week").innerHTML=WEEK.map(([d,t])=>
 `<div class="item"><div class="main week-row">
  <span class="week-day">${esc(d)}</span>
  <span class="desc">${esc(t)}</span></div></div>`).join("");
const draftEl=document.getElementById("p-text");
try{personalDraftBase=readPersonalDraftRaw();const dv2=JSON.parse(personalDraftBase||"null");
  if(dv2?.workspace){localStorage.removeItem(PERSONAL_DRAFT_KEY);localStorage.removeItem("sm-composer-draft");personalDraftBase=null;}
  else if(dv2&&typeof dv2==="object"){window.__pendingDraft=dv2;draftSavedAt=Number(dv2.savedAt)||0;}
  else{const saved=localStorage.getItem("sm-composer-draft");
    if(saved&&!draftEl.value)draftEl.value=saved;}}catch(e){}
try{
  const attempt=JSON.parse(sessionStorage.getItem(PERSONAL_CONFLICT_KEY)||"null");
  if(attempt&&!attempt.workspace){
    personalDraftConflict=true;
    window.__pendingDraft=attempt;
  }
}catch{}
function paintDraftState(){
  const el=document.getElementById("draft-state"),discard=document.getElementById("discard-draft");
  if(!el)return;
  const d=collectComposerDraft(),hasDraft=draftHasContent(d);
  if(currentSection==="dashboard")paintOverviewCompose(d);
  const conflict=personalDraftConflict&&!editId&&!d.workspace;
  document.getElementById("draft-conflict").hidden=!conflict;
  if(discard)discard.hidden=!!editId||!hasDraft||conflict;
  if(conflict){
    el.textContent="The saved Personal draft changed in another tab. This tab has not replaced it.";
    return;
  }
  if(editId){el.textContent="Editing a queued post. Select Save changes to update it.";return;}
  if(d.workspace&&hasDraft){el.textContent=workspaceDraftFault
    ?"Workspace draft was not saved. Keep this tab open or save it to the workspace."
    :"Workspace draft stays in this tab. Save it to the workspace before closing or signing out.";return;}
  if(draftSaveFault){
    el.textContent="Draft changes could not be saved. Keep this tab open, copy your work, and retry when browser storage is available.";
    return;
  }
  // The media field reports original availability separately from the caption draft.
  // Only the app's legacy file picker (without the media module) is tab-only.
  const mediaNote=d.mediaDropped
    ?(draftMediaRestorePending?" Checking the saved attachment…":" A local file was not restored. Attach it again.")
    :/^data:/.test(d.media)&&!window.OmniComposerMedia
      ?" The attached file stays in this tab only. Add it again after reloading.":"";
  el.textContent=hasDraft?(draftSavedAt
    ?"Draft saved at "+new Date(draftSavedAt).toLocaleTimeString("en",{hour:"numeric",minute:"2-digit"})+"."
    :"Draft restored from this device.")+mediaNote:"";
}
["p-text","p-media","cr-main-alt-text","p-comment","p-date","p-time","p-variant-x","p-variant-li","p-variant-li-page","p-recycle-until"]
  .forEach(id=>document.getElementById(id)?.addEventListener("input",()=>{
    if(id==="p-media"){
      localMediaName="";mediaRevision++;
      if(!draftMediaNeedsReattach&&!document.getElementById(id).value.trim())clearComposerPrimaryAlt();
    }
    saveComposerDraft();
  }));
window.addEventListener("beforeunload",e=>{
  const draft=collectComposerDraft();
  if(!composerEditChanged()&&!personalDraftConflict&&!draftSaveFault&&!/^data:/.test(draft.media)&&!/^data:/.test(preEditDraft?.media||"")&&!(draft.workspace&&draftHasContent(draft)))return;
  e.preventDefault();e.returnValue=true;
});
document.getElementById("p-workspace").addEventListener("change",switchComposerDraftScope);
["p-platform","p-account","p-status","p-type","p-tz","p-assignee","p-recycle"]
  .forEach(id=>document.getElementById(id).addEventListener("change",saveComposerDraft));
paintDraftState();
document.addEventListener("DOMContentLoaded",()=>{
  if(window.OmniComposerMedia?.draftReady)return;
  draftMediaRestorePending=false;
  paintDraftState();
  paintComposerMedia(document.getElementById("p-media").value);
},{once:true});
document.getElementById("bulk-text").addEventListener("input",updateBulkCount);
updateBulkCount();
function onEnter(id,fn,modifierOnly=false){const el=document.getElementById(id);if(!el)return;
  /* Scan fix: Enter dabaye rakhne par key repeat se wahi kaam
     baar baar nahi chalta (double invite/workspace nahi banta) */
  el.addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.repeat&&(!modifierOnly||((e.ctrlKey||e.metaKey)&&!e.isComposing))){e.preventDefault();fn();}});}
onEnter("o-brand",addOutreach);
onEnter("a-followers",addStat);onEnter("a-reach",addStat);
onEnter("a-engagement",addStat);onEnter("a-posts",addStat);
(function fillAnalyticsPlatforms(){const opts=PLATFORM_DEFS.map(d=>`<option>${esc(d.name)}</option>`).join("");const a=document.getElementById("a-platform");if(a)a.innerHTML=opts;const f=document.getElementById("a-filter");if(f)f.innerHTML='<option value="">All platforms</option>'+opts;})();
document.getElementById("a-filter").addEventListener("change",()=>{analyticsPlatform="";renderStats();});
document.getElementById("a-scope").addEventListener("change",event=>{
  const value=event.target.value;
  if(value===PICK_ANALYTICS_ACCOUNTS){chooseAnalyticsAccounts(event.target);return;}
  if(value===ACTIVE_ANALYTICS_SET)return;
  analyticsAccountSet=new Map();
  analyticsPlatform=value;renderStats();
});
{
  const custom=document.createElement("button");
  custom.id="an-custom-dates";custom.type="button";custom.className="chipbtn";custom.textContent="Custom dates";
  custom.setAttribute("aria-haspopup","dialog");
  custom.setAttribute("aria-pressed","false");
  custom.addEventListener("click",()=>chooseAnalyticsDates(custom));
  document.querySelector("#s-analytics .an-range").append(custom);
}
const recordMetricsLink=document.querySelector('#s-analytics a[data-in-page="record-metrics-title"]');
recordMetricsLink.addEventListener("click",()=>{
  const selected=analyticsPlatform&&stats.find(row=>reportKey(row)===analyticsPlatform);
  prepareStatEntry(selected?.platform||document.getElementById("a-filter").value,selected?selected.account||"":undefined);
});
document.getElementById("overview-metrics").addEventListener("click",()=>{
  const startRecording=!stats.length&&!needsWorkspaceSetup("analytics");
  openSection("analytics",{scroll:!startRecording});
  if(startRecording)recordMetricsLink.click();
  else document.getElementById("main").focus({preventScroll:true});
});
document.getElementById("a-platform").addEventListener("change",()=>renderAnalyticsAccountSelect(false));
document.getElementById("in-platform").addEventListener("change",()=>renderInboxAccountSelect(false));
renderAnalyticsAccountSelect(false);renderInboxAccountSelect(false);
onEnter("bio-name",addBio);onEnter("bio-url",addBio);
onEnter("be-url",()=>backendAuth("login"));
onEnter("be-email",()=>backendAuth("login"));
onEnter("be-pass",()=>backendAuth("login"));
/* Scan fix: baqi add/invite walay khaanon mein bhi Enter wahi
   kaam karta hai jo saath wala button karta hai. Pehle in mein
   Enter dabane se kuch hota hi nahi tha. */
onEnter("o-issue",addOutreach);
onEnter("in-sender",addInbox);onEnter("in-message",addInbox,true);
onEnter("team-new-ws",()=>createWorkspace());
onEnter("team-email",()=>inviteMember());
{const empForm=document.getElementById("emp-form");if(empForm)empForm.addEventListener("submit",e=>{e.preventDefault();addEmployee();});}
onEnter("team-accept-ws",()=>acceptInvite());
onEnter("team-accept-token",()=>acceptInvite());
onEnter("custom-name",addCustomItem);
onEnter("media-name",addMediaLink);onEnter("media-url",addMediaLink);
onEnter("slot-times",()=>document.getElementById("slot-save").click());
const themeBtn=document.getElementById("theme-toggle");
function paintTheme(){const light=document.documentElement.dataset.theme==="light";
  themeBtn.textContent=light?"Switch to dark theme":"Switch to light theme";themeBtn.setAttribute("aria-pressed",String(!light));
  const meta=document.querySelector('meta[name="theme-color"]');
  if(meta)meta.setAttribute("content",light?"#ffffff":"#141415");
  // Issue 6: favicon (theme-aware SVG) aur manifest bhi theme ke saath badaltay hain
  const fav=document.getElementById("favicon");
  if(fav&&fav.getAttribute("href")!=="favicon.svg")fav.setAttribute("href","favicon.svg");
  const man=document.getElementById("manifest-link");
  if(man)man.href=light?"manifest-light.webmanifest":"manifest.webmanifest";}
themeBtn.addEventListener("click",()=>{const next=document.documentElement.dataset.theme==="light"?"dark":"light";
  document.documentElement.dataset.theme=next;paintTheme();
  try{if(storageRecoveryPending)throw new Error();saveOmniTheme(next);recordBackupBaseline("sm-theme",localStorage.getItem("sm-theme"));}
  catch{toast("Theme changed for this tab only. Browser storage did not save the preference.");}});
paintTheme();
if(window.top===window&&!document.documentElement.hasAttribute("data-native")&&"serviceWorker" in navigator&&location.protocol.startsWith("http")){
  navigator.serviceWorker.register("sw.js").then(reg=>{
    reg.addEventListener("updatefound",()=>{const nw=reg.installing;if(!nw)return;
      nw.addEventListener("statechange",()=>{
        if(nw.state==="installed"&&navigator.serviceWorker.controller)
          toast("An update is available. Refresh this page.",()=>location.reload(),"Refresh");});});
  }).catch(()=>{});
}

// ---- Backend mode (optional): URL + login ho to API se sync, warna localStorage ----
// Issue 48: kaam chaltay hue button band, do click se do request nahi
async function withBusy(btn,fn){
  if(btn){if(btn.disabled)return;btn.disabled=true;btn.setAttribute("aria-busy","true");}
  try{return await fn();}
  finally{if(btn){btn.disabled=false;btn.removeAttribute("aria-busy");}}
}
function beStatus(msg){const el=document.getElementById("be-status");if(el)el.textContent=msg;}
const LOCAL_MODULE_COUNT_KEYS=["sm-contacts","sm-competitors","sm-sites","sm-campaigns","sm-ai-dm","sm-wa-local-threads","sm-wa-saved-replies","sm-media-library","sm-ideas"];
function localModuleDataCount(){
  let total=0;
  for(const key of LOCAL_MODULE_COUNT_KEYS){
    try{
      const raw=localStorage.getItem(key);
      if(raw===null||raw==="")continue;
      const parsed=JSON.parse(raw);
      if(Array.isArray(parsed))total+=parsed.length;
      else if(parsed&&typeof parsed==="object")total+=Object.keys(parsed).length?1:0;
    }catch(e){}
  }
  return total;
}
function localDataTotal(){
  return posts.filter(p=>!p.workspace_id).length+outreach.length+stats.length
    +bio.length+inbox.length+customItems.length+mediaLinks.length+personalSyncAccounts().length
    +localModuleDataCount();
}
async function purgeLocalMediaStorage(){
  try{
    if(typeof window.OmniComposerMedia?.purgeLocalMedia==="function"){
      await window.OmniComposerMedia.purgeLocalMedia();
      return;
    }
  }catch(e){}
  const jobs=[];
  if(typeof indexedDB!=="undefined"){
    jobs.push(new Promise(resolve=>{
      const timer=setTimeout(resolve,1500);
      const done=()=>{clearTimeout(timer);resolve();};
      try{
        const req=indexedDB.deleteDatabase("omnisocial-media-v1");
        req.onsuccess=done;req.onerror=done;req.onblocked=done;
      }catch(e){done();}
    }));
  }
  if(typeof navigator!=="undefined"&&navigator.storage&&typeof navigator.storage.getDirectory==="function"){
    jobs.push((async()=>{
      try{
        const root=await navigator.storage.getDirectory();
        if(root&&typeof root.removeEntry==="function")await root.removeEntry("omnisocial-media",{recursive:true});
      }catch(e){}
    })());
  }
  await Promise.allSettled(jobs);
}
function localOwnerScope(){
  try{return localStorage.getItem("sm-local-owner")||""}catch(e){return "";}
}
function setLocalOwner(){
  try{localStorage.setItem("sm-local-owner",(backend.url||"")+"|"+(backend.email||""))}catch(e){}
}
function paintSyncBanner(hide){
  const box=document.getElementById("sync-banner");if(!box)return;
  const scope=(backend.url||"")+"|"+(backend.email||"");
  const owner=localOwnerScope(),total=localDataTotal();
  const needsReview=!!backend.token&&total>0&&owner!==scope;
  box.hidden=!!hide||!needsReview;
  if(box.hidden)return;
  const txt=document.getElementById("sync-banner-text");
  const prevEmail=owner?owner.split("|").slice(1).join("|"):"";
  txt.textContent=owner
    ?"This browser contains "+total+" local items for "+(prevEmail||"another account")+
      ". Upload is paused until you confirm ownership. Export a local backup before replacing these items with Download server data."
    :"This browser contains "+total+" local items whose owner is unknown. Export a local backup and review the server copy before syncing.";
  paintSyncRecovery(true);
}
async function clearLocalForNewUser(){
  if(!backend.token)return;
  const scope=personalSyncScope(),total=localDataTotal(),owner=localOwnerScope();
  if(!(await askConfirm("Clear the existing local data ("+total+" items)? You will stay signed in. Export a backup first if you need one. The page will reload.",{safeDefault:true})))return;
  if(scope!==personalSyncScope()||owner!==localOwnerScope()||total!==localDataTotal())
    return toast("The account or local data changed. Review it before clearing anything.");
  const keep=new Set(["sm-backend","sm-backend-host","sm-theme","sm-theme-version","sm-tz"]);
  Object.keys(localStorage).filter(k=>k.startsWith("sm-")&&!keep.has(k))
    .forEach(k=>localStorage.removeItem(k));
  await purgeLocalMediaStorage();
  setLocalOwner();
  toast("Local data cleared. Reloading the page.");
  setTimeout(()=>location.reload(),700);
}
async function claimLocalData(){
  if(!backend.token)return;
  const scope=personalSyncScope(),total=localDataTotal(),owner=localOwnerScope();
  if(!(await askConfirm("Confirm that the "+total+" local items belong to "+backend.email+"? This does not upload or replace anything.",{safeDefault:true})))return;
  if(scope!==personalSyncScope()||owner!==localOwnerScope()||total!==localDataTotal())
    return toast("The account or local data changed. Review it before assigning ownership.");
  setLocalOwner();
  if(localOwnerScope()!==backend.url+"|"+backend.email)
    return toast("This browser could not save ownership. No data was uploaded.");
  paintSyncBanner();
  toast("Local ownership saved. Nothing was uploaded.");
}
function setSync(state,msg){
  const dot=document.getElementById("sync-dot"),txt=document.getElementById("sync-text");
  if(dot)dot.className="syncdot"+(state==="on"?" on":state==="busy"?" busy":state==="err"?" err":"");
  if(txt)txt.textContent=msg;
  const line=document.getElementById("sync-line");
  if(line)line.hidden=!msg;
}
function syncIdle(){
  document.getElementById("s-settings").dataset.signedIn=String(!!backend.token);
  const signinBtn=document.getElementById("be-signin-btn"),pushBtn=document.getElementById("be-push-btn");
  if(signinBtn)signinBtn.className=backend.token?"ghost":"btn";
  if(pushBtn)pushBtn.className=backend.token?"btn":"ghost";
  if(backend.token&&backend.url)setSync("on","Backend connected: "+(backend.email||"")+". Download the latest data from Settings.");
  else setSync("","");
}
function syncDone(what){
  const t=new Date().toLocaleTimeString("en",{hour:"numeric",minute:"2-digit"});
  setSync("on",what+" at "+t);
}
function beSave(){return store.set("sm-backend",backend);}
let authEpoch=0;
document.getElementById("be-url").addEventListener("input",paintInviteRegistration);
function clearWorkspaceSession(){
  forgetAccountsReturnSession();
  window.OmniSites?.resetSelection?.();
  document.getElementById("support-desk")?.close();
  document.getElementById("team-video-preview")?.close();
  window.OmniYouTubeComments?.reset();
  closeInviteCopyRecovery();
  window.OmniHostedCarousel?.leave();
  window.OmniWhatsAppInbox?.leave();
  authEpoch++;clearWorkspaceDraftStorage();
  const composer=collectComposerDraft(),editingTeam=editId&&posts.some(p=>p.id===editId&&p.workspace_id);
  const personalStash=preEditDraft&&!preEditDraft.workspace?preEditDraft:store.get("sm-composer-draft-v2",null);
  Object.keys(loadSeq).forEach(key=>loadSeq[key]++);
  heldDeliveryPosts.clear();reviewableDeliveryAttempts.clear();channelHolds.clear();resetClientReviewView();window._lastPublish="";
  connections=[];myRole="";workspaceId=null;teamMembers=[];workspaces=[];auditLog=[];teamOwnerInfo=null;teamInviteRoster=null;
  window.OmniChannelConnect?.onAnalyticsContextChanged?.();
  workspaceAssignees=[];assigneeRosterToken="";sessionUserId=null;
  posts=posts.filter(p=>!p.workspace_id&&!p.workspace_name);
  void window.OmniAutomationsUI?.loadCustomers();
  try{
    localStorage.removeItem("sm-workspace-id");
    const older=JSON.parse(localStorage.getItem("sm-composer-draft-v2")||"null");
    if(older?.workspace){localStorage.removeItem("sm-composer-draft-v2");localStorage.removeItem("sm-composer-draft");}
  }catch{}
  if(editingTeam||composer.workspace){
    resetEditUI();restoreStashOrClear(personalStash&&!personalStash.workspace?personalStash:null);
  }else if(preEditDraft?.workspace)preEditDraft=null;
  for(const id of ["publish-queue","share-links-list","team-invite-out","team-audit"])document.getElementById(id)?.replaceChildren();
  for(const id of ["cmd","copy-dialog","share-created"])if(document.getElementById(id)?.open)document.getElementById(id).close();
  document.getElementById("cmd-list")?.replaceChildren();
  const copy=document.getElementById("copy-preview");if(copy)copy.value="";
  document.getElementById("share-created")?.remove();
  cmdCache=null;cmdItems=[];renderConnect();renderTeam();renderComposerWorkspace();
  renderPosts();renderCal();renderDash();renderMediaLinks();renderNavCounts();paintDraftState();
  if(currentSection==="whatsapp")window.OmniWhatsAppInbox?.enter();
  window.OmniCopilotUI?.resetConversationContext?.();
  window.OmniAssistant?.enter();
}
window.addEventListener("storage",event=>{
  if(event.key!=="sm-backend"||!backend.token)return;
  let change=null;try{change=JSON.parse(event.newValue||"null");}catch{}
  if(change?.token===backend.token&&change?.email===backend.email&&change?.url===backend.url)return;
  clearOutgoingInvites(inviteScope());
  backend.token="";clearWorkspaceSession();syncIdle();paintSyncBanner(true);
  beStatus("The session changed in another tab. Sign in again to view workspace content.");
});
function setBackendUrlFromInput(){
  /* Cycle 39 (949): omnisocial.onrender.com, localhost:3000 aur
     aakhir mein /api wala address bhi asal backend address hai */
  let next=document.getElementById("be-url").value.trim().replace(/\/+$/,"");
  if(next&&!/^[a-z][a-z0-9+.-]*:\/\//i.test(next)){
    next=(/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?([/?#]|$)/i.test(next)?"http://":"https://")+next;
  }
  next=next.replace(/\/api$/i,"").replace(/\/+$/,"");
  /* Scan fix: page ki CSP mein IPv6 literal ([::1]) likha hi nahi
     ja sakta, is liye http://[::1] par har fetch browser rok deta
     tha aur wajah "server tak nahi pahuncha" ati thi. Wahi machine
     127.0.0.1 se chalti hai, address waisa hi badal kar dikh jata
     hai. https://[::1] CSP ke https: rule se chalta hai, wo rehta
     hai. */
  next=next.replace(/^http:\/\/\[::1\]/i,"http://127.0.0.1");
  const beEl39=document.getElementById("be-url");if(beEl39&&beEl39.value.trim()!==next)beEl39.value=next;
  const prev=(backend.url||"").trim().replace(/\/+$/,"");
  if(next!==prev&&backend.token){
    clearOutgoingInvites(inviteScope());
    // Cycle 9 (251) + Cycle 12 (330): address badla ya khali kiya,
    // dono sooraton mein purana token is server raha.
    // Pehle khali karke naya address likhne par token bach jata tha
    // aur naye server ko chala jata tha.
    backend.token="";clearWorkspaceSession();
    try{localStorage.removeItem("sm-sync-hashes");localStorage.removeItem("sm-backend-host");}catch(e){}
  }
  backend.url=next;
}
function localizeServerError(rawMessage,code,status){
  const msg=String(rawMessage||"").trim();
  if(!msg)return status?"Server response: "+status:"Request failed.";
  const exact={
    "Login lazmi hai":"Please sign in first.",
    "Email ya password ghalat hai":"Incorrect email or password.",
    "Sahi email likho":"Enter a valid email address.",
    "Email lazmi hai":"Email is required.",
    "Password kam az kam 8 harf ka ho":"Password must be at least 8 characters.",
    "Purana aur naya password lazmi hai":"Current and new password are required.",
    "Purana password ghalat hai":"Current password is incorrect.",
    "Is workspace mein ye karne ki ijazat nahi hai":"You do not have permission to perform this action in this workspace.",
    "Workspace nahi mila ya access nahi":"Workspace not found or access denied.",
    "Workspace nahi mila":"Workspace not found.",
    "Post nahi mili":"Post not found.",
    "Connection nahi mila":"Account connection not found.",
    "Member nahi mila":"Team member not found.",
    "Invite nahi mila":"Invitation not found.",
    "Invite expire ho chuka hai":"This invitation has expired.",
    "Token aur naya password lazmi hai":"Reset token and new password are required.",
    "Token ghalat ya expire ho gaya":"This token is invalid or has expired.",
    "Account pehle se bana hua hai":"An account with this email already exists.",
    "Naye account band hain":"New account registration is currently closed on this server.",
    "Bohat zyada koshishein, thori dair baad dobara koshish karo":"Too many attempts. Wait a moment and try again.",
    "Post dobara publish line mein lag gayi":"Post queued for another publishing attempt."
  };
  if(Object.hasOwn(exact,msg))return exact[msg];
  const patterns=[
    [/^(?:Handle|Account) sirf username likho/i,"Enter only the account username or handle (no links, ?, #, or /)."],
    [/^Refresh nahi hua/i,"Token refresh is not supported for this connection mode. Reconnect the account instead."],
    [/^Ye post pehle hi publish/i,"This post has already been published."],
    [/^Ye post abhi publish line mein/i,"This post is already queued for publishing."],
    [/^Ye post \d+ din purani/i,"This post is more than 7 days overdue. Update its schedule before retrying."],
    [/^Copy-paste wali post/i,"This post requires manual publishing. Copy the caption or connect the account first."],
    [/^Ready post ke liye tareekh lazmi/i,"Set a valid date and time before marking a post Ready."],
    [/^Akhri owner/i,"Assign another owner before leaving or deleting this workspace."],
    [/^Editor .* ready nahi/i,"Editors can submit posts for review; an admin or owner must mark them Ready."],
    [/^Viewer .* sirf dekh/i,"Viewers have read-only access to this workspace."],
    [/^Duplicate account/i,"This social account already exists."]
  ];
  for(const [re,en] of patterns){if(re.test(msg))return en;}
  if(code==="CHANNEL_HOLD")return "Publishing is paused or this slot was missed. Check Connections or reschedule in Edit.";
  return msg;
}
async function beFetch(path,opts,responseType="json"){
  const url=(backend.url||"").trim().replace(/\/$/,"");
  if(!url)throw new Error("Enter the server URL first.");
  let parsed;try{parsed=new URL(url)}catch(e){throw new Error("Enter a valid HTTPS server URL.")}
  if(parsed.protocol==="http:"&&parsed.hostname==="[::1]")throw new Error("Use 127.0.0.1 instead of [::1] for a local server."); /* Scan fix */
  if((parsed.protocol!=="https:"&&!["localhost","127.0.0.1","[::1]"].includes(parsed.hostname)) /* Cycle 31 (785) */||parsed.username||parsed.password||parsed.search||parsed.hash)throw new Error("Use an HTTPS URL without a password or query parameters."); /* Cycle 12 (330) */
  const quietRead=opts?.quietRead===true&&(!opts.method||opts.method==="GET");
  if(!quietRead)setSync("busy","Contacting the server…");
  const ctrl=new AbortController();const timer=setTimeout(()=>ctrl.abort(),30000);
  // Cycle 9 (251): login/register/reset/verify par purana token nahi
  // jata. Backend address badal kar login karo to puranay server ka
  // token naye server ko leak ho jata tha.
  const noAuth=["/api/auth/login","/api/auth/register","/api/auth/forgot-password",
    "/api/auth/reset-password","/api/auth/verify-email"].includes(path);
  const extraHeaders=(opts&&opts.headers)||{},requestToken=backend.token;
  let res,data;try{
    res=await fetch(url+path,Object.assign({},opts||{},{signal:ctrl.signal,headers:{"Content-Type":"application/json",...(backend.token&&!noAuth?{Authorization:"Bearer "+backend.token}:{}),...extraHeaders}}));
    if(res.ok&&responseType==="blob"&&opts?.blobLimit){
      if(!res.body||Number(res.headers.get("Content-Length"))>opts.blobLimit)throw new RangeError("File size changed");
      const reader=res.body.getReader(),parts=[];let length=0;
      while(true){
        const {done,value}=await reader.read();if(done)break;
        length+=value.byteLength;
        if(length>opts.blobLimit){void reader.cancel();throw new RangeError("File size changed");}
        parts.push(value);
      }
      data=new Blob(parts,{type:res.headers.get("Content-Type")||""});
    }else data=res.ok&&responseType==="blob"?await res.blob():await res.json().catch(()=>({}));
  }
  catch(e){if(e instanceof RangeError&&opts?.blobLimit)throw new Error("The stored file size changed. Reopen the draft and try again.");
    if(!quietRead)setSync("err","The server is unreachable. Local data is safe.");
    throw new Error(e.name==="AbortError"?"The server did not respond within 30 seconds. Try again.":"The server is unreachable. Check the URL and your internet connection.")}
  finally{clearTimeout(timer)}
  const currentUrl=(backend.url||"").trim().replace(/\/$/,"");
  if(!noAuth&&path!=="/api/auth/logout"&&(requestToken!==backend.token||url!==currentUrl))
    throw new Error("The server session changed. Try again after signing in.");
  if(!res.ok){
    if(res.status===401&&requestToken&&requestToken===backend.token&&url===currentUrl&&!noAuth){
      clearOutgoingInvites(inviteScope());backend.token="";clearWorkspaceSession();beSave();
      try{localStorage.setItem("sm-sync-hashes",JSON.stringify({scope:backend.url+"|"+(backend.email||""),map:{},version:null /* Cycle 11 (298): yahan d tha hi nahi, puranay hash saaf nahi hotay thay */}))}catch(e){}
      setSync("err","Your server session expired. Sign in again in Settings.");
      beStatus("Your session expired. Sign in again. Local data is safe.");
      renderConnect();renderTeam();renderComposerWorkspace();
      throw Object.assign(new Error("Your session expired. Sign in again."),{status:401,analyticsSessionExpired:true});
    }
    if(!quietRead)setSync("err","The server rejected the request. See Settings for details.");throw Object.assign(new Error(localizeServerError(data.error,data.code,res.status)),{status:res.status,code:data.code,rawError:data.error});
  }
  return data;
}
/* Cycle 21 (557): reset/verify token aur forgot email bhi usi
   server ko jati hai jis ki tasdeeq login par hoti hai */
async function confirmBackendHost(what){
  let host="";try{host=new URL(backend.url).host}catch(e){toast("Enter a valid HTTPS server URL.");return false;}
  let confirmed="";try{confirmed=localStorage.getItem("sm-backend-host")||""}catch(e){}
  if(confirmed===host)return true;
  if(!(await askConfirm(what+" will be sent to this server:\n"+host+"\n\nIs this a server you set up and trust? Cancel if you do not recognize this address.")))return false;
  try{localStorage.setItem("sm-backend-host",host)}catch(e){}
  return true;
}
async function backendAuth(mode,btn){return withBusy(btn,()=>backendAuthInner(mode));}
async function backendAuthInner(mode){
  setBackendUrlFromInput();
  const email=document.getElementById("be-email").value.trim().toLowerCase(); /* Cycle 21 (568) */
  const inviteAtSubmit=incomingInvite,authAtSubmit=authEpoch,serverAtSubmit=inviteServer(backend.url);
  const pass=document.getElementById("be-pass").value;
  if(!backend.url||!email||!pass)return toast("Enter the server URL, email and password.");
  if(!(await confirmBackendHost("Your email and password")))return; /* Cycle 21 (557) */
  try{
    const epoch=authEpoch,server=backend.url;
    const data=await beFetch("/api/auth/"+mode,{method:"POST",body:JSON.stringify({email,password:pass})});
    if(epoch!==authEpoch||server!==backend.url)return;
    if(email!==backend.email)clearOutgoingInvites(inviteScope());
    clearWorkspaceSession();
    backend.email=email;heldDeliveryPosts.clear();channelHolds.clear();backend.token=data.token;sessionUserId=serverId(data.user?.id)||null;const beSaved=store.set("sm-backend",backend);document.getElementById("be-pass").value="";syncIdle();syncDone("Backend connected");
    if(!beSaved)toast("Signed in, but this browser could not save the session. You will need to sign in again after refreshing.");
    beStatus("Signed in: "+backend.email+" ("+backend.url+"). Use Download server data to get the latest saved version.");
    {const scope=backend.url+"|"+backend.email,owner=localOwnerScope();
     if(localDataTotal()===0||owner===scope)setLocalOwner();}
    paintSyncBanner();
    connections=[];myRole="";workspaceId=null;teamMembers=[];workspaces=[];auditLog=[];connected={};store.set("sm-connected",connected); /* Cycle 14 (387): puranay account ke nishaan naye par nahi */
    try{localStorage.setItem("sm-sync-hashes",JSON.stringify({scope:backend.url+"|"+(backend.email||""),map:{},version:null}))}catch(e){}
    if(currentSection==="settings"&&!incomingInvite)restoreIncomingInvite();
    if(currentSection==="settings"&&incomingInvite&&incomingInvite.until>Date.now()
        &&(!incomingInvite.server||incomingInvite.server===inviteServer(backend.url))){
      openSection("team");
      restoreIncomingInvite();
      loadConnections();
    }else if(currentSection==="settings"&&entryTarget()){
      const target=entryTarget();
      if(["whatsapp","inbox","comments"].includes(target)){
        openSection(target,{mode:"replace"});
        loadConnections();
      }else openSection("connect",{mode:"replace",setupFor:target});
    }else loadConnections();
    if(currentSection!=="team")loadTeam();
    refreshOutreachBlocks();
    toast(mode==="register"?"Account created and signed in.":"Signed in.");
  }catch(e){
    if(authAtSubmit!==authEpoch||serverAtSubmit!==inviteServer(backend.url))return;
    const closed=mode==="register"&&e.code==="registration_closed"&&inviteAtSubmit&&
      inviteAtSubmit===incomingInvite&&incomingInvite.server===serverAtSubmit;
    if(closed){
      incomingInvite.registrationClosed=true;
      try{sessionStorage.setItem(INVITE_LANDING_KEY,JSON.stringify(incomingInvite));}catch(e){}
      document.getElementById("be-pass").value="";
      paintIncomingInvite();
    }
    const hint=closed?"Account creation is closed on this server. Your invitation is still saved in this tab.":e.message;
    beStatus("Request failed: "+hint);toast(hint);
  }
}
async function backendLogout(opts){
  const force=!!(opts&&opts.force),skipRemote=!!(opts&&opts.skipRemote),silent=!!(opts&&opts.silent);
  const composer=collectComposerDraft();
  if(!force&&!editId&&composer.workspace&&draftHasContent(composer)&&
    !(await askConfirm("Sign out and discard this unsaved workspace draft? Choose Cancel to save it to the workspace first.",{safeDefault:true})))return;
  clearOutgoingInvites(inviteScope());
  const remote=!skipRemote&&backend.token&&backend.url?beFetch("/api/auth/logout",{method:"POST",body:"{}"}).then(()=>true,()=>false):Promise.resolve(true);
  backend.token="";clearWorkspaceSession();
  const signedOutRemembered=beSave();
  if(!signedOutRemembered)try{localStorage.removeItem("sm-backend");}catch{}
  connected={};store.set("sm-connected",connected); /* Cycle 14 (387) */
  try{localStorage.removeItem("sm-sync-hashes")}catch{}
  syncIdle();renderConnect();renderTeam();paintSyncBanner(true);
  beStatus(silent?"Server account removed. Personal records remain on this device.":"Signed out. Team content was cleared from this browser view. Personal records remain on this device.");
  if(!silent)toast("Signed out.");
  if(!(await remote)&&!backend.token){
    beStatus("Signed out of this browser view. The server did not confirm that other sessions ended.");
    if(!signedOutRemembered)toast("The browser could not save sign-out. Close this tab and sign in again before using workspace data.");
  }
}
async function changePassword(btn){
  if(!backend.token)return toast("Sign in to the server first.");
  const cur=await askPrompt("Enter your current password.","","password");if(cur===null)return;
  const next=await askPrompt("Enter a new password of at least eight characters.","","password");if(next===null)return;
  if(charCount(next)<8||charCount(next)>128||!next.trim())return toast("Use 8–128 characters for the new password. Spaces alone are not allowed."); /* Cycle 22 (585) + Cycle 25 (665) */
  return withBusy(btn,async()=>{
    try{const d=await beFetch("/api/auth/change-password",{method:"POST",
      body:JSON.stringify({current_password:cur,new_password:next})});
      forgetAccountsReturnSession();backend.token=d.token;beSave();beStatus("Password changed. Other devices were signed out.");
      toast("Password changed.");}
    catch(e){beStatus("Request failed: "+e.message);toast(e.message);}
  });
}
async function forgotPassword(btn){
  setBackendUrlFromInput();
  const email=document.getElementById("be-email").value.trim().toLowerCase(); /* Cycle 21 (568) */
  if(!backend.url||!email)return toast("Enter the server URL and email to request a reset token.");
  if(!(await confirmBackendHost("Your recovery email")))return; /* Cycle 21 (557) */
  return withBusy(btn,async()=>{
    try{
      const d=await beFetch("/api/auth/forgot-password",{method:"POST",
        body:JSON.stringify({email})});
      beStatus("If that account exists, follow the configured recovery channel. Then select Reset password with token.");
      toast("If the account exists, a reset token was requested.");
    }catch(e){
      const msg=e.status===503?"Password recovery is not configured on this server. No reset message was sent. Contact your server administrator.":e.message;
      beStatus(msg);toast(msg);
    }
  });
}
async function resetWithToken(btn){
  setBackendUrlFromInput();
  if(!backend.url)return toast("Enter the server URL first.");
  const token=await askPrompt("Enter the reset token you received.");
  if(token===null||!token.trim())return;
  const next=await askPrompt("Enter a new password of at least eight characters.","","password");
  if(next===null)return;
  if(charCount(next)<8||charCount(next)>128||!next.trim())return toast("Use 8–128 characters for the new password. Spaces alone are not allowed."); /* Cycle 22 (585) + Cycle 25 (665) */
  if(!(await confirmBackendHost("Reset token and new password")))return; /* Cycle 21 (557) */
  return withBusy(btn,async()=>{
    try{
      const d=await beFetch("/api/auth/reset-password",{method:"POST",
        body:JSON.stringify({token:token.trim(),new_password:next})});
      beStatus(d.message);toast("Password changed. You can now sign in.");
    }catch(e){
      const msg=e.status===400?"This reset token is invalid or has expired. Request a new token.":e.message;
      beStatus(msg);toast(msg);
    }
  });
}
async function verifyEmailFlow(btn){
  setBackendUrlFromInput();
  if(!backend.url)return toast("Enter the server URL first.");
  const token=await askPrompt("Enter the verification token from your email. If you are signed in, leave it blank to request another.");
  if(token===null)return;
  if(token.trim()&&!(await confirmBackendHost("Verify token")))return; /* Cycle 21 (557) */
  return withBusy(btn,async()=>{
    try{
      if(token.trim()){
        await beFetch("/api/auth/verify-email",{method:"POST",
          body:JSON.stringify({token:token.trim()})});
        beStatus("Email verified.");toast("Email verified.");
      }else{
        if(!backend.token)return toast("Sign in before requesting a verification token.");
        const d=await beFetch("/api/auth/resend-verify",{method:"POST",body:"{}"});
        beStatus(d.message||"Verification token requested.");
        toast(d.email_verified?"This email is already verified.":"Verification token requested.");
      }
    }catch(e){beStatus("Request failed: "+e.message);toast(e.message);}
  });
}
const personalSyncHash=async txt=>{
      try{
        const buf=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(txt));
        return [...new Uint8Array(buf)].map(b=>b.toString(16).padStart(2,"0")).join("");
      }catch(e){let h=5381;for(let i=0;i<txt.length;i++)h=((h<<5)+h+txt.charCodeAt(i))>>>0;return "djb2-"+txt.length+"-"+h;}
    };

function personalSyncAccounts(){
  const seen=new Map();
  PLATFORMS.forEach((account,i)=>{
    const platform=basePlatform(account.name),note=notes[i]||"";
    // Legacy starter examples are not personal data unless the user made a note or linked the channel.
    if(!note.trim()&&(isPlaceholderHandle(account.user)||isUnconnectedStarterAccount(account)))return;
    const key=connKey(platform,account.user);
    const row={platform,handle:account.user,note,connected:isConnectedAccount(platform,account.user)};
    if(!seen.has(key))seen.set(key,row);
    else if(!seen.get(key).note&&row.note)seen.get(key).note=row.note;
  });
  return [...seen.values()];
}
function prepareServerAccounts(rows,retainLocalLabels){
  if(rows.length>100)throw new Error("The server has more than 100 social accounts. No browser data was replaced.");
  const previous=new Map(retainLocalLabels?PLATFORMS.map(a=>[connKey(basePlatform(a.name),a.user),a]):[]);
  const list=[],serverNotes={},serverMarks={},seen=new Set();
  for(const row of rows){
    const platform=resolvePlatform(row?.platform),handle=typeof row?.handle==="string"?row.handle.trim():"";
    if(!platform||!window.validHandle29?.(handle)||seen.has(connKey(platform,handle)))
      throw new Error("The server sent an invalid or duplicate social account. No browser data was replaced.");
    const key=connKey(platform,handle),local=previous.get(key);
    seen.add(key);
    list.push({
      name:local?.name||platform+" — "+sliceChars(handle.replace(/^@+/,""),42),
      user:handle,url:local?.url||"",color:local?.color||PLATFORM_DEFS.find(def=>def.name===platform)?.color||"#888",
    });
    serverNotes[list.length-1]=_str(row.note,500);
    if(row.connected===true||row.connected===1)serverMarks[key]=true;
  }
  connections.forEach(c=>{serverMarks[connKey(c.platform,c.handle)]=c.status==="connected";});
  return {list,serverNotes,serverMarks:sanitizeConnected(serverMarks)}; /* Cycle 29 (746) */
}
function personalSyncChunks(titleSchema=0,repeatSchema=0){
    const personalPosts=posts.filter(p=>!p.workspace_id);
    return {
      posts:personalPosts.map(p=>{const row=Object.assign({},p,{sort_order:Math.min(100000000,Math.max(0,Math.round(+p.order||0))), /* Cycle 36 (881) */
        /* Cycle 15 (405): local photo server par nahi jati, us
           ki wajah se poora posts sync nahi girta. Photo yahin rehti hai. */
        media:/^data:/.test(p.media||"")?"":(p.media||""),
        history:JSON.stringify(p.history||[]),variants:JSON.stringify(p.variants||{}),
        ...(p.platform_meta&&Object.keys(p.platform_meta).length?{platform_meta:JSON.stringify(p.platform_meta)}:{}),
        ...(Array.isArray(p.thread_items)&&p.thread_items.length?{thread_items:p.thread_items}:{}),
        ...(p.alt_texts?{alt_texts:p.alt_texts}:{}),
        ...(p.post_group_id?{post_group_id:p.post_group_id}:{}),
        ...(p.signature_id?{signature_id:p.signature_id}:{}),
        ...(p.customer_id?{customer_id:p.customer_id}:{}),
        ...(p.repeat_every_days?{repeat_every_days:p.repeat_every_days}:{}),
        ...(p.thread_delay_minutes?{thread_delay_minutes:p.thread_delay_minutes}:{}),
        ...(Array.isArray(p.tag_ids)&&p.tag_ids.length?{tag_ids:p.tag_ids}:{})});
        delete row.id;delete row.order;delete row.workspace_name;delete row.media_items;
        if(titleSchema===PERSONAL_POST_TITLE_SCHEMA)row.youtube_title=p.youtube_title||null;
        else delete row.youtube_title;
        if(repeatSchema===PERSONAL_REPEAT_SCHEMA)row.recycle_until=p.recycle_until||"";
        else delete row.recycle_until;
        return row;}),
      outreach:outreach.map(o=>({brand:o.brand,from_account:o.from||"",date:o.date||"",status:o.status,
        status_date:o.statusDate||o.date||"",status_dates:o.statusDates||{},
        note:o.note||"",website_issue:o.website_issue||"",reply:o.reply||"",next_action:o.next_action||""})),
      stats:stats,
      bio:bio.map((b,i)=>({name:b.name,url:b.url,sort:i})),
      /* Cycle 13 (365): media links bhi server jatay hain (library
         note ki shakal mein), warna doosray device par ghayab thay */
      library:[...customItems.map((x,i)=>({kind:x.kind,name:x.name,content:x.content,sort:i})),
        ...mediaLinks.map((x,i)=>({kind:"media",name:x.name,content:x.url,sort:customItems.length+i}))], /* Cycle 17 (456) + Cycle 23 (621): sort had ke andar rehta hai */
      inbox:inbox.map(x=>({platform:x.platform,account:x.account||"",sender:x.sender||"",
        message:x.message,reply:x.reply||"",status:x.status,received_at:x.received_at||"",message_type:x.message_type||"unknown",reply_confirmed:!!x.reply_confirmed,
        ...(x.server_id&&x.server_scope===backend.url+"|"+backend.email?{server_id:x.server_id}:{})})),
      /* Cycle 17 (473): '@handle'/'handle' duplicate account sync nahi girata */
      accounts:personalSyncAccounts()
    };
}
let personalSyncInProgress=false;
function paintSyncRecovery(show){const box=document.getElementById("sync-recovery");if(box)box.hidden=!show;}
function personalSyncScope(){return backend.url+"|"+backend.email+"|"+backend.token;}
async function runPersonalSync(btn,work){
  if(personalSyncInProgress)return toast("Finish the current sync first.");
  personalSyncInProgress=true;
  try{return await withBusy(btn,work);}finally{personalSyncInProgress=false;}
}
function protectLocalCarouselSync(){
  const deviceVideo=posts.some(p=>localQueueVideo(p));
  if(!deviceVideo&&!posts.some(p=>!p.workspace_id&&p.media_items?.length>1))return false;
  const message=deviceVideo
    ?"Sync paused: Personal posts with device videos stay in this browser. No local posts or server data changed."
    :"Sync paused: multi-slide Personal posts stay on this device. No local posts or server data changed.";
  beStatus(message);toast(message);return true;
}
function hasLocalPostField(field){
  if(posts.some(p=>!p.workspace_id&&p[field]))return true;
  // A title may have been saved in another tab before storage listeners run.
  try{
    const saved=JSON.parse(localStorage.getItem("sm-posts")||"[]");
    return Array.isArray(saved)&&saved.some(p=>p&&!p.workspace_id&&p[field]);
  }catch{return false;}
}
const hasLocalYoutubeTitles=()=>hasLocalPostField("youtube_title");
const hasLocalRepeatLimits=()=>hasLocalPostField("recycle_until");
const TITLE_SYNC_UPGRADE="Personal posts with YouTube titles stayed in this browser. Update this backend to sync titles; other sections can still sync.";
const REPEAT_SYNC_UPGRADE="Personal posts with repeat end dates stayed in this browser. Update this backend to sync repeat limits; other sections can still sync.";
const protectedPostSyncNote=(titleSchema,repeatSchema)=>[
  !titleSchema&&hasLocalYoutubeTitles()?TITLE_SYNC_UPGRADE:"",
  !repeatSchema&&hasLocalRepeatLimits()?REPEAT_SYNC_UPGRADE:""
].filter(Boolean).join(" ");
async function backendPush(btn){return runPersonalSync(btn,backendPushInner);}
async function backendPushInner(){
  setBackendUrlFromInput(); // Cycle 11 (319): address badla ho to purana server chup chaap nahi chalta
  if(!backend.token)return toast("Sign in first.");
  if(protectLocalCarouselSync())return;
  const switched=personalSyncScope(),sessionStillCurrent=()=>switched===personalSyncScope();
  {const scope=(backend.url||"")+"|"+(backend.email||""),owner=localOwnerScope(),total=localDataTotal();
   if(total>0&&owner!==scope){
     paintSyncBanner();
     if(owner){
       document.getElementById("sync-mine-btn")?.focus();
       const message="Upload paused. The local data belongs to another account. Review the local data notice first.";
       beStatus(message);return toast(message);
     }
     if(!(await askConfirm("This browser contains "+total+" local items with no known owner."
       +" Uploading may replace data on the selected server. Download and check the server copy first if you are unsure. Upload anyway?",{safeDefault:true}))){
       return toast("Sync paused. Review the local data notice first.");}
     if(!sessionStillCurrent()||localOwnerScope()!==owner||localDataTotal()!==total)return;
     setLocalOwner();
     if(localOwnerScope()!==scope)return toast("This browser could not save ownership. No data was uploaded.");
   }}
  if(protectLocalCarouselSync())return;
  const syncDoneChunks=[];let syncCurrentChunk=""; /* Cycle 24 (633) */
  try{
    const personalPosts=posts.filter(p=>!p.workspace_id);
    const teamCount=posts.length-personalPosts.length;
    // Issue 66/128: har hisa alag request mein jata hai (bara data bhi
    // chal jata hai), aur jo hisa pichli sync se nahi badla wo dobara
    // nahi jata. Server par absent hisa purana mehfooz rehta hai.
    // Cycle 7 (227): hash server+email ke saath bandha hai. Doosray
    // account/server par login karke push karo to puranay hash ki wajah
    // se hisa skip nahi hota. Hash SHA-256 hai, chhota djb2 nahi.
    const hashScope=backend.url+"|"+(backend.email||"");
    let allHashes={};try{allHashes=JSON.parse(localStorage.getItem("sm-sync-hashes")||"{}")}catch(e){}
    let hashes=(allHashes&&allHashes.scope===hashScope&&allHashes.map)?allHashes.map:{};
    let titleSchema=0,repeatSchema=0;
    const knownVersion=allHashes?.scope===hashScope&&(allHashes.post_title_schema===PERSONAL_POST_TITLE_SCHEMA
      ||allHashes.post_repeat_schema===PERSONAL_REPEAT_SCHEMA);
    if(knownVersion||hasLocalYoutubeTitles()||hasLocalRepeatLimits()){
      try{const info=await beFetch("/api/health");
        if(info?.post_title_schema===PERSONAL_POST_TITLE_SCHEMA)titleSchema=PERSONAL_POST_TITLE_SCHEMA;
        if(info?.post_repeat_schema===PERSONAL_REPEAT_SCHEMA)repeatSchema=PERSONAL_REPEAT_SCHEMA;
      }catch{/* Do not send posts whose metadata requires a newer server. */}
      if(!sessionStillCurrent())return;
    }
    let postSyncNote=protectedPostSyncNote(titleSchema,repeatSchema),keepBrowserPosts=!!postSyncNote;
    const chunks=personalSyncChunks(titleSchema,repeatSchema);
    if(keepBrowserPosts)delete chunks.posts;
    // 100-user test: server ka sync_version yaad rakho. Doosray device ne
    // beech mein data badla ho to push 409 dega aur pehle pull karna parega,
    // doosray device ka data chup chaap nahi urega.
    let syncVersion=(allHashes&&allHashes.scope===hashScope&&Number.isInteger(allHashes.version))?allHashes.version:null;
    const saveSyncState=()=>{try{localStorage.setItem("sm-sync-hashes",JSON.stringify({scope:hashScope,map:hashes,version:syncVersion,post_title_schema:titleSchema,post_repeat_schema:repeatSchema}))}catch(e){}};
    /* Cycle 23 (621): had se bara hisa pehle hi saaf rukta hai,
       aadha sync ho kar baqi nahi girta */
    const tooBig=Object.entries(chunks).find(([,rows])=>rows.length>5000);
    if(tooBig){beStatus("Could not sync: "+tooBig[0]+" exceeds the 5,000-item limit ("+tooBig[1].length+"). Remove some items and retry. Server data is unchanged.");
      return toast("Could not sync: "+tooBig[0]+" exceeds the 5,000-item limit.");}
    const counts={};let skipped=0;
    for(const [key,rows] of Object.entries(chunks)){
      syncCurrentChunk=key; /* Cycle 24 (633) */
      const body=JSON.stringify({[key]:rows});
      const h=await personalSyncHash(body);
      if(!sessionStillCurrent())return;
      if(key==="posts"&&(hasLocalYoutubeTitles()||hasLocalRepeatLimits())){
        const note=protectedPostSyncNote(titleSchema,repeatSchema);
        if(note){keepBrowserPosts=true;postSyncNote=note;continue;}
        let current=false;
        try{current=csvQueueMatches(localStorage.getItem("sm-posts"),{allowLegacy:true})
          &&JSON.stringify(personalSyncChunks(titleSchema,repeatSchema).posts)===JSON.stringify(rows);}catch{}
        if(!current){
          keepBrowserPosts=true;postSyncNote="Personal posts were kept because the queue changed. Reload and upload the current queue.";
          continue;
        }
      }
      if(hashes[key]===h){counts[key]=rows.length;skipped++;continue;}
      const payload={...((syncVersion===null)?{}:{base_version:syncVersion}),[key]:rows,...(key==="posts"&&titleSchema?{post_title_schema:titleSchema}:{}),
        ...(key==="posts"&&repeatSchema?{post_repeat_schema:repeatSchema}:{})};
      const data=await beFetch("/api/sync",{method:"POST",body:JSON.stringify(payload)});
      if(!sessionStillCurrent())return;
      Object.assign(counts,data.counts||{});
      if(Number.isInteger(data.sync_version))syncVersion=data.sync_version;
      hashes[key]=h;
      saveSyncState();
      syncDoneChunks.push(key); /* Cycle 24 (633) */
    }
    paintSyncRecovery(false);
    if(!syncDoneChunks.length){
      const msg=keepBrowserPosts?postSyncNote:"No local changes to upload. No server records were changed.";
      setSync("on",msg);beStatus(msg);return toast(msg);
    }
    syncDone("Saved to the server");
    beStatus([
      "Saved to the server: "+plural(counts.posts||0,"personal post","personal posts")+", "+plural(counts.outreach||0,"outreach brand","outreach brands")+", "+plural(counts.bio||0,"bio link","bio links")+", "+plural(counts.library||0,"saved item","saved items")+".",
      postSyncNote,
      skipped?skipped+" unchanged sections were not uploaded again.":"",
      teamCount?plural(teamCount,"team post","team posts")+" skipped because team content already uses the server approval workflow.":"",
      personalPosts.some(p=>/^data:/.test(p.media||""))?"Local photos were not uploaded.":"",
      localModuleDataCount()?"Browser-only modules (Contacts, Sites, Campaigns, Competitors, Ideas, Media library, local WhatsApp) and theme stay in JSON backups, not server sync.":"Your theme is included in backups, not server sync."
    ].filter(Boolean).join(" ")); /* Cycle 15 (405) */
    setLocalOwner();paintSyncBanner(true);
    toast(keepBrowserPosts?"Other sections uploaded. Personal posts stayed here.":"Data uploaded.");
  }catch(e){
    if(!sessionStillCurrent())return;
    if(["post_title_schema_required","title_conflict","repeat_schema_required","repeat_conflict"].includes(e.code)){
      const note=(syncDoneChunks.length?"Earlier sections uploaded. ":"")+e.message;
      paintSyncRecovery(true);setSync("err","Personal posts were not uploaded.");beStatus(note);return toast(note);
    }
    if(e.status===409){
      const written=syncDoneChunks.length?"Part of the sync was saved ("+syncDoneChunks.join(", ")+"). ":"";
      const msg=written+"The server changed. Your local work is still here. Export a backup, then review the server copy before replacing any local data.";
      paintSyncRecovery(true);setSync("err","Sync paused: a newer server copy exists.");beStatus(msg);return toast(msg);
    }
    /* Cycle 24 (633): aadha sync save ho gaya ho to sach wahi hai,
       poora fail nahi likha jata */
    if(syncDoneChunks.length){
      const msg="Part of the sync was saved ("+syncDoneChunks.join(", ")
        +"), "+(syncCurrentChunk||"the next section")+" did not upload: "+e.message
        +". Retry to upload the remaining changes.";
      beStatus(msg);toast(msg);
    }else{beStatus("Request failed: "+e.message);toast(e.message);}
  }
}
async function backendPull(btn){return runPersonalSync(btn,backendPullInner);}
async function backendPullInner(){
  setBackendUrlFromInput();
  if(!backend.token)return toast("Sign in first.");
  if(protectLocalCarouselSync())return;
  const scope=personalSyncScope();
  try{
    const d=await beFetch("/api/sync");
    if(scope!==personalSyncScope())return;
    if(!d||typeof d!=="object"||Array.isArray(d))throw new Error("The server returned invalid data.");
    const teamPosts=posts.filter(p=>p.workspace_id),localPosts=posts.filter(p=>!p.workspace_id);
    const owner=localOwnerScope(),knownDifferentOwner=!!owner&&owner!==backend.url+"|"+backend.email;
    const titleSchema=d.post_title_schema===PERSONAL_POST_TITLE_SCHEMA?PERSONAL_POST_TITLE_SCHEMA:0;
    const repeatSchema=d.post_repeat_schema===PERSONAL_REPEAT_SCHEMA?PERSONAL_REPEAT_SCHEMA:0;
    const postSyncNote=protectedPostSyncNote(titleSchema,repeatSchema),keepBrowserPosts=!!postSyncNote;
    if(keepBrowserPosts&&knownDifferentOwner)
      throw new Error(!titleSchema&&hasLocalYoutubeTitles()
        ?"This browser has titled posts from a different sign-in. The earlier account’s data was kept."
        :"This browser has repeat limits from a different sign-in. The earlier account’s data was kept.");
    if(Array.isArray(d.posts)&&d.posts.some(p=>invalidRepeatLimit(p)||(!repeatSchema&&p?.recycle_until)))
      throw new Error("The server did not confirm valid repeat end dates. No browser data was replaced.");
    if(titleSchema&&Array.isArray(d.posts)&&d.posts.some(p=>p?.youtube_title!=null&&
        (youtubeTitleIssue(p.youtube_title)||!youtubeTitleApplies(resolvePlatform(p.platform),p.post_type))))
      throw new Error("The server returned invalid YouTube title metadata. No browser data was replaced.");
    if(knownDifferentOwner&&["posts","accounts","outreach","stats","library","bio","inbox"].some(key=>!Array.isArray(d[key])))
      throw new Error("This server did not return every personal data category. The previous account’s browser data was kept.");
    const before=JSON.stringify([snapshotAll(),PLATFORMS,owner]);
    const currentAccountRows=personalSyncAccounts();
    const restoredAccounts=Array.isArray(d.accounts)?prepareServerAccounts(d.accounts,owner===backend.url+"|"+backend.email):null;
    const mediaKey=p=>JSON.stringify([connKey(p.platform,p.account),p.date||"",p.time||"",p.timezone||"Asia/Karachi",
      p.text,p.youtube_title||"",p.comment||"",Object.entries(p.variants||{}).sort(([a],[b])=>a.localeCompare(b))]);
    const localMedia=localPosts.filter(p=>/^data:/.test(p.media||""));
    // Cycle 12 (328): server jawab mein jo hisa hai hi nahi (purana
    // backend), wo yahan ka data nahi urata. Sirf aya hua hisa badalta hai.
    const hasPosts=Array.isArray(d.posts)&&!keepBrowserPosts,hasOutreach=Array.isArray(d.outreach),
      hasStats=Array.isArray(d.stats),hasBio=Array.isArray(d.bio);
    // Cycle 9 (250): server sync personal hi hai, phir bhi team wali
    // yahan aye to duplicate nahi banti, server_id bhi saath rehta hai
    const newPersonal=sanitizePosts(_arr(d.posts).filter(x=>x&&!x.workspace_id)
      .map(x=>Object.assign({},x,{server_id:x.id})));
    const localByKey=new Map(),serverByKey=new Map();
    for(const [group,map] of [[localPosts,localByKey],[newPersonal,serverByKey]])for(const p of group){
      const key=mediaKey(p);if(!map.has(key))map.set(key,[]);map.get(key).push(p);
    }
    const savedImageRefs=rows=>rows.flatMap(p=>{const key=queueImageKey(p);return key?[[numId(p.id),key]]:[];});
    const queueOriginals=savedImageRefs(localPosts);
    const photoRefsMatch=()=>{
      try{
        const saved=JSON.parse(localStorage.getItem("sm-posts")||"[]");
        return !storageRecoveryPending&&Array.isArray(saved)&&JSON.stringify(savedImageRefs(saved))===JSON.stringify(queueOriginals);
      }catch{return false;}
    };
    const photosLeavingQueue=hasPosts?queueOriginals.length:0;
    const preservedLocalIds=new Map();let preservedMedia=0,preservedPhotoPreviews=0;
    for(const p of newPersonal){
      const key=mediaKey(p),similar=localByKey.get(key)||[];
      const matches=similar.filter(x=>x.server_id&&x.server_id===p.server_id);
      const local=matches.length===1?matches[0]:similar.length===1&&serverByKey.get(key).length===1?similar[0]:null;
      if(!local)continue;
      if(!knownDifferentOwner&&!p.media&&/^data:/.test(local.media||"")){
        p.media=local.media;preservedMedia++;
        if(localQueueImage(local))preservedPhotoPreviews++;
      }
      preservedLocalIds.set(p.id,local.id);
    }
    const uniqueIds=new Set(teamPosts.map(p=>p.id));
    const localRekeys=new Map();
    for(const p of newPersonal){
      const old=preservedLocalIds.get(p.id);
      if(old&&!uniqueIds.has(old))p.id=old;
      while(uniqueIds.has(p.id))p.id=uid();
      uniqueIds.add(p.id);if(old)localRekeys.set(old,p.id);
    }
    const newOutreach=sanitizeOutreach(_arr(d.outreach).map(o=>Object.assign({},o,{from:o.from_account||o.from||""})));
    const newStats=sanitizeStats(d.stats);
    const newBio=sanitizeBio(d.bio);
    const counts="On server: "+plural(newPersonal.length,"personal post","personal posts")+", "
      +plural(newOutreach.length,"outreach brand","outreach brands")+", "
      +plural(newStats.length,"analytics record","analytics records")+", "
      +plural(newBio.length,"bio link","bio links")
      +(restoredAccounts?", "+plural(restoredAccounts.list.length,"saved social account","saved social accounts"):"")+".\n"
      +"In this browser: "+plural(posts.filter(p=>!p.workspace_id).length,"personal post","personal posts")+", "
      +plural(outreach.length,"outreach brand","outreach brands")+", "
      +plural(stats.length,"analytics record","analytics records")+", "
      +plural(bio.length,"bio link","bio links")+", "+plural(currentAccountRows.length,"saved social account","saved social accounts")+".";
    const emptyWarn=[];
    if(hasPosts&&!newPersonal.length&&posts.some(p=>!p.workspace_id))emptyWarn.push("the server has no personal posts; local posts will be removed");
    if(hasOutreach&&!newOutreach.length&&outreach.length)emptyWarn.push("the server has no outreach records; local brands will be removed");
    if(hasBio&&!newBio.length&&bio.length)emptyWarn.push("the server has no profile links; local links will be removed");
    if(hasStats&&!newStats.length&&stats.length)emptyWarn.push("the server has no analytics; local records will be removed");
    if(restoredAccounts&&!restoredAccounts.list.length&&currentAccountRows.length)
      emptyWarn.push("the server has no saved social accounts; browser account entries will be removed");
    if(Array.isArray(d.library)&&!d.library.length&&(customItems.length||mediaLinks.length))emptyWarn.push("the server has no saved items or media links; local items will be removed");
    const newInbox=sanitizeInbox(_arr(d.inbox).map(x=>({...x,server_id:x.id,server_scope:backend.url+"|"+backend.email})));
    if(Array.isArray(d.inbox)&&!newInbox.length&&inbox.length)emptyWarn.push("the server has no inbox records; local messages will be removed");
    const missing=hasPosts?localPosts.filter(p=>!localRekeys.has(p.id)).length:0;
    const mediaLoss=hasPosts?Math.max(0,localMedia.length-preservedMedia-photosLeavingQueue+preservedPhotoPreviews):0;
    if(hasPosts&&!photoRefsMatch())
      return toast("The Personal Queue image references changed. Reload and review the server download again.");
    const otherModuleCount=knownDifferentOwner?localModuleDataCount():0;
    paintSyncRecovery(true);
    if(!(await askConfirm(counts+"\nThis replaces the local categories returned by the server. This is not a merge. The unsaved Composer draft and Team posts stay here."
      +(otherModuleCount?"\nWarning: this browser also has "+plural(otherModuleCount,"browser-only module item","browser-only module items")+" (Contacts, Sites, Campaigns, Competitors, Ideas, Media, or local WhatsApp) from the previous sign-in. Server download does not sync or clear those modules — use Clear old local data first if you do not want to keep them.":"")
      +(missing?" "+plural(missing,"local post differs or has","local posts differ or have")+" no match and will be replaced.":"")
      +(mediaLoss?" "+plural(mediaLoss,"device attachment has","device attachments have")+" no matching server post and will be removed from this browser.":"")
      +(preservedMedia-preservedPhotoPreviews?" "+plural(preservedMedia-preservedPhotoPreviews,"matching device attachment stays","matching device attachments stay")+" here.":"")
      +(photosLeavingQueue?"\n"+plural(photosLeavingQueue,"original photo reference will be removed","original photo references will be removed")+" from these Queue posts. The server and JSON backups do not carry original files. Cancel and download any originals you need from Queue before replacing posts."
        +(preservedPhotoPreviews?" "+plural(preservedPhotoPreviews,"matching photo preview stays","matching photo previews stay")+" here.":""):"")
      +(postSyncNote?"\n"+postSyncNote:"")
      +(emptyWarn.length?"\nWarning: "+emptyWarn.join("; ")+".":"")
      +"\nChoose Cancel to keep local changes or export a backup before continuing.",{safeDefault:true}))){
      beStatus("Download canceled. Local posts and the Composer draft are unchanged. Export a backup before replacing local data.");return;
    }
    if(scope!==personalSyncScope()||JSON.stringify([snapshotAll(),PLATFORMS,localOwnerScope()])!==before)
      return toast("The browser data or sign-in changed. Review the server download again.");
    if(hasPosts&&!photoRefsMatch())
      return toast("The Personal Queue image references changed. Reload and review the server download again.");
    if(hasPosts&&(hasLocalYoutubeTitles()||hasLocalRepeatLimits())){
      let current=false;
      try{current=!protectedPostSyncNote(titleSchema,repeatSchema)&&csvQueueMatches(localStorage.getItem("sm-posts"),{allowLegacy:true});}catch{}
      if(!current)return toast(hasLocalRepeatLimits()
        ?"Browser posts with repeat limits changed. Reload and review the server download before replacing posts."
        :"The browser title drafts changed. Reload and review the server download before replacing posts.");
    }
    const snapshot=snapshotAll();
    if(hasPosts){
      posts=[...newPersonal,...teamPosts];
      const kept=Object.entries(assignees).filter(([id])=>localRekeys.has(+id))
        .map(([id,employee])=>[localRekeys.get(+id),employee]);
      assignees=Object.fromEntries(kept);
    }
    if(hasOutreach)outreach=newOutreach;
    if(hasStats)stats=newStats;
    if(hasBio)bio=newBio;
    if(restoredAccounts){notes=restoredAccounts.serverNotes;connected=restoredAccounts.serverMarks;}
    if(Array.isArray(d.inbox))inbox=newInbox;
    if(Array.isArray(d.library)){
      const libRows=d.library.filter(x=>x&&typeof x==="object");
      const isMedia=x=>(x.kind==="media"||(x.kind==="note"&&String(x.name||"").startsWith("Media: ")))&&safeUrl(x.content); /* Cycle 17 (456): purana note wala tareeqa bhi parha jata hai */
      mediaLinks=sanitizeMedia(libRows.filter(isMedia)
        .map(x=>({name:x.kind==="media"?String(x.name):String(x.name).slice(7),url:x.content}))); /* Cycle 17 (456) */
      customItems=sanitizeCustom(libRows.filter(x=>!isMedia(x)));
    }
    if(!saveAll(restoredAccounts?[["sm-accounts-list",restoredAccounts.list]]:[],{keepStats:!hasStats})){restoreAll(snapshot);renderAll();
      const message=storageRecoveryPending?"Local storage was interrupted. Reload after restoring storage access to recover the staged data."
        :"Server data could not be saved in this browser. The previous data was restored.";
      beStatus(message);setSync("err",message);return;}
    // Cycle 12 (329): sync version tab yaad hota hai jab data asal
    // mein save ho jaye. Pehle save fail honay par bhi naya version
    // lag jata tha aur agla push puranay local data se server ka
    // naya data ura deta tha, 409 bhi nahi ata tha.
    if(restoredAccounts){
      PLATFORMS.splice(0,PLATFORMS.length,...restoredAccounts.list);
      browserAccountListBase=JSON.stringify(restoredAccounts.list);
    }
    const draft=preEditDraft,activeEdit=editId;
    if(activeEdit&&hasPosts&&localPosts.some(p=>p.id===activeEdit)){
      resetEditUI();restoreStashOrClear(draft);
    }
    renderAll();renderAccountSelect();paintDraftState();
    if(Number.isInteger(d.sync_version)){
      const hashes={};
      for(const [key,rows] of Object.entries(personalSyncChunks(titleSchema,repeatSchema)))if(Array.isArray(d[key])&&(key!=="posts"||hasPosts))
        hashes[key]=await personalSyncHash(JSON.stringify({[key]:rows}));
      if(scope!==personalSyncScope())return;
      try{localStorage.setItem("sm-sync-hashes",JSON.stringify({scope:backend.url+"|"+(backend.email||""),map:hashes,version:d.sync_version,post_title_schema:titleSchema,post_repeat_schema:repeatSchema}));}
      catch{paintSyncRecovery(true);const msg="Server records were applied, but this browser could not save the sync version. Upload is not confirmed.";beStatus(msg);return toast(msg);}
    }
    syncDone(keepBrowserPosts?"Other sections downloaded; the browser posts were kept.":"Server data downloaded");
    beStatus([
      postSyncNote,
      "Downloaded from server: "+(hasPosts?plural(newPersonal.length,"personal post","personal posts")+", ":"")
        +plural(newOutreach.length,"outreach brand","outreach brands")+".",
      teamPosts.length?plural(teamPosts.length,"team post","team posts")+" kept.":"",
      restoredAccounts?plural(restoredAccounts.list.length,"saved social account","saved social accounts")+" restored.":"",
      otherModuleCount?"Browser-only modules from the earlier sign-in remain untouched — export a backup or choose Clear old local data if needed.":""
    ].filter(Boolean).join(" "));
    if(!otherModuleCount)setLocalOwner();
    paintSyncBanner(true);paintSyncRecovery(false);
    toast(keepBrowserPosts?"Other sections downloaded. The browser posts and Composer draft were kept.":"Server data applied. The unsaved Composer draft was kept.");
  }catch(e){beStatus("Request failed: "+e.message);toast(e.message);}
}
let startupConnections;
(function initBackend(){
  /* Scan fix: purana save shuda http://[::1] address load par hi
     127.0.0.1 ban jata hai, warna health check aur har fetch CSP
     se rukta rehta tha. Host badla hai is liye agli dafa server ki
     tasdeeq dobara hogi, token wahi rehta hai (wahi machine hai). */
  if(/^http:\/\/\[::1\]/i.test(backend.url||"")){
    backend.url=backend.url.replace(/^http:\/\/\[::1\]/i,"http://127.0.0.1");beSave();}
  const u=document.getElementById("be-url"),e=document.getElementById("be-email");
  if(u&&backend.url)u.value=backend.url;
  if(hostedPlanner && u && !backend.url && !u.value){
    u.value=location.origin;
    document.querySelector(".settings-account .sub").textContent="Your workspace server is filled in. Confirm the address before signing in. Drafts on this device are not synced.";
  }
  if(e&&backend.email)e.value=backend.email;
  if(backend.token){beStatus("Saved server session: "+(backend.email||"")+" ("+backend.url+"). Use Download server data to get the latest saved version.");
    paintSyncBanner();startupConnections=loadConnections();loadTeam();}
  syncIdle();
  let healthBusy=false;
  setInterval(()=>{if(backend.token&&backend.url&&!document.hidden&&!healthBusy){
    healthBusy=true;
    fetch(backend.url.trim().replace(/\/+$/,"")+"/health",{signal:AbortSignal.timeout(10000)}).then(r=>{
      if(r.ok){const t=document.getElementById("sync-text");
        if(t&&/unreachable|not responding/i.test(t.textContent))syncIdle();}
      else setSync("err","The server is not responding.");})
    .catch(()=>setSync("err","The server is unreachable. Local data is safe."))
    .finally(()=>{healthBusy=false;});
  }},120000);
})();
function renderAll(){
  refreshWorkspaceEntry();
  updateStorageNotice();
  // Cycle 6 (124): saaray section har dafa nahi bante, sirf khula wala
  renderBackupNote();renderNavCounts();updateCount();renderPreview();updateBulkCount();renderEmployees();
  const active=document.querySelector(".section.active");
  const name=active?active.id.replace("s-",""):"dashboard";
  ({dashboard:renderDash,queue:renderPosts,calendar:renderCal,outreach:renderOutreach,inbox:renderInbox,
    accounts:renderAccounts,connect:renderConnect,team:renderTeam,whatsapp:renderWhatsApp,analytics:renderStats,
    library:()=>{renderBio();renderCustomItems();renderLibrary();}}[name]||(()=>{}))();
}
mountWebpageDraftTool();
mountLibraryForms();
renderAll();
followSectionLocation(true);
setInterval(()=>{if(document.hidden||!document.getElementById("s-dashboard").classList.contains("active"))return;
  // Cycle 9 (272): minute wala refresh focus aur khuli history band kar deta tha
  const dash=document.getElementById("s-dashboard");
  if(dash.contains(document.activeElement)&&document.activeElement!==document.body)return;
  if(dash.querySelector("details[open]"))return;
  renderDash();},60000);
const shortcutsDlg=document.getElementById("shortcuts");
const sidebarToggle=document.getElementById("sidebar-toggle");
function setCompactSidebar(compact,save=false){
  document.documentElement.dataset.sidebar=compact?"compact":"expanded";
  const label=compact?"Expand sidebar":"Collapse sidebar";
  sidebarToggle.setAttribute("aria-expanded",String(!compact));
  sidebarToggle.setAttribute("aria-label",label);
  sidebarToggle.title=label;
  for(const row of document.querySelectorAll("#nav button")){
    const title=row.querySelector(".shell-nav-label")?.textContent?.trim();
    if(title&&compact)row.title=title;
    else if(title)row.removeAttribute("title");
  }
  if(save)try{localStorage.setItem("sm-nav-compact",compact?"1":"0");}catch{}
}
try{setCompactSidebar(localStorage.getItem("sm-nav-compact")==="1");}catch{setCompactSidebar(false);}
sidebarToggle.addEventListener("click",()=>setCompactSidebar(document.documentElement.dataset.sidebar!=="compact",true));
document.getElementById("shortcuts-btn").addEventListener("click",()=>shortcutsDlg.showModal());
document.getElementById("shortcuts-close").addEventListener("click",()=>shortcutsDlg.close());
shortcutsDlg.addEventListener("click",e=>{if(e.target===shortcutsDlg)shortcutsDlg.close();});
{const copyDlg=document.getElementById("copy-dialog");if(copyDlg)copyDlg.addEventListener("click",e=>{if(e.target===copyDlg)copyDlg.close();});}
const shortcutsOff=document.getElementById("shortcuts-off");
try{shortcutsOff.checked=localStorage.getItem("sm-shortcuts-off")==="1"}catch(e){}
shortcutsOff.addEventListener("change",()=>{try{shortcutsOff.checked?localStorage.setItem("sm-shortcuts-off","1"):localStorage.removeItem("sm-shortcuts-off")}catch(e){}});
document.addEventListener("keydown",e=>{
  const t=e.target;
  const typing=t&&(t.tagName==="INPUT"||t.tagName==="TEXTAREA"||t.tagName==="SELECT"||t.isContentEditable);
  /* Cycle 30 (770): band shortcuts mein ? bhi nahi chalta, doosray
     dialog ke upar shortcuts nahi khulta, key dabaye rakhne se
     baar baar nahi chalta */
  if(e.repeat)return;
  try{if(localStorage.getItem("sm-shortcuts-off")==="1")return;}catch(err){}
  if(e.key==="?"&&!typing&&!document.querySelector("dialog[open]:not(#shortcuts)")){
    e.preventDefault();shortcutsDlg.open?shortcutsDlg.close():shortcutsDlg.showModal();return;}
  // Cycle 11 (311): koi dialog khula ho to peeche section nahi badalta
  if(document.querySelector("dialog[open]"))return;
  if(typing||e.metaKey||e.ctrlKey||e.altKey)return;
  const k=e.key.toLowerCase();
  if(k==="n"){e.preventDefault();openNewPost();}
  else if(k==="/"){e.preventDefault();openSection("queue");document.getElementById("q-search").focus();}
  else if(k==="d")openSection("dashboard");
  else if(k==="q")openSection("queue");
  else if(k==="c")openSection("calendar");
  else if(k==="o")openSection("outreach");
  else if(k==="a")openSection("analytics");
  else if(k==="l")openSection("library");
  else if(k==="t")themeBtn.click();
});

// ---- Pro UX layer: saaf, kam click, roz ka kaam sab se qareeb ----
function toggleSelect(id,on){on?selectedPosts.add(id):selectedPosts.delete(id);
  const item=document.querySelector('#posts .item[data-post-id="'+id+'"]');
  if(item)item.classList.toggle("selected",on);renderBulkBar();}
function clearSelect(){selectedPosts.clear();renderPosts();focusQueueSelection();}
function clearQueueFilters(render=true){saveAssigneeFilter("");queueDate="";queueEntryWorkspace=null;queueEntryClient=null;document.getElementById("q-search").value="";recycleOnly=false;const qa=document.getElementById("q-assignee");if(qa)qa.value="";const rb=document.getElementById("q-recycle-btn");if(rb)rb.setAttribute("aria-pressed","false");const qw=document.getElementById("q-workspace");if(qw)qw.value="";
  const account=document.getElementById("q-account");
  if(account?.value){account.value="";selectedPosts.clear();}
  document.getElementById("q-filter").value="";document.getElementById("q-platform").value="";if(render){saveQueueEntry();if(plannerClientId())window.OmniAutomationsUI.setActiveCustomerId("");else renderPosts();}}
let bulkPostedPending=false;
function bulkPostBlock(p){
  if(!isLocalPersonalPost(p))return "team or synced posts";
  if(isMessageOnly(p.platform))return "WhatsApp messages; use WhatsApp Automation";
  if(p.status!=="ready")return "not Ready";
  if(!queueAccountAvailable(p))return "missing or unavailable account";
  if(clockProblem(p))return "ambiguous or invalid schedule";
  if(p.date&&(p.date>todayInTz(p.timezone)||postDueMs(p)>Date.now()))return "scheduled in the future";
  if(captionLength(p.platform,effectiveVariant(p))>(LIMITS[p.platform]||70000))return "over the character limit";
  if(charCount(p.comment||"")>Math.min(5000,LIMITS[p.platform]||5000))return "first comment too long";
  return "";
}
async function bulkStatus(status){
  if(bulkPostedPending)return;
  const {rows:pending,scope}=queueBulkSelection();
  if(!pending.length)return;
  let ids=pending.map(p=>p.id);
  let postedScope="",previousRecords=[];
  if(status==="posted"){
    const skip=new Map();
    const eligible=pending.filter(p=>{const reason=bulkPostBlock(p);
      if(reason)skip.set(reason,(skip.get(reason)||0)+1);
      return !reason;
    });
    const skippedCount=pending.length-eligible.length;
    postedScope=skippedCount?" "+plural(skippedCount,"post skipped","posts skipped")+" ("+
      [...skip].map(([why,n])=>n+" "+why).join(", ")+").":"";
    if(!eligible.length)return toast("No posts changed."+postedScope);
    const accounts=[...new Set(eligible.map(p=>p.platform+" ("+p.account+")"))];
    const destinations=accounts.slice(0,4).join(", ")+(accounts.length>4?" and "+plural(accounts.length-4,"other account","other accounts"):"");
    const hidden=eligible.filter(p=>!lastVisiblePostIds.has(p.id)).length;
    previousRecords=eligible.map(p=>[p.id,JSON.stringify(p)]);
    bulkPostedPending=true;
    try{
      if(!(await askConfirm((eligible.length===1?"Has this selected post already been published? ":"Have all "+eligible.length+" selected posts already been published? ")+
        "Accounts: "+destinations+". This only records status in OmniSocial."+
        (hidden?" Includes "+plural(hidden,"hidden post","hidden posts")+".":"")+postedScope,{safeDefault:true})))return;
      if(queueBulkSelection().scope!==scope||previousRecords.some(([id,json])=>{const p=posts.find(x=>x.id===id);return !p||!selectedPosts.has(id)||JSON.stringify(p)!==json||bulkPostBlock(p);}))
        return toast("The selected posts changed. Review the selection and try again.");
      ids=eligible.map(p=>p.id);
    }finally{bulkPostedPending=false;}
  }
  if(!personalQueueWriteAllowed())return;
  const snap=JSON.parse(JSON.stringify(posts));
  let done=0,skipped=0; /* Cycle 25 (660) */
  const skipWhy={date:0,limit:0,future:0,comment:0,account:0,overdue:0,synced:0,time:0,messages:0,media:0}; /* Cycle 17 (472) + Cycle 28 (722) */
  let teamSkipped=0;
  const recycleCopies=[];let recycleFull=0,recycleEnded=0; /* Cycle 37 (910) */
  ids.forEach(id=>{const p=posts.find(x=>x.id===id);
    if(p.workspace_id){teamSkipped++;return;}
    if(p.server_id){skipped++;skipWhy.synced++;return;}
    if(p.status===status)return;
    if(status==="ready"&&isMessageOnly(p.platform)){skipped++;skipWhy.messages++;return;}
    if(status==="ready"&&readyMediaIssue(p)){skipped++;skipWhy.media++;return;}
    if(status==="ready"&&!p.date){skipped++;skipWhy.date++;return;}
    /* Cycle 15 (410): over the character limit post bulk mein ready/posted
       nahi hoti, warna sync aur scheduler dono par girti thi */
    if((status==="ready"||status==="posted")
      &&captionLength(p.platform,effectiveVariant(p))>(LIMITS[p.platform]||70000)) /* Cycle 19 (501) */{skipped++;skipWhy.limit++;return;}
    if((status==="ready"||status==="posted")&&charCount(p.comment||"")>Math.min(5000,LIMITS[p.platform]||5000)){skipped++;skipWhy.comment++;return;} /* Cycle 28 (722) */
    if(status==="posted"&&p.date&&(p.date>todayInTz(p.timezone)||(p.time&&postDueMs(p)>Date.now()))){skipped++;skipWhy.future++;return;} /* Cycle 13 (352) + 15 (399) + Cycle 27 (692) */
    const wasPosted=p.status==="posted";
    if(status==="ready"&&clockProblem(p)){skipped++;skipWhy.time++;return;}
    if(status==="ready"&&!queueAccountAvailable(p)){skipped++;skipWhy.account++;return;}
    // An overdue draft requires an explicit decision on the individual post.
    if(status==="ready"&&postDueMs(p)<=Date.now()){skipped++;skipWhy.overdue++;return;} /* Cycle 25 (660) */
    p.status=status;done++;
    if(status==="posted"&&!p.date)p.date=todayInTz(p.timezone); /* Cycle 21 (564) */
    // Cycle 10 (294): bulk posted par bhi history aur recycle copy
    // waisi hi banti hai jaisi aik post par banti hai
    addHistory(p,status==="posted"?MANUAL_POST_HISTORY:"Bulk status: "+STATUS_LABEL[status]);
    if(status==="posted"&&p.recycle&&!wasPosted){
      const {date:target,ended}=nextRepeatDraft(p);
      if(ended)recycleEnded++;
      else if(target&&posts.length+recycleCopies.length>=5000)recycleFull++; /* Cycle 37 (910) */
      else if(target&&!posts.some(x=>sameRepeatDraft(x,p,target)) /* Cycle 30 (756) */
          &&!recycleCopies.some(x=>sameRepeatDraft(x,p,target))) /* Cycle 30 (756) */
        recycleCopies.push(makeLocalRepeat(p,target,nextOrder()+recycleCopies.length));
    }});
  const reasons=[skipWhy.date?skipWhy.date+" missing date":"",skipWhy.limit?skipWhy.limit+" over the character limit":"",
    skipWhy.future?skipWhy.future+" scheduled in the future":"",skipWhy.comment?skipWhy.comment+" first comment too long":"",
    skipWhy.account?skipWhy.account+" missing or unavailable account":"",
    skipWhy.time?skipWhy.time+" ambiguous or invalid schedule":"",
    skipWhy.overdue?skipWhy.overdue+" overdue; review each post before marking it ready":"",
    skipWhy.messages?skipWhy.messages+" WhatsApp messages; use WhatsApp Automation":"",
    skipWhy.media?skipWhy.media+" Reels or Shorts need a video check; open Edit":"",
    skipWhy.synced?skipWhy.synced+" synced; update each post individually":""].filter(Boolean).join(", ");
  if(!done)return toast("No posts changed."+(skipped?" "+plural(skipped,"post","posts")+" skipped ("+reasons+").":"")
    +(teamSkipped?" Use the approval workflow to change the status of team posts.":""));
  posts.push(...recycleCopies);
  if(!store.set("sm-posts",posts)){posts=snap;return;}
  selectedPosts.clear();renderPosts();renderDash();focusQueueSelection();
  const afterRecords=status==="posted"?new Map(posts.filter(p=>ids.includes(p.id)).map(p=>[p.id,JSON.stringify(p)])):null;
  const repeatRecords=new Map(recycleCopies.map(p=>[p.id,JSON.stringify(p)]));
  toast((status==="posted"?plural(done,"publication recorded","publications recorded")+" in OmniSocial.":plural(done,"post","posts")+" marked "+STATUS_LABEL[status].toLowerCase())
    +postedScope
    +(skipped?". "+plural(skipped,"post","posts")+" skipped ("+reasons+")":"") /* Cycle 17 (472) */
    +(recycleFull?". Queue is full. "+plural(recycleFull,"recurring copy","recurring copies")+" not created.":"") /* Cycle 37 (910) */
    +(recycleEnded?" "+plural(recycleEnded,"repeat draft","repeat drafts")+" not made because the next date was after the repeat limit.":"")
    +(teamSkipped?". "+plural(teamSkipped,"team post","team posts")+" unchanged. Use workspace review to update their status.":""),
    afterRecords?()=>{
      if([...afterRecords].some(([id,json])=>JSON.stringify(posts.find(p=>p.id===id))!==json))
        return toast("The posts changed. Undo did not overwrite them.");
      if(!personalQueueWriteAllowed({undo:true}))return;
      const beforeUndo=JSON.parse(JSON.stringify(posts));
      const originals=new Map(previousRecords.map(([id,json])=>[id,JSON.parse(json)]));
      posts=posts.filter(p=>!repeatRecords.has(p.id)||JSON.stringify(p)!==repeatRecords.get(p.id)).map(p=>originals.get(p.id)||p);
      if(store.set("sm-posts",posts)){renderPosts();renderDash();}else posts=beforeUndo;
    }:undefined);}
function bulkCopy(){
  const {rows:sel}=queueBulkSelection();
  if(!sel.length)return;
  copyText(sel.map(p=>"--- "+p.platform+" · "+(p.account||"No account selected")+(p.date?" · "+p.date+(p.time?" "+p.time+" "+p.timezone:""):"")+" ---\n"
    +manualYoutubeFields(effectiveVariant(p),!p.workspace_id&&youtubeTitleApplies(p.platform,p.post_type)?p.youtube_title:"")
    +(p.comment?"\nFirst comment: "+p.comment:"")).join("\n\n"),
    plural(sel.length,"post copied","posts copied"));}
async function bulkDelete(){
  const {rows,scope}=queueBulkSelection();
  const ids=new Set(rows.map(p=>p.id));
  if(!ids.size)return;
  // Cycle 9 (260): team post sirf yahan se delete hoti thi, server par
  // reh jati thi aur wapis aa jati thi. Bulk mein team post nahi urti.
  const teamIds=new Set([...ids].filter(id=>{const p=posts.find(x=>x.id===id);return p&&p.workspace_id;}));
  const syncedIds=new Set([...ids].filter(id=>!teamIds.has(id)&&posts.find(x=>x.id===id)?.server_id));
  const personalIds=new Set([...ids].filter(id=>!teamIds.has(id)&&!syncedIds.has(id)));
  if(!personalIds.size)return toast(teamIds.size?"Delete team posts individually through the workspace.":"Delete synced posts individually.");
  const excluded=(teamIds.size?" "+plural(teamIds.size,"team post","team posts")+" will stay on the server.":"")
    +(syncedIds.size?" "+plural(syncedIds.size,"synced post","synced posts")+" will stay unchanged.":"");
  const hiddenCount=[...personalIds].filter(id=>!lastVisiblePostIds.has(id)).length;
  if(!(await askConfirm("Delete "+plural(personalIds.size,"post","posts")+"?"
    +(hiddenCount?" This also includes "+hiddenCount+" hidden by the current filters.":"")
    +excluded+" Undo is available briefly after deletion.",{safeDefault:true})))return;
  if(queueBulkSelection().scope!==scope)return toast("The selected posts changed. Review the selection and try again.");
  if(!personalQueueWriteAllowed())return;
  const snap=JSON.parse(JSON.stringify(posts));
  const removedPosts=posts.filter(p=>personalIds.has(p.id));
  posts=posts.filter(p=>!personalIds.has(p.id));
  if(!store.set("sm-posts",posts)){posts=snap;return;}
  selectedPosts.clear();renderPosts();renderDash();focusQueueSelection();
  // Cycle 12 (337): Undo sirf uri hui posts wapis lata hai, beech
  // mein bani nayi posts nahi urtin
  toast(plural(personalIds.size,"post deleted","posts deleted")
    +(excluded?"."+excluded:""),()=>{
    if(!personalQueueWriteAllowed({undo:true}))return;
    const have=new Set(posts.map(x=>x.id));
    const restored=posts.concat(removedPosts.filter(x=>!have.has(x.id)));
    if(store.set("sm-posts",restored)){posts=restored;renderPosts();renderDash();}});}
function closeMoreMenus(focusBtn){
  document.querySelectorAll(".more-menu").forEach(m=>m.hidden=true);
  document.querySelectorAll('[aria-haspopup="menu"]').forEach(b=>b.setAttribute("aria-expanded","false"));
  if(focusBtn)focusBtn.focus();
}
function toggleMore(btn,id){
  const menu=btn.parentElement.querySelector(".more-menu");
  const open=!menu.hidden;
  closeMoreMenus();
  menu.hidden=open;btn.setAttribute("aria-expanded",String(!open));
  if(!open){const first=menu.querySelector("button");if(first)first.focus();}
}
document.addEventListener("click",e=>{
  const chosen=e.target.closest(".more-menu [role=menuitem]");
  if(chosen)closeMoreMenus(chosen.closest(".acts")?.querySelector('[aria-haspopup="menu"]'));
  else if(!e.target.closest(".acts"))closeMoreMenus();
});
document.addEventListener("keydown",e=>{
  const menu=document.querySelector(".more-menu:not([hidden])");
  if(!menu)return;
  const btn=menu.parentElement.querySelector('[aria-haspopup="menu"]');
  if(document.activeElement!==btn&&!menu.contains(document.activeElement))return;
  const items=[...menu.querySelectorAll('[role="menuitem"]')];
  if(!items.length)return;
  const i=items.indexOf(document.activeElement);
  if(e.key==="Escape"){e.preventDefault();closeMoreMenus(btn);}
  else if(e.key==="ArrowDown"){e.preventDefault();items[(i+1)%items.length].focus();}
  else if(e.key==="ArrowUp"){e.preventDefault();items[(i-1+items.length)%items.length].focus();}
  else if(e.key==="Home"){e.preventDefault();items[0].focus();}
  else if(e.key==="End"){e.preventDefault();items.at(-1).focus();}
  else if(e.key==="Tab"){closeMoreMenus(btn);}
});
function skeletonRows(){return '<div class="skel" aria-hidden="true"><i></i><i></i></div>'.repeat(3)+
  '<p class="sr-only" role="status">Loading</p>';}
function errorRow(title,msg,retry,args){
  const attributes=args?` data-args="${esc(JSON.stringify(args))}"`:"";
  return '<div class="errbox"><b>'+esc(title)+'</b> '+esc(msg)+
  '<div class="emptyact"><button type="button" class="ghost" data-act="'+esc(retry)+'" data-ev="click"'+attributes+'>Try again</button></div></div>';}

// Onboarding: sirf jab kaam baqi ho, phir ghayab
function renderOnboard(){
  const box=document.getElementById("onboard");if(!box)return;
  let dismissed=false,manualChosen=false;
  try{dismissed=localStorage.getItem("sm-onboard-done")==="1";manualChosen=localStorage.getItem("sm-onboard-manual")==="1";}catch(e){}
  // Issue 22/164: local nishaan asal connection nahi. Backend mode mein
  // provider-confirmed connection par done; local mein qadam nishaan ke
  // saath bhi khula rehta hai aur sach likha ata hai.
  const realConnected=connections.some(isVerifiedWorkspaceConnection);
  const localMark=!backend.token&&connectedAccountCount()>0;
  const step3Done=realConnected||(!backend.token&&manualChosen);
  if(step3Done){box.innerHTML="";return;}
  const steps=[
    {done:posts.length>0,title:"Compose your first post",sub:"Write a caption and choose a platform to preview it",btn:"Compose",go:"composer"},
    {done:posts.some(p=>p.status==="ready"||p.status==="posted"),title:"Plan a post",sub:"Choose a date and time, then mark the post ready",btn:posts.length?"Open queue":"Open composer",go:posts.length?"queue":"composer"},
    {done:step3Done,manual:!realConnected&&manualChosen,title:"Connect an account",sub:manualChosen&&!backend.token?"Manual posting":localMark?"Saved on this device. The provider hasn’t confirmed a connection":"Optional when you publish manually",btn:"Connections",go:"connect",allowManual:!backend.token&&!step3Done}];
  if(steps.every(x=>x.done)){box.innerHTML="";return;}
  if(dismissed){box.innerHTML='<p class="hintline">Setup steps are hidden. '
    +'<button type="button" class="plain" data-act="reopenOnboard" data-ev="click">Show setup steps</button></p>';return;}
  const doneCount=steps.filter(x=>x.done).length;
  box.innerHTML=`<div class="onboard"><div class="onboard-head"><h2>Get started</h2><span class="meta-text">${doneCount} of 3</span><button type="button" class="plain" data-act="skipOnboard" data-ev="click">Skip for now</button></div>
    <ol>${steps.map(x=>`<li class="${x.done?"done":""}"><div class="step"><b>${esc(x.title)}</b><span>${esc(x.sub)}</span></div>
      ${x.done?`<span class="done-mark">${x.manual?"Manual posting":"Done"}</span>`:`<div class="row"><button type="button" class="ghost small" data-act="openSection" data-ev="click" data-args='["${escArg(x.go)}"]'>${esc(x.btn)}</button>${x.allowManual?'<button type="button" class="plain" data-act="chooseManualPublishing" data-ev="click">Use manual publishing</button>':""}</div>`}</li>`).join("")}</ol>
    </div>`;
}
function chooseManualPublishing({inbox=false}={}){
  try{localStorage.setItem("sm-onboard-manual","1");}
  catch{toast("Could not save this choice. Allow browser storage and try again.");return false;}
  renderOnboard();
  toast(inbox?"Manual inbox opened. Replies are not sent from this log.":
    "Manual publishing selected. Posts stay in this browser until you publish them.");
  return true;
}
function skipOnboard(){try{localStorage.setItem("sm-onboard-done","1")}catch(e){}renderOnboard();}
function reopenOnboard(){try{localStorage.removeItem("sm-onboard-done")}catch(e){}renderOnboard();}

// Composer platform chips: aam platform pehle, baqi "Saaray" ke peeche
const COMMON_PLATFORMS=["Instagram","LinkedIn Profile","Facebook Page","YouTube","TikTok","X (Twitter)","Threads"];
function syncPlatformPicker(){
  const select=document.getElementById("p-platform");
  const preferred=channelPreferences().channels;
  const connected=new Set(connections.filter(isVerifiedWorkspaceConnection).map(c=>c.platform));
  const rank=name=>connected.has(name)?0:preferred.has(name)?1:2;
  const names=PLATFORM_DEFS.map(p=>p.name).sort((a,b)=>rank(a)-rank(b));
  if(names.some((n,i)=>select.options[i]?.value!==n)){
    const selected=select.value;
    select.replaceChildren(...names.map(name=>new Option(name,name)));
    select.value=selected;
  }
  if(select.dataset.previous!==select.value){
    select.dataset.previous=select.value;
    select.dispatchEvent(new Event("destinationchange"));
  }
}
function pickPlatform(name){
  const sel=document.getElementById("p-platform");sel.value=name;
  try{const r=[name,...JSON.parse(localStorage.getItem("sm-recent-platforms")||"[]").filter(x=>x!==name)].slice(0,4);
    localStorage.setItem("sm-recent-platforms",JSON.stringify(r));}catch(e){}
  previewPlatform=null;renderAccountSelect();renderExtraVariants();updateCount();renderPreview();syncPlatformPicker();
  if(window.__renderCross)window.__renderCross();
  saveComposerDraft();
}
fillOutreachFrom();
function addTagSet(el){
  const c=document.getElementById("p-comment"),flatten=text=>String(text||"").match(/#[\p{L}\p{M}\p{N}_]+/gu)||[];
  const have=new Set(flatten(c.value).map(t=>t.normalize("NFC").toLowerCase())),add=[];
  const tags=flatten(el.dataset.t);
  for(const t of tags){
    const key=t.normalize("NFC").toLowerCase();
    if(!have.has(key)){have.add(key);add.push(t);}
  }
  if(!add.length)return toast(tags.length?"These hashtags are already in the first comment.":"This set has no hashtags. Add tags starting with #.");
  const joined=c.value+(c.value&&!/\s$/.test(c.value)?" ":"")+add.join(" ");
  const cLim=firstCommentLimit(document.getElementById("p-platform").value); /* Cycle 23 (618) */
  if(charCount(joined)>cLim)return toast("The first comment allows "+cLim.toLocaleString("en")+" characters. Shorten it before adding hashtags."); /* Cycle 15 (416) */
  if(!document.getElementById("s-composer").classList.contains("active"))openSection("composer");
  if(!document.getElementById("s-composer").classList.contains("active"))return;
  const firstComment=c.closest("details");
  if(firstComment)firstComment.open=true;
  c.value=joined;c.dispatchEvent(new Event("input"));renderPreview();c.focus();
  toast("Hashtags added to the first comment.");
}
syncPlatformPicker();renderAccountSelect();renderComposerWorkspace();
// workspace sirf draft mein rehta hai, agli post par chup chaap nahi lagta

// Bottom nav + Aur sheet (mobile par roz ka kaam angoothay ke paas)
// Use the same icons for the same destinations on both navigation surfaces.
document.querySelectorAll("#bottomnav [data-s]").forEach(item=>{
  const icon=document.querySelector('#nav [data-s="'+item.dataset.s+'"] svg');
  if(icon)item.prepend(icon.cloneNode(true));
});
const moreIcon=document.createElementNS("http://www.w3.org/2000/svg","svg");
moreIcon.setAttribute("class","shell-icon");
moreIcon.setAttribute("aria-hidden","true");
moreIcon.setAttribute("width","18");
moreIcon.setAttribute("height","18");
const dots=document.createElementNS(moreIcon.namespaceURI,"use");
dots.setAttribute("href","vendor/design/lucide-nav.svg#ellipsis");
moreIcon.append(dots);
document.getElementById("more-open").prepend(moreIcon);
function syncBottom(name){
  const bottomButtons=[...document.querySelectorAll("#bottomnav button[data-s]")];
  bottomButtons.forEach(b=>{
    const active=b.dataset.s===name;
    b.classList.toggle("active",active);
    if(active)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current");
  });
  const currentMore=name==="connect"?"accounts":name;
  const moreSelected=!bottomButtons.some(b=>b.dataset.s===name);
  const moreToggle=document.getElementById("more-open");
  moreToggle?.classList.toggle("active",moreSelected);
  if(moreSelected)moreToggle?.setAttribute("aria-current","location");else moreToggle?.removeAttribute("aria-current");
  document.querySelectorAll("#more-list [data-more-section]").forEach(item=>{
    if(item.dataset.moreSection===currentMore)item.setAttribute("aria-current",name==="connect"?"location":"page");
    else item.removeAttribute("aria-current");
  });
  const ready=posts.filter(p=>p.status==="ready").length;
  const bn=document.getElementById("bn-queue");if(bn)bn.textContent=ready?ready+" ready":"";
}
document.querySelectorAll("#bottomnav button[data-s]").forEach(b=>
  b.addEventListener("click",event=>visitNavSection(b,event)));
const moreSheet=document.getElementById("more-sheet");
const moreToggle=document.getElementById("more-open");
const moreList=document.getElementById("more-list");
const moreHeading=document.getElementById("more-title");
const moreHeadingGroup=document.createElement("div");
const moreLocation=document.createElement("p");
moreLocation.id="more-location";
moreLocation.className="hintline";
moreHeading.replaceWith(moreHeadingGroup);
moreHeadingGroup.append(moreHeading,moreLocation);
moreSheet.setAttribute("aria-describedby",moreLocation.id);
moreToggle.setAttribute("aria-expanded","false");
function showMoreSheet(){
  const label=entryLabel(currentSection)||({accounts:"Accounts",team:"Team",connect:"Connections",settings:"Settings"})[currentSection]||"Overview";
  const setup=document.getElementById("s-entry").classList.contains("active");
  moreLocation.textContent=setup?"Setup for "+label:currentSection==="connect"?"Current page: Connections (in Accounts)":"Current page: "+label;
  if(!moreSheet.open){
    moreSheet.showModal();
    moreList.scrollTop=0;
    const active=moreList.querySelector("[aria-current]");
    if(active){
      const row=active.getBoundingClientRect(),list=moreList.getBoundingClientRect();
      if(row.bottom>list.top+moreList.clientHeight)moreList.scrollTop=row.top-list.top-(moreList.clientHeight-row.height)/2;
    }
  }
  moreToggle.setAttribute("aria-expanded","true");
}
moreToggle.addEventListener("click",()=>{
  if(!history.state?.omniMore)history.pushState({...history.state,omniSection:currentSection,omniMore:true},"",location.href);
  showMoreSheet();
});
moreSheet.addEventListener("close",()=>{
  moreToggle.setAttribute("aria-expanded","false");
  if(history.state?.omniMore)history.back();
});
moreSheet.addEventListener("click",e=>{if(e.target===moreSheet)moreSheet.close();});
syncBottom(currentSection);

// Command palette Ctrl+K
const cmdDlg=document.getElementById("cmd"),cmdInput=document.getElementById("cmd-input"),cmdList=document.getElementById("cmd-list");
let cmdItems=[],cmdActive=0,cmdCache=null; // Cycle 11 (320): har harf par poori list dobara nahi banti
// Keep workflow names searchable without duplicating destinations or running actions.
const sectionSearchTerms={
  dashboard:"home dashboard",
  composer:"new post caption first comment upload media",
  queue:"scheduled posts drafts approvals publishing history",
  calendar:"feed preview planner week month",
  library:"import posts CSV brands templates hashtags ideas media library",
  contacts:"import contacts CSV customer pipeline",
  outreach:"follow ups follow-ups brands",
  whatsapp:"takeover saved replies",
  analytics:"reports metrics top posts",
  competitors:"playbook rankings",
  sites:"bio link landing pages website",
  assistant:"chat copilot help caption writing",
  campaigns:"ads budget auto replies",
  accounts:"add account platforms",
  connect:"connections reconnect disconnect",
  team:"invite teammate members permissions",
};
function commandSection(name){
  return {
    run:()=>openSection(name),
    runKeyboard:()=>{
      openSection(name);
      if(currentSection!==name)return;
      const section=document.querySelector("#main > .section.active");
      // These destinations already focus their specific landing after rendering.
      if(!section||["s-connect","s-inbox"].includes(section.id))return;
      const title=section.querySelector("h1");
      if(!title?.getClientRects().length)return;
      title.tabIndex=-1;
      title.focus({preventScroll:true});
    }
  };
}
function cmdData(){
  const items=[];
  [["dashboard","Overview"],["composer","Compose a post"],["queue","Post queue"],["calendar","Calendar"],
   ["contacts","Contacts CRM"],["outreach","Outreach"],["accounts","Social accounts"],["connect","Connect accounts"],
   ["analytics","Analytics"],["competitors","Competitor intelligence"],["sites","Sites & Funnels"],
   ["assistant","AI Assistant"],["campaigns","Campaigns & AI"],["team","Team"],["whatsapp","WhatsApp automation"],["library","Library"]]
   .forEach(([s,l])=>{
     const button=document.querySelector('#nav [data-s="'+s+'"]');
     const keywords=button?.querySelector(".shell-nav-label")?.textContent||button?.firstChild?.textContent;
     items.push({label:l,keywords:[keywords,sectionSearchTerms[s]].join(" "),where:"Section",...commandSection(s)});
   });
  items.push({label:manualInbox.label,keywords:manualInbox.keywords,where:"Section",...commandSection(manualInbox.key)});
  items.push({label:"Suggest a posting time",where:"Action",run:()=>{
    openSection("composer");
    if(document.getElementById("s-entry").classList.contains("active"))document.getElementById("entry-title").focus({preventScroll:true});
    else document.querySelector('[data-act="bestTime"]').click();
  }});
  items.push({label:"Export backup",where:"Action",run:()=>exportData()});
  items.push({label:"Switch theme",where:"Action",run:()=>themeBtn.click()});
  items.push({label:"Help and support",keywords:"support record ticket help guide report problem",where:"Action",run:()=>openSupportDesk("cmd-open")});
  items.push({label:"Settings",keywords:"restore backup notifications sync preferences",where:"Section",run:()=>document.getElementById("nav-settings").click()});
  items.push(...(window.OmniTasks?.commands() || []));
  const postGroups=new Map();
  const postRows=posts.slice().sort((a,b)=>b.id-a.id).map(p=>{
    const label=p.platform+" — "+sliceChars(p.youtube_title||p.text,60);
    const detail=[p.account||"No account",STATUS_LABEL[p.status],p.date?[p.date,p.time||""].filter(Boolean).join(" "):""].filter(Boolean).join(" · ");
    const entry={label,sub:detail,where:"Post",
      keywords:[p.text,p.youtube_title,effectiveVariant(p),p.account,assigneeOf(p)?.name].map(x=>String(x||"").slice(0,4000)).join(" "),run:()=>editPost(p.id)};
    const key=JSON.stringify([label,detail]);
    const group=postGroups.get(key)||[];
    group.push({entry,caption:Array.from(p.text||""),id:p.id});postGroups.set(key,group);
    return entry;
  });
  // Add a readable caption fragment only when normal search rows collide.
  for(const group of postGroups.values())if(group.length>1){
    const first=group[0].caption;
    let shared=first.length;
    for(const row of group){
      let n=0;while(n<shared&&n<row.caption.length&&first[n]===row.caption[n])n++;
      shared=n;
    }
    const fragments=group.map(row=>row.caption.slice(shared,shared+34).join("").trim()||"End of caption");
    const shownCounts=new Map();
    for(const fragment of fragments)shownCounts.set(fragment,(shownCounts.get(fragment)||0)+1);
    group.forEach((row,i)=>{
      const fragment=fragments[i];
      row.entry.sub=(shownCounts.get(fragment)>1?"Post "+row.id+" · ":"")+fragment+" · "+row.entry.sub;
    });
  }
  items.push(...postRows);
  PLATFORMS.forEach((p,i)=>items.push({label:p.name+" "+accountDisplayName(p.user),where:"Account",
    keywords:p.user,
    run:()=>{
      document.getElementById("acc-search").value=p.user;
      document.getElementById("acc-group").value="";document.getElementById("acc-conn").value="";
      exactAccountSearch={name:p.name,user:p.user};
      openSection("accounts");document.getElementById("acc-search").focus({preventScroll:true});
    }}));
  outreach.forEach(o=>items.push({label:o.brand,sub:OUT_LABEL[o.status]+(isDue(o)?", follow-up due":""),
    where:"Brand",run:()=>focusOutreachRecord(o.id,o.brand)}));
  /* Cycle 36 (890): folded text aik dafa banta hai, har keystroke
     par 5,000 label dobara fold nahi hotay */
  items.forEach(x=>{x.folded=searchFold(x.label+" "+(x.sub||"")+" "+x.where+" "+(x.keywords||""));});
  return items;
}
function renderCmd(){
  // Keep the Inbox and WhatsApp destinations separate in search.
  const q=searchFold(cmdInput.value.trim()).replace(/\bwhatsapp\s+inbox\b/,"whatsapp");
  if(!cmdCache)cmdCache=cmdData();
  const words=q.split(/\s+/).filter(Boolean);
  cmdItems=cmdCache.filter(x=>(q||x.where!=="Task")&&words.every(w=>(x.folded||"").includes(w))).slice(0,30); /* Cycle 36 (890) */
  cmdActive=Math.min(cmdActive,Math.max(0,cmdItems.length-1));
  cmdList.innerHTML=cmdItems.length?cmdItems.map((x,i)=>
    `<button type="button" id="cmd-opt-${i}" class="cmd-item${i===cmdActive?" active":""}" role="option" tabindex="-1" aria-selected="${i===cmdActive}" data-i="${i}">
      <span>${esc(x.label)}${x.sub?`<span class="sub2">${esc(x.sub)}</span>`:""}</span>
      <span class="where">${esc(x.where)}</span></button>`).join("")
    :'<div class="cmd-empty" role="presentation">No results. Try a post, brand or section name.</div>';
  setCount("cmd-status",cmdItems.length?plural(cmdItems.length,"result","results"):"No results");
  cmdList.querySelectorAll(".cmd-item").forEach(b=>b.addEventListener("click",event=>runCmd(+b.dataset.i,event.detail===0)));
  if(cmdItems.length)cmdInput.setAttribute("aria-activedescendant","cmd-opt-"+cmdActive);
  else cmdInput.removeAttribute("aria-activedescendant");
}
function runCmd(i,keyboard=false){
  const x=cmdItems[i];if(!x)return;cmdDlg.close();
  if(keyboard&&x.runKeyboard)x.runKeyboard();else x.run();
}
function openCmd(){
  if(cmdDlg.open||document.querySelector("dialog[open]"))return;
  cmdInput.value="";cmdActive=0;cmdCache=null;renderCmd();
  cmdDlg.showModal();cmdList.scrollTop=0;cmdInput.focus();
}
document.getElementById("cmd-open").addEventListener("click",openCmd);
cmdInput.addEventListener("input",()=>{cmdActive=0;renderCmd();cmdList.scrollTop=0;});
cmdInput.addEventListener("keydown",e=>{
  if(e.key==="Escape"){e.preventDefault();e.stopPropagation();cmdDlg.close();return;}
  if(e.key==="ArrowDown"||e.key==="ArrowUp"){
    e.preventDefault();
    if(!cmdItems.length)return;
    cmdActive=Math.min(cmdItems.length-1,Math.max(0,cmdActive+(e.key==="ArrowDown"?1:-1)));
    cmdList.querySelectorAll(".cmd-item").forEach((b,i)=>{
      const on=i===cmdActive;
      b.classList.toggle("active",on);
      b.setAttribute("aria-selected",String(on));
    });
    cmdInput.setAttribute("aria-activedescendant","cmd-opt-"+cmdActive);
    document.getElementById("cmd-opt-"+cmdActive)?.scrollIntoView({block:"nearest"});
  }
  else if(e.key==="Enter"){e.preventDefault();runCmd(cmdActive,true);}
});
cmdDlg.addEventListener("click",e=>{if(e.target===cmdDlg)cmdDlg.close();});
document.addEventListener("keydown",e=>{
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="k"){
    e.preventDefault();cmdDlg.open?cmdDlg.close():openCmd();}
});
/* Cycle 7 (142): share link khulay to sirf wahi post dikhti hai.
   Backend address link mein hai, koi login/token nahi bheja jata. */
let shareCtx=null,shareLoadSeq=0;
const shareInlineRecovery=document.createElement("div");
shareInlineRecovery.id="share-inline-recovery";
shareInlineRecovery.className="field mt2";
shareInlineRecovery.hidden=true;
shareInlineRecovery.innerHTML='<label for="share-inline-unsent" class="flabel">Unsent inline note</label>'+
  '<textarea id="share-inline-unsent" readonly aria-describedby="share-inline-recovery-note"></textarea>'+
  '<p id="share-inline-recovery-note" class="hintline">Copy your note before closing.</p>';
document.getElementById("share-feedback").before(shareInlineRecovery);
function shareFeedback(text,error=false){
  const field=document.getElementById("share-feedback");
  field.textContent=text;
  field.classList.toggle("field-error",error);
}
function paintShareAvailability(available,knownPolicy){
  const dlg=document.getElementById("share-dialog");
  if(available)document.getElementById("share-comment").readOnly=false;
  for(const field of [document.getElementById("share-name"),document.getElementById("share-comment"),...dlg.querySelectorAll('[data-act="sendShareDecision"]')]){
    const decision=field.dataset.args;
    field.hidden=!available;
    field.disabled=!available||(!knownPolicy&&decision&&decision!=='["comment"]')||shareSending;
  }
}
function paintShareInlineRecovery(value=""){
  const field=document.getElementById("share-inline-unsent");
  field.value=hasVisible(value)?value:"";
  shareInlineRecovery.hidden=!field.value;
}
function shareUnavailable({retryable=false,revised=false,unsentBody=""}={}){
  const dlg=document.getElementById("share-dialog"),comment=document.getElementById("share-comment");
  shareCtx=null;
  const inlineDraft=window.OmniComposerRich?.clearShareInlineView?.()||document.getElementById("share-inline-unsent").value;
  paintShareInlineRecovery(inlineDraft);
  shareFeedback("");
  paintShareAvailability(false,false);
  document.getElementById("share-sub").textContent=revised?"Post changed after this link was created.":retryable?"Could not load this review right now.":"This link is no longer available.";
  document.getElementById("share-body").textContent=retryable?"Check your connection and try again.":"Ask the person who shared this post for a new link.";
  document.getElementById("share-comments").textContent="";
  if(!retryable)document.getElementById("share-name").value="";
  if(!retryable&&hasVisible(unsentBody)){
    comment.value=unsentBody;
    comment.readOnly=true;comment.disabled=false;comment.hidden=false;
    shareFeedback("Your feedback was not sent. Copy it before closing.");
  }else if(!retryable)comment.value="";
  document.getElementById("share-retry").hidden=!retryable;
  if(!dlg.open)dlg.showModal();
  (retryable?document.getElementById("share-retry"):dlg.querySelector('[data-act="closeDialog"]'))?.focus();
}
async function openShareView(){
  const q=new URLSearchParams(location.search);
  const token=q.get("share"),be=(q.get("be")||"").replace(/\/+$/,"");
  if(!token||!be)return;
  let parsed;try{parsed=new URL(be)}catch(e){return;}
  /* Cycle 13 (361): password/query/hash wala backend address share
     link se bhi nahi chalta, token ghalat jagah nahi jata */
  if(parsed.username||parsed.password||parsed.search||parsed.hash)return;
  if(parsed.protocol!=="https:"&&!["localhost","127.0.0.1"].includes(parsed.hostname))return;
  const dlg=document.getElementById("share-dialog");
  const seq=++shareLoadSeq;
  if(!shareCtx)paintShareAvailability(false,false);
  const ctrl=new AbortController();const timer=setTimeout(()=>ctrl.abort(),15000);
  try{
    const res=await fetch(be+"/api/share/"+encodeURIComponent(token),{signal:ctrl.signal});
    const d=await res.json().catch(()=>({}));
    if(seq!==shareLoadSeq)return;
    if(res.status===409&&d.code==="review_changed"){shareUnavailable({revised:true});return;}
    if(res.status===404||res.status===410){shareUnavailable();return;}
    if(!res.ok||!d.post||!Array.isArray(d.comments))throw new Error("Review unavailable");
    document.getElementById("share-retry").hidden=true;
    const p=d.post||{};
    const knownPolicy=typeof d.may_change_status==="boolean";
    shareCtx={token,be,knownPolicy,mayChange:d.may_change_status===true,dueNow:d.approval_due_now===true,status:p.status};
    paintShareAvailability(true,knownPolicy);
    document.getElementById("share-sub").textContent=knownPolicy
      ?shareCtx.mayChange?"This link can change the queue status. Review the effect before confirming a decision."
        :"Feedback only. Your decision does not schedule or publish this post."
      :"Comment only. The server has not confirmed the review permissions.";
    if(d.review_version==="legacy")document.getElementById("share-sub").append(
      " This older link follows the latest saved post. Request a new link to review a specific version.");
    const expiry=Date.parse(d.expires_at);
    if(Number.isFinite(expiry)){
      const expires=document.createElement("time");
      expires.dateTime=new Date(expiry).toISOString();
      expires.textContent="Link expires "+new Intl.DateTimeFormat("en",{
        day:"numeric",month:"short",year:"numeric",hour:"numeric",minute:"2-digit",timeZoneName:"short"
      }).format(expiry);
      document.getElementById("share-sub").appendChild(expires);
    }
    document.getElementById("share-body").innerHTML=
      `<div class="pv-card"><div class="meta"><span>${esc(p.platform||"")}${p.account?" — "+esc(p.account):""}</span>`
      +`<span>${esc(p.date||"")}${p.time?" "+esc(p.time):""}${p.timezone&&p.timezone!=="Asia/Karachi"?" ("+esc(p.timezone)+")":""}</span></div>` /* Cycle 15 (409) */
      +`<p class="desc">Queue status: ${esc(STATUS_LABEL[p.status]||"Not available")}</p><div class="text">${esc(p.text||"")}</div>`
      +(p.comment?`<div class="desc mt2">First comment: ${esc(p.comment)}</div>`:"")
      +(d.carousel_slides_private===true?'<p class="desc mt2">Team Carousel slides are not included in this link.</p>':"")
      +(safeUrl(p.media)?`<div class="desc mt2">Media: <a href="${esc(safeUrl(p.media))}" target="_blank" rel="noopener noreferrer">${esc(p.media)}</a></div>`:"")
      +`</div>`;
    const dec={approve:"Approved by client",changes:"Changes requested",comment:"Comment"};
    document.getElementById("share-comments").innerHTML=(d.comments||[]).map(c=>
      `<div class="item"><div class="main"><div class="meta"><span>${esc(c.name||"Client")}</span><span>${esc(dec[c.decision]||c.decision)}</span></div>`
      +(c.body?`<div class="text">${esc(c.body)}</div>`:"")+`</div></div>`).join("");
    if(!dlg.open)dlg.showModal();
    const session=shareCtx,view=location.href;
    const inlineDraft=document.getElementById("share-inline-unsent").value;
    paintShareInlineRecovery();
    window.OmniComposerRich?.onShareViewOpened?.({token,be,post:p,data:d,inlineDraft,
      isCurrent:()=>shareCtx===session&&location.href===view&&dlg.open,
      onRecoverNote:paintShareInlineRecovery,
      onUnavailable:revised=>shareUnavailable({revised,unsentBody:document.getElementById("share-comment").value})});
  }catch(e){if(seq===shareLoadSeq)shareUnavailable({retryable:true});}
  finally{clearTimeout(timer);}
}
let shareSending=false;
async function sendShareDecision(decision){
  if(!shareCtx||shareSending||(!shareCtx.knownPolicy&&decision!=="comment"))return; /* Cycle 9 (273) */
  const session=shareCtx,view=location.href,dialog=document.getElementById("share-dialog");
  const sameView=()=>shareCtx===session&&location.href===view&&dialog.open;
  shareFeedback("");
  const name=document.getElementById("share-name").value.trim(),commentEl=document.getElementById("share-comment");
  const unsentBody=commentEl.value,body=preserveText(unsentBody); /* Cycle 32 (800) */
  if(charCount(name)>80||charCount(body)>2000)return shareFeedback("Use at most 80 characters for the name and 2,000 for the comment.",true); /* Cycle 18 (490) */
  if((decision==="changes"||decision==="comment")&&!hasVisible(body)){
    commentEl.focus();return shareFeedback(decision==="changes"?"Describe what should change.":"Enter a comment first.",true);
  }
  if(hasBadChars(name)||hasBadChars(body))return shareFeedback("Remove hidden control characters from the name or comment.",true);
  shareSending=true;
  try{
    if(session.mayChange&&decision!=="comment"){
      const text=decision==="approve"?(session.dueNow
        ?"Approve this post? If the schedule is valid, it may become Ready and due immediately."
        :"Approve this post? If the schedule is valid, it may become Ready for publishing.")
        :"Request changes? If the post is Ready, it may return to Review.";
      if(!(await askConfirm(text,{safeDefault:true})))return;
    }
    if(!sameView())return;
    paintShareAvailability(true,session.knownPolicy);
    const ctrl=new AbortController();const timer=setTimeout(()=>ctrl.abort(),15000);
    let res,d;
    try{
      res=await fetch(session.be+"/api/share/"+encodeURIComponent(session.token)+"/comment",{
        method:"POST",signal:ctrl.signal,headers:{"Content-Type":"application/json"},
        body:JSON.stringify({name,body,decision})});
      d=await res.json().catch(()=>({}));
    }catch(err){
      if(err?.name==="AbortError")throw new Error("The server did not respond in time. Your text is still here; try again.");
      throw new Error("Review could not be saved. Your text is still here; try again.");
    }finally{clearTimeout(timer);}
    const revised=res.status===409&&d.code==="review_changed";
    if(revised||res.status===404||res.status===410){
      if(sameView())shareUnavailable({revised,unsentBody});
      return;
    }
    if(!sameView())return;
    if(!res.ok||d.ok!==true)throw new Error("Review could not be saved. Your text is still here; try again.");
    commentEl.value="";
    const notice=decision==="approve"?(d.approved_applied
      ?d.due_immediately?"Approved and due now. This does not confirm delivery.":"Approved. The post is Ready, not Posted."
      :"Approval recorded. The queue status is unchanged.")
      :decision==="changes"?(d.changes_applied?"Changes requested. The post returned to Review.":"Changes requested. The queue status is unchanged.")
      :"Comment saved.";
    if(sameView()){
      await openShareView(); /* Cycle 17 (468) + Cycle 27 (708) + Cycle 28 (718) */
      shareFeedback(notice+(document.getElementById("share-retry").hidden?"":" The refreshed review could not be loaded. Do not resubmit your decision."));
    }
  }catch(e){if(sameView())shareFeedback(e.message,true);}
  finally{shareSending=false;if(shareCtx)paintShareAvailability(true,shareCtx.knownPolicy);}
}
// Unsent feedback from a terminal response is recoverable only until this view closes.
document.getElementById("share-dialog").addEventListener("close",event=>{
  if(event.currentTarget.open)return;
  ++shareLoadSeq;
  shareCtx=null;
  window.OmniComposerRich?.clearShareInlineView?.();
  paintShareInlineRecovery();
  const comment=document.getElementById("share-comment");
  comment.value="";comment.readOnly=false;comment.hidden=true;comment.disabled=true;shareFeedback("");
});
renderOnboard();checkNotifications(false);openShareView();
setInterval(()=>{if(!document.hidden)checkNotifications(false);},3600000); /* Cycle 15 (421): page khula rahe to due ki khabar bhi ati hai, din mein aik dafa */

/* Cycle 8 (82): inline onclick khatam. All handler data-act se
   aik hi jagah chaltay hain, CSP mein unsafe-inline nahi hai.
   data-args JSON hai; $this/$value/$checked/$datasetT khaas nishaan hain. */
function toggleQueueFilter(el){
  const fields=document.getElementById("q-toolbar");
  fields.hidden=!fields.hidden;
  el.setAttribute("aria-expanded",String(!fields.hidden));
}
function closeDialog(id){const d=document.getElementById(id);if(d)d.close();}
function closeAndOpen(id,section){
  closeDialog(id);openSection(section);
  if(id==="more-sheet")document.getElementById("main")?.focus({preventScroll:true});
}
function openSettings(focusSignIn=false,setupFor=""){
  openSection("settings",{setupFor});
  if(focusSignIn===true)requestAnimationFrame(()=>{
    if(currentSection!=="settings")return;
    const input=document.getElementById(hostedPlanner&&document.getElementById("be-url").value===location.origin?"be-email":"be-url");
    if(input?.getClientRects().length){
      if(!setupFor||input.getBoundingClientRect().bottom>window.innerHeight-90)input.scrollIntoView({block:"center",behavior:"instant"});
      input.focus({preventScroll:true});
    }
  });
}
function focusComposerReview(){
  const title=document.getElementById("composer-review-title");
  title?.scrollIntoView({block:"center",behavior:"instant"});
  title?.focus({preventScroll:true});
}
// Keep one preview and its selected platform. On narrow layouts place it
// directly after the caption so optional editing tools do not bury it.
{
  const preview=document.getElementById("composer-preview");
  const mobile=document.getElementById("composer-preview-mobile"),desktop=document.getElementById("composer-preview-desktop");
  const wide=window.matchMedia("(min-width: 920px)");
  if(preview&&mobile&&desktop){
    const placePreview=()=>{
      const target=wide.matches?desktop:mobile;
      if(preview.parentElement===target)return;
      const restore=preview.contains(document.activeElement)?document.activeElement:null;
      target.append(preview);
      restore?.focus({preventScroll:true});
    };
    wide.addEventListener("change",placePreview);
    placePreview();
  }
}
function toggleAllTimes(){showAllTimes=!showAllTimes;renderBestTimes();}
function rememberPrev(el){el.dataset.prev=el.value;}
const ACTIONS={openManualQueueThread,toggleCalBestTimes,exportCalendarICS,clearCalFilters,calBestDay,scheduleCalDraftNextSlot,copyYoutubeTitle,prioritizeLocalDraft,openNewPost,focusOutreachRecord,chooseManualPublishing,saveOutreachToContacts,saveInboxToContacts,clearOutreachFilters,clearInboxFilters,reopenRequiredReview,focusOutreachBlocks,loadLatestPersonalDraft,keepThisPersonalDraft,cancelStatEdit,decideTeamReview,recordTeamOpinion,removeComposerMedia,downloadPostMedia,previewPostTeamVideo,downloadQueueSlide,openHostedCarousel,discardComposerDraft,openSettings,focusComposerReview,copyManualComment,copyPersonalImageAlt,clearQueueDate,replacePendingInvite,openAssigneeWorkspace,setQueueAssignee,toggleMyAssignments,openEmployeeFromComposer,sendToEmployee,transferPrimaryOwner,saveWhatsAppUrl,checkWhatsApp,toggleEmployeeForm,addEmployee,removeEmployee,editEmployee,filterByEmployee,openQueueDay,claimLocalData,clearLocalForNewUser,copyPendingInvite,pruneSelection,editBio,editBuiltinItem,editCustomItem,editInboxAccount,editOutreachDate,loadShareLinks,moveBio,reopenOnboard,revokeShareLink,setOutreachStatus,useMediaInComposer,loadConnections,loadPublishQueue,viewDeliveryStatus,useDeliveryActivityPost,recordUnpublishedAttempt,recordPublishedAttempt,loadTeam,pickPlatform,acceptInvite,addAccountConnect,addBio,addCustomItem,addInbox,addMediaLink,addOutreach,setOutreachBlock,blockOutreachByName,addPost,addStat,addTagSet,openComposerUtm,backendAuth,backendLogout,backendPull,backendPush,bestTime,bulkAdd,bulkCopy,bulkDelete,bulkStatus,calDay,calMove,cancelEdit,changePassword,changeRole,clearQueueFilters,clearSelect,closeAndOpen,closeDialog,connectPlatform,emailPendingInvite,copyAllPlatforms,copyBio,copyBioLink,copyPost,copyText,createWorkspace,cycleInbox,cycleStatus,debouncedRender,delBio,delCustomItem,delInbox,delMediaLink,delOutreach,delPost,delStat,disconnectPlatform,doCopySelected,dupPost,editOutreachNote,editPost,editPostResult,editStat,enableNotifications,exportAnalyticsCSV,exportCSV,exportData,focusStatForm,forgotPassword,hookHelp,importCSV,importData,inviteMember,loadMediaPreview,movePost,openCalPost,openSection,recyclePost,refreshLiveAnalytics,rememberPrev,removeMember,renderAccounts,renderCal,renderConnect,renderInbox,renderOutreach,renderPosts,renderStats,replyInbox,copyInboxReply,recordInboxReply,stopPostRepeat,resetWithToken,retryPublish,saveNote,selectAnalyticsPlatform,openShareView,sendShareDecision,setAnalyticsRange,setCalView,setQueueFilter,setQueueWorkspace,sharePostLink,showMorePosts,skipOnboard,switchWorkspace,toggleAllTimes,toggleMore,toggleQueueFilter,toggleRecycleOnly,stopAllRecycle,toggleSelect,useTemplate,verifyEmailFlow};
function runAction(el,suffix){
  // Cycle 9 (249/267): aik element par do kaam hon (note focus+change)
  // to doosra data-act2 hai, duplicate attribute browser ignore kar deta
  // tha aur note save hi nahi hota tha. Ghalat act/args par chup nahi,
  // toast mein saaf wajah ati hai, async ghalti bhi yahin pakri jati hai.
  const name=el.dataset["act"+(suffix||"")];
  const fn=ACTIONS[name];
  if(!fn){toast("Action unavailable ("+name+"). Refresh and try again.");return;}
  let args=[];
  try{args=JSON.parse(el.dataset["args"+(suffix||"")]||"[]")}
  catch(e){toast("This action is unavailable. Refresh and try again.");return;}
  if(!Array.isArray(args)){toast("This action is unavailable. Refresh and try again.");return;}
  args=args.map(a=>a==="$this"?el:a==="$value"?el.value:a==="$checked"?el.checked:a==="$datasetT"?el.dataset.t:a);
  try{
    const out=fn(...args);
    if(out&&typeof out.catch==="function")out.catch(err=>toast(err&&err.message?err.message:"The action failed. Try again."));
  }catch(err){toast(err&&err.message?err.message:"The action failed. Try again.");}
}
for(const [ev,sel,suffix] of [["click","[data-act][data-ev='click']",""],
    ["change","[data-act][data-ev='change']",""],["input","[data-act][data-ev='input']",""],
    ["focusin","[data-act][data-ev='focus']",""],["click","[data-act2][data-ev2='click']","2"],
    ["change","[data-act2][data-ev2='change']","2"],["input","[data-act2][data-ev2='input']","2"],
    ["focusin","[data-act2][data-ev2='focus']","2"]]){
  document.addEventListener(ev,e=>{const el=e.target.closest(sel);if(el)runAction(el,suffix);});
}
/* Dynamic bar/rang inline style ki jagah data-dyn se CSSOM par lagta hai,
   is liye style-src mein bhi unsafe-inline nahi chahiye. */
const DYN_ALLOWED_PROPS=new Set(["width","height","min-width","max-width","background","background-color","color","border-color","opacity","grid-template-columns"]);
const DYN_CUSTOM_PROP=/^--[a-z0-9-]+$/;
const DYN_BAD_VAL=/url\s*\(|expression\s*\(|@import|javascript:|\\|\/\*|[{}]/i;
function applyDynEl(el){
  const raw=el&&el.dataset?el.dataset.dyn:"";
  if(!raw)return;
  el.removeAttribute("data-dyn");
  for(const decl of String(raw).split(";")){
    const idx=decl.indexOf(":");
    if(idx<=0)continue;
    const prop=decl.slice(0,idx).trim().toLowerCase();
    const val=decl.slice(idx+1).trim();
    if(!val||DYN_BAD_VAL.test(val))continue;
    if(DYN_ALLOWED_PROPS.has(prop)||DYN_CUSTOM_PROP.test(prop))el.style.setProperty(prop,val);
  }
}
function applyDyn(root){
  (root.querySelectorAll?root.querySelectorAll("[data-dyn]"):[]).forEach(applyDynEl);
}
applyDyn(document);
new MutationObserver(ms=>ms.forEach(m=>m.addedNodes.forEach(n=>{
  if(n.nodeType===1){if(n.dataset&&n.dataset.dyn)applyDynEl(n);applyDyn(n);}
}))).observe(document.body,{childList:true,subtree:true});


function applyTryIt(){
  if(websiteDraftInFlight)return;
  const legacy=new URLSearchParams(location.search).has("try-text");
  if(!legacy&&location.hash!=="#composer")return;
  websiteDraftInFlight=true;
  return applyWebsiteDraft().finally(()=>{websiteDraftInFlight=false;});
}
async function applyWebsiteDraft(){
  /* Cycle 21 (570): website caption URL mein nahi bhejti, wahi
     browser ki session storage se ata hai; purana link phir bhi
     parha jata hai aur foran address se hat jata hai */
  let saved=null;
  try{saved=JSON.parse(sessionStorage.getItem("sm-try-caption")||"null");
    sessionStorage.removeItem("sm-try-caption");}catch(e){}
  const q=new URLSearchParams(location.search);
  if(!q.has("try-text")&&(!saved||location.hash!=="#composer"))return;
  const field=name=>String(saved?saved[name]||"":q.get("try-"+name)||"");
  const text=sliceChars(field("text"),70000); /* Cycle 22 (592) */
  const plat=resolvePlatform(field("platform")||"Instagram");
  const media=field("media").trim();
  const comment=sliceChars(field("comment"),plat?Math.min(5000,LIMITS[plat]):2200); /* Cycle 22 (592) + Cycle 25 (659) */
  history.replaceState(null,"",location.pathname+"#composer");
  const cleanComment=hasVisible(comment)?comment:"";
  if(!text.trim()&&!media&&!cleanComment)return; /* Cycle 31 (791) */
  openSection("composer");
  const details=document.createElement("textarea");
  details.readOnly=true;details.rows=4;details.setAttribute("aria-label","Website draft to copy");
  details.value=[text,media,cleanComment].filter(Boolean).join("\n\n");
  const recover=reason=>askConfirm(reason+" Copy the website text below before closing.",{details,okLabel:"Close"});
  const changed=()=>recover("The draft changed. Review the latest version before trying again.");
  const cleanMedia=media&&safeUrl(media).length<=500?safeUrl(media):""; /* Cycle 28 (725) */
  if(!plat||isMessageOnly(plat)||hasBadChars(text)||hasBadChars(cleanComment)||(!text.trim()&&!cleanMedia&&!cleanComment))
    return recover("Check the posting platform and content. No draft was replaced.");

  // The app loads before the media module. Do not overwrite a recovering
  // device file or silently attach the previous slides to the new caption.
  const snapshot=()=>JSON.stringify(collectComposerDraft());
  const session=backend.token,previous=personalDraftBase;
  if(session){
    await startupConnections;
    if(backend.token!==session||currentSection!=="composer"||!canResumeEntry())
      return recover("Compose requires a verified connection. No draft was replaced.");
  }
  const before=snapshot();
  if(document.getElementById("s-entry").classList.contains("active")){
    if(session)return changed();
    // The visitor has not yet chosen a storage mode. Do not silently place
    // trial text in localStorage (which would also bypass setup on reload).
    const manual=document.getElementById("entry-manual"),signIn=document.getElementById("entry-start");
    const pending=JSON.stringify({platform:plat,text,media,comment:cleanComment});
    try{sessionStorage.setItem("sm-try-caption",pending);}catch{}
    document.getElementById("entry-local-note").textContent="Continue with your "+plat+" draft in this browser. Nothing will be published.";
    const choice=await new Promise(resolve=>{
      function finish(choice){
        manual.removeEventListener("click",choose);signIn.removeEventListener("click",choose);
        websiteDraftDetour=null;
        resolve(choice);
      }
      function choose(event){
        if(event.currentTarget===manual&&currentSection==="composer"&&!needsWorkspaceSetup("composer"))finish("local");
        if(event.currentTarget===signIn&&entryTarget()==="composer")finish("sign-in");
      }
      websiteDraftDetour=()=>finish("detour");
      manual.addEventListener("click",choose);signIn.addEventListener("click",choose);
    });
    if(choice==="detour")return;
    try{if(sessionStorage.getItem("sm-try-caption")===pending)sessionStorage.removeItem("sm-try-caption");}catch{}
    if(choice==="sign-in")return recover("The website draft was not saved. Sign in and verify your connection first.");
  }
  const protectedDraft=()=>editId||addPostBusy||document.getElementById("p-workspace").value||
    (backend.token&&(sessionStorage.getItem(TEAM_DRAFT_ACTIVE_KEY)??sessionStorage.getItem(TEAM_DRAFT_KEY)));
  try{
    const legacy=localStorage.getItem("sm-composer-draft");
    const current=()=>currentSection==="composer"&&location.hash==="#composer"&&backend.token===session&&(!session||canResumeEntry())&&
      document.getElementById("s-composer").classList.contains("active")&&!needsWorkspaceSetup("composer")&&
      previous===personalDraftBase&&!personalDraftConflict&&!storageRecoveryPending&&readPersonalDraftRaw()===personalDraftBase&&
      localStorage.getItem("sm-composer-draft")===legacy&&snapshot()===before;
    if(!window.OmniComposerMedia&&document.readyState!=="complete")await new Promise(resolve=>document.addEventListener("DOMContentLoaded",resolve,{once:true}));
    if(!window.OmniComposerMedia?.draftReady||!await window.OmniComposerMedia.draftReady)
      return recover("Could not check the draft attachments. Review them in Compose.");
    if(protectedDraft())return recover("Finish your open edit or switch to a Personal draft first.");
    if(window.OmniComposerMedia.getItems().length||collectComposerDraft().mediaDropped)
      return recover("Save the draft with its attachment to Queue or remove the attachment in Compose first.");
    if(!current())return changed();
    if(previous||legacy||draftHasContent(collectComposerDraft())){
      if(!await askConfirm("Replace your Personal draft with this "+plat+" post? This clears the old caption, media, comments, schedule and destinations. Queued posts stay unchanged.",
        {safeDefault:true,okLabel:"Replace draft",details}))return;
      if(!current()||protectedDraft()||window.OmniComposerMedia.getItems().length)return changed();
    }
    // Commit first. A quota error must not change the old form, recipients or attachments.
    const draft=safeBackupDraft({platform:plat,text,comment:cleanComment,media:cleanMedia,tz:store.get("sm-tz","Asia/Karachi")});
    const savedAt=Date.now(),raw=JSON.stringify({...draft,savedAt});
    localStorage.setItem(PERSONAL_DRAFT_KEY,raw);
    personalDraftBase=raw;draftSavedAt=savedAt;draftSaveFault=false;composerChangedOnPage=true;
    applyComposerDraft(draft);renderNavCounts();
  }catch{
    return recover("This browser could not save the website draft. Check storage and try again.");
  }
  document.getElementById("p-text").focus();
  toast(!text.trim()
    ?"Sample media or comment added. Write a caption before scheduling."
    :media&&!cleanMedia
    ?"Sample caption added. The media link was invalid and was skipped."
    :"Personal draft saved. Choose an account and check the preview."); /* Cycle 31 (791) */
}
/* Basic-missing fixes (2026-12-12): wo items jo honi chahiye theen */
(function(){
  // Keep exact secondary recipients separate from the primary account.
  const crossSel=new Set(),recipients=Object.create(null);
  let showAllCross=false;
  const COMMON_CROSS=[...COMMON_PLATFORMS,"Facebook Group","WhatsApp Business"];
  const isCrossPlatform=name=>typeof name==="string"&&Object.hasOwn(LIMITS,name);
  const availableRecipients=platform=>{
    const candidates=PLATFORMS.filter(row=>basePlatform(row.name)===platform&&!isPlaceholderHandle(row.user)
      &&(!backend.token||!isUnconnectedStarterAccount(row))).map(row=>row.user);
    if(backend.token)candidates.push(...connections.filter(c=>c.platform===platform&&c.status==="connected").map(c=>c.handle));
    return candidates.filter((h,i)=>h&&candidates.findIndex(other=>sameAccount(h,other))===i);
  };
  const crossRestriction=()=>editId?"Cross-post applies to new posts, not edits."
    :document.getElementById("p-workspace").value?"Team posts use one account at a time."
    :document.getElementById("p-status").value==="posted"?"Posted records are for one account at a time. Choose Draft or Ready to queue side posts.":"";
  function applyCrossState(list,accounts){
    crossSel.clear();Object.keys(recipients).forEach(key=>delete recipients[key]);
    for(const name of Array.isArray(list)?list.slice(0,PLATFORM_DEFS.length):[]){
      if(!isCrossPlatform(name))continue;
      crossSel.add(name);
      if(accounts&&Object.hasOwn(accounts,name)&&typeof accounts[name]==="string"&&accounts[name].length<=240)recipients[name]=accounts[name];
    }
  }
  try{
    const draft=JSON.parse(localStorage.getItem("sm-composer-draft-v2")||"null");
    applyCrossState(window.__pendingCross||draft?.cross,window.__pendingCrossAccounts||draft?.crossAccounts);
  }catch(e){}
  function renderCross(){
    const box=document.getElementById("cross-chips"),targets=document.getElementById("cross-targets");
    if(!box||!targets)return;
    const cur=document.getElementById("p-platform").value,restriction=crossRestriction();
    const active=document.activeElement;
    const focused=box.contains(active)?active.dataset.cross:"";
    const focusedToggle=box.contains(active)&&active.dataset.crossToggle==="1";
    const focusedAccount=targets.contains(active)?active.dataset.crossAccount:"";
    crossSel.delete(cur);delete recipients[cur];
    document.getElementById("cross-hint").textContent=restriction||
      "Choose an account for each side post. WhatsApp messages are separate.";
    const visibleCross=showAllCross?PLATFORM_DEFS:PLATFORM_DEFS.filter(p=>COMMON_CROSS.includes(p.name)||crossSel.has(p.name)||p.name===cur);
    box.innerHTML=visibleCross.map(p=>{
      const on=crossSel.has(p.name),same=p.name===cur,disabled=same||!!restriction||isMessageOnly(p.name);
      return `<button type="button" class="chipbtn" aria-pressed="${on}" ${disabled?"disabled":""} data-cross="${esc(p.name)}">${esc(p.name)}${same?" (selected above)":isMessageOnly(p.name)?" (messages only)":""}</button>`;
    }).join("")+`<button type="button" class="chipbtn" aria-expanded="${showAllCross}" data-cross-toggle="1">${showAllCross?"Show fewer":"All "+PLATFORM_DEFS.length}</button>`;
    box.querySelectorAll("[data-cross]").forEach(b=>b.addEventListener("click",()=>{
      const name=b.dataset.cross;
      if(crossSel.has(name)){crossSel.delete(name);delete recipients[name];}
      else crossSel.add(name);
      renderCross();renderPreview();saveComposerDraft();
    }));
    box.querySelector("[data-cross-toggle]")?.addEventListener("click",()=>{
      showAllCross=!showAllCross;renderCross();
    });
    targets.innerHTML=[...crossSel].map(name=>{
      const options=availableRecipients(name);
      const selected=options.find(h=>sameAccount(h,recipients[name]));
      const old=recipients[name];
      const isStarter=h=>STARTER_ACCOUNTS.some(a=>basePlatform(a.name)===name&&sameAccount(a.user,h));
      const optionsHtml=options.map(h=>`<option value="${esc(h)}"${h===selected?" selected":""}>${esc(accountDisplayName(h))}${isStarter(h)?" (starter account)":""}</option>`).join("");
      const missing=old&&!selected?`<option value="" selected disabled>${esc(accountDisplayName(old))} (unavailable)</option>`:"";
      const cid="cross-acc-"+name.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
      return `<div class="field"><label class="flabel" for="${esc(cid)}">${esc(name)} account</label>
        <select id="${esc(cid)}" aria-label="${esc(name)} account" data-cross-account="${esc(name)}" ${restriction||isMessageOnly(name)?"disabled":""}>
          <option value="">${options.length?"Choose an account":"No account available"}</option>${missing}${optionsHtml}</select>
        ${!options.length?`<button type="button" class="plain" data-act="openSection" data-ev="click" data-args='["accounts"]'>Open accounts</button>`:""}
        ${name==="Facebook Group"?'<p class="hintline">Manual publishing only</p>':""}</div>`;
    }).join("");
    targets.querySelectorAll("[data-cross-account]").forEach(sel=>sel.addEventListener("change",()=>{
      if(sel.value)recipients[sel.dataset.crossAccount]=sel.value;else delete recipients[sel.dataset.crossAccount];
      renderPreview();saveComposerDraft();
    }));
    renderExtraVariants();
    if(focused)[...box.querySelectorAll("[data-cross]")].find(b=>b.dataset.cross===focused&&!b.disabled)?.focus({preventScroll:true});
    else if(focusedToggle)box.querySelector("[data-cross-toggle]")?.focus({preventScroll:true});
    if(focusedAccount)[...targets.querySelectorAll("[data-cross-account]")].find(b=>b.dataset.crossAccount===focusedAccount&&!b.disabled)?.focus({preventScroll:true});
  }
  for(const field of ["p-workspace","p-status"])document.getElementById(field).addEventListener("change",()=>{if(field==="p-workspace"){pendingAssigneeChoice=null;renderComposerAssignee();}renderCross();renderPreview();paintComposerReview();});
  window.__renderCross=renderCross;
  window.__crossSelection=()=>[...crossSel];
  window.__crossRecipients=()=>({...recipients});
  window.__crossRecipientFor=name=>availableRecipients(name).find(h=>sameAccount(h,recipients[name]))||"";
  window.__setCrossSelection=(list,accounts)=>{applyCrossState(list,accounts);renderCross();};
  window.__clearCrossSelection=()=>{applyCrossState([],{});renderCross();};
  window.__planCrossPost=data=>{
    const copies=[],issues=[];
    if(data.status==="posted"&&crossSel.size)
      return {copies,issues:["side posts cannot be marked Posted together"]};
    for(const name of crossSel){
      if(name===data.platform)continue;
      if(isMessageOnly(name)){issues.push(name+" is for messages, not queue posts");continue;}
      const account=availableRecipients(name).find(handle=>sameAccount(handle,recipients[name]));
      if(!account){issues.push(name+" needs an available account");continue;}
      if(data.status==="ready"&&!canUseReadyAccount(name,account)){
        issues.push(name+" needs a confirmed connection");continue;
      }
      const caption=captionChoice(name,data.text,data.variants).text;
      if(data.status==="ready"&&captionLength(name,caption)>LIMITS[name]){
        issues.push(name+" caption exceeds the limit");continue;
      }
      /* Cycle 29 (741): validate the first comment on each Ready destination. */
      if(data.status==="ready"&&charCount(data.comment||"")>firstCommentLimit(name)){
        issues.push(name+" first comment exceeds the limit");continue;
      }
      if(posts.some(p=>p.platform===name&&sameAccount(p.account,account)&&effectiveVariant(p)===caption
        &&p.date===data.date&&(p.time||"")===(data.time||"")&&p.timezone===data.timezone)){
        issues.push(name+" has the same post and time");continue;
      }
      if(posts.length+1+copies.length>=5000){issues.push(name+" has no room in the queue");continue;}
      copies.push({platform:name,account});
    }
    return {copies,issues};
  };
  // 2) Account edit/add: handles hardcode thay, naya user apna likh hi nahi sakta tha
  /* Cycle 29 (742): handle link, sirf @, ya ?/# wala nahi hota */
  const validHandle29=h=>{const s=String(h||"").trim();
    return !!s&&charCount(s)<=120&&!hasBadChars(s)&&!!normHandle(s)&&!invisibleHandle(s) /* Cycle 31 (775) */
      &&!/^(https?:|www\.)/i.test(s)&&!badHandleShape(s);}; /* Cycle 35 (868) + Cycle 37 (896/901) */
  window.validHandle29=validHandle29;
  let overridesBase;
  let overrides=store.get("sm-account-overrides",{},raw=>{overridesBase=raw;});
  const customAccounts=store.get("sm-custom-accounts",[]);
  /* Cycle 15 (407): kharab/anjaan account record list aur sync
     dono nahi girata, sirf asal platform wala saaf record chalta hai */
  (Array.isArray(customAccounts)?customAccounts:[]).slice(0,100).forEach(c=>{
    if(!c||typeof c.name!=="string"||typeof c.user!=="string")return;
    const plat=resolvePlatform(basePlatform(c.name));
    if(!plat||!validHandle29(c.user)||hasBadChars(c.name)||!hasVisible(c.name))return; /* Cycle 31 (775) */ /* Cycle 29 (742) */
      const clean={name:plat+" — "+c.user.trim().replace(/^@+/,""),user:c.user.trim(), /* Cycle 21 (558) */
      url:safeUrl(c.url)||"",color:/^#[0-9a-f]{6}$/i.test(c.color||"")?c.color:"#888"};
    if(!PLATFORMS.some(p=>p.name===clean.name&&normHandle(p.user)===normHandle(clean.user)))PLATFORMS.push(clean);});
  Object.entries(overrides&&typeof overrides==="object"?overrides:{}).forEach(([i,v])=>{
    if(PLATFORMS[+i]&&v&&typeof v.name==="string"&&typeof v.user==="string"
      &&v.name.length<=120&&validHandle29(v.user)&&!hasBadChars(v.name)&&hasVisible(v.name)){ /* Cycle 31 (775) */ /* Cycle 29 (742) */
      const plat=basePlatform(PLATFORMS[+i].name);
      PLATFORMS[+i].name=v.name.startsWith(plat)?v.name:plat+" — "+v.name;
      PLATFORMS[+i].user=v.user.trim();}});
  // Poori accounts list save hoti hai taake delete/edit/add reload par
  // waisa hi rahe, index walay puranay record idhar udhar na hon.
  try{const savedList=store.get("sm-accounts-list",null,raw=>{browserAccountListBase=raw;});
    if(Array.isArray(savedList)&&savedList.length<=100){
      const seenAcc=new Set(); /* Cycle 29 (742) */
      const cleanList=savedList.filter(c=>c&&typeof c.name==="string"&&typeof c.user==="string"
        &&c.name.length<=120&&validHandle29(c.user)&&!hasBadChars(c.name)&&hasVisible(c.name)&&resolvePlatform(basePlatform(c.name))) /* Cycle 31 (775) */
        .map(c=>({name:c.name,user:c.user.trim(),url:safeUrl(c.url)||"",
          color:/^#[0-9a-f]{6}$/i.test(c.color||"")?c.color:"#888"}))
        .filter(c=>{const k=basePlatform(c.name)+"|"+normHandle(c.user);
          if(seenAcc.has(k))return false;seenAcc.add(k);return true;});
      if(!savedList.length||cleanList.length)PLATFORMS.splice(0,PLATFORMS.length,...cleanList); /* Preserve intentional empty lists, not wholly corrupt lists. */
    }}catch(e){}
  const accountRecords=accounts=>accounts.map(p=>({name:p.name,user:p.user,url:p.url||"",color:p.color||"#888"}));
  const persistAccounts=()=>{
    const rows=accountRecords(PLATFORMS);
    if(!store.set("sm-accounts-list",rows))return false;
    browserAccountListBase=JSON.stringify(rows);
    return true;
  };
  const accountStorageSnapshot=()=>["sm-accounts-list","sm-custom-accounts"].map(key=>localStorage.getItem(key));
  // Only the local account directory can mutate these indexed records. Compare
  // the stored list to what this tab loaded, not to what happens to be saved now.
  function accountMutationCurrent(i,account,expected,{checkNotes=false,checkMarks=false,checkOverrides=false}={}){
    const mapsMatch=(key,current,normalize)=>{
      const raw=localStorage.getItem(key),saved=raw===null?{}:JSON.parse(raw);
      if(!saved||typeof saved!=="object"||Array.isArray(saved))throw new Error("Unreadable account metadata");
      const actual=normalize(saved);
      return Object.keys(actual).length===Object.keys(current).length
        &&Object.entries(current).every(([k,v])=>Object.hasOwn(actual,k)&&actual[k]===v);
    };
    try{
      if(checkOverrides&&(!overrides||typeof overrides!=="object"||Array.isArray(overrides)))
        throw new Error("Unreadable account edit metadata");
      if(currentSection==="accounts"&&PLATFORMS[i]===account&&expected===browserAccountListBase
        &&localStorage.getItem("sm-accounts-list")===expected
        &&(!checkNotes||mapsMatch("sm-notes",notes,sanitizeNotes))
        &&(!checkMarks||mapsMatch("sm-connected",connected,sanitizeConnected))
        &&(!checkOverrides||localStorage.getItem("sm-account-overrides")===overridesBase))return true;
      toast("Saved accounts or their details changed. Reload Accounts before trying again.");
    }catch{toast("Could not check saved account details. Nothing changed.");}
    return false;
  }
  function saveAccountMutation(rows,details){
    const records=accountRecords(rows);
    if(!persistRows([["sm-accounts-list",records],...details]))return false;
    browserAccountListBase=JSON.stringify(records);
    return true;
  }
  document.addEventListener("click",async e=>{
    const db=e.target.closest("[data-delete-account]");
    if(db){const i=+db.dataset.deleteAccount,p=PLATFORMS[i],expected=browserAccountListBase;
      const affected={checkNotes:true,checkMarks:true};
      if(!p||!accountMutationCurrent(i,p,expected,affected))return;
      if(!(await askConfirm("Remove "+p.name+" ("+accountDisplayName(p.user)+")? Existing posts and outreach keep this handle. Only the account list will change.")))return;
      if(!accountMutationCurrent(i,p,expected,affected))return;
      // Cycle 35 (869): keep nonnumeric note keys; shift only indexed account notes.
      const newNotes=Object.create(null);
      Object.entries(notes).forEach(([k,v])=>{const idx=/^\d+$/.test(k)?+k:NaN;
        if(!Number.isInteger(idx))newNotes[k]=v;else if(idx<i)newNotes[idx]=v;else if(idx>i)newNotes[idx-1]=v;});
      const newMarks={...connected};
      delete newMarks[connKey(basePlatform(p.name),p.user)];
      if(!saveAccountMutation(PLATFORMS.filter((_,index)=>index!==i),[["sm-notes",newNotes],["sm-connected",newMarks]]))return;
      PLATFORMS.splice(i,1);notes=newNotes;connected=newMarks;
      renderAccounts();renderConnect();refreshAccountDropdowns();renderNavCounts();
      toast("Account removed.");return;}
    const eb=e.target.closest("[data-edit-account]");
    if(eb){const i=+eb.dataset.editAccount,p=PLATFORMS[i],expected=browserAccountListBase;
      if(!p||!accountMutationCurrent(i,p,expected,{checkOverrides:true}))return;
      const name=await askPrompt("Account name",p.name);if(name===null)return;
      const userRaw39=await askPrompt("Handle / username",isPlaceholderHandle(p.user)?"":p.user);if(userRaw39===null)return;
      const user=userRaw39.trim();
      if(!name.trim()||!user.trim()||!hasVisible(name))return toast("Enter a visible name and handle."); /* Cycle 31 (775) */
      if(charCount(name.trim())>80||charCount(user.trim())>120) /* Cycle 18 (490) */return toast("Use at most 80 characters for the name and 120 for the handle.");
      if(hasBadChars(name)||!validHandle29(user))return toast("Enter a handle, not a URL or an empty @."); /* Cycle 29 (742) */
      /* Cycle 16 (440): edit se duplicate account nahi banta */
      if(PLATFORMS.some((x,j)=>j!==i&&basePlatform(x.name)===basePlatform(p.name)&&normHandle(x.user)===normHandle(user))
        ||connections.some(c=>c.platform===basePlatform(p.name)&&normHandle(c.handle)===normHandle(user)
          &&normHandle(c.handle)!==normHandle(p.user)))
        return toast("This account is already on the list.");
      /* Cycle 15 (407): naam badalne se platform nahi tootta, warna
         sync aur connect dono this account ko pehchante hi nahi thay */
      const platName=basePlatform(p.name);
      const sameIdentity=sameAccount(p.user,user);
      const suggestedUrl=sameIdentity?profileUrl(p):profileUrl({name:platName,user,url:""});
      const urlInput=await askPrompt("Exact HTTPS profile URL (optional)",suggestedUrl);
      if(urlInput===null)return;
      if(!accountMutationCurrent(i,p,expected,{checkMarks:!sameIdentity,checkOverrides:true}))return;
      const webUrl=urlInput.trim()?safeUrl(urlInput):"";
      if(urlInput.trim()&&(!webUrl||!webUrl.startsWith("https:")||webUrl.length>500))
        return toast("Enter a full HTTPS profile URL, or leave it blank.");
      if(webUrl&&!profileMatchesHandle(platName,user,webUrl))return toast("The profile URL must match the selected platform and handle.");
      const changed={...p,name:name.trim().startsWith(platName)?name.trim():platName+" — "+name.trim(),user,url:webUrl};
      const previousKey=connKey(platName,p.user);
      // Cycle 21 (571): move only this browser's local mark to the renamed handle.
      let newMarks=connected;
      if(!sameIdentity&&connected[previousKey]){
        newMarks={...connected};delete newMarks[previousKey];newMarks[connKey(platName,user)]=true;
      }
      const override={name:changed.name,user:changed.user};
      const newOverrides={...overrides,[i]:override};
      const details=[["sm-account-overrides",newOverrides]];
      if(newMarks!==connected)details.push(["sm-connected",newMarks]);
      if(!saveAccountMutation(PLATFORMS.map((row,index)=>index===i?changed:row),details))return;
      Object.assign(p,changed);connected=newMarks;
      overrides=newOverrides;overridesBase=JSON.stringify(newOverrides);
      renderAccounts();renderConnect();refreshAccountDropdowns();toast("Account updated.");return;}
    const addAccount=e.target.closest("#composer-add-account,#in-add-account");
    if(addAccount){
      const fromComposer=addAccount.id==="composer-add-account",fromInbox=addAccount.id==="in-add-account";
      const inboxCapture=fromInbox?inboxCaptureSnapshot():null;
      const composerTarget=()=>JSON.stringify([currentSection,editId,document.getElementById("p-workspace").value]);
      const composeCapture=fromComposer?composerTarget():null,composeBase=browserAccountListBase;
      const composeConflict=()=>toast("Account list changed. Copy your draft before reloading to add the account.");
      const checkComposerAdd=()=>{
        if(!fromComposer)return true;
        if(composeCapture!==composerTarget()){
          toast("You switched drafts. No account was added.");return false;
        }
        try{
          if(composeBase!==browserAccountListBase||localStorage.getItem("sm-accounts-list")!==composeBase){
            composeConflict();return false;
          }
        }catch{toast("Could not read saved accounts. Your draft is still here.");return false;}
        return true;
      };
      if(!checkComposerAdd())return;
      let accountStorage=null,inboxCustomAccounts=null;
      if(fromInbox){
        if(!inboxCapture||askResolve||!canUseManualInbox())return;
        try{
          accountStorage=accountStorageSnapshot();
          const saved=JSON.parse(accountStorage[0]??"null");
          inboxCustomAccounts=JSON.parse(accountStorage[1]??"[]");
          if(!Array.isArray(inboxCustomAccounts)||inboxCustomAccounts.length>100
            ||saved!==null&&(!Array.isArray(saved)||saved.length>100))throw new Error("Invalid accounts");
          if(saved&&JSON.stringify(accountRecords(saved))!==JSON.stringify(accountRecords(PLATFORMS)))
            return toast("Account list changed. Copy your message before reloading to add the account.");
        }catch{return toast("Could not read saved accounts. Your message is still here.");}
      }
      const plat=fromInbox?document.getElementById("in-platform").value
        :await askChoice("Choose a platform",fromComposer?document.getElementById("p-platform").value:"",PLATFORM_DEFS.map(d=>d.name));if(!plat)return;
      const userRaw39=await askPrompt(fromInbox?plat+" receiving handle, e.g. @yourbrand":"Handle or username, e.g. @yourbrand","");if(userRaw39===null)return;
      const checkInboxAdd=()=>{
        if(!fromInbox)return true;
        if(inboxCapture!==inboxCaptureSnapshot()){toast("Inbox setup changed. No account was added.");return false;}
        try{
          if(accountStorageSnapshot().some((value,i)=>value!==accountStorage[i])){
            toast("Account list changed. Copy your message before reloading to add the account.");return false;
          }
        }catch{toast("Could not read saved accounts. Your message is still here.");return false;}
        return true;
      };
      if(!checkInboxAdd()||!checkComposerAdd())return;
      const user=userRaw39.trim();
      if(!plat.trim()||!user.trim())return toast("Enter both a platform and a handle.");
      const resolved=resolvePlatform(plat);
      /* Cycle 15 (407): anjaan platform wala account connect bhi
         nahi hota tha aur sync bhi girata tha, saaf mana hai */
      if(!resolved)return toast("Choose a supported platform, such as Instagram.");
      if(charCount(user.trim())>120) /* Cycle 18 (490) */return toast("Use 120 characters or fewer for the handle.");
      if(!validHandle29(user)||fromInbox&&isPlaceholderHandle(user))return toast("Enter a handle, not a URL or an empty @."); /* Cycle 29 (742) */
      const duplicateAccount=()=>PLATFORMS.some(p=>basePlatform(p.name)===resolved&&normHandle(p.user)===normHandle(user))
        ||connections.some(c=>c.platform===resolved&&normHandle(c.handle)===normHandle(user));
      if(duplicateAccount())return toast("This account is already on the list.");
      const def=PLATFORM_DEFS.find(d=>d.name===resolved);
      const acc={name:resolved+" — "+user.trim().replace(/^@+/,""),user:user.trim(),url:"",color:def?def.color:"#888"}; /* Cycle 21 (558) */
      if(acc.name.length>120)acc.name=resolved;
      acc.url=profileUrl(acc)||"";
      if(!acc.url){
        const raw=await askPrompt("Exact account profile URL (optional)","");
        if(raw===null)return;
        if(raw.trim()){
          const url=safeUrl(raw);
          if(!url||!url.startsWith("https:")||url.length>500)return toast("Enter a full HTTPS profile URL, or leave it blank.");
          if(!profileMatchesHandle(resolved,user,url))return toast("The profile URL must match the selected platform and handle.");
          acc.url=url;
        }
      }
      if(!checkInboxAdd()||!checkComposerAdd())return;
      if(duplicateAccount())return toast("This account is already on the list.");
      if(PLATFORMS.length>=100)return toast("The account list is full. Remove an unused account in Social accounts.");
      if(fromInbox&&!canUseManualInbox({write:true}))return;
      if(fromComposer){
        try{
          if(!writeBrowserAccountList(accountRecords([...PLATFORMS,acc]),composeBase))return composeConflict();
        }catch{return toast("Could not save the account. Your draft is still here.");}
        PLATFORMS.push(acc);
      }else{
        PLATFORMS.push(acc);
        if(!persistAccounts()){PLATFORMS.pop();
          renderAccounts();renderConnect();refreshAccountDropdowns();
          return toast("Could not save the account. It was not added.");}
      }
      const savedCustom=fromInbox?inboxCustomAccounts:Array.isArray(customAccounts)?customAccounts:[];
      savedCustom.push(acc);store.set("sm-custom-accounts",savedCustom);
      if(fromInbox&&Array.isArray(customAccounts))customAccounts.splice(0,customAccounts.length,...savedCustom);
      renderAccounts();
      renderConnect();refreshAccountDropdowns();
      if(fromInbox){
        const select=document.getElementById("in-account");
        select.value=inboxAccounts(resolved).find(h=>sameAccount(h,user))||"";
        select.focus();
        toast("Receiving account saved and selected. Not connected to a provider.");return;
      }
      if(fromComposer){
        pickPlatform(resolved);
        renderAccountSelect(user);
        markPersonalComposerDestination();
        saveComposerDraft();
        document.getElementById("p-account").focus();
      }
      toast("Account saved and selected for this post. It is not connected to a provider.");return;}
    if(e.target.closest("#nav-settings")){openSettings();return;}
    if(e.target.id==="reset-data-btn"){
      if(!(await askConfirm("Clear all local posts, outreach and analytics records? Export a backup first if you need one.")))return;
      if(!(await askConfirm("Clear local data permanently? This cannot be undone.")))return;
      Object.keys(localStorage).filter(k=>k.startsWith("sm-")).forEach(k=>localStorage.removeItem(k));
      await purgeLocalMediaStorage();
      toast("Local data cleared. Reloading the page.");setTimeout(()=>location.reload(),700);return;}

    if(["ws-rename-btn","ws-leave-btn","ws-delete-btn","delete-account-btn"].includes(e.target.id)){
      const btn=e.target,actionId=btn.id;
      if(["ws-rename-btn","ws-delete-btn"].includes(actionId)&&workspaceRole(workspaceId)!=="owner")return toast("Only the workspace owner can make this change.");
      if(!backend.token)return toast("Sign in to the server first.");
      await withBusy(btn,async()=>{
        try{
          if(actionId==="delete-account-btn"){
            const pass=await askPrompt("Enter your password to delete this account.","","password"); /* Cycle 16 (432) */if(pass===null)return;
            if(!(await askConfirm("Permanently delete your server account and its server data?")))return;
            await beFetch("/api/auth/me",{method:"DELETE",body:JSON.stringify({password:pass})});
            clearOutgoingInvites(inviteScope());
            backend.token="";clearWorkspaceSession();
            const signedOutRemembered=beSave();
            if(!signedOutRemembered)try{localStorage.removeItem("sm-backend");}catch{}
            connected={};store.set("sm-connected",connected);
            try{localStorage.removeItem("sm-sync-hashes");}catch{}
            syncIdle();renderConnect();renderTeam();paintSyncBanner(true);
            beStatus("Account removed. Personal records remain on this device.");
            toast("Account removed.");return;
          }
          if(!workspaceId)return toast("Select a workspace first.");
          const selectedWs=workspaceId,selectedScope=inviteScope();
          if(actionId==="ws-rename-btn"){
            const curWs=workspaces.find(w=>w.id===selectedWs);
            const name=await askPrompt("New workspace name",curWs?curWs.name:"");if(name===null||!name.trim())return; /* Cycle 15 (423) */
            if(selectedWs!==workspaceId||selectedScope!==inviteScope())return;
            await beFetch("/api/workspaces/"+selectedWs,{method:"PUT",body:JSON.stringify({name:name.trim()})});
            toast("Name updated.");
          }else if(actionId==="ws-leave-btn"){
            if(onlyWorkspaceOwner())return toast("Promote another owner before leaving.");
            if(!(await askConfirm("Leave "+workspaceName(selectedWs)+"? Your assigned posts, workspace connections and share links will be cleared. You’ll need an invitation to rejoin.",{safeDefault:true})))return;
            if(selectedWs!==workspaceId||selectedScope!==inviteScope())return;
            await beFetch("/api/workspaces/"+selectedWs+"/leave",{method:"POST",body:"{}"});
            toast("You left "+workspaceName(selectedWs)+".");
          }else{
            if(!(await askConfirm("Delete this workspace? Members lose access, its social accounts disconnect and its share links stop working. Posts become personal, and ready posts become drafts.")))return; /* Cycle 15 (400/423) */
            if(selectedWs!==workspaceId||selectedScope!==inviteScope())return;
            await beFetch("/api/workspaces/"+selectedWs,{method:"DELETE"});
            toast("Workspace deleted.");
          }
          if(actionId!=="ws-rename-btn"&&workspaceId===selectedWs){workspaceId=null;void window.OmniAutomationsUI?.loadCustomers();try{localStorage.removeItem("sm-workspace-id");}catch(e){}}
          await loadTeam();
        }catch(err){toast(err.message);}
      });
      return;}
    if(e.target.id==="slot-save"){
      /* Cycle 39 (950): 9am 1pm, 09:00;13:00 aur space walay waqt
         bhi asal queue waqt hain, 9:00 PM beech se nahi toot-ta */
      const slotRaw39=document.getElementById("slot-times").value;
      const parts=(slotRaw39.match(/\d{1,2}(?:[:.hH][0-5]\d)?\s*[AaPp][Mm]|\d{1,2}[:.hH][0-5]\d/g)||[])
        .concat(slotRaw39.replace(/\d{1,2}(?:[:.hH][0-5]\d)?\s*[AaPp][Mm]|\d{1,2}[:.hH][0-5]\d/g," ")
          .split(/[,;\s]+/).map(x=>x.trim()).filter(Boolean));
      const badParts=parts.filter(x=>!normTime(x)); /* Cycle 37 (908) + Cycle 38 (935) */
      const v=[...new Set(parts.map(x=>normTime(x)).filter(Boolean))].sort().slice(0,24); /* Cycle 16 (437): 99:99 nahi chalta */
      if(!v.length)return toast("Enter times in this format: 09:00, 13:00, 19:00.");
      const key=document.getElementById("slot-scope").value;
      if(key){
        const account=queueTimeAccounts().get(key);
        if(!account)return toast("Choose an available Personal account.");
        const days=dayFields.filter(row=>row.checkbox.checked).map(row=>row.day);
        if(!days.length){
          queueDays.querySelector("input").focus();
          return toast("Choose at least one posting day.");
        }
        const daySlots={};
        for(const {day,name,checkbox,input} of dayFields){
          if(!checkbox.checked||!input.value.trim())continue;
          const parts=input.value.trim().replace(/(\d)\s+([ap]m)\b/gi,"$1$2").split(/[,;\s]+/);
          const clean=cleanQueueDaySlots({[day]:parts},days);
          if(!clean){
            dayDetails.open=true;
            input.setAttribute("aria-invalid","true");
            dayError.textContent=name+": enter up to 24 times, for example 09:00, 13:00. Clear the field to use the usual times.";
            input.focus();
            return;
          }
          daySlots[day]=clean[day];
        }
        const others=readAccountQueueTimes().filter(entry=>connKey(entry.platform,entry.account)!==key);
        if(others.length>=100)return toast("Remove an account schedule before adding a new one.");
        const schedule={...account,slots:v,...(days.length<7?{days}:{}),...(Object.keys(daySlots).length?{daySlots}:{})};
        if(!store.set(ACCOUNT_QUEUE_TIMES_KEY,[...others,schedule]))return;
      }else if(!store.set("sm-queue-slots",v))return;
      renderSlotSettings(true);renderSlotHint();
      toast("Queue time slots saved."+(badParts.length?" Invalid times were not saved: "+badParts.slice(0,5).join(", "):"")
        +(parts.filter(x=>normTime(x)).length>24?". Only the first 24 time slots were saved.":""));return;}
    if(e.target.id==="slot-default"){
      const key=document.getElementById("slot-scope").value;
      if(!key||!queueTimeAccounts().has(key))return;
      const entries=readAccountQueueTimes().filter(entry=>connKey(entry.platform,entry.account)!==key);
      if(!store.set(ACCOUNT_QUEUE_TIMES_KEY,entries))return;
      renderSlotSettings(true);renderSlotHint();
      toast("This account now uses the default queue times.");
      document.getElementById("slot-scope").focus();
      return;
    }
    if(e.target.id==="queue-slot-btn"){
      const slotTz=(document.getElementById("p-tz")||{}).value||"Asia/Karachi";
      const slotPlat=document.getElementById("p-platform").value;
      const accountField=document.getElementById("p-account");
      const slotAccount=accountField.value||"";
      if(!slotAccount||isPlaceholderHandle(slotAccount)){
        accountField.focus();
        return toast("Choose an account to find its next queue time.");
      }
      const slotWorkspace=composerAssigneeScope();
      const slot=nextConfiguredQueueTime(slotPlat,slotAccount,slotWorkspace,slotTz,editId);
      if(!slot)return toast(NO_OPEN_QUEUE_SLOT);
      const {date,time}=slot;
      document.getElementById("p-date").value=date;document.getElementById("p-time").value=time;
      clearChangedComposerFieldError("p-date","p-time");paintTzHint();renderPreview();paintComposerReview();saveComposerDraft();toast("Queue time selected: "+date+" "+time);return;}
  });
  const queueDays=document.createElement("fieldset");
  queueDays.className="queue-weekdays";
  queueDays.id="slot-days";
  queueDays.hidden=true;
  const legend=document.createElement("legend");
  legend.textContent="Posting days";
  const dayOptions=document.createElement("div");
  dayOptions.className="queue-weekday-options";
  const dayDetails=document.createElement("details"),daySummary=document.createElement("summary");
  const dayHelp=document.createElement("p"),dayError=document.createElement("p");
  dayHelp.id="slot-day-help";dayHelp.className="hintline";
  dayHelp.textContent="Set separate times, for example 09:00, 13:00. Leave a day blank to use the usual times below.";
  dayError.id="slot-day-error";dayError.className="field-error";dayError.setAttribute("role","alert");
  dayDetails.append(daySummary,dayHelp);
  const dayFields=QUEUE_WEEKDAYS.map(([day,short,name])=>{
    const label=document.createElement("label"),checkbox=document.createElement("input");
    checkbox.type="checkbox";checkbox.value=String(day);
    checkbox.setAttribute("aria-label",name);
    label.append(checkbox,document.createTextNode(short));
    dayOptions.append(label);
    const field=document.createElement("label"),input=document.createElement("input");
    field.className="queue-day-time";input.id="slot-day-"+day;
    input.setAttribute("aria-describedby","slot-day-help slot-day-error");
    field.append(name+" times",input);dayDetails.append(field);
    checkbox.addEventListener("change",updateDayFields);
    input.addEventListener("input",updateDayFields);
    return {day,short,name,checkbox,field,input};
  });
  function updateDayFields(){
    dayError.textContent="";
    const customDays=[];
    for(const {short,checkbox,field,input} of dayFields){
      field.hidden=input.disabled=!checkbox.checked;
      input.removeAttribute("aria-invalid");
      if(checkbox.checked&&input.value.trim())customDays.push(short);
    }
    dayDetails.hidden=!dayFields.some(row=>row.checkbox.checked);
    daySummary.textContent="Different times by day"+(customDays.length?" · "+customDays.join(", "):"");
  }
  const usualLabel=document.createElement("label");
  usualLabel.className="flabel";usualLabel.htmlFor="slot-times";usualLabel.textContent="Usual times";
  dayDetails.append(dayError);
  queueDays.append(legend,dayOptions,dayDetails,usualLabel);
  document.getElementById("slot-times").parentElement.before(queueDays);
  for(const {input} of dayFields)onEnter(input.id,()=>document.getElementById("slot-save").click());
  function renderSlotSettings(force=false){
    const sel=document.getElementById("slot-scope"),input=document.getElementById("slot-times");
    const options=queueTimeAccounts(),cur=options.has(sel.value)?sel.value:"";
    sel.replaceChildren(new Option("Default for this browser",""),
      ...[...options].map(([key,entry])=>new Option(entry.platform+" · "+entry.account,key)));
    sel.value=cur;
    const entry=options.get(cur),plan=queueTimePlan(entry?.platform,entry?.account,"");
    queueDays.hidden=!entry;
    if(force||input.dataset.scope!==cur||!input.dataset.loaded){
      input.value=plan.slots.join(", ");input.dataset.scope=cur;input.dataset.loaded="1";
      for(const row of dayFields){
        row.checkbox.checked=!plan.custom?.days||plan.custom.days.includes(row.day);
        row.input.value=plan.custom?.daySlots?.[row.day]?.join(", ")||"";
      }
      dayDetails.open=!!plan.custom?.daySlots;
      updateDayFields();
    }
    document.getElementById("slot-default").hidden=!plan.custom;
    document.getElementById("slot-source").textContent=cur
      ?plan.custom?"These times apply only to this Personal account.":"Uses the default times. Save here to override them."
      :"Used by accounts without an override and by Team Composer on this browser.";
  }
  function renderSlotHint(){
    const platform=document.getElementById("p-platform").value,account=document.getElementById("p-account").value;
    const workspace=composerAssigneeScope(),tz=document.getElementById("p-tz");
    const plan=queueTimePlan(platform,account,workspace);
    const hint=document.getElementById("slot-hint");
    if(!hint)return;
    let pattern=plan.slots.join(", ");
    if(plan.custom?.daySlots){
      const groups=new Map();
      for(const [day,short] of QUEUE_WEEKDAYS){
        if(plan.custom.days&&!plan.custom.days.includes(day))continue;
        const times=(plan.custom.daySlots[day]||plan.slots).join(", ");
        if(!groups.has(times))groups.set(times,[]);
        groups.get(times).push(short);
      }
      pattern=[...groups].map(([times,days])=>days.join(", ")+" "+times).join(" · ");
    }else if(plan.custom?.days){
      pattern+=" · "+QUEUE_WEEKDAYS.filter(([day])=>plan.custom.days.includes(day)).map(([,short])=>short).join(", ");
    }
    hint.textContent=(plan.custom?"Account times":workspace?"Browser default for Team":"Default times")
      +": "+pattern+" · "+(tz.selectedOptions[0]?.textContent||tz.value)+". Manage in Settings.";
  }
  window.__queueTimeHint=renderSlotHint;
  window.__queueTimeSettings=renderSlotSettings;
  document.getElementById("slot-scope").addEventListener("change",()=>renderSlotSettings(true));
  document.getElementById("s-composer").addEventListener("change",e=>{
    if(["p-account","p-platform","p-workspace","p-tz"].includes(e.target.id))renderSlotHint();
  });
  window.addEventListener("storage",e=>{
    if(e.key==="sm-queue-slots"||e.key===ACCOUNT_QUEUE_TIMES_KEY){
      renderSlotHint();
      const input=document.getElementById("slot-times");
      if(document.activeElement!==input&&!queueDays.contains(document.activeElement))renderSlotSettings(true);
    }
  });
  const fileEl=document.getElementById("p-media-file");
  if(fileEl)fileEl.addEventListener("change",async()=>{
    const f=fileEl.files?.[0];fileEl.value="";if(!f)return; /* Cycle 16 (438): select the same file again */
    const revision=++mediaRevision;
    if(!Object.hasOwn(LOCAL_MEDIA_EXTENSIONS,f.type.toLowerCase()))return toast("Choose a supported image or video. SVG files are not supported."); /* Cycle 36 (889) */
    if(f.size>1500000)return toast("Files over 1.5 MB cannot be saved locally. Paste a media link instead.");
    checkingMediaRevision=revision;
    try{
      const value=await new Promise((resolve,reject)=>{
        const r=new FileReader();
        r.onload=()=>resolve(r.result);r.onerror=reject;r.onabort=reject;r.readAsDataURL(f);
      });
      if(revision!==mediaRevision)return;
      if(!localMediaExtension(value)||!await canPreviewLocalMedia(value)){
        if(revision===mediaRevision)toast("Could not preview this file. Choose a supported, undamaged file or use a media link.");
        return;
      }
      if(revision!==mediaRevision)return;
      localMediaName=f.name;
      const mediaInput=document.getElementById("p-media");
      if((mediaInput.value||draftMediaNeedsReattach)&&mediaInput.value!==value)clearComposerPrimaryAlt();
      draftMediaNeedsReattach=false;
      mediaInput.value=value;
      if(window.OmniComposerMedia)window.OmniComposerMedia.syncSingle(value,f.name);
      clearChangedComposerFieldError("p-media","remove-media");
      renderPreview();saveComposerDraft();toast("Media attached: "+f.name);
    }catch(e){
      if(revision===mediaRevision)toast("Could not read the file. Try another image or video.");
    }finally{
      if(revision===checkingMediaRevision)checkingMediaRevision=-1;
    }
  });
  function canPreviewLocalMedia(value){
    return new Promise(resolve=>{
      const video=/^data:video\//i.test(value);
      const el=document.createElement(video?"video":"img");
      let finished=false;
      const finish=ok=>{
        if(finished)return;
        finished=true;clearTimeout(timer);el.onerror=el.onload=el.onloadedmetadata=null;
        el.removeAttribute("src");if(video)el.load();
        resolve(ok);
      };
      const timer=setTimeout(()=>finish(false),8000);
      el.onerror=()=>finish(false);
      if(video){
        el.preload="metadata";el.onloadedmetadata=()=>finish(el.videoWidth>0);
      }else el.onload=()=>finish(el.naturalWidth>0);
      el.src=value;
    });
  }
  window.OmniAppHooks=Object.freeze({
    beFetch,attachTeamVideoFromStudio,hasPrivateVideoDraft:()=>!!activeComposerTeamVideo(),
    getBackend:()=>backend,
    getSessionEpoch:()=>authEpoch,
    getWorkspaceId:()=>workspaceId,
    getWorkspaces:()=>workspaces.slice(),
    canManage:()=>workspaceManager(workspaceId),
    workspaceRole:ws=>workspaceRole(ws),
    getPosts:()=>posts,
    getPlatforms:()=>PLATFORM_DEFS.slice(),
    getAccounts:()=>PLATFORMS.slice(),
    getConnections:()=>connections.slice(),
    reloadConnections:()=>loadConnections(),
    reloadTeamPosts:()=>mergeTeamPosts(),
    renderPosts:()=>renderPosts(),
    renderCal:()=>renderCal(),
    calendarPostVisible:calVisible,
    replaceDatedClientFilter,
    clearDatedClientFilter:()=>{replaceDatedClientFilter(null);renderPosts();focusQueueSelection();},
    refreshClientPlanner:(selectionChanged=false)=>{
      if(selectionChanged)selectedPosts.clear();
      if(currentSection==="calendar")renderCal();
      if(currentSection==="queue")renderPosts();
    },
    renderDash:()=>renderDash(),
    renderAccounts:()=>renderAccounts(),
    savePersonalPosts:()=>store.set("sm-posts",posts),
    updateLocalPostSchedule:(id,date,time)=>{
      const p=posts.find(x=>x.id===id);
      if(!p||p.status==="posted"||p.workspace_id||p.server_id)return {ok:false,reason:p?.status==="posted"?"posted":"not_local"};
      if(!validDate(date))return {ok:false,reason:"invalid_date"};
      if(time&&!validTime(time))return {ok:false,reason:"invalid_time"};
      if(!personalQueueWriteAllowed())return {ok:false,reason:"storage_conflict"};
      const oldDate=p.date,oldTime=p.time,oldHistory=p.history;
      p.history=[...(p.history||[])];
      p.date=date;
      if(time!==undefined&&time!=="")p.time=time;
      addHistory(p,"Scheduled date moved from "+(oldDate||"unscheduled")+" to "+date+(time?" "+time:""));
      if(!store.set("sm-posts",posts)){p.date=oldDate;p.time=oldTime;p.history=oldHistory;return {ok:false,reason:"save_failed"};}
      renderCal();renderPosts();renderDash();
      return {ok:true,oldDate,oldTime,post:p};
    },
    applyServerRescheduledPost:(id,serverPost)=>{
      const p=posts.find(x=>x.id===id||x.server_id===serverPost?.id);
      if(!p||!serverPost)return false;
      p.date=serverPost.date||p.date;
      p.time=serverPost.time||p.time;
      if(serverPost.timezone)p.timezone=serverPost.timezone;
      renderCal();renderPosts();renderDash();
      return true;
    },
    getCalendarState:()=>({calView,calAnchor,date:calendarDate(),workspace:(document.getElementById("cal-workspace")||{}).value||""}),
    setCalendarAnchor:ds=>{calAnchor=ds||"";},
    openCalPost:id=>openCalPost(id),
    calDay:ds=>calDay(ds),
    openSection:(s,opts)=>openSection(s,opts),
    openSettings:focus=>openSettings(focus),openSupportDesk,
    toast,
    askConfirm,
    saveComposerDraft,useAssistantCaption,assistantTeamQueueReady,openAssistantTeamDraft,
    renderPreview,
    updateCount,
    paintTzHint,
    paintComposerReview,
    clearChangedComposerFieldError,
    getEditId:()=>editId,
    addDaysISO,
    karachiDate,
    todayInTz,
    validDate,
    validTime,
    statusLabel:s=>STATUS_LABEL[s]||s,
    resolvePlatform,
    platformLimit:name=>LIMITS[resolvePlatform(name)||name]||2200,
    captionLength:(plat,txt)=>captionLength(plat,txt),
    effectiveVariant:p=>effectiveVariant(p),
  });
  window.dispatchEvent(new CustomEvent("omni:app-hooks-ready"));
  window.OmniChannelConnect?.init({
    beFetch,
    getBackend:()=>backend,
    getWorkspaceId:()=>workspaceId,
    canManage:()=>workspaceManager(workspaceId),
    canSyncAnalytics:()=>["editor","admin","owner"].includes(workspaceRole(workspaceId)),
    getConnections:()=>connections,
    isVerifiedConnection:isVerifiedWorkspaceConnection,
    reloadConnections:()=>loadConnections(),
    toast,
    askConfirm,
    openSection,
    openSettings,
    saveComposerDraft,
    renderPreview,
    connectStandardPlatform:(name,handle,btn)=>connectPlatform(name,handle,btn,false),
  });
  const tz=document.getElementById("p-tz");
  if(tz){let draftTz="";try{const dv2=JSON.parse(localStorage.getItem("sm-composer-draft-v2")||"null");
      if(dv2&&dv2.tz)draftTz=dv2.tz;}catch(e){}
    const initTz=normTz38(draftTz||store.get("sm-tz","Asia/Karachi"));
    window.OmniChannelConnect?.ensureTimeZoneOption?.(initTz);
    tz.value=initTz;
    tz.addEventListener("change",()=>{store.set("sm-tz",tz.value);paintTzHint();});
    paintTzHint();}
  const platSel=document.getElementById("p-platform");
  if(platSel)platSel.addEventListener("change",renderCross);
  renderCross();renderSlotSettings();renderSlotHint();renderAccounts();refreshAccountDropdowns();
  if(document.getElementById("s-queue").classList.contains("active"))renderPosts();
  if(document.getElementById("s-dashboard").classList.contains("active"))renderDash();
  if(!backend.token&&document.getElementById("s-connect").classList.contains("active"))renderConnect();
  if(window.__pendingDraft){applyComposerDraft(window.__pendingDraft);window.__pendingDraft=null;}
  const oDate=document.getElementById("o-date");
  if(oDate){oDate.max=karachiDate();if(!oDate.value)oDate.value=karachiDate();} /* Cycle 21 (562) */
  applyTryIt();
})();
