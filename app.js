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
 {name:"Facebook Group",user:"Group to add",url:"https://www.facebook.com/groups/",color:"#1877f2"},
 {name:"LinkedIn Page",user:"Pixel2Tech page",url:"https://www.linkedin.com/",color:"#0a66c2"},
 {name:"Pinterest",user:"Account to add",url:"https://www.pinterest.com/",color:"#e60023"},
 {name:"Snapchat",user:"Account to add",url:"https://www.snapchat.com/",color:"#f7e600"},
 {name:"WhatsApp Business",user:"Pixel2Tech",url:"https://business.whatsapp.com/",color:"#25d366"},
 {name:"Telegram Channel",user:"Channel to add",url:"https://telegram.org/",color:"#229ed9"},
 {name:"Discord",user:"Server to add",url:"https://discord.com/",color:"#5865f2"},
 {name:"Reddit",user:"Account to add",url:"https://www.reddit.com/",color:"#ff4500"},
 {name:"Google Business Profile",user:"Pixel2Tech",url:"https://business.google.com/",color:"#4285f4"},
 {name:"Bluesky",user:"Account to add",url:"https://bsky.app/",color:"#0085ff"},
 {name:"Mastodon",user:"Account to add",url:"https://mastodon.social/",color:"#6364ff"},
 {name:"Tumblr",user:"Blog to add",url:"https://www.tumblr.com/",color:"#36465d"}];
const PLATFORM_DEFS=[
 {
  "name": "Instagram",
  "limit": 2200,
  "best": "19:30",
  "bestLabel": "7–9 PM",
  "who": "@pixel_2tech",
  "handle": "Pixel2Tech",
  "color": "#e1306c",
  "hint": "Reels, posts and DMs",
  "mcp": "OmniSocial native connection"
 },
 {
  "name": "Facebook Page",
  "limit": 63206,
  "best": "14:00",
  "bestLabel": "1–3 PM",
  "who": "Pixel2Tech",
  "handle": "Pixel2Tech",
  "color": "#1877f2",
  "hint": "Candy Page or Pixel2Tech page",
  "mcp": "OmniSocial native connection"
 },
 {
  "name": "Facebook Group",
  "limit": 63206,
  "best": "19:00",
  "bestLabel": "7–9 PM",
  "who": "Group name",
  "handle": "Pixel2Tech",
  "color": "#1877f2",
  "hint": "Group admin access needed",
  "mcp": "OmniSocial native connection"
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
  "mcp": "OmniSocial native connection"
 },
 {
  "name": "LinkedIn Page",
  "limit": 3000,
  "best": "10:00",
  "bestLabel": "Tue–Thu, 9–11 AM",
  "who": "Pixel2Tech",
  "handle": "Pixel2Tech",
  "color": "#0a66c2",
  "hint": "Company page, separate from profile",
  "mcp": "OmniSocial native connection"
 },
 {
  "name": "YouTube",
  "limit": 5000,
  "best": "18:30",
  "bestLabel": "6–8 PM",
  "who": "@Pixel2Tech",
  "handle": "Pixel2Tech",
  "color": "#ff0000",
  "hint": "Your channel",
  "mcp": "OmniSocial native connection"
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
  "mcp": "OmniSocial native connection"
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
  "mcp": "OmniSocial native connection"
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
  "mcp": "OmniSocial native connection"
 },
 {
  "name": "Pinterest",
  "limit": 500,
  "best": "21:00",
  "bestLabel": "8–11 PM",
  "who": "Pixel2Tech",
  "handle": "Pixel2Tech",
  "color": "#e60023",
  "hint": "Business account + board",
  "mcp": "OmniSocial native connection"
 },
 {
  "name": "Snapchat",
  "limit": 250,
  "best": "19:00",
  "bestLabel": "7–10 PM",
  "who": "pixel2tech",
  "handle": "Pixel2Tech",
  "color": "#f7e600",
  "hint": "Public profile",
  "mcp": "OmniSocial native connection"
 },
 {
  "name": "WhatsApp Business",
  "limit": 4096,
  "best": "11:00",
  "bestLabel": "10 AM–12 PM",
  "who": "Pixel2Tech",
  "handle": "Pixel2Tech",
  "color": "#25d366",
  "hint": "Messages and templates, opt-in first",
  "mcp": "OmniSocial native connection"
 },
 {
  "name": "Telegram Channel",
  "limit": 4096,
  "best": "20:00",
  "bestLabel": "7–10 PM",
  "who": "@pixel2tech",
  "handle": "Pixel2Tech",
  "color": "#229ed9",
  "hint": "Bot token + channel ID",
  "mcp": "OmniSocial native connection"
 },
 {
  "name": "Discord",
  "limit": 2000,
  "best": "20:00",
  "bestLabel": "7–10 PM",
  "who": "Pixel2Tech",
  "handle": "Pixel2Tech",
  "color": "#5865f2",
  "hint": "Add bot, pick a channel",
  "mcp": "OmniSocial native connection"
 },
 {
  "name": "Reddit",
  "limit": 40000,
  "best": "21:00",
  "bestLabel": "8–11 PM",
  "who": "u/pixel2tech",
  "handle": "Pixel2Tech",
  "color": "#ff4500",
  "hint": "Check subreddit rules first",
  "mcp": "OmniSocial native connection"
 },
 {
  "name": "Google Business Profile",
  "limit": 1500,
  "best": "10:00",
  "bestLabel": "9–11 AM",
  "who": "Pixel2Tech",
  "handle": "Pixel2Tech",
  "color": "#4285f4",
  "hint": "Business location needed",
  "mcp": "OmniSocial native connection"
 },
 {
  "name": "Bluesky",
  "limit": 300,
  "best": "13:00",
  "bestLabel": "12–2 PM",
  "who": "@pixel2tech.bsky.social",
  "handle": "Pixel2Tech",
  "color": "#0085ff",
  "hint": "Handle + app password",
  "mcp": "OmniSocial native connection"
 },
 {
  "name": "Mastodon",
  "limit": 500,
  "best": "13:00",
  "bestLabel": "12–2 PM",
  "who": "@pixel2tech@mastodon.social",
  "handle": "Pixel2Tech",
  "color": "#6364ff",
  "hint": "Limit depends on instance",
  "mcp": "OmniSocial native connection"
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
  "mcp": "OmniSocial native connection"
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
 ["Reel hook","[Result or mistake] in [number] steps. Step one: [first action]. Save this for [specific use]."],
 ["Before / after","Before: [starting point]. After: [what changed, with the number]. Which version would you post?"],
 ["Client result","For this brand, [write what actually happened]. DM us for your brand."],
 ["Tutorial","[Task] in 3 steps: 1) [action] 2) [action] 3) [action]. The part most people skip is [detail]."],
 ["LinkedIn post","After [time] doing [work], the lesson I keep relearning is [lesson]. A recent example: [example]."],
 ["Available slots post","I have [actual number of slots] slots left this week. DM me for reel editing."]];
const TAGSETS=[
 ["Video editing","#videoeditor #videoediting #premierepro #aftereffects #reels #shorts"],
 ["Design","#graphicdesign #designer #figma #branding #uiux #designinspiration"],
 ["Pixel2Tech","#pixel2tech #digitalagency #webdesign #seo #socialmediamarketing"],
 ["AI video","#aivideo #higgsfield #veo3 #midjourney #aicreator #genai"],
 ["Freelance","#freelancer #remotework #videoeditorforhire #contentcreator"]];
/* The accounts, names and hashtags above belong to the first workspace. Another client starts without them. */
if(typeof window!=="undefined"&&window.OmniWorkspaces?.extra){PLATFORMS.length=0;PLATFORM_DEFS.forEach(d=>{d.who="";d.handle="";if(/Pixel2Tech|Candy/.test(d.hint||""))d.hint="";});
  TAGSETS.splice(TAGSETS.findIndex(t=>t[0]==="Pixel2Tech"),1);}
const WEEK=[["Monday","Tutorial reel"],["Tuesday","LinkedIn post plus a design post"],["Wednesday","Before/after reel"],
 ["Thursday","Client result or testimonial"],["Friday","AI video experiment"],["Saturday","Behind the scenes"],["Sunday","Weekly recap and next-week teaser"]];
const PROMPTS=[
 ["Write a caption","Write 3 caption options for this reel. First line states the result, body stays under 80 words, one call to action, 5 hashtags. Do not invent numbers."],
 ["Content ideas","Give me 7 reel ideas for a video editor this week, with a hook for each."],
 ["LinkedIn post","Write a LinkedIn post about my experience: simple English, short lines, a question at the end."],
 ["Outreach DM","Write a short English DM for this brand: start with Hello, name one real problem, soft close, no double dashes."]];
const _debTimers={};function debouncedRender(fn){clearTimeout(_debTimers[fn]);_debTimers[fn]=setTimeout(()=>window[fn]&&window[fn](),180);}
const store={get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){toast(window.OmniStorage?.state==="blocked"?"Not saved. This browser blocks storage for OmniSocial.":"Could not save. Browser storage is full. Export a backup from Settings and clear old data.");return false}}};
/* Everything chosen in Settings lives in one object. Read often, so it is parsed again only when it changed. */
let appPrefsRaw=null,appPrefsVal={};
const appPrefs=()=>{let raw="";try{raw=localStorage.getItem("sm-prefs")||""}catch(e){}
  if(raw!==appPrefsRaw){appPrefsRaw=raw;let v=null;try{v=JSON.parse(raw||"{}")}catch(e){}appPrefsVal=v&&typeof v==="object"&&!Array.isArray(v)?v:{};}
  return appPrefsVal;};
/* A saved "HH:MM" shown as a 24-hour or 12-hour clock (Settings, Time and dates). */
const clockText=t=>{if(!validTime(t)||appPrefs().time?.clock!=="12")return t||"";const h=+t.slice(0,2);return (h%12||12)+t.slice(2)+(h<12?" AM":" PM");};
/* First day of the week: 1 Monday unless Settings says Sunday (0) or Saturday (6). */
const weekStartDay=()=>{const d=appPrefs().time?.week;return d===0||d===6?d:1;};
const weekOrder=mondayFirst=>{const n=(weekStartDay()+6)%7;return [...mondayFirst.slice(n),...mondayFirst.slice(0,n)];};
const weekShift=day=>(day+6)%7-(day-weekStartDay()+7)%7;
const localDate=(d=new Date())=>String(d.getFullYear()).padStart(4,"0")+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"); /* Cycle 28 (726) */
const validDate=v=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(v||""))return false;const d=new Date(v+"T00:00:00Z");return !isNaN(d)&&d.toISOString().slice(0,10)===v}; /* Cycle 28 (726): saal 0999 bhi asal tareekh hai, backend jaisa hisaab */
const validTime=v=>/^([01]\d|2[0-3]):[0-5]\d$/.test(v||"");
const normTime=v=>{const named40={noon:"12:00","12 noon":"12:00",midday:"12:00",midnight:"00:00","12 midnight":"00:00"}[String(v||"").trim().toLowerCase().replace(/\s+/g," ")];if(named40)return named40; /* Cycle 40 (961) */const m=/^(\d{1,2})(?:[:.hH]([0-5]\d))?(?::00)?\s*([AaPp])?[Mm]?$/.exec(String(v||"").trim());if(!m||(m[2]===undefined&&!m[3]))return"";let h=+m[1];if(m[3]){if(h<1||h>12)return"";h=h%12+(/p/i.test(m[3])?12:0);}else if(h>23)return"";return String(h).padStart(2,"0")+":"+(m[2]||"00");}; /* Cycle 38 (922) + Cycle 39 (938): 9pm, 9.00, 21h00 bhi asal waqt hai */
const normDate39=v=>{const t=String(v||"").trim();if(!t)return"";const months39={jan:1,feb:2,mar:3,apr:4,may:5,jun:6,jul:7,aug:8,sep:9,oct:10,nov:11,dec:12};let y,mo,d,m;
  if((m=/^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})$/.exec(t))){y=+m[1];mo=+m[2];d=+m[3];}
  else if((m=/^(\d{1,2})[\/.](\d{1,2})[\/.](\d{4})$/.exec(t))){d=+m[1];mo=+m[2];y=+m[3];}
  else if((m=/^(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z]{3,9})\.?\s+(\d{4})$/i.exec(t)) /* Cycle 40 (960) */&&months39[m[2].slice(0,3).toLowerCase()]){d=+m[1];mo=months39[m[2].slice(0,3).toLowerCase()];y=+m[3];}
  else if((m=/^([A-Za-z]{3,9})\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})$/i.exec(t)) /* Cycle 40 (960) */&&months39[m[1].slice(0,3).toLowerCase()]){mo=months39[m[1].slice(0,3).toLowerCase()];d=+m[2];y=+m[3];}
  else return"";
  const ds=String(y).padStart(4,"0")+"-"+String(mo).padStart(2,"0")+"-"+String(d).padStart(2,"0");return validDate(ds)?ds:"";}; /* Cycle 39 (937) */
const normRecycle39=v=>{if(typeof v==="string"){const k=v.trim().toLowerCase().replace(/\s+/g," ");const m=/^(0|7|14|30)(?:\s*days?)?$/.exec(k)||/^every\s+(7|14|30)\s+days?$/.exec(k);if(m)return+m[1];const map={none:0,off:0,never:0,no:0,weekly:7,fortnightly:14,monthly:30,"every week":7,"1 week":7,"2 weeks":14,"every month":30,"1 month":30}; /* Cycle 40 (965) */return k in map?map[k]:0;}const n=_num(v);return[0,7,14,30].includes(n)?n:0;}; /* Cycle 39 (945) */
const normEnum38=(v,allowed,fallback)=>{const squash39=x=>String(x).toLowerCase().replace(/[\s_-]+/g,"");const alias39={followup:"followup",followup1:"followup",followup2:"followup2",bulkpublish:"bulkpublish",uploadpost:"upload-post",hashtags:"hashtag",prompts:"prompt",templates:"template",notes:"note",medialinks:"media",short:"reel",shorts:"reel",photo:"post",image:"post",longvideo:"video",textonly:"text",inreview:"review",underreview:"review",scheduled:"ready",published:"posted",live:"posted",unpublished:"draft",unread:"new",done:"closed",dmsent:"sent",readytopost:"ready",carouselpost:"carousel",videopost:"video",storypost:"story",textpost:"text",awaitingreview:"review",manualentry:"manual"}; /* Cycle 40 (969) */const hit=allowed.find(x=>squash39(x)===squash39(v))||(alias39[squash39(v)]&&allowed.includes(alias39[squash39(v)])?alias39[squash39(v)]:null);return hit||fallback;}; /* Cycle 38 (919/931) + Cycle 39 (939): follow-up, Bulk Publish, short */
const normTz38=v=>{const list=["Asia/Karachi","Asia/Dubai","Europe/London","America/New_York","America/Los_Angeles","UTC"];const key=String(v||"").trim().toLowerCase().replace(/\s*\/\s*/g,"/").replace(/[\s-]+/g,"_");const aliases={pkt:"Asia/Karachi",karachi:"Asia/Karachi",dubai:"Asia/Dubai",london:"Europe/London",nyc:"America/New_York",new_york:"America/New_York",los_angeles:"America/Los_Angeles",la:"America/Los_Angeles",gmt:"UTC","utc+5":"Asia/Karachi","utc+05:00":"Asia/Karachi","gmt+5":"Asia/Karachi",pakistan_time:"Asia/Karachi","utc+4":"Asia/Dubai","utc+04:00":"Asia/Dubai","utc+0":"UTC","pkt (utc+5)":"Asia/Karachi","asia/karachi (pkt)":"Asia/Karachi","pakistan time":"Asia/Karachi","dubai time":"Asia/Dubai"} /* Cycle 39 (941) */;return list.find(x=>x.toLowerCase()===key||x.toLowerCase().replace("/","_")===key) /* Cycle 40 (963): Asia Karachi */||aliases[key]||({karachi_pakistan:"Asia/Karachi",dubai_uae:"Asia/Dubai",london_uk:"Europe/London",new_york_usa:"America/New_York",los_angeles_usa:"America/Los_Angeles"})[key]||aliases[String(v||"").trim().toLowerCase().replace(/\s+/g," ")]||"Asia/Karachi"; /* Cycle 39 (941) */}; /* Cycle 38 (920) */
const addDaysISO=(ds,n)=>{if(!validDate(ds))return"";const y=+ds.slice(0,4),d=new Date(Date.UTC(2000,+ds.slice(5,7)-1,+ds.slice(8,10)));d.setUTCFullYear(y);d.setUTCDate(d.getUTCDate()+n);const yy=d.getUTCFullYear();if(yy<0||yy>9999)return"";return String(yy).padStart(4,"0")+"-"+String(d.getUTCMonth()+1).padStart(2,"0")+"-"+String(d.getUTCDate()).padStart(2,"0");}; /* Cycle 33 (832): saal 9999 ke baad +010000 wali kharab tareekh nahi banti, 0099 bhi asal hai */
const PLATFORM_ALIASES={instagram:"Instagram",ig:"Instagram",insta:"Instagram",linkedin:"LinkedIn Profile","linkedin profile":"LinkedIn Profile","linkedin page":"LinkedIn Page",li:"LinkedIn Profile",facebook:"Facebook Page","facebook page":"Facebook Page","facebook group":"Facebook Group",fb:"Facebook Page",youtube:"YouTube",yt:"YouTube",tiktok:"TikTok",tt:"TikTok",x:"X (Twitter)",twitter:"X (Twitter)","x (twitter)":"X (Twitter)",threads:"Threads",pinterest:"Pinterest",snapchat:"Snapchat",whatsapp:"WhatsApp Business","whatsapp business":"WhatsApp Business",telegram:"Telegram Channel","telegram channel":"Telegram Channel",discord:"Discord",reddit:"Reddit",googlebusiness:"Google Business Profile","google business":"Google Business Profile" /* Cycle 21 (551) */,"google business profile":"Google Business Profile","x twitter":"X (Twitter)","you tube":"YouTube","tik tok":"TikTok","whats app":"WhatsApp Business","whats app business":"WhatsApp Business","linked in":"LinkedIn Profile","linked in profile":"LinkedIn Profile","linked in page":"LinkedIn Page","face book":"Facebook Page","face book page":"Facebook Page","face book group":"Facebook Group","fb page":"Facebook Page","fb group":"Facebook Group","li profile":"LinkedIn Profile","li page":"LinkedIn Page",bluesky:"Bluesky",mastodon:"Mastodon",tumblr:"Tumblr"};
const resolvePlatform=v=>{const dom39={"instagram.com":"instagram","facebook.com":"facebook","fb.com":"fb","linkedin.com":"linkedin","youtube.com":"youtube","youtu.be":"youtube","tiktok.com":"tiktok","x.com":"x","twitter.com":"twitter","threads.net":"threads","pinterest.com":"pinterest","snapchat.com":"snapchat","whatsapp.com":"whatsapp","telegram.org":"telegram","t.me":"telegram","discord.com":"discord","reddit.com":"reddit","bsky.app":"bluesky","mastodon.social":"mastodon","tumblr.com":"tumblr"};let pre39=String(v||"").trim().toLowerCase().replace(/^@+/,"").replace(/\.+$/,"");pre39=pre39.replace(/^https?:\/\//,"").replace(/^www\./,"");if(Object.hasOwn(dom39,pre39.split("/")[0]))pre39=pre39.split("/")[0]; /* Cycle 40 (962) */if(Object.hasOwn(dom39,pre39))pre39=dom39[pre39];const k=pre39.replace(/[()]/g," ").replace(/[\s\-_/]+/g," ").trim(); /* Cycle 37 (898) + Cycle 38 (918) + Cycle 39 (940): @instagram, x.com */return (Object.hasOwn(PLATFORM_ALIASES,k)?PLATFORM_ALIASES[k]:null)||Object.keys(LIMITS).find(x=>x.toLowerCase().replace(/[()]/g," ").replace(/[\s\-_/]+/g," ").trim()===k)||null;}; /* Cycle 25 (654): constructor platform nahi hai */
const normPlatform=v=>resolvePlatform(v)||"Instagram";
let uidLast=0;
const uid=()=>{const now=Date.now()*1000;uidLast=now>uidLast?now:uidLast+1;return uidLast;};
const STATUS_LABEL={draft:"Draft",review:"In review",ready:"Ready",posted:"Posted"};
const OUT_LABEL={todo:"DM to send",sent:"DM sent",followup:"Follow-up 1",followup2:"Follow-up 2",replied:"Reply received",closed:"Closed"};
const OUT_ORDER=["sent","followup","followup2","replied","closed"]; /* "todo" comes before these and stays on this device, the server does not know it */
const OUT_STEPS={sent:"First DM",followup:"Follow-up 1",followup2:"Follow-up 2"};
const OUT_OUTCOMES={interested:"Interested",not_now:"Not now",no:"Not interested"};
const plural=(n,one,many)=>Number(n)+" "+(Number(n)===1?one:many); /* 1 new reply, 3 new replies: string count bhi sahi plural leta hai */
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
const effectiveVariant=p=>{const v=p&&p.variants?(p.variants[p.platform]||(p.platform==="LinkedIn Page"?p.variants["LinkedIn Profile"]:"")):"";return (typeof v==="string"&&hasVisible(v))?v:(p?p.text:""); /* Cycle 32 (797) */}; /* Cycle 21 (560) */
/* Cycle 19 (518): post ka waqt us ke timezone mein hai, tartib/overdue
   asal waqt par hai, sirf date/time wali string par nahi */
const utcMs29=(y,mo,d,h,mi)=>{const x=new Date(Date.UTC(2000,mo,d,h||0,mi||0));x.setUTCFullYear(y);return x.getTime();}; /* Cycle 29 (732): saal 0099 bhi asal hai */
const postDueMs=p=>{
  if(!p||!p.date||!validDate(p.date))return Infinity;
  const time=validTime(p.time)?p.time:"09:00";
  const tz=p.timezone||"Asia/Karachi";
  let guess=Date.parse(p.date+"T"+time+":00Z");
  try{
    for(let i=0;i<2;i++){
      const parts=Object.fromEntries(new Intl.DateTimeFormat("en-CA",{timeZone:tz,year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).formatToParts(new Date(guess)).map(x=>[x.type,x.value]));
      const asUtc=utcMs29(+parts.year,+parts.month-1,+parts.day,+parts.hour,+parts.minute);
      const want=Date.parse(p.date+"T"+time+":00Z");
      guess+=want-asUtc;
    }
    /* Cycle 22 (575): DST gap wala waqt aglay asal waqt par jata
       hai, ghanta peeche nahi girta (backend jaisa hisaab) */
    const wantMs=Date.parse(p.date+"T"+time+":00Z");
    const gp=Object.fromEntries(new Intl.DateTimeFormat("en-CA",{timeZone:tz,year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).formatToParts(new Date(guess)).map(x=>[x.type,x.value]));
    const guessWall=utcMs29(+gp.year,+gp.month-1,+gp.day,+gp.hour,+gp.minute);
    for(let i=guessWall===wantMs?999:-180;i<=180;i++){
      const cand=guess+i*60000;
      const parts=Object.fromEntries(new Intl.DateTimeFormat("en-CA",{timeZone:tz,year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).formatToParts(new Date(cand)).map(x=>[x.type,x.value]));
      const wall=utcMs29(+parts.year,+parts.month-1,+parts.day,+parts.hour,+parts.minute);
      if(wall>=wantMs){guess=cand;break;}
    }
  }catch(e){}
  return guess;
};
const isOverduePost=p=>!!(p&&p.date&&p.status!=="posted"&&postDueMs(p)<Date.now());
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
/* The day a brand needs a message again: day 3, then day 7, or the day they asked for. "" when nothing is planned. */
function outreachDueDate(o){
  if(!o||outStopped(o.brand))return"";
  const d=o.statusDates||{};
  if(o.status==="sent")return addDaysISO(d.sent||o.date,3);
  if(o.status==="followup")return addDaysISO(d.followup||o.statusDate||o.date,4);
  return o.status==="replied"&&o.outcome==="not_now"&&!o.contact_id&&validDate(o.revisit)?o.revisit:"";
}
const isDue=o=>{const day=outreachDueDate(o);return!!day&&day<=karachiDate();};
const outDueLabel=o=>!isDue(o)?"":o.status==="sent"?"Follow-up 1 due":o.status==="followup"?"Follow-up 2 due":"Contact again now";
/* Brands that must not be contacted. Contacts and funnels read the same list. */
let outStops=null;
const outStopKey=b=>normSearch(normBrand(b)||String(b||"").trim());
function outStopRows(){return _arr(store.get("sm-outreach-opt-outs",[])).map(x=>typeof x==="string"?{brand:x}:x).filter(x=>x&&typeof x==="object"&&String(x.brand||"").trim());}
function outStopsChanged(){outStops=null;}
function outStopped(brand){if(!outStops)outStops=new Set(outStopRows().map(x=>outStopKey(x.brand)));return outStops.size>0&&outStops.has(outStopKey(brand));}
function setOutreachStop(brand,on,fromContacts){
  const key=outStopKey(brand),rows=outStopRows(),had=rows.some(x=>outStopKey(x.brand)===key);
  if(had!==!!on){
    const next=rows.filter(x=>outStopKey(x.brand)!==key);if(on)next.push({brand:String(brand),date:karachiDate(),...(typeof fromContacts==="string"?{contact:fromContacts}:{})});
    if(!store.set("sm-outreach-opt-outs",next.slice(-5000)))return false; /* as many as the server keeps */
    outStopsChanged();window.OmniOutreachStops?.changed(brand,!!on);}
  if(!fromContacts)window.OmniContacts?.outreachOptOut?.(brand,!!on);
  return true;
}
/* Cycle 8 (243): saveAll beech mein ruk gaya ho (marker mojood) to tmp
   wala poora naya data wapis lagta hai, aadha naya aadha purana nahi. */
try{if(localStorage.getItem("sm-save-marker")==="1"){
  ["sm-posts","sm-outreach","sm-stats","sm-bio","sm-notes","sm-connected","sm-custom","sm-media","sm-inbox"].forEach(k=>{
    const t=localStorage.getItem(k+"-tmp");if(t!==null)localStorage.setItem(k,t);});
  localStorage.removeItem("sm-save-marker");}}catch(e){}
let notes=store.get("sm-notes",{}),posts=store.get("sm-posts",[]),stats=store.get("sm-stats",[]),outreach=store.get("sm-outreach",[]),connected=store.get("sm-connected",{}),bio=store.get("sm-bio",[]),inbox=store.get("sm-inbox",[]);
/* Demo mode (?demo=1): sirf khali data par [DEMO] posts/chats, save nahi hotay */
try{if(new URLSearchParams(location.search).get("demo")==="1"&&!posts.length){
const _d=new Date(),_iso=n=>{const x=new Date(_d);x.setDate(x.getDate()+n);return x.toISOString().slice(0,10);};
posts=[["Instagram","ready",0,"19:00","[DEMO] Stop scrolling. This reel explains the hook in 3 seconds."],
["LinkedIn Profile","review",1,"09:00","[DEMO] What 5 years of editing taught me about retention."],
["Facebook Page","draft",2,"13:00","[DEMO] Before vs after: the same clip, trimmed from 40 seconds to 25."],
["YouTube","ready",3,"18:00","[DEMO] Full breakdown: captions, pacing and sound design."]]
.map((p,i)=>({id:"demo-"+i,order:i+1,platform:p[0],account:"",date:_iso(p[2]),time:p[3],status:p[1],text:p[4],media:"",comment:"",recycle:0,workspace_id:null,workspace_name:"",variants:{},post_type:"post",timezone:"Asia/Karachi",history:[]}));
if(!inbox.length)inbox=[["Instagram","demo_brand","[DEMO] Loved the reel. Can you share your rates?","comment"],
["Facebook Page","demo_client","[DEMO] Please send the revised cover today.","dm"],
["WhatsApp","demo_lead","[DEMO] Assalamualaikum, I need a monthly content package.","dm"]]
.map((m,i)=>({id:"demo-in-"+i,platform:m[0],account:"",sender:m[1],message:m[2],kind:m[3],reply:"",status:"new",received_at:_iso(0)}));
}}catch(e){}
let editId=null,toastTimer=null,preEditDraft=null;
const selectedPosts=new Set();
let showAllPlatforms=false;
const esc=s=>String(s??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");
const escArg=s=>esc(JSON.stringify(String(s??"")).slice(1,-1));
/* Supporting card elements (2026-12-19, Asad designer feedback):
   har card mein chhota visual jo card ko support kare — platform chip,
   avatar initials, progress ring, mini bars. Hover par CSS se pop hota hai.
   Data asal hai, sajawat ke number nahi bantay. */
const platColor=name=>{const n=String(name||"");if(n.startsWith("X"))return"#14101f";if(n.startsWith("Threads"))return"#14101f";if(n.startsWith("Snapchat"))return"#a16207";if(n.startsWith("TikTok"))return"#0e7490";const d=PLATFORM_DEFS.find(x=>x.name===name)||PLATFORMS.find(x=>x.name===name);return (d&&d.color)||"#6938dc";};
/* Platform icons (2026-12-19, Asad: naam ke saath asal icon, letter chip nahi).
   Saaf SVG har platform ka, brand rang mein, design system ke saath. */
const PLAT_ICONS={
Instagram:'<rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17.2" cy="6.8" r="1.3" fill="currentColor"/>',
Facebook:'<path fill="currentColor" d="M13.5 21v-7h2.4l.4-3h-2.8V9.1c0-.9.3-1.5 1.6-1.5h1.3V4.9c-.3 0-1.1-.1-2-.1-2 0-3.4 1.2-3.4 3.5V11H8.5v3H11v7h2.5Z"/>',
LinkedIn:'<path fill="currentColor" d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9h4v12H3zM9 9h3.8v1.7h.1c.5-1 1.8-2 3.7-2 4 0 4.7 2.6 4.7 6V21h-4v-5.5c0-1.3 0-3-1.9-3s-2.2 1.4-2.2 2.9V21H9z"/>',
YouTube:'<path fill="currentColor" d="M21.6 7.2a2.8 2.8 0 0 0-2-2C17.9 4.8 12 4.8 12 4.8s-5.9 0-7.6.4a2.8 2.8 0 0 0-2 2A29 29 0 0 0 2 12a29 29 0 0 0 .4 4.8 2.8 2.8 0 0 0 2 2c1.7.4 7.6.4 7.6.4s5.9 0 7.6-.4a2.8 2.8 0 0 0 2-2A29 29 0 0 0 22 12a29 29 0 0 0-.4-4.8ZM10 15.2V8.8L15.5 12Z"/>',
TikTok:'<path fill="currentColor" d="M16.6 3c.4 2 1.8 3.6 3.9 3.9v3c-1.5 0-2.9-.5-3.9-1.3v6.6a5.9 5.9 0 1 1-5.9-5.9c.3 0 .7 0 1 .1v3.1a2.8 2.8 0 1 0 1.9 2.7V3h3Z"/>',
X:'<path fill="currentColor" d="M17.8 3h3l-6.7 7.7L22 21h-6.2l-4.8-6.3L5.4 21h-3l7.2-8.2L2 3h6.4l4.4 5.8L17.8 3Zm-1.1 16.1h1.7L7.4 4.8H5.6l11.1 14.3Z"/>',
Threads:'<path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M12 3a9 9 0 1 0 9 9c0-3-2-5-5-5a4.5 4.5 0 1 0 4.5 4.5c0 2.8-2 4.5-4.5 4.5a5 5 0 0 1-5-5c0-2.2 1.6-4 3.8-4 1.8 0 3.2 1.2 3.2 3"/>',
Pinterest:'<path fill="currentColor" d="M12 2a10 10 0 0 0-3.6 19.3c-.1-.8-.2-2 0-2.9l1.2-5s-.3-.6-.3-1.5c0-1.4.8-2.4 1.8-2.4.9 0 1.3.6 1.3 1.4 0 .9-.6 2.2-.9 3.4-.2 1 .5 1.9 1.6 1.9 1.9 0 3.3-2 3.3-4.8 0-2.5-1.8-4.3-4.4-4.3a4.6 4.6 0 0 0-4.7 4.6c0 .9.3 1.9.8 2.4l-.3 1.2c-.1.4-.3.5-.7.3-1.2-.6-2-2.3-2-3.8C4.9 6.7 8.1 4 12.3 4c3.9 0 6.7 2.8 6.7 6.5 0 3.9-2.4 7-5.8 7-1.1 0-2.2-.6-2.6-1.3l-.7 2.7c-.3 1-1 2.2-1.4 3A10 10 0 1 0 12 2Z"/>',
Snapchat:'<path fill="currentColor" d="M12 2c3 0 5 2.2 5 5.4 0 1 .1 2 .4 2.8.6-.3 1.6-.8 2.2-.2.5.5.2 1.2-.4 1.7-.4.3-.9.6-1.2 1 .3.7.9 1.3 1.8 1.6-.2.9-1.2 1.3-2.3 1.5-.3.6-.9 1-1.7 1.1-.6.1-1.2-.2-1.8-.2s-1.2.3-1.8.2c-.8-.1-1.4-.5-1.7-1.1-1.1-.2-2.1-.6-2.3-1.5.9-.3 1.5-.9 1.8-1.6-.3-.4-.8-.7-1.2-1-.6-.5-.9-1.2-.4-1.7.6-.6 1.6-.1 2.2.2.3-.8.4-1.8.4-2.8C7 4.2 9 2 12 2Z"/>',
WhatsApp:'<path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.2 14.2c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.4-.7-2.9-1.2-4.7-4.1-4.9-4.3-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .6l-.4.6-.4.5c-.1.1-.3.3-.1.6.2.3.8 1.4 1.8 2.2 1.2 1.1 2.3 1.5 2.6 1.6.3.1.5.1.7-.1l1-1.2c.2-.3.4-.2.7-.1l2.1 1c.3.2.5.3.6.4 0 .1 0 .7-.2 1.3Z"/>',
Telegram:'<path fill="currentColor" d="M21.9 4.4 19 19.1c-.2 1-.8 1.2-1.6.8l-4.5-3.3-2.2 2.1c-.2.2-.4.4-.9.4l.3-4.6L18.5 7c.4-.3-.1-.5-.6-.2L7.6 13.3 3.1 11.9c-1-.3-1-1 .2-1.4l17.4-6.7c.8-.3 1.5.2 1.2.6Z"/>',
Discord:'<path fill="currentColor" d="M18.6 5.3A16 16 0 0 0 14.6 4l-.2.4a13 13 0 0 1 3.4 1.7 12.6 12.6 0 0 0-11.6 0A13 13 0 0 1 9.6 4.4L9.4 4a16 16 0 0 0-4 1.3C2.9 9.1 2.2 12.8 2.5 16.4A16 16 0 0 0 7.4 19l.4-.6a10 10 0 0 1-1.6-.8l.4-.3a11.4 11.4 0 0 0 10.8 0l.4.3c-.5.3-1 .6-1.6.8l.4.6a16 16 0 0 0 4.9-2.6c.4-4.2-.7-7.8-2.9-11.1ZM8.7 14.6c-1 0-1.7-.9-1.7-2s.7-2 1.7-2 1.8.9 1.7 2c0 1.1-.7 2-1.7 2Zm6.6 0c-1 0-1.7-.9-1.7-2s.7-2 1.7-2 1.8.9 1.7 2c0 1.1-.7 2-1.7 2Z"/>',
Reddit:'<path fill="currentColor" d="M22 12a2.3 2.3 0 0 0-3.9-1.7A11.4 11.4 0 0 0 13 8.2l.9-4.3 3 .7a2 2 0 1 0 .2-1.1l-3.4-.8a.6.6 0 0 0-.7.5L11.9 8a11.4 11.4 0 0 0-5.8 2.3A2.3 2.3 0 1 0 4 14.6a5.7 5.7 0 0 0-.1 1c0 3.2 3.6 5.7 8.1 5.7s8.1-2.5 8.1-5.7c0-.3 0-.7-.1-1A2.3 2.3 0 0 0 22 12ZM8.6 13.9a1.7 1.7 0 1 1 1.7-1.7 1.7 1.7 0 0 1-1.7 1.7Zm6.8 3.6a5.2 5.2 0 0 1-3.4 1 5.2 5.2 0 0 1-3.4-1 .6.6 0 0 1 .8-.9 4 4 0 0 0 5.2 0 .6.6 0 0 1 .8.9Zm-.4-1.9a1.7 1.7 0 1 1 1.7-1.7 1.7 1.7 0 0 1-1.7 1.7Z"/>',
Google:'<path fill="currentColor" d="M21.6 12.2c0-.7-.1-1.4-.2-2H12v3.9h5.4a4.6 4.6 0 0 1-2 3v2.5h3.2c1.9-1.7 3-4.3 3-7.4Z"/><path fill="currentColor" opacity=".65" d="M12 22c2.7 0 5-.9 6.6-2.4l-3.2-2.5A6 6 0 0 1 12 18.4a6 6 0 0 1-5.7-4.1H3v2.6A10 10 0 0 0 12 22Z"/><path fill="currentColor" opacity=".45" d="M6.3 14.3a6 6 0 0 1 0-4.6V7.1H3a10 10 0 0 0 0 9.8l3.3-2.6Z"/><path fill="currentColor" opacity=".8" d="M12 5.6c1.5 0 2.9.5 3.9 1.5l2.9-2.9A10 10 0 0 0 3 7.1l3.3 2.6A6 6 0 0 1 12 5.6Z"/>',
Bluesky:'<path fill="currentColor" d="M12 10.8c-1.1-2.2-4-6.3-6.7-8.3C2.7.6 1.6 2.4 1.6 4.6c0 1.5.9 12.4 1.4 14.2.6 2.3 2.8 3.1 4.8 2.7 2.6-.5 4.2-1.7 4.2-1.7s1.6 1.2 4.2 1.7c2 .4 4.2-.4 4.8-2.7.5-1.8 1.4-12.7 1.4-14.2 0-2.2-1.1-4-3.7-2.1-2.7 2-5.6 6.1-6.7 8.3Z"/>',
Mastodon:'<path fill="currentColor" d="M21.6 13.2c-.3 1.6-2.7 3.3-5.5 3.6-1.4.2-2.9.3-4.4.3-2.5 0-4.4-.6-4.4-.6v.7c.3 2.2 2.2 2.3 4 2.4 1.8 0 3.4-.5 3.4-.5l.1 1.7s-1.3.7-3.5.9c-1.2.1-2.8-.1-4.6-.5C2.9 20.3 2.3 16.3 2.2 12.4V8.5c0-4.2 2.7-5.4 2.7-5.4C6.3 2.5 8.6 2.3 11 2.3h.1c2.4 0 4.7.2 6.1.8 0 0 2.7 1.2 2.7 5.4 0 0 0 3.1-.3 4.7ZM18.4 8.4c0-1.2-.3-2.1-1-2.8-.7-.7-1.5-1-2.5-1-1 0-1.7.4-2.2 1.1L12 6.6l-.7-.9c-.5-.7-1.2-1.1-2.2-1.1-1 0-1.8.3-2.5 1-.7.7-1 1.6-1 2.8v5.8h2.6V8.6c0-1.3.6-2 1.7-2 .9 0 1.3.6 1.3 1.8v4h2.6v-4c0-1.2.4-1.8 1.3-1.8 1.1 0 1.7.7 1.7 2v5.6h2.6V8.4Z"/>',
Tumblr:'<path fill="currentColor" d="M14.6 21.5c-3.4 0-5.1-1.7-5.1-4.9v-5.4H6.8V7.9c2.7-1 3.9-3.2 4.1-5.4h3v4.6h4v4.1h-4v4.7c0 1.4.7 1.9 1.9 1.9.6 0 1.2-.2 1.7-.5v3.6c-.8.4-1.8.6-2.9.6Z"/>'};
const platIconKey=name=>{const n=String(name||"");for(const k of Object.keys(PLAT_ICONS))if(n.startsWith(k)||n.includes(k))return k;return "";};
const platIcon=(name,cls)=>{const k=platIconKey(name);if(!k)return "";return `<svg class="plat-ico ${cls||""}" viewBox="0 0 24 24" aria-hidden="true" focusable="false" data-dyn="color:${esc(platColor(name))}">${PLAT_ICONS[k]}</svg>`;};
const platChip=name=>`<span class="sup sup-plat" aria-hidden="true">${platIcon(name)||esc(String(name||"").slice(0,1)||"O")}</span>`;
const avaChip=name=>{const t=String(name||"?").replace(/^@/,"").trim();const ini=(t.split(/[\s._-]+/).filter(Boolean).slice(0,2).map(w=>w[0]).join("")||"?").toUpperCase();return `<span class="sup sup-ava" data-tint="${nameTint(t)}" aria-hidden="true">${esc(ini)}</span>`;};
/* One of six quiet colours, always the same one for the same name. */
const nameTint=name=>{let h=0;for(const c of String(name||"").toLowerCase())h=(h*31+c.codePointAt(0))>>>0;return h%6+1;};
/* A face with the platform it came from in the corner. size: "s" 32, "" 40, "l" 64. */
const faceChip=(name,platform,size)=>`<span class="v-ava ${size||""}">${avaChip(name)}${platform?platChip(platform):""}</span>`;
const ringChip=(done,total,label)=>{const pct=total>0?Math.max(0,Math.min(100,Math.round(done/total*100))):0;const c=2*Math.PI*9;return `<span class="sup sup-ring" role="img" aria-label="${esc(label)}: ${done} of ${total}"><svg width="26" height="26" viewBox="0 0 26 26"><circle cx="13" cy="13" r="9" fill="none" stroke="var(--color-border)" stroke-width="3"/><circle cx="13" cy="13" r="9" fill="none" stroke="var(--color-accent)" stroke-width="3" stroke-linecap="round" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${(c*(1-pct/100)).toFixed(1)}" transform="rotate(-90 13 13)"/></svg><b>${pct}%</b></span>`;};
const barsChip=(vals,label)=>{const v=(vals||[]).filter(n=>isFinite(n));if(!v.length)return "";const mx=Math.max.apply(null,v.concat([1]));return `<span class="sup sup-bars" role="img" aria-label="${esc(label)}">${v.map(n=>`<i data-dyn="height:${Math.max(18,Math.round(n/mx*100))}%"></i>`).join("")}</span>`;};
const safeUrl=u=>{try{let raw=String(u||"").trim();const md40=/^\[[^\]]*\]\(([^\s)]+)\)$/.exec(raw)||/^<([^\s>]+)>$/.exec(raw)||/^["']([^\s"']+)["']$/.exec(raw);if(md40)raw=md40[1]; /* Cycle 40 (964) */const bare=raw.startsWith("//")?"https:"+raw:(! /^[A-Za-z][A-Za-z0-9+.-]*:(?!\d+(?:[/?#]|$))/.test(raw)&&/^(?:[A-Za-z0-9-]+\.)+(?:[A-Za-z]{2,}|xn--[A-Za-z0-9-]{2,})(?::\d+)?(?:[/?#].*)?$/.test(raw)?"https://"+raw:raw);const x=new URL(bare);return((x.protocol==="http:"||x.protocol==="https:")&&!x.username&&!x.password&&!raw.includes("\\"))?x.href:""}catch(e){return""}}; /* Cycle 38 (923) + Cycle 39 (942): //example.com/x, example.com:8080/x */ /* Cycle 12 (333): password wala link nahi chalta */
const safeBioUrl=u=>{const raw=String(u||"").trim();const mail39=/^mailto:([^\s@]+@[^\s@]+\.[A-Za-z]{2,})$/i.exec(raw)||/^([^\s@]+@[^\s@]+\.[A-Za-z]{2,})$/.exec(raw);if(mail39)return"mailto:"+mail39[1].toLowerCase();const tel39=/^tel:(\+?[0-9][0-9\s-]{5,18}[0-9])$/i.exec(raw)||/^(\+[0-9][0-9\s-]{5,18}[0-9])$/.exec(raw);if(tel39)return"tel:"+tel39[1].replace(/[\s-]/g,"");return safeUrl(raw);}; /* Cycle 39 (943): bio mein email/phone bhi asal rabta hai */
/* Cycle 15 (405): phone wali photo reload par nahi urti.
   Cycle 23 (617): phone wali photo/video asal base64 shakl aur had
   mein ho, warna save ke baad reload par chup chaap ur jati thi */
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
function dedupeIds(list){const seen=new Set();list.forEach(x=>{let id=numId(x.id);if(!id||seen.has(id))id=uid();x.id=id;seen.add(id);});return list;}
/* The address of a post that is already live on Instagram or Facebook. A profile or any other page is not a post. */
const livePostLink=v=>{const u=safeUrl(v);if(!u||u.length>500)return"";try{const x=new URL(u),h=x.hostname.replace(/^(?:www|m|web|mbasic)\./,"");
  if(h==="instagram.com"){const m=/^\/(?:[\w.]+\/)?(p|reel|tv)s?\/([\w-]+)/.exec(x.pathname);return m?"https://www.instagram.com/"+m[1]+"/"+m[2]+"/":"";}
  if(h==="fb.watch")return x.pathname.length>1?x.href:"";
  return h==="facebook.com"&&/\/(?:posts|videos|reel|watch|photo|photos|photo\.php|permalink\.php|story\.php|share|groups)(?:\/|$)/.test(x.pathname)&&(x.pathname.split("/").filter(Boolean).length>1||x.search)?x.href:"";}catch(e){return"";}};
/* The address of the published post, on any platform. */
const liveUrl=x=>{const u=typeof x.live_url==="string"&&x.live_url.length<=500?safeUrl(x.live_url):"";return u.length<=500?u:"";};
/* Where the numbers of a post come from. `got` holds what the platform gave; a number that differs from it was typed in. */
const RESULT_KEYS=["reach","saves","clicks"];
function cleanResultInfo(v){
  if(!v||typeof v!=="object"||Array.isArray(v))return null;
  const day=t=>{const d=typeof t==="string"&&t.length<40?Date.parse(t):NaN;return Number.isFinite(d)?new Date(d).toISOString():"";};
  const raw=v.got&&typeof v.got==="object"?v.got:{},got={};
  [...RESULT_KEYS,"views","likes","comments"].forEach(k=>{const n=raw[k]===null||raw[k]===undefined?NaN:_num(raw[k]);if(n>=0)got[k]=Math.min(1000000000000,Math.floor(n));});
  const out={from:_str(v.from,60),at:day(v.at),typed:day(v.typed),checked:day(v.checked),key:_str(v.key,800),why:_str(v.why,300),step:["link","connect","account"].includes(v.step)?v.step:"",note:_str(v.note,200),got};
  return out.at||out.typed||out.checked?out:null;
}
/* The server stores the Comment to DM rule as text in comment_dm. Only a rule that is switched on is sent. */
/* An older server does not know the field and would refuse the whole request, so ask first (the answer is kept for ten minutes). */
let dmServer={url:"",at:0,ok:false};
async function dmOnServer(){
  if(dmServer.url===backend.url&&Date.now()-dmServer.at<600000)return dmServer.ok;
  try{const h=await beFetch("/health",{quietRead:true});dmServer={url:backend.url,at:Date.now(),ok:h.post_comment_dm_schema===1};}catch(e){return false;}
  return dmServer.ok;}
const dmForServer=p=>p.dm&&p.dm.on!==false&&OmniPostParts.DM_PLATFORMS.includes(p.platform)?JSON.stringify(p.dm):"";
/* What this browser knows about a post and the server copy does not say. */
const keepLocalParts=(x,old)=>{const mine=old&&old.dm,dm=x.comment_dm===undefined?mine:OmniPostParts.cleanDm(x.comment_dm)||(mine&&(mine.on===false||!OmniPostParts.DM_PLATFORMS.includes(old.platform))?mine:undefined);
  /* A number the platform gave stays when the server copy of a personal post is older */
  const info=old&&old.result_info,got=info&&!old.workspace_id?RESULT_KEYS.filter(k=>info.got&&info.got[k]!==undefined&&info.got[k]===old["result_"+k]):[];
  return{...(dm?{dm}:mine?{dm:undefined}:{}),...(old&&old.live_url?{live_url:old.live_url}:{}),...(info?{result_info:info}:{}),...Object.fromEntries(got.map(k=>["result_"+k,info.got[k]])),...(old&&old.files?{files:old.files}:{}),...(old&&old.assignee?{assignee:old.assignee}:{}),
    ...(old&&!x.media&&/^data:/.test(old.media||"")?{media:old.media}:{})};};
function sanitizePosts(v){const rows=dedupeIds(_arr(v).slice(0,50000) /* Cycle 34 (842): pehle valid 5,000, kharab rows asal ko nahi kaat-tin */.filter(x=>x&&typeof x==="object"&&resolvePlatform(x.platform)&&hasVisible(_str(x.text,70000))) /* Cycle 30 (753) */.map(x=>({...OmniPostParts.clean(x),...(liveUrl(x)?{live_url:liveUrl(x)}:{}),...(cleanResultInfo(x.result_info)?{result_info:cleanResultInfo(x.result_info)}:{}),id:numId(x.id),platform:resolvePlatform(x.platform), /* Cycle 19 (520): anjaan platform Instagram nahi banta, khali post nahi rehti */text:_str(x.text,70000),comment:hasVisible(_str(x.comment,5000))?_str(x.comment,5000):"" /* Cycle 31 (773) */,media:dataMediaOk(x.media)?x.media.trim():(safeUrl(x.media).length<=500?safeUrl(x.media):"") /* Cycle 22 (573): 500 se lamba link sync gira deta tha */,date:normDate39(x.date) /* Cycle 15 (405) + Cycle 39 (937) */,time:normTime(x.time),status:normEnum38(x.status,Object.keys(STATUS_LABEL),"draft") /* Cycle 38 (922/931) */ /* Cycle 25 (654) */,recycle:normRecycle39(x.recycle) /* Cycle 39 (945) */,assignee:_str(x.assignee,40).replace(/[^A-Za-z0-9_-]/g,""),order:Number.isFinite(_num(x.order??x.sort_order))?Math.min(100000000,Math.max(0,Math.round(_num(x.order??x.sort_order)))):0 /* Cycle 23 (613) */,account:(linkLikeAccount(_str(x.account,120))||badHandleShape(_str(x.account,120))||/^@+$/.test(normHandle40(_str(x.account,120)) /* Cycle 40 (957) */)||invisibleHandle(_str(x.account,120)))?"":normHandle40(_str(x.account,120)) /* Cycle 40 (957) */ /* Cycle 32 (808) */ /* Cycle 25 (667) + Cycle 26 (672) + Cycle 31 (773) */, /* Cycle 19 (520) */workspace_id:serverId(x.workspace_id)||null,workspace_name:_str(x.workspace_name,120).trim() /* Cycle 32 (808) */,server_id:serverId(x.server_id)||null,post_type:normEnum38(x.post_type,["post","reel","story","carousel","video","text"],"post"),timezone:normTz38(x.timezone) /* Cycle 38 (920/931) */, /* Cycle 15 (399) */result_reach:Math.min(1000000000000,Math.max(0,Math.floor(_num(x.result_reach)||0))),result_saves:Math.min(1000000000000,Math.max(0,Math.floor(_num(x.result_saves)||0))),result_clicks:Math.min(1000000000000,Math.max(0,Math.floor(_num(x.result_clicks)||0))),history:(()=>{let h=x.history;if(typeof h==="string"){try{h=JSON.parse(h)}catch(e){h=[]}}return Array.isArray(h)?h.slice(-30).map(e=>e&&typeof e==="object"?{...e,at:normDate39(e.at)}:e).filter(e=>e&&validDate(e.at)&&e.at<=karachiDate() /* Cycle 39 (937) */&&hasVisible(_str(e.what,120))&&typeof e.what==="string"&&e.what.length<=1920).map(e=>({at:e.at,what:_str(e.what,120)})) /* Cycle 33 (821) */:[] /* Cycle 25 (668) + Cycle 30 (763) */})(),variants:(()=>{let v=x.variants;if(typeof v==="string"){try{v=JSON.parse(v)}catch(e){v={}}}return (v&&typeof v==="object"&&!Array.isArray(v))?Object.fromEntries(Object.entries(v).map(([k,val])=>[resolvePlatform(k),val]).filter(([k],i,arr)=>k&&Object.hasOwn(LIMITS,k)&&arr.findIndex(x=>x[0]===k)===i) /* Cycle 25 (654) + Cycle 39 (953): ig wali variant key bhi asal platform hai, pehli jeet-ti hai */.slice(0,19).map(([k,val])=>[k,(typeof val==="string"&&val.length<=LIMITS[k]*16&&hasVisible(_clean(val)))?sliceChars(_clean(val),LIMITS[k]):""]) /* Cycle 33 (821) */ /* Cycle 31 (773): na-dikhne wali variant saaf */ /* Cycle 27 (703): variant mein control/bidi nahi rehta, warna sync girta tha */ /* Cycle 18 (480) */) /* Cycle 15 (404): Facebook wali lambi variant 3000 par nahi kat-ti */:{}})() /* Cycle 12 (340): string wali history/variants bhi utni hi saaf hoti hai jitni object wali */})));
  /* Cycle 13 (369): wahi server_id do posts par ho to doosri ka
     server link toot jata hai, warna share/edit ghalat post par jata tha */
  const seenServer=new Set();rows.forEach(x=>{if(x.server_id){if(seenServer.has(x.server_id))x.server_id=null;else seenServer.add(x.server_id);}});
  /* Cycle 27 (692): mustaqbil ki date/time wali posted post import
     par draft rehti hai, warna sync server par girta tha aur
     post waqt se pehle posted dikhti thi. */
  rows.forEach(x=>{if(x.status==="posted"&&x.date&&(x.date>todayInTz(x.timezone)||(x.time&&postDueMs(x)>Date.now())))x.status="draft";});
  /* Cycle 31 (773): ready baghair date ya limit se lambi ready/posted
     import par draft rehti hai, warna poora sync server par girta tha.
     Asal shakl variant ho to wahi gini jati hai. */
  rows.forEach(x=>{
    if(!["ready","posted"].includes(x.status))return;
    const own=x.variants[x.platform]||(x.platform==="LinkedIn Page"?x.variants["LinkedIn Profile"]:"");
    const eff=(typeof own==="string"&&own.trim())?own:x.text;
    if((x.status==="ready"&&!x.date)||charCount(eff)>(LIMITS[x.platform]||70000)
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
const outEmail=v=>{const t=_str(v,200).trim();return/^[^\s@<>"',;]+@[^\s@<>"',;]+\.[^\s@<>"',;]{2,}$/.test(t)?t:"";};
const outPhone=v=>{const t=_str(v,40).trim(),n=t.replace(/\D/g,"").length;return/^[+\d(][\d\s().\/-]*$/.test(t)&&n>=5&&n<=15?t:"";};
/* Contact fields, the reply decision and the message texts of a brand. Only filled ones are kept, so old rows stay as they were. */
function outExtras(x){
  const out={},put=(k,v)=>{if(v)out[k]=v;},link=v=>{const u=typeof v==="string"&&v.trim()?safeUrl(v):"";return u.length<=500?u:"";};
  put("person",_str(x.person,120).trim());put("email",outEmail(x.email));put("phone",outPhone(x.phone));
  put("profile_url",link(x.profile_url));put("website",link(x.website));
  put("outcome",Object.hasOwn(OUT_OUTCOMES,String(x.outcome||""))?String(x.outcome):"");
  put("revisit",normDate39(x.revisit));put("contact_id",_str(x.contact_id,80).trim());
  const m={};if(x.messages&&typeof x.messages==="object"&&!Array.isArray(x.messages))Object.keys(OUT_STEPS).forEach(k=>{const t=_str(x.messages[k],2000);if(t.trim())m[k]=t;});
  if(Object.keys(m).length)out.messages=m;
  return out;
}
/* Server rows know nothing about the fields above or about brands still to be written to, so both are kept from this device. */
function keepOutreachExtras(rows){
  const key=o=>normSearch(o.brand),mine=new Map(outreach.map(o=>[key(o),o])),seen=new Set(rows.map(key));
  return dedupeIds([...rows.map(r=>{const old=mine.get(key(r));return old?{...outExtras(old),...r,id:old.id}:r;}),
    ...outreach.filter(o=>o.status==="todo"&&!seen.has(key(o)))]);
}
function sanitizeOutreach(v){const rows=dedupeIds(_arr(v).slice(0,50000) /* Cycle 34 (842) */.filter(x=>x&&typeof x==="object").map(x=>{
  const todo=String(x.status||"").trim().toLowerCase()==="todo",status=todo?"todo":normEnum38(x.status,OUT_ORDER,"sent"); /* Cycle 38 (931) */
  // Cycle 18 (489): mustaqbil ki outreach tareekh sync gira deti thi
  const date=normDate39(x.date)&&normDate39(x.date)<=karachiDate()?normDate39(x.date):karachiDate(); /* Cycle 21 (562) + Cycle 39 (937) */
  let rawDates=(x.statusDates&&typeof x.statusDates==="object"&&!Array.isArray(x.statusDates))?x.statusDates:(x.status_dates&&typeof x.status_dates==="object"?x.status_dates:{});
  if(typeof x.status_dates==="string"){try{const parsed=JSON.parse(x.status_dates);if(parsed&&typeof parsed==="object"&&!Array.isArray(parsed))rawDates=parsed;}catch(e){}}
  const statusDates={};Object.entries(rawDates||{}).forEach(([rk,rv])=>{const k=String(rk).trim().toLowerCase().replace(/[\s_-]+/g,"");const dv=normDate39(rv);if(OUT_ORDER.includes(k)&&!statusDates[k]&&dv&&dv<=karachiDate())statusDates[k]=dv;}); /* Cycle 38 (931) + Cycle 39 (937/939) */ /* Cycle 18 (489) */
  if(todo)Object.keys(statusDates).forEach(k=>delete statusDates[k]);
  else if(!statusDates.sent)statusDates.sent=date;
  if(!todo&&!statusDates[status]){const sd39=normDate39(x.statusDate||x.status_date);statusDates[status]=sd39&&sd39<=karachiDate()?sd39:date;} /* Cycle 18 (489) + Cycle 39 (937) */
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
  return{id:numId(x.id),brand:normBrand(x.brand),from:fromClean,date:todo?date:statusDates.sent, /* Cycle 19 (521) */status:status,statusDate:todo?date:statusDates[status],statusDates:statusDates,note:_str(x.note,1000),website_issue:_str(x.website_issue,1000),reply:_str(x.reply,1000),next_action:_str(x.next_action,500),...outExtras(x)};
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
    const cap=(n,max)=>Math.min(max,Math.max(0,Math.floor(_num(n)||0))); /* Cycle 23 (613) */
    const row={date:normDate39(x.date),platform:resolvePlatform(x.platform) /* Cycle 39 (937) */,account:(linkLikeAccount(_str(x.account,120))||badHandleShape(_str(x.account,120))||/^@+$/.test(normHandle40(_str(x.account,120)) /* Cycle 40 (957) */)||invisibleHandle(_str(x.account,120)))?"":normHandle40(_str(x.account,120)) /* Cycle 40 (957) */ /* Cycle 32 (808) */ /* Cycle 25 (667) + Cycle 26 (672) + Cycle 31 (773) */, /* Cycle 19 (520) */followers:cap(x.followers,1000000000000),reach:cap(x.reach,1000000000000),engagement:cap(x.engagement,1000000000000),posts_count:cap(x.posts_count??x.posts,1000000000),source:normEnum38(x.source,["manual","mcp","bulkpublish","upload-post","postfast","api"],"manual") /* Cycle 38 (931) + Cycle 39 (939) */};
    byKey.set(row.platform+"|"+row.date+"|"+row.account.trim().replace(/^@+/,"") /* Cycle 32 (808) */.normalize("NFC").toLowerCase(),row); /* Cycle 25 (663) */}); /* Cycle 14 (380) */
  return [...byKey.values()].slice(0,5000); /* Cycle 34 (842) */}
const INBOX_LABEL={new:"Unread",read:"Seen",replied:"Replied",closed:"Done"};
/* Inbox fields kept only when filled: the linked post, a reply still being written (editing holds the text set aside
   while a saved reply is changed), earlier replies, and the day the owner marked a Comment to DM message as sent. */
function inboxExtras(x){
  const day=v=>{const d=normDate39(v);return d&&d<=karachiDate()?d:"";};
  const out={},postId=numId(x.post_id),draft=_str(x.draft,5000),dm=day(x.dm_sent),at=day(x.reply_at);
  if(postId)out.post_id=postId;
  if(hasVisible(draft))out.draft=draft;
  if(typeof x.editing==="string"&&x.reply)out.editing=_str(x.editing,5000);
  if(dm)out.dm_sent=dm;
  if(at&&x.reply)out.reply_at=at;
  const earlier=_arr(x.earlier).filter(r=>r&&hasVisible(_str(r.text,5000))).slice(-20).map(r=>({text:_str(r.text,5000),at:day(r.at)}));
  if(earlier.length)out.earlier=earlier;
  return out;
}
/* The server stores fewer fields than this browser. After a pull, a message we already have keeps the rest. */
function keepInboxExtras(rows){
  const key=x=>[x.platform,x.account,x.sender,x.message].join("\n").normalize("NFC").toLowerCase(),mine=new Map();
  inbox.forEach(x=>{const k=key(x);if(!mine.has(k))mine.set(k,x);});
  rows.forEach(x=>{const old=mine.get(key(x));if(!old)return;mine.delete(key(x));
    ["kind","post","post_id","draft","earlier","dm_sent","reaction"].forEach(f=>{if(old[f])x[f]=old[f];});
    if(old.reply===x.reply)["reply_at","editing"].forEach(f=>{if(old[f]!==undefined)x[f]=old[f];});});
  return rows;
}
function sanitizeInbox(v){return dedupeIds(_arr(v).slice(0,50000) /* Cycle 34 (842) */.filter(x=>x&&typeof x==="object"&&hasVisible(_str(x.message,5000))) /* Cycle 30 (753) */.map(x=>({id:numId(x.id),platform:resolvePlatform(x.platform)||"",account:(linkLikeAccount(_str(x.account,120))||badHandleShape(_str(x.account,120))||/^@+$/.test(normHandle40(_str(x.account,120)) /* Cycle 40 (957) */)||invisibleHandle(_str(x.account,120)))?"":normHandle40(_str(x.account,120)) /* Cycle 40 (957) */ /* Cycle 32 (808) */ /* Cycle 25 (667) + Cycle 26 (672) + Cycle 31 (773) */,sender: /* Cycle 19 (520) + Cycle 26 (687) + Cycle 27 (706): link ya sirf @ wala sender naam nahi hai */(linkLikeAccount(_str(x.sender,120))||/^@+$/.test(_str(x.sender,120).trim())||invisibleHandle(_str(x.sender,120))||(_str(x.sender,120).trim().startsWith("@")&&badHandleShape(_str(x.sender,120))))?"":_str(x.sender,120).trim() /* Cycle 32 (808) */ /* Cycle 31 (773) */,message:_str(x.message,5000),reply:_str(x.reply,5000),status:normEnum38(x.status,Object.keys(INBOX_LABEL),"new") /* Cycle 38 (931) */ /* Cycle 25 (654) */,kind:x.kind==="comment"||(!x.kind&&x.message_type==="comment")?"comment":"dm",post:_str(x.post,120).trim(),reaction:_str(x.reaction,20).trim(),...inboxExtras(x),received_at:normDate39(x.received_at)&&normDate39(x.received_at)<=karachiDate()?normDate39(x.received_at):karachiDate() /* Cycle 39 (937) */ /* Cycle 21 (562) */ /* Cycle 18 (489/494) */})).slice(0,5000)); /* Cycle 34 (842) */}
function sanitizeBio(v){const seenBio=new Set();return _arr(v).slice(0,50000) /* Cycle 34 (842) */ /* Cycle 16 (433) */.filter(x=>x&&typeof x==="object"&&safeBioUrl(x.url)&&safeBioUrl(x.url).length<=500&&hasVisible(_str(x.name,120))) /* Cycle 39 (943) */ /* Cycle 22 (573) + Cycle 30 (753) */ /* Cycle 17 (454): khali naam wala link sync nahi girata */.map((x,i)=>({name:_str(x.name,120).trim() /* Cycle 32 (808) */,url:safeBioUrl(x.url),sort:Number.isFinite(_num(x.sort))?Math.min(100000,Math.max(0,Math.round(_num(x.sort)))):i /* Cycle 23 (613) */,hidden:x.hidden===true})).sort((a,b)=>a.sort-b.sort)
  /* Cycle 27 (704): duplicate link import par pehla rehta hai,
     warna poora sync duplicate par girta tha. Path case asal hai,
     sirf host chhota hota hai. Sort dobara 0 se lagta hai. */
  .filter(b=>{let k=b.url;try{const u=new URL(b.url);k=u.protocol+"//"+u.host+u.pathname.replace(/\/$/,"")+u.search+u.hash;}catch(e){}
    if(seenBio.has(k))return false;seenBio.add(k);return true;})
  .slice(0,5000) /* Cycle 34 (842) */.map((b,i)=>({name:b.name,url:b.url,sort:i,...(b.hidden?{hidden:true}:{})}));} /* Cycle 13 (354): sort had se bahar ho to sync nahi girta */
function sanitizeNotes(v){const out=Object.create(null); /* Cycle 24 (642): __proto__ wali key bhi asal note rehti hai */if(v&&typeof v==="object"&&!Array.isArray(v))Object.keys(v).slice(0,5000).forEach(k=>{/* Cycle 34 (842): pehli 50 valid keys, kharab key asal ko nahi kaat-ti */if(Object.keys(out).length<50&&charCount(k)<=500)out[k]=_str(v[k],500);});return out;}
const connKey=(platform,handle)=>platform+"|"+String(handle||"").trim().replace(/^@+/,"").normalize("NFC").toLowerCase(); /* Cycle 25 (663) */ /* Cycle 19 (520): @Pixel aur pixel aik account */
const basePlatform=name=>String(name||"").split(" — ")[0];
function defaultAccountFor(platform){
  const rows=PLATFORMS.filter(x=>basePlatform(x.name)===platform);
  if(platform==="Instagram"&&!(typeof window!=="undefined"&&window.OmniWorkspaces?.extra))return "@pixel_2tech";
  if(rows.length&&!isPlaceholderHandle(rows[0].user))return rows[0].user;
  const def=PLATFORM_DEFS.find(x=>x.name===platform);return def?def.who:"";
}
const isPlaceholderHandle=h=>/(?:lagana hai|to add)$/i.test(String(h||"").trim())||["Account","Channel","Group to add"].includes(String(h||"").trim());
function accountsForPlatform(platform){
  const out=[];
  const seenH=new Set();
  const pushH=h=>{const k=String(h||"").trim().normalize("NFC").toLowerCase().replace(/^@+/,""); /* Cycle 21 (558) + Cycle 27 (705) */
    if(h&&k&&!seenH.has(k)){seenH.add(k);out.push(h);}};
  PLATFORMS.filter(x=>basePlatform(x.name)===platform).forEach(x=>{
    pushH(isPlaceholderHandle(x.user)?(PLATFORM_DEFS.find(d=>d.name===platform)||{}).who:x.user);});
  if(typeof connections!=="undefined")connections.filter(c=>c.platform===platform&&c.handle).forEach(c=>pushH(c.handle));
  if(!out.length)out.push(defaultAccountFor(platform));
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
const isConnectedAccount=(platform,handle)=>!!connected[connKey(platform,handle)];
const anyConnectedPlatform=platform=>accountsForPlatform(platform).some(h=>isConnectedAccount(platform,h))
  ||Object.keys(connected).some(k=>connected[k]&&k.startsWith(platform+"|"));
const connectedAccountCount=()=>Object.keys(connected).filter(k=>connected[k]).length;
posts=sanitizePosts(posts);outreach=sanitizeOutreach(outreach);stats=sanitizeStats(stats);bio=sanitizeBio(bio);inbox=sanitizeInbox(inbox);
notes=sanitizeNotes(notes);connected=sanitizeConnected(connected);
/* Cycle 13 (365): server library ki asal had (naam 120, text 5000,
   kind template/note bhi) yahan kat-ti nahi thi to pull ke baad
   agla push server ka data chhota karke ura deta tha */
function sanitizeCustom(v){const seen=new Set();return _arr(v).slice(0,50000) /* Cycle 34 (842) */.filter(x=>x&&typeof x==="object"&&hasVisible(_str(x.name,120))&&hasVisible(_str(x.content,5000))) /* Cycle 30 (753) */ /* Cycle 16 (433): pull par kat kar push mein server data nahi urta */
  .map(x=>{const as=normEnum38(x.kind,["caption","hook","cta"],""),kind=as?"template":normEnum38(x.kind,["hashtag","prompt","template","note","media"],"hashtag") /* Cycle 38 (931) + Cycle 39 (953): media kind hashtag nahi banta */,
    use=as||(["caption","hook","cta"].includes(x.use)?x.use:""),folder=_str(x.folder,40).trim();
    return{kind,name:_str(x.name,120).trim() /* Cycle 32 (808) */,content:_str(x.content,5000),...(kind==="template"&&use?{use}:{}),...(folder?{folder}:{})};})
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
  result_reach:0,result_saves:0,result_clicks:0,result_info:null,
  history:Array.isArray(p.history)?JSON.parse(JSON.stringify(p.history)):[],live_url:"",
  variants:p.variants&&typeof p.variants==="object"?Object.assign({},p.variants):{}});
const addHistory=(p,what)=>{if(!Array.isArray(p.history))p.history=[];p.history.push({at:karachiDate(),what:what});p.history=p.history.slice(-30);}; /* Cycle 23 (614) */
const nextOrder=()=>Math.min(100000000,posts.reduce((m,x)=>Math.max(m,+x.order||0),-1)+1); /* Cycle 36 (881): order had se aagay ja kar sync nahi girata */
function snapshotAll(){return JSON.parse(JSON.stringify({posts:posts,outreach:outreach,stats:stats,bio:bio,notes:notes,connected:connected,customItems:customItems,mediaLinks:mediaLinks,inbox:inbox,members:members}));}
function restoreAll(snap){posts=snap.posts;outreach=snap.outreach;stats=snap.stats;bio=snap.bio;notes=snap.notes;connected=snap.connected;if(snap.customItems)customItems=snap.customItems;if(snap.mediaLinks)mediaLinks=snap.mediaLinks;if(snap.inbox)inbox=snap.inbox;
  if(snap.members&&JSON.stringify(snap.members)!==JSON.stringify(members)){members=snap.members;saveMembers();renderEmployees();}}
function saveAll(){
  // Cycle 6 (213): pehle temp keys, phir asal. Beech mein fail ho to
  // purana data aadha naya aadha purana nahi banta.
  const pairs=[["sm-posts",posts],["sm-outreach",outreach],["sm-stats",stats],["sm-bio",bio],["sm-notes",notes],["sm-connected",connected],["sm-custom",customItems],["sm-media",mediaLinks],["sm-inbox",inbox]];
  /* Cycle 23 (616): fail par tmp/marker peeche nahi rehta, aur aadha
     likha gaya data purani shakl par wapis jata hai. Wapis lagana bhi
     fail ho tabhi marker rehta hai taake reload par poora naya data
     lag jaye, aadha naya aadha purana nahi. */
  const oldRaw={};pairs.forEach(([k])=>{try{oldRaw[k]=localStorage.getItem(k)}catch(e){oldRaw[k]=null}});
  const cleanTmp=()=>pairs.forEach(([k])=>{try{localStorage.removeItem(k+"-tmp")}catch(e){}});
  for(const [k,v] of pairs)if(!store.set(k+"-tmp",v)){cleanTmp();return false;}
  try{localStorage.setItem("sm-save-marker","1")}catch(e){cleanTmp();return false}
  for(const [k,v] of pairs)if(!store.set(k,v)){
    let rolledBack=true;
    pairs.forEach(([kk])=>{try{if(oldRaw[kk]===null)localStorage.removeItem(kk);else localStorage.setItem(kk,oldRaw[kk]);}catch(e){rolledBack=false;}});
    if(rolledBack){try{localStorage.removeItem("sm-save-marker")}catch(e){}cleanTmp();}
    return false;}
  try{localStorage.removeItem("sm-save-marker")}catch(e){}
  pairs.forEach(([k])=>{try{localStorage.removeItem(k+"-tmp")}catch(e){}});
  return true;}
function preserveFocus(fn){const a=document.activeElement;const key=a&&a.dataset?a.dataset.fkey:null;fn();
  if(key){const all=[...document.querySelectorAll('[data-fkey="'+key+'"]')],el=all.find(x=>x.getClientRects().length)||all[0];if(el)el.focus({preventScroll:true});}}
function resetEditUI(){editId=null;preEditDraft=null;const c=document.getElementById("cancel-edit");if(c)c.hidden=true;
  const b=document.getElementById("add-post-btn");if(b)b.textContent="Add to queue";}
function copyText(txt,msg){
  const done=()=>toast(msg),fail=()=>toast("Copy failed. Select the text and copy it manually.");
  if(navigator.clipboard&&window.isSecureContext){navigator.clipboard.writeText(txt).then(done).catch(fail);return}
  const ta=document.createElement("textarea");ta.value=txt;ta.style.position="fixed";ta.style.opacity="0";
  document.body.appendChild(ta);ta.select();
  try{document.execCommand("copy")?done():fail()}catch(e){fail()}
  ta.remove();
}
/* The message goes into the open pop-up. Outside it, the pop-up covers it, blocks its Undo button and hides it from screen readers. */
let toastBox=null;
function placeToast(){const open=[...document.querySelectorAll("dialog:modal")],a=document.activeElement,at=open.find(d=>d.contains(a))||open.pop()||document.body;
  toastBox=toastBox||document.getElementById("toast");if(toastBox.parentNode===at)return false;at.append(toastBox);return true;}
document.addEventListener("close",e=>{if(toastBox&&e.target.contains(toastBox))placeToast();},true);
function toast(msg,undoFn){
  const moved=placeToast(),el=toastBox;
  el.textContent=msg;el.classList.add("show");el.classList.toggle("action",!!undoFn);
  /* A status box that has just moved is often not read out, so its text is set once more. */
  if(moved)setTimeout(()=>{if(el.firstChild&&el.firstChild.data===String(msg))el.firstChild.replaceWith(String(msg));},150);
  if(undoFn){const b=document.createElement("button");b.type="button";b.textContent="Undo";
    /* Hidden first, so a message from the undo itself (such as a failed save) stays on screen. */
    b.onclick=()=>{el.classList.remove("show","action");Promise.resolve(undoFn()).then(ok=>{if(ok!==false&&!el.classList.contains("show"))toast("Undone");});};el.appendChild(b);}
  const hide=()=>{if(el.matches(":hover,:focus-within")){toastTimer=setTimeout(hide,3000);return;} /* it waits while someone is on it */
    el.classList.remove("show","action");};
  clearTimeout(toastTimer);toastTimer=setTimeout(hide,undoFn?15000:2200);
}
/* Undo sits at the end of the page, too many Tab presses away for 15 seconds. Ctrl Z presses it, except while typing. */
document.addEventListener("keydown",e=>{
  if(!(e.ctrlKey||e.metaKey)||e.shiftKey||e.altKey||e.defaultPrevented||e.key.toLowerCase()!=="z")return;
  const b=document.querySelector("#toast.show button"),a=document.activeElement;
  if(!b||(a&&a.matches("input:not([type=checkbox],[type=radio]),textarea,[contenteditable='true']")))return;
  e.preventDefault();b.click();
});
/* Cycle 7 (42): browser confirm/prompt ki jagah apna dialog.
   Esc ya bahar click = Cancel. Password wala prompt type=password. */
let askResolve=null;const askQueue=[];
function askDialog(msg,withInput,def,type,opts){
  // Cycle 8 (237): do dialog aik saath ayein to doosra line mein lagta
  // hai, pehla promise atka nahi rehta
  if(askResolve)return new Promise(resolve=>askQueue.push([msg,withInput,def,type,resolve,opts]));
  return new Promise(resolve=>{
    const dlg=document.getElementById("ask-dialog");
    const input=document.getElementById("ask-input");
    document.getElementById("ask-msg").textContent=msg;
    const link=document.getElementById("ask-link"),okBtn=document.getElementById("ask-ok");
    link.hidden=!(opts&&opts.href);if(opts&&opts.href){link.href=opts.href;link.textContent="Open platform screen";}
    /* The button says what happens, and it is red when something goes away */
    const goes=/^(Delete|Remove|Erase|Discard|Disconnect)\b/.exec(!withInput&&msg||"");
    okBtn.textContent=(opts&&opts.okLabel)||(goes?goes[1]:"OK");
    okBtn.classList.toggle("ask-danger",/^(Delete|Remove|Erase|Discard|Disconnect|Reset|Clear)\b/.test(okBtn.textContent));
    input.hidden=!withInput;
    input.type=type||"text";
    input.value=def||"";
    askResolve=resolve;
    if(!dlg.open)dlg.showModal();
    (withInput?input:document.getElementById("ask-ok")).focus();
    if(withInput)input.select();
  });
}
function askDone(val){
  const dlg=document.getElementById("ask-dialog");
  if(dlg.open)dlg.close();
  if(askResolve){const r=askResolve;askResolve=null;r(val);}
  const next=askQueue.shift();
  if(next)askDialog(next[0],next[1],next[2],next[3],next[5]).then(next[4]);
}
document.getElementById("ask-ok").addEventListener("click",()=>{
  const input=document.getElementById("ask-input");
  askDone(input.hidden?true:input.value);
});
document.getElementById("ask-cancel").addEventListener("click",()=>{
  const input=document.getElementById("ask-input");
  askDone(input.hidden?false:null);
});
document.getElementById("ask-dialog").addEventListener("cancel",e=>{
  e.preventDefault();
  const input=document.getElementById("ask-input");
  askDone(input.hidden?false:null);
});
document.getElementById("ask-dialog").addEventListener("click",e=>{
  if(e.target===e.currentTarget){
    const input=document.getElementById("ask-input");
    askDone(input.hidden?false:null);
  }
});
document.getElementById("ask-input").addEventListener("keydown",e=>{
  if(e.key==="Enter"){e.preventDefault();askDone(e.target.value);}
});
const askConfirm=(msg,opts)=>askDialog(msg,false,undefined,undefined,opts);
const askPrompt=(msg,def,type)=>askDialog(msg,true,def,type);
function dueCount(){return outreach.filter(isDue).length;}
function setCount(id,txt){const el=document.getElementById(id);if(!el)return;
  /* The side bar shows only the number; the full words stay in the tooltip. Writing the long words first and
     cutting them a moment later made every badge jump on each click. Counters on the pages keep their words. */
  if(id==="nav-whatsapp"&&!backend.token)txt=waUnreadText();
  const full=txt;if(el.closest("nav"))txt=(/^(\d+)/.exec(full)||[,full])[1];
  if(full!==txt)el.title=full;else el.removeAttribute("title");
  const prev=el.textContent;if(prev!==txt)el.textContent=txt;
  el.classList.toggle("alert",/\b(new|due|ready|overdue|unread)\b/i.test(full)); /* attention counts show a dot, the rest only on hover */
  /* A count that really changed gives one small bump, so a queued post or a new reply is felt */
  if(prev&&txt&&prev!==txt&&!matchMedia("(prefers-reduced-motion: reduce)").matches){
    el.classList.remove("bump");void el.offsetWidth;el.classList.add("bump");
    setTimeout(()=>el.classList.remove("bump"),700);}}
/* The WhatsApp number counts chats with something unread, the same as the Unread filter on its page. */
function waUnreadText(){const n=waChats().filter(t=>t.unread).length;return n?n+" unread":"";}
/* Chats saved on this device. The sample chat a new browser shows is not a message to the user. */
function waChats(){try{if(localStorage.getItem("sm-wa-local-threads")===null&&!backend.token)return [];}catch(e){return [];}
  return window.OmniWhatsAppInbox?.threads?.()||[];}
function renderNavCounts(){
  const freshInbox=inbox.filter(x=>x.status==="new").length;
  /* The number beside Queue is what waits for the person: posts whose time has passed and new client replies */
  const late=posts.filter(p=>p.status!=="posted"&&p.date&&postDueMs(p)<Date.now()).length;
  const news=typeof shareNewsCount!=="undefined"&&shareNewsCount||0;
  setCount("nav-queue",[late&&late+" overdue",news&&plural(news,"new client reply","new client replies")].filter(Boolean).join(", ")||(posts.length?plural(posts.length,"post","posts"):""));
  const due=dueCount();
  setCount("nav-outreach",due?due+" due":(outreach.length?plural(outreach.length,"brand","brands"):""));
  const freshCm=inbox.filter(x=>x.status==="new"&&x.kind==="comment").length,freshDm=freshInbox-freshCm;
  setCount("nav-inbox-count",freshDm?freshDm+" new":"");
  setCount("nav-comments-count",freshCm?freshCm+" new":"");
  if(!backend.token)setCount("nav-whatsapp","");
  paintNotifBadge();
  setCount("nav-connect",connectedAccountCount()+"/"+Math.max(PLATFORMS.length,connectedAccountCount())); /* Badge sirf ginati: "0/22 accounts" sidebar mein clip hota tha, label pehle hi Connect accounts hai */
  /* Cycle 23 (614): anay wali post asal due waqt par hai, device tareekh par nahi */
  const upcoming=posts.filter(p=>p.status!=="posted"&&p.date&&postDueMs(p)>=Date.now()).length;
  setCount("nav-calendar",upcoming?upcoming+" upcoming":"");
  setCount("nav-accounts",connectedAccountCount()?String(connectedAccountCount()):""); /* Connected only; saved placeholders are not accounts yet */
  setCount("nav-analytics",stats.length?plural(stats.length,"record","records"):"");
  setCount("nav-competitors",(()=>{const v=store.get("sm-competitors",[]);const n=Array.isArray(v)?v.length:0;return n?plural(n,"competitor","competitors"):"";})());
  setCount("nav-library",plural(bio.length+TAGSETS.length+PROMPTS.length+customItems.length+mediaLinks.length,"item","items"));
  let draft="";try{const dv2=JSON.parse(localStorage.getItem("sm-composer-draft-v2")||"null");
    draft=dv2&&typeof dv2==="object"?(dv2.text||""):(localStorage.getItem("sm-composer-draft")||"");}catch(e){}
  setCount("nav-composer",String(draft).trim()?"draft saved":"");
}

/* Contacts and Campaigns rows: built here so index.html stays under its byte budget. Icons come from the shared sprite. */
[["whatsapp","contacts","Contacts","user-check"],["<analytics","campaigns","Ads & Campaigns","megaphone"],["<analytics","sites","Sites & Funnels","globe"]].forEach(([beside,id,label,icon])=>{
  const where=beside[0]==="<"?"beforebegin":"afterend",after=beside.replace("<","");
  const ref=document.querySelector('#nav button[data-s="'+after+'"]');if(!ref||document.getElementById("nav-"+id))return;
  ref.insertAdjacentHTML(where,'<button type="button" data-s="'+id+'" title="'+label.replace("&","&amp;")+'"><svg class="navicon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><use href="vendor/design/lucide-nav.svg#'+icon+'"/></svg>'+label.replace("&","&amp;")+'<span class="count" id="nav-'+id+'"></span></button>');
});
let currentSection="dashboard"; /* name of the open section; yt-comments.js, composer-media.js and others read it */
document.getElementById("nav").addEventListener("click",e=>{
  const b=e.target.closest("button");if(!b)return;
  if(!b.dataset.s)return; /* Inbox/Settings jump entries: document handler opens the real section */
  if(e.isTrusted&&(e.ctrlKey||e.metaKey))return openInNewTab(b.dataset.s);
  keepScroll();
  document.querySelectorAll("nav button").forEach(x=>{x.classList.remove("active");x.removeAttribute("aria-current")});
  b.classList.add("active");b.setAttribute("aria-current","page");currentSection=b.dataset.s;
  /* Connect lives under Accounts in the menu: highlight that row, the hidden one only routes */
  if(b.dataset.s==="connect"){b.classList.remove("active");b.removeAttribute("aria-current");
    const ac=document.querySelector('#nav button[data-s="accounts"]');if(ac){ac.classList.add("active");ac.setAttribute("aria-current","page");}}
  if(b.dataset.s==="inbox"&&b.dataset.view&&b.isTrusted)inboxView=b.dataset.view; /* a real click picks the view; openSection("inbox") keeps the current one */
  const swapSection=()=>{document.querySelectorAll(".section").forEach(x=>x.classList.remove("active"));
  const secEl=document.getElementById("s-"+b.dataset.s);if(secEl)secEl.classList.add("active");};
  /* Modern motion v2 (2026-12-19): View Transition crossfade GSAP entrance
     ke saath double layer ban kar ghost/halka karta tha (screenshot saboot),
     is liye swap seedha hai aur ek hi tez GSAP stagger transition hai. */
  swapSection();
  // Cycle 6 (124): sirf khula section render hota hai
  ({dashboard:renderDash,assistant:renderAssistant,queue:renderPosts,calendar:renderCal,outreach:renderOutreach,
    accounts:renderAccounts,analytics:renderStats,competitors:renderCompetitors,whatsapp:renderWhatsapp,contacts:()=>window.OmniContacts?.render(),comments:()=>{paintCommentsSignIn();renderInbox();},campaigns:()=>window.OmniCampaigns?.render(),sites:()=>window.OmniSites?.render(),inbox:renderInbox,settings:()=>{renderBackupNote();paintSlotTimes();paintSettingsExtras();},library:renderLibrary}[b.dataset.s]||(()=>{}))();
  if(b.dataset.s==="whatsapp"){
    if(cleanWaUrl(store.get("sm-whatsapp-url","")))checkWhatsApp();
    else paintWaStatus("Status not checked. Save a companion URL or choose Check again to test "+WA_DEFAULT_URL+".",null,"unchecked");
    window.OmniWhatsAppInbox?.enter();
  }else window.OmniWhatsAppInbox?.leave();
  if(b.dataset.s==="connect")loadConnections();
  if(b.dataset.s==="analytics")void quietResults();
  if(b.dataset.s==="team")loadTeam();
  if(b.dataset.s==="queue"){loadPublishQueue();loadShareLinks();mergeTeamPosts();}
  if(b.dataset.s==="outreach")window.OmniOutreachStops?.sync();
  if(b.dataset.s==="composer")renderComposerWorkspace();
  syncBottom(b.dataset.s);enterPage(b,e.isTrusted);
  offerNextStep();
  requestAnimationFrame(()=>{animateSection(document.getElementById("s-"+b.dataset.s));if(b.dataset.s==="library"&&window.moveLibInd)moveLibInd(false);});
});
var settingsWant=""; /* the tab named in an address such as #settings/backup */
function openSection(name){let sub="";[name,sub=""]=String(name||"").split("/");const b=[...document.querySelectorAll("nav button[data-s]")].find(x=>x.dataset.s===name);if(!b)return;if(name==="settings")settingsWant=sub;b.click();} /* Cycle 12 (339): ghalat hash selector gira nahi sakta */
/* Every page opened gets its own browser history entry {page, i: place in the list, y: scroll}. Back and Forward then move
   between pages, and return to the spot the user left. */
let pageIndex=0,pageReady=false,pageY=null,pageTyped=false;
const pageState=()=>{const s=history.state;return s&&typeof s==="object"&&typeof s.page==="string"?s:null;};
/* Settings has an address per tab, such as #settings/backup: keep the tab when only the entry changes */
const settingsTab=()=>(/^#settings\/([\w-]+)$/.exec(location.hash)||["",""])[1];
const setPageState=(st,push)=>{const tab=!push&&st.page==="settings"?settingsTab():"";try{history[push?"pushState":"replaceState"](st,"","#"+st.page+(tab?"/"+tab:""));}catch(e){}};
function keepScroll(){const s=pageState();if(pageReady&&s&&s.page===currentSection)setPageState({...s,y:Math.round(scrollY)});}
const pageLabel=name=>{const b=document.querySelector('#nav button[data-s="'+name+'"]');
  return b?([...b.childNodes].find(n=>n.nodeType===3&&n.data.trim())||{data:b.title}).data.trim():"Today";};
function paintTitle(name){const W=window.OmniWorkspaces;document.title=pageLabel(name||currentSection)+(W?.several()?" | "+W.current().name:"")+" | OmniSocial";}
function enterPage(b,pressed){
  const name=b.dataset.s,was=pageState(),back=pageY;pageY=null;
  let y=0;
  if(back!==null)y=back;
  else if(!pageReady){y=was&&was.page===name?+was.y||0:0;pageIndex=was?+was.i||0:0;setPageState({page:name,i:pageIndex,y});}
  else if(pageTyped)setPageState({page:name,i:++pageIndex,y:0}); /* the browser has already made the entry */
  else if(was&&was.page===name)setPageState({page:name,i:pageIndex,y:0});
  else setPageState({page:name,i:++pageIndex,y:0},true);
  paintTitle(name);
  /* A page opened by a shortcut or a link may sit outside a short side bar. A pressed row never moves it. */
  const bar=pressed?null:b.closest("aside");
  if(bar&&bar.scrollHeight>bar.clientHeight){const r=b.getBoundingClientRect(),box=bar.getBoundingClientRect();
    if(r.height&&(r.top<box.top||r.bottom>box.bottom))bar.scrollTop+=r.top-box.top-bar.clientHeight/2;}
  const go=()=>window.scrollTo({top:y,behavior:"instant"});go();
  if(y)requestAnimationFrame(()=>{if(currentSection===name)go();});
  if(!pageReady)return;
  /* The control that was pressed may be gone now: keep the keyboard on the new page instead of at the top of the document */
  const a=document.activeElement;
  if(!a||a===document.body||a.id==="more-open"||!a.getClientRects().length||(back!==null&&a.closest("nav"))){
    const h=document.querySelector("#s-"+name+" :is(h1,.pagetitle,h2)");
    if(h&&h.getClientRects().length){h.tabIndex=-1;h.focus({preventScroll:true});}}
}
let scrollTimer;
addEventListener("scroll",()=>{clearTimeout(scrollTimer);scrollTimer=setTimeout(keepScroll,150);},{passive:true});
/* Back closes what lies on top first: a dialog, or an open conversation on a phone. */
function closeTopLayer(){
  const dlg=[...document.querySelectorAll("dialog[open]")].pop();
  if(dlg){if(dlg.dispatchEvent(new Event("cancel",{cancelable:true}))&&dlg.open)dlg.close();return true;}
  const list=[...document.querySelectorAll(".section.active :is(.chat-back,.wa-back-to-list)")].find(x=>x.getClientRects().length);
  if(list){list.click();return true;}
  return false;
}
window.addEventListener("popstate",e=>{
  const st=e.state;if(!st||typeof st.page!=="string")return; /* a typed address: hashchange opens it */
  const step=pageIndex-(+st.i||0);
  if(step&&closeTopLayer()){history.go(step);return;}
  pageIndex=+st.i||0;
  if(st.page===currentSection){window.scrollTo({top:+st.y||0,behavior:"instant"});return;}
  pageY=+st.y||0;openSection(st.page==="settings"&&settingsTab()?"settings/"+settingsTab():st.page);pageY=null;
});
const PAGE_NAMES={today:"dashboard",home:"dashboard",write:"composer",post:"composer",messages:"inbox",ai:"assistant",ads:"campaigns",funnels:"sites"};
/* Opens the page an address asks for. Anything unknown says so and leaves the user on a real page. */
function openAddress(hash){
  let raw=hash.slice(1);try{raw=decodeURIComponent(raw);}catch(e){}
  let name=raw.split(/[?&/]/)[0].trim().toLowerCase();name=PAGE_NAMES[name]||name;
  if(document.querySelector('#nav button[data-s="'+CSS.escape(name)+'"]')&&document.getElementById("s-"+name)
    &&(name!==currentSection||!pageReady||(name==="settings"&&settingsTab())))return openSection(name==="settings"&&settingsTab()?"settings/"+settingsTab():name);
  setPageState({page:currentSection,i:pageTyped?++pageIndex:pageIndex,y:Math.round(scrollY)});
  paintTitle();
  if(raw&&name!==currentSection&&!document.getElementById(raw)) /* an id is a jump inside the open page */
    toast("There is no page called “"+sliceChars(raw,40)+"”. You are on "+pageLabel(currentSection)+".");
}
function openInNewTab(name){window.open(location.pathname+"#"+name,"_blank","noopener");}
document.querySelectorAll("#nav,#bottomnav").forEach(bar=>{
  /* Middle click on a page name opens it in a new tab, like a link */
  const page=e=>e.button===1&&e.target.closest("button[data-s]");
  bar.addEventListener("mousedown",e=>{if(page(e))e.preventDefault();});
  bar.addEventListener("auxclick",e=>{const b=page(e);if(b){e.preventDefault();openInNewTab(b.dataset.s);}});
});
document.querySelector("a.skip")?.addEventListener("click",e=>{e.preventDefault();
  const m=document.getElementById("main");m.tabIndex=-1;m.focus();m.scrollIntoView({block:"start",behavior:"instant"});});
function applyInviteHash(){
  const h=location.hash||"";
  if(!h.startsWith("#team?"))return false;
  const q=new URLSearchParams(h.slice(6));
  const ws=q.get("invite_ws"),token=q.get("invite_token"),be=q.get("be");
  if(!ws||!token)return false;
  openSection("team");
  const wsEl=document.getElementById("team-accept-ws"),tokEl=document.getElementById("team-accept-token");
  if(wsEl)wsEl.value=ws;if(tokEl)tokEl.value=token;
  const det=document.getElementById("team-accept-details");if(det)det.open=true;
  if(be){const beEl=document.getElementById("be-url");
    /* Cycle 24 (638): invite wala backend chup chaap nahi lagta,
       khali field ho tab bhi server ka naam saaf dikhta hai */
    if(beEl&&!beEl.value){beEl.value=be;
      beStatus("The invite link set the backend address to "+be+". Before logging in, check this is the right server. Only enter your password on a server you trust.");}
    else if(beEl&&beEl.value.replace(/\/+$/,"")!==be.replace(/\/+$/,""))
      beStatus("The invite link contains the backend address "+be+". Before logging in, check this is the right server, then update the address in Settings and log in.");}
  setPageState({page:"team",i:pageIndex,y:0});
  toast(backend.token?"Invite filled in. Tap Join team."
    :"Invite filled in. Log in to the server first, then tap Join team.");
  return true;
}
window.addEventListener("hashchange",()=>{
  if(pageState())return; /* one of our own entries: Back and Forward are done in popstate */
  for(let n=0;n<5&&document.querySelector("dialog[open]");n++)closeTopLayer();
  pageTyped=true;if(!applyInviteHash()&&!applyConnectHash())openAddress(location.hash);pageTyped=false;});

/* One three-dot menu for the secondary actions of a row. items: [label, action, args JSON, danger?] */
function kebabMenu(label,items){
  return `<button type="button" class="ghost icon-more" aria-haspopup="menu" aria-expanded="false" aria-label="${esc(label)}" title="More actions" data-act="toggleMore" data-ev="click" data-args='["$this",0]'><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><circle cx="12" cy="5" r="1.8" fill="currentColor"/><circle cx="12" cy="12" r="1.8" fill="currentColor"/><circle cx="12" cy="19" r="1.8" fill="currentColor"/></svg></button>
    <div class="more-menu" role="menu" hidden>${items.map(i=>`<button type="button" role="menuitem"${i[3]?' class="danger"':""} data-act="${i[1]}" data-ev="click" data-args='${i[2]}'>${esc(i[0])}</button>`).join("")}</div>`;
}
function postHTML(p,selectable,inQueue){
  /* Cycle 30 (759): 70,000 wala caption queue/dashboard mein poora
     nahi chapta, mobile sust ho jata tha. Poora Edit/Copy mein hai. */
  const effText=effectiveVariant(p); /* Cycle 32 (810): card wahi dikhata hai jo publish hogi */
  const shownText=charCount(effText)>600?sliceChars(effText,600)+"… (full caption in Edit or Copy)":effText;
  const shownComment=p.comment&&charCount(p.comment)>300?sliceChars(p.comment,300)+"…":p.comment;
  const tag=esc(p.platform+" post"+(effText.trim()?": "+sliceChars(effText.trim().replace(/\s+/g," "),40):"")); /* tells rows apart when a screen reader lists the buttons */
  return `<div class="item${selectable&&selectedPosts.has(p.id)?" selected":""}" data-post-id="${numId(p.id)}">${selectable?`<input type="checkbox" class="pick" aria-label="Select ${tag}" ${selectedPosts.has(p.id)?"checked":""} data-act="toggleSelect" data-ev="change" data-args='[${numId(p.id)},"$checked"]'>`:""}<span class="draghandle" role="button" tabindex="0" title="Drag to move" aria-label="Move ${esc(p.platform)} post. Use the up and down arrow keys" data-fkey="post-drag-${numId(p.id)}">⠿</span><div class="main">
    <div class="meta">${platChip(p.platform)}<span>${esc(p.platform)}${p.account?" — "+esc(p.account):""}</span>${p.workspace_id?`<span class="badge review">Team: ${esc(p.workspace_name||("workspace "+p.workspace_id))}</span>`:""}<span>${esc({post:"Post",reel:"Reel/Short",story:"Story",carousel:"Carousel",video:"Video",text:"Text"}[p.post_type]||"Post")}</span><span>${inQueue&&p.date?esc(whenText(p)):esc(p.date||"no date set")+(p.time?" "+esc(clockText(p.time)):"")}${p.timezone&&p.timezone!=="Asia/Karachi"?" ("+esc(p.timezone)+")":""}</span>${isOverduePost(p)?'<span class="badge due">Overdue</span>':""}<span class="badge ${esc(p.status)}">${STATUS_LABEL[p.status]||esc(p.status)}</span></div>
    <div class="text">${esc(shownText)}</div>
    ${OmniPostParts.media(p)}${OmniPostParts.badges(p)}
    ${inQueue?(window.OmniTeamApproval?.note(p)||"")+(window.OmniDeliveryCheck?.note(p)||""):""}
    ${p.comment?`<div class="desc mt2">First comment: ${esc(shownComment)}</div>`:""}
    ${p.recycle?`<div class="desc mt2">Repeats every ${esc(p.recycle)} days</div>`:""}
    ${p.assignee&&memberName(p.assignee)?`<div class="desc mt2">Assigned to ${esc(memberName(p.assignee))}</div>`:""}
    ${hasResult(p)?`<div class="desc mt2">Result: ${resultWords(p)}${resultSource(p)?` <span class="res-src">${esc(resultSource(p))}</span>`:""}</div>`:resultWhy(p)?`<div class="desc mt2 res-why"><span>No numbers yet. ${esc(resultWhy(p).why)}</span>${resultStepBtn(p)}</div>`:""}
    ${p.history&&p.history.length?`<details class="desc mt2"><summary>History (${p.history.length})</summary>${p.history.slice().reverse().map(h=>esc(h.at)+" — "+esc(h.what)).join("<br>")}</details>`:""}
    ${safeUrl(p.live_url)?`<div class="meta mt2">Live post: <a href="${esc(safeUrl(p.live_url))}" target="_blank" rel="noopener noreferrer">${esc(sliceChars(safeUrl(p.live_url).replace(/^https?:\/\/(www\.)?/,""),60))}</a></div>`:""}
    ${safeUrl(p.media)?`<div class="meta mt2">Media: <a href="${esc(safeUrl(p.media))}" target="_blank" rel="noopener noreferrer">${esc(p.media)}</a></div>`:""}
  </div><div class="acts">
    ${inQueue?(window.OmniTeamApproval?.button(p)||"")+(window.OmniDeliveryCheck?.button(p)||""):""}
    ${inQueue&&needsHandPost(p)&&!window.OmniDeliveryCheck?.isHeld(p)?`<button type="button" class="btn" data-act="postNow" data-ev="click" data-args='[${numId(p.id)}]' aria-label="Post now: ${tag}">Post now</button>`:""}
    <button type="button" class="ghost" data-act="editPost" data-ev="click" data-args='[${numId(p.id)}]' aria-label="Edit ${tag}">Edit</button>
    <button type="button" class="ghost icon-more" aria-haspopup="menu" aria-expanded="false" aria-label="More actions for this post: ${tag}" title="More actions" data-fkey="post-more-${numId(p.id)}" data-act="toggleMore" data-ev="click" data-args='["$this",${numId(p.id)}]'><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><circle cx="12" cy="5" r="1.8" fill="currentColor"/><circle cx="12" cy="12" r="1.8" fill="currentColor"/><circle cx="12" cy="19" r="1.8" fill="currentColor"/></svg></button>
    <div class="more-menu" role="menu" hidden>
      ${p.status!=="posted"?`<button type="button" role="menuitem" data-act="postNow" data-ev="click" data-args='[${numId(p.id)}]'>Post now by hand</button>`:""}
      <button type="button" role="menuitem" data-act="copyPost" data-ev="click" data-args='[${numId(p.id)}]'>Copy caption</button>
      ${OmniPostParts.menu(p).map(m=>`<button type="button" role="menuitem" data-post-part="${esc(m[1])}" data-post-ref="${numId(p.id)}">${esc(m[0])}</button>`).join("")}
      <button type="button" role="menuitem" data-act="cycleStatus" data-ev="click" data-args='[${numId(p.id)}]'>Change status</button>
      <button type="button" role="menuitem" data-act="dupPost" data-ev="click" data-args='[${numId(p.id)}]'>Duplicate</button>
      <button type="button" role="menuitem" data-act="recyclePost" data-ev="click" data-args='[${numId(p.id)}]'>Repeat in ${+p.recycle||14} days</button>
      <button type="button" role="menuitem" data-act="editPostResult" data-ev="click" data-args='[${numId(p.id)}]'>${hasResult(p)?"Edit results":"Add results"}</button>
      <button type="button" role="menuitem" data-act="sharePostLink" data-ev="click" data-args='[${numId(p.id)}]'>Share with client</button>
      <button type="button" role="menuitem" data-act="movePost" data-ev="click" data-args='[${numId(p.id)},-1]'>Move up</button>
      <button type="button" role="menuitem" data-act="movePost" data-ev="click" data-args='[${numId(p.id)},1]'>Move down</button>
      <button type="button" role="menuitem" class="danger" data-act="delPost" data-ev="click" data-args='[${numId(p.id)}]'>Delete</button>
    </div>
  </div></div>`;
}
function manualOrder(){
  return [...posts].sort((a,b)=>((a.order||0)-(b.order||0))||((a.date||"9999")<(b.date||"9999")?-1:(a.date||"9999")>(b.date||"9999")?1:0)||(a.id-b.id)); /* Cycle 17 (455) */
}
function saveOrder(list){
  list.forEach((p,i)=>{const real=posts.find(x=>x.id===p.id);if(real)real.order=i;});
  return store.set("sm-posts",posts);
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
/* The next posts for Today: everything not posted yet, earliest first. Same tie rule as the Queue. */
function upNext(){
  const at=new Map(),live=manualOrder().filter(p=>p.status!=="posted");
  live.forEach(p=>at.set(p,postDueMs(p)));
  return live.sort((a,b)=>(at.get(a)-at.get(b))||0);
}
const UP_NEXT_SHOWN=4;
let queueListIds=[]; /* every post that matches the Queue filters, in the order on screen */
const postPageOpen=id=>!!document.getElementById("s-"+id)?.classList.contains("active");
/* The list a move works on: Up next on Today, otherwise the Queue as filtered and sorted now. */
function moveContext(id){
  if(postPageOpen("dashboard")){const list=upNext();return {today:true,byTime:true,list,shown:Math.min(UP_NEXT_SHOWN,list.length)};}
  const byId=new Map(posts.map(p=>[p.id,p])),list=queueListIds.map(x=>byId.get(x)).filter(Boolean);
  const sort=(document.getElementById("q-sort")||{}).value||"date";
  return list.some(p=>p.id===id)?{byTime:sort==="date",list,shown:list.length}:{byTime:false,list:manualOrder(),shown:posts.length};
}
/* Moving by hand shows only in By date (it changes times) and My order. From any other sort, the order on screen becomes My order. */
function manualSortGate(){ /* Cycle 30 (757) */
  const sortEl=document.getElementById("q-sort");
  if(!sortEl||sortEl.value==="manual"||sortEl.value==="date")return false;
  sortEl.value="manual";return true;}
function wallAt(ms,tz){
  const q=Object.fromEntries(new Intl.DateTimeFormat("en-CA",{timeZone:tz||"Asia/Karachi",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).formatToParts(new Date(ms)).map(x=>[x.type,x.value]));
  return {date:q.year+"-"+q.month+"-"+q.day,time:q.hour+":"+q.minute};}
function whenText(p){
  if(!p.date)return "no date";
  const t=todayInTz(p.timezone),d=p.date===t?"Today":p.date===addDaysISO(t,1)?"Tomorrow":
    new Date(p.date+"T12:00:00Z").toLocaleDateString("en-GB",{weekday:"short",day:"numeric",month:"short",year:p.date.slice(0,4)===t.slice(0,4)?undefined:"numeric",timeZone:"UTC"});
  return d+(p.time?" "+clockText(p.time):"");}
/* A time for one post between two others and never in the past: its own time of day first, then the best time and the queue times. */
function freeTimeBetween(p,low,high,day){
  const tz=p.timezone||"Asia/Karachi",now=Date.now(),from=Math.max(low,now);
  const msOf=s=>postDueMs({date:s.date,time:s.time,timezone:tz});
  const ok=s=>{const ms=msOf(s);return ms>from&&ms<high&&(!day||s.date===day)?s:null;};
  const first=day||wallAt(from,tz).date;
  const days=Array.from({length:day?1:3},(_,d)=>addDaysISO(first,d));
  for(const time of [p.time,BEST[p.platform]].filter(validTime))for(const date of days){const hit=ok({date,time});if(hit)return hit;}
  for(const date of days)for(const time of slotsFor(date)){const hit=ok({date,time});if(hit)return hit;}
  const base=day?Math.max(from,msOf({date:day,time:"00:00"})):from,top=day?Math.min(high,msOf({date:day,time:"23:59"})+60000):high;
  return ok(wallAt(Math.ceil((base+36e5)/9e5)*9e5,tz))
    ||(isFinite(top)&&top-base>12e4?ok(wallAt(Math.ceil((base+top)/2/6e4)*6e4,tz)):null)
    ||(day?null:wallAt(low>now?low:isFinite(high)?high:now+36e5,tz));}
/* New times for a drop in a list that runs by date. Posts that are passed trade time slots with the moved one, so the card stays where it was dropped.
   Posted posts and team posts are never changed, and no post gets a time in the past. day: the date heading above the drop, when there is one. */
function planTimeMove(list,p,to,day){
  const isPosted=x=>x.status==="posted",now=Date.now();
  if(isPosted(p))return {stop:"A posted post keeps its date. To arrange posted posts, sort by My order"};
  if(p.workspace_id)return {stop:"Change a team post date in Edit so it goes through the approval flow"};
  to=list.filter(x=>x!==p).slice(0,to).filter(x=>!isPosted(x)).length;
  const live=list.filter(x=>!isPosted(x)),rest=live.filter(x=>x!==p),from=live.indexOf(p);
  const due=new Map(live.map(x=>[x,postDueMs(x)])),late=new Set(live.filter(x=>due.get(x)<=now)),changes=new Map();
  const at=x=>due.get(x),give=(x,s)=>{changes.set(x,{date:s.date,time:s.time});due.set(x,postDueMs({date:s.date,time:s.time,timezone:x.timezone}));};
  const dated=rest.filter(x=>isFinite(at(x))).length;
  day=validDate(day||"")?day:"";
  const inOrder=()=>[...rest.slice(0,to),p,...rest.slice(to)];
  const done=()=>({changes,final:[...inOrder(),...list.filter(isPosted)],from,to});
  const alone=()=>{ /* only this post changes */
    const low=to?at(rest[to-1]):-Infinity,high=to<rest.length?at(rest[to]):Infinity;
    const slot=high>now?(freeTimeBetween(p,low,high,day)||freeTimeBetween(p,low,high,"")):null;
    if(!slot)return {stop:"Nothing changed. A post cannot get a time in the past"};
    give(p,slot);return done();};
  if(!isFinite(at(p))){
    if(to>=dated&&!day)return to===from?null:done();
    to=Math.max(to,rest.filter(x=>late.has(x)).length);
    return alone();}
  const wanted=to;to=Math.min(to,dated);
  const newDay=day&&(to===from?p:to>from?rest[to-1]:rest[to]).date!==day;
  if(to===from&&!newDay)return wanted>to?{stop:"Posts without a date stay last. To take the date off this post, open Edit"}:null;
  const passed=rest.slice(Math.min(from,to),Math.max(from,to));
  if(newDay||passed.some(x=>x.workspace_id)||(late.has(p)&&passed.some(x=>!late.has(x))))return alone();
  const win=to>from?[...passed,p]:[p,...passed],soon=win.filter(x=>!late.has(x)),takers=soon.length?soon:win;
  const slots=takers.map(x=>({ms:at(x),date:x.date,time:x.time,tz:x.timezone})).sort((x,y)=>x.ms-y.ms);
  takers.forEach((x,i)=>{const s=slots[i];if(s.ms!==at(x))give(x,s.tz===x.timezone?s:wallAt(s.ms,x.timezone));});
  if(soon.length){ /* overdue posts that now come after a planned one get the next free time behind it */
    let behind=false;const order=inOrder();
    win.forEach(x=>{if(!late.has(x)){behind=true;return;}if(!behind)return;
      const i=order.indexOf(x),next=order.slice(i+1).find(y=>at(y)>now);
      give(x,freeTimeBetween(x,at(order[i-1]),next?at(next):Infinity,""));});}
  return done();}
/* One sentence that says exactly what a move changed. */
function moveMessage(p,plan){
  const others=[...plan.changes.keys()].filter(x=>x!==p),own=plan.changes.has(p),n=others.length;
  if(!own&&!n)return "Order saved. Dates and times did not change";
  if(!n)return p.platform+" is now "+whenText(p)+". No other post changed";
  if(!own)return p.platform+" keeps "+whenText(p)+". "+(n===1?"The overdue "+others[0].platform+" post is now "+whenText(others[0]):n+" overdue posts got new times after it");
  if(n===1)return "Times swapped. "+p.platform+" is now "+whenText(p)+", "+others[0].platform+" is now "+whenText(others[0]);
  return p.platform+" is now "+whenText(p)+". The "+n+" posts it passed each moved "+(plan.to<plan.from?"later":"earlier");}
/* Arrow keys: several steps in a row are one change with one Undo. */
let lastKeyMove=null;
const orderState=()=>JSON.stringify(posts.map(x=>[x.id,x.date,x.time,x.order,x.status]));
/* Moves a post to place `to` (counted without the post itself) in the list on screen. opts: {day, byKey} */
function reorderPost(id,to,opts){
  opts=opts||{};
  const ctx=moveContext(id),list=ctx.list,from=list.findIndex(x=>x.id===id),p=list[from];
  if(!p)return false;
  const sortEl=document.getElementById("q-sort");
  let snap=new Map(posts.map(x=>[x.id,{date:x.date,time:x.time,order:x.order,history:[...(x.history||[])]}])),oldSort=sortEl?sortEl.value:"";
  if(opts.byKey&&lastKeyMove&&lastKeyMove.id===id&&lastKeyMove.state===orderState()){snap=lastKeyMove.snap;oldSort=lastKeyMove.sort;}
  const putBack=()=>{posts.forEach(x=>{const o=snap.get(x.id);if(o)Object.assign(x,o,{history:[...o.history]});});if(sortEl)sortEl.value=oldSort;};
  let msg,saved;
  if(ctx.byTime){
    const plan=planTimeMove(list,p,to,opts.day);
    if(!plan)return false;
    if(plan.stop){toast(plan.stop);return false;}
    plan.changes.forEach((slot,x)=>{const was=(x.date||"no date")+(x.time?" "+x.time:"");Object.assign(x,slot);
      addHistory(x,"Moved from "+was+" to "+slot.date+(slot.time?" "+slot.time:""));});
    msg=moveMessage(p,plan);
    /* Equal times and posts without a date keep their place through the saved order */
    const byTime=manualOrder().filter(x=>plan.final.includes(x)).sort((a,b)=>(postDueMs(a)-postDueMs(b))||0).filter(x=>x.status!=="posted");
    saved=byTime.every((x,i)=>x===plan.final[i])?store.set("sm-posts",posts):saveVisibleOrder(plan.final);
  }else{
    if(to===from)return false;
    const next=list.filter(x=>x!==p);next.splice(to,0,p);
    msg=(manualSortGate()?"The Queue is now in My order. ":"Order saved. ")+"Dates and times did not change";
    saved=saveVisibleOrder(next);
  }
  if(!saved){putBack();refreshPostViews();return false;}
  refreshPostViews();
  lastKeyMove=opts.byKey?{id,state:orderState(),snap,sort:oldSort}:null;
  const undo=()=>{putBack();lastKeyMove=null;if(store.set("sm-posts",posts))refreshPostViews();};
  if(opts.byKey){
    const now=moveContext(id),at=now.list.findIndex(x=>x.id===id)+1;
    sayMove(msg+". Place "+at+" of "+now.shown);
    const t=toastBox||document.getElementById("toast");t.setAttribute("aria-live","off");toast(msg,undo);setTimeout(()=>t.setAttribute("aria-live","polite"),400);
  }else toast(msg,undo);
  return true;
}
function sayMove(msg){
  let el=document.getElementById("post-move-live");
  if(!el){el=document.createElement("div");el.id="post-move-live";el.className="sr-only";el.setAttribute("aria-live","assertive");document.body.appendChild(el);}
  el.textContent="";setTimeout(()=>{el.textContent=msg;},30);}
function movePost(id,dir,byKey){
  const ctx=moveContext(id),i=ctx.list.findIndex(p=>p.id===id),j=i+dir;
  if(i<0)return;
  if(j<0||j>=ctx.shown){const m=dir<0?"Already at the top":ctx.today&&ctx.list.length>ctx.shown?"Already at the bottom of Up next. Open Queue to move it further":"Already at the bottom";
    return toast(m);}
  reorderPost(id,j,{byKey:!!byKey});
}
/* Repaints every open view of the posts, so the side bar, Today, Queue, Calendar and Analytics always agree. The page keeps its place. */
let quietStats=false; /* the Today numbers count up when the page opens, not after every small change */
function refreshPostViews(){const y=window.scrollY;quietStats=true;try{preserveFocus(()=>{renderPosts();renderDash();});}finally{quietStats=false;}if(Math.abs(window.scrollY-y)>1)window.scrollTo(0,y);}
/* Live line on Today: time to the next scheduled post, refreshed while the page is open */
function renderLiveNext(){
  const el=document.getElementById("dash-live");if(!el)return;
  const now=Date.now();
  const up=posts.filter(p=>p.status!=="posted").map(p=>({p,t:postDueMs(p)})).filter(x=>isFinite(x.t)).sort((a,b)=>a.t-b.t);
  const next=up.find(x=>x.t>=now);
  const late=up.filter(x=>x.t<now&&x.p.status==="ready").length;
  if(!next&&!late){el.hidden=true;return;}
  const fmt=ms=>{const m=Math.max(1,Math.round(ms/60000));if(m<60)return m+" min";const h=Math.floor(m/60);
    if(h<24)return h+"h "+(m%60)+"m";return Math.floor(h/24)+"d "+(h%24)+"h";};
  el.hidden=false;
  el.innerHTML='<span class="live-dot" aria-hidden="true"></span><span>'
    +(next?"Next post in "+fmt(next.t-now)+" · "+esc(next.p.platform):"")
    +(late?(next?" · ":"")+late+" overdue":"")+"</span>";}
/* A post can become overdue, or a new day can start, while the page is open: then every view is painted again */
let clockSeen="";
setInterval(()=>{if(document.hidden)return;if(postPageOpen("dashboard"))renderLiveNext();
  const soon=addDaysISO(karachiDate(),1),seen=karachiDate()+"|"+posts.filter(p=>p.date&&p.date<=soon&&isOverduePost(p)).length;
  if(seen===clockSeen)return;
  if(clockSeen){if(dragPostId!==null||dragCalId!==null||document.querySelector("dialog[open],.more-menu:not([hidden])"))return;refreshPostViews();}
  clockSeen=seen;},30000);
function renderDash(){
  const now=new Date();
  renderLiveNext();
  document.getElementById("dash-title").textContent="Today";
  const counts={draft:0,review:0,ready:0,posted:0};
  posts.forEach(p=>counts[p.status]=(counts[p.status]||0)+1);
  const due=dueCount();
  /* Cycle 23 (614): dashboard ki tareekh Karachi par hai */
  const dateStr=new Date(karachiDate()+"T12:00:00Z").toLocaleString("en",{weekday:"long",day:"numeric",month:"long",timeZone:"UTC"});
  document.getElementById("dash-sub").innerHTML=esc(dateStr)+'<span class="wide-only"> — '+(
    counts.ready?plural(counts.ready,"post ready","posts ready")+" to publish or copy-paste.":
    posts.length>counts.posted?plural(posts.length-counts.posted,"post","posts")+" waiting in the queue, none Ready yet.":
    posts.length?"All "+plural(posts.length,"post is","posts are")+" marked Posted. Write the next one.":
    "No posts yet. Write the first one.")+"</span>";
  const connDone=backend.token?connections.filter(c=>c.status==="connected").length:connectedAccountCount();
  /* Asad 2026-12-19: purane Today cards wapas — bara number,
     label neeche, supporting ring/bars right-top, rang wali top
     strip. Hero violet card wala design pasand nahi aya. */
  const totalPosts=counts.ready+counts.draft+counts.review;
  document.getElementById("dash-stats").innerHTML=`
    <div>${ringChip(counts.ready,totalPosts||counts.ready,"Posts ready")}<div class="n">${counts.ready}</div><div class="l">Posts ready</div></div>
    <div class="${due?"hot":""}">${barsChip([due,counts.ready,counts.review],"Follow-up due")}<div class="n">${due}</div><div class="l">Follow-up due</div></div>
    <div><span class="sup sup-letter" aria-hidden="true">D</span><div class="n">${counts.draft}</div><div class="l">${counts.draft===1?"Draft remaining":"Drafts remaining"}</div></div>
    <div><span class="sup sup-letter sup-letter-pink" aria-hidden="true">R</span><div class="n">${counts.review}</div><div class="l">In review</div></div>
    <div class="${connections.some(c=>c.status==="reconnect_needed")?"hot":""}">${ringChip(connDone,PLATFORMS.length,"Accounts connected")}<div class="n">${connDone}</div><div class="l">${backend.token?"Accounts connected":"Accounts marked as connected"}</div></div>`;
  const next=upNext().slice(0,UP_NEXT_SHOWN); /* Cycle 18 (491) + Cycle 19 (518) */
  document.getElementById("dash-next").innerHTML=next.length?next.map(p=>postHTML(p,true)).join(""):
    '<div class="empty">'+(posts.length?'<b>Nothing is waiting.</b> Every post is marked Posted. Write the next one and give it a date.':'<b>No posts yet.</b> Write the first one and give it a date.')+'<div class="emptyact"><button type="button" class="btn" data-act="openSection" data-ev="click" data-args=\'[\"composer\"]\'>Write a post</button></div></div>';
  const dueList=outreach.filter(isDue).sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:a.id-b.id); /* Cycle 18 (491) */
  /* Cycle 31 (792): dashboard par pehlay 20 due, baqi outreach mein */
  document.getElementById("dash-due").innerHTML=dueList.length?dueList.slice(0,20).map(outreachHTML).join("")+(dueList.length>20?'<div class="empty">'+(dueList.length-20)+' more follow-ups due. See them all in Outreach.</div>':""):
    '<div class="empty"><b>No follow-ups due.</b> Day-3 and day-7 reminders land here.</div>';
  renderChart("dash-chart");
  const recent=[...outreach].sort((a,b)=>{const ka=a.statusDate||a.date,kb=b.statusDate||b.date;return kb>ka?1:kb<ka?-1:b.id-a.id;}).slice(0,4); /* Cycle 18 (491) */
  document.getElementById("dash-outreach").innerHTML=recent.length?recent.map(outreachHTML).join(""):
    '<div class="empty"><b>No brands logged yet.</b> Add each brand you DM.<div class="emptyact"><button type="button" class="ghost" data-act="openSection" data-ev="click" data-args=\'[\"outreach\"]\'>Add a brand</button></div></div>';
  renderOnboard();renderNavCounts();renderBulkBar();
  if(postPageOpen("dashboard")&&!quietStats)countUp(document.getElementById("dash-stats"));
  if(postPageOpen("calendar"))renderCal();else if(postPageOpen("analytics"))renderAnalytics();
}
/* The big numbers on Today count from the last value they showed to the new one. A number that did not change
   stays still, and a second render during the count carries on instead of starting again. */
const countSeen=new Map();
function countUp(root){
  if(!root)return;
  const still=MOTION_RM()||document.hidden||!window.gsap;
  root.querySelectorAll(".n").forEach((el,i)=>{
    const node=el.childNodes[0];
    if(el.querySelector(".n-of")||!node||node.nodeType!==3)return; /* "0/22" keeps its second number */
    const target=parseInt(node.nodeValue.replace(/[^0-9-]/g,""),10);
    if(!isFinite(target)||target<0||target>999999)return;
    const key=root.id+"|"+i,was=countSeen.get(key),o=was||{v:0};
    if(was)window.gsap?.killTweensOf(o);else countSeen.set(key,o);
    const write=()=>{node.nodeValue=String(Math.round(o.v));};
    if(still||o.v===target){o.v=target;write();return;}
    write();
    gsap.to(o,{v:target,duration:.45,ease:"power3.out",onUpdate:write,onComplete:()=>{o.v=target;write();}});
  });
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
  if(!rows.length){el.innerHTML='<div class="empty"><b>No follower records yet.</b> Add numbers in Analytics to see growth here.<div class="emptyact"><button type="button" class="ghost" data-act="openSection" data-ev="click" data-args=\'[\"analytics\"]\'>Add numbers</button></div></div>';return;}
  // Cycle 6 (10): bar pichlay record se growth dikhata hai, kul followers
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
  el.innerHTML='<div class="chart" role="img" aria-label="Followers growth chart: '+rows.map((x,i)=>esc(x.platform)+" "+Number(x.followers).toLocaleString("en")+(growth[i]===null?", add another record to see growth":", vs previous record "+growth[i])).join(", ")+'">'+
    rows.map((x,i)=>'<div class="col"><span class="v">'+(growth[i]===null?"—":(growth[i]>0?"+":"")+Number(growth[i]).toLocaleString("en"))+'</span><i data-dyn="height:'+Math.max(3,Math.round(Math.abs(growth[i]||0)/max*88))+'px'+(growth[i]<0?';background:var(--color-danger)':'')+'"></i><span class="k">'+esc(x.platform)+(x.account?'<br>'+esc(x.account):'')+'<br>'+Number(x.followers).toLocaleString("en")+' followers</span></div>').join("")+"</div>"
    +'<p class="hintline">Bars show change from the previous record; total followers are listed below.</p>'
    +'<details class="chartdata"><summary>View chart numbers as a list</summary><table><thead><tr><th>Platform</th><th>Followers</th><th>Growth</th><th>Date</th></tr></thead><tbody>'
    +rows.map((x,i)=>'<tr><td>'+platChip(x.platform)+esc(x.platform)+'</td><td>'+Number(x.followers).toLocaleString("en")+'</td><td>'+(growth[i]===null?"—":growth[i])+'</td><td>'+esc(x.date||"")+'</td></tr>').join("")
    +'</tbody></table></details>';
}
const STATUS_ORDER={ready:0,review:1,draft:2,posted:3};
function queueDateLabel(date,rows){
  if(!date)return "No date set";
  const zones=[...new Set((rows||[]).map(r=>r&&r.timezone||"Asia/Karachi"))];
  const labels=new Set(zones.map(tz=>{
    const t=todayInTz(tz),tomorrow=addDaysISO(t,1);
    return date===t?"Today":date===tomorrow?"Tomorrow":"";
  }));
  if(labels.size===1){
    const only=[...labels][0];
    if(only)return only;
  }
  return new Date(date+"T12:00:00Z").toLocaleDateString("en",{weekday:"long",day:"numeric",month:"long",timeZone:"UTC"});
}
function dayLabel(ds,tz,keepDate){
  if(!ds)return "No date set";
  /* Cycle 22 (591): Aaj/Kal post ke timezone se hai, device se nahi */
  const t=todayInTz(tz||"Asia/Karachi");
  const tomorrow=addDaysISO(t,1); /* Cycle 33 (832) */
  if(ds===t)return "Today";if(ds===tomorrow)return "Tomorrow";
  if(ds<t&&!keepDate)return "Overdue";
  return new Date(ds+"T00:00:00").toLocaleDateString("en",ds<t?{weekday:"short",day:"numeric",month:"long",year:"numeric"}:{weekday:"long",day:"numeric",month:"long"});
}
function renderQueueChips(){
  const counts={draft:0,review:0,ready:0,posted:0};posts.forEach(p=>counts[p.status]++);
  const cur=document.getElementById("q-filter").value;
  const items=[["","All",posts.length],["ready","Ready",counts.ready],["review","Review",counts.review],["draft","Draft",counts.draft],["posted","Posted",counts.posted]];
  document.getElementById("q-chips").innerHTML=items.map(([v,l,n])=>
    `<button type="button" class="chipbtn" aria-pressed="${cur===v}" data-act="setQueueFilter" data-ev="click" data-args='["${escArg(v)}"]'>${l}<span class="n">${n}</span></button>`).join("");
}
function setQueueFilter(v){document.getElementById("q-filter").value=v;renderPosts();}
let lastVisiblePostIds=new Set();
function pruneSelection(){
  const shown=new Set(shownPostIds());
  [...selectedPosts].forEach(id=>{if(!shown.has(id))selectedPosts.delete(id);});
  refreshPostViews();
}
/* The same bar for the Queue and for Up next on Today */
function renderBulkBar(){
  const alive=[...selectedPosts].filter(id=>posts.some(p=>p.id===id)),n=alive.length;
  let today=document.getElementById("dash-bulkbar");const list=document.getElementById("dash-next");
  if(!today&&list){today=document.createElement("div");today.id="dash-bulkbar";today.className="bulkbar";today.setAttribute("role","region");today.setAttribute("aria-label","Actions for selected posts");list.before(today);}
  [[document.getElementById("bulkbar"),lastVisiblePostIds],[today,new Set([...(list?list.querySelectorAll(".item[data-post-id]"):[])].map(x=>+x.dataset.postId))]].forEach(([bar,shown])=>{
    if(!bar)return;
    const hidden=alive.filter(id=>!shown.has(id)).length,all=n>0&&[...shown].every(id=>selectedPosts.has(id));
    const act=(name,label,arg)=>`<button type="button" class="ghost small" data-act="${name}" data-ev="click"${arg?` data-args='["${arg}"]'`:""}>${label}</button>`;
    bar.classList.toggle("show",n>0);
    bar.innerHTML=n?`<span class="n">${plural(n,"post selected","posts selected")}${hidden?", "+hidden+" of them not shown here; the action will still apply to them":""}</span>
    ${hidden?act("pruneSelection","Remove hidden from selection"):""}${all?"":act("selectAllShown","Select all shown")}
    ${act("bulkStatus","Mark ready","ready")}${act("bulkStatus","Mark in review","review")}${act("bulkStatus","Mark posted","posted")}${act("bulkStatus","Mark draft","draft")}
    ${act("bulkCopy","Copy")}
    <button type="button" class="ghost small danger" data-act="bulkDelete" data-ev="click">Delete</button>
    <button type="button" class="plain" data-act="clearSelect" data-ev="click">Clear selection</button>`:"";});
}
const shownPostIds=()=>postPageOpen("dashboard")?[...document.querySelectorAll("#dash-next .item[data-post-id]")].map(x=>+x.dataset.postId):[...lastVisiblePostIds];
function selectAllShown(){shownPostIds().forEach(id=>selectedPosts.add(id));refreshPostViews();}
let queueShowLimit=200,queueShowSig=""; /* Cycle 33 (829) */
function showMorePosts(){queueShowLimit+=200;renderPosts();}
function renderPosts(){
  const q=searchFold((document.getElementById("q-search").value||"").trim()); /* Cycle 26 (682) */
  const qAccount=q.replace(/^@+/,""); /* Cycle 23 (615) + Cycle 24 (640): sirf @ likhne par saari posts nahi atin */
  const f=document.getElementById("q-filter").value||"";
  const pf=(document.getElementById("q-platform")||{}).value||"";
  const sort=(document.getElementById("q-sort")||{}).value||"date";
  if(sort!==store.get("sm-queue-sort","date"))store.set("sm-queue-sort",sort);
  const byDateTime=(a,b)=>(postDueMs(a)-postDueMs(b))||0; /* Cycle 19 (518): barabar par manual tartib rehti hai */
  let list=manualOrder();
  if(sort==="date")list.sort(byDateTime);
  else if(sort==="new")list.sort((a,b)=>b.id-a.id);
  else if(sort==="platform")list.sort((a,b)=>a.platform.localeCompare(b.platform)||byDateTime(a,b));
  else if(sort==="status")list.sort((a,b)=>(STATUS_ORDER[a.status]-STATUS_ORDER[b.status])||byDateTime(a,b));
  const wsSel=document.getElementById("q-workspace");
  if(wsSel){const seen=new Map();posts.forEach(p=>{if(p.workspace_id)seen.set(String(p.workspace_id),p.workspace_name||("workspace "+p.workspace_id));});
    const cur=wsSel.value;
    wsSel.innerHTML='<option value="">All posts</option><option value="personal">My posts only</option>'+[...seen].map(([v,l])=>`<option value="${esc(v)}">Team: ${esc(l)}</option>`).join("");
    wsSel.value=[...wsSel.options].some(o=>o.value===cur)?cur:"";}
  // Cycle 10 (284): filter select ke dobara banne ke baad parho, warna
  // ghayab workspace ka purana filter khali list dikhata rehta tha
  const wf=(document.getElementById("q-workspace")||{}).value||"";
  const af=(document.getElementById("q-assignee")||{}).value||"";
  const queueSig=[q,f,pf,sort,wf,af,recycleOnly].join("|");
  if(queueSig!==queueShowSig){queueShowSig=queueSig;queueShowLimit=200;} /* Cycle 33 (829) */
  // Cycle 35 (874): har post ke saaray field aik dafa fold hotay
  // hain, har field alag nahi; 5,000 posts par search sust thi.
  // Cycle 13 (371) + Cycle 16 (441) + Cycle 17 (458):
  // recycle/result/history se bhi dhundo hota hai
  const postSearch35=p=>searchFold([p.text,p.platform,({Instagram:"ig insta", "Facebook Page":"fb facebook","Facebook Group":"fb facebook group","LinkedIn Profile":"li linkedin","LinkedIn Page":"li linkedin page",YouTube:"yt","TikTok":"tt","X (Twitter)":"x twitter","WhatsApp Business":"whatsapp","Telegram Channel":"telegram","Google Business Profile":"google business gbp"})[p.platform]||"", /* Cycle 40 (972): ig/fb/yt se bhi milta hai */p.workspace_name||"",p.comment||"",
    STATUS_LABEL[p.status],p.date||"",p.media||"",Object.values(p.variants||{}).join("\n"),
    p.time||"",p.timezone||"",p.post_type||"",String(p.recycle||""),
    [p.result_reach,p.result_saves,p.result_clicks].join(" "),
    (p.history||[]).map(h=>h.what).join("\n")].join("\n"));
  list=list.filter(p=>(!f||p.status===f)&&(!pf||p.platform===pf)&&(!recycleOnly||p.recycle)
    &&(!wf||(wf==="personal"?!p.workspace_id:String(p.workspace_id)===wf))
    &&(!af||(af==="none"?!p.assignee:p.assignee===af))
    &&(!q||postSearch35(p).includes(q)
      ||(qAccount&&searchFold(p.account||"").replace(/^@+/,"").includes(qAccount))));
  if(recycleOnly&&list.length)list=[...list];
  let shownList=list.slice(0,queueShowLimit); /* Cycle 33 (829): 5,000 card aik saath DOM mein nahi, mobile sust ho jata tha */
  let moreHtml=list.length>shownList.length?'<div class="empty">Showing first '+shownList.length+' of '+list.length+' posts.<div class="emptyact"><button type="button" class="ghost" data-act="showMorePosts" data-ev="click">Show 200 more</button></div></div>':"";
  if(!list.length){
    document.getElementById("posts").innerHTML=!posts.length?
      '<div class="empty"><b>Your queue is empty.</b> Write a caption, pick a platform and date, and it will sit here until it is due.<div class="emptyact"><button type="button" class="btn" data-act="openSection" data-ev="click" data-args=\'[\"composer\"]\'>Write a post</button></div></div>':
      '<div class="empty"><b>No post matches this search or filter.</b> The queue still holds your posts; widen the filter to see them.<div class="emptyact"><button type="button" class="ghost" data-act="clearQueueFilters" data-ev="click">Clear search and filters</button></div></div>';
  }else if(sort==="date"){
    /* Cycle 23 (615): aik hi din wali posts timezone ki wajah se
       beech mein kat kar do dafa header nahi banati. Pehle guzri
       hui, phir har din aik group mein, group ke andar asal waqt. */
    /* Posted posts come last, newest day first: the top of the list is always what comes next */
    const groupKey=p=>p.status==="posted"?"posted "+(p.date||""):isOverduePost(p)?"past":(p.date||"none");
    const groupRank=p=>p.status==="posted"?"9999-99-99 "+(p.date||"0000-00-00").replace(/\d/g,d=>9-d):groupKey(p)==="past"?"0000-00-00":groupKey(p)==="none"?"9999-99-99":groupKey(p);
    list=[...list].sort((a,b)=>groupRank(a).localeCompare(groupRank(b))||byDateTime(a,b));
    /* Cycle 34 (843): shownList group tartib ke baad banta hai,
       warna din beech mein kat kar header do dafa ata tha */
    shownList=list.slice(0,queueShowLimit);
    moreHtml=list.length>shownList.length?'<div class="empty">Showing first '+shownList.length+' of '+list.length+' posts.<div class="emptyact"><button type="button" class="ghost" data-act="showMorePosts" data-ev="click">Show 200 more</button></div></div>':"";
    let html="",lastKey=null;const inGroup={};list.forEach(p=>{const k=groupKey(p);inGroup[k]=(inGroup[k]||0)+1;});
    shownList.forEach(p=>{
      const key=groupKey(p),posted=p.status==="posted"; /* Cycle 19 (518) */
      if(key!==lastKey){lastKey=key;const n=inGroup[key];
        html+=`<div class="daygroup" data-day="${key==="past"||posted?"":esc(p.date||"")}">${posted?"Posted: ":""}${esc(dayLabel(key==="past"?"2000-01-01":p.date,p.timezone,key!=="past"))}<span>${plural(n,"post","posts")}</span></div>`;}
      html+=postHTML(p,true,true);
    });
    document.getElementById("posts").innerHTML=html+moreHtml;
  }else{
    document.getElementById("posts").innerHTML=shownList.map(p=>postHTML(p,true,true)).join("")+moreHtml; /* Cycle 33 (829) */
  }
  lastVisiblePostIds=new Set(shownList.map(p=>p.id)); /* Cycle 33 (829) */
  queueListIds=list.map(p=>p.id);
  const qc=document.getElementById("q-count"),filtered=!!(q||f||pf||wf||af||recycleOnly);
  qc.textContent=(filtered?list.length+" of ":"")+plural(posts.length,"post","posts")+(recycleOnly?". Recurring series: to stop one, edit the post and turn off repeat, or stop all here":"");
  const qcButton=(label,fn)=>{const b=document.createElement("button");b.type="button";b.className="plain";b.textContent=label;b.onclick=fn;qc.append(" ",b);};
  if(recycleOnly&&list.length)qcButton("Stop all series",stopAllRecycle);
  if(filtered&&posts.length)qcButton("Clear filters",()=>{clearQueueFilters();document.getElementById("q-search").focus({preventScroll:true});});
  renderQueueChips();renderBulkBar();
}
let dragPostId=null,recycleOnly=false;
function toggleRecycleOnly(){recycleOnly=!recycleOnly;const b=document.getElementById("q-recycle-btn");if(b)b.setAttribute("aria-pressed",String(recycleOnly));renderPosts();}
async function stopAllRecycle(){const n=posts.filter(p=>p.recycle).length;if(!n)return toast("No recurring posts");if(!(await askConfirm("Stop "+n+" recurring post series? The posts will stay; only recycling will stop.")))return;const was=new Map(posts.map(p=>[p.id,p.recycle]));posts.forEach(p=>{if(p.recycle){p.recycle=0;addHistory(p,"Recycle series stopped");}});const back=()=>posts.forEach(p=>{if(was.get(p.id))p.recycle=was.get(p.id);});if(!store.set("sm-posts",posts)){back();return;}refreshPostViews();toast("All recurring series stopped",()=>{back();if(store.set("sm-posts",posts))refreshPostViews();});}
/* The chosen Queue sort is remembered, so an order made by hand is still there after a reload */
const QUEUE_SORTS=["date","manual","new","platform","status"];
{const el=document.getElementById("q-sort"),v=store.get("sm-queue-sort","date");if(el&&QUEUE_SORTS.includes(v))el.value=v;}
const calmMotion=()=>!!(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches);
/* Scrolls the page while something is dragged near its top or bottom edge. Returns a function that stops it. */
function edgeScroll(pointerY,moved){
  let raf=0;const zone=90;
  const step=()=>{const y=pointerY(),bottom=window.innerHeight-(window.innerWidth<=760?70:0),top=60;let v=0;
    if(y<top+zone)v=-Math.min(12,Math.ceil((top+zone-y)/9));else if(y>bottom-zone)v=Math.min(12,Math.ceil((y-(bottom-zone))/9));
    if(v){const was=window.scrollY;window.scrollBy({top:v,behavior:"instant"});if(window.scrollY!==was)moved();}
    raf=requestAnimationFrame(step);};
  raf=requestAnimationFrame(step);return ()=>cancelAnimationFrame(raf);}
/* Dragging a post by its handle, on Today and in Queue, with mouse, pen or finger. The card is lifted and follows the pointer,
   the other cards make room at once, and an empty place shows where it will land. */
function wirePostDrag(){
  document.addEventListener("pointerdown",e=>{
    const handle=e.target.closest&&e.target.closest(".draghandle"),box=handle&&handle.closest("#posts,#dash-next");
    if(!box||e.button>0||dragPostId!==null)return;
    const card=handle.closest(".item[data-post-id]"),kids=[...box.children].filter(el=>el.matches(".item[data-post-id],.daygroup")),me=kids.indexOf(card);
    if(me<0)return;
    e.preventDefault();closeMoreMenus();
    try{handle.setPointerCapture(e.pointerId);}catch(err){}
    const id=+card.dataset.postId,startY=e.clientY,startScroll=window.scrollY;
    let y=startY,lifted=false,at=me,stopEdge=null,home=[],step=0,slot=null;
    const lift=()=>{
      lifted=true;dragPostId=id;box.classList.add("is-reordering");
      const base=box.getBoundingClientRect().top+window.scrollY;
      home=kids.map(el=>{const q=el.getBoundingClientRect(),top=q.top+window.scrollY-base;return {el,top,h:q.height,bottom:top+q.height,head:el.matches(".daygroup")};});
      const mine=home[me],next=home[me+1],prev=home[me-1];
      step=next?next.top-mine.top:prev?mine.bottom-prev.bottom:mine.h;
      slot=document.createElement("div");slot.className="drop-slot";slot.setAttribute("aria-hidden","true");slot.style.height=mine.h+"px";slot.style.transform="translateY("+mine.top+"px)";
      box.appendChild(slot);void slot.offsetHeight;slot.classList.add("on");
      home.forEach((x,i)=>{if(i!==me)x.el.classList.add("drag-shift");});
      card.classList.add("dragging");
      if(e.pointerType==="touch"&&navigator.vibrate)try{navigator.vibrate(8);}catch(err){}
      stopEdge=edgeScroll(()=>y,place);};
    /* Where the card would sit when it is put before row k */
    const landing=k=>k===me||k===me+1?home[me].top:k>me?home[k-1].bottom-home[me].h:home[k].top;
    const place=()=>{
      const dy=y-startY+window.scrollY-startScroll,top=home[me].top+dy,first=home[0].head?1:0,off=k=>Math.abs(landing(k)-top);
      card.style.transform="translateY("+dy+"px)";
      let best=at;for(let k=first;k<=home.length;k++)if(off(k)<off(best)-4)best=k;
      if(best===me+1)best=me;
      if(best===at)return;
      at=best;slot.style.transform="translateY("+landing(at)+"px)";
      home.forEach((x,i)=>{if(i!==me)x.el.style.transform=i>me&&i<at?"translateY("+-step+"px)":i<me&&i>=at?"translateY("+step+"px)":"";});};
    const move=ev=>{y=ev.clientY;if(!lifted&&Math.abs(y-startY)<4)return;if(!lifted)lift();place();};
    const finish=(drop)=>{
      ["pointermove","pointerup","pointercancel","lostpointercapture"].forEach(n=>handle.removeEventListener(n,on));
      document.removeEventListener("keydown",onEsc,true);
      if(!lifted){if(drop)toast("Drag this handle up or down to move the post. On a keyboard, use the arrow keys");return;}
      stopEdge();const from=cardTops(box);
      slot.remove();box.classList.remove("is-reordering");card.classList.remove("dragging");
      home.forEach(x=>{x.el.classList.remove("drag-shift");x.el.style.transform="";});dragPostId=null;
      if(drop&&at!==me){const heads=home.slice(0,at).filter(x=>x.head);
        reorderPost(id,home.filter((x,i)=>!x.head&&i!==me&&i<at).length,{day:heads.length?heads[heads.length-1].el.dataset.day||"":""});}
      settleCards(box,from,id);};
    const on=ev=>ev.type==="pointermove"?move(ev):finish(ev.type==="pointerup");
    const onEsc=ev=>{if(ev.key==="Escape"){ev.preventDefault();ev.stopPropagation();finish(false);}};
    ["pointermove","pointerup","pointercancel","lostpointercapture"].forEach(n=>handle.addEventListener(n,on));
    document.addEventListener("keydown",onEsc,true);
  });
  document.addEventListener("keydown",e=>{
    const handle=e.target.closest&&e.target.closest(".draghandle");
    if(!handle||!handle.closest("#posts,#dash-next"))return;
    if(e.key!=="ArrowUp"&&e.key!=="ArrowDown"){if(e.key==="Enter"||e.key===" "){e.preventDefault();toast("Use the up and down arrow keys to move this post");}return;}
    e.preventDefault();
    const box=handle.closest("#posts,#dash-next"),from=cardTops(box);
    movePost(+handle.closest(".item").dataset.postId,e.key==="ArrowUp"?-1:1,true);
    settleCards(box,from,+(document.activeElement?.closest?.(".item[data-post-id]")?.dataset.postId||0));
    if(document.activeElement&&document.activeElement.classList.contains("draghandle"))document.activeElement.closest(".item").scrollIntoView({block:"nearest",behavior:"instant"});
  });
}
const cardTops=box=>new Map([...box.querySelectorAll(".item[data-post-id]")].map(r=>[r.dataset.postId,r.getBoundingClientRect().top+window.scrollY]));
/* Cards glide from where they were to their new place. The card that was moved is set down last, on top of the others. */
function settleCards(box,from,moved){
  const calm=calmMotion(),ease="cubic-bezier(0.22,1,0.36,1)";
  box.querySelectorAll(".item[data-post-id]").forEach(r=>{const was=from.get(r.dataset.postId),mine=+r.dataset.postId===moved;if(was===undefined)return;
    if(mine){r.classList.add("landed");setTimeout(()=>r.classList.remove("landed"),900);}
    if(calm)return;
    const d=was-(r.getBoundingClientRect().top+window.scrollY),far=Math.abs(d)>1&&Math.abs(d)<4000;
    if(mine)r.animate([{transform:"translateY("+(far?d:0)+"px) scale(1.015)",boxShadow:"0 18px 40px rgb(40 20 90/.22)"},{transform:"none",boxShadow:"0 0 0 rgb(40 20 90/0)"}],{duration:260,easing:ease});
    else if(far)r.animate([{transform:"translateY("+d+"px)"},{transform:"none"}],{duration:200,easing:ease});});}
wirePostDrag();
function fieldError(msg,el){const e=document.getElementById("p-error");e.textContent=msg||"";
  document.getElementById("p-text").removeAttribute("aria-invalid");
  document.getElementById("p-media").removeAttribute("aria-invalid");
  if(el){el.setAttribute("aria-invalid","true");el.focus();}
  if(msg)toast(msg);}
function paintTzHint(){
  const el=document.getElementById("tz-hint");if(!el)return;
  const tz=(document.getElementById("p-tz")||{}).value||"Asia/Karachi";
  el.textContent="Remembered for your next post ("+tz+").";
}
function resetComposerSettings(){
  // Post save ke baad agli post chup chaap purani setting mein na jaye:
  // qism, workspace aur file reset, timezone sirf yaad wali pasand par
  // wapis (hint mein saaf likha hai ke ye yaad rehti hai).
  document.getElementById("p-date").value="";document.getElementById("p-time").value="";
  document.getElementById("p-status").value="draft";document.getElementById("p-recycle").value="0";if(document.getElementById("p-assignee"))document.getElementById("p-assignee").value="";
  document.getElementById("p-media").value="";document.getElementById("p-comment").value="";document.getElementById("p-variant-x").value="";document.getElementById("p-variant-li").value="";
  const typeEl=document.getElementById("p-type");if(typeEl)typeEl.value="post";
  const fileEl=document.getElementById("p-media-file");if(fileEl)fileEl.value="";
  const wsEl=document.getElementById("p-workspace");if(wsEl)wsEl.value="";
  try{localStorage.removeItem("sm-composer-workspace")}catch(e){}
  const tzEl=document.getElementById("p-tz");
  if(tzEl){const pref=store.get("sm-tz","Asia/Karachi");
    tzEl.value=["Asia/Karachi","Asia/Dubai","Europe/London","America/New_York","America/Los_Angeles","UTC"].includes(pref)?pref:"Asia/Karachi";}
  paintTzHint();
  if(window.__clearCrossSelection)window.__clearCrossSelection();
  OmniPostParts.write(null);
  window.OmniSettings?.fillNewPost();
}
/* Composer draft poori state hai: caption, platform, account, date,
   time, status, media link, comment, variants, qism, timezone,
   workspace aur cross-post. Reload par sab wapis. Edit ke doran
   draft save nahi hota, warna edit asal draft ko kha jati thi. */
function collectComposerDraft(){
  const v=id=>{const el=document.getElementById(id);return el?el.value:"";};
  const media=v("p-media");
  return {...OmniPostParts.read(),text:v("p-text"),platform:v("p-platform"),account:v("p-account"),
    date:v("p-date"),time:v("p-time"),status:v("p-status"),
    media:/^data:/.test(media)?"":media,
    mediaDropped:/^data:/.test(media), /* Cycle 24 (641): phone wali photo draft mein nahi rehti, ye sach saath rehta hai */
    comment:v("p-comment"),
    variantX:v("p-variant-x"),variantLi:v("p-variant-li"),
    type:v("p-type")||"post",tz:v("p-tz")||"Asia/Karachi",
    workspace:v("p-workspace"),recycle:v("p-recycle")||"0",
    cross:window.__crossSelection?window.__crossSelection():[]};
}
function draftHasContent(d){
  const def=(typeof window!=="undefined"&&window.OmniSettings?.postDefaults())||{}; /* what Settings filled in is not the user's own draft */
  return !!(d&&((d.text||"").trim()||d.date||d.time||d.media||((d.comment||"").trim()&&(d.comment||"").trim()!==def.comment)
    ||(d.variantX||"").trim()||(d.variantLi||"").trim()||d.workspace
    ||(Array.isArray(d.cross)&&d.cross.length)
    ||d.mediaDropped||OmniPostParts.filled(d)
    ||(d.status&&d.status!=="draft")||(d.type&&d.type!=="post"&&d.type!==def.type)
    ||(d.recycle&&d.recycle!=="0")));
}
function clearComposerDraftStorage(){
  try{localStorage.removeItem("sm-composer-draft-v2");localStorage.removeItem("sm-composer-draft");}catch(e){}
}
function saveComposerDraft(){
  /* While a post is edited, the draft from before stays the draft and the edit is kept beside it. */
  const d=editId?{...(preEditDraft||{}),editing:{id:editId,draft:{...collectComposerDraft(),assignee:(document.getElementById("p-assignee")||{}).value||""}}}:collectComposerDraft();
  try{
    if(d.editing||draftHasContent(d)){
      localStorage.setItem("sm-composer-draft-v2",JSON.stringify(d));
      localStorage.setItem("sm-composer-draft",d.text||"");
    }else clearComposerDraftStorage();
  }catch(e){}
  paintDraftState();renderNavCounts();
}
window.__saveComposerDraft=saveComposerDraft;
function applyComposerDraft(d){
  if(!d||typeof d!=="object")return;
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
  set("p-text",d.text||"");set("p-date",d.date||"");set("p-time",d.time||"");
  set("p-status",d.status||"draft");set("p-media",d.media||"");
  set("p-comment",d.comment||"");set("p-variant-x",d.variantX||"");
  set("p-variant-li",d.variantLi||"");set("p-type",d.type||"post");
  if(d.tz)set("p-tz",d.tz);
  set("p-recycle",d.recycle||"0");
  if(window.__setCrossSelection)window.__setCrossSelection(Array.isArray(d.cross)?d.cross:[]);
  else window.__pendingCross=Array.isArray(d.cross)?d.cross:[];
  OmniPostParts.write(OmniPostParts.clean(d));
  paintTzHint();renderPlatformChips();updateCount();renderPreview();paintDraftState();
}
function restoreStashOrClear(stash){
  resetComposerSettings();
  if(stash&&draftHasContent(stash)){applyComposerDraft(stash);saveComposerDraft();return true;}
  clearComposerDraftStorage();
  document.getElementById("p-text").value="";
  updateCount();renderPreview();paintDraftState();renderNavCounts();
  return false;
}
function cancelEdit(){
  const stash=preEditDraft,id=editId;resetEditUI();
  const restored=restoreStashOrClear(stash);
  fieldError("");
  toast(restored?"Edit cancelled. Your previous draft is back.":"Edit cancelled");
  leaveEditor(id);
}
function renderAccountSelect(keep){
  const sel=document.getElementById("p-account");if(!sel)return;
  const plat=document.getElementById("p-platform").value;
  const cur=keep||sel.value;
  const accounts=accountsForPlatform(plat);
  // Cycle 10 (285): edit wali post ka account list mein na ho to wo
  // khamoshi se default par nahi badalta, option ban kar rehta hai
  if(keep&&!accounts.includes(keep))accounts.push(keep);
  sel.innerHTML=accounts.map(h=>`<option value="${esc(h)}">${esc(h)}${isConnectedAccount(plat,h)?" (connected)":""}</option>`).join("");
  let remembered="";try{remembered=localStorage.getItem("sm-account-"+plat)||""}catch(e){}
  const samePlatform=sel.dataset.platform===plat;
  sel.dataset.platform=plat;
  sel.value=accounts.includes(cur)&&(keep||samePlatform)?cur:(accounts.includes(remembered)?remembered:(accounts.includes(defaultAccountFor(plat))?defaultAccountFor(plat):accounts[0]));
  const hint=document.getElementById("account-hint");
  const chosen=sel.value;
  const live=isConnectedAccount(plat,chosen);
  if(hint)hint.textContent=autoPosts(plat,chosen)
    ? "Once it is Ready, the post goes out on its own at its date and time."
    : (live?"":plat+" is not connected. ")+"You post this one yourself from Queue. OmniSocial does not send it.";
  if(hint&&!live&&chosen){
    const go=document.createElement("button");go.type="button";go.className="plain small hint-connect";go.textContent="Connect "+plat;
    go.addEventListener("click",()=>connectPlatform(plat,chosen,go));hint.append(" ",go);
  }
  // Only ask which account when there is a real choice.
  if(window.__renderCross)window.__renderCross(); /* the account is chosen inside the Post to list, so refresh it */
}
function renderComposerWorkspace(){
  const sel=document.getElementById("p-workspace");if(!sel)return;
  const cur=sel.value;
  sel.innerHTML='<option value="">My post only (personal)</option>'+
    workspaces.map(w=>`<option value="${serverId(w.id)}">Team: ${esc(w.name)} (${esc(w.role)})</option>`).join("");
  if(cur&&![...sel.options].some(o=>o.value===cur)){
    const opt=document.createElement("option");opt.value=cur;
    opt.textContent="Team: workspace "+cur;sel.appendChild(opt);}
  sel.value=cur||"";
  const hint=document.getElementById("ws-hint");
  if(hint)hint.textContent=!backend.token
    ? "Log in to the backend in Settings first for team posts. Without login, this post stays personal."
    : workspaces.length
      ? "Choose a team and the post enters the approval flow: editors send it for review, admins/owners mark it ready."
      : "You are logged in to the backend, but no online team has loaded yet. Open My team to load it.";
}
let addPostBusy=false,postIdem={key:"",fingerprint:""};
async function addPost(){
  // Cycle 11 (319): duplicate confirm khula ho to doosra click doosri
  // post nahi banata
  if(addPostBusy)return;
  addPostBusy=true;
  try{await addPostInner();}finally{addPostBusy=false;}
}
async function addPostInner(){
  const textEl=document.getElementById("p-text"),text=textEl.value; /* Cycle 32 (796) */
  const plat=document.getElementById("p-platform").value,lim=LIMITS[plat]||2200;
  if(!hasVisible(text))return fieldError("Write a caption first. Empty posts cannot be queued.",textEl); /* Cycle 30 (753) */
  /* Cycle 36 (878): control/bidi harf local save ho kar reload par
     badal jata tha aur sync girata tha, yahin rukta hai */
  if(hasBadChars(text))return fieldError("The caption contains hidden control characters the platform will not accept. Paste plain text and try again.",textEl);
  if(charCount(text)>70000)return fieldError("Caption is over 70,000 characters and will not save on the server. Shorten it.",textEl); /* Cycle 28 (722) */
  /* Cycle 16 (431): apnay platform ki variant chhoti ho to lamba asal caption rukawat nahi */
  const ownVariant=preserveText(plat==="X (Twitter)"?document.getElementById("p-variant-x").value
    :(plat==="LinkedIn Profile"||plat==="LinkedIn Page")?document.getElementById("p-variant-li").value:""); /* Cycle 32 (796) */ /* Cycle 21 (560) */
  const effective=ownVariant||text;
  /* Cycle 29 (738): draft/review lambi ho sakti hai, jaisay
     backend/MCP/CSV mein hai; had ready/posted par hai. */
  if(["ready","posted"].includes(document.getElementById("p-status").value)&&charCount(effective)>lim)return fieldError(plat+" limit is "+lim.toLocaleString("en")+" characters; the caption is "+(charCount(effective)-lim)+" over. Shorten it, switch platform, or keep it as a draft.",textEl);
  const mediaEl=document.getElementById("p-media");
  if(mediaEl.value.trim()&&!safeUrl(mediaEl.value.trim())&&!dataMediaOk(mediaEl.value.trim()))return fieldError("Media link must start with http or https, or be a valid photo/video from your phone. Corrupt or oversized files will not save.",mediaEl); /* Cycle 23 (617) */
  /* Cycle 22 (573): 500 se lamba media link server sync gira deta tha */
  if(safeUrl(mediaEl.value.trim()).length>500)return fieldError("Keep the media link under 500 characters; longer links will not save on the server.",mediaEl); /* Cycle 28 (725): asal href ki lambai hai */
  const commentEl=document.getElementById("p-comment");
  /* Cycle 31 (773): na-dikhne wala comment/variant yahin rukta hai,
     warna team save/sync server par girta tha */
  if(commentEl.value.trim()&&!hasVisible(commentEl.value))
    return fieldError("Write visible text for the first comment, or leave it empty.",commentEl);
  if(hasBadChars(commentEl.value)) /* Cycle 36 (878) */
    return fieldError("The first comment contains hidden control characters. Paste plain text.",commentEl);
  for(const vid of ["p-variant-x","p-variant-li"]){
    const vel=document.getElementById(vid);
    if(vel.value.trim()&&!hasVisible(vel.value))
      return fieldError("Write visible text for the variant, or leave it empty.",vel);
    if(hasBadChars(vel.value)) /* Cycle 36 (878) */
      return fieldError("The variant contains hidden control characters. Paste plain text.",vel);
  }
  /* Cycle 23 (618): pehle comment ki had platform wali hai, har jagah 2,200 nahi */
  /* Cycle 34 (845): draft/review mein bhi comment 5,000 se lamba
     save nahi hota, warna poora sync server par girta tha */
  if(charCount(preserveText(commentEl.value))>5000)return fieldError("First comment is over 5,000 characters and will not save on the server. Shorten it.",commentEl);
  const commentLim=Math.min(5000,LIMITS[plat]||5000);
  if(["ready","posted"].includes(document.getElementById("p-status").value)&&charCount(preserveText(commentEl.value))>commentLim /* Cycle 32 (796) */)return fieldError("First comment is over "+commentLim.toLocaleString("en")+" characters and will be cut off on "+plat+". Shorten it or keep it as a draft.",commentEl); /* Cycle 29 (738) */
  const partError=OmniPostParts.check([plat,...(window.__crossSelection?window.__crossSelection():[])]);if(partError)return fieldError(partError);
  const statusVal=document.getElementById("p-status").value,dateVal=document.getElementById("p-date").value;
  const timeVal=document.getElementById("p-time").value;
  if(statusVal==="ready"&&!dateVal)return fieldError("Ready posts need a date, otherwise there is nothing to schedule.",document.getElementById("p-date"));
  if(statusVal==="posted"&&dateVal&&dateVal>todayInTz((document.getElementById("p-tz")||{}).value))return fieldError("A posted post cannot have a future date. Keep it Ready to schedule it.",document.getElementById("p-date")); /* Cycle 13 (352) + 15 (399) */
  if(statusVal==="posted"&&dateVal&&timeVal&&validDate(dateVal)&&validTime(timeVal)
    &&postDueMs({date:dateVal,time:timeVal,timezone:(document.getElementById("p-tz")||{}).value||"Asia/Karachi"})>Date.now())
    return fieldError("A posted post cannot have a future time. Keep it Ready to schedule it.",document.getElementById("p-time")); /* Cycle 27 (692) */
  /* Cycle 25 (660): guzra waqt Ready karne par post foran due hoti
     hai, calendar ki tarah yahan bhi pehle poochha jata hai */
  if(statusVal==="ready"&&dateVal&&validDate(dateVal)
    &&postDueMs({date:dateVal,time:timeVal,timezone:(document.getElementById("p-tz")||{}).value||"Asia/Karachi"})<=Date.now()
    &&!(await askConfirm("This time has already passed. Marking it Ready will make the post due immediately. Mark it Ready anyway?")))return;
  if(dateVal&&!validDate(dateVal))return fieldError("That date is not valid.",document.getElementById("p-date"));
  if(timeVal&&!validTime(timeVal))return fieldError("That time is not valid. Use hour 00-23 and minutes 00-59.",document.getElementById("p-time"));
  if(window.OmniMedia&&!(await window.OmniMedia.okToSave({status:statusVal,team:document.getElementById("p-workspace").value})))return;
  fieldError("");
  // Cycle 35 (872): 5,000 par nayi post nahi banti, reload par
  // kat jati thi; purani edit hoti rehti hai
  if(posts.length>=5000&&!(editId&&posts.some(x=>x.id===editId)))
    return fieldError("The queue is at its 5,000-post limit. Delete some old posts first.",textEl);
  const accountVal=document.getElementById("p-account").value||defaultAccountFor(plat);
  /* Cycle 30 (756): wahi caption doosray account par duplicate nahi hai */
  if(!editId&&posts.some(x=>x.text===text&&x.platform===plat&&sameAccount(x.account,accountVal))&&!(await askConfirm("This caption is already in the queue for this account. Add it anyway?")))return;
  const wsVal=document.getElementById("p-workspace").value;
  const wsId=wsVal?+wsVal:null;
  const wsObj=workspaces.find(w=>w.id===wsId);
  const editingPost=editId?posts.find(x=>x.id===editId):null;
  const vx=preserveText(document.getElementById("p-variant-x").value),vl=preserveText(document.getElementById("p-variant-li").value); /* Cycle 32 (796) */
  /* Cycle 15 (404): X/LinkedIn variant limit se lambi ho to yahin
     saaf mana hai, warna poora sync server par girta tha */
  if(charCount(vx)>280)return fieldError("The X version is over 280 characters. Shorten it.",document.getElementById("p-variant-x"));
  if(charCount(vl)>3000)return fieldError("The LinkedIn version is over 3,000 characters. Shorten it.",document.getElementById("p-variant-li"));
  /* Cycle 15 (404): doosray platforms ki variant edit mein nahi urti */
  const variants=Object.assign({},editingPost&&editingPost.variants?editingPost.variants:{});
  if(vx)variants["X (Twitter)"]=vx;else delete variants["X (Twitter)"];
  /* Cycle 23 (617): Profile aur Page ki alag shaklain edit mein
     nahi urtin. Field waisa hi ho jaisa khula tha to dono purani
     shaklain rehti hain; field badla ho tabhi dono par naya lagta hai. */
  const oldLiProfile=editingPost&&editingPost.variants?editingPost.variants["LinkedIn Profile"]||"":"";
  const oldLiPage=editingPost&&editingPost.variants?editingPost.variants["LinkedIn Page"]||"":"";
  const shownLi=oldLiProfile||oldLiPage;
  if(editingPost&&vl===shownLi){
    if(oldLiProfile)variants["LinkedIn Profile"]=oldLiProfile;else delete variants["LinkedIn Profile"];
    if(oldLiPage)variants["LinkedIn Page"]=oldLiPage;else delete variants["LinkedIn Page"];
  }else if(vl){variants["LinkedIn Profile"]=vl;variants["LinkedIn Page"]=vl;}
  else{delete variants["LinkedIn Profile"];delete variants["LinkedIn Page"];} /* Cycle 21 (560) */
  const data={dm:undefined,files:undefined,...OmniPostParts.clean(OmniPostParts.read()),platform:plat,account:accountVal,date:dateVal,time:timeVal,status:statusVal,
    text:text,media:dataMediaOk(mediaEl.value.trim())?mediaEl.value.trim():safeUrl(mediaEl.value.trim()), /* Cycle 37 (904): link asal href shakl mein save hota hai, phone photo waisi hi */comment:preserveText(commentEl.value), /* Cycle 32 (796) */recycle:+document.getElementById("p-recycle").value,assignee:(document.getElementById("p-assignee")||{}).value||"",
    workspace_id:wsId,workspace_name:wsObj?wsObj.name:"",variants:variants,post_type:(document.getElementById("p-type")||{}).value||"post",timezone:(document.getElementById("p-tz")||{}).value||"Asia/Karachi",
    history:editingPost&&Array.isArray(editingPost.history)?editingPost.history.slice():[]};
  addHistory(data,editId?"Post edited":"Post created ("+STATUS_LABEL[statusVal]+")");
  if(data.status==="posted"&&!data.date)data.date=todayInTz(data.timezone); /* Cycle 20 (534) */
  // Team post: server par jati hai, approval rule wahi lagta hai (issue 50)
  if(wsId||(editingPost&&editingPost.server_id&&editingPost.workspace_id)){
    /* Cycle 15 (405): phone wali photo server par nahi jati, team
       post ke liye link lazmi hai, ye pehle saaf batao */
    if(/^data:/.test(data.media))return fieldError("A photo added from your phone stays only in this browser. For a team post, add an https media link.",mediaEl);
    if(!backend.token)return fieldError("Backend login is required for a team post. Log in in Settings, or keep the post personal.",document.getElementById("p-workspace"));
    if(wsObj&&wsObj.role==="viewer")return fieldError("Viewers cannot create posts. Ask an admin to change your role.",document.getElementById("p-workspace"));
    if(wsObj&&wsObj.role==="editor"&&["ready","posted"].includes(data.status))
      return fieldError("Editors can send a post for review. An admin or owner marks it Ready, so set the status to Review.",document.getElementById("p-status"));
    const btn=document.getElementById("add-post-btn");btn.disabled=true;
    try{
      const payload={platform:data.platform,account:data.account,text:data.text,comment:data.comment,
        media:data.media,date:data.date,time:data.time,status:data.status,recycle:data.recycle,post_type:data.post_type,timezone:data.timezone,history:JSON.stringify(data.history),variants:JSON.stringify(data.variants), /* Cycle 15 (399) */
        workspace_id:wsId,sort_order:editingPost?Math.min(100000000,Math.max(0,Math.round(+editingPost.order||0))):nextOrder()}; /* Cycle 36 (881) */
      const hasDm=!!(dmForServer(data)||(editingPost&&editingPost.dm)),dmSent=hasDm&&await dmOnServer();
      if(dmSent)payload.comment_dm=dmForServer(data);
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
      postIdem={key:"",fingerprint:""};
      const localData=Object.assign({},data,{server_id:saved.id,workspace_id:saved.workspace_id||null,
        workspace_name:wsObj?wsObj.name:(saved.workspace_id?data.workspace_name:"")});
      let localPost=editingPost;
      if(editingPost)Object.assign(editingPost,localData);
      else{localPost=Object.assign({id:uid(),order:nextOrder()},localData);posts.push(localPost);}
      if(!store.set("sm-posts",posts)){
        // Cycle 10 (286): server par save ho chuki post dobara dabane
        // par nayi nahi banti. Edit mode usi server post par rehta hai,
        // dobara save PUT hoga, duplicate POST nahi.
        editId=localPost.id;document.getElementById("cancel-edit").hidden=false;
        btn.textContent="Update post";btn.disabled=false;
        toast("Post saved on the server, but not in this browser. Saving again will update this same post, not create a new one");
        return;}
      const teamStash=preEditDraft;resetEditUI();
      const teamRestored=restoreStashOrClear(teamStash);
      renderPosts();renderDash();
      toast((wsId?"Team post saved ("+STATUS_LABEL[data.status]+")":"Post is now personal")
        +(teamRestored?". Your previous draft has been restored":""));
      if(editingPost)leaveEditor(editingPost.id);
    }catch(e){fieldError("Team post could not be saved: "+e.message);}
    btn.disabled=false;
    return;
  }
  const snapshot=JSON.parse(JSON.stringify(posts)),prevEdit=editId,stash=preEditDraft;
  const wasPosted=editId?(posts.find(x=>x.id===editId)||{}).status==="posted":false;
  let msg;
  if(editId){const cur=posts.find(x=>x.id===editId);
    if(cur){Object.assign(cur,data);msg="Post updated";}else{posts.push(Object.assign({id:uid(),order:nextOrder()},data));msg="That post was no longer in the queue, so a new one was created";}}
  else{posts.push(Object.assign({id:uid(),order:nextOrder()},data));msg="Added to queue";}
  if(!editId&&window.__crossPost){const cr=window.__crossPost(data);if(cr)msg=msg+" + "+cr;}
  if(data.status==="posted"&&data.recycle&&!wasPosted){
    /* Cycle 23 (619): agli copy aaj se ginni jati hai, purani date se nahi */
    const target=addDaysISO(todayInTz(data.timezone),data.recycle); /* Cycle 33 (832) */
    if(target&&posts.length<5000 /* Cycle 37 (910): recycle copy bhi had mein hai */
        &&!posts.some(x=>x.status==="draft"&&x.platform===data.platform&&x.text===data.text&&x.date===target&&sameAccount(x.account,data.account))) /* Cycle 30 (756) */
      posts.push(Object.assign(clonePost(data),{id:uid(),order:nextOrder(),status:"draft",date:target}));
    else if(target&&posts.length>=5000)msg=msg+". The queue is at the 5,000 limit, so no repeat copy was created";
  }
  if(!store.set("sm-posts",posts)){posts=snapshot;editId=prevEdit;renderPosts();renderDash();return;}
  resetEditUI();
  const restoredDraft=restoreStashOrClear(stash);
  renderPosts();renderDash();
  toast(msg+(restoredDraft?". Your previous draft has been restored":""));
  window.dispatchEvent(new CustomEvent("omni-post-saved",{detail:{status:data.status,date:data.date,time:data.time,edited:!!prevEdit}}));
  if(prevEdit)leaveEditor(prevEdit);
}
/* After "Update post" or "Cancel edit" the user is back on the page where Edit was pressed, at the same post. */
let editFrom="";
function leaveEditor(id){
  const to=editFrom;editFrom="";
  if(!to||!document.getElementById("s-composer").classList.contains("active"))return;
  openSection(to);
  setTimeout(()=>{const card=document.querySelector("#s-"+to+' [data-post-id="'+numId(id)+'"]');if(!card)return;
    card.scrollIntoView({block:"center"});const b=card.querySelector('[data-act="editPost"]');if(b)b.focus({preventScroll:true});},60);
}
/* After a reload: opens the edit that was not saved yet. If its post is gone, the text becomes the draft. */
function resumeEdit(saved){
  if(!saved||!saved.draft||editId)return;
  const p=posts.find(x=>x.id===saved.id);
  if(p){fillEditor(p);const who=document.getElementById("p-assignee");
    applyComposerDraft(saved.draft);if(who&&members.some(m=>m.id===saved.draft.assignee))who.value=saved.draft.assignee;}
  else if(!draftHasContent(collectComposerDraft()))applyComposerDraft(saved.draft);
  saveComposerDraft();
}
async function editPost(id){
  const p=posts.find(x=>x.id===id);if(!p)return toast("This post could not be found");
  const curText=document.getElementById("p-text").value;
  if(editId&&editId!==id&&curText.trim()&&!(await askConfirm("You are editing another post. Discard that edit and open this one?")))return;
  const cameFrom=(document.querySelector("section.section.active")||{id:""}).id.replace(/^s-/,"");
  if(cameFrom!=="composer")editFrom=cameFrom;else if(!editId)editFrom="";
  fillEditor(p);
  try{const d=JSON.parse(localStorage.getItem("sm-composer-draft-v2")||"null");if(d&&d.editing){delete d.editing;localStorage.setItem("sm-composer-draft-v2",JSON.stringify(d));}}catch(e){}
  document.querySelector('[data-s="composer"]').click();updateCount();renderPreview();
  document.getElementById("p-text").focus();
}
function fillEditor(p){
  if(!editId)preEditDraft=collectComposerDraft();
  editId=p.id;document.getElementById("cancel-edit").hidden=false;
  document.getElementById("add-post-btn").textContent="Update post";
  document.getElementById("p-platform").value=normPlatform(p.platform);
  renderAccountSelect(p.account||"");
  renderComposerWorkspace();
  const wsSel=document.getElementById("p-workspace");
  if(p.workspace_id&&![...wsSel.options].some(o=>o.value===String(p.workspace_id))){
    const opt=document.createElement("option");opt.value=String(p.workspace_id);
    opt.textContent="Team: "+(p.workspace_name||("workspace "+p.workspace_id));wsSel.appendChild(opt);}
  wsSel.value=p.workspace_id?String(p.workspace_id):"";
  document.getElementById("p-date").value=p.date||"";
  document.getElementById("p-time").value=p.time||"";
  document.getElementById("p-status").value=p.status;
  document.getElementById("p-text").value=p.text;
  document.getElementById("p-media").value=p.media||"";
  document.getElementById("p-comment").value=p.comment||"";
  document.getElementById("p-recycle").value=p.recycle||0;
  paintAssigneeSelect();if(document.getElementById("p-assignee"))document.getElementById("p-assignee").value=members.some(m=>m.id===p.assignee)?p.assignee:"";
  if(document.getElementById("p-type"))document.getElementById("p-type").value=p.post_type||"post";
  if(document.getElementById("p-tz")&&p.timezone)document.getElementById("p-tz").value=p.timezone;
  document.getElementById("p-variant-x").value=(p.variants&&p.variants["X (Twitter)"])||"";
  document.getElementById("p-variant-li").value=(p.variants&&(p.variants["LinkedIn Profile"]||p.variants["LinkedIn Page"]))||""; /* Cycle 21 (560) */
  if(window.__clearCrossSelection)window.__clearCrossSelection();
  OmniPostParts.write(OmniPostParts.clean(p));
  renderPlatformChips();paintTzHint();
}
function dupPost(id){const p=posts.find(x=>x.id===id);if(!p)return toast("This post could not be found");
  if(posts.length>=5000)return toast("The queue is at the 5,000-post limit. Delete some old posts first"); /* Cycle 35 (872) */
  addPostCopy(clonePost(p),"Copy created as a draft");}
function copyPost(id){const p=posts.find(x=>x.id===id);if(!p)return toast("This post could not be found");const own=effectiveVariant(p);copyText(own+ /* Cycle 19 (501) */ /* Cycle 14 (382): apnay platform ki variant copy hoti hai */(p.comment?"\n\nFirst comment: "+p.comment:""),"Caption copied");}
/* One small form in its own dialog. onOk(dialog) may return an error text to show, or false to stay open. Focus goes back to the post's menu button. */
function postDialog({title,body,okLabel,id,onOk,wire}){
  const from=document.activeElement;closeMoreMenus();
  const dlg=document.createElement("dialog"),name="post-dialog-title";dlg.className="ask post-dialog";dlg.setAttribute("aria-labelledby",name);
  dlg.innerHTML=`<form class="ask-pad" novalidate><h2 class="sheet-title" id="${name}">${esc(title)}</h2>${body}<p class="field-error" role="alert"></p>
    <div class="ask-actions"><button type="button" class="ghost" data-close>${okLabel?"Cancel":"Close"}</button>${okLabel?`<button type="submit" class="btn">${esc(okLabel)}</button>`:""}</div></form>`;
  document.body.appendChild(dlg);
  const err=dlg.querySelector(".field-error");
  dlg.addEventListener("close",()=>{dlg.remove();
    const back=from&&from!==document.body&&from.getClientRects().length?from:[...document.querySelectorAll('[data-fkey="post-more-'+id+'"]')].find(x=>x.getClientRects().length);if(back)back.focus({preventScroll:true});});
  dlg.addEventListener("click",e=>{if(e.target===dlg||e.target.closest("[data-close]"))dlg.close();});
  dlg.querySelector("form").addEventListener("submit",async e=>{e.preventDefault();err.textContent="";
    const ok=dlg.querySelector('[type="submit"]');if(!ok||ok.disabled)return;ok.disabled=true;
    try{const r=await onOk(dlg);if(typeof r==="string")err.textContent=r;else if(r!==false)dlg.close();}
    finally{ok.disabled=false;}});
  if(wire)wire(dlg);
  dlg.showModal();
  return dlg;
}
const postLine=p=>`<p class="sub post-dialog-post">${platChip(p.platform)}<span>${esc(p.platform)}${p.account?" — "+esc(p.account):""} · ${esc(whenText(p))}</span></p>`;
/* A link the user typed: "" when empty, null when it is not a web address */
function liveLink(v){v=String(v||"").trim();if(!v)return "";
  const u=safeUrl(/^[a-z][a-z0-9+.-]*:/i.test(v)?v:"https://"+v);
  return u&&/^https?:/i.test(u)&&/\.[a-z]{2,}/i.test(u)&&u.length<=500?u:null;}
async function editPostResult(id,at){
  const first=posts.find(x=>x.id===id);if(!first)return toast("This post could not be found");
  const about=[resultSource(first)&&resultSource(first)+".",resultLater(first),resultWhy(first)&&resultWhy(first).why].filter(Boolean).join(" ");
  const field=(key,label)=>`<div><label class="flabel" for="res-${key}">${label}</label><input id="res-${key}" name="${key}" inputmode="numeric" autocomplete="off" value="${Number(first["result_"+key])||""}" placeholder="0"></div>`;
  postDialog({id,title:"Add results",okLabel:"Save results",wire:at==="link"?dlg=>dlg.querySelector("#res-link").setAttribute("autofocus",""):null,
    body:postLine(first)+(about?`<p class="sub">${esc(about)}</p>`:"")+`<div class="post-dialog-grid">${field("reach","Reach")}${field("saves","Saves")}${field("clicks","Clicks")}</div>
      <label class="flabel" for="res-link">Link to the live post (optional)</label><input id="res-link" name="link" type="url" inputmode="url" autocomplete="off" placeholder="https://" value="${esc(first.live_url||"")}">`,
    onOk:async dlg=>{
      const p=posts.find(x=>x.id===id);if(!p)return "This post was deleted meanwhile";
      const nums={};
      for(const key of ["reach","saves","clicks"]){
        const el=dlg.querySelector("#res-"+key),v=el.value.trim().replace(/,/g,"");
        if(v&&!/^\d+$/.test(v)){el.focus();return "Enter a whole number, 0 or more";}
        if(+v>1000000000000){el.focus();return "That number is too large. Please check it";}
        nums[key]=+v||0;}
      const link=liveLink(dlg.querySelector("#res-link").value);
      if(link===null){dlg.querySelector("#res-link").focus();return "This link does not look right. Copy it from the platform and paste it here";}
      return savePostResult(p,nums,link)}});
}
async function savePostResult(p,{reach,saves,clicks},link){
  const oldLink=p.live_url||"",typed=reach!==(p.result_reach||0)||saves!==(p.result_saves||0)||clicks!==(p.result_clicks||0);
  if(!typed&&link===oldLink)return;
  const what=typed?"Result entered: reach "+reach+", saves "+saves+", clicks "+clicks:link?"Link of the live post saved":"Link of the live post removed",team=p.workspace_id&&p.server_id;
  // Cycle 9 (270): team post ka result sirf yahan save hota tha, server
  // par jata hi nahi tha aur pull par ur jata tha
  if(team){
    if(!backend.token)return "Log in to the backend to enter results for a team post";
    const teamHist=[...(Array.isArray(p.history)?p.history:[]),{at:karachiDate(),what}].slice(-30);
    try{await beFetch("/api/posts/"+p.server_id,{method:"PUT",
      body:JSON.stringify({result_reach:reach,result_saves:saves,result_clicks:clicks,
        history:JSON.stringify(teamHist)})}); /* Cycle 20 (540): history bhi server jati hai */
      p.history=teamHist;}
    catch(e){return "Result could not be saved on the server: "+e.message;}
  }
  const before={result_reach:p.result_reach,result_saves:p.result_saves,result_clicks:p.result_clicks,live_url:oldLink,result_info:p.result_info||null,history:[...(p.history||[])]};
  Object.assign(p,{result_reach:reach,result_saves:saves,result_clicks:clicks,live_url:link});if(typed)resultTyped(p);
  if(!team)addHistory(p,what);
  if(!store.set("sm-posts",posts)){
    /* Cycle 20 (540): team post server par badal chuki hai, local
       purana number wapis lagana jhoot hai. Personal par wapis lagta hai. */
    if(!team)Object.assign(p,before);
    refreshPostViews();return "The result could not be saved in this browser";}
  refreshPostViews();
  toast(typed?"Result saved":link?"Link saved":"Link removed",team?null:()=>{const cur=posts.find(x=>x.id===p.id);if(cur)Object.assign(cur,before);
    if(store.set("sm-posts",posts))refreshPostViews();});
  if(link&&link!==oldLink&&p.status==="posted")void readLinkedPost(p.id);
}
async function sharePostLink(id){
  const p=posts.find(x=>x.id===id);if(!p)return toast("This post could not be found");
  const serverId=p.server_id||(p.workspace_id?p.id:null);
  if(!backend.token||!serverId)
    return postDialog({id,title:"Share with client",
      body:postLine(p)+`<p class="sub">A review link is made by your OmniSocial server, so the client can comment and approve. ${backend.token?"This post is not on the server yet. Send your data from Settings, then share it.":"Sign in first, then send your data to the server."}</p>
        <p class="sub">You can also send the post as plain text now.</p>
        <div class="row"><button type="button" class="btn" data-share-text>Copy text for the client</button><button type="button" class="ghost" data-share-settings>${backend.token?"Open Settings":"Sign in"}</button></div>`,
      wire:dlg=>{
        dlg.querySelector("[data-share-text]").addEventListener("click",()=>{dlg.close();
          copyText("For your review: "+p.platform+(p.date?", "+whenText(p):"")+"\n\n"+effectiveVariant(p)+(p.comment?"\n\nFirst comment: "+p.comment:"")+(safeUrl(p.media)?"\n\nMedia: "+safeUrl(p.media):""),"Text copied. Paste it in a message to the client");});
        dlg.querySelector("[data-share-settings]").addEventListener("click",()=>{dlg.close();openSettings(true);});}});
  try{
    const d=await beFetch("/api/posts/"+serverId+"/share",{method:"POST",body:"{}"});
    const link=location.origin+location.pathname+"?share="+encodeURIComponent(d.token)
      +"&be="+encodeURIComponent(backend.url);
    copyText(link,"Share link copied. It is valid until "+String(d.expires_at||"").slice(0,10)+". The client can comment or approve");
    loadShareLinks();
  }catch(e){toast("Share link could not be created: "+e.message);}
}
/* Where to post by hand. The caption never goes into the address. */
const POST_AT={"Instagram":"https://www.instagram.com/","Facebook Page":"https://www.facebook.com/","Facebook Group":"https://www.facebook.com/groups/feed/","LinkedIn Profile":"https://www.linkedin.com/feed/","LinkedIn Page":"https://www.linkedin.com/feed/",
  "YouTube":"https://studio.youtube.com/","TikTok":"https://www.tiktok.com/upload","TikTok Business":"https://www.tiktok.com/upload","X (Twitter)":"https://x.com/compose/post","Threads":"https://www.threads.net/","Pinterest":"https://www.pinterest.com/pin-creation-tool/",
  "Snapchat":"https://web.snapchat.com/","WhatsApp Business":"https://web.whatsapp.com/","Telegram Channel":"https://web.telegram.org/","Discord":"https://discord.com/app","Reddit":"https://www.reddit.com/submit","Google Business Profile":"https://business.google.com/",
  "Bluesky":"https://bsky.app/","Mastodon":"https://mastodon.social/","Tumblr":"https://www.tumblr.com/new/text","Medium":"https://medium.com/new-story","Dev.to":"https://dev.to/new","Hashnode":"https://hashnode.com/","WordPress":"https://wordpress.com/post",
  "Slack":"https://app.slack.com/","Instagram Standalone":"https://www.instagram.com/","Twitch":"https://dashboard.twitch.tv/","Kick":"https://kick.com/","Dribbble":"https://dribbble.com/uploads/new","VK":"https://vk.com/feed","MeWe":"https://mewe.com/","Whop":"https://whop.com/","Farcaster":"https://farcaster.xyz/"};
/* True when the server will send this post by itself */
function autoPosts(platform,account){return !!backend.token&&connections.some(c=>c.status==="connected"&&c.publishing_queue&&!c.publishing_queue.paused&&basePlatform(c.platform)===platform&&(!account||sameAccount(c.handle,account)));}
const goesOutByItself=p=>autoPosts(p.platform,p.account);
const needsHandPost=p=>p.status==="ready"&&isOverduePost(p)&&!goesOutByItself(p);
/* Posting by hand in one place: caption, media, platform, then the link of the live post. */
function postNow(id){
  const p=posts.find(x=>x.id===id);if(!p)return toast("This post could not be found");
  const media=String(p.media||""),files=Array.isArray(p.files)?p.files:[],saver=window.OmniMedia&&typeof window.OmniMedia.download==="function";
  const at=POST_AT[p.platform]||safeUrl(profileUrl({name:p.platform,user:p.account||"",url:""})),ahead=p.date&&postDueMs(p)>Date.now();
  const mediaStep=[files.length?(saver?`<button type="button" class="ghost" data-now-files>Download ${plural(files.length,"file","files")}</button>`:`<button type="button" class="ghost" data-now-edit>Open the post to get its ${plural(files.length,"file","files")}</button>`):"",
    /^data:image\//.test(media)?`<a class="ghost" href="${esc(media)}" download="post-${numId(p.id)}">Download photo</a>`:safeUrl(media)?`<a class="ghost" href="${esc(safeUrl(media))}" target="_blank" rel="noopener noreferrer">Open media</a>`:""].join("");
  postDialog({id,title:"Post now",okLabel:"Mark as posted",
    body:postLine(p)+`<p class="sub">${goesOutByItself(p)?"This account is connected, so OmniSocial sends this post by itself. Posting it by hand too can show it twice.":"You post this one yourself. OmniSocial does not send it."}</p>
      <ol class="now-steps">
        <li><label class="flabel" for="now-caption">Copy the caption</label><textarea id="now-caption" readonly rows="4">${esc(effectiveVariant(p))}</textarea>
          <div class="row"><button type="button" class="ghost" data-now-copy>Copy caption</button>${p.comment?'<button type="button" class="ghost" data-now-comment>Copy first comment</button>':""}</div></li>
        ${mediaStep?`<li><span class="flabel">Get the media</span><div class="row">${mediaStep}</div>${files.map((f,i)=>f.alt?`<p class="sub">Alt text for photo ${i+1}: ${esc(f.alt)}</p>`:"").join("")}</li>`:""}
        <li><span class="flabel">Post it</span><div class="row">${at?`<a class="ghost" href="${esc(at)}" target="_blank" rel="noopener noreferrer">Open ${esc(p.platform)}</a>`:`<span class="sub">Open ${esc(p.platform)} and paste the caption.</span>`}</div></li>
        <li><label class="flabel" for="now-link">Paste the link of the live post (optional)</label><input id="now-link" type="url" inputmode="url" autocomplete="off" placeholder="https://" value="${esc(p.live_url||"")}">
          ${ahead?`<p class="hintline">This post was planned for ${esc(whenText(p))}. Marking it as posted changes its date to now.</p>`:""}</li>
      </ol>`,
    wire:dlg=>{const on=(sel,fn)=>dlg.querySelector(sel)?.addEventListener("click",fn);
      on("[data-now-copy]",()=>copyInDialog(dlg,effectiveVariant(p),"[data-now-copy]"));
      on("[data-now-comment]",()=>copyInDialog(dlg,p.comment,"[data-now-comment]"));
      on("[data-now-edit]",()=>{dlg.close();editPost(id);});
      on("[data-now-files]",async e=>{try{await window.OmniMedia.download(p);}catch(err){dlg.querySelector(".field-error").textContent="The files could not be downloaded. Open the post in Write and try there";}});},
    onOk:async dlg=>{const link=liveLink(dlg.querySelector("#now-link").value);
      if(link===null){dlg.querySelector("#now-link").focus();return "This link does not look right. Copy it from the platform and paste it here";}
      setTimeout(()=>setPostStatus(id,"posted",{now:true,link}),0);return true;}});
}
/* Copy inside an open dialog: the page's toast sits behind it, so the button itself says it worked. */
async function copyInDialog(dlg,txt,sel){
  const b=dlg.querySelector(sel),was=b.dataset.label||(b.dataset.label=b.textContent);let ok=false;
  try{await navigator.clipboard.writeText(txt);ok=true;}
  catch(e){const ta=document.createElement("textarea");ta.value=txt;ta.className="sr-only";dlg.appendChild(ta);ta.select();try{ok=document.execCommand("copy");}catch(x){}ta.remove();b.focus();}
  b.textContent=ok?"Copied":"Select the text above and copy it";setTimeout(()=>{b.textContent=was;},2500);}
let shareNewsCount=0,publishFailed=[]; /* posts the server could not publish, for the bell */
async function loadShareLinks(){
  const el=document.getElementById("share-links-list");if(!el)return;
  if(!backend.token){
    el.innerHTML='<div class="empty"><b>Backend login required.</b> Share links are created by the backend. Log in, then your links and client replies will appear here.<div class="emptyact"><button type="button" class="ghost" data-act="openSettings" data-ev="click" data-args="[true]">Log in to backend</button></div></div>';
    return;
  }
  try{
    const d=await beFetch("/api/share-links");
    const rows=Array.isArray(d)?d:(d.share_links||d.links||d.items||[]);
    let seen={};try{seen=JSON.parse(localStorage.getItem("sm-share-seen")||"{}")}catch(e){}
    let newTotal=0;
    /* Cycle 24 (647): jawab 5,5 karke saath load hotay hain, mobile
       par 50 links aik aik karke nahi rukte. Tartib wahi rehti hai. */
    const enriched=[];
    const shareRows=rows.slice(0,50);
    for(let i=0;i<shareRows.length;i+=5){
      const batch=await Promise.all(shareRows.slice(i,i+5).map(async r=>{
        let comments=Array.isArray(r.comments)?r.comments:null;
        if(comments===null&&r.id){
          try{const cd=await beFetch("/api/share-links/"+r.id+"/comments");
            comments=Array.isArray(cd)?cd:(cd.comments||cd.items||[]);}
          catch(e){comments=null;}
        }
        const count=comments?comments.length:(+r.comments_count||+r.comment_count||(typeof r.comments==="number"?r.comments:0)); /* Cycle 20 (525) */
        const fresh=Math.max(0,count-(+seen[r.id]||0));
        return {r:r,comments:comments,count:count,fresh:fresh};
      }));
      batch.forEach(x=>{newTotal+=x.fresh;enriched.push(x);
        /* Cycle 23 (620): jawab load hi na hue hon to "dekha hua"
           nahi lagta, naya jawab ghayab nahi hota */
        if(x.r.id&&x.comments!==null)seen[x.r.id]=x.count;});
    }
    try{localStorage.setItem("sm-share-seen",JSON.stringify(seen))}catch(e){}
    shareNewsCount=newTotal;
    const decLabel={approve:"Client approved",changes:"Client requested changes",comment:"Client comment"};
    el.innerHTML=enriched.length?enriched.map(({r,comments,count,fresh})=>{
      const expired=(()=>{if(!r.expires_at)return false;const raw=String(r.expires_at).trim();const exp=new Date(raw.replace(" ","T")+(/Z$|[+-]\d{2}:?\d{2}$/.test(raw)?"":"Z"));return !isNaN(exp)&&exp<=new Date();})(); /* Cycle 21 (565) */
      const revoked=!!(r.revoked_at||r.revoked||r.status==="revoked");
      const state=revoked?"Revoked":expired?"Expired":"Active";
      const link=r.url||(r.token?location.origin+location.pathname+"?share="+encodeURIComponent(r.token)+"&be="+encodeURIComponent(backend.url):"");
      const latest=comments&&comments.length?comments[comments.length-1]:null;
      return `<div class="item"><div class="main">
        <div class="meta"><span>${esc((r.post&&r.post.platform)||r.platform||"Post")}${((r.post&&r.post.account)||r.account)?" — "+esc((r.post&&r.post.account)||r.account):""}</span>
        <span class="badge ${revoked||expired?"closed":"posted"}">${state}</span>
        ${r.expires_at?`<span>Expire: ${esc(String(r.expires_at).slice(0,10))}</span>`:""}
        <span>${plural(count,"client reply","client replies")}${fresh?", "+fresh+" new":""}</span></div>
        <div class="text">${esc(sliceChars(String((r.post&&r.post.text)||r.text||r.post_text||""),160))}</div>
        ${latest?`<div class="desc mt2"><b>${esc(decLabel[latest.decision]||"Client reply")}</b>${latest.name?" — "+esc(latest.name):""}${latest.body?": "+esc(latest.body):""}</div>`:""}
        ${comments&&comments.length>1?`<details class="desc mt2"><summary>All replies (${comments.length})</summary>${comments.map(c=>esc(decLabel[c.decision]||c.decision||"Reply")+(c.name?" — "+esc(c.name):"")+(c.body?": "+esc(c.body):"")).join("<br>")}</details>`:""}
        ${comments===null?'<div class="desc mt2">Client replies could not be loaded. Select Reload.</div>':""}
      </div><div class="acts">
        ${link&&!revoked&&!expired?`<button type="button" class="plain" data-act="copyText" data-ev="click" data-args='["${escArg(link)}","Share link copied"]'>Copy link</button>`:""}
        ${!revoked&&r.id?`<button type="button" class="plain" data-act="revokeShareLink" data-ev="click" data-args='[${serverId(r.id)},"$this"]'>Revoke</button>`:""}
      </div></div>`;}).join("")
      :'<div class="empty"><b>No share links yet.</b> Open a post More menu and choose Share with client. The link, comments and approval will be listed here.</div>';
    renderNavCounts();
  }catch(e){
    el.innerHTML='<div class="empty"><b>Share links could not be loaded from the backend.</b> '+esc(e.message)
      +' You can still create links. The list and client replies will appear here after the backend update.'
      +'<div class="emptyact"><button type="button" class="ghost" data-act="loadShareLinks" data-ev="click">Reload</button></div></div>';
  }
}
async function revokeShareLink(id,btn){
  if(!(await askConfirm("Revoke this share link? The client will no longer be able to view the post.")))return;
  return withBusy(btn,async()=>{
    try{
      await beFetch("/api/share/"+id,{method:"DELETE"}); /* Cycle 20 (525): asal revoke rasta yehi hai */
      toast("Share link revoked");await loadShareLinks();
    }catch(e){toast("Could not revoke: "+e.message);}
  });
}
const YOUTUBE_TITLE_LIMIT=100;
const MASTODON_PLATFORM="Mastodon";
function youtubeTitleApplies(plat,kind){return plat==="YouTube"&&(kind==="video"||kind==="reel");}
function youtubeTitleIssue(title){
  const t=preserveText(title||"");
  if(!t)return "";
  if(charCount(t)>YOUTUBE_TITLE_LIMIT)return "Keep the title under "+YOUTUBE_TITLE_LIMIT+" characters.";
  return "";
}
function readComposerVariants(){
  return {"X (Twitter)":preserveText((document.getElementById("p-variant-x")||{}).value||""),
    "LinkedIn Profile":preserveText((document.getElementById("p-variant-li")||{}).value||""),
    "LinkedIn Page":preserveText((document.getElementById("p-variant-li")||{}).value||"")};
}
function captionChoice(platform,text,variants){return {text:(variants&&variants[platform])||text};}
function captionExcerpt(_platform,text,limit){return sliceChars(text,limit);}
function firstCommentLimit(k){return Math.min(5000,LIMITS[k]||2200);}
function manualYoutubeFields(caption,title){
  return title?"YouTube title:\n"+title+"\n\nDescription:\n"+caption:caption;
}
function copyAllPlatforms(){
  const t=document.getElementById("p-text").value;if(!hasVisible(t))return toast("Write a caption first"); /* Cycle 32 (798) */
  const box=document.getElementById("copy-options");
  const copyVariants=readComposerVariants();
  box.innerHTML=Object.keys(LIMITS).map(k=>{
    const cut=charCount(copyVariants[k]||t)>LIMITS[k]; /* Cycle 32 (798) */ /* Cycle 21 (566) */
    const cmCut=charCount(preserveText(document.getElementById("p-comment").value))>firstCommentLimit(k); /* Cycle 32 (798) */ /* Cycle 28 (723) */
    return `<label class="copy-pick-row"><input type="checkbox" class="copy-pick" value="${esc(k)}" checked> ${esc(k)} <span class="meta-text">${LIMITS[k]} chars${cut?", caption will be trimmed":""}${cmCut?", first comment will be trimmed":""}</span></label>`;}).join("");
  box.querySelectorAll(".copy-pick").forEach(c=>c.addEventListener("change",paintCopyPreview));
  paintCopyPreview();
  document.getElementById("copy-dialog").showModal();
}
function copySelection(){
  const dlg=(typeof copyDialog!=="undefined"&&copyDialog&&typeof copyDialog.querySelectorAll==="function")?copyDialog:document.getElementById("copy-dialog");
  const t=document.getElementById("p-text").value,cm=preserveText(document.getElementById("p-comment").value);
  const variants=readComposerVariants();
  const picks=[...(dlg||document).querySelectorAll(".copy-pick:checked")].map(c=>c.value);
  const primary=document.getElementById("p-platform").value;
  const titleEl=document.getElementById("p-youtube-title");
  const title=picks.includes("YouTube")&&primary==="YouTube"&&titleEl?titleEl.value:"";
  const titleIssue=title&&((document.getElementById("p-workspace")||{}).value
      ||!youtubeTitleApplies(primary,(document.getElementById("p-type")||{}).value)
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
  return {issue,text};
}
function paintCopyPreview(){
  const res=copySelection();
  document.getElementById("copy-preview").value=res.issue?(res.issue+(res.text?"\n\n"+res.text:"")):res.text;
}
function doCopySelected(){
  const res=copySelection();
  if(res.issue)return toast(res.issue);
  if(!res.text)return toast("Select at least one platform");
  document.getElementById("copy-dialog").close();
  copyText(res.text,"Copied for the selected platforms");
}
function hookHelp(){
  // Issue 146: tool ke andar pehli line ki madad, koi jhoota AI dawa nahi,
  // caption ke apnay alfaaz se teen saaf option bante hain
  const el=document.getElementById("p-text"),t=el.value.trim();
  if(!t)return toast("Write a caption first, then improve the first line");
  const firstFull=t.split("\n")[0].replace(/[.?!…]+$/,"");
  const first=sliceChars(firstFull,120); /* Cycle 30 (767): lambi pehli line poora button nahi banti */
  const rest=t.split("\n").slice(1).join("\n");
  const firstParts=charParts(first);
  const lowerFirst=firstParts.length?firstParts[0].toLowerCase()+firstParts.slice(1).join(""):first;
  const options=[first+".", "Wait, "+lowerFirst+".",
    first+", here is how it works."];
  const panel=document.getElementById("hook-panel");
  panel.innerHTML=options.map((o,i)=>`<button type="button" class="chipbtn" data-i="${i}">${esc(o)}</button>`).join("");
  panel.querySelectorAll("button").forEach(b=>b.addEventListener("click",()=>{
    el.value=options[+b.dataset.i]+(rest?"\n"+rest:"");
    el.dispatchEvent(new Event("input"));panel.innerHTML="";el.focus();
    toast("First line replaced. Check it still says what the post delivers");}));
}
/* One change at a time per post: a second tap while the server is answering used to run the action twice. */
const postActionBusy=new Set();
async function oncePerPost(id,work){if(postActionBusy.has(id))return;postActionBusy.add(id);try{return await work();}finally{postActionBusy.delete(id);}}
const STATUS_HELP={draft:"Still being written",review:"Waiting for a check",ready:"Finished, and you post it by hand on its date",posted:"It is live on the platform"};
/* Change status: the user picks one of the four */
function cycleStatus(id){
  const p=posts.find(x=>x.id===id);if(!p)return toast("This post could not be found");
  postDialog({id,title:"Change status",
    body:postLine(p)+`<div class="status-picks" role="group" aria-label="Status">${Object.keys(STATUS_LABEL).map(s=>`<button type="button" data-status="${s}" aria-pressed="${p.status===s}"><span class="badge ${s}">${STATUS_LABEL[s]}</span><span>${s==="ready"&&goesOutByItself(p)?"Goes out on its own at its date and time":STATUS_HELP[s]}${p.status===s?". This is the status now":""}</span></button>`).join("")}</div>`,
    wire:dlg=>dlg.querySelectorAll("[data-status]").forEach(b=>b.addEventListener("click",()=>{dlg.close();if(b.dataset.status!==p.status)setPostStatus(id,b.dataset.status);}))})
    .querySelector('[aria-pressed="true"]')?.focus();
}
async function setPostStatus(id,next,opts){return oncePerPost(id,()=>cycleStatusNow(id,next,opts||{}));}
/* opts: {now: true when it was just posted by hand, link: address of the live post} */
async function cycleStatusNow(id,next,opts){const p=posts.find(x=>x.id===id);if(!p)return toast("This post could not be found");
  const label=STATUS_LABEL[next],team=p.workspace_id&&p.server_id;
  if(team&&window.OmniTeamApproval?.take(id,next))return; /* the review dialog asks and saves */
  const fixInEdit=async why=>{if(await askConfirm(why+" Open the post to fix it?",{okLabel:"Open the post"}))editPost(id);return false;};
  if(next==="ready"&&!p.date)return fixInEdit("Add a date before marking this post Ready.");
  if(["ready","posted"].includes(next)&&charCount(effectiveVariant(p))>(LIMITS[p.platform]||70000))return fixInEdit("The caption is over the "+p.platform+" limit, so it cannot be "+label+"."); /* Cycle 29 (740) */
  if(["ready","posted"].includes(next)&&charCount(p.comment||"")>Math.min(5000,LIMITS[p.platform]||5000))return fixInEdit("The first comment is over the "+p.platform+" limit, so this post cannot be "+label+"."); /* Cycle 28 (722) */
  if(next==="ready"&&postDueMs(p)<=Date.now()&&!(await askConfirm("This post time has passed. Marking it Ready will make it due immediately. Mark Ready anyway?")))return; /* Cycle 25 (660) */
  const ahead=next==="posted"&&p.date&&(p.date>todayInTz(p.timezone)||(p.time&&postDueMs(p)>Date.now())); /* Cycle 15 (399) + Cycle 27 (692) */
  if(ahead&&team)return toast("This post is scheduled for the future and cannot be marked posted yet");
  if(ahead&&!opts.now&&!(await askConfirm("This post is planned for "+whenText(p)+". If it is already live, its date changes to now. Mark it as posted?",{okLabel:"Mark as posted"})))return;
  if(team){
    if(!backend.token)return toast("Log in to the backend to change a team post status");
    try{
      /* Cycle 22 (576): posted honay par date server ko bhi jati hai */
      await beFetch("/api/posts/"+p.server_id,{method:"PUT",body:JSON.stringify(next==="posted"&&!p.date?{status:next,date:todayInTz(p.timezone)}:{status:next})});
    }catch(e){return toast(e.message);}
    const prevStatus=p.status;
    p.status=next;addHistory(p,"Status "+STATUS_LABEL[prevStatus]+" to "+STATUS_LABEL[next]);
    if(next==="posted"&&!p.date)p.date=todayInTz(p.timezone); /* Cycle 20 (534) */
    if(opts.link)p.live_url=opts.link;
    if(!store.set("sm-posts",posts))return;
    refreshPostViews();loadPublishQueue();
    toast("Team post: "+STATUS_LABEL[next]+(next==="ready"?" — approved":""),async()=>{
      try{await beFetch("/api/posts/"+p.server_id,{method:"PUT",body:JSON.stringify({status:prevStatus})});
        p.status=prevStatus;store.set("sm-posts",posts);refreshPostViews();loadPublishQueue();}
      catch(e){toast("Undo failed: "+e.message);}});
    return true;
  }
  const before=JSON.parse(JSON.stringify(p)),prevStatus=p.status;let recycleCopyId=null;
  const putBack=cur=>{Object.keys(cur).forEach(k=>{if(!(k in before))delete cur[k];});Object.assign(cur,JSON.parse(JSON.stringify(before)));};
  p.status=next;addHistory(p,"Status "+STATUS_LABEL[prevStatus]+" to "+STATUS_LABEL[next]);let note="";
  if(next!=="posted")delete p.live_url;
  if(next==="posted"){
    if(opts.link)p.live_url=opts.link;
    if(ahead)Object.assign(p,wallAt(Date.now(),p.timezone));
    if(!p.date)p.date=todayInTz(p.timezone); /* Cycle 20 (534) */
    if(p.recycle){const target=addDaysISO(todayInTz(p.timezone),+p.recycle); /* Cycle 33 (832) */
      if(!target)note=". The repeat copy date is out of range, so no copy was created";
      else if(posts.length>=5000)note=". The queue is at the 5,000 limit, so no repeat copy was created"; /* Cycle 37 (910) */
      else if(posts.some(x=>x.id!==p.id&&x.status==="draft"&&x.platform===p.platform&&x.text===p.text&&x.date===target&&sameAccount(x.account,p.account) /* Cycle 30 (756) */))
        note=". A repeat copy already exists as a draft for "+target+"";
      else{const copy=Object.assign(clonePost(p),{id:uid(),order:nextOrder(),status:"draft",date:target,server_id:null,workspace_id:null,workspace_name:""});
        recycleCopyId=copy.id;posts.push(copy);
        note=". Repeat copy added as a draft for "+target+"";}}
  }
  if(!store.set("sm-posts",posts)){putBack(p);
    if(recycleCopyId)posts=posts.filter(x=>x.id!==recycleCopyId);return;}
  refreshPostViews();
  if(backend.token)loadPublishQueue();
  // Cycle 12 (337): Undo sirf yehi tabdeeli wapis karta hai. Pehle
  // posts ki list purani lambai par kat jati thi, beech mein bani
  // nayi posts Undo dabane par ur jati theen.
  toast("Status: "+STATUS_LABEL[next]+note,()=>{
    const cur=posts.find(x=>x.id===id);if(cur)putBack(cur);
    if(recycleCopyId)posts=posts.filter(x=>x.id!==recycleCopyId);
    if(store.set("sm-posts",posts))refreshPostViews();});
  return true;
}
function recyclePost(id){const p=posts.find(x=>x.id===id);if(!p)return toast("This post could not be found");
  if(posts.length>=5000)return toast("The queue is at the 5,000-post limit. Delete some old posts first"); /* Cycle 35 (872) */
  const days=+p.recycle||14;
  /* Cycle 22 (588): copy ki tareekh post ke timezone ki aaj se hai */
  const target=addDaysISO(todayInTz(p.timezone),days); /* Cycle 33 (832) */
  if(!target)return toast("The copy date is out of range, so no copy was created");
  if(posts.some(x=>x.id!==p.id&&x.status==="draft"&&x.platform===p.platform&&x.text===p.text&&x.date===target&&sameAccount(x.account,p.account) /* Cycle 30 (756) */))
    return toast("This copy already exists as a draft for "+target+", so it was not created again");
  addPostCopy(Object.assign(clonePost(p),{date:target}),"Repeat copy added as a draft for "+target);}
/* Adds a finished copy as a personal draft, with Undo */
function addPostCopy(copy,msg){
  Object.assign(copy,{id:uid(),order:nextOrder(),status:"draft",server_id:null,workspace_id:null,workspace_name:""});
  posts.push(copy);
  if(!store.set("sm-posts",posts)){posts.pop();return;}
  refreshPostViews();
  toast(msg,()=>{posts=posts.filter(x=>x.id!==copy.id);if(store.set("sm-posts",posts))refreshPostViews();});}
/* The suggested hours are in Pakistan time. Gives the same moment in the post's own timezone: on the given day, or the next one from now. */
function bestSlot(plat,tz,day){
  const time=BEST[plat]||"19:00",at=d=>postDueMs({date:d,time,timezone:"Asia/Karachi"}),from=day||karachiDate();
  const days=[-1,0,1].map(n=>addDaysISO(from,n)).filter(Boolean);
  const hit=days.find(d=>day?wallAt(at(d),tz).date===day:at(d)>Date.now());
  return wallAt(at(hit||from),tz);
}
function bestTime(){const plat=document.getElementById("p-platform").value,dateEl=document.getElementById("p-date");
  const slot=bestSlot(plat,(document.getElementById("p-tz")||{}).value||"Asia/Karachi",dateEl.value);
  document.getElementById("p-time").value=slot.time;
  if(!dateEl.value)dateEl.value=slot.date;
  renderPreview();saveComposerDraft();
  toast(plat+" suggested time set ("+(((document.getElementById("p-tz")||{}).value)||"Asia/Karachi")+")");}
function updateBulkCount(){
  const el=document.getElementById("bulk-text"),out=document.getElementById("bulk-count");
  if(!el||!out)return;
  try{if(el.value)localStorage.setItem("sm-bulk-text",JSON.stringify(sliceChars(el.value,200000)));else localStorage.removeItem("sm-bulk-text");}catch(e){}
  const n=el.value.split("\n").filter(x=>hasVisible(x)).length; /* Cycle 32 (814) */
  out.textContent=n?plural(n,"line","lines")+", one post per line":"";
}
function bulkAdd(){
  const ta=document.getElementById("bulk-text");
  const rawLines=ta.value.split("\n");
  const entries=rawLines.map((raw,i)=>({lineNo:i+1,raw:raw,line:raw.trim()})).filter(e=>e.line);
  if(!entries.length)return toast("Write your posts first, one post per line");
  const snapshot=JSON.parse(JSON.stringify(posts));
  /* Cycle 34 (844): duplicate jaanch date aur account bhi dekhti
     hai, wahi caption doosri date par asal schedule hai */
  const bulkKey=(plat,date,account,text)=>plat+"\n"+(date||"")+"\n"+String(account||"").trim().replace(/^@+/,"").normalize("NFC").toLowerCase()+"\n"+text;
  const seen=new Set(posts.map(x=>bulkKey(x.platform,x.date,x.account,x.text)));
  const bulkTz0=(document.getElementById("p-tz")||{}).value||"Asia/Karachi";
  const nowParts0=Object.fromEntries(new Intl.DateTimeFormat("en-CA",{timeZone:bulkTz0,hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).formatToParts(new Date()).map(x=>[x.type,x.value]));
  const skipped=[];const notes=[];let added=0,past=0;
  const today=todayInTz((document.getElementById("p-tz")||{}).value||"Asia/Karachi"); /* Cycle 22 (589) */
  entries.forEach(e=>{
    const parts=e.line.split("|").map(x=>x.trim());
    let date="",bulkTime="",plat=document.getElementById("p-platform").value,text=e.raw.replace(/\r$/,""),platformRaw=null; /* Cycle 32 (814): aam line asal shakl mein */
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
    if(firstDate38){
      date=firstDate38.date;bulkTime=firstDate38.time;
      if(parts39.length>=3){platformRaw=parts39[1];text=parts39.slice(2).join(" | ").trim();}
      else text=(parts39[1]||"").trim();
    }else if(secondDate38&&resolvePlatform(parts39[0])){
      platformRaw=parts39[0];date=secondDate38.date;bulkTime=secondDate38.time;
      text=parts39.slice(2).join(" | ").trim();
    }
    if(!hasVisible(text)){skipped.push({e:e,why:"caption has no visible text"});return;} /* Cycle 32 (814) */
    if(hasBadChars(text)){skipped.push({e:e,why:"caption contains hidden control characters. Paste plain text"});return;} /* Cycle 36 (878) */
    if(date&&!validDate(date)){skipped.push({e:e,why:"date is not valid"});return;}
    if(platformRaw!==null){
      const resolved=resolvePlatform(platformRaw);
      if(!resolved){skipped.push({e:e,why:"platform not recognised ("+platformRaw+")"});return;}
      plat=resolved;
      if(["linkedin","facebook"].includes(platformRaw.trim().toLowerCase()))
        notes.push("Line "+e.lineNo+": \""+platformRaw+"\" was interpreted as "+plat+". For a Page, write \""+plat.replace("Profile","Page")+"\".");
    }
    if(posts.length>=5000){skipped.push({e:e,why:"queue is at the 5,000-post limit. Delete some posts first"});return;} /* Cycle 34 (844) */
    const bulkAccount=defaultAccountFor(plat);
    if(seen.has(bulkKey(plat,date,bulkAccount,text))){skipped.push({e:e,why:"duplicate: this caption already exists on "+plat+" for this date and account"});return;}
    /* Cycle 24 (648): guzri date, ya aaj ka guzra best time, ready
       nahi banta. Post draft rehti hai taake foran overdue na ho. */
    if(!bulkTime)bulkTime=bestSlot(plat,bulkTz0,date).time;
    const bulkPast=!!date&&(date<today||(date===today&&bulkTime<=(nowParts0.hour+":"+nowParts0.minute))); /* Cycle 38 (934) */ /* Cycle 34 (844) */
    /* Cycle 29 (739): draft banne wali lambi line skip nahi hoti,
       sirf ready banne wali par platform had hai. */
    if(charCount(text)>70000||(date&&!bulkPast&&charCount(text)>LIMITS[plat])){skipped.push({e:e,why:plat+" limit of "+LIMITS[plat]+" by "+(charCount(text)-LIMITS[plat])+" characters"});return;}
    if(bulkPast)past++;
    seen.add(bulkKey(plat,date,bulkAccount,text));
    posts.push({id:uid(),order:nextOrder(),platform:plat,account:bulkAccount,date:date,time:bulkTime, /* Cycle 38 (934) */status:date&&!bulkPast?"ready":"draft",text:text,media:"",comment:"",recycle:0,workspace_id:null,workspace_name:"",server_id:null,
      /* Cycle 20 (547): bulk post bhi poori shakl mein banti hai */
      post_type:"post",timezone:(document.getElementById("p-tz")||{}).value||"Asia/Karachi",
      history:[{at:karachiDate(),what:"Added in bulk"}],variants:{},
      result_reach:0,result_saves:0,result_clicks:0});
    added++;
  });
  const skippedBox=document.getElementById("bulk-skipped");
  const showSkipped=()=>{if(skippedBox)skippedBox.textContent=
    (skipped.length?"Skipped lines. Fix them and add them again:\n"+skipped.map(x=>"Line "+x.e.lineNo+": "+x.why).join("\n"):"")
    +(notes.length?(skipped.length?"\n":"")+notes.join("\n"):"");};
  if(added&&!store.set("sm-posts",posts)){posts=snapshot;showSkipped();return;}
  if(added){ta.value=skipped.map(x=>x.e.raw).join("\n");updateBulkCount();renderPosts();renderDash();}
  showSkipped();
  if(!added)return toast("No posts were added. "+plural(skipped.length,"line","lines")+" skipped. See the reasons below");
  toast(plural(added,"post","posts")+" added to queue"+
    (skipped.length?", "+plural(skipped.length,"line","lines")+" skipped and left in the text box":"")+
    (past?". "+plural(past,"post","posts")+" had a time in the past and were kept as drafts. Set a new date and mark them Ready":"")); /* Cycle 24 (648) */
}
async function delPost(id){return oncePerPost(id,()=>delPostNow(id));}
async function delPostNow(id){
  const removed=posts.find(x=>x.id===id);if(!removed)return;
  if(removed.workspace_id&&removed.server_id){
    if(!backend.token)return toast("Log in to the backend to delete a team post");
    if(!(await askConfirm("This team post will also be deleted from the server. Continue?")))return;
    try{await beFetch("/api/posts/"+removed.server_id,{method:"DELETE"});}
    catch(e){return toast("Could not delete: "+e.message);}
  }
  const i=posts.findIndex(x=>x.id===id);if(i<0)return; /* looked up after the server answered: the list may have changed meanwhile */
  posts.splice(i,1);
  if(!store.set("sm-posts",posts)){
    /* Cycle 20 (541): server se delete ho chuki team post local
       wapis nahi ati, warna wo ghayab post lagti rehti hai */
    if(!(removed.workspace_id&&removed.server_id))posts.splice(i,0,removed);
    renderPosts();renderDash();return;}
  if(editId===id){const stash=preEditDraft;resetEditUI();restoreStashOrClear(stash);}
  selectedPosts.delete(id);
  const cards=[...document.querySelectorAll(".section.active .item[data-post-id]")],place=cards.findIndex(x=>+x.dataset.postId===id);
  refreshPostViews();
  if(place>=0){const left=document.querySelectorAll(".section.active .item[data-post-id] [data-fkey^='post-more-']"),near=left[Math.min(place,left.length-1)];if(near)near.focus({preventScroll:true});}
  if(removed.workspace_id&&removed.server_id){toast("Team post deleted");return;}
  toast("Post deleted",()=>{posts.splice(Math.min(i,posts.length),0,removed);
    if(store.set("sm-posts",posts))refreshPostViews();});}

let calOffset=0,calView="month",calWeekOffset=0;
function setCalView(v){calView=v;
  document.getElementById("cal-view-month").setAttribute("aria-pressed",String(v==="month"));
  document.getElementById("cal-view-week").setAttribute("aria-pressed",String(v==="week"));
  document.getElementById("cal-prev").textContent=v==="week"?"Previous week":"Previous month";
  document.getElementById("cal-next").textContent=v==="week"?"Next week":"Next month";
  renderCal();}
function calMove(d){
  /* Cycle 37 (907): calendar had mein rehta hai, saal 0000-9999
     se bahar ja kar tareekh kharab shakl mein nahi banti */
  if(calView==="week")calWeekOffset=d===0?0:Math.max(-520,Math.min(520,calWeekOffset+d));
  else calOffset=d===0?0:Math.max(-120,Math.min(120,calOffset+d));
  renderCal();}
async function calDay(ds){
  /* Narrow month grid shows only a count per day: a day with posts opens them in the Queue */
  const calEl=document.getElementById("cal");
  if(calEl&&!calEl.classList.contains("week")&&calEl.clientWidth<=720&&!editId&&posts.some(p=>p.date===ds&&calVisible(p)))return openQueueDay(ds);
  if(editId){
    if(!(await askConfirm("You are editing a post. Cancel that edit and create a new post for "+ds+"? The original post will stay unchanged and your draft will be restored.")))return;
    cancelEdit();
  }
  /* Cycle 22 (590): guzri date composer ke timezone se hai */
  if(ds<todayInTz((document.getElementById("p-tz")||{}).value||"Asia/Karachi")&&!(await askConfirm(ds+" has passed. Create a post for this past date? Marking it Ready will make it due immediately.")))return;
  document.querySelector('[data-s="composer"]').click();
  document.getElementById("p-date").value=ds;
  // Issue 60: pehle se lagi time khud nahi badalti; khali ho tab best time
  if(!document.getElementById("p-time").value)bestTime();
  document.getElementById("p-date").value=ds;renderPreview();saveComposerDraft();
  toast("Write a post for "+dayLabel(ds,(document.getElementById("p-tz")||{}).value));}
function openCalPost(id){editPost(id);}
function openQueueDay(ds){ /* Cycle 30 (758): usi din ki posts filter ho kar atin hain */
  const q=document.getElementById("q-search");if(q)q.value=ds;
  ["q-filter","q-platform","q-workspace","q-assignee"].forEach(id=>{const el=document.getElementById(id);if(el)el.value="";});
  if(recycleOnly)toggleRecycleOnly();
  openSection("queue");renderPosts();}
let calBestTimes=false;
const canDragCalendarPost=p=>!!p&&!p.workspace_id&&p.status!=="posted";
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
  const wf=document.getElementById("cal-workspace");if(wf)wf.value="";
  renderCal();
}
function calBestHintFor(ds){
  if(!calBestTimes||ds<karachiDate())return null;
  const chosen=(document.getElementById("cal-platform")||{}).value||"Instagram";
  const def=PLATFORM_DEFS.find(p=>p.name===chosen)||PLATFORM_DEFS[0];
  if(!def||!def.best||def.name==="WhatsApp Business")return null;
  const dow=new Date(ds+"T12:00:00Z").getUTCDay();
  if(def.name.startsWith("LinkedIn ")&&![2,3,4].includes(dow))return null;
  const shortName=def.name.replace(" Profile","").replace(" Page","").replace(" (Twitter)","");
  const compactTime=String(def.bestLabel||def.best).replace(/^Tue–Thu,\s*/i,"");
  return {platform:def.name,time:def.best,label:shortName+" · "+compactTime};
}
async function calBestDay(ds,platform,time){
  await calDay(ds);
  if(platform&&PLATFORM_DEFS.some(p=>p.name===platform)){
    const sel=document.getElementById("p-platform");
    if(sel&&sel.value!==platform){sel.value=platform;if(typeof renderAccountSelect==="function")renderAccountSelect();updateCount();}
  }
  const timeEl=document.getElementById("p-time");
  if(timeEl&&time)timeEl.value=bestSlot(platform,(document.getElementById("p-tz")||{}).value||"Asia/Karachi",ds).time;
  renderPreview();saveComposerDraft();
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
/* Cycle 29 (743): kharab queue slot record screen nahi girata */
const cleanSlots29=v=>{const out=Array.isArray(v)?[...new Set(v.map(t=>normTime(t)).filter(Boolean))].sort().slice(0,24):[]; /* Cycle 38 (935) */
  return out.length?out:["09:00","13:00","19:00"];};
/* Queue times for one date. A weekday can have its own list (Settings, Queue times); an empty list means no posts that day. */
function slotsFor(ds){const q=appPrefs().queue,own=q&&q.byDay&&q.days?q.days[new Date(ds+"T12:00:00Z").getUTCDay()]:null;
  return Array.isArray(own)?[...new Set(own.filter(validTime))].sort().slice(0,24):cleanSlots29(store.get("sm-queue-slots",null));}
function scheduleCalDraftNextSlot(id){
  const p=posts.find(x=>x.id===id);
  if(!canDragCalendarPost(p)||p.date)return;
  const today=todayInTz(p.timezone||store.get("sm-tz","Asia/Karachi"));
  let date="",time="";
  for(let dayOff=0;dayOff<=14&&!date;dayOff++){
    const candDate=addDaysISO(today,dayOff);
    for(const s of slotsFor(candDate)){
      if(postDueMs({date:candDate,time:s,timezone:p.timezone})<=Date.now())continue;
      const taken=posts.some(x=>x.id!==p.id&&x.date===candDate&&x.time===s&&x.platform===p.platform&&(x.account||"")===(p.account||""));
      if(!taken){date=candDate;time=s;break;}
    }
  }
  if(!date)return toast("No open queue slot found in the next 14 days.");
  const before={date:p.date||"",time:p.time||"",history:[...(p.history||[])]};
  Object.assign(p,{date,time});addHistory(p,"Moved from no date to "+date+" "+time);
  if(!store.set("sm-posts",posts)){Object.assign(p,before);renderCal();return;}
  refreshPostViews();
  toast(p.platform+" is now "+whenText(p)+". It is still "+STATUS_LABEL[p.status]+", so change the status when it is finished",
    ()=>{const cur=posts.find(x=>x.id===id);if(cur)Object.assign(cur,before);if(store.set("sm-posts",posts))refreshPostViews();});
}
function renderCalMeta(visibleDates){
  const sumEl=document.getElementById("cal-summary");
  if(sumEl){
    const dateSet=new Set(visibleDates||[]);
    const inView=posts.filter(p=>p.date&&dateSet.has(p.date)&&calVisible(p));
    const counts={ready:0,review:0,draft:0,posted:0};
    inView.forEach(p=>{if(Object.hasOwn(counts,p.status))counts[p.status]++;});
    const undatedCount=posts.filter(p=>!p.date&&calVisible(p)).length,ahead=inView.filter(p=>p.status!=="posted"&&postDueMs(p)>=Date.now()).length;
    const hasFilter=Boolean((document.getElementById("cal-workspace")||{}).value||(document.getElementById("cal-platform")||{}).value||(document.getElementById("cal-status")||{}).value);
    const parts=!posts.length?'<strong>No posts yet.</strong><span class="meta-text">Every post with a date shows up here, and you can drag it to another day.</span>':[
      `<strong>${plural(inView.length,"post","posts")} ${calView==="week"?"in this week":"in this month"}</strong>`,
      counts.ready?`<span class="cal-sum-pill cal-state-ready">${counts.ready} Ready</span>`:"",
      counts.review?`<span class="cal-sum-pill cal-state-review">${counts.review} In review</span>`:"",
      counts.draft?`<span class="cal-sum-pill cal-state-draft">${counts.draft} Draft</span>`:"",
      counts.posted?`<span class="cal-sum-pill cal-state-posted">${counts.posted} Posted</span>`:"",
      ahead?`<span class="meta-text">· ${ahead} still to come</span>`:"",
      undatedCount?`<span class="meta-text">· ${undatedCount} without a date</span>`:""
    ].filter(Boolean).join(" ");
    sumEl.innerHTML=`<span class="cal-sum-items">${parts}</span>${hasFilter?'<button type="button" class="plain cal-sum-clear" data-act="clearCalFilters" data-ev="click">Clear filters</button>':!posts.length?'<button type="button" class="btn small" data-act="openSection" data-ev="click" data-args=\'["composer"]\'>Write a post</button>':""}${inView.length?"":'<span class="cal-sum-empty">'+(posts.some(p=>p.date&&dateSet.has(p.date))?"No post here matches the filters.":"Nothing is planned here. Select a day to write a post for it.")+"</span>"}`;
  }
  const tray=document.getElementById("cal-unscheduled");
  if(tray){
    const noDate=posts.filter(p=>!p.date&&calVisible(p)),undated=noDate.slice(0,18);
    if(!undated.length){tray.hidden=true;tray.innerHTML="";return;}
    tray.hidden=false;
    tray.innerHTML=`<div class="cal-unsched-head"><div><strong>Without a date (${noDate.length})</strong> <span class="meta-text">Drag one onto a day, or press Next slot for the next free queue time${noDate.length>undated.length?". The first "+undated.length+" are shown, the rest are in Queue":""}</span></div></div>
      <div class="cal-unsched-list">${undated.map(p=>{
        const caption=effectiveVariant(p),short=sliceChars(caption,56);
        const canMove=canDragCalendarPost(p);
        const st=STATUS_LABEL[p.status]||"Draft";
        return `<div class="cal-draft-chip cal-state-${esc(p.status||"draft")}" draggable="${canMove}" data-post-id="${numId(p.id)}">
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
    &&(!pf||p.platform===pf)&&(!sf||p.status===sf);
}
function calCell(ds,d,extra){
  const dayPosts=posts.filter(p=>p.date===ds&&calVisible(p)).sort((a,b)=>(postDueMs(a)-postDueMs(b))||(a.id-b.id)); /* Cycle 18 (491) + Cycle 19 (518) */
  const today=ds===karachiDate(); /* Cycle 23 (614) */
  const statusText=dayPosts.length?dayPosts.map(p=>STATUS_LABEL[p.status]||p.status).join(", "):"no posts";
  const bestHint=calBestHintFor(ds);
  const _wd=new Date(ds+"T12:00:00Z").getUTCDay();return `<div class="day ${today?"today":""}${(_wd===0||_wd===6)?" weekend":""}${ds<karachiDate()?" past":""}" data-date="${ds}"><button type="button" class="daybtn" aria-label="${ds}, ${plural(dayPosts.length,"post","posts")}, ${esc(statusText)}. Create a new post" data-act="calDay" data-ev="click" data-args='["${escArg(ds)}"]'><span class="dnum">${esc(extra||d)}<span class="dow">${esc(new Date(ds+"T12:00:00Z").toLocaleDateString("en",{weekday:"short",timeZone:"UTC"}))}</span>${today?'<span class="today-dot" title="Today"></span>':""}</span>${dayPosts.length?`<span class="chip chip-count">${plural(dayPosts.length,"post","posts")}</span><span class="cal-n" aria-hidden="true">${dayPosts.length}</span>`:'<span class="addhint">+ Add post</span>'}</button>${bestHint?`<button type="button" class="cal-best-hint" data-act="calBestDay" data-ev="click" data-args='["${escArg(ds)}","${escArg(bestHint.platform)}","${escArg(bestHint.time)}"]'>${esc(bestHint.label)}</button>`:""}${dayPosts.slice(0,calView==="week"?5:3).map(p=>`<button type="button" class="chip cal-state-${esc(p.status||"draft")}" draggable="${canDragCalendarPost(p)}" data-fkey="cal-post-${numId(p.id)}" data-post-id="${numId(p.id)}" title="${canDragCalendarPost(p)?"Press to open. Drag to change the date, or press Shift and an arrow key":"Press to open"}" aria-label="${esc(p.platform)} post, ${esc(STATUS_LABEL[p.status]||p.status)}${p.time?", "+esc(clockText(p.time)):""}: ${esc(sliceChars(effectiveVariant(p),60))}" data-act="openCalPost" data-ev="click" data-args='[${numId(p.id)}]'>${platIcon(p.platform,"cal-ico")}<b class="cal-plat">${esc(p.platform)}</b>${p.time?" "+esc(clockText(p.time)):""} ${esc(sliceChars(effectiveVariant(p),28))}${charCount(effectiveVariant(p))>28?"…":""}</button>`).join("")}${dayPosts.length>(calView==="week"?5:3)?`<button type="button" class="chip chip-count" data-act="openQueueDay" data-ev="click" data-args='["${escArg(ds)}"]'>+${dayPosts.length-(calView==="week"?5:3)} more — view in Queue</button>`:""}</div>`;
}
function renderCal(){
  ensureCalendarControls();
  const cal=document.getElementById("cal");cal.classList.toggle("week",calView==="week");
  // Cycle 7 (147): calendar bhi brand/team wise filter hota hai
  const wsSel=document.getElementById("cal-workspace");
  if(wsSel){const seen=new Map();posts.forEach(p=>{if(p.workspace_id)seen.set(String(p.workspace_id),p.workspace_name||("workspace "+p.workspace_id));});
    const cur=wsSel.value;
    wsSel.innerHTML='<option value="">All posts</option><option value="personal">My posts only</option>'+[...seen].map(([v,l])=>`<option value="${esc(v)}">Team: ${esc(l)}</option>`).join("");
    wsSel.value=[...wsSel.options].some(o=>o.value===cur)?cur:"";}
  if(calView==="week"){
    /* Cycle 14 + Cycle 24 (639): hafta Karachi aaj se + UTC weekday se khulta hai */
    const anchor=karachiDate();
    const weekday=new Date(anchor+"T12:00:00Z").getUTCDay();
    const kParts=karachiDate().split("-").map(Number);
    const monday=new Date(kParts[0],kParts[1]-1,kParts[2]);
    monday.setDate(monday.getDate()-((monday.getDay()+6)%7)+calWeekOffset*7);
    monday.setDate(monday.getDate()+weekShift(weekday));
    const days=[...Array(7)].map((_,i)=>{const d=new Date(monday);d.setDate(d.getDate()+i);return d;});
    document.getElementById("cal-title").textContent=
      days[0].toLocaleDateString("en",{day:"numeric",month:"long"})+" to "+
      days[6].toLocaleDateString("en",{day:"numeric",month:"long",year:"numeric"});
    const visibleDates=days.map(d=>localDate(d));
    cal.innerHTML=weekOrder(["Mon","Tue","Wed","Thu","Fri","Sat","Sun"]).map(d=>`<div class="head">${d}</div>`).join("")+
      days.map(d=>calCell(localDate(d),d.getDate())).join("");
    renderCalMeta(visibleDates);
    wireCalDrag();return;
  }
  const kParts=karachiDate().split("-").map(Number); /* Cycle 24 (639) */
  const now=new Date(kParts[0],kParts[1]-1,1);now.setMonth(now.getMonth()+calOffset);
  const y=now.getFullYear(),m=now.getMonth();
  document.getElementById("cal-title").textContent=now.toLocaleString("en",{month:"long",year:"numeric"});
  const first=(new Date(y,m,1).getDay()+6)%7,days=new Date(y,m+1,0).getDate(); /* Cycle 14 (388): mahina bhi Monday se, haftay jaisa */
  let html=weekOrder(["Mon","Tue","Wed","Thu","Fri","Sat","Sun"]).map(d=>`<div class="head">${d}</div>`).join("");
  for(let i=first-weekShift(new Date(y,m,1).getDay());i>0;i--)html+='<div class="day blank"></div>';
  const visibleDates=[];
  for(let d=1;d<=days;d++){
    const ds=String(y).padStart(4,"0")+"-"+String(m+1).padStart(2,"0")+"-"+String(d).padStart(2,"0"); /* Cycle 28 (726) */
    visibleDates.push(ds);
    html+=calCell(ds,d);
  }
  cal.innerHTML=html;
  renderCalMeta(visibleDates);
  wireCalDrag();
}
let dragCalId=null;
/* Moves a post to another day of the calendar. The status never changes on its own. */
async function moveCalPost(id,ds){
  const p=posts.find(x=>x.id===id);if(!p||p.date===ds)return false;
  // Cycle 10 (283): team/posted post calendar drag se chup chaap
  // nahi badalti, approval aur server dono peeche reh jatay thay
  if(p.workspace_id){toast("Change a team post date in Edit so it goes through the approval flow");return false;}
  if(p.status==="posted"){toast("A posted post keeps its date");return false;}
  let time=p.time,note="";
  if(postDueMs(Object.assign({},p,{date:ds}))<=Date.now()){ /* Cycle 28 (730) + Cycle 24 (649): a time that has passed today is never used silently */
    const free=ds===todayInTz(p.timezone)?freeTimeBetween(p,Date.now(),Infinity,ds):null;
    if(free){time=free.time;note=". "+(p.time||"09:00")+" has already passed today";}
    else if(!(await askConfirm(p.status==="ready"?"This time has passed. Moving a Ready post here will make it due immediately. Change the date anyway?":"This time has passed. Move the post here anyway?",{okLabel:"Move here"})))return false;
  }
  const before={date:p.date,time:p.time,history:[...(p.history||[])]},was=(p.date||"no date")+(p.time?" "+clockText(p.time):"");
  Object.assign(p,{date:ds,time});addHistory(p,"Moved from "+was+" to "+ds+(time?" "+time:""));
  if(!store.set("sm-posts",posts)){Object.assign(p,before);renderCal();return false;}
  refreshPostViews();
  toast(p.platform+" is now "+whenText(p)+note+(before.date||p.status==="ready"?"":". It is still "+STATUS_LABEL[p.status]+", so change the status when it is finished"),
    ()=>{const cur=posts.find(x=>x.id===id);if(cur)Object.assign(cur,before);if(store.set("sm-posts",posts))refreshPostViews();});
  return true;
}
/* Turns the calendar to the month or week that holds a date */
function showCalDate(ds){
  const t=karachiDate();
  if(calView==="week"){const mon=x=>{const d=new Date(x+"T12:00:00Z");return d.getTime()-((d.getUTCDay()+6)%7)*864e5;};
    calWeekOffset=Math.max(-520,Math.min(520,Math.round((mon(ds)-mon(t))/6048e5)));}
  else calOffset=Math.max(-120,Math.min(120,(+ds.slice(0,4)-+t.slice(0,4))*12+(+ds.slice(5,7)-+t.slice(5,7))));}
/* Calendar posts: press one to open it, drag it to another day. The mouse drags at once; a finger holds for a moment first, so the page can still scroll. */
function wireCalDrag(){
  const sec=document.getElementById("s-calendar"),chips='#cal .chip[data-post-id], #cal-unscheduled .cal-draft-chip[data-post-id]';
  const ready='#cal .chip[draggable="true"], #cal-unscheduled .cal-draft-chip[draggable="true"]';
  if(!sec||sec.dataset.dragWired)return;sec.dataset.dragWired="1";
  let held=null;
  sec.addEventListener("dragstart",e=>{if(e.target.closest&&e.target.closest(chips))e.preventDefault();});
  sec.addEventListener("touchmove",e=>{if(dragCalId!==null&&e.cancelable)e.preventDefault();},{passive:false});
  sec.addEventListener("contextmenu",e=>{if(held&&held.touch)e.preventDefault();});
  sec.addEventListener("pointerdown",e=>{
    const chip=e.target.closest&&e.target.closest(chips);
    if(!chip||e.button>0||held||(chip.classList.contains("cal-draft-chip")&&e.target.closest("button")))return;
    const touch=e.pointerType==="touch",id=+chip.dataset.postId,x0=e.clientX,y0=e.clientY;let x=x0,y=y0,ghost=null,day=null,stopEdge=null,timer=0;
    held={touch};
    const aim=()=>{const el=document.elementFromPoint(x,y),d=el&&el.closest("#cal .day[data-date]");
      if(d!==day){if(day)day.classList.remove("dragover");day=d;if(day)day.classList.add("dragover");}
      ghost.style.setProperty("transform","translate("+(x+10)+"px,"+(y+10)+"px)");};
    const lift=()=>{
      if(!chip.matches(ready)){const p=posts.find(q=>q.id===id);end(null);
        return toast(p&&p.workspace_id?"Change a team post date in Edit so it goes through the approval flow":"A posted post keeps its date");}
      dragCalId=id;chip.classList.add("dragging");document.body.classList.add("cal-dragging");
      try{chip.setPointerCapture(e.pointerId);}catch(err){}
      ghost=document.createElement("div");ghost.className="cal-ghost";ghost.setAttribute("aria-hidden","true");
      ghost.textContent=(chip.querySelector(".cal-draft-cap,.cal-plat")||chip).textContent;document.body.appendChild(ghost);
      if(touch&&navigator.vibrate)navigator.vibrate(12);
      stopEdge=edgeScroll(()=>y,aim);aim();};
    const end=drop=>{
      clearTimeout(timer);["pointermove","pointerup","pointercancel"].forEach(n=>document.removeEventListener(n,on,true));document.removeEventListener("keydown",onEsc,true);
      const was=dragCalId!==null,ds=day&&day.dataset.date;held=null;dragCalId=null;
      if(!was)return;
      stopEdge();ghost.remove();chip.classList.remove("dragging");document.body.classList.remove("cal-dragging");if(day)day.classList.remove("dragover");
      const noClick=ev=>{ev.preventDefault();ev.stopPropagation();};document.addEventListener("click",noClick,{capture:true,once:true});setTimeout(()=>document.removeEventListener("click",noClick,true),60);
      if(drop&&touch&&Math.hypot(x-x0,y-y0)<=10)return openCalPost(id); /* held but not moved: that is a press */
      if(drop&&ds)moveCalPost(id,ds);};
    const on=ev=>{
      if(ev.pointerId!==e.pointerId)return;
      if(ev.type!=="pointermove")return end(ev.type==="pointerup");
      x=ev.clientX;y=ev.clientY;const far=Math.hypot(x-x0,y-y0);
      if(dragCalId!==null)return aim();
      if(touch){if(far>10)end(false);}else if(far>5)lift();};
    const onEsc=ev=>{if(ev.key==="Escape"&&dragCalId!==null){ev.preventDefault();ev.stopPropagation();end(false);}};
    ["pointermove","pointerup","pointercancel"].forEach(n=>document.addEventListener(n,on,true));document.addEventListener("keydown",onEsc,true);
    if(touch)timer=setTimeout(lift,320);
  });
  sec.addEventListener("keydown",async e=>{
    const chip=e.target.closest&&e.target.closest("#cal .chip[data-post-id]"),step={ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7}[e.key];
    if(!chip||!step||!e.shiftKey)return;
    e.preventDefault();const id=+chip.dataset.postId,p=posts.find(q=>q.id===id);if(!p)return;
    const ds=addDaysISO(p.date,step);if(!ds||!(await moveCalPost(id,ds)))return;
    if(!document.querySelector('#cal .day[data-date="'+ds+'"]')){showCalDate(ds);renderCal();}
    const el=document.querySelector('#cal .chip[data-post-id="'+id+'"]')||document.querySelector('#cal .day[data-date="'+ds+'"] .daybtn');if(el)el.focus();
  });
}
function saveNote(i,el){const prev=el.dataset.prev??notes[i]??"";
  /* Cycle 16 (439): lamba note reload par chup chaap nahi kat-ta */
  if(charCount(el.value)>500) /* Cycle 18 (490) */{el.value=prev;return toast("Keep the note within 500 characters. Nothing was saved");}
  if(hasBadChars(el.value)){el.value=prev;return toast("The note contains hidden control characters. Write plain text. Nothing was saved");} /* Cycle 36 (878) */
  notes[i]=el.value;
  if(store.set("sm-notes",notes)){el.dataset.prev=el.value;toast("Note saved");}
  else{notes[i]=prev;el.value=prev;}}
function profileUrl(p){
  // Kholo link asal profile par jaye, warna link hi na dikhe.
  const existing=safeUrl(p.url);
  const generic=["https://www.linkedin.com/","https://www.facebook.com/","https://www.youtube.com/",
    "https://www.tiktok.com/","https://x.com/","https://www.threads.net/","https://www.facebook.com/groups/",
    "https://www.pinterest.com/","https://www.snapchat.com/","https://business.whatsapp.com/",
    "https://telegram.org/","https://discord.com/","https://www.reddit.com/","https://business.google.com/",
    "https://bsky.app/","https://mastodon.social/","https://www.tumblr.com/"];
  if(existing&&!generic.includes(existing))return existing;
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
    "TikTok":"https://www.tiktok.com/@"+enc,
    "X (Twitter)":"https://x.com/"+enc,
    "Threads":"https://www.threads.net/@"+enc,
    "YouTube":"https://www.youtube.com/@"+enc,
    "Pinterest":"https://www.pinterest.com/"+enc+"/",
    "Reddit":"https://www.reddit.com/user/"+enc,
    "Telegram Channel":"https://t.me/"+enc,
    "Snapchat":"https://www.snapchat.com/add/"+enc,
    "Tumblr":/^[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?$/.test(h)?"https://"+enc+".tumblr.com":"", /* Cycle 37 (914): underscore/dot wala subdomain asal nahi banta */
    "Bluesky":(/^[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)+$/.test(h)
      ?"https://bsky.app/profile/"+enc
      :/^[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?$/.test(h)?"https://bsky.app/profile/"+enc+".bsky.social":"")};
  return map[plat]||"";
}
function fillOutreachFrom(){
  const el=document.getElementById("o-from");if(!el)return;
  const cur=el.value;
  const users=[...new Set(PLATFORMS.map(x=>x.user).filter(u=>u&&!isPlaceholderHandle(u)))];
  el.innerHTML=(users.length?users:window.OmniWorkspaces?.extra?[]:["@pixel_2tech"]).map(u=>`<option>${esc(u)}</option>`).join("")||'<option value="">No account added yet</option>';
  if(users.includes(cur))el.value=cur;
}
function refreshAccountDropdowns(){
  renderAccountSelect();fillOutreachFrom();
  if(window.__renderInboxAccount)window.__renderInboxAccount(true);
  if(window.__renderAnalyticsAccount)window.__renderAnalyticsAccount(true);
}
const stDot=(cls,txt)=>`<span class="st ${cls}"><i aria-hidden="true"></i>${txt}</span>`;
function accTiles(id,tiles){
  const sec=document.getElementById(id);if(!sec)return;
  sec.innerHTML=tiles.map(([l,v,s2])=>`<div class="ad-kpi"><span class="ad-kl">${l}</span><b class="ad-kv">${v}</b><span class="ad-delta flat">${s2}</span></div>`).join("");
}
function closeAccAdd(){const b=document.getElementById("acc-add");if(b)b.open=false;}
const accRow=(p,i)=>({p,i,plat:basePlatform(p.name),ph:isPlaceholderHandle(p.user)});
const accReal=r=>{const st=typeof connStatus==="function"?connStatus({platform:r.plat,handle:r.p.user}):(isConnectedAccount(r.plat,r.p.user)?"connected":"disconnected");return st==="pending"?"disconnected":st;};
/* Demo view: until a real account is connected, 10 platforms show as connected so the page can be judged. Nothing is saved. */
let accDemo=null;
const accDemoSet=()=>{const seen=new Set(),ids=new Set();PLATFORMS.forEach((p,i)=>{const b=basePlatform(p.name);if(ids.size<10&&!seen.has(b)){seen.add(b);ids.add(i);}});return ids;};
const accDemoOn=()=>(accDemo===null?!!window.OmniDemoData?.active():accDemo)&&!PLATFORMS.some((p,i)=>accReal(accRow(p,i))==="connected");
const accState=r=>{const st=accReal(r);return st==="disconnected"&&accDemoOn()&&accDemoSet().has(r.i)?"connected":st;};
function toggleAccDemo(){accDemo=accDemoOn()?false:true;renderAccounts();}
/* A row that is only connected in the demo says so everywhere, so this page never disagrees with Connect, Compose or Today. */
const accIsDemo=r=>r.st==="connected"&&accReal(r)!=="connected";
/* "Marked as used" is the user's own note. Only the server can say Connected, after it checked with the platform. */
const accLive=()=>!!(backend&&backend.token);
const accMarked=r=>isConnectedAccount(r.plat,r.p.user)&&!connFor(r.plat,r.p.user)&&(!accLive()||connHow(r.plat).kind==="manual");
const accountWord=(platform,handle)=>isConnectedAccount(platform,handle)?(connFor(platform,handle)?"connected":"marked as used"):"";
const accSt=r=>accMarked(r)?"marked":accIsDemo({...r,st:accState(r)})?"demo":accReal(r);
const ST_UI={marked:["mark","Marked as used"],demo:["demo","Demo"],connected:["ok","Connected"],reconnect_needed:["warn","Needs reconnecting"],disconnected:["off","Not connected"]};
let accRendered=false;
function playAccAnim(){const el=document.getElementById("accounts");if(!el)return;el.classList.remove("acc-anim");void el.offsetWidth;el.classList.add("acc-anim");setTimeout(()=>el.classList.remove("acc-anim"),1000);}
function renderAccounts(){
  const q=searchFold(((document.getElementById("acc-search")||{}).value||"").trim()); /* Cycle 26 (682) */
  const grp=(document.getElementById("acc-group")||{}).value||"";
  const connF=(document.getElementById("acc-conn")||{}).value||"";
  const sec=document.getElementById("s-accounts");
  if(sec&&!document.getElementById("acc-dash")){
    const d=document.createElement("div");d.id="acc-dash";d.className="ad-kpis acc-dash";
    const tb=sec.querySelector(".toolbar");tb.before(d);
    const add=document.getElementById("add-account-btn");
    if(add){add.className="ghost";tb.append(add);
      const cb=document.createElement("button");cb.type="button";cb.className="btn";cb.id="connect-account-btn";cb.textContent="Connect account";
      cb.setAttribute("data-act","openConnectPop");cb.setAttribute("data-ev","click");tb.append(cb);}
    const panel=document.getElementById("acc-add");
    if(panel){const c=document.createElement("button");c.type="button";c.className="ghost small";c.textContent="Cancel";c.setAttribute("data-act","closeAccAdd");c.setAttribute("data-ev","click");panel.querySelector(".row").append(c);}
    sec.querySelectorAll(":scope > .row.mb4").forEach(r=>{if(!r.children.length)r.remove();});
  }
  const groups={video:["Instagram","YouTube","TikTok","Snapchat"],text:["LinkedIn Profile","LinkedIn Page","X (Twitter)","Threads","Reddit","Bluesky","Mastodon","Tumblr","Pinterest","Facebook Page","Facebook Group","Google Business Profile"],chat:["WhatsApp Business","Telegram Channel","Discord"]};
  const all=PLATFORMS.map(accRow);all.forEach(r=>{r.st=accSt(r);});
  const fsel=document.getElementById("acc-conn");
  if(fsel&&!fsel.querySelector('[value="handle"]')){fsel.innerHTML='<option value="">All statuses</option><option value="connected">Connected</option><option value="marked">Marked as used</option><option value="disconnected">Not connected</option><option value="handle">Needs a handle</option>';fsel.value=connF;}
  const rows=all.filter(({p,i,plat,st})=>(!q||searchFold(p.name) /* Cycle 32 (811) */.includes(q) /* Cycle 26 (682) */||searchFold(p.user) /* Cycle 32 (811) */.includes(q) /* Cycle 26 (682) */||searchFold(String(notes[i]||"")) /* Cycle 32 (811) */.includes(q) /* Cycle 26 (682) */)
    &&(!grp||(groups[grp]||[]).includes(plat))
    &&(!connF||(connF==="handle"?isPlaceholderHandle(p.user):connF==="connected"?st==="connected"||st==="demo":connF==="marked"?st==="marked":st==="disconnected"||st==="reconnect_needed")));
  setCount("acc-count",rows.length===PLATFORMS.length?PLATFORMS.length+" listed":rows.length+" of "+PLATFORMS.length+" shown");
  const nConn=all.filter(r=>r.st==="connected").length,nDemo=all.filter(r=>r.st==="demo").length,nMark=all.filter(r=>r.st==="marked").length,nRe=all.filter(r=>r.st==="reconnect_needed").length;
  const nHandle=all.filter(r=>r.ph).length;
  const nPlat=new Set(all.map(r=>r.plat)).size;
  let bar=document.getElementById("acc-demo");
  if(!bar){bar=document.createElement("div");bar.id="acc-demo";bar.className="ad-sample";document.getElementById("acc-dash").before(bar);}
  bar.hidden=!accDemoOn();
  bar.innerHTML=accDemoOn()?'<span><b>Demo view.</b> 10 platforms have a Demo label so you can see the page. They are not connected, nothing is saved, and it ends when you mark or connect an account.</span><button type="button" class="ghost small" data-act="toggleAccDemo" data-ev="click">Exit demo</button>':"";
  accTiles("acc-dash",[["Accounts",PLATFORMS.length,"across "+nPlat+(nPlat===1?" platform":" platforms")],
    ["Marked as used",nMark,nMark?"your own note":"mark it in its card"],
    accLive()?[nRe?"Need reconnecting":"Connected",nRe||nConn,nRe?"approve them again":"confirmed by the server"]:["Connected",0,"needs a server login"],
    ["Need a handle",nHandle,nHandle?"add the real handle":"all have a handle"]]);
  if(!PLATFORMS.length){document.getElementById("accounts").innerHTML=
    '<div class="empty"><b>No accounts yet.</b> Use Connect account to add the first one, then log its numbers in Analytics.</div>';
    renderNavCounts();return;}
  const order=["connected","reconnect_needed","marked","demo","disconnected"],title={connected:"Connected",reconnect_needed:"Needs reconnecting",marked:"Marked as used",demo:"Demo, not connected",disconnected:"Not connected"};
  const rowHtml=r=>{const {p,i,plat,ph,st}=r;
    const [cls,txt]=ST_UI[st]||ST_UI.disconnected;
    const does=st==="connected"||st==="marked"?"Manage":ph?"Add handle":st==="reconnect_needed"?"Reconnect":accLive()?"Connect":"Set up";
    const act=`<button type="button" class="ghost small${does==="Manage"?"":" go"}" data-act="openAccountPop" data-ev="click" data-args='[${i}]' aria-label="${does}: ${esc(p.name)}">${does}</button>`;
    return `<div class="acc-row" id="acc-row-${i}">
   <button type="button" class="acc-id" data-act="openAccountPop" data-ev="click" data-args='[${i}]' aria-label="Open ${esc(p.name)}">${platChip(plat)}<span class="acc-t"><b>${esc(p.name)}</b><span class="${ph?"ph":""}">${ph?"Add the real handle":esc(p.user)}</span></span></button>
   <div class="acc-st">${stDot(cls,txt)}</div>
   <div class="acc-note"><input aria-label="${esc(p.name)} note" placeholder="Add a note" value="${esc(notes[i]||"")}" class="note-input"
       data-act="saveNote" data-ev="change" data-args='[${i},"$this"]' data-act2="rememberPrev" data-ev2="focus" data-args2='["$this"]'></div>
   <div class="acts">${act}</div></div>`;};
  let html="";
  order.forEach(k=>{const g=rows.filter(r=>r.st===k);
    if(!g.length)return;
    html+=`<div class="conn-group">${title[k]}<span>${g.length}</span></div>`;
    html+=g.map(rowHtml).join("");});
  document.getElementById("accounts").innerHTML=rows.length?html:
   '<div class="empty"><b>No account matches.</b> Check the spelling, or see every account again. <button type="button" class="ghost small" data-act="clearAccFilters" data-ev="click">Show all accounts</button></div>';
  renderNavCounts();if(!accRendered){accRendered=true;playAccAnim();}
}
/* How each platform really connects. Mirrors backend/src/connect-catalog.js (auth, publish, dm, analytics, note). */
const CONNECT_HOW={
 "Instagram":["oauth_meta",1,1,1,"Needs a Business or Creator account linked to a Facebook Page."],
 "Facebook Page":["oauth_meta",1,1,1,""],
 "Facebook Group":["manual",0,0,0,"Meta removed group publishing, so posts are copied in by hand."],
 "LinkedIn Profile":["oauth",1,0,0,"LinkedIn does not offer DMs to apps. Only profile analytics, no follower counts."],
 "LinkedIn Page":["oauth",1,0,1,""],
 "YouTube":["oauth_google",1,0,1,""],
 "TikTok":["oauth",1,0,1,"Until TikTok audits the app, posts are private only."],
 "X (Twitter)":["oauth2",1,1,1,"DMs and analytics need a paid X API tier."],
 "Threads":["oauth_meta",1,0,1,""],
 "Pinterest":["oauth",1,0,1,""],
 "Snapchat":["manual",0,0,0,"Snapchat has no public posting API, so posts are copied in by hand."],
 "WhatsApp Business":["meta_api_or_qr",1,1,0,"Premium automation. Only number health is available as analytics."],
 "Telegram Channel":["bot_token",1,1,1,"The bot must be an admin of the channel or group."],
 "Discord":["bot_token",1,1,1,"Member and online counts come from the server."],
 "Reddit":["oauth",1,1,1,"Check each subreddit's rules before posting."],
 "Google Business Profile":["oauth_google",1,0,1,"Needs a verified business location."],
 "Bluesky":["app_password",1,1,1,"Use an app password, never your main password."],
 "Mastodon":["api_key",1,1,1,"You use a token from your own server, so the limits depend on it."],
 "Tumblr":["oauth",0,0,0,"Connects for identity. Publishing is not supported yet."],
 "WordPress":["app_password",1,0,0,"Analytics are limited to the post count."],
 "Medium":["manual",0,0,0,"Medium closed integration tokens to new apps. Plan here and publish by hand or by import."],
 "Dev.to":["api_key",1,0,1,""],
 "Hashnode":["api_key",1,0,1,"Needs Hashnode Pro on your publication."],
 "Twitch":["oauth",0,0,1,"Clips and analytics only. Live streams are not posts."],
 "Farcaster":["manual",0,0,0,"Farcaster needs a signing service that OmniSocial does not offer yet. Plan here and publish by hand."],
 "Moltbook":["manual",0,0,0,"Moltbook has no approval screen for apps yet. Plan here and publish by hand."]};
const CONNECT_KEY_HELP={
 "Telegram Channel":["Bot token and channel ID","Message @BotFather, create a bot and copy its token. Add the bot as an admin of your channel, then note the channel ID."],
 "Discord":["A webhook address for one channel","In Discord open the channel's settings, Integrations, Webhooks. Create a webhook and copy its URL."],
 "Slack":["A webhook address for one channel","In Slack create an app at api.slack.com/apps, turn on Incoming Webhooks, add one to your channel and copy its URL."],
 "Mastodon":["Your server's address and an access token","On your Mastodon server open Preferences, Development, New application. Allow read and write, then copy the access token."],
 "Lemmy":["Your server's address and a login token","Log in to your Lemmy server and copy the token (JWT) of that login. Use a separate account for posting."],
 "Listmonk":["Address, user and password of your Listmonk","In Listmonk open Settings, Users, and create an API user with access to campaigns and lists."],
 "Nostr":["Your private key (nsec)","Use a key made for this account. Whoever has it can post as you, so only enter it on a server you trust."],
 "Bluesky":["Handle and an app password","In Bluesky open Settings, Privacy and security, App passwords, and create one for OmniSocial."],
 "WordPress":["Site address, user and an application password","In WordPress open Users, Profile, Application Passwords, and create one for OmniSocial."],
 "Dev.to":["A Dev.to API key","On Dev.to open Settings, Extensions, and generate a DEV Community API key."],
 "Hashnode":["A personal access token and the publication ID","In Hashnode open Account settings, Developer, and create a personal access token. Copy your publication ID."],
 "WhatsApp Business":["A QR scan, or the Meta API phone number ID and token","Scan the QR code from the WhatsApp Business app, or use the phone number ID and token from your Meta developer app."]};
function connHow(name){
  const def=PLATFORM_DEFS.find(x=>x.name===name)||{},row=CONNECT_HOW[name];
  let auth,pub=0,dm=0,an=0,note="";
  if(row){[auth,pub,dm,an,note]=row;}
  else{const m=String(def.mcp||"");auth=/manual/i.test(m)?"manual":/oauth|web3|claim/i.test(m)?"oauth":"api_key";note=def.hint||"";}
  const kind=auth==="manual"?"manual":/^(bot_token|app_password|api_key)$/.test(auth)?"token":auth==="meta_api_or_qr"?"qr":"login";
  const label={login:"Log in on "+name,token:"Paste a key",qr:"QR code or Meta API",manual:"Copy and post by hand"}[kind];
  const badge={login:"Log in",token:"Key or token",qr:"QR or API",manual:"Manual"}[kind];
  const help=CONNECT_KEY_HELP[name];
  const need=kind==="login"?["An account you can log in to on "+name+"."]:kind==="manual"?["Nothing to connect. OmniSocial plans and reminds you."]:[help?help[0]:"The key or token from "+name+"."];
  const steps=kind==="login"?["Press Connect. If the workspace has no app for "+name+" yet, OmniSocial shows what to set up first.","Log in on "+name+" and approve access. Your password never enters OmniSocial.","You come back here on your own. It shows Connected only after "+name+" confirms it."]
    :kind==="manual"?["Write and schedule the post in OmniSocial as usual.","When it is due, use Copy post and paste it into "+name+".","Mark the account here so it appears in your lists. The mark stays on this device."]
    :[help?help[1]:"Create the key or token in "+name+"'s developer or account settings.","Press Connect and enter it. Your server checks it with "+name+" and stores it encrypted.","It shows Connected only after "+name+" accepts it."];
  return {kind,label,badge,need,steps,can:[["Publish",pub],["Messages",dm],["Analytics",an]],note,def};
}
/* ---- Account and connect pop-ups ---- */
let accPopState={mode:"",i:-1,platform:"",q:""};
function accPopEl(){
  let d=document.getElementById("acc-pop");
  if(!d){d=document.createElement("dialog");d.id="acc-pop";d.className="acc-pop";d.setAttribute("aria-labelledby","acc-pop-title");document.body.appendChild(d);
    d.addEventListener("click",e=>{if(e.target===d){d.close();return;}
      if(e.target.closest("[data-delete-account]"))d.close();
      const pb=e.target.closest("[data-pick-platform]");if(pb){accPopState={mode:"add",i:-1,platform:pb.dataset.pickPlatform,q:""};paintAccPop();return;}
      if(e.target.closest("[data-pop-back]")){accPopState={mode:"pick",i:-1,platform:"",q:""};paintAccPop();}});
    d.addEventListener("input",e=>{if(e.target.id==="pop-q"){accPopState.q=e.target.value;const pos=e.target.selectionStart;paintAccPop();const n=document.getElementById("pop-q");if(n){n.focus();n.setSelectionRange(pos,pos);}}});
    d.addEventListener("submit",e=>{if(e.target.id!=="acc-edit-form")return;e.preventDefault();
      const v=k=>document.getElementById("acc-edit-"+k).value,err=window.__saveAccount(accPopState.i,v("name"),v("user"),v("note"));
      if(err){document.getElementById("acc-edit-error").textContent=err;return;}
      showAccPop({mode:"account",i:accPopState.i,platform:"",q:""});toast("Account saved");});
    d.addEventListener("keydown",e=>{if(e.key==="Enter"&&e.target.id==="pop-handle"){e.preventDefault();d.querySelector('[data-act="popAddConnect"]')?.click();}});
    d.addEventListener("close",()=>{if(!d.open)accPopState.mode="";delete d.dataset.step;});}
  return d;
}
function howCard(name){
  const h=connHow(name);
  return `<section class="acc-how ${h.kind}" aria-label="How ${esc(name)} connects"><div class="acc-how-h"><em class="acc-badge ${h.kind}">${h.badge}</em><b>${esc(h.label)}</b></div>
   <div class="acc-how-n"><span>You need</span><ul>${h.need.map(n=>"<li>"+esc(n)+"</li>").join("")}</ul></div>
   <ol class="acc-how-s">${h.steps.map(t=>"<li>"+esc(t)+"</li>").join("")}</ol>
   <div class="acc-can">${h.can.map(([l,v])=>`<span class="${v?"yes":"no"}"><i aria-hidden="true"></i>${l}</span>`).join("")}</div>${h.note?`<p class="acc-how-note">${esc(h.note)}</p>`:""}</section>`;
}
/* Without a server login: what works today for this platform, and what a login adds. */
function nowCard(name){
  const h=connHow(name),adds=h.can.filter(([,v])=>v).map(([l])=>({Publish:"Publish from here at the set time",Messages:"Read and answer messages here",Analytics:"Fill in the numbers by itself"}[l]));
  const li=t=>"<li>"+esc(t)+"</li>";
  return `<section class="acc-how now"><div class="acc-how-h"><b>What you can do now</b></div><ul class="acc-now">${["Save the handle and a note.","Mark the account as used, so you can tell it apart from the ones you only plan for.","Plan posts for it. When one is due, copy it and publish it in "+name+"."].map(li).join("")}</ul>
   ${adds.length?`<div class="acc-how-h"><b>What a server login adds</b></div><ul class="acc-now add">${adds.map(li).join("")}</ul>${h.note?`<p class="acc-how-note">${esc(h.note)}</p>`:""}`:`<p class="acc-how-note">${esc(h.note||name+" has no connection for apps, so a login does not change this.")}</p>`}</section>`;
}
const accHome=(p,plat)=>profileUrl(p)||safeUrl((PLATFORMS.find(x=>basePlatform(x.name)===plat&&/^https:/.test(x.url||""))||{}).url)||({Instagram:"https://www.instagram.com/","Facebook Page":"https://www.facebook.com/","Facebook Group":"https://www.facebook.com/groups/","LinkedIn Profile":"https://www.linkedin.com/","LinkedIn Page":"https://www.linkedin.com/",YouTube:"https://www.youtube.com/",TikTok:"https://www.tiktok.com/","X (Twitter)":"https://x.com/",Threads:"https://www.threads.net/",Pinterest:"https://www.pinterest.com/",Snapchat:"https://www.snapchat.com/","WhatsApp Business":"https://business.whatsapp.com/","Telegram Channel":"https://telegram.org/",Discord:"https://discord.com/",Reddit:"https://www.reddit.com/","Google Business Profile":"https://business.google.com/",Bluesky:"https://bsky.app/",Mastodon:"https://mastodon.social/",Tumblr:"https://www.tumblr.com/"}[plat]||"");
/* The mark is saved in this browser only and can be taken back. */
function setMarked(name,handle,on){
  const key=connKey(name,handle),prev=connected[key];connected[key]=!!on;
  if(!store.set("sm-connected",connected)){connected[key]=prev;return false;}
  renderConnect();renderAccountSelect();
  toast(on?handle+" is marked as used":handle+" is no longer marked as used",()=>{connected[key]=!!prev;store.set("sm-connected",connected);renderConnect();renderAccountSelect();});return true;
}
function popMark(i,on){const p=PLATFORMS[+i];if(!p)return;if(setMarked(basePlatform(p.name),p.user,on))showAccPop({mode:"account",i:+i,platform:"",q:""});}
function popLogin(){closeAccPop();openSettings(true);}
function clearAccFilters(){["acc-search","acc-group","acc-conn"].forEach(id=>{const e=document.getElementById(id);if(e)e.value="";});renderAccounts();}
/* Shows one account in the list: by its place, or by "name|handle". */
function openAccountRow(ref){
  openSection("accounts");clearAccFilters();
  const i=typeof ref==="number"?ref:PLATFORMS.findIndex(p=>p.name+"|"+p.user===String(ref)),el=document.getElementById("acc-row-"+i);if(!el)return;
  el.scrollIntoView({block:"center",behavior:"instant"});el.classList.add("as-flash");setTimeout(()=>el.classList.remove("as-flash"),1600);
}
function paintAccPop(){
  const d=accPopEl(),st=accPopState;let h="";
  const stepKey=st.mode+"|"+st.platform+"|"+st.i,fresh=d.dataset.step!==stepKey;d.dataset.step=stepKey;
  const head=(inner,back)=>`<header class="acc-pop-h">${back?'<button type="button" class="ghost small" data-pop-back aria-label="Back">Back</button>':""}${inner}<button type="button" class="acc-pop-x" data-act="closeAccPop" data-ev="click" aria-label="Close">&times;</button></header>`;
  if(st.mode==="account"){
    const p=PLATFORMS[st.i];if(!p){d.close();return;}
    const r=accRow(p,st.i);r.st=accSt(r);const demoRow=r.st==="demo",live=accLive(),manual=connHow(r.plat).kind==="manual";if(demoRow)r.st="disconnected";
    const c=connFor(r.plat,p.user),info=PLATFORM_DEFS.find(x=>x.name===r.plat)||{};
    const [cls,txt]=ST_UI[r.st]||ST_UI.disconnected,url=profileUrl(p),home=accHome(p,r.plat);
    const facts=[info.hint,notes[st.i]?"Note: "+notes[st.i]:"",c&&c.connected_at?"Connected "+String(c.connected_at).slice(0,10):"",c&&c.token_expires_at?"Token expires "+String(c.token_expires_at).slice(0,10):"",demoRow?"The Demo label is only an example. This account is not connected.":r.st==="marked"?"Your own note in this browser. Nothing is connected to "+r.plat+".":""].filter(Boolean);
    const go=(act,args,label,k)=>`<button type="button" class="${k||"ghost"}" data-act="${act}" data-ev="click" data-args='[${args}]'>${label}</button>`;
    const acts=r.st==="connected"?go("popDisconnect",st.i,"Disconnect","ghost danger")
      :r.ph?`<button type="button" class="btn" data-edit-account="${st.i}">Add the real handle</button>`
      :r.st==="marked"?go("popMark",st.i+",false","Remove mark")
      :live&&!manual?go("popConnect",st.i,r.st==="reconnect_needed"?"Reconnect":"Connect","btn")+(r.st==="reconnect_needed"?go("popDisconnect",st.i,"Disconnect","ghost danger"):"")
      :go("popMark",st.i+",true","Mark as used","btn");
    h=head(`<span class="acc-pop-id">${platChip(r.plat)}<span><b id="acc-pop-title">${esc(p.name)}</b><small class="${r.ph?"ph":""}">${r.ph?"Add the real handle":esc(p.user)}</small></span></span>`)+
      `<div class="acc-pop-b"><div class="acc-pop-st">${stDot(cls,txt)}</div>${facts.length?'<ul class="acc-pop-f">'+facts.map(f=>"<li>"+esc(f)+"</li>").join("")+"</ul>":""}
      <div class="acc-pop-a">${acts}${r.ph?"":`<button type="button" class="ghost" data-edit-account="${st.i}">Edit</button>`}${home?`<a class="ghost" href="${esc(home)}" target="_blank" rel="noopener noreferrer">${url?"Open profile":"Open "+esc(r.plat)}</a>`:""}${!live&&!manual?go("popLogin","","Log in to connect"):""}</div>
      ${r.st==="connected"?"":live&&!manual?howCard(r.plat):nowCard(r.plat)+(manual?"":`<details class="acc-more"><summary>How connecting works after login</summary>${howCard(r.plat)}</details>`)}</div>
      <footer class="acc-pop-f2"><button type="button" class="plain danger" data-delete-account="${st.i}">Remove this account</button><span>Removes it from OmniSocial only. Your real account is not touched.</span></footer>`;
  }else if(st.mode==="edit"){
    const p=PLATFORMS[st.i];if(!p){d.close();return;}
    const plat=basePlatform(p.name),label=p.name.startsWith(plat+" — ")?p.name.slice(plat.length+3):p.name===plat?"":p.name,ph=isPlaceholderHandle(p.user);
    h=head(`<span class="acc-pop-id">${platChip(plat)}<span><b id="acc-pop-title">${ph?"Add the real handle":"Edit account"}</b><small>${esc(plat)}</small></span></span>`)+
      `<form class="acc-pop-b" id="acc-edit-form" novalidate>
      <div class="field"><label class="flabel" for="acc-edit-user">Handle</label><input id="acc-edit-user" maxlength="120" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="@brand" value="${ph?"":esc(p.user)}"></div>
      <div class="field"><label class="flabel" for="acc-edit-name">Name in your lists</label><input id="acc-edit-name" maxlength="80" autocomplete="off" placeholder="e.g. Main brand" value="${esc(label)}"></div>
      <div class="field"><label class="flabel" for="acc-edit-note">Note</label><input id="acc-edit-note" maxlength="500" autocomplete="off" placeholder="Anything to remember about it" value="${esc(notes[st.i]||"")}"></div>
      <p class="field-error" id="acc-edit-error" role="alert"></p>
      <div class="acc-pop-a"><button type="submit" class="btn">Save</button><button type="button" class="ghost" data-act="openAccountPop" data-ev="click" data-args='[${st.i}]'>Cancel</button></div></form>`;
  }else if(st.mode==="pick"){
    const q=searchFold(st.q||"");
    const list=PLATFORM_DEFS.filter(x=>!q||searchFold(x.name).includes(q));
    h=head('<b id="acc-pop-title">Connect an account</b>')+`<div class="acc-pop-b"><p class="sub">${accLive()?"Choose the platform first. You approve access on the platform's own screen; your password never enters OmniSocial.":"Choose the platform to add your handle. You can plan for it right away. Publishing from here, messages and live numbers need a server login."}</p>
      <input id="pop-q" type="search" autocomplete="off" aria-label="Search platforms" placeholder="Search platforms" value="${esc(st.q||"")}">
      <div class="acc-pop-grid">${list.map(x=>{const n=PLATFORMS.filter(p=>basePlatform(p.name)===x.name).length;const hw=connHow(x.name);return `<button type="button" class="acc-pick" data-pick-platform="${esc(x.name)}">${platChip(x.name)}<span><b>${esc(x.name)}</b><small>${n?plural(n,"account","accounts"):"none yet"}</small></span><em class="acc-badge ${hw.kind}">${hw.badge}</em></button>`;}).join("")||'<div class="empty">No platform matches that name.</div>'}</div></div>`;
  }else if(st.mode==="add"){
    const pl=st.platform,mine=PLATFORMS.map((p,i)=>({p,i,r:accRow(p,i)})).filter(x=>x.r.plat===pl);
    h=head(`<span class="acc-pop-id">${platChip(pl)}<span><b id="acc-pop-title">${accLive()&&connHow(pl).kind!=="manual"?"Connect":"Add"} ${esc(pl)}</b><small>Pick an account below or add a new handle</small></span></span>`,true)+
      `<div class="acc-pop-b">${accLive()&&connHow(pl).kind!=="manual"?howCard(pl):""}${mine.length?'<div class="acc-pop-list">'+mine.map(({p,i,r})=>{r.st=accSt(r);if(r.st==="demo")r.st="disconnected";const [cls,txt]=ST_UI[r.st]||ST_UI.disconnected;return `<div class="acc-pop-row"><span class="acc-t"><b>${esc(p.name)}</b><span>${r.ph?"Add the real handle":esc(p.user)}</span></span>${stDot(cls,txt)}<button type="button" class="ghost small${r.st==="connected"||r.st==="marked"?"":" go"}" data-act="openAccountPop" data-ev="click" data-args='[${i}]'>${r.st==="connected"||r.st==="marked"?"Manage":r.ph?"Add handle":"Open"}</button></div>`;}).join("")+"</div>":""}
      <label class="flabel" for="pop-handle">${mine.length?"Or add a new handle":"Account handle"}</label>
      <div class="acc-pop-new"><input id="pop-handle" autocomplete="off" spellcheck="false" placeholder="@brand" aria-label="New account handle"><button type="button" class="btn" data-act="popAddConnect" data-ev="click" data-args='["${escArg(pl)}"]'>${accLive()&&connHow(pl).kind!=="manual"?"Add and connect":"Add account"}</button></div><p class="field-error" id="pop-error" role="alert"></p>
      ${accLive()&&connHow(pl).kind!=="manual"?"":nowCard(pl)}</div>`;
  }
  d.innerHTML=h;
  if(fresh){const b=d.querySelector(".acc-pop-b");if(b)b.classList.add("fresh");}
}
function showAccPop(state){accPopState=state;const d=accPopEl();paintAccPop();if(!d.open)d.showModal();
  const f=d.querySelector("#pop-q,#pop-handle,#acc-edit-user,.acc-pop-a .btn,.acc-pop-a button");if(f)f.focus({preventScroll:true});}
function openAccountPop(i){showAccPop({mode:"account",i:+i,platform:"",q:""});}
function openConnectPop(){showAccPop({mode:"pick",i:-1,platform:"",q:""});}
function closeAccPop(){const d=document.getElementById("acc-pop");if(d&&d.open)d.close();}
function popConnect(i){const p=PLATFORMS[+i];if(!p)return;
  if(isPlaceholderHandle(p.user))return showAccPop({mode:"edit",i:+i,platform:"",q:""});
  if(!accLive()||connHow(basePlatform(p.name)).kind==="manual")return popMark(i,true);
  closeAccPop();return connectPlatform(basePlatform(p.name),p.user,null);}
function popDisconnect(i){const p=PLATFORMS[+i];if(!p)return;closeAccPop();return disconnectPlatform(basePlatform(p.name),p.user,null);}
async function popAddConnect(platform){
  const inp=document.getElementById("pop-handle"),handle=(inp&&inp.value||"").trim();
  const say=t=>{const e=document.getElementById("pop-error");if(e)e.textContent=t;inp?.focus();};
  if(!handle)return say("Enter the account handle first.");
  const sel=document.getElementById("acc-add-platform");sel.value=platform;sel.dispatchEvent(new Event("change",{bubbles:true}));document.getElementById("acc-add-handles").value=handle;
  document.getElementById("acc-add-submit").click();
  const p=PLATFORMS.find(x=>basePlatform(x.name)===platform&&normHandle(x.user)===normHandle(handle));
  if(!p)return say(document.getElementById("toast").textContent); /* the add step says why, but its message is behind this pop-up */
  if(!accLive()||connHow(platform).kind==="manual")return openAccountPop(PLATFORMS.indexOf(p)); /* the next steps are on its own card */
  closeAccPop();return connectPlatform(platform,p.user,null);
}
let connections=[],myRole="",workspaceId=null,teamMembers=[],workspaces=[],auditLog=[];
let loadSeq={connections:0,team:0,queue:0,merge:0}; /* Cycle 12 (338): purana jawab naye ko nahi dabata */
// Cycle 11 (321): record mein code nahi, saaf Roman Urdu likha ata hai
const AUDIT_LABEL={"workspace.created":"Online team created","workspace.renamed":"Online team renamed","team.left":"Member left the team", /* Cycle 33 (823) */"team.invited":"Invite sent","team.joined":"Team joined","team.role_changed":"Role changed","team.removed":"Member removed","connection.started":"Connection started","connection.connected":"Account connected","connection.disconnected":"Account disconnected","connection.expired":"Token expired","connection.reconnect_needed":"Reconnect needed","connection.refreshed":"Token refreshed","connection.refresh_failed":"Token refresh failed","connection.unverified":"Connection not confirmed","post.approved":"Post approved","post.shared":"Share link created","post.share_approve":"Client approved","post.share_changes":"Client requested changes","post.share_comment":"Client commented"};
/* Cycle 13 (358): '@handle' aur 'handle' aik hi account hai */
const normHandle=h=>String(h||"").trim().replace(/^@+/,"").normalize("NFC").toLowerCase(); /* Cycle 25 (663) */ /* Cycle 21 (558) */
const connFor=(platform,handle)=>connections.find(c=>c.platform===platform&&normHandle(c.handle)===normHandle(handle));
/* The one way from Accounts to the Connect page. */
document.querySelector("#s-accounts > .sub")?.insertAdjacentHTML("afterend",'<div class="row mb4"><button type="button" class="ghost small" id="acc-to-connect" data-act="openSection" data-ev="click" data-args=\'["connect"]\'>Connections and setup</button></div>');
function connectRows(){
  const rows=PLATFORMS.map(p=>({platform:basePlatform(p.name),handle:p.user,label:p.name}));
  connections.forEach(c=>{
    if(!rows.some(r=>r.platform===c.platform&&normHandle(r.handle)===normHandle(c.handle)))
      rows.push({platform:c.platform,handle:c.handle,label:c.platform});
  });
  return rows;
}
/* Every account is in exactly one of these four states. A mark is only a note on this device, never a connection. */
const CONN_LABEL={connected:"Connected",reconnect_needed:"Needs reconnecting",marked:"Marked as used",disconnected:"Not connected"};
const connManual=name=>connHow(name).kind==="manual";
function connState(row){
  const c=backend.token?connFor(row.platform,row.handle):null;
  if(c&&(c.status==="connected"||c.status==="reconnect_needed"))return c.status;
  return isConnectedAccount(row.platform,row.handle)&&(!backend.token||connManual(row.platform))?"marked":"disconnected";
}
function connStatus(row){const st=connState(row);return st==="marked"?"connected":st;}
/* What the server offers for each platform and what is still missing there. */
let connOptions=null,connNotice=null,connPop=null;
const connOpts=()=>backend.token&&connOptions&&String(connOptions.ws)===String(workspaceId)?connOptions:null;
const connOpt=name=>{const o=connOpts();return o?o.platforms[name]||null:null;};
async function loadConnOptions(){
  if(!backend.token)return null;
  if(!workspaceId)await loadWorkspaces();
  const ws=workspaceId;
  const d=await beFetch("/api/connections/options"+(ws?"?workspace_id="+ws:""),{quietRead:true});
  if(ws!==workspaceId||!d.platforms)return null;
  return connOptions={ws:d.workspace_id,platforms:d.platforms,can:d.can_connect===true,role:String(d.role||"")};
}
/* One line per row that says what the button needs, before it is pressed. */
function connNext(row,st){
  const c=connFor(row.platform,row.handle),o=connOpts(),opt=connOpt(row.platform),name=row.platform;
  if(st==="connected")return {sub:[c&&c.publishing_queue?"Posts go out on their own":"You publish its posts by hand",c&&c.expiry_state==="expiring_soon"&&!c.refresh_supported?"login ends "+String(c.token_expires_at).slice(0,10):""].filter(Boolean).join(" · ")};
  if(st==="reconnect_needed")return {btn:o&&!o.can?"Ask an admin":"Reconnect",sub:"The login ended. Approve it again."};
  if(connManual(name)||(opt&&opt.kind==="manual"))return st==="marked"?{sub:"You publish here by hand"}:{btn:"Mark as used",sub:"No app may post here. You publish by hand."};
  if(!backend.token)return {btn:"Connect",sub:st==="marked"?"Log in to your server to connect it for real":"Needs your server login"};
  if(o&&!o.can)return {btn:"Ask an admin",sub:"An owner or admin connects accounts"};
  if(!opt)return {btn:"Connect",sub:""};
  if(opt.kind==="whatsapp")return {btn:"Set up",sub:"Set up on the WhatsApp page"};
  if(opt.kind==="direct")return {btn:"Connect",sub:"Needs: "+connHow(name).need[0]};
  return opt.configured?{btn:"Connect",sub:"Ready. You approve it on "+name+"."}:{btn:"Set up",sub:"Needs an app from "+opt.setup.consoleName+" first"};
}
function renderConnect(){
  document.getElementById("conn-login").hidden=!!backend.token;
  const allRows=connectRows();
  const done=allRows.filter(r=>connState(r)==="connected").length;
  const need=allRows.filter(r=>connState(r)==="reconnect_needed").length;
  const marked=allRows.filter(r=>connState(r)==="marked").length;
  document.getElementById("connect-summary").textContent=
    (backend.token?"Backend confirmed. ":"")+
    done+" / "+allRows.length+" connected."+(need?" "+need+" to reconnect.":"")+(marked?" "+marked+" marked as used.":"")+(connections.some(c=>c.expiry_state==="expiring_soon")?" Some tokens expire soon.":"")
    +(window._lastPublish?" Last published: "+window._lastPublish+".":"");
  const q=searchFold((document.getElementById("conn-search")?.value||"").trim()); /* Cycle 26 (682) */
  const pick=document.getElementById("conn-filter"),f=pick?.value||"";
  if(pick&&!pick.querySelector('[value="marked"]')){pick.innerHTML='<option value="">All platforms</option>'+Object.entries(CONN_LABEL).map(([v,t])=>`<option value="${v}">${t}</option>`).join("");pick.value=f;}
  const rank={connected:0,reconnect_needed:1,marked:2,disconnected:3};
  const rows=allRows
    .filter(r=>{const c=connFor(r.platform,r.handle);const info=PLATFORM_DEFS.find(x=>x.name===r.platform)||{};const st=connState(r);
      return (!q||searchFold([r.platform,r.handle,r.label,CONN_LABEL[st],c?c.provider:"",info.hint||"",info.mcp||""].join(" ")) /* Cycle 32 (811) */.includes(q) /* Cycle 26 (682) */) /* Cycle 18 (492) */
      &&(!f||st===f);})
    .slice().sort((a,b)=>rank[connState(a)]-rank[connState(b)]||a.platform.localeCompare(b.platform)||a.handle.localeCompare(b.handle));
  const cc=document.getElementById("conn-count");if(cc)cc.textContent=rows.length===allRows.length?allRows.length+" listed":rows.length+" of "+allRows.length+" shown";
  const groupLabel={connected:"Connected",reconnect_needed:"Needs reconnecting",marked:"Marked as used",disconnected:"Not connected"};
  const sec=document.getElementById("s-connect");
  if(sec&&!document.getElementById("conn-dash")){const d=document.createElement("div");d.id="conn-dash";d.className="conn-dash";const p=sec.querySelector(".panel.mb6");p.before(d);p.classList.add("conn-links");}
  if(sec&&!document.getElementById("conn-result")){const n=document.createElement("div");n.id="conn-result";n.setAttribute("role","status");document.getElementById("conn-dash").before(n);}
  paintConnNotice();
  {const tot=allRows.length,rec=need,off=tot-done-need,pct=tot?Math.round(done/tot*100):0;
   const dd=document.getElementById("conn-dash");
   if(dd)dd.innerHTML='<div class="ad-kpis">'+[["Connected",done,"of "+tot+" accounts"],["Need reconnecting",rec,rec?"approve them again":"nothing to renew"],["Not connected",off,marked?marked+" marked as used":off?"pick one and press its button":"all done"]].map(([l,v,t])=>`<div class="ad-kpi"><span class="ad-kl">${l}</span><b class="ad-kv">${v}</b><span class="ad-delta flat">${t}</span></div>`).join("")+`<div class="ad-kpi conn-prog"><span class="ad-kl">Progress</span><b class="ad-kv">${pct}%</b><i class="conn-bar" aria-hidden="true"><i data-dyn="width:${pct}%"></i></i></div></div>`;}
  const counts={};rows.forEach(r=>{const k=connState(r);counts[k]=(counts[k]||0)+1;});
  const mayRemove=!backend.token||!connOpts()||connOpts().can;
  let lastGroup=null;
  document.getElementById("connect-list").innerHTML=rows.length?rows.map(r=>{
    const st=connState(r),c=connFor(r.platform,r.handle),next=connNext(r,st);
    const args=`data-ev="click" data-args='["${escArg(r.platform)}","${escArg(r.handle)}","$this"]'`,who=esc(r.platform+" "+r.handle);
    const acts=(next.btn?`<button type="button" class="${st==="reconnect_needed"?"btn small":"ghost small go"}" data-act="connectPlatform" ${args} aria-label="${esc(next.btn)}: ${who}">${esc(next.btn)}</button>`:"")
      +(st==="disconnected"||(st!=="marked"&&!mayRemove)?"":`<button type="button" class="ghost small danger" data-act="disconnectPlatform" ${args} aria-label="${st==="marked"?"Remove mark":"Disconnect"}: ${who}">${st==="marked"?"Remove mark":"Disconnect"}</button>`);
    const head=st!==lastGroup?`<div class="conn-group">${groupLabel[st]}<span>${counts[st]||0}</span></div>`:"";lastGroup=st;
    const sub=[next.sub,c&&c.connected_at?"since "+localDate(new Date(String(c.connected_at).replace(" ","T").replace(/Z?$/,"Z"))):""].filter(Boolean).map(esc).join(" · ");
    return head+`<div class="acc-row conn-row">
   <div class="acc-id">${platChip(r.platform)}<div class="acc-t"><b>${esc(r.label)}</b><span>${isPlaceholderHandle(r.handle)?"Handle not added yet":esc(r.handle)}</span></div></div>
   <div class="acc-st">${stDot((ST_UI[st]||ST_UI.disconnected)[0],CONN_LABEL[st])}</div><div class="acc-note acc-sub">${sub}</div>
   <div class="acts">${acts}</div></div>`;}).join("")
    :'<div class="empty"><b>No accounts found.</b> Check the name or set the filter to All platforms.</div>';
  renderNavCounts();renderBestTimes();renderAccounts(); /* the Accounts list shows the same connection state */
}
async function loadConnections(){
  const seq=++loadSeq.connections;
  if(!backend.token){connections=[];connOptions=null;renderConnect();renderAccountSelect();return;}
  document.getElementById("connect-list").innerHTML=skeletonRows();
  try{
    if(!workspaceId)await loadWorkspaces();
    if(seq!==loadSeq.connections)return;
    const askedWs=workspaceId;
    const [d]=await Promise.all([beFetch("/api/connections"+(askedWs?"?workspace_id="+askedWs:"")),loadConnOptions().catch(()=>null)]);
    /* Cycle 13 (356): jawab anay tak workspace badal gaya ho to
       purana jawab naye workspace par nahi lagta */
    if(seq!==loadSeq.connections||workspaceId!==askedWs)return;
    /* A removed or unfinished connection is the same as none. */
    connections=(d.connections||[]).filter(c=>c.status==="connected"||c.status==="reconnect_needed");myRole=d.role||myRole;workspaceId=d.workspace_id||workspaceId;
    /* The server knows this workspace's connections. Marks from another workspace must not stay; marks for by-hand platforms do. */
    const prevConn=connected;
    connected=Object.fromEntries(Object.entries(connected).filter(([k,v])=>v&&connManual(k.split("|")[0])));
    connections.forEach(c=>{connected[connKey(c.platform,c.handle)]=c.status==="connected";});
    if(!store.set("sm-connected",connected))connected=prevConn;
  }catch(e){if(seq!==loadSeq.connections)return;renderConnect();
    document.getElementById("connect-list").innerHTML=errorRow("Connections could not be loaded.",e.message,"loadConnections");
    return;}
  renderConnect();renderAccountSelect();
}
function addAccountConnect(){openConnectPop();}

/* ---- The result of a connection, shown on the Connect page until it is closed ---- */
function paintConnNotice(){
  const el=document.getElementById("conn-result");if(!el)return;
  const n=connNotice;
  el.className=n?"ad-sample mb4":"";
  el.innerHTML=n?`<span><b>${esc(n.title)}</b> ${esc(n.text||"")}</span><span class="acc-pop-a">${n.btn?`<button type="button" class="btn small" data-act="connNoticeGo" data-ev="click">${esc(n.btn)}</button>`:""}<button type="button" class="ghost small" data-act="connNoticeClose" data-ev="click">Close</button></span>`:"";
}
function setConnNotice(n){connNotice=n;paintConnNotice();}
function connNoticeClose(){setConnNotice(null);document.getElementById("conn-search")?.focus({preventScroll:true});}
function connNoticeGo(){const go=connNotice&&connNotice.go;setConnNotice(null);if(go)go();}
const connHandleOk=h=>{const s=String(h||"").trim();return !!normHandle(s)&&charCount(s)<=120&&!/^(https?:|www\.)/i.test(s)&&!badHandleShape(s)&&!invisibleHandle(s);};
const connSaveAccounts=()=>store.set("sm-accounts-list",PLATFORMS.map(p=>({name:p.name,user:p.user,url:p.url||"",color:p.color||"#888"})));
/* Posts, messages, comments, numbers, outreach and account groups follow an account to its new handle.
   Returns a function that puts the old handle back, or null when this could not be saved (nothing is changed then). */
function renameAccountUses(plat,from,to){
  if(from===to)return ()=>{};
  const hit=h=>normHandle(h)===normHandle(from)&&!!normHandle(h),back=[],keys=new Set();
  const move=(key,rows,field)=>rows.forEach(x=>{const old=x[field];x[field]=to;keys.add(key);back.push(()=>{x[field]=old;});});
  move("sm-posts",posts.filter(p=>p.platform===plat&&hit(p.account)),"account");
  move("sm-inbox",inbox.filter(x=>x.platform===plat&&hit(x.account)),"account");
  /* a day that already has numbers under the new handle keeps its own row */
  const taken=new Set(stats.filter(x=>x.platform===plat&&x.account!==from&&normHandle(x.account)===normHandle(to)).map(x=>x.date));
  move("sm-stats",stats.filter(x=>x.platform===plat&&hit(x.account)&&!taken.has(x.date)),"account");
  if(!PLATFORMS.some(p=>basePlatform(p.name)!==plat&&hit(p.user)))move("sm-outreach",outreach.filter(o=>hit(o.from)),"from");
  const groups=store.get("sm-brands",null),draft=store.get("sm-composer-draft-v2",null),id=plat+"|"+from;
  if(Array.isArray(groups))groups.filter(g=>g&&Array.isArray(g.accounts)&&g.accounts.includes(id)).forEach(g=>{const old=g.accounts;g.accounts=old.map(a=>a===id?plat+"|"+to:a);keys.add("sm-brands");back.push(()=>{g.accounts=old;});});
  if(draft&&draft.platform===plat&&hit(draft.account))move("sm-composer-draft-v2",[draft],"account");
  const lists={"sm-posts":posts,"sm-inbox":inbox,"sm-stats":stats,"sm-outreach":outreach,"sm-brands":groups,"sm-composer-draft-v2":draft},save=()=>[...keys].every(k=>store.set(k,lists[k]));
  const undo=()=>{back.forEach(f=>f());save();};
  if(!save()){undo();return null;}
  try{if(hit(localStorage.getItem("sm-account-"+plat)))localStorage.setItem("sm-account-"+plat,to);}catch(e){}
  const pick=document.getElementById("p-account"),chosen=pick&&pick.selectedOptions[0]; /* the post being written stays on this account */
  if(chosen&&document.getElementById("p-platform").value===plat&&hit(chosen.value))chosen.value=to;
  analyticsPlatform=analyticsPlatform.split("\n").map(v=>v===id?plat+"|"+to:v).join("\n");
  return undo;
}
/* Puts the approved name on a listed account, so posts planned for it match the connection. */
function connUseName(i,handle){
  const p=PLATFORMS[i];if(!p||!connHandleOk(handle))return false;
  const plat=basePlatform(p.name);
  if(PLATFORMS.some((x,j)=>j!==i&&basePlatform(x.name)===plat&&normHandle(x.user)===normHandle(handle)))return false;
  const old={user:p.user,url:p.url},back=renameAccountUses(plat,p.user,handle);if(!back)return false;
  p.user=handle;p.url=profileUrl({name:p.name,user:handle,url:""})||"";
  if(!connSaveAccounts()){Object.assign(p,old);back();return false;}
  renderConnect();refreshAccountDropdowns();return true;
}
const connPlaceholder=name=>PLATFORMS.findIndex(p=>basePlatform(p.name)===name&&isPlaceholderHandle(p.user));
/* A typed handle has to be in the list, or the mark would be saved but never shown. */
function connListAccount(name,handle){
  if(PLATFORMS.some(p=>basePlatform(p.name)===name&&normHandle(p.user)===normHandle(handle)))return true;
  const i=connPlaceholder(name);if(i>=0)return connUseName(i,handle);
  if(PLATFORMS.length>=100){toast("The list is full at 100 accounts. Delete one first");return false;}
  const def=PLATFORM_DEFS.find(d=>d.name===name),acc={name:name+" — "+handle.replace(/^@+/,""),user:handle,url:"",color:def?def.color:"#888"};
  acc.url=profileUrl(acc)||"";PLATFORMS.push(acc);
  if(connSaveAccounts()){refreshAccountDropdowns();return true;}
  PLATFORMS.pop();return false;
}
const connHowPosts=(c,many)=>c&&c.publishing_queue?"Scheduled posts for "+(many?"them":"it")+" go out on their own.":"You still publish "+(many?"their":"its")+" posts by hand from the queue.";

/* ---- Coming back from the platform's own approval screen ---- */
const CONN_ERRORS={
  OAUTH_ACCESS_DENIED:n=>["Not connected.","Access was not approved on "+n+", so nothing was saved."],
  OAUTH_PROVIDER_REFUSED:n=>["Not connected.",n+" refused the request. Usually the permissions or the review of the app are not finished there."],
  STATE_EXPIRED:()=>["Not connected.","The approval took longer than 15 minutes. Start again."],
  STATE_REPLAYED:()=>["This approval was already used.","The list below shows what is saved."],
  TOKEN_EXCHANGE_FAILED:n=>["Not connected.",n+" did not accept the app ID, the secret or the return address. Check them in the setup."],
  TOKEN_EXCHANGE_NETWORK_ERROR:n=>["Not connected.","Your server could not reach "+n+". Try again in a minute."],
  OAUTH_APP_NOT_CONFIGURED:n=>["Not connected.","The app ID and secret for "+n+" are missing."],
  ACCOUNT_MISMATCH:n=>["Not reconnected.","You approved a different "+n+" account. Switch to the right account on "+n+", then try again."],
  NO_ACCOUNTS_FOUND:n=>["Not connected.","This login has no "+n+" account it can manage. Log in to "+n+" with the right account, then try again."],
  ACCOUNT_NOT_IDENTIFIED:n=>["Not connected.",n+" did not say which account was approved. Try again."],
  CONNECTION_FORBIDDEN:()=>["Not connected.","You are no longer an owner or admin of this workspace."],
  INSTAGRAM_LINKED_ACCOUNT_REQUIRED:()=>["Not connected.","No Business or Creator Instagram account linked to a Facebook Page was found. Link it in Instagram, then try again."],
  INSTAGRAM_LINKED_PERMISSIONS_REQUIRED:()=>["Not connected.","Some permissions were switched off on the approval screen. Leave them on and try again."],
  IG_LOGIN_GRANT_REQUIRED:()=>["Not connected.","Some permissions were switched off on the approval screen. Leave them on and try again."]};
const CONN_NAMES={facebook:"Facebook Page",instagram:"Instagram","instagram-standalone":"Instagram Standalone",x:"X (Twitter)",youtube:"YouTube",gbp:"Google Business Profile",linkedin:"LinkedIn Profile","linkedin-page":"LinkedIn Page",tiktok:"TikTok","tiktok-business":"TikTok Business",mewe:"MeWe",vk:"VK"};
const connNameOf=id=>CONN_NAMES[id]||(PLATFORM_DEFS.find(x=>x.name.toLowerCase()===id)||{}).name||"";
function applyConnectHash(){
  const h=location.hash||"";
  if(!h.startsWith("#connect?"))return false;
  const q=new URLSearchParams(h.slice(9)),get=k=>q.get(k)||"";
  history.replaceState(null,"","#connect");
  openSection("connect");
  void connReturned({provider:get("connected")||get("provider"),ok:!!get("connected"),id:get("connection"),token:get("selection_token"),error:get("connect_error")});
  return true;
}
async function connReturned(r){
  let asked=store.get("sm-connect-return",{});try{localStorage.removeItem("sm-connect-return")}catch(e){}
  if(!asked||typeof asked!=="object"||(r.provider&&asked.provider!==r.provider))asked={};
  const name=connNameOf(r.provider)||connNameOf(String(asked.provider||""))||"the platform",handle=String(asked.handle||"");
  const again=()=>connectPlatform(name,handle,null),known=PLATFORM_DEFS.some(x=>x.name===name);
  if(!backend.token){setConnNotice({title:"Log in to see the result.",text:"Your server login ended while you were away.",btn:"Log in",go:()=>openSettings(true)});return;}
  if(!r.ok){
    const [title,text]=(Object.hasOwn(CONN_ERRORS,r.error)?CONN_ERRORS[r.error]:n=>["Not connected.",(known?n:"The platform")+" did not finish the connection, so nothing was saved."])(name);
    setConnNotice({title,text,...(known&&r.error!=="STATE_REPLAYED"?{btn:"Try again",go:again}:{})});
    await loadConnections();return;
  }
  setConnNotice({title:"Checking the connection.",text:"Reading the saved accounts from your server."});
  await loadConnections();
  if(r.token){setConnNotice({title:"One step left.",text:"Choose which "+name+" accounts to connect.",...(known?{btn:"Try again",go:again}:{})});
    connPop={name,handle,step:"pick",provider:r.provider,token:r.token,one:!!asked.id};showConnPop();return connLoadPages();}
  connSaved(connections.filter(c=>String(c.id)===r.id&&c.status==="connected"),name,handle,again);
}
/* Says what is really saved, and offers the real name when the list has another one. */
function connSaved(saved,name,handle,again){
  if(!saved.length){setConnNotice({title:"No new connection was found.",text:"The list below shows what is saved on your server.",btn:"Try again",go:again});return;}
  const c=saved[0],listed=PLATFORMS.some(p=>basePlatform(p.name)===c.platform&&normHandle(p.user)===normHandle(c.handle));
  if(!listed&&(!handle||isPlaceholderHandle(handle))){const i=connPlaceholder(c.platform);if(i>=0)connUseName(i,c.handle);}
  const i=handle?PLATFORMS.findIndex(p=>basePlatform(p.name)===c.platform&&normHandle(p.user)===normHandle(handle)):-1;
  const other=saved.length===1&&!listed&&i>=0&&normHandle(handle)!==normHandle(c.handle)&&!connFor(c.platform,handle)&&connHandleOk(c.handle);
  setConnNotice({title:saved.map(x=>x.handle).join(", ")+(saved.length===1?" is":" are")+" connected to "+c.platform+".",
    text:connHowPosts(c,saved.length>1)+(other?" Your list calls this account "+handle+".":""),
    ...(other?{btn:"Rename it to "+c.handle,go:()=>{if(connUseName(i,c.handle))toast("Account renamed to "+c.handle);}}:{})});
}

/* ---- The connect window: says what is needed, then does it ---- */
function connPopEl(){
  let d=document.getElementById("conn-pop");
  if(!d){d=document.createElement("dialog");d.id="conn-pop";d.className="acc-pop";d.setAttribute("aria-labelledby","conn-pop-title");document.body.appendChild(d);
    /* A click beside the window closes it, unless something was typed. */
    d.addEventListener("click",e=>{if(e.target===d&&![...d.querySelectorAll("input:not([readonly])")].some(x=>x.type!=="checkbox"&&x.value!==x.defaultValue))d.close();});
    d.addEventListener("submit",e=>{e.preventDefault();void connSubmit();});
    d.addEventListener("close",()=>{if(!d.open){d.innerHTML="";connPop=null;}});} /* "close" comes late: the window may be open again */
  return d;
}
function closeConnPop(){const d=document.getElementById("conn-pop");if(d&&d.open)d.close();}
function showConnPop(){const d=connPopEl();paintConnPop();if(!d.open)d.showModal();connFocus();}
function connFocus(){const f=document.querySelector("#conn-pop .acc-pop-b input:not([readonly]):not([type=checkbox]),#conn-pop .acc-pop-a .btn,#conn-pop .acc-pop-x");if(f)f.focus({preventScroll:true});}
const connField=(id,label,attrs,value,help)=>`<div><label class="flabel" for="${id}">${esc(label)}</label><input id="${id}" autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(value||"")}" ${attrs}>${help?`<p class="sub">${esc(help)}</p>`:""}</div>`;
const connSteps=list=>`<ol class="acc-how-s">${list.map(t=>"<li><span>"+esc(t)+"</span></li>").join("")}</ol>`;
function connKeyFields(fields){
  const one=f=>{const id="cf-"+f.key,label=f.label;
    if(f.type==="checkbox")return `<label class="checkline"><input type="checkbox" id="${esc(id)}" ${f.default?"checked":""}> ${esc(label)}</label>`;
    if(f.type==="select")return `<div><label class="flabel" for="${esc(id)}">${esc(label)}</label><select id="${esc(id)}">${(f.options||[]).map(o=>`<option${o===f.default?" selected":""}>${esc(o)}</option>`).join("")}</select></div>`;
    return connField(esc(id),label,`type="${f.type==="password"?"password":f.type==="url"?"url":"text"}" ${f.type==="number"?'inputmode="numeric"':""} placeholder="${esc(f.placeholder||"")}" ${f.required?"required aria-required=\"true\"":""}`,"");};
  const more=fields.filter(f=>!f.required);
  return fields.filter(f=>f.required).map(one).join("")+(more.length?`<details><summary>More options</summary><div class="acc-pop-b">${more.map(one).join("")}</div></details>`:"");
}
function connBody(st){
  const name=st.name,n=esc(name),how=connHow(name),opt=connOpt(name),handle=isPlaceholderHandle(st.handle)?"":st.handle;
  const btn=(txt,extra)=>`<button type="submit" class="btn" id="conn-pop-ok">${esc(txt)}</button>${extra||""}`;
  const side=(txt,act)=>`<button type="button" class="ghost" data-act="${act}" data-ev="click">${esc(txt)}</button>`;
  const handleIn=connField("cf-handle","Account handle",'type="text" placeholder="@brand" maxlength="160"'+(st.conn?" readonly":""),handle);
  if(st.step==="wait")return ["Connect "+n,'<p class="sub" role="status">Asking your server what is needed.</p>',""];
  if(st.step==="error")return ["Connect "+n,'<p>Your server did not answer. Check that it is running and up to date, then try again.</p>',btn("Try again")];
  if(st.step==="login")return ["Connect "+n,`<p>Accounts are connected by your OmniSocial server, so log in to it first. After that, press Connect again.</p>
    <p class="sub">Without a server you can only mark the account on this device. A mark is a note for you: nothing is checked and no post is sent.</p>${handleIn}`,
    `<button type="button" class="btn" data-act="connGoLogin" data-ev="click">Log in</button><button type="submit" class="ghost" id="conn-pop-ok">Mark as used</button>`];
  if(st.step==="mark")return ["Mark "+n,`<p>${esc(how.note||name+" does not let apps publish for you.")}</p>${connSteps(["Plan and schedule the post in OmniSocial as usual.","When it is due, copy it and publish it in "+name+" yourself.","Mark the account here so it shows up in your lists. The mark stays on this device."])}${handleIn}`,btn("Mark as used")];
  if(st.step==="whatsapp")return ["Connect "+n,"<p>WhatsApp has its own page, with a QR code or the official Meta API.</p>",'<button type="button" class="btn" data-act="connGoWhatsApp" data-ev="click">Open WhatsApp</button>'];
  if(st.step==="ask")return ["Connect "+n,`<p>Only an owner or admin of this workspace can connect accounts. You are ${esc(({editor:"an editor",viewer:"a viewer"})[connOpts()?.role]||"a member")}.</p><p class="sub">Send them a short message with what to do.</p>`,side("Copy the message","connCopyAsk")];
  if(st.step==="key")return [(st.conn?"Reconnect ":"Connect ")+n,`${CONNECT_KEY_HELP[name]?`<p>${esc(CONNECT_KEY_HELP[name][1])}</p>`:""}${handleIn}${connKeyFields(opt.fields||[])}
    <p class="sub">Your server asks ${n} if this works and saves it encrypted. It is never shown again. Scheduled posts then go out on their own.</p>`,btn("Check and connect")];
  if(st.step==="setup"){const s=opt.setup;return ["Set up "+n,`<p>Before anyone can log in with ${n}, the owner of this workspace needs an app at ${esc(s.consoleName)}. This is done once.</p>
    ${s.account?`<p class="sub">You also need: ${esc(s.account)}</p>`:""}
    ${opt.needs_public_https?`<p role="note"><b>Your server is not on a public https address yet.</b> ${esc(s.consoleName)} may refuse the return address below. If it does, put the server on a public https address and open this window again.</p>`:""}
    <p><a class="ghost" href="${esc(safeUrl(s.consoleUrl)||"")}" target="_blank" rel="noopener noreferrer">Open ${esc(s.consoleName)}</a></p>
    ${connSteps(s.steps)}
    <div><label class="flabel" for="cf-return">Return address</label><div class="acc-pop-new"><input id="cf-return" readonly value="${esc(opt.redirect_uri)}">${side("Copy","connCopyReturn")}</div></div>
    <p class="sub">${esc(s.review)}</p>
    ${connField("cf-id",s.idLabel,'type="text" required aria-required="true"',"")}${connField("cf-secret",s.secretLabel,'type="password" required aria-required="true"',"")}
    <p class="sub">The secret is saved encrypted on your server and never shown again.</p>`,btn("Save and continue",side("Copy these steps","connCopySteps")+(opt.source==="workspace"?side("Remove the saved app","connRemoveApp"):""))];}
  if(st.step==="go"){const s=opt.setup,have=connections.filter(c=>c.platform===name&&c.status==="connected").map(c=>c.handle);
    return [(st.conn?"Reconnect ":"Connect ")+n,`${connSteps(["You go to "+name+" and log in there. Your password never enters OmniSocial.",st.conn?"Approve access for "+st.handle+", the same account as before.":"Approve access for the account you want to add.","You come back to this page and see the result."])}
    ${s.account?`<p class="sub">You need: ${esc(s.account)}</p>`:""}
    ${have.length&&!st.conn?`<p>Already connected: ${esc(have.join(", "))}. To add another account, first switch to it on ${n}.</p>`:""}
    <p class="sub">${esc(s.review)}</p><p class="sub">This login is used for numbers and replies where ${n} allows them. You still publish posts for it by hand from the queue.</p>`,
    btn("Continue to "+name,side(opt.source==="workspace"?"Change app ID or secret":"Use another app","connEditApp"))];}
  if(st.step==="pick")return ["Choose "+n+" accounts",st.pages?`<p class="sub">Your login can manage these. ${st.one?"Choose the one to reconnect.":"Choose one or more."}</p><div class="acc-pop-list">${st.pages.map((p,i)=>`<label class="acc-pop-row"><span class="acc-t"><b>${esc(p.name||p.handle)}</b><span>${esc([p.handle!==p.name?p.handle:"",p.page_name?"Page: "+p.page_name:""].filter(Boolean).join(" · "))}</span></span><input type="${st.one?"radio":"checkbox"}" name="cf-page" value="${i}"${st.pages.length===1?" checked":""}></label>`).join("")}</div>`
    :`<p class="sub" role="status">${st.failed?"":"Loading the accounts."}</p>`,st.pages?btn("Connect"):st.failed?btn("Start again"):""];
  return ["Connect "+n,"",""];
}
function paintConnPop(){
  const st=connPop;if(!st)return;
  const d=connPopEl(),[title,body,acts]=connBody(st),handle=isPlaceholderHandle(st.handle)?"":st.handle;
  d.innerHTML=`<form novalidate><header class="acc-pop-h"><span class="acc-pop-id">${platChip(st.name)}<span><b id="conn-pop-title">${title}</b>${handle?`<small>${esc(handle)}</small>`:""}</span></span><button type="button" class="acc-pop-x" data-act="closeConnPop" data-ev="click" aria-label="Close">&times;</button></header>
    <div class="acc-pop-b">${body}<p class="field-error" id="conn-pop-err" role="alert" hidden></p><div class="acc-pop-a">${acts}</div></div></form>`;
  connErr(st.err);
}
function connErr(msg){const el=document.getElementById("conn-pop-err");if(!el)return;el.textContent=msg||"";el.hidden=!msg;if(connPop)connPop.err=msg||"";}
function connStep(st,step){if(connPop!==st)return;st.step=step;st.err="";paintConnPop();connFocus();}
const connFirstStep=name=>{const o=connOpts(),opt=connOpt(name);
  return !o||!opt?"error":opt.kind==="manual"?"mark":!o.can?"ask":opt.kind==="whatsapp"?"whatsapp":opt.kind==="direct"?"key":opt.configured?"go":"setup";};
async function connectPlatform(name,presetHandle,btn){
  if(!PLATFORM_DEFS.some(x=>x.name===name))return;
  const handle=String(presetHandle||""),c=backend.token?connFor(name,handle):null;
  const st=connPop={name,handle,conn:c&&c.status==="reconnect_needed"?c:null,step:connManual(name)?"mark":backend.token?"wait":"login",err:""};
  showConnPop();
  if(st.step==="wait"){await loadConnOptions().catch(()=>null);connStep(st,connFirstStep(name));}
}
/* Reads and checks the handle field with the same rules as everywhere else in the app. */
function connHandle(){
  const handle=normHandle40((document.getElementById("cf-handle")?.value||"").trim()); /* Cycle 40 (957) */
  const bad=!handle?"Enter a handle. The account cannot be identified without one."
    :charCount(handle)>120 /* Cycle 18 (490) */?"Keep the handle within 120 characters."
    :!connHandleOk(handle)||linkLikeAccount(handle)?"Enter only the username, not a full link or unusual characters. E.g. @pixel_2tech":"";
  if(bad){connErr(bad);document.getElementById("cf-handle")?.focus();return "";}
  return handle;
}
async function connSubmit(){
  const st=connPop,ok=document.getElementById("conn-pop-ok");if(!st||st.busy)return;
  connErr("");
  const run={login:connMark,mark:connMark,key:connSaveKey,setup:connSaveApp,go:connGo,pick:connSavePages,
    error:async()=>{connStep(st,"wait");await loadConnOptions().catch(()=>null);connStep(st,connFirstStep(st.name));}}[st.step];
  if(!run)return;
  st.busy=true;if(ok){ok.disabled=true;ok.setAttribute("aria-busy","true");}
  try{await run(st);}
  catch(e){if(connPop===st)connErr(connSay(e,st.name));if(backend.token)syncIdle();}
  finally{st.busy=false;const b=document.getElementById("conn-pop-ok");if(b){b.disabled=false;b.removeAttribute("aria-busy");}}
}
function connSay(e,name){
  const code=e&&e.code,msg=String(e&&e.message||"");
  if(e&&e.status===403)return "You need to be an owner or admin of this workspace to do this.";
  if(code==="auth_error")return name+" did not accept this. Check that it is complete, still valid and belongs to this account.";
  if(code==="ssrf_blocked")return "Your server cannot use this address. Enter the public web address of the site.";
  if(code==="invalid_response")return "The address answered, but not like "+name+". Check the address and the key.";
  if(code==="upstream_error")return /HTTP 40[04]/.test(msg)?name+" does not know this. Check every field and try again.":name+" could not be reached or had a problem. Nothing was saved. Try again in a minute.";
  if(Object.hasOwn(CONN_ERRORS,code||""))return CONN_ERRORS[code](name).join(" ");
  if(/SELECTION|STATE_EXPIRED/.test(code||"")||(e&&e.status===410))return "This choice is no longer valid. Close this window and press Connect again.";
  return msg||"That did not work. Try again.";
}
function connMark(st){
  const handle=connHandle();if(!handle)return;
  if(!connListAccount(st.name,handle)){connErr("This could not be saved in this browser. Nothing changed.");return;}
  const key=connKey(st.name,handle),prev=connected[key];connected[key]=true;
  if(!store.set("sm-connected",connected)){connected[key]=prev;renderConnect();connErr("This could not be saved in this browser. Nothing changed.");return;}
  closeConnPop();renderConnect();renderAccountSelect();toast(handle+" is marked as used");
}
async function connSaveKey(st){
  const handle=connHandle();if(!handle)return;
  const opt=connOpt(st.name),config={};
  for(const f of opt.fields||[]){
    const el=document.getElementById("cf-"+f.key);if(!el)continue;
    if(f.type==="checkbox"){config[f.key]=el.checked;continue;}
    const v=el.value.trim();
    if(!v&&f.required){connErr("Fill in "+f.label+".");el.focus();return;}
    if(v)config[f.key]=v;
  }
  await beFetch("/api/connections/direct",{method:"POST",body:JSON.stringify({platform:st.name,handle,config,check:true,workspace_id:workspaceId||undefined})});
  const wasBlank=!st.handle||isPlaceholderHandle(st.handle);
  if(connPop===st)closeConnPop();
  await loadConnections();
  connSaved(connections.filter(c=>c.platform===st.name&&normHandle(c.handle)===normHandle(handle)&&c.status==="connected"),st.name,wasBlank?"":st.handle,()=>connectPlatform(st.name,handle,null));
  toast(handle+" is connected to "+st.name);
}
async function connSaveApp(st){
  const id=document.getElementById("cf-id"),secret=document.getElementById("cf-secret"),opt=connOpt(st.name);
  if(!id.value.trim()){connErr("Enter the "+opt.setup.idLabel+".");id.focus();return;}
  if(!secret.value.trim()){connErr("Enter the "+opt.setup.secretLabel+".");secret.focus();return;}
  await beFetch("/api/oauth-apps/byok",{method:"POST",body:JSON.stringify({workspace_id:workspaceId||undefined,provider:opt.provider,client_id:id.value.trim(),client_secret:secret.value.trim(),redirect_uri:opt.custom_redirect?opt.redirect_uri:""})});
  secret.value="";
  await loadConnOptions();renderConnect();
  connStep(st,connFirstStep(st.name));
}
async function connGo(st){
  const opt=connOpt(st.name);
  const d=await beFetch("/api/oauth/connect/"+opt.provider+"/start",{method:"POST",body:JSON.stringify({workspace_id:workspaceId||undefined,return_url:location.origin+location.pathname+"#connect",...(st.conn&&st.conn.provider===opt.provider?{reconnect_connection_id:st.conn.id}:{})})});
  const url=safeUrl(d.authorization_url);
  if(!url)throw new Error("Your server did not send a valid address for "+st.name+".");
  /* What was asked, and the login, are handed to the page that opens on the way back. It takes both out of localStorage again. */
  if(!store.set("sm-connect-return",{provider:opt.provider,handle:isPlaceholderHandle(st.handle)?"":st.handle,id:st.conn?st.conn.id:null})||!store.set("sm-backend",backend))
    throw new Error("This browser is out of storage space, so the result could not be shown afterwards. Free some space and try again.");
  location.assign(url);
}
async function connLoadPages(){
  const st=connPop;if(!st)return;
  try{
    const d=await beFetch("/api/oauth/connect/"+st.provider+"/pages/preview",{method:"POST",body:JSON.stringify({workspace_id:workspaceId||undefined,selection_token:st.token})});
    if(connPop!==st)return;
    st.pages=Array.isArray(d.pages)?d.pages:[];connStep(st,"pick");
  }catch(e){if(connPop!==st)return;st.failed=true;connStep(st,"pick");connErr(connSay(e,st.name));syncIdle();}
}
async function connSavePages(st){
  if(st.failed){connPop=null;return connectPlatform(st.name,st.handle,null);}
  const ids=[...document.querySelectorAll('#conn-pop input[name="cf-page"]:checked')].map(x=>st.pages[+x.value].external_account_id);
  if(!ids.length){connErr("Choose at least one account.");return;}
  const d=await beFetch("/api/oauth/connect/"+st.provider+"/pages",{method:"POST",body:JSON.stringify({workspace_id:workspaceId||undefined,selection_token:st.token,selected_ids:ids})});
  const got=new Set((d.connections||[]).map(c=>String(c.id)));
  if(connPop===st)closeConnPop();
  await loadConnections();
  connSaved(connections.filter(c=>got.has(String(c.id))&&c.status==="connected"),st.name,st.handle,()=>connectPlatform(st.name,st.handle,null));
}
function connGoLogin(){closeConnPop();openSettings(true);}
function connGoWhatsApp(){closeConnPop();openSection("whatsapp");}
function connEditApp(){if(connPop)connStep(connPop,"setup");}
function connCopyReturn(){const o=connPop&&connOpt(connPop.name);if(o)copyText(o.redirect_uri,"Return address copied");}
function connCopySteps(){
  const o=connPop&&connOpt(connPop.name);if(!o)return;
  copyText(["Set up "+connPop.name+" for OmniSocial","1. Open "+o.setup.consoleName+": "+o.setup.consoleUrl,...o.setup.steps.map((t,i)=>(i+2)+". "+t),"Return address: "+o.redirect_uri,"Note: "+o.setup.review,"Then open Accounts, Connections and setup, "+connPop.name+", and enter the "+o.setup.idLabel+" and the "+o.setup.secretLabel+"."].join("\n"),"Steps copied");
}
function connCopyAsk(){if(connPop)copyText("Please connect "+connPop.name+(connPop.handle&&!isPlaceholderHandle(connPop.handle)?" "+connPop.handle:"")+" in OmniSocial. Open Accounts, then Connections and setup, and press the button next to it.","Message copied");}
async function connRemoveApp(){
  const st=connPop,o=st&&connOpt(st.name);if(!o)return;
  if(!(await askConfirm("Remove the saved app ID and secret for "+st.name+"? Connected accounts keep working until their login ends. After that they need the app again.")))return;
  try{await beFetch("/api/oauth-apps/byok/"+o.provider+(workspaceId?"?workspace_id="+workspaceId:""),{method:"DELETE"});
    await loadConnOptions();renderConnect();toast("Saved app removed");connStep(st,connFirstStep(st.name));}
  catch(e){if(connPop===st)connErr(connSay(e,st.name));syncIdle();}
}
async function disconnectPlatform(name,handle,btn,skipConfirm){
  if(connState({platform:name,handle})==="marked")return setMarked(name,handle,false); /* only a note on this device, with Undo */
  if(!skipConfirm&&!(await askConfirm("Disconnect "+name+" "+handle+"? Its saved login is deleted from your server now. Other accounts keep working. To take back the permission on "+name+" too, remove OmniSocial in its own settings.")))return;
  if(btn)btn.disabled=true;
  try{
    const c=connFor(name,handle);
    /* Cycle 13 (357): backend login ho aur connection yahan load hi
       na hua ho to sirf local nishaan hata kar "disconnect ho gaya"
       kehna jhoot tha, server par account connected rehta tha */
    if(backend.token&&!c){
      await loadConnections();
      if(!connFor(name,handle))return toast("This account has no connection on the server");
      return disconnectPlatform(name,handle,btn,true); /* Cycle 14 (386): confirm dobara nahi */
    }
    if(backend.token&&c){
      await beFetch("/api/connections/"+c.id,{method:"DELETE"});
    }
    const key=connKey(name,handle),prevD=connected[key];connected[key]=false;
    if(!store.set("sm-connected",connected)){connected[key]=prevD;renderConnect();return;}
    await loadConnections();toast(handle+" disconnected");
  }catch(e){toast("Could not disconnect. "+connSay(e,name));if(backend.token)syncIdle();}
  finally{if(btn)btn.disabled=false;}
}
/* Cycle 14 (385): owner ko neeche karna bhi UI se hota hai */
function renderTeam(){renderEmployees();paintOnline();
  const el=document.getElementById("team-list");if(!el)return;
  const st=document.getElementById("team-status");
  if(!backend.token){
    st.textContent="";el.innerHTML="";
    const au=document.getElementById("team-audit");if(au)au.innerHTML="";
    return;
  }
  st.textContent="Your role: "+(myRole||"loading")+". Editors create drafts and send posts for review. Admins and owners approve posts as Ready.";
  el.innerHTML=teamMembers.length?teamMembers.map(m=>`<div class="item"><div class="main">
    <div class="title">${esc(m.name||m.email)} <span class="badge ${m.status==="active"?"posted":"ready"}">${m.status==="active"?"In team":"Invite sent"}</span></div>
    <div class="desc">${esc(m.email)} — role: ${esc(m.role)}${m.status!=="active"&&m.invite_expires_at?" — invite expires: "+esc(String(m.invite_expires_at).slice(0,10)):""}</div></div>
   <div class="acts acts-center">
    ${myRole==="owner"?`<select aria-label="${esc(m.email)} — change role" data-act="changeRole" data-ev="change" data-args='[${serverId(m.id)},"$value","$this"]' class="wauto">
      ${["owner","admin","editor","viewer"].map(r=>`<option value="${r}"${m.role===r?" selected":""}>${r}</option>`).join("")}</select>`:""}
    ${m.status!=="active"?`<button type="button" class="plain" data-act="copyPendingInvite" data-ev="click" data-args='["${escArg(m.email)}"]'>Copy invite link</button>`:""}
    ${m.role!=="owner"&&(myRole==="owner"||myRole==="admin")?`<button type="button" class="plain" data-act="removeMember" data-ev="click" data-args='[${serverId(m.id)},"${escArg(m.email)}","$this",${m.status!=="active"}]'>${m.status!=="active"?"Cancel invite":"Remove"}</button>`:""}
   </div></div>`).join("")
   :'<div class="empty"><b>You are the only member so far.</b> Enter an email above and send the first invite.</div>';
  const nav=document.getElementById("nav-team");
  if(nav)nav.textContent=teamMembers.filter(m=>m.status==="active").length?teamMembers.filter(m=>m.status==="active").length+" members":"";
  const au=document.getElementById("team-audit");
  if(au)au.innerHTML=auditLog.length?auditLog.slice(0,30).map(a=>`<div class="item"><div class="main">
    <div class="title">${esc(AUDIT_LABEL[a.action]||a.action)} <span class="meta-text">${esc(String(a.created_at||"").slice(0,16))}</span></div>
    <div class="desc">${esc(a.actor_email||"")} — ${esc(a.target||"")}${a.detail?" — "+esc(a.detail):""}</div></div></div>`).join("")
    :'<div class="empty"><b>No activity yet.</b> '+(myRole==="admin"||myRole==="owner"?"Connections, invites and approvals will appear here.":"This activity is visible only to admins and owners.")+'</div>';
  renderComposerWorkspace();
  const pend=pendingInvites().filter(x=>String(x.workspace_id)===String(workspaceId));
  const out=document.getElementById("team-invite-out");
  if(out&&pend.length&&!out.textContent)paintInviteOut(pend[pend.length-1]);
  else if(out&&teamMembers.some(m=>m.status!=="active")&&!pend.length&&!out.textContent)
    out.textContent="There is a pending invite, but its link is not saved in this browser. Send a new invite to the same email above to create a new link.";
}
async function loadWorkspaces(){
  if(!backend.token){workspaces=[];renderComposerWorkspace();return workspaces;}
  const d=await beFetch("/api/workspaces");
  workspaces=d.workspaces||[];
  let saved=null;try{saved=+localStorage.getItem("sm-workspace-id")||null}catch(e){}
  if(!workspaces.some(w=>w.id===workspaceId))
    workspaceId=workspaces.some(w=>w.id===saved)?saved:(workspaces[0]?workspaces[0].id:null);
  const cur=workspaces.find(w=>w.id===workspaceId);
  if(cur)myRole=cur.role;
  const sel=document.getElementById("team-ws-select");
  if(sel){
    sel.innerHTML=workspaces.map(w=>`<option value="${serverId(w.id)}">${esc(w.name)} (${esc(w.role)})</option>`).join("");
    if(workspaceId)sel.value=String(workspaceId);
  }
  renderComposerWorkspace();
  return workspaces;
}
async function switchWorkspace(id){
  window.OmniWhatsAppInbox?.leave();window.OmniSites?.resetSelection?.();window.OmniYouTubeComments?.reset();
  workspaceId=+id||null;
  try{workspaceId?localStorage.setItem("sm-workspace-id",String(workspaceId)):localStorage.removeItem("sm-workspace-id")}catch(e){}
  const cur=workspaces.find(w=>w.id===workspaceId);if(cur)myRole=cur.role;
  await loadTeam();await loadConnections();
  if(document.getElementById("s-whatsapp")?.classList.contains("active"))void window.OmniWhatsAppInbox?.enter();
}
async function mergeTeamPosts(){
  const seq=++loadSeq.merge;
  if(!backend.token)return;
  try{
    /* Cycle 23 (622): team posts saari pages se ati hain, pehli
       5,000 ke baad wali ghayab nahi rehti */
    let allServerPosts=[],mergeTotal=0;
    for(let offset=0;;offset+=5000){
      const page=await beFetch("/api/posts?limit=5000&offset="+offset);
      if(seq!==loadSeq.merge)return;
      const rows=page.posts||[];
      allServerPosts=allServerPosts.concat(rows);
      mergeTotal=typeof page.total==="number"?page.total:allServerPosts.length;
      if(!rows.length||allServerPosts.length>=mergeTotal)break;
    }
    const d={posts:allServerPosts,total:mergeTotal};
    const wsName=id=>(workspaces.find(w=>w.id===id)||{}).name||"";
    let changed=false;
    const serverTeam=(d.posts||[]).filter(x=>x.workspace_id);
    const serverIds=new Set(serverTeam.map(x=>x.id));
    /* Cycle 13 (355): team post personal ho jaye to wo yahan se
       ghayab ho jati thi. Server par personal hui wahi post local
       copy ko personal bana deti hai, duplicate bhi nahi banti. */
    const parseJsonEarly=(v,fallback)=>{try{const o=typeof v==="string"?JSON.parse(v):v;
      if(Array.isArray(fallback))return Array.isArray(o)?o:fallback;
      return o&&typeof o==="object"&&!Array.isArray(o)?o:fallback;}catch(e){return fallback;}};
    const serverPersonal=new Map((d.posts||[]).filter(x=>!x.workspace_id).map(x=>[x.id,x]));
    posts.forEach(p=>{
      if(p.workspace_id&&p.server_id&&serverPersonal.has(p.server_id)){
        const x=serverPersonal.get(p.server_id);
        Object.assign(p,{platform:normPlatform(x.platform),account:x.account||"",text:x.text,
          comment:x.comment||"",media:x.media||"",date:x.date||"",time:x.time||"",
          status:x.status,recycle:x.recycle||0,workspace_id:null,workspace_name:"",
          post_type:x.post_type||"post",timezone:x.timezone||"Asia/Karachi",
          history:parseJsonEarly(x.history,[]),variants:parseJsonEarly(x.variants,{}),
          result_reach:+x.result_reach||0,result_saves:+x.result_saves||0,result_clicks:+x.result_clicks||0}); /* Cycle 15 (399) */
        changed=true;
      }
    });
    // Cycle 9 (261): server se delete hui team post yahan pari rehti thi
    const beforeLen=posts.length;
    // Cycle 11 (310): list adhoori ho (5000 se zyada) to ghayab team
    // post yahan se delete nahi hoti, wo sirf agli page par hai
    const completeList=!(typeof d.total==="number"&&d.total>(d.posts||[]).length);
    if(completeList)posts=posts.filter(p=>!p.workspace_id||!p.server_id||serverIds.has(p.server_id));
    if(posts.length!==beforeLen)changed=true;
    const parseJson=(v,fallback)=>{try{const o=typeof v==="string"?JSON.parse(v):v;
      /* Cycle 13 (355): history array aur variants object hi chalta
         hai, ulta shape render gira deta tha */
      if(Array.isArray(fallback))return Array.isArray(o)?o:fallback;
      return o&&typeof o==="object"&&!Array.isArray(o)?o:fallback;}catch(e){return fallback;}};
    serverTeam.forEach(x=>{
      const local={platform:normPlatform(x.platform),account:x.account||"",text:x.text,comment:x.comment||"",
        media:x.media||"",date:x.date||"",time:x.time||"",status:x.status,recycle:x.recycle||0,
        order:x.sort_order||0,workspace_id:x.workspace_id,workspace_name:wsName(x.workspace_id),server_id:x.id,
        post_type:x.post_type||"post",timezone:x.timezone||"Asia/Karachi", /* Cycle 15 (399) */
        history:parseJson(x.history,[]),variants:parseJson(x.variants,{}),
        result_reach:+x.result_reach||0,result_saves:+x.result_saves||0,result_clicks:+x.result_clicks||0,...window.OmniTeamApproval?.keep(x)};
      const existing=posts.find(p=>p.server_id===x.id);
      Object.assign(local,keepLocalParts(x,existing));
      if(existing){
        const before=JSON.stringify(existing);
        Object.assign(existing,local);
        if(JSON.stringify(existing)!==before)changed=true;
      }
      else{posts.push(Object.assign({id:uid()},local));changed=true;}
    });
    if(changed&&store.set("sm-posts",posts)){renderPosts();renderDash();}
    void loadSavedResults();
  }catch(e){/* team posts na ayen to local queue waisi hi chalti hai */}
}
/* The post in this browser behind a publishing record that waits for copy-paste */
const handPost=q=>{const p=posts.find(x=>x.server_id&&x.server_id===serverId(q.post_id)&&x.status!=="posted");return p?numId(p.id):0;};
async function loadPublishQueue(){
  const seq=++loadSeq.queue;
  const el=document.getElementById("publish-queue");if(!el)return;
  if(!backend.token){window.OmniDeliveryCheck?.clear();
    el.innerHTML='<div class="empty"><b>Log in to see publishing status.</b> Until an account connection is confirmed, posts go out by copy-paste and there is no scheduler record to show.<div class="emptyact"><button type="button" class="ghost" data-act="openSettings" data-ev="click" data-args="[true]">Log in to backend</button></div></div>';
    return;
  }
  try{
    const d=await beFetch("/api/queue");
    if(seq!==loadSeq.queue)return;
    const check=window.OmniDeliveryCheck,rows=check?check.read(d):d.queue||[];
    const lastPub=rows.find(q=>q.state==="published");
    window._lastPublish=lastPub?String(lastPub.processed_at||lastPub.due_at||"").slice(0,16):"";
    /* Newest record first: a post is failed only when its last try failed */
    const last=new Set();publishFailed=rows.filter(q=>!last.has(q.post_id)&&last.add(q.post_id)&&(q.state==="failed"||q.verification_required)&&q.post_status!=="posted");paintNotifBadge();
    const label={published:"Published",copy_paste:"Copy-paste",failed:"Failed",queued:"Queued"};
    el.innerHTML=rows.length?rows.slice(0,20).map(q=>`<div class="item"><div class="main">
      <div class="meta"><span>${esc(q.platform)}${q.account?" — "+esc(q.account):""}</span><span>${esc(q.due_at||"")}</span>
      <span class="badge ${q.state==="published"?"posted":q.state==="failed"||q.verification_required?"due":"ready"}">${q.verification_required?"Not confirmed":label[q.state]||esc(q.state)}</span></div>
      <div class="text">${esc(sliceChars(String(q.text||""),120))}</div>
      ${q.detail?`<div class="desc">${esc(check?check.detail(q):q.detail)}</div>`:""}</div>
      ${q.verification_required?`<div class="acts">${check?check.rowButton(q):""}</div>`:check?.canRetry(q)?`<div class="acts"><button type="button" class="plain" data-act="retryPublish" data-ev="click" data-args='[${serverId(q.post_id)},"$this"]'>Requeue</button></div>`:q.state==="copy_paste"&&handPost(q)?`<div class="acts"><button type="button" class="ghost" data-act="postNow" data-ev="click" data-args='[${handPost(q)}]'>Post now</button></div>`:""}</div>`).join("")
      :'<div class="empty"><b>Nothing has reached the scheduler yet.</b> When a Ready post comes due on a confirmed account, its result will be recorded here.</div>';
  }catch(e){
    if(seq!==loadSeq.queue)return;
    el.innerHTML=errorRow("Publishing status could not be loaded.",e.message,"loadPublishQueue");
  }
}
async function retryPublish(postId,btn){
  return withBusy(btn,async()=>{
    try{const d=await beFetch("/api/queue/"+postId+"/retry",{method:"POST",body:"{}"});
      toast(d.note||"Post requeued for publishing");await loadPublishQueue(); /* Cycle 15 (415) */
    }catch(e){toast("Could not requeue: "+e.message);}
  });
}
async function loadTeam(btn){if(btn)return withBusy(btn,()=>loadTeam());
  const seq=++loadSeq.team;
  if(!backend.token){renderTeam();return;}
  document.getElementById("team-list").innerHTML=skeletonRows();
  try{
    await loadWorkspaces();
    if(seq!==loadSeq.team)return;
    if(!workspaceId)throw new Error("Workspace not found");
    const askedWs=workspaceId;
    const d=await beFetch("/api/workspaces/"+askedWs+"/members");
    if(seq!==loadSeq.team||workspaceId!==askedWs)return;
    teamMembers=d.members||[];myRole=d.role||myRole;window.OmniTeamApproval?.rule(askedWs,d.workspace.required_approvals);
    document.getElementById("team-ws-name").textContent=d.workspace.name+" (team workspace "+d.workspace.id+")";
    auditLog=[];
    if(myRole==="admin"||myRole==="owner"){
      try{const a=await beFetch("/api/workspaces/"+askedWs+"/audit");
        if(seq!==loadSeq.team||workspaceId!==askedWs)return;
        auditLog=a.audit||[];}catch(e){if(seq!==loadSeq.team)return;auditLog=[];}
    }
  }catch(e){if(seq!==loadSeq.team)return;renderTeam();
    document.getElementById("team-list").innerHTML=errorRow("Team could not be loaded.",e.message,"loadTeam");
    return;}
  renderTeam();
  mergeTeamPosts();
}
async function createWorkspace(btn){return withBusy(btn,()=>createWorkspaceInner());}
async function createWorkspaceInner(){
  const name=document.getElementById("team-new-ws").value.trim();
  if(!name)return toast("Enter a team name");
  if(!backend.token)return toast("Log in to the backend in Settings first");
  try{const d=await beFetch("/api/workspaces",{method:"POST",body:JSON.stringify({name:name})});
    workspaceId=d.workspace.id;try{localStorage.setItem("sm-workspace-id",String(workspaceId))}catch(e){}document.getElementById("team-new-ws").value="";
    await loadTeam();await loadConnections();toast("Online team created: "+name);
  }catch(e){toast("Could not create: "+e.message);}
}
function inviteLinkFor(wsId,token){
  return location.origin+location.pathname+"#team?invite_ws="+encodeURIComponent(wsId)
    +"&invite_token="+encodeURIComponent(token)
    +(backend.url?"&be="+encodeURIComponent(backend.url):"");
}
function pendingInvites(){
  try{const v=JSON.parse(localStorage.getItem("sm-pending-invites")||"[]");
    return Array.isArray(v)?v.filter(x=>x&&x.token&&x.workspace_id
      &&(!x.expires_at||String(x.expires_at).slice(0,10)>=localDate())):[];}catch(e){return[];}
}
function savePendingInvite(inv){
  const list=pendingInvites().filter(x=>!(String(x.workspace_id)===String(inv.workspace_id)
    &&String(x.email||"").toLowerCase()===String(inv.email||"").toLowerCase()));
  list.push(inv);
  try{localStorage.setItem("sm-pending-invites",JSON.stringify(list.slice(-20)))}catch(e){}
}
function dropPendingInvite(wsId,email){
  try{localStorage.setItem("sm-pending-invites",JSON.stringify(
    pendingInvites().filter(x=>!(String(x.workspace_id)===String(wsId)
      &&String(x.email||"").toLowerCase()===String(email||"").toLowerCase()))));}catch(e){}
}
function paintInviteOut(inv){
  const out=document.getElementById("team-invite-out");if(!out||!inv)return;
  const link=inviteLinkFor(inv.workspace_id,inv.token);
  out.textContent=inv.email+" — send this link: "+link
    +" — they open the link, log in with their email, the workspace and token fill in automatically, then they select Join team."
    +(inv.expires_at?" Link expires "+String(inv.expires_at).slice(0,10)+".":"")
    +" While the invite is pending, you can copy this link again here or from the members list. ";
  const copyBtn=document.createElement("button");copyBtn.type="button";copyBtn.className="ghost small";
  copyBtn.textContent="Copy invite link";
  copyBtn.onclick=()=>copyText(link,"Invite link copied");
  out.appendChild(copyBtn);
}
function copyPendingInvite(email){
  const inv=pendingInvites().find(x=>String(x.workspace_id)===String(workspaceId)
    &&String(x.email||"").toLowerCase()===String(email||"").toLowerCase());
  if(!inv)return toast("This invite link is not saved here. Send a new invite above to create a new link");
  paintInviteOut(inv);
  copyText(inviteLinkFor(inv.workspace_id,inv.token),"Invite link copied");
}
async function inviteMember(btn){return withBusy(btn,()=>inviteMemberInner());}
async function inviteMemberInner(){
  const email=document.getElementById("team-email").value.trim();
  const role=document.getElementById("team-role").value;
  if(!email)return toast("Enter an email");
  if(!backend.token)return toast("Log in to the backend in Settings first");
  try{
    if(!workspaceId)await loadTeam();
    const d=await beFetch("/api/workspaces/"+workspaceId+"/invite",{method:"POST",body:JSON.stringify({email:email,role:role})});
    const inv={email:email,role:role,workspace_id:workspaceId,token:d.invite_token,expires_at:d.invite_expires_at||""};
    savePendingInvite(inv);
    document.getElementById("team-email").value="";
    await loadTeam();paintInviteOut(inv);
    toast("Invite ready. Send them the link");
  }catch(e){toast("Invite could not be sent: "+e.message);}
}
async function acceptInvite(btn){return withBusy(btn,()=>acceptInviteInner());}
async function acceptInviteInner(){
  const wsId=document.getElementById("team-accept-ws").value.trim();
  if(!/^\d+$/.test(wsId))return toast("Enter the team number using numbers only");
  const token=document.getElementById("team-accept-token").value.trim();
  if(!wsId||!token)return toast("Enter both the team number and token");
  if(!backend.token){openSettings(true);return toast("Log in with your own email first, then go back to My team. The invite stays filled in");}
  try{const d=await beFetch("/api/workspaces/"+wsId+"/accept",{method:"POST",body:JSON.stringify({token:token})});
    workspaceId=+wsId;try{localStorage.setItem("sm-workspace-id",String(workspaceId))}catch(e){}
    document.getElementById("team-accept-token").value="";
    history.replaceState(null,"","#team");
    await loadTeam();await loadConnections();toast("Joined the team. Your role: "+d.role);
  }catch(e){toast("Could not join: "+e.message);}
}
async function changeRole(memberId,role,el){
  // Cycle 9 (271): owner banana UI se mumkin hi nahi tha, backend tayyar tha
  if(role!=="owner"&&teamMembers.some(m=>m.id===memberId&&m.role==="owner")
     &&!(await askConfirm("Change this owner to "+role+"? If they are the last owner, the server will block this."))){
    await loadTeam();return;}
  if(role==="owner"&&!(await askConfirm("Make this person an owner? They will become a team owner and you will remain an owner too."))){
    await loadTeam();return;}
  if(el)el.disabled=true;
  try{await beFetch("/api/workspaces/"+workspaceId+"/members/"+memberId,{method:"PUT",body:JSON.stringify({role:role})});
    await loadTeam();toast("Role changed: "+role);
  }catch(e){toast("Role could not be changed: "+e.message);await loadTeam();}
  finally{if(el)el.disabled=false;}
}
async function removeMember(memberId,email,btn,isInvite){
  if(!(await askConfirm(isInvite?email+" — cancel this invite? The token will stop working.":email+" — remove from the team? Their access will end immediately.")))return;
  if(btn)btn.disabled=true;
  try{await beFetch("/api/workspaces/"+workspaceId+"/members/"+memberId,{method:"DELETE"});
    if(isInvite)dropPendingInvite(workspaceId,email);
    await loadTeam();toast(isInvite?"Invite cancelled":"Member removed");
  }catch(e){toast("Could not remove: "+e.message);}
  finally{if(btn)btn.disabled=false;}
}

/* A panel at the side of the page (full width on a phone). The page behind it cannot be reached until it closes,
   and the short message bar and the date picker still work on top of it. */
let sidePanel=null;
function openSidePanel(title,html,opts={}){
  const again=!!sidePanel;
  if(!again){
    const wrap=document.createElement("div");wrap.id="side-panel";wrap.className="side-wrap";
    wrap.innerHTML='<div class="side-back" data-side-close></div><section class="side-panel" role="dialog" aria-modal="true" aria-labelledby="side-title" tabindex="-1">'
      +'<header class="side-head"><h2 id="side-title"></h2><button type="button" class="ghost small" data-side-close>Close</button></header><div class="side-body" id="side-body"></div></section>';
    const from=document.activeElement;
    document.body.appendChild(wrap);
    const held=[...document.body.children].filter(el=>el!==wrap&&!el.inert&&!["SCRIPT","DIALOG"].includes(el.tagName)&&!["toast","dp-pop"].includes(el.id));
    held.forEach(el=>{el.inert=true;});document.body.classList.add("side-open");
    wrap.addEventListener("click",e=>{if(e.target.closest("[data-side-close]"))closeSidePanel();});
    wrap.addEventListener("keydown",e=>{if(e.key==="Escape"&&!e.defaultPrevented){e.preventDefault();e.stopPropagation();closeSidePanel();}});
    wrap.addEventListener("input",()=>{if(sidePanel)sidePanel.touched=true;});
    sidePanel={wrap,held,from,hash:location.hash,fkey:from&&from.dataset?from.dataset.fkey||"":""};
  }
  sidePanel.key=opts.key||"";sidePanel.isDirty=opts.isDirty||null;sidePanel.touched=false;
  document.getElementById("side-title").textContent=title;
  const body=document.getElementById("side-body");body.innerHTML=html;
  if(!opts.keepScroll)body.scrollTop=0;
  if(!again||document.activeElement===document.body)sidePanel.wrap.querySelector(".side-panel").focus({preventScroll:true});
  return body;
}
async function closeSidePanel(force){
  const s=sidePanel;if(!s)return true;
  if(!force&&s.isDirty&&s.isDirty()&&!(await askConfirm("Close without saving your changes?",{okLabel:"Close without saving"})))return false;
  if(sidePanel!==s)return true;
  sidePanel=null;s.held.forEach(el=>{el.inert=false;});document.body.classList.remove("side-open");s.wrap.remove();
  const back=(s.fkey&&document.querySelector('[data-fkey="'+s.fkey+'"]'))||(s.from&&s.from.isConnected?s.from:null);
  if(back)back.focus({preventScroll:true});
  return true;
}
window.addEventListener("hashchange",()=>{if(sidePanel&&sidePanel.hash!==location.hash)closeSidePanel(true);});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&sidePanel&&document.activeElement===document.body&&!document.querySelector("dialog[open]"))closeSidePanel();});

/* ---- Brand outreach. The person sends every message by hand. This page keeps the text, the dates and the reminders. ---- */
const OUT_TEMPLATES={
  sent:"Hello {name},\n\nI was looking at {brand} and noticed one thing: {issue}.\n\nI can send you a short example of how to fix it. Would that be useful?",
  followup:"Hello {name},\n\nA quick follow-up on my message about {brand}. What I noticed: {issue}.\n\nShall I send the example here?",
  followup2:"Hello {name},\n\nThis is my last message about {brand}. If now is not the right time, that is fine.\n\nIf you want the example later, just reply here."};
const OUT_GAP="[what you noticed]";
const outDay=ds=>validDate(ds)?new Date(ds+"T00:00:00Z").toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"}):"";
function outTemplates(){const saved=store.get("sm-outreach-templates",null)||{};
  return Object.fromEntries(Object.keys(OUT_TEMPLATES).map(k=>[k,_str(saved[k],2000).trim()?_str(saved[k],2000):OUT_TEMPLATES[k]]));}
function outFill(text,o){
  const issue=String(o.website_issue||"").trim().replace(/[.!?\s]+$/,"");
  return String(text).replace(/([ \t]*)\{name\}/gi,(m,sp)=>o.person?sp+o.person:"").replace(/\{brand\}/gi,o.brand).replace(/\{issue\}/gi,issue||OUT_GAP);
}
/* The message still to be written for a brand, or "" when it is their turn. */
const outStep=o=>({todo:"sent",sent:"followup",followup:"followup2"})[o.status]||"";
const outMessage=(o,step)=>(o.messages&&o.messages[step])||outFill(outTemplates()[step],o);
function outProfile(o){
  if(o.profile_url)return safeUrl(o.profile_url);
  return /^@[A-Za-z0-9._]{1,60}$/.test(o.brand)?"https://www.instagram.com/"+encodeURIComponent(o.brand.slice(1))+"/":"";
}
/* wa.me needs the country code, so nothing is guessed when it is missing. */
function outWhatsApp(phone,text){const p=String(phone||"").trim();if(!/^(\+|00)/.test(p))return"";
  const d=p.replace(/\D/g,"").replace(/^00/,"");if(d.length<8||d.length>15)return"";
  return "https://wa.me/"+d+(text?"?text="+encodeURIComponent(text):"");}
const outById=id=>outreach.find(x=>x.id===id);
function outRestore(o,before){Object.keys(o).forEach(k=>delete o[k]);Object.assign(o,before);}
/* One place for every change to a row: it saves, repaints both pages, and gives an Undo. */
function outChange(id,fn,msg){
  const o=outById(id);if(!o){toast("This brand no longer exists");return null;}
  const before=JSON.parse(JSON.stringify(o));fn(o);
  if(!store.set("sm-outreach",outreach)){outRestore(o,before);return null;}
  const paint=()=>{preserveFocus(()=>{renderOutreach();renderDash();});if(sidePanel&&sidePanel.key==="brand:"+id)openOutreach(id,"",true);};
  paint();
  if(msg)toast(typeof msg==="function"?msg(o):msg,()=>{const now=outById(id);if(!now)return;outRestore(now,before);if(store.set("sm-outreach",outreach))paint();});
  return o;
}

function paintOutreachTools(){
  const sec=document.getElementById("s-outreach");if(!sec||document.getElementById("o-tools"))return;
  const row=document.getElementById("o-brand").closest(".row"),dateBox=document.getElementById("o-date").closest(".row > div");
  sec.querySelector("#o-add-open").insertAdjacentHTML("afterend",`<div class="row out-tools" id="o-tools">
    <button type="button" class="ghost small" data-fkey="out-templates" data-act="openOutreachTemplates" data-ev="click">Message templates</button>
    <label class="ghost small importlabel filelabel">Import CSV<input type="file" accept=".csv" class="sr-file" aria-label="Import brands from a CSV file" data-act="importCSV" data-ev="change" data-args='["$this","outreach"]'></label>
    <button type="button" class="ghost small" data-act="exportCSV" data-ev="click" data-args='["outreach"]'>Export CSV</button></div>`);
  dateBox.insertAdjacentHTML("beforebegin",`<div><label class="flabel" for="o-mode">First DM</label>
    <select id="o-mode" class="wauto" data-act="paintOutreachMode" data-ev="change"><option value="todo">Not sent yet</option><option value="sent">Already sent</option></select></div>`);
  row.insertAdjacentHTML("afterend",`<details class="out-more" id="o-more"><summary>Contact details (optional)</summary><div class="out-grid">
    <div><label class="flabel" for="o-person">Person</label><input id="o-person" autocomplete="off" maxlength="120" placeholder="Who you are writing to"></div>
    <div><label class="flabel" for="o-profile">Profile link</label><input id="o-profile" type="url" inputmode="url" autocomplete="off" maxlength="500" placeholder="https://instagram.com/brand"></div>
    <div><label class="flabel" for="o-email">Email</label><input id="o-email" type="email" autocomplete="off" maxlength="200" placeholder="name@brand.com"></div>
    <div><label class="flabel" for="o-phone">Phone or WhatsApp</label><input id="o-phone" type="tel" autocomplete="off" maxlength="40" placeholder="+92 300 1234567"></div>
    <div><label class="flabel" for="o-website">Website</label><input id="o-website" type="url" inputmode="url" autocomplete="off" maxlength="500" placeholder="https://brand.com"></div></div></details>`);
  ["o-person","o-profile","o-email","o-phone","o-website"].forEach(k=>onEnter(k,addOutreach));
  document.getElementById("outreach-list").insertAdjacentHTML("afterend",'<details id="outreach-opt-outs" hidden></details>');
  paintOutreachMode();
}
function paintOutreachMode(){
  const sent=document.getElementById("o-mode")?.value==="sent",box=document.getElementById("o-date").closest(".row > div");
  if(box)box.hidden=!sent;
}
/* Reads the contact fields of a form. Wrong ones are named, never dropped quietly. */
function readOutreachContact(p){
  const val=k=>(document.getElementById(p+k)?.value||"").trim(),out={},bad=(k,msg)=>{const el=document.getElementById(p+k);
    const more=el&&el.closest("details");if(more)more.open=true;if(el)el.focus();toast(msg);return null;};
  if(charCount(val("person"))>120||hasBadChars(val("person")))return bad("person","Keep the person's name within 120 plain characters");
  out.person=val("person");
  for(const [k,key,name] of [["profile","profile_url","profile link"],["website","website","website"]]){
    const raw=val(k),url=raw?safeUrl(raw):"";
    if(raw&&(!url||url.length>500))return bad(k,"The "+name+" is not a web address. Example: https://brand.com");
    out[key]=url;}
  if(val("email")&&!outEmail(val("email")))return bad("email","The email address is not complete. Example: name@brand.com");
  if(val("phone")&&!outPhone(val("phone")))return bad("phone","The phone number has letters or is too short. Example: +92 300 1234567");
  out.email=outEmail(val("email"));out.phone=outPhone(val("phone"));
  return out;
}
/* A brand name or @handle for saving, or "" after saying what is wrong with it. */
function readOutreachBrand(raw,ownId){
  const brand=normBrand(raw);
  if(!brand){toast(/\/|:\/\//.test(raw)?"This link is not a profile. Enter the brand name or @username, and put the link in Profile link":"Enter a brand name or @username");return"";} /* Cycle 34 (841) */
  if(hasBadChars(raw)){toast("The brand contains hidden control characters. Paste plain text");return"";}
  if(charCount(brand)>120){toast("Keep the brand within 120 characters");return"";}
  if(brand.startsWith("@")&&badHandleShape(brand)){toast("Enter only an @handle or name for the brand. Handles with unusual characters are not accepted");return"";}
  const twin=outreach.find(x=>x.id!==ownId&&normSearch(normBrand(x.brand))===normSearch(brand)); /* Cycle 27 (705) */
  if(twin){if(!ownId)focusOutreachRecord(twin.id,twin.brand);toast(brand+" is already in the list"+(ownId?". Nothing was saved":", shown below"));return"";}
  return brand;
}
async function addOutreach(){
  paintOutreachTools();
  const brandEl=document.getElementById("o-brand"),issueEl=document.getElementById("o-issue");
  const raw=brandEl.value,brand=readOutreachBrand(raw);
  if(!brand){brandEl.focus();return;}
  if(charCount(preserveText(issueEl.value))>1000||hasBadChars(issueEl.value)) /* Cycle 36 (878) */
    return toast("Keep the website issue within 1,000 plain characters");
  const extra=readOutreachContact("o-");if(!extra)return;
  if(!extra.profile_url&&/\//.test(raw))extra.profile_url=safeUrl(raw);
  const dateEl=document.getElementById("o-date"),sent=document.getElementById("o-mode").value==="sent";
  const day=sent?((dateEl&&dateEl.value)||karachiDate()):karachiDate();
  if(!validDate(day)||day>karachiDate())return toast("Enter a DM date of today or earlier"); /* Cycle 21 (562) */
  if(outreach.length>=5000)return toast("Brands are at the 5,000 limit. Delete some old ones first"); /* Cycle 34 (853) */
  if(outStopped(brand)){
    if(!(await askConfirm(brand+" is on your do not contact list. Take it off that list and add it?",{okLabel:"Add it"})))return;
    if(!setOutreachStop(brand,false))return;}
  const o={id:uid(),brand:brand,from:document.getElementById("o-from").value,
    date:day,status:sent?"sent":"todo",statusDate:day,statusDates:sent?{sent:day}:{},
    website_issue:preserveText(issueEl.value),note:"",reply:"",next_action:"",...outExtras(extra)}; /* Cycle 32 (799) */
  outreach.push(o);
  if(!store.set("sm-outreach",outreach)){outreach.pop();return;}
  ["o-brand","o-issue","o-person","o-profile","o-email","o-phone","o-website"].forEach(k=>{document.getElementById(k).value="";});
  if(dateEl)dateEl.value=karachiDate();
  renderOutreach();renderDash();brandEl.focus();
  if(sent)toast(brand+" added. Follow-up 1 is due on "+outDay(outreachDueDate(o)));
  else{toast(brand+" added. Write the first DM now");openOutreach(o.id,"msg");}
}
const outBadge=o=>({replied:"posted",closed:"closed",todo:"draft"})[o.status]||"ready";
/* The Today page shows this row, so its look stays as it is. */
function outreachHTML(o){
  const days=daysSince(o.date);
  const due=outDueLabel(o);
  const badgeCls=outBadge(o);
  return `<div class="item">${avaChip(o.brand)}<div class="main">
    <div class="meta"><span>${o.from?esc(o.from)+(o.status==="todo"?"":" sent"):"account not set"}</span><span>${o.status==="todo"?"Added":"DM"}: ${esc(o.date)}</span><span>${days===0?"today":plural(days,"day ago","days ago")}</span>
    <span class="badge ${badgeCls}">${OUT_LABEL[o.status]||esc(o.status)}</span>
    ${o.status==="todo"?"":`<span>${esc(OUT_LABEL[o.status]||o.status)}: ${esc(o.statusDate||o.date)}</span>`}
    ${due?`<span class="badge due">${due}</span>`:""}</div>
    <div class="text">${esc(o.brand)}</div>
    ${o.website_issue?`<div class="desc mt2">Website issue: ${esc(o.website_issue)}</div>`:""}
    ${o.note?`<div class="desc mt2">Note: ${esc(o.note)}</div>`:""}
    ${o.reply?`<div class="desc mt2">Reply: ${esc(o.reply)}</div>`:""}
    ${o.next_action?`<div class="desc mt2">Next action: ${esc(o.next_action)}</div>`:""}</div>
  <div class="acts">${outStatusSelect(o)}
    ${kebabMenu(o.brand+": more actions",[["Open brand","openOutreach","["+numId(o.id)+"]"],["Change DM date","editOutreachDate","["+numId(o.id)+"]"],["Add note","editOutreachNote","["+numId(o.id)+"]"],["Delete","delOutreach","["+numId(o.id)+"]",true]])}</div></div>`;
}
function outStatusSelect(o){
  return `<select aria-label="${esc(o.brand)} status" data-fkey="out-status-${numId(o.id)}" data-act="setOutreachStatus" data-ev="change" data-args='[${numId(o.id)},"$value"]' class="wauto">
      ${(o.status==="todo"?["todo",...OUT_ORDER]:OUT_ORDER).map(k=>`<option value="${k}"${o.status===k?" selected":""}>${OUT_LABEL[k]}</option>`).join("")}
    </select>`;}
/* What to press next for this brand: [label, action, strong?] */
function outNextButton(o){
  if(outStopped(o.brand))return null;
  if(o.status==="todo")return["Write first DM","openOutreach",'"msg"',true];
  if(o.status==="sent"||o.status==="followup")return isDue(o)?["Write "+OUT_STEPS[outStep(o)].toLowerCase(),"openOutreach",'"msg"',true]:["They replied","openOutreach",'"reply"'];
  if(o.status==="followup2")return["They replied","openOutreach",'"reply"'];
  if(outContact(o))return["Open contact","openOutreachContact",""];
  if(o.status==="replied"){
    if(!o.outcome)return["Choose next step","openOutreach",'"reply"',true];
    if(o.outcome==="interested")return["Move to Contacts","moveOutreachToContacts","",true];
    if(isDue(o))return["Write again","restartOutreach","",true];}
  return null;
}
function outreachRowHTML(o){
  const id=numId(o.id),due=outDueLabel(o),dueOn=outreachDueDate(o),stopped=outStopped(o.brand),next=outNextButton(o),link=outProfile(o);
  const badgeCls=outBadge(o);
  const when=o.status==="todo"?"Added "+outDay(o.date):"First DM "+outDay(o.date)+(o.status==="sent"?"":", "+OUT_LABEL[o.status].toLowerCase()+" "+outDay(o.statusDate));
  const line=(name,v)=>v?`<div class="desc mt2">${name}: ${esc(v)}</div>`:"";
  return `<div class="item out-row" data-out-id="${id}">${avaChip(o.brand)}<div class="main">
    <button type="button" class="out-name" data-fkey="out-name-${id}" data-act="openOutreach" data-ev="click" data-args='[${id}]'>${esc(o.brand)}</button>
    <div class="meta"><span class="badge ${badgeCls}">${OUT_LABEL[o.status]||esc(o.status)}</span>
    ${o.outcome?`<span class="badge">${OUT_OUTCOMES[o.outcome]}</span>`:""}${stopped?'<span class="badge blocked">Do not contact</span>':""}${due?`<span class="badge due">${due}</span>`:""}</div>
    <div class="desc mt2">${esc(when)}${!due&&dueOn?", next reminder "+esc(outDay(dueOn)):""}${o.from?". From "+esc(o.from):""}${o.person?". Person: "+esc(o.person):""}</div>
    ${line("Website issue",o.website_issue)}${line("Reply",o.reply)}${line("Next action",o.next_action)}${line("Note",o.note)}</div>
  <div class="acts">${next?`<button type="button" class="${next[3]?"btn":"ghost"} small" data-fkey="out-next-${id}" data-act="${next[1]}" data-ev="click" data-args='[${id}${next[2]?","+next[2]:""}]' aria-label="${esc(next[0]+": "+o.brand)}">${esc(next[0])}</button>`:""}
    ${link?`<a class="ghost small" href="${esc(link)}" target="_blank" rel="noopener noreferrer" aria-label="Open ${esc(o.brand)} profile">Profile</a>`:""}
    ${outStatusSelect(o)}
    ${kebabMenu(o.brand+": more actions",[["Edit details","openOutreach","["+id+',"details"]'],...(o.status==="todo"?[]:[["Change DM date","editOutreachDate","["+id+"]"]]),
      ...(outContact(o)||stopped||o.status==="todo"?[]:[["Move to Contacts","moveOutreachToContacts","["+id+"]"]]),
      [stopped?"Allow contact again":"Do not contact",stopped?"allowOutreach":"stopOutreach","["+id+"]"],["Delete","delOutreach","["+id+"]",true]])}</div></div>`;
}
const OUT_FILTERS=[["","All brands",()=>true],["due","Follow-up due only",o=>isDue(o)],["todo","DM to send",o=>o.status==="todo"],["sent","DM sent",o=>o.status==="sent"],
  ["followup","Follow-up 1",o=>o.status==="followup"],["followup2","Follow-up 2",o=>o.status==="followup2"],["replied","Replied",o=>o.status==="replied"],
  ["interested","Interested",o=>o.outcome==="interested"],["not_now","Not now",o=>o.outcome==="not_now"],["contacts","In Contacts",o=>!!outContact(o)],
  ["closed","Closed",o=>o.status==="closed"],["stopped","Do not contact",o=>outStopped(o.brand)]];
function clearOutreachFilters(){document.getElementById("o-search").value="";document.getElementById("o-filter").value="";renderOutreach();document.getElementById("o-search").focus();}
function renderOutreach(){
  outStopsChanged();paintOutreachTools();
  const el=document.getElementById("outreach-list");
  const q=searchFold(((document.getElementById("o-search")||{}).value||"").trim()).replace(/^@+/,""); /* Cycle 21 (558) + Cycle 26 (682) */
  const fEl=document.getElementById("o-filter"),f=fEl.value||"",sort=(document.getElementById("o-sort")||{}).value||"due";
  fEl.innerHTML=OUT_FILTERS.map(([v,name,ok])=>`<option value="${v}">${name}${v?" ("+outreach.filter(ok).length+")":""}</option>`).join("");
  fEl.value=OUT_FILTERS.some(x=>x[0]===f)?f:"";
  const match=(OUT_FILTERS.find(x=>x[0]===fEl.value)||OUT_FILTERS[0])[2];
  const text=o=>searchFold([o.website_issue,o.note,o.reply,o.next_action,OUT_LABEL[o.status]||"",OUT_OUTCOMES[o.outcome]||"",o.date||"",o.statusDate||"",o.person,o.email,o.phone,o.website,o.profile_url].filter(Boolean).join(" "));
  /* Cycle 16 (442): search covers every text field */
  const list=outreach.filter(o=>match(o)&&(!q||searchFold(o.brand).replace(/^@+/,"").includes(q)||searchFold(String(o.from||"")).includes(q)||text(o).includes(q)));
  const rank=o=>isDue(o)?0:o.status==="todo"?1:2;
  if(sort==="new")list.sort((a,b)=>b.id-a.id);
  else if(sort==="old")list.sort((a,b)=>a.id-b.id);
  else if(sort==="brand")list.sort((a,b)=>a.brand.replace(/^@/,"").localeCompare(b.brand.replace(/^@/,""))||a.id-b.id); /* Cycle 18 (491) */
  else{const ranks=new Map(list.map(o=>[o,rank(o)]));list.sort((a,b)=>(ranks.get(a)-ranks.get(b))||(a.date<b.date?-1:a.date>b.date?1:b.id-a.id));}
  const shownOut=list.slice(0,200); /* Cycle 34 (853): 5,000 card mobile par nahi bantay */
  document.getElementById("o-count").textContent=!outreach.length?"":(shownOut.length<outreach.length?shownOut.length+" of ":"")+plural(outreach.length,"brand","brands")
    +(list.length>shownOut.length?". Search or filter to see the rest":"");
  el.innerHTML=list.length?shownOut.map(outreachRowHTML).join(""):
    outreach.length?'<div class="empty"><b>No brand matches this search or filter.</b><div class="emptyact"><button type="button" class="ghost" data-act="clearOutreachFilters" data-ev="click">Show all brands</button></div></div>':
    '<div class="empty"><b>No brands yet.</b> Add a brand you want to write to. You get the message text, a reminder on day 3 and day 7, and a place for the reply.<div class="emptyact"><button type="button" class="btn" data-act="focusOutreachForm" data-ev="click">Add a brand</button></div></div>';
  paintOutreachStops();
  renderInbox();
}
/* Phones: the add form is folded, so the list comes first */
function foldOutreachForm(open){const b=document.getElementById("o-add-open");
  document.getElementById("o-form").classList.toggle("is-open",open);b.setAttribute("aria-expanded",String(open));b.textContent=open?"Close form":"Add a brand";}
document.getElementById("o-add-open").addEventListener("click",e=>{const open=e.currentTarget.getAttribute("aria-expanded")!=="true";foldOutreachForm(open);if(open)document.getElementById("o-brand").focus();});
function focusOutreachForm(){foldOutreachForm(true);const el=document.getElementById("o-brand");el.scrollIntoView({block:"center"});el.focus();}
function paintOutreachStops(){
  const box=document.getElementById("outreach-opt-outs"),rows=outStopRows();if(!box)return;
  box.hidden=!rows.length;if(!rows.length){box.innerHTML="";return;}
  box.innerHTML=`<summary>Do not contact (${rows.length})</summary><p class="sub">These brands get no reminders and no message text. The list stays when you delete a brand. ${window.OmniOutreachStops?.place()||""}</p>`
    +rows.map(x=>`<div class="opt-out-row"><span>${esc(x.brand)}${x.date?", since "+esc(outDay(x.date)):""}</span><button type="button" class="ghost small" aria-label="Allow contact with ${esc(x.brand)} again" data-act="allowOutreachBrand" data-ev="click" data-args='["${escArg(x.brand)}"]'>Allow again</button></div>`).join("");
}
/* Shows one brand in the list and opens it. False when it is gone, so the caller can keep its place. */
function focusOutreachRecord(id,brand){
  const o=outById(numId(id))||outreach.find(x=>brand&&normSearch(x.brand)===normSearch(brand));
  if(!o){toast("This brand is no longer in the list");return false;}
  const show=()=>{document.getElementById("o-search").value="";document.getElementById("o-filter").value="";renderOutreach();
    let row=document.querySelector('#outreach-list [data-out-id="'+numId(o.id)+'"]');
    if(!row){document.getElementById("o-search").value=o.brand;renderOutreach();row=document.querySelector('#outreach-list [data-out-id="'+numId(o.id)+'"]');}
    if(row){row.scrollIntoView({block:"center"});row.querySelector(".out-name").focus({preventScroll:true});}};
  openSection("outreach");show();
  return true;
}

/* ---- One brand: contact links, the message to send now, the reply, and its details ---- */
function outDetailsOpen(){const d=document.getElementById("out-details");return!!d&&d.open;}
function openOutreach(id,focus,keep){
  const o=outById(id);if(!o)return toast("This brand no longer exists");
  const wasOpen=keep&&outDetailsOpen(),stopped=outStopped(o.brand),step=outStep(o),contact=outContact(o);
  const link=outProfile(o),wa=outWhatsApp(o.phone),n=numId(o.id);
  const typed=keep?[...document.querySelectorAll("#side-body :is(input,textarea)[id]")].filter(el=>el.type!=="checkbox"&&!["out-when","out-issue-now","out-msg"].includes(el.id)&&el.value!==el.defaultValue).map(el=>[el.id,el.value,el.defaultValue]):[];
  const a=(href,label,ext)=>`<a class="ghost small" href="${esc(href)}"${ext?' target="_blank" rel="noopener noreferrer"':""}>${label}</a>`;
  const links=[link&&a(link,"Open profile",1),!stopped&&wa&&a(wa,"WhatsApp",1),!stopped&&o.email&&a("mailto:"+encodeURIComponent(o.email).replace(/%40/g,"@"),"Email"),!stopped&&o.phone&&a("tel:"+o.phone.replace(/[^\d+]/g,""),"Call"),o.website&&a(safeUrl(o.website),"Website",1)].filter(Boolean).join("");
  const due=outDueLabel(o),dueOn=outreachDueDate(o);
  const body=openSidePanel(o.brand,`
    <div class="meta out-top"><span class="badge ${outBadge(o)}">${OUT_LABEL[o.status]}</span>${o.outcome?`<span class="badge">${OUT_OUTCOMES[o.outcome]}</span>`:""}${due?`<span class="badge due">${due}</span>`:""}${contact?'<span class="badge">In Contacts</span>':""}</div>
    ${links?`<div class="out-links">${links}</div>`:""}
    ${o.phone&&!wa&&!stopped?'<p class="hintline">Add the country code to the phone number (for example +92) to get a WhatsApp link.</p>':""}
    ${stopped?`<div class="out-box"><p><b>Do not contact.</b> There are no reminders and no message text for this brand.</p><button type="button" class="ghost" data-act="allowOutreach" data-ev="click" data-args='[${n}]'>Allow contact again</button></div>`:""}
    ${!stopped&&step?outMessageHTML(o,step,dueOn,due):""}
    ${o.status!=="todo"?outReplyHTML(o,contact):""}
    ${outHistoryHTML(o)}
    <details class="out-box" id="out-details"${focus==="details"||wasOpen?" open":""}><summary>Brand details</summary>${outDetailsHTML(o)}</details>
    <div class="row out-foot">${stopped?"":`<button type="button" class="ghost small" data-act="stopOutreach" data-ev="click" data-args='[${n}]'>Do not contact</button>`}
      <button type="button" class="ghost small danger" data-act="delOutreach" data-ev="click" data-args='[${n}]'>Delete brand</button></div>`,
    {key:"brand:"+id,keepScroll:keep,isDirty:()=>outDirty(id)});
  const msg=document.getElementById("out-msg");
  if(msg){msg.addEventListener("change",()=>saveOutreachDraft(id));let wait=0;msg.addEventListener("input",()=>{paintOutreachMsg();clearTimeout(wait);wait=setTimeout(()=>{if(msg.isConnected)saveOutreachDraft(id);},400);});paintOutreachMsg();}
  body.querySelectorAll('[name="out-outcome"]').forEach(r=>r.addEventListener("change",paintOutreachOutcome));paintOutreachOutcome();
  typed.forEach(([k,v,was])=>{const el=document.getElementById(k);if(el&&el.defaultValue===was){el.value=v;sidePanel.touched=true;}});
  const target=focus==="msg"?(document.getElementById("out-issue-now")||msg):focus==="reply"?document.getElementById("out-reply"):focus==="details"?document.getElementById("out-brand"):null;
  const fold=document.getElementById(focus==="reply"?"out-reply-box":focus==="msg"?"out-early":"");if(fold)fold.open=true;
  if(target){target.focus({preventScroll:true});target.closest(".out-box")?.scrollIntoView({block:focus==="msg"?"nearest":"start"});}
  else if(keep)sidePanel.wrap.querySelector(".side-panel").focus({preventScroll:true});
}
function outMessageHTML(o,step,dueOn,due){
  const n=numId(o.id),wa=!!outWhatsApp(o.phone),link=outProfile(o),early=step!=="sent"&&!due&&dueOn;
  const [head,foot]=early?[`<details class="out-box" id="out-early"><summary>${OUT_STEPS[step]}, due on ${esc(outDay(dueOn))}</summary>`,"</details>"]
    :[`<section class="out-box" aria-labelledby="out-step-title"><h3 id="out-step-title">${OUT_STEPS[step]}</h3>`,"</section>"];
  return `${head}
    <p class="hintline">${early?"You can also send it earlier. ":""}Copy the text, send it yourself, then press I sent it.</p>
    ${o.website_issue?"":`<label class="flabel" for="out-issue-now">What did you notice about this brand?</label><div class="out-inline"><input id="out-issue-now" autocomplete="off" maxlength="1000" placeholder="E.g. menu page loads slowly"><button type="button" class="ghost" data-act="saveOutreachIssue" data-ev="click" data-args='[${n}]'>Use it</button></div>`}
    <label class="flabel" for="out-msg">Message</label>
    <textarea id="out-msg" rows="9" maxlength="2000" data-step="${step}">${esc(outMessage(o,step))}</textarea>
    <p class="hintline" id="out-msg-state" role="status"></p>
    <div class="out-links">${link?`<button type="button" class="btn" data-act="copyOutreachMsg" data-ev="click" data-args='[${n},"profile"]'>Copy and open profile</button>`
      :`<button type="button" class="btn" data-act="copyOutreachMsg" data-ev="click" data-args='[${n}]'>Copy message</button>`}
      ${link?`<button type="button" class="ghost" data-act="copyOutreachMsg" data-ev="click" data-args='[${n}]'>Copy only</button>`:""}
      ${wa?`<button type="button" class="ghost" data-act="copyOutreachMsg" data-ev="click" data-args='[${n},"whatsapp"]'>Open in WhatsApp</button>`:""}
      ${o.email?`<button type="button" class="ghost" data-act="copyOutreachMsg" data-ev="click" data-args='[${n},"email"]'>Open in email</button>`:""}</div>
    <div class="out-done"><div><label class="flabel" for="out-when">Sent on</label><input id="out-when" type="date" aria-label="Sent on" max="${karachiDate()}" value="${karachiDate()}"></div>
      <button type="button" class="ghost" id="out-sent-btn" data-act="markOutreachSent" data-ev="click" data-args='[${n}]'>I sent it</button></div>
    <div class="out-links"><button type="button" class="plain" data-act="resetOutreachMsg" data-ev="click" data-args='[${n}]'>Use the template text again</button><button type="button" class="plain" data-act="openOutreachTemplates" data-ev="click" data-args='[${n}]'>Edit templates</button></div>
  ${foot}`;
}
function outReplyHTML(o,contact){
  const n=numId(o.id),done=o.status==="replied"||o.status==="closed",pick=o.outcome||"",dates=o.statusDates||{};
  const radio=(v,t)=>`<label class="out-pick"><input type="radio" name="out-outcome" value="${v}"${pick===v?" checked":""}><span>${t}</span></label>`;
  const inner=`<label class="flabel" for="out-reply">What did they say?</label><textarea id="out-reply" rows="4" maxlength="1000" placeholder="Paste or type their reply">${esc(o.reply||"")}</textarea>
    <label class="flabel" for="out-reply-when">Reply date</label><input id="out-reply-when" type="date" aria-label="Reply date" max="${karachiDate()}" value="${esc(dates.replied||karachiDate())}">
    <fieldset class="out-picks"><legend class="flabel">What next?</legend>${radio("interested","Interested")}${radio("not_now","Not now")}${radio("no","Not interested")}</fieldset>
    <div id="out-later" hidden><label class="flabel" for="out-revisit">Contact again on</label><input id="out-revisit" type="date" aria-label="Contact again on" min="${addDaysISO(karachiDate(),1)}" value="${esc(o.revisit||addDaysISO(karachiDate(),30))}"></div>
    <label class="out-pick" id="out-never" hidden><input type="checkbox" id="out-stop"${outStopped(o.brand)?" checked":""}><span>They asked me not to write again</span></label>
    <label class="flabel" for="out-next">Next action (optional)</label><input id="out-next" autocomplete="off" maxlength="500" placeholder="E.g. send the example on Monday" value="${esc(o.next_action||"")}">
    <button type="button" class="btn" data-act="saveOutreachReply" data-ev="click" data-args='[${n}]'>Save reply</button>`;
  const after=contact?`<div class="out-links"><button type="button" class="ghost" data-act="openOutreachContact" data-ev="click" data-args='[${n}]'>Open contact</button></div>`
    :o.status==="replied"?`<div class="out-links"><button type="button" class="${pick==="interested"?"btn":"ghost"}" data-act="moveOutreachToContacts" data-ev="click" data-args='[${n}]'>Move to Contacts</button></div>`:"";
  const again=done&&!outStopped(o.brand)&&(o.status==="closed"||o.outcome==="not_now")?`<div class="out-links"><button type="button" class="${isDue(o)?"btn":"ghost"}" data-act="restartOutreach" data-ev="click" data-args='[${n}]'>Write to them again</button></div>`:"";
  return `${after}${again}<details class="out-box" id="out-reply-box"${done&&!pick?" open":""}><summary>${done?"Reply and next step":"They replied"}</summary>${inner}</details>`;
}
function outHistoryHTML(o){
  const d=o.statusDates||{},m=o.messages||{},rows=Object.keys(OUT_STEPS).filter(k=>d[k]).map(k=>[d[k],OUT_STEPS[k],m[k]||""]);
  if(d.replied)rows.push([d.replied,"Reply",o.reply||""]);
  if(d.closed)rows.push([d.closed,"Closed",""]);
  if(!rows.length)return"";
  return `<section class="out-box"><h3>So far</h3><ol class="out-history">${rows.map(([day,name,text])=>`<li><b>${name}</b> <span class="hintline">${esc(outDay(day))}</span>${text?`<p>${esc(text)}</p>`:""}</li>`).join("")}</ol></section>`;
}
function outDetailsHTML(o){
  const n=numId(o.id),f=(k,label,v,attrs="")=>`<div><label class="flabel" for="out-${k}">${label}</label><input id="out-${k}" autocomplete="off" value="${esc(v||"")}" ${attrs}></div>`;
  const users=[...new Set([o.from,...[...document.getElementById("o-from").options].map(x=>x.value||x.textContent)].filter(Boolean))];
  return `<div class="out-grid">${f("brand","Brand",o.brand,'maxlength="200" autocapitalize="off" spellcheck="false"')}${f("person","Person",o.person,'maxlength="120"')}
    ${f("profile","Profile link",o.profile_url,'type="url" inputmode="url" maxlength="500" placeholder="'+esc(outProfile(o)||"https://instagram.com/brand")+'"')}${f("email","Email",o.email,'type="email" maxlength="200"')}
    ${f("phone","Phone or WhatsApp",o.phone,'type="tel" maxlength="40" placeholder="+92 300 1234567"')}${f("website","Website",o.website,'type="url" inputmode="url" maxlength="500"')}
    <div><label class="flabel" for="out-from">Sent from</label><select id="out-from"><option value="">Not set</option>${users.map(u=>`<option${u===o.from?" selected":""}>${esc(u)}</option>`).join("")}</select></div>
    ${o.status==="todo"?"":f("date","First DM date",o.date,'type="date" aria-label="First DM date" max="'+karachiDate()+'"')}</div>
    <label class="flabel" for="out-issue">Main website issue</label><input id="out-issue" autocomplete="off" maxlength="1000" value="${esc(o.website_issue||"")}">
    <label class="flabel" for="out-note">Note</label><textarea id="out-note" rows="3" maxlength="1000">${esc(o.note||"")}</textarea>
    <button type="button" class="btn" data-act="saveOutreachDetails" data-ev="click" data-args='[${n}]'>Save details</button>`;
}
const outVal=k=>document.getElementById("out-"+k)?.value??"";
/* True when something typed in the panel is not saved yet. The message text saves itself. */
function outDirty(id){
  const o=outById(id);if(!o||!sidePanel||!sidePanel.touched||!document.getElementById("out-brand"))return false;
  const same=(k,v)=>!document.getElementById("out-"+k)||outVal(k).trim()===String(v||"").trim();
  return!(same("brand",o.brand)&&same("person",o.person)&&same("profile",o.profile_url)&&same("email",o.email)&&same("phone",o.phone)&&same("website",o.website)
    &&same("issue",o.website_issue)&&same("note",o.note)&&same("reply",o.reply)&&same("next",o.next_action)&&same("issue-now",""));
}
function paintOutreachMsg(){
  const el=document.getElementById("out-msg"),st=document.getElementById("out-msg-state");if(!el||!st)return;
  const gap=el.value.includes(OUT_GAP);
  st.textContent=gap?"Fill in what you noticed before you copy this message.":charCount(el.value)>1000?"Instagram takes up to 1,000 characters in one DM. This one has "+charCount(el.value)+".":charCount(el.value)+" characters";
  st.classList.toggle("out-warn",gap||charCount(el.value)>1000);
}
function paintOutreachOutcome(){
  const v=document.querySelector('[name="out-outcome"]:checked')?.value||"",later=document.getElementById("out-later"),never=document.getElementById("out-never");
  if(later)later.hidden=v!=="not_now";if(never)never.hidden=v!=="no";
}
/* Keeps a changed message with the brand. Text that still equals the template is not stored, so later template changes reach it. */
function saveOutreachDraft(id){
  const o=outById(id),el=document.getElementById("out-msg");if(!o||!el)return true;
  const step=el.dataset.step,text=_str(el.value,2000),plain=outFill(outTemplates()[step],o),next=text.trim()&&text!==plain?text:"";
  if(((o.messages||{})[step]||"")===next)return true;
  const before=JSON.parse(JSON.stringify(o));
  o.messages={...(o.messages||{}),[step]:next};if(!next)delete o.messages[step];if(!Object.keys(o.messages).length)delete o.messages;
  if(!store.set("sm-outreach",outreach)){outRestore(o,before);return false;}
  return true;
}
function saveOutreachIssue(id){
  const v=preserveText(outVal("issue-now")).trim();if(!v||hasBadChars(v)){document.getElementById("out-issue-now")?.focus();return toast("Write what you noticed in a few plain words");}
  const o=outById(id);if(!o)return;const step=outStep(o),el=document.getElementById("out-msg"),typed=el?el.value:"";
  const custom=typed&&typed!==outFill(outTemplates()[step],o);
  if(outChange(id,x=>{x.website_issue=v;if(custom)x.messages={...(x.messages||{}),[step]:typed.split(OUT_GAP).join(v.replace(/[.!?\s]+$/,""))};}))document.getElementById("out-msg")?.focus();
}
function resetOutreachMsg(id){const o=outById(id),el=document.getElementById("out-msg");if(!o||!el)return;
  el.value=outFill(outTemplates()[el.dataset.step],o);saveOutreachDraft(id);paintOutreachMsg();el.focus();}
async function copyOutreachMsg(id,where){
  const o=outById(id),el=document.getElementById("out-msg");if(!o||!el)return;
  const text=el.value.trim();
  if(!text)return toast("Write the message first");
  if(text.includes(OUT_GAP)){const now=document.getElementById("out-issue-now");
    if(now)now.focus();else{el.focus();el.setSelectionRange(el.value.indexOf(OUT_GAP),el.value.indexOf(OUT_GAP)+OUT_GAP.length);}
    return toast("Fill in what you noticed first");}
  saveOutreachDraft(id);
  const go=href=>{const a=document.createElement("a");a.href=href;if(!href.startsWith("mailto:")){a.target="_blank";a.rel="noopener noreferrer";}document.body.appendChild(a);a.click();a.remove();};
  const btn=document.getElementById("out-sent-btn");if(btn)btn.className="btn";
  if(where==="whatsapp")return go(outWhatsApp(o.phone,text));
  if(where==="email")return go("mailto:"+encodeURIComponent(o.email).replace(/%40/g,"@")+"?subject="+encodeURIComponent("About "+o.brand)+"&body="+encodeURIComponent(text));
  let ok=false;
  try{await navigator.clipboard.writeText(text);ok=true;}catch(e){}
  if(!ok){el.select();try{ok=document.execCommand("copy");}catch(e){}}
  if(!ok)return toast("Copy did not work. The text is selected, press Ctrl C");
  toast(where==="profile"?"Message copied. Paste it in their inbox":"Message copied");
  if(where==="profile")go(outProfile(o));
}
function markOutreachSent(id){
  const o=outById(id),el=document.getElementById("out-msg");if(!o||!el)return;
  const step=el.dataset.step,day=outVal("when"),text=_str(el.value,2000).trim(),d=o.statusDates||{},prev=step==="followup2"?d.followup||d.sent:d.sent||"";
  if(!validDate(day)||day>karachiDate())return toast("Enter a date of today or earlier");
  if(step!=="sent"&&prev&&day<prev)return toast(OUT_STEPS[step]+" cannot be before "+outDay(prev));
  if(text.includes(OUT_GAP))return toast("The message still says "+OUT_GAP+". Fill it in first");
  outChange(id,x=>{
    x.messages={...(x.messages||{}),[step]:text};
    x.status=step;x.statusDate=day;
    if(step==="sent"){x.date=day;x.statusDates={sent:day};}else x.statusDates={...(x.statusDates||{sent:x.date}),[step]:day};
  },x=>{const due=outreachDueDate(x);return OUT_STEPS[step]+" marked as sent on "+outDay(day)+(due?". Next reminder "+outDay(due):". No more follow-ups are planned");});
}
/* Text over the limit is refused with a message, never cut */
function outTextFits(issue,note,reply,next){
  if(charCount(preserveText(issue))>1000||charCount(preserveText(note))>1000||charCount(preserveText(reply))>1000||charCount(preserveText(next))>500)
    return toast("Keep the website issue, note and reply within 1,000 characters and the next action within 500. Nothing was saved.");
  return true;
}
async function saveOutreachReply(id){
  const o=outById(id);if(!o)return toast("This brand no longer exists");
  const reply=preserveText(outVal("reply")),next=preserveText(outVal("next")),day=outVal("reply-when"),pick=document.querySelector('[name="out-outcome"]:checked')?.value||"",again=outVal("revisit");
  if(!outTextFits("","",reply,next))return;
  if(hasBadChars(reply)||hasBadChars(next))return toast("This contains hidden control characters. Paste plain text. Nothing was saved.");
  const d=o.statusDates||{},last=d.followup2||d.followup||d.sent||o.date;
  if(!validDate(day)||day>karachiDate())return toast("Enter a reply date of today or earlier");
  if(day<last)return toast("The reply cannot be before your last message on "+outDay(last));
  if(!pick)return toast("Choose what happens next: Interested, Not now or Not interested");
  if(pick==="not_now"&&(!validDate(again)||again<=karachiDate()))return toast("Choose a later date to contact them again");
  const stop=pick==="no"&&!!document.getElementById("out-stop")?.checked;
  if(stop!==outStopped(o.brand)&&(stop||pick==="no")&&!setOutreachStop(o.brand,stop))return;
  if(!outChange(id,x=>{
    x.reply=reply;x.next_action=next;x.outcome=pick;if(pick==="not_now")x.revisit=again;else delete x.revisit;
    x.statusDates={...(x.statusDates||{sent:x.date}),replied:day};delete x.statusDates.closed;
    x.status=pick==="no"?"closed":"replied";if(pick==="no")x.statusDates.closed=day;x.statusDate=day;
  },pick==="interested"?"Reply saved. Move "+o.brand+" to Contacts to work on the deal":pick==="not_now"?"Reply saved. Reminder on "+outDay(again):"Reply saved and brand closed"))return;
  if(contactSync(o))window.OmniContacts?.render?.();
}
/* Later replies and dates also reach the linked contact. */
function contactSync(o){return outContact(o)&&window.OmniContacts?.saveFromOutreach?!!window.OmniContacts.saveFromOutreach(o,{quiet:true}):false;}
async function saveOutreachDetails(id){
  const o=outById(id);if(!o)return toast("This brand no longer exists");
  const brand=readOutreachBrand(outVal("brand"),o.id);if(!brand)return document.getElementById("out-brand")?.focus();
  const extra=readOutreachContact("out-");if(!extra)return;
  const issue=preserveText(outVal("issue")),note=preserveText(outVal("note")),day=document.getElementById("out-date")?outVal("date"):"";
  if(!outTextFits(issue,note,"",""))return;
  if(hasBadChars(issue)||hasBadChars(note))return toast("This contains hidden control characters. Paste plain text. Nothing was saved.");
  const bad=day&&day!==o.date?outDateError(o,day):"";if(bad)return toast(bad);
  const wasStopped=outStopped(o.brand),old=o.brand;
  if(wasStopped&&normSearch(old)!==normSearch(brand)&&!setOutreachStop(brand,true))return;
  if(!outChange(id,x=>{
    x.brand=brand;x.website_issue=issue;x.note=note;x.from=outVal("from");
    ["person","profile_url","website","email","phone"].forEach(k=>{if(extra[k])x[k]=extra[k];else delete x[k];});
    if(day&&day!==x.date)applyOutreachDate(x,day);
  },"Details saved"))return;
  contactSync(outById(id));
}
function outDateError(o,ds){
  if(!validDate(ds))return"Enter a valid date, e.g. 2026-12-09";
  if(ds>karachiDate())return"The DM date cannot be in the future"; /* Cycle 21 (562) */
  /* Cycle 21 (561): DM tareekh follow-up/jawab se aagay nahi jati */
  const later=o.statusDates?Object.entries(o.statusDates).filter(([k,v])=>k!=="sent"&&validDate(v)).map(([,v])=>v):[];
  return later.some(v=>ds>v)?"The DM date must be before the follow-up or reply date":"";
}
function applyOutreachDate(o,ds){o.date=ds;o.statusDates={...(o.statusDates||{}),sent:ds};if(o.status==="sent")o.statusDate=ds;}
function editOutreachNote(id){openOutreach(id,"details");document.getElementById("out-note")?.focus();}
async function editOutreachDate(id){
  const o=outById(id);if(!o)return;
  if(o.status==="todo")return openOutreach(id,"msg");
  const val=await askPrompt("When was the DM sent to "+o.brand+"? Use this format: 2026-12-09",o.date);
  if(val===null)return;
  const ds=val.trim(),bad=outDateError(o,ds);if(bad)return toast(bad);
  outChange(id,x=>applyOutreachDate(x,ds),"DM date for "+o.brand+" set to "+ds+". Follow-ups will be calculated from this date.");
}
async function setOutreachStatus(id,status){
  const o=outById(id);if(!o)return toast("This brand no longer exists");
  if(!OUT_ORDER.includes(status)||o.status===status){renderOutreach();return;}
  if(o.status==="closed"&&status==="sent"
    &&!(await askConfirm(o.brand+" was closed. Did you send a new DM today? Dates will start again from today.",{okLabel:"Yes, start again"}))){
    renderOutreach();return;}
  const was=o.status,today=karachiDate(); /* Cycle 21 (562) */
  outChange(id,o=>{
    if(!o.statusDates||typeof o.statusDates!=="object")o.statusDates={sent:o.date};
    if(was==="todo"){o.date=today;o.statusDates={sent:today};}
    /* Cycle 21 (561): moving back is a correction, the first DM date stays. Only a closed brand starts a new attempt. */
    if(status==="sent"&&was==="closed"){o.date=today;o.statusDates={sent:today};o.statusDate=today;} /* Cycle 30 (754) */
    else if(status==="sent"){o.date=o.statusDates.sent||o.date;o.statusDates.sent=o.date;o.statusDate=o.date;}
    else{
      const back=OUT_ORDER.indexOf(status)<OUT_ORDER.indexOf(was);
      const when=back&&validDate(o.statusDates[status])?o.statusDates[status]:today;
      o.statusDates[status]=when;o.statusDate=when;}
    if(status!=="replied"&&status!=="closed"){delete o.outcome;delete o.revisit;}
    o.status=status;
  },x=>x.brand+": "+OUT_LABEL[status]+" ("+x.statusDate+")");
  if(status==="replied"&&outById(id)?.status==="replied")openOutreach(id,"reply");
}
/* Cycle 17 (470): a new attempt starts with fresh dates */
async function restartOutreach(id){
  const o=outById(id);if(!o)return toast("This brand no longer exists");
  const old="Earlier attempt, first DM "+outDay(o.date)+(o.reply?". Reply: "+o.reply.replace(/[.\s]+$/,""):"")+".",note=[o.note,old].filter(Boolean).join("\n"),today=karachiDate();
  outChange(id,x=>{
    if(charCount(note)<=1000){x.note=note;x.reply="";}
    x.next_action="";x.status="todo";x.date=today;x.statusDate=today;delete x.outcome;delete x.revisit;delete x.messages;
    x.statusDates={};}, o.brand+" is ready for a new first DM"+(o.reply&&charCount(note)<=1000?". The earlier reply is in the note":""));
  openOutreach(id,"msg");
}
async function stopOutreach(id){
  const o=outById(id);if(!o)return;
  if(!setOutreachStop(o.brand,true))return;
  outChange(id,()=>{});
  toast(o.brand+" will not be contacted. Reminders are off",()=>allowOutreachBrand(o.brand,true));
}
async function allowOutreach(id){const o=outById(id);if(o)await allowOutreachBrand(o.brand);}
async function allowOutreachBrand(brand,sure){
  if(!sure&&!(await askConfirm("Did "+brand+" agree to be contacted again? Reminders and message text will come back.",{okLabel:"Allow contact"})))return;
  if(!setOutreachStop(brand,false))return;
  const o=outreach.find(x=>normSearch(x.brand)===normSearch(brand));
  if(o)outChange(o.id,()=>{});else renderOutreach();
  toast(brand+" can be contacted again");
}
function delOutreach(id){const i=outreach.findIndex(x=>x.id===id);if(i<0)return;
  const removed=outreach[i];outreach.splice(i,1);
  if(!store.set("sm-outreach",outreach)){outreach.splice(i,0,removed);return;}
  if(sidePanel&&sidePanel.key==="brand:"+id)closeSidePanel(true);
  preserveFocus(()=>{renderOutreach();renderDash();});
  toast(removed.brand+" deleted",()=>{outreach.splice(Math.min(i,outreach.length),0,removed);
    if(store.set("sm-outreach",outreach)){renderOutreach();renderDash();}});}

/* ---- Outreach and Contacts keep a link to each other ---- */
function outContact(o){
  const crm=window.OmniContacts;if(!o.contact_id||!crm||typeof crm.get!=="function")return null;
  return crm.get(o.contact_id);
}
/* Two contacts became one: brands linked to the old entry now point to the kept one. Returns the changed rows for Undo. */
function relinkOutreachContact(from,to,only){
  const rows=outreach.filter(o=>o.contact_id===from&&(!only||only.includes(o.id)));if(!rows.length)return[];
  rows.forEach(o=>{o.contact_id=to;});
  if(!store.set("sm-outreach",outreach)){rows.forEach(o=>{o.contact_id=from;});return[];}
  return rows.map(o=>o.id);
}
function openOutreachContact(id){
  const o=outById(id),c=o&&outContact(o);if(!c)return toast("This contact is no longer in Contacts");
  closeSidePanel(true).then(()=>window.OmniContacts.openContact(c.id));
}
function moveOutreachToContacts(id){
  const o=outById(id),crm=window.OmniContacts;if(!o)return toast("This brand no longer exists");
  if(!crm||typeof crm.saveFromOutreach!=="function")return toast("Contacts did not load. Refresh the page and try again");
  const res=crm.saveFromOutreach(o);if(!res)return;
  if(!outChange(id,x=>{x.contact_id=String(res.contact.id);}))return;
  toast(res.created?o.brand+" added to Contacts with its messages, reply and note":o.brand+" was already in Contacts. The outreach history was added to it",()=>{
    res.undo();outChange(id,x=>{delete x.contact_id;});});
}

/* ---- Message templates ---- */
function openOutreachTemplates(id){
  const now=outTemplates();
  openSidePanel("Message templates",`<p class="sub">These texts fill the message box of each brand. {name}, {brand} and {issue} are replaced for you. A message you already changed for one brand stays as it is.</p>
    ${Object.keys(OUT_STEPS).map(k=>`<div class="out-box"><label class="flabel" for="out-tpl-${k}">${OUT_STEPS[k]}</label><textarea id="out-tpl-${k}" rows="7" maxlength="2000">${esc(now[k])}</textarea>
      <div class="out-links"><button type="button" class="plain" data-act="resetOutreachTemplate" data-ev="click" data-args='["${k}"]'>Put back the original text</button></div></div>`).join("")}
    <div class="out-links"><button type="button" class="btn" data-act="saveOutreachTemplates" data-ev="click" data-args='[${numId(id)}]'>Save templates</button>${numId(id)?`<button type="button" class="ghost" data-act="openOutreach" data-ev="click" data-args='[${numId(id)},"msg"]'>Back to brand</button>`:""}</div>`,
    {key:"templates",isDirty:()=>!!sidePanel?.touched&&Object.keys(OUT_STEPS).some(k=>outVal("tpl-"+k)!==now[k])});
}
function resetOutreachTemplate(k){const el=document.getElementById("out-tpl-"+k);if(!el)return;el.value=OUT_TEMPLATES[k];if(sidePanel)sidePanel.touched=true;el.focus();}
function saveOutreachTemplates(id){
  const next={};
  for(const k of Object.keys(OUT_STEPS)){const v=outVal("tpl-"+k);
    if(!hasVisible(v)||hasBadChars(v)){document.getElementById("out-tpl-"+k)?.focus();return toast(OUT_STEPS[k]+" needs some plain text");}
    if(v!==OUT_TEMPLATES[k])next[k]=_str(v,2000);}
  if(!store.set("sm-outreach-templates",next))return;
  if(outById(id))openOutreach(id,"msg");else closeSidePanel(true);
  toast("Templates saved");
}

// ---- Unified inbox (140): comments/DM aik jagah ----
function renderInboxAccountSelect(keep){
  const sel=document.getElementById("in-account");if(!sel)return;
  const plat=document.getElementById("in-platform").value;
  const cur=keep?sel.value:"";
  const accounts=accountsForPlatform(plat);
  if(cur&&!accounts.includes(cur))accounts.push(cur);
  sel.innerHTML='<option value="">No account selected</option>'
    +accounts.map(h=>`<option value="${esc(h)}">${esc(h)}</option>`).join("");
  sel.value=cur&&accounts.includes(cur)?cur:(accounts.includes(defaultAccountFor(plat))?defaultAccountFor(plat):"");
}
window.__renderInboxAccount=renderInboxAccountSelect;
/* One way in for a message or comment, typed by hand or taken from a connected source. */
function logInboxRow(r){
  if(inbox.length>=5000)return {ok:false,error:"Inbox is at the 5,000-message limit. Delete some older messages first."}; /* Cycle 34 (853) */
  const row=sanitizeInbox([{...r,id:uid()}])[0];
  if(!row)return {ok:false,error:"There is no text to save."};
  if(row.kind==="comment"&&!row.post_id){const p=postByWords(row.platform,row.post);if(p)row.post_id=p.id;}
  inbox.unshift(row);
  if(!store.set("sm-inbox",inbox)){inbox.shift();return {ok:false,error:""};}
  return {ok:true,row};
}
/* A button for a comment read from a connected source: adds it to the list here, and after that opens it. */
function keepCommentButton({at,...r}){
  const day=Number.isFinite(Date.parse(at))?new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Karachi",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date(at)):karachiDate();
  r.received_at=day>karachiDate()?karachiDate():day;
  const b=document.createElement("button"),like=sanitizeInbox([{...r,kind:"comment",id:uid()}])[0];
  if(!like)return "";
  const find=()=>inbox.find(x=>["kind","platform","sender","message","post"].every(k=>x[k]===like[k]));
  const paint=()=>{b.textContent=find()?"Open in the list":"Add to the list";};
  b.type="button";b.className="ghost small keep-comment";paint();
  b.addEventListener("click",()=>{
    const known=find();
    if(known){resetInboxFilters("comment");inboxPlat.comment="";openInboxChat(known.id,"comment");
      document.getElementById("inbox-workspace-comment")?.scrollIntoView({block:"nearest"});return;}
    const saved=logInboxRow({...r,kind:"comment"});
    if(!saved.ok){if(saved.error)toast(saved.error);return;}
    renderInbox();renderNavCounts();paint();toast("Added to your comments");
  });
  return b;
}
/* The posts a comment can belong to: published first, newest first. */
const postTitle=p=>sliceChars(String(effectiveVariant(p)||"").trim().split("\n")[0],120).trim();
/* The post a comment names by its first words, when exactly one post fits. */
function postByWords(platform,words){
  const fold=v=>searchFold(String(v||"")).replace(/\s+/g," ").trim(),w=fold(words).replace(/(?:…|\.\.\.)$/,"").trim();
  if(w.length<8)return null;
  const hits=posts.filter(p=>p.platform===platform&&fold(effectiveVariant(p)).startsWith(w));
  return hits.length===1?hits[0]:null;
}
function inboxPostOptions(platform,current){
  const rows=posts.filter(p=>p.platform===platform)
    .sort((a,b)=>(b.status==="posted")-(a.status==="posted")||String(b.date||"").localeCompare(String(a.date||""))).slice(0,100);
  const cur=posts.find(p=>p.id===current);if(cur&&!rows.includes(cur))rows.unshift(cur);
  return rows.map(p=>`<option value="${numId(p.id)}"${p.id===current?" selected":""}>${esc(charCount(postTitle(p))>40?sliceChars(postTitle(p),38).trim()+"…":postTitle(p))}${p.date?" ("+esc(inboxWhen(p.date))+")":""}</option>`).join("");
}
function paintInboxLogForm(){
  const kind=document.getElementById("in-kind"),sel=document.getElementById("in-post"),when=document.getElementById("in-when");
  if(!kind||!sel||!when)return;
  const comment=kind.value==="comment",keep=sel.value;
  document.getElementById("in-post-wrap").hidden=!comment;
  sel.innerHTML='<option value="">Not sure yet</option>'+inboxPostOptions(document.getElementById("in-platform").value,0)+'<option value="other">Another post</option>';
  if([...sel.options].some(o=>o.value===keep))sel.value=keep;
  document.getElementById("in-post-other").hidden=sel.value!=="other";
  when.max=karachiDate();if(!when.value||when.value>when.max)when.value=when.max;
  const sum=document.querySelector("#in-add>summary"),lbl=document.querySelector('label[for="in-message"]');
  if(sum)sum.textContent=comment?"Log a comment":"Log a message";
  if(lbl)lbl.textContent=comment?"Comment":"Message";
}
function addInbox(another){
  const msgEl=document.getElementById("in-message");
  const message=msgEl.value; /* Cycle 32 (799) */
  const kind=(document.getElementById("in-kind")||{}).value==="comment"?"comment":"dm",noun=kind==="comment"?"comment":"message";
  if(!hasVisible(message)){msgEl.focus();return toast(kind==="comment"?"Enter the comment they wrote":"Enter the message they sent");} /* Cycle 30 (753) */
  if(charCount(message)>5000||charCount(document.getElementById("in-sender").value.trim())>120) /* Cycle 18 (490) */
    return toast("Keep the "+noun+" within 5,000 characters and the sender name within 120"); /* Cycle 14 (384) */
  if(hasBadChars(message)||hasBadChars(document.getElementById("in-sender").value)) /* Cycle 36 (878) */
    return toast("The message or name contains hidden control characters. Paste plain text.");
  const inAccount=(document.getElementById("in-account")||{}).value||"";
  if(charCount(inAccount)>120) /* Cycle 18 (490) */return toast("Keep the account within 120 characters");
  /* Cycle 37 (905): sender/account wahi shakl jo backend maanta
     hai, warna local save hokar sync gir jata tha */
  const senderVal=document.getElementById("in-sender").value.trim();
  if(senderVal&&(linkLikeAccount(senderVal)||/^@+$/.test(senderVal)||invisibleHandle(senderVal)
      ||(senderVal.startsWith("@")&&badHandleShape(senderVal))))
    return toast("Enter only a name or @handle for the sender, not a full link or just @");
  if(inAccount.trim()&&(linkLikeAccount(inAccount)||badHandleShape(inAccount)||/^@+$/.test(inAccount.trim())||invisibleHandle(inAccount)))
    return toast("Enter only a username for the account, not a link or just @");
  const day=(document.getElementById("in-when")||{}).value||karachiDate();
  if(!validDate(day)||day>karachiDate())return toast("Choose the day it arrived. It cannot be in the future."); /* Cycle 21 (562) */
  const pick=(document.getElementById("in-post")||{}).value||"",picked=kind==="comment"?posts.find(p=>String(p.id)===pick):null;
  const post=picked?postTitle(picked):kind==="comment"&&pick==="other"?document.getElementById("in-post-other").value.trim():"";
  if(charCount(post)>120||hasBadChars(post))return toast("Keep the name of the post within 120 plain characters");
  const saved=logInboxRow({platform:document.getElementById("in-platform").value,account:inAccount,sender:senderVal,message:message,kind,
    post,post_id:picked?picked.id:0,received_at:day});
  if(!saved.ok){if(saved.error)toast(saved.error);return;}
  const added=saved.row;
  msgEl.value="";document.getElementById("in-sender").value="";
  if(another===true)document.getElementById("in-sender").focus();
  else{const addDet=document.getElementById("in-add");if(addDet)addDet.open=false;}
  /* A new entry must not be hidden by a search or filter that is still on. */
  if(inboxPlat[kind]&&inboxPlat[kind]!==added.platform)inboxPlat[kind]="";
  resetInboxFilters(kind);
  if(!inboxIsMobile())inboxOpen[kind]=added.id;
  renderInbox();renderNavCounts();toast(added.kind==="comment"?"Added to Comments":"Added to Messages");
  if(another!==true){
    const row=document.querySelector("#"+INBOX_PANES[kind].list+' [data-id="'+numId(added.id)+'"]');
    (row&&row.checkVisibility()?row:document.querySelector(".section.active .inbox-log-btn"))?.focus({preventScroll:true});
  }
}
/* Where each platform lets you send the reply. Public inbox pages only, no account data. */
const PLATFORM_INBOX={"Instagram":"https://www.instagram.com/direct/inbox/","Facebook Page":"https://business.facebook.com/latest/inbox","Facebook Group":"https://www.facebook.com/messages/","X (Twitter)":"https://x.com/messages","LinkedIn Profile":"https://www.linkedin.com/messaging/","LinkedIn Page":"https://www.linkedin.com/messaging/","YouTube":"https://studio.youtube.com/","TikTok":"https://www.tiktok.com/messages","Threads":"https://www.threads.net/","Pinterest":"https://www.pinterest.com/notifications/","Reddit":"https://www.reddit.com/message/inbox/","WhatsApp Business":"https://web.whatsapp.com/","WhatsApp":"https://web.whatsapp.com/","Telegram Channel":"https://web.telegram.org/","Bluesky":"https://bsky.app/messages","Discord":"https://discord.com/channels/@me"};
const PLATFORM_COMMENTS={"Instagram":"https://www.instagram.com/accounts/activity/","Facebook Page":"https://business.facebook.com/latest/inbox","Facebook Group":"https://www.facebook.com/notifications/","X (Twitter)":"https://x.com/notifications","LinkedIn Profile":"https://www.linkedin.com/notifications/","LinkedIn Page":"https://www.linkedin.com/notifications/","YouTube":"https://studio.youtube.com/","TikTok":"https://www.tiktok.com/tiktokstudio/comment","Threads":"https://www.threads.net/activity","Pinterest":"https://www.pinterest.com/notifications/","Reddit":"https://www.reddit.com/notifications","Bluesky":"https://bsky.app/notifications","Mastodon":"https://mastodon.social/notifications"};
const inboxLink=(platform,kind)=>(kind==="comment"?PLATFORM_COMMENTS[platform]:PLATFORM_INBOX[platform])||PLATFORM_INBOX[platform]||"";
let inboxView="dm";
function setInboxView(v){inboxView=["dm","comment"].includes(v)?v:"all";
  document.querySelectorAll('#nav button[data-s="inbox"]').forEach(b=>{const on=(b.dataset.view==="comment")===(inboxView==="comment");
    b.classList.toggle("active",on);if(on)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current");});
  renderInbox();}
/* Messages (direct messages) and Comments are two symmetric Master-Detail workspaces over the same saved inbox. */
const INBOX_PANES={
  dm:{section:"s-inbox",workspace:"inbox-workspace-dm",detail:"inbox-detail-dm",sources:"inbox-sources",rail:"inbox-rail",list:"inbox-list",count:"in-count",search:"in-search",filter:"in-filter",noun:["message","messages"]},
  comment:{section:"s-comments",workspace:"inbox-workspace-comment",detail:"inbox-detail-comment",sources:"comments-sources",rail:"cm-rail",list:"cm-list",count:"cm-count",search:"cm-search",filter:"cm-filter",noun:["comment","comments"]}
};
const inboxPlat={dm:"",comment:""},inboxLastView={};
/* Platform names as people say them, for buttons that open the site. */
const siteName=p=>({"Facebook Page":"Facebook","Facebook Group":"Facebook","LinkedIn Profile":"LinkedIn","LinkedIn Page":"LinkedIn","X (Twitter)":"X","WhatsApp Business":"WhatsApp","Telegram Channel":"Telegram"})[p]||p;
/* Comment to DM lives in comment-dm-inbox.js: it knows which comments asked for a message. */
const commentDm=kind=>kind==="comment"&&window.OmniCommentDmInbox||null;
function resetInboxFilters(kind){
  ["search","filter"].forEach(k=>{const el=document.getElementById(INBOX_PANES[kind][k]);if(el)el.value="";});
  commentDm(kind)?.setFilter(false);
}
function clearInboxFilters(kind){
  kind=kind==="comment"?"comment":"dm";inboxPlat[kind]="";resetInboxFilters(kind);renderInbox();
  document.getElementById(INBOX_PANES[kind].search)?.focus({preventScroll:true});
}
function inboxIsMobile(){return window.innerWidth<960||document.documentElement.classList.contains("phone-shell");}
function inboxRailPlatforms(kind){
  const seen=new Set(inbox.map(x=>x.platform));
  ["Instagram","Facebook Page","LinkedIn Profile","YouTube","TikTok","X (Twitter)"].forEach(n=>seen.add(n));
  if(typeof connections!=="undefined")connections.forEach(c=>c.platform&&seen.add(c.platform));
  if(inboxPlat[kind])seen.add(inboxPlat[kind]);
  const known=PLATFORM_DEFS.map(d=>d.name).filter(n=>seen.has(n));
  [...seen].forEach(n=>{if(n&&!known.includes(n))known.push(n);});
  return known;
}
function renderInboxRail(kind){
  const cfg=INBOX_PANES[kind],rail=document.getElementById(cfg.rail);if(!rail)return;
  const inView=inbox.filter(x=>(kind==="comment")===(x.kind==="comment"));
  const cnt=name=>{const rows=name?inView.filter(x=>x.platform===name):inView;return {n:rows.length,fresh:rows.filter(x=>x.status==="new").length};};
  const btn=(name,label,icon)=>{const c=cnt(name),on=inboxPlat[kind]===name;
    return `<button type="button" class="inbox-chip${on?" on":""}${c.n?"":" idle"}" aria-pressed="${on}" data-act="setInboxPlatform" data-ev="click" data-args='${esc(JSON.stringify([name,kind]))}'>`
      +`<span class="inbox-chip-ico" aria-hidden="true">${icon}</span><span class="inbox-chip-name">${esc(label)}</span>`
      +(c.fresh?`<span class="inbox-chip-n new" title="${c.fresh} new">${c.fresh}</span>`:c.n?`<span class="inbox-chip-n">${c.n}</span>`:"")+`</button>`;};
  const allIcon='<svg class="plat-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/></svg>';
  rail.innerHTML=btn("","All",allIcon)+inboxRailPlatforms(kind).map(n=>btn(n,n,platChip(n))).join("");
}
function setInboxPlatform(name,kind){
  kind=kind==="comment"?"comment":"dm";
  inboxPlat[kind]=inboxPlat[kind]===name?"":String(name||"");
  inboxOpen[kind]=null;
  const sel=document.getElementById("in-platform");
  if(kind==="dm"&&inboxPlat.dm&&sel&&[...sel.options].some(o=>o.value===inboxPlat.dm)){sel.value=inboxPlat.dm;sel.dispatchEvent(new Event("change"));}
  renderInbox();
}
/* Reactions: platform-native reactions for comments, familiar quick emoji reactions for DMs. */
const _FB=[["like","Like"],["love","Love"],["care","Care"],["haha","Haha"],["wow","Wow"],["sad","Sad"],["angry","Angry"]];
const _LI=[["like","Like"],["celebrate","Celebrate"],["support","Support"],["love","Love"],["insightful","Insightful"],["funny","Funny"]];
const _LK=[["like","Like"]];
const DM_REACTIONS=[["heart","Heart"],["like","Like"],["haha","Haha"],["wow","Wow"],["fire","Fire"]];
const PLATFORM_REACTIONS={"Instagram":_LK,"Facebook Page":_FB,"Facebook Group":_FB,"LinkedIn Profile":_LI,"LinkedIn Page":_LI,
  "YouTube":[["like","Like"],["dislike","Dislike"],["heart","Heart"]],"TikTok":_LK,"X (Twitter)":_LK,"Threads":_LK,"Bluesky":_LK,"Mastodon":[["fav","Favourite"]],
  "Reddit":[["up","Upvote"],["down","Downvote"]],"Pinterest":[["love","Love"],["idea","Good idea"],["wow","Wow"],["thanks","Thanks"],["haha","Haha"]]};
const REACTION_EMOJI={like:"👍",dislike:"👎",heart:"❤️",love:"😍",care:"🥰",haha:"😂",wow:"😮",sad:"😢",angry:"😡",celebrate:"🎉",support:"🤝",insightful:"💡",funny:"😄",fav:"⭐",up:"⬆️",down:"⬇️",idea:"💡",thanks:"🙏",fire:"🔥"};
const QUICK_REPLIES={
  dm:["Thanks, I will send the details now.","Which day works for a quick call?","Got it. I will update you today."],
  comment:["Thank you so much.","Please send us a message and we will share the details.","Glad you like it."]
};
/* The team's own saved replies are written once, in WhatsApp, and work here too. */
const savedReplyList=()=>_arr(store.get("sm-wa-saved-replies",[])).filter(r=>r&&typeof r.title==="string"&&typeof r.body==="string"&&r.title.trim()&&r.body.trim());
const quickReplies=kind=>[...(QUICK_REPLIES[kind]||QUICK_REPLIES.dm).map(t=>({label:t,text:t})),
  ...savedReplyList().filter(r=>kind!=="comment"||r.body.length<=200).slice(0,12).map(r=>({label:r.title.trim(),text:r.body.trim(),saved:true}))];
const reactionsForItem=(x,kind)=>kind==="comment"?(PLATFORM_REACTIONS[x.platform]||_LK):DM_REACTIONS;
const reactionLabel=(platform,key,kind)=>{
  if(!key)return "";
  const pool=kind==="dm"?DM_REACTIONS:[...(PLATFORM_REACTIONS[platform]||[]),...DM_REACTIONS];
  const hit=pool.find(r=>r[0]===key);
  if(hit)return hit[1];
  return Object.values(REACTION_EMOJI).includes(key)?key:"";
};
const reactionEmoji=key=>REACTION_EMOJI[key]||(Object.values(REACTION_EMOJI).includes(key)?key:"");
const inboxOpen={dm:null,comment:null};
const MONTHS_SHORT=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
function inboxWhen(d){const t=karachiDate();if(!d)return "";if(d===t)return "Today";if(d===addDaysISO(t,-1))return "Yesterday";
  return MONTHS_SHORT[+d.slice(5,7)-1]+" "+(+d.slice(8,10))+(d.slice(0,4)!==t.slice(0,4)?", "+d.slice(0,4):"");}
const inboxBadge=x=>`<span class="badge ${x.status==="replied"?"posted":x.status==="closed"?"closed":x.status==="new"?"ready":"draft"}">${INBOX_LABEL[x.status]||esc(x.status)}</span>`;
function inboxRowHTML(x,kind,isActive,dm){
  const reEmoji=reactionEmoji(x.reaction),reLbl=reactionLabel(x.platform,x.reaction,kind);
  const statusPill=x.status==="replied"||x.status==="closed"?inboxBadge(x):"";
  return `<button type="button" class="inbox-item${x.status==="new"?" unread":""}${isActive?" active":""}" data-id="${numId(x.id)}" data-act="openInboxChat" data-ev="click" data-args='[${numId(x.id)},"${kind}"]'${isActive?' aria-current="true"':""} aria-label="Open conversation with ${esc(x.sender||x.platform)}">
    <span class="inbox-item-ava">${avaChip(x.sender||x.platform)}<span class="inbox-item-plat-badge" aria-hidden="true">${platChip(x.platform)}</span></span>
    <span class="inbox-item-main">
      <span class="inbox-item-top"><span class="inbox-item-sender"><b>${esc(x.sender||"Unknown sender")}</b>${x.status==="new"?'<span class="inbox-unread-dot" role="img" aria-label="Unread"></span>':""}</span><span class="inbox-item-when">${esc(inboxWhen(x.received_at))}</span></span>
      ${inboxPostName(x)?`<span class="inbox-item-post">${esc(inboxPostName(x))}</span>`:""}
      <span class="inbox-item-text">${esc(x.message)}</span>
      ${x.draft&&x.draft!==x.reply?`<span class="inbox-item-reply inbox-item-draft"><b>Draft:</b> ${esc(x.draft)}</span>`:x.reply?`<span class="inbox-item-reply"><b>You:</b> ${esc(x.reply)}</span>`:""}
      <span class="inbox-item-meta">${dm?dm.tag(x):""}<span class="inbox-item-acct">${esc(x.account||x.platform)}</span>${statusPill}${reEmoji||reLbl?`<span class="inbox-item-react" title="${esc(reLbl||"Reacted")}">${esc(reEmoji||reLbl)}</span>`:""}</span>
    </span></button>`;
}
/* A person in Messages or Comments becomes a contact through the CRM, never through a second list. */
function inboxPerson(x){
  const name=String(x.sender||"").trim(),comment=x.kind==="comment";
  return {name,handle:name.startsWith("@")?name:"",channel:x.platform||"Instagram",source:comment?"Comments":"Messages",
    utmSource:String(x.platform||"instagram").toLowerCase(),tags:["inbox",comment?"comment":"dm"],
    note:(comment?"Comment: ":"DM: ")+String(x.message||"").slice(0,180)};
}
function inboxContact(x){const crm=window.OmniContacts;return crm&&crm.createFinder&&String(x.sender||"").trim()?crm.createFinder()(inboxPerson(x)):null;}
function openInboxContact(id){
  const x=inbox.find(i=>i.id===id),crm=window.OmniContacts;if(!x||!crm)return;
  const saved=inboxContact(x);
  if(saved){openSection("contacts");return crm.openContact(saved.id);}
  const r=crm.saveManualSource(inboxPerson(x));
  if(!r.ok)return toast(r.reason==="capacity"?"Contacts is full. Export and remove older entries first.":r.reason==="quota"?"Browser storage is full. The contact was not saved.":"The contact could not be saved. Check that this browser allows storage.");
  const kind=x.kind==="comment"?"comment":"dm";
  renderInboxPane(kind);
  toast(x.sender+" saved to Contacts as a lead");
}
const inboxMine=(r,past,acts)=>`<div class="bubble-group out"><div class="bubble out${past?" past":""}"><p>${esc(r.text)}</p><span class="bubble-meta">You · saved${r.at?" "+esc(inboxWhen(r.at)):""}</span></div>${acts||""}</div>`;
function inboxChatHTML(x,kind,dm){
  const id=numId(x.id),comment=kind==="comment",editing=x.editing!==undefined&&!!x.reply,site=siteName(x.platform),link=inboxLink(x.platform,kind),known=inboxContact(x);
  const reacts=reactionsForItem(x,kind);
  const accts=["",...accountsForPlatform(x.platform)];if(x.account&&!accts.includes(x.account))accts.push(x.account);
  const history=inbox.filter(y=>y.id!==x.id&&(kind==="comment")===(y.kind==="comment")&&y.sender&&y.sender===x.sender&&y.platform===x.platform)
    .sort((a,b)=>String(a.received_at||"").localeCompare(String(b.received_at||"")));
  const activeEmoji=reactionEmoji(x.reaction);
  const quickList=quickReplies(kind);
  const ico=d=>'<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="'+d+'"/></svg>';
  const copyIco=ico("M9 9h11v11H9zM5 15H4V4h11v1"),aiIco=ico("M10 4l1.8 4.7L16.5 10.5l-4.7 1.8L10 17l-1.8-4.7L3.5 10.5l4.7-1.8zM18 14l.9 2.1L21 17l-2.1.9L18 20l-.9-2.1L15 17l2.1-.9z");
  return `<div class="chat" data-chat-kind="${kind}" data-chat-id="${id}">
    <div class="chat-head">
      <div class="chat-head-left">
        <button type="button" class="plain chat-back" data-act="closeInboxChat" data-ev="click" data-args='["${kind}"]' aria-label="Back to list"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><path d="M15 18l-6-6 6-6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Back</span></button>
        <div class="chat-id">
          <span class="inbox-item-ava">${avaChip(x.sender||x.platform)}<span class="inbox-item-plat-badge" aria-hidden="true">${platChip(x.platform)}</span></span>
          <div class="chat-who">
            <div class="chat-name"><h3 id="chat-title-${kind}" tabindex="-1">${esc(x.sender||"Unknown sender")}</h3>${inboxBadge(x)}</div>
            <span class="chat-sub"><span>${esc(x.platform)}</span><span class="chat-sep" aria-hidden="true">·</span><select class="chat-account" aria-label="Account that received this" data-act="setInboxAccount" data-ev="change" data-args='[${id},"$this"]'>${accts.map(a=>`<option value="${esc(a)}"${a===x.account?" selected":""}>${a?esc(a):"Select account"}</option>`).join("")}</select></span>
          </div>
        </div>
      </div>
      <div class="chat-head-acts">
        <button type="button" class="${x.status==="closed"?"ghost":"btn"} small chat-done" data-act="setInboxStatus" data-ev="click" data-args='[${id},"${x.status==="closed"?"read":"closed"}"]'>${x.status==="closed"?"Reopen":"Mark done"}</button>
        ${x.status!=="new"?`<button type="button" class="ghost small chat-act-sub" data-act="setInboxStatus" data-ev="click" data-args='[${id},"new"]' title="Mark as unread">Mark unread</button>`:""}
        ${String(x.sender||"").trim()?`<button type="button" class="ghost small chat-act-contact${known?" saved":""}" data-act="openInboxContact" data-ev="click" data-args='[${id}]'${known?` title="Open in Contacts" aria-label="Contact saved. Open ${esc(x.sender)} in Contacts"`:""}>${known?ico("M5 12.5l4.5 4.5L19 7.5")+"Contact saved":"Save contact"}</button>`:""}
        <button type="button" class="plain small danger chat-act-del" data-act="delInbox" data-ev="click" data-args='[${id}]' title="Delete">Delete</button>
      </div>
    </div>
    ${comment?`<div class="chat-context"><span class="chat-context-k">Post</span>${inboxPicking===x.id
      ?`<select id="chat-post-pick" aria-label="Which post is this comment on?" data-act="setInboxPost" data-ev="change" data-args='[${id},"$value"]'><option value="">Not sure yet</option>${inboxPostOptions(x.platform,x.post_id||0)}<option value="other"${x.post&&!x.post_id?" selected":""}>${x.post&&!x.post_id?esc(sliceChars(x.post,60)):"Another post"}</option></select>`
      :`<b class="chat-context-v">${esc(inboxPostName(x)||"Not linked to a post yet")}</b>`}<button type="button" class="plain small chat-context-edit" data-act="pickInboxPost" data-ev="click" data-args='[${id}]'>${inboxPicking===x.id?"Close":inboxPostName(x)?"Change":"Choose the post"}</button></div>`
      :x.post?`<div class="chat-context"><span class="chat-context-k">Context</span><b class="chat-context-v">${esc(x.post)}</b></div>`:""}
    <div class="chat-body">
      ${history.map(h=>`<div class="bubble in past"><p>${esc(h.message)}</p><span class="bubble-meta">${esc(h.sender||"Them")} · ${esc(inboxWhen(h.received_at))}</span></div>`
        +[..._arr(h.earlier),...(h.reply?[{text:h.reply,at:h.reply_at}]:[])].map(r=>inboxMine(r,true)).join("")).join("")}
      <div class="bubble-group in">
        <div class="bubble in"><p>${esc(x.message)}</p><span class="bubble-meta">${esc(x.sender||"Unknown sender")} · ${esc(inboxWhen(x.received_at))}${activeEmoji?` <span class="bubble-react-pill" role="img" aria-label="Reacted ${esc(activeEmoji)}">${esc(activeEmoji)}</span>`:""}</span></div>
        ${reacts.length?`<div class="chat-react" role="group" aria-label="React to this ${kind==="comment"?"comment":"message"}">${reacts.map(r=>`<button type="button" class="chat-react-btn" aria-pressed="${x.reaction===r[0]}" data-act="setInboxReaction" data-ev="click" data-args='[${id},"${r[0]}"]' title="${esc(r[1])}" aria-label="${esc(r[1])}"><span aria-hidden="true">${REACTION_EMOJI[r[0]]||""}</span>${kind==="comment"?`<span>${esc(r[1])}</span>`:""}</button>`).join("")}</div>`:""}
      </div>
      ${dm?dm.card(x):""}
      ${_arr(x.earlier).map(r=>inboxMine(r,true)).join("")}
      ${x.reply?inboxMine({text:x.reply,at:x.reply_at},false,`<div class="bubble-acts">
          <button type="button" class="plain small" data-act="copyInboxReply" data-ev="click" data-args='[${id}]'>Copy</button>
          ${link?`<a class="plain small" href="${esc(link)}" target="_blank" rel="noopener noreferrer">Open ${esc(site)}</a>`:""}
          <button type="button" class="plain small" data-act="editInboxReply" data-ev="click" data-args='[${id},"${kind}"]'>Edit</button>
          <button type="button" class="plain small danger" data-act="clearInboxReply" data-ev="click" data-args='[${id}]'>Remove</button>
        </div>`):""}
    </div>
    <div class="chat-compose-wrap">
      ${editing?`<div class="chat-editing"><span>Changing your saved reply</span><button type="button" class="plain small" data-act="cancelInboxEdit" data-ev="click" data-args='[${id}]'>Cancel</button></div>`:""}
      <div class="chat-quick-replies" role="group" aria-label="Quick replies">
        ${quickList.map(q=>`<button type="button" class="chat-qr-chip${q.saved?" own":""}" data-act="insertInboxQuickReply" data-ev="click" data-args='${esc(JSON.stringify([kind,q.text]))}'${q.saved?` title="${esc(q.text)}"`:""}>${esc(q.label)}</button>`).join("")}
      </div>
      <div class="chat-compose">
        <textarea id="chat-reply-${kind}" rows="2" autocomplete="off" aria-label="Write your reply" aria-describedby="chat-state-${kind}" placeholder="${comment?"Write a public reply…":"Write a reply…"}" data-chat-id="${id}" data-chat-kind="${kind}">
${esc(x.draft||"")}</textarea>
        <button type="button" class="btn chat-send-btn" data-act="saveInboxReply" data-ev="click" data-args='[${id},"${kind}",false]' title="Save the reply here and copy it">${copyIco}<span>Save and copy</span></button>
      </div>
      <p class="meta-text chat-state" id="chat-state-${kind}" role="status"></p>
      <div class="chat-compose-foot">
        <button type="button" class="ghost small chat-ai-btn" id="chat-ai-${kind}" data-act="writeInboxReplyAi" data-ev="click" data-args='[${id},"${kind}"]'>${aiIco}<span>Reply with AI</span></button>
        ${link?`<button type="button" class="ghost small chat-open-btn" data-act="saveInboxReply" data-ev="click" data-args='[${id},"${kind}",true]' aria-label="Save and open ${esc(site)}. The reply is copied too">Save and open<span class="chat-open-site"> ${esc(site)}</span></button>`:""}
        ${comment?`<button type="button" class="plain small chat-dm-handoff" data-act="copyCommentForDM" data-ev="click" data-args='[${id}]'>Copy for DM</button>`:""}
        <span class="hintline">Paste it on ${esc(site)}${x.account?" ("+esc(x.account)+")":""} to ${comment?"post":"send"} it. Enter saves.</span>
      </div>
    </div>
  </div>`;
}
function inboxEmptyDetailHTML(kind,any){
  return `<div class="chat-empty-state">
    <div class="chat-empty-ico" aria-hidden="true"><svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="${kind==="comment"?"M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z":"M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM3.5 6.5L12 13l8.5-6.5"}"/></svg></div>
    <h3>${any?"Nothing to show for this search or filter":kind==="comment"?"Comments open here":"Conversations open here"}</h3>
    <p class="sub">${any?"Clear the search and filters to see the rest.":"Read what they wrote, answer it, and save the person as a contact."}</p>
  </div>`;
}
function renderInboxPane(kind){
  const cfg=INBOX_PANES[kind],el=document.getElementById(cfg.list);if(!el)return;
  const detail=document.getElementById(cfg.detail),ws=document.getElementById(cfg.workspace),sec=document.getElementById(cfg.section);
  const held=sec?.contains(document.activeElement)?document.activeElement:null,pressed=held?.dataset.act?held:null;
  renderInboxRail(kind);
  const f=(document.getElementById(cfg.filter)||{}).value||"",plat=inboxPlat[kind];
  const q=searchFold(((document.getElementById(cfg.search)||{}).value||"").trim()); /* Cycle 26 (682) */
  const mine=inbox.filter(x=>(kind==="comment")===(x.kind==="comment"));
  const dm=commentDm(kind)?.scan()||null;
  /* The open conversation stays in the list: opening an unread one must not make it jump away. Choosing another filter lets it go. */
  const view=f+"|"+(dm?dm.key:""),fits=x=>(!f||x.status===f)&&(!dm||dm.keep(x));
  if(inboxLastView[kind]!==undefined&&inboxLastView[kind]!==view&&mine.some(x=>x.id===inboxOpen[kind]&&!fits(x)))inboxOpen[kind]=null;
  inboxLastView[kind]=view;
  const openId=inboxOpen[kind];
  const list=mine.filter(x=>(x.id===openId||fits(x))&&(!plat||x.platform===plat)
    &&(!q||searchFold([x.platform,x.account,x.sender,x.message,x.reply,x.post||"",INBOX_LABEL[x.status]||"",x.received_at||""]
      .join(" ")) /* Cycle 32 (811) */.includes(q) /* Cycle 26 (682) */)); /* Cycle 18 (492) */
  const fresh=mine.filter(x=>x.status==="new").length;
  list.sort((a,b)=>String(b.received_at||"").localeCompare(String(a.received_at||""))); /* newest first; ties keep their order */
  const shownIn=list.slice(0,200); /* Cycle 34 (853) */
  const narrowed=!!(f||plat||q||(dm&&dm.on));
  setCount(cfg.count,mine.length?(narrowed||list.length>shownIn.length?"Showing "+shownIn.length+" of ":"All ")+plural(mine.length,cfg.noun[0],cfg.noun[1])
    +(fresh?", "+fresh+" unread":"")+(list.length>shownIn.length?". Search to narrow it down.":""):"");
  let explicit=inboxOpen[kind]!=null?mine.find(y=>y.id===inboxOpen[kind]):null;
  if(!explicit)inboxOpen[kind]=null;
  const mobile=inboxIsMobile();
  const activeItem=explicit||(!mobile&&shownIn.length?shownIn[0]:null);
  const activeId=activeItem?activeItem.id:null;
  const threadOpen=Boolean(explicit);
  if(ws)ws.dataset.threadOpen=String(threadOpen);
  if(sec)sec.dataset.threadOpen=String(threadOpen);
  const noun=cfg.noun[1];
  el.innerHTML=list.length?shownIn.map(x=>inboxRowHTML(x,kind,x.id===activeId,dm)).join("")
    :mine.length?`<div class="empty"><b>${dm&&dm.on&&!q&&!f&&!plat?dm.empty:plat&&!q&&!f?"No "+noun+" from "+esc(plat)+" yet.":"Nothing matches this search or filter."}</b><div class="inbox-empty-acts"><button type="button" class="ghost small" data-act="clearInboxFilters" data-ev="click" data-args='["${kind}"]'>Show all ${noun}</button></div></div>`
    :`<div class="empty"><b>No ${noun} yet.</b> ${kind==="dm"?"Log the first one by hand, or connect Facebook or Instagram to read them here.":"Log the first one by hand, or load them from Instagram or YouTube."}<div class="inbox-empty-acts"><button type="button" class="btn small" data-act="toggleInboxLog" data-ev="click" data-args='["${kind}",true]'>Log a ${cfg.noun[0]}</button><button type="button" class="ghost small" data-act="jumpInboxSources" data-ev="click" data-args='["${kind}"]'>${kind==="dm"?"Connected sources":"Load comments"}</button></div></div>`;
  if(dm)dm.paint();
  if(detail){
    /* The pane is drawn again after every change; the person keeps typing where they were. */
    const was=document.activeElement,typing=was&&was.id==="chat-reply-"+kind&&was.dataset.chatId===String(activeId)?[was.selectionStart,was.selectionEnd]:null;
    const old=detail.querySelector(".chat"),sameChat=old&&old.dataset.chatId===String(activeId)&&detail.dataset.seen==="true",top=sameChat?detail.querySelector(".chat-body").scrollTop:null;
    detail.innerHTML=activeItem?inboxChatHTML(activeItem,kind,dm):inboxEmptyDetailHTML(kind,mine.length>0);
    const box=typing&&document.getElementById("chat-reply-"+kind);if(box){box.focus({preventScroll:true});box.setSelectionRange(typing[0],typing[1]);}
    const body=detail.querySelector(".chat-body");
    /* A comment opens at what the person wrote, under any older ones. A message opens at the end. */
    if(body)body.scrollTop=top!=null?top:kind==="comment"?body.querySelector(".bubble-group.in").getBoundingClientRect().top-body.getBoundingClientRect().top-12:body.scrollHeight;
    detail.dataset.seen=String(!!body&&body.clientHeight>0); /* a pane drawn while hidden has no scroll place to keep */
  }
  /* The button that was pressed is drawn again: the focus goes to its new copy, or to the same action when its value changed. */
  if(held&&!held.isConnected&&held.id==="chat-title-"+kind)document.getElementById(held.id)?.focus({preventScroll:true});
  if(pressed&&!pressed.isConnected){
    const same=[...sec.querySelectorAll('[data-act="'+pressed.dataset.act+'"]')].filter(b=>b.checkVisibility());
    (same.find(b=>b.dataset.args===pressed.dataset.args)||(pressed.closest(".chat")?same[0]||document.getElementById("chat-title-"+kind):null))?.focus({preventScroll:true});
  }
}
function openInboxChat(id,kind){
  kind=kind==="comment"?"comment":"dm";
  const x=inbox.find(y=>y.id===id);if(!x)return;
  flushInboxDraft();
  inboxOpen[kind]=id;inboxPicking=null;
  if(x.status==="new"){x.status="read";if(!store.set("sm-inbox",inbox)){x.status="new";}else renderNavCounts();}
  renderInbox();
  if(inboxIsMobile()){
    const t=document.getElementById("chat-title-"+kind);if(t)t.focus({preventScroll:true});
    window.scrollTo({top:0,behavior:"instant"});
  }else{
    const ta=document.getElementById("chat-reply-"+kind);if(ta)ta.focus({preventScroll:true});
  }
}
function closeInboxChat(kind){
  flushInboxDraft();
  kind=kind==="comment"?"comment":"dm";const id=inboxOpen[kind];inboxOpen[kind]=null;inboxPicking=null;renderInbox();
  const b=id!=null?document.querySelector('#'+INBOX_PANES[kind].list+' [data-id="'+numId(id)+'"]'):null;if(b)b.focus();
}
/* One form for both pages: it moves to the page that asks for it, so typed text is never lost. */
function toggleInboxLog(kind,open){
  kind=kind==="comment"?"comment":"dm";
  const d=document.getElementById("in-add"),host=document.getElementById(INBOX_PANES[kind].section),type=document.getElementById("in-kind");
  if(!d||!host)return;
  if(d.parentElement!==host){const head=host.querySelector(".pagehead");if(head)head.after(d);d.open=false;}
  d.open=open===true||!d.open;
  if(!d.open)return;
  if(type&&type.value!==kind)type.value=kind;
  const plat=document.getElementById("in-platform"),want=inboxPlat[kind];
  if(want&&plat&&plat.value!==want&&[...plat.options].some(o=>o.value===want)){plat.value=want;plat.dispatchEvent(new Event("change"));}
  paintInboxLogForm();
  d.scrollIntoView({block:"nearest"});
  document.getElementById("in-sender")?.focus({preventScroll:true});
}
function jumpInboxSources(kind){
  const cfg=INBOX_PANES[kind==="comment"?"comment":"dm"];
  const dock=document.getElementById(cfg.sources);if(!dock)return;
  const first=dock.querySelector("details:not([hidden])");if(first&&!first.open)first.open=true;
  dock.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"start"});
  first?.querySelector("summary")?.focus({preventScroll:true});
}
/* Which post a comment is on. Older comments have only the words of the post, so both stay. */
let inboxPicking=null;
const inboxPostName=x=>{const p=x.post?null:posts.find(y=>y.id===x.post_id);return x.post||(p?postTitle(p):"");};
function pickInboxPost(id){
  inboxPicking=inboxPicking===id?null:id;renderInbox();
  (document.getElementById("chat-post-pick")||document.querySelector("#inbox-detail-comment .chat-context-edit"))?.focus({preventScroll:true});
}
async function setInboxPost(id,value){
  const x=inbox.find(y=>y.id===id);if(!x)return;
  let p=posts.find(y=>String(y.id)===String(value)),title=p?postTitle(p):"";
  if(value==="other"){
    const typed=await askPrompt("Write the first words of the post this comment is on",x.post&&!x.post_id?x.post:"");
    if(typed===null){renderInbox();return;}
    title=typed.trim();
    if(charCount(title)>120||hasBadChars(title)){renderInbox();return toast("Keep the name of the post within 120 plain characters");}
    p=postByWords(x.platform,title);
  }
  const before={post:x.post,post_id:x.post_id};
  x.post=title;if(p)x.post_id=p.id;else delete x.post_id;
  if(!store.set("sm-inbox",inbox)){Object.assign(x,before);renderInbox();return;}
  inboxPicking=null;inboxOpen.comment=x.id;renderInbox();
  document.querySelector("#inbox-detail-comment .chat-context-edit")?.focus({preventScroll:true});
  toast(title?"Comment linked to the post":"Link to the post removed");
}
/* Puts text in the reply box where the cursor is. Words already typed stay. */
function insertInboxQuickReply(kind,text){
  const ta=document.getElementById("chat-reply-"+(kind==="comment"?"comment":"dm"));if(!ta)return;
  const add=String(text||""),full=ta.value;
  if(!full.trim())ta.value=add;
  else{
    const from=ta.selectionStart,to=ta.selectionEnd,left=full.slice(0,from),right=full.slice(to);
    const put=(left&&!/\s$/.test(left)?" ":"")+add+(right&&!/^\s/.test(right)?" ":"");
    ta.setRangeText(put,from,to,"end");
  }
  ta.dispatchEvent(new Event("input",{bubbles:true}));
  ta.focus();
  if(ta.value===add)ta.setSelectionRange(add.length,add.length);
}
/* A reply being written is kept on its own message, so switching or reloading never loses it. */
let inboxDraftTimer=null;
function flushInboxDraft(){
  if(!inboxDraftTimer)return;
  clearTimeout(inboxDraftTimer);inboxDraftTimer=null;store.set("sm-inbox",inbox);
}
document.addEventListener("input",e=>{
  const t=e.target;if(!t.matches||!t.matches(".chat-compose textarea[data-chat-id]"))return;
  const x=inbox.find(y=>y.id===+t.dataset.chatId);if(!x)return;
  if(t.value)x.draft=t.value;else delete x.draft;
  clearTimeout(inboxDraftTimer);inboxDraftTimer=setTimeout(flushInboxDraft,400);
});
window.addEventListener("pagehide",flushInboxDraft);
document.addEventListener("visibilitychange",()=>{if(document.hidden)flushInboxDraft();});
/* Reply with AI: fills the reply box only. Rules and safety stops are in reply-ai.js. */
function setInboxState(kind,text,undo){
  const el=document.getElementById("chat-state-"+kind);if(!el)return;
  el.textContent=text;if(!undo)return;
  const b=document.createElement("button");b.type="button";b.className="plain small";b.textContent="Undo";
  b.addEventListener("click",()=>{undo();setInboxState(kind,"Your text is back.");});el.append(" ",b);
}
function setInboxDraftText(kind,text){
  const ta=document.getElementById("chat-reply-"+kind);if(!ta)return;
  ta.value=text;ta.dispatchEvent(new Event("input",{bubbles:true}));ta.focus({preventScroll:true});ta.setSelectionRange(text.length,text.length);
}
function inboxTalk(x,kind){
  const says=y=>[{direction:"inbound",body:y.message},..._arr(y.earlier).map(r=>({direction:"outbound",body:r.text})),...(y.reply?[{direction:"outbound",body:y.reply}]:[])];
  if(kind==="comment"||x.editing!==undefined)return [{direction:"inbound",body:x.message}]; /* a public answer is about this one comment */
  return [...inbox.filter(y=>y.id!==x.id&&y.kind!=="comment"&&y.sender&&y.sender===x.sender&&y.platform===x.platform&&String(y.received_at||"")<=String(x.received_at||""))
    .sort((a,b)=>String(a.received_at||"").localeCompare(String(b.received_at||""))).flatMap(says),...says(x)];
}
async function writeInboxReplyAi(id,kind){
  kind=kind==="comment"?"comment":"dm";
  const x=inbox.find(y=>y.id===id),ta=document.getElementById("chat-reply-"+kind),btn=document.getElementById("chat-ai-"+kind);
  if(!x||!ta||!btn||btn.disabled)return;
  if(!window.OmniReplyAI)return setInboxState(kind,"Reply with AI isn't ready yet. Try again in a moment.");
  const before=ta.value,paint=on=>{const b=document.getElementById("chat-ai-"+kind);if(!b)return;b.disabled=on;b.toggleAttribute("aria-busy",on);b.querySelector("span").textContent=on?"Writing…":"Reply with AI";};
  const here=()=>{const box=document.getElementById("chat-reply-"+kind);return box&&+box.dataset.chatId===id?box:null;};
  paint(true);
  try{
    const out=await window.OmniReplyAI.suggest({messages:inboxTalk(x,kind),name:x.sender||"",savedReplies:savedReplyList(),channel:x.platform,
      isPublic:kind==="comment",own:commentDm(kind)?.publicReply(x)||null});
    const box=here();if(!box)return; /* another conversation is open now */
    if(box.value!==before)return setInboxState(kind,"You kept typing, so the suggestion was not added.");
    if(!out.text)return setInboxState(kind,out.note);
    setInboxDraftText(kind,out.text);
    setInboxState(kind,out.note,before.trim()&&before!==out.text?()=>setInboxDraftText(kind,before):null);
  }catch(e){if(here())setInboxState(kind,"The suggestion could not be written. Your text is unchanged. Try again.");}
  finally{paint(false);}
}
function copyInboxReply(id){
  const x=inbox.find(y=>y.id===id);if(!x||!x.reply)return;
  copyText(x.reply,"Reply copied. Paste it on "+x.platform+".");
}
function copyCommentForDM(id){
  const x=inbox.find(y=>y.id===id);if(!x)return;
  const starter="Hi "+(x.sender||"there")+", thanks for your comment"+(x.post?' on "'+x.post+'"':"")+". ";
  copyText(starter,"DM opener copied. Paste it in "+x.platform+" DMs.");
}
function setInboxStatus(id,el){
  const x=inbox.find(y=>y.id===id);if(!x)return;
  const v=typeof el==="string"?el:el&&el.value;if(!INBOX_LABEL[v]||v===x.status)return;
  const before=x.status;x.status=v;
  if(!store.set("sm-inbox",inbox)){x.status=before;renderInbox();return;}
  renderInbox();renderNavCounts();toast("Marked "+INBOX_LABEL[v].toLowerCase()+".");
}
function setInboxReaction(id,key){
  const x=inbox.find(y=>y.id===id);if(!x)return;
  const kind=x.kind==="comment"?"comment":"dm";
  const lbl=reactionLabel(x.platform,key,kind);if(!lbl)return;
  const before=x.reaction||"";x.reaction=before===key?"":key;
  if(!store.set("sm-inbox",inbox)){x.reaction=before;return;}
  inboxOpen[kind]=x.id;
  renderInbox();toast(x.reaction?lbl+" noted here. Tap it on "+siteName(x.platform)+" too.":"Reaction removed");
}
function setInboxAccount(id,el){
  const x=inbox.find(y=>y.id===id);if(!x)return;
  const v=((el&&el.value)||"").trim(),before=x.account;
  if(charCount(v)>120)return toast("Keep the account within 120 characters");
  x.account=v;
  if(!store.set("sm-inbox",inbox)){x.account=before;renderInbox();return;}
  renderInbox();toast(v?"Account set to "+v:"Account cleared");
}
function markAllSeen(kind){
  kind=kind==="comment"?"comment":"dm";const plat=inboxPlat[kind];
  const rows=inbox.filter(x=>x.status==="new"&&(kind==="comment")===(x.kind==="comment")&&(!plat||x.platform===plat));
  if(!rows.length)return toast("Nothing unread here");
  rows.forEach(x=>{x.status="read";});
  if(!store.set("sm-inbox",inbox)){rows.forEach(x=>{x.status="new";});return;}
  renderInbox();renderNavCounts();
  toast(plural(rows.length,...INBOX_PANES[kind].noun)+" marked seen",()=>{rows.forEach(x=>{if(x.status==="read")x.status="new";});
    if(store.set("sm-inbox",inbox)){renderInbox();renderNavCounts();}});
}
function editInboxReply(id,kind){
  const x=inbox.find(y=>y.id===id);if(!x||!x.reply)return;
  kind=kind==="comment"?"comment":"dm";
  if(x.editing===undefined){x.editing=x.draft||"";x.draft=x.reply;store.set("sm-inbox",inbox);}
  inboxOpen[kind]=x.id;renderInbox();
  const ta=document.getElementById("chat-reply-"+kind);if(ta){ta.focus({preventScroll:true});ta.setSelectionRange(ta.value.length,ta.value.length);}
}
function cancelInboxEdit(id){
  const x=inbox.find(y=>y.id===id);if(!x||x.editing===undefined)return;
  if(x.editing)x.draft=x.editing;else delete x.draft;
  delete x.editing;store.set("sm-inbox",inbox);renderInbox();
  document.getElementById("chat-reply-"+(x.kind==="comment"?"comment":"dm"))?.focus({preventScroll:true});
}
function clearInboxReply(id){
  const x=inbox.find(y=>y.id===id);if(!x||!x.reply)return;
  const before=JSON.parse(JSON.stringify(x)),put=was=>{Object.keys(x).forEach(k=>{if(!(k in was))delete x[k];});Object.assign(x,JSON.parse(JSON.stringify(was)));};
  if(x.editing!==undefined){if(x.editing)x.draft=x.editing;else delete x.draft;delete x.editing;}
  const last=_arr(x.earlier).pop();
  x.reply=last?last.text:"";if(last&&last.at)x.reply_at=last.at;else delete x.reply_at;
  if(!x.reply&&x.status==="replied")x.status="read";
  if(!store.set("sm-inbox",inbox)){put(before);return;}
  renderInbox();renderNavCounts();
  toast("Reply removed",()=>{if(!inbox.includes(x))return;put(before);if(store.set("sm-inbox",inbox)){renderInbox();renderNavCounts();}});
}
/* Up and Down move through the list, Enter opens. */
document.addEventListener("keydown",e=>{
  const row=e.target.closest?.("#inbox-list .inbox-item,#cm-list .inbox-item");
  if(!row||!["ArrowDown","ArrowUp","Home","End"].includes(e.key)||e.ctrlKey||e.metaKey||e.altKey)return;
  const rows=[...row.parentElement.querySelectorAll(".inbox-item")],i=rows.indexOf(row);
  const next=rows[e.key==="Home"?0:e.key==="End"?rows.length-1:i+(e.key==="ArrowDown"?1:-1)];
  e.preventDefault();if(next)next.focus();
});
document.addEventListener("keydown",e=>{
  const t=e.target;
  if(e.key==="Escape"&&!document.querySelector("dialog[open]")){
    const box=t&&t.matches&&t.matches(".chat-compose textarea[data-chat-id]")?inbox.find(y=>y.id===+t.dataset.chatId):null;
    if(box&&box.editing!==undefined){e.preventDefault();cancelInboxEdit(box.id);return;}
    const activeSec=document.querySelector(".section.active");
    if(activeSec&&(activeSec.id==="s-inbox"||activeSec.id==="s-comments")){
      const kind=activeSec.id==="s-comments"?"comment":"dm";
      if(inboxOpen[kind]!=null&&inboxIsMobile()){e.preventDefault();closeInboxChat(kind);return;}
    }
  }
  if(e.key!=="Enter"||e.shiftKey||e.isComposing||!t||!t.matches||!t.matches(".chat-compose textarea[data-chat-id]"))return;
  e.preventDefault();saveInboxReply(+t.dataset.chatId,t.dataset.chatKind,false);
});
let _inboxResizeTimer=null;
window.addEventListener("resize",()=>{
  clearTimeout(_inboxResizeTimer);
  _inboxResizeTimer=setTimeout(()=>{
    const activeSec=document.querySelector(".section.active");
    if(activeSec&&(activeSec.id==="s-inbox"||activeSec.id==="s-comments"))renderInbox();
  },180);
});
function saveInboxReply(id,kind,openAfter){
  const x=inbox.find(y=>y.id===id),ta=document.getElementById("chat-reply-"+(kind==="comment"?"comment":"dm"));if(!x||!ta)return;
  const reply=ta.value;
  if(!hasVisible(reply)){ta.focus();return toast("Write your reply first");}
  if(charCount(preserveText(reply))>5000)return toast("Keep the reply within 5,000 characters. Nothing was saved."); /* Cycle 18 (490) */
  if(hasBadChars(reply))return toast("The reply contains hidden control characters. Paste plain text. Nothing was saved."); /* Cycle 36 (878) */
  const before=JSON.parse(JSON.stringify(x));
  /* A second reply is added under the first one. Only Edit changes a reply that is already saved. */
  if(x.editing!==undefined){if(x.editing)x.draft=x.editing;else delete x.draft;delete x.editing;}
  else{if(x.reply)x.earlier=[..._arr(x.earlier),{text:x.reply,at:x.reply_at||""}].slice(-20);delete x.draft;}
  x.reply=preserveText(reply);x.reply_at=karachiDate();x.status="replied";
  clearTimeout(inboxDraftTimer);inboxDraftTimer=null;
  if(!store.set("sm-inbox",inbox)){Object.keys(x).forEach(k=>delete x[k]);Object.assign(x,before);return;}
  kind=kind==="comment"?"comment":"dm";inboxOpen[kind]=x.id;
  renderInbox();renderNavCounts();
  const body=document.querySelector("#"+INBOX_PANES[kind].detail+" .chat-body");if(body)body.scrollTop=body.scrollHeight;
  const link=openAfter?inboxLink(x.platform,kind):"",site=siteName(x.platform);
  if(link)copyAndOpen(x.reply,link,"Reply saved and copied. Paste it on "+site+".");
  else copyText(x.reply,"Reply saved and copied. Paste it on "+site+".");
}
/* Copies before the new tab takes the focus: the async clipboard refuses a page that is in the background. */
function copyAndOpen(text,url,msg){
  const ta=document.createElement("textarea"),back=document.activeElement;
  ta.value=text;ta.style.position="fixed";ta.style.opacity="0";document.body.appendChild(ta);ta.select();
  let done=false;try{done=document.execCommand("copy");}catch(e){}
  ta.remove();if(back&&back.focus)back.focus({preventScroll:true});
  toast(done?msg:"The text could not be copied. Select it and copy it yourself.");
  if(safeUrl(url))window.open(safeUrl(url),"_blank","noopener,noreferrer");
}
function renderInbox(){renderInboxPane("dm");renderInboxPane("comment");}
function cycleInbox(id){
  const x=inbox.find(y=>y.id===id);if(!x)return;
  const order=["new","read","replied","closed"];
  const before=x.status;
  x.status=order[(order.indexOf(x.status)+1)%order.length];
  if(!store.set("sm-inbox",inbox)){x.status=before;return;}
  preserveFocus(()=>{renderInbox();renderNavCounts();});
  toast("Inbox: "+INBOX_LABEL[x.status]);
}
async function replyInbox(id){
  const x=inbox.find(y=>y.id===id);if(!x)return;
  const reply=await askPrompt("Write your reply. It is saved and copied. Send it on "+x.platform+".",x.reply||"");
  if(reply===null)return;
  if(charCount(preserveText(reply))>5000) /* Cycle 32 (799) */ /* Cycle 18 (490) */return toast("Keep the reply within 5,000 characters. Nothing was saved."); /* Cycle 15 (416) */
  if(hasBadChars(reply))return toast("The reply contains hidden control characters. Paste plain text. Nothing was saved."); /* Cycle 36 (878) */
  const before={reply:x.reply,status:x.status};
  x.reply=preserveText(reply); /* Cycle 32 (799) */
  if(x.reply)x.status="replied";
  else if(x.status==="replied")x.status="read"; /* Cycle 24 (644): jawab saaf ho to haal bhi sach par wapis */
  if(!store.set("sm-inbox",inbox)){x.reply=before.reply;x.status=before.status;return;}
  renderInbox();renderNavCounts();
  if(x.reply)copyText(x.reply,"Reply saved and copied. Paste it on "+x.platform+".");
  else toast("Reply cleared");
}
async function editInboxAccount(id){
  const x=inbox.find(y=>y.id===id);if(!x)return;
  const accounts=accountsForPlatform(x.platform);
  const val=await askPrompt("Which "+x.platform+" account? List: "+accounts.join(", "),x.account||defaultAccountFor(x.platform));
  if(val===null)return;
  if(charCount(val.trim())>120) /* Cycle 18 (490) */return toast("Keep the account within 120 characters");
  if(hasBadChars(val)||linkLikeAccount(val.trim())||badHandleShape(val.trim())
      ||/^@+$/.test(val.trim())||invisibleHandle(val)) /* Cycle 36 (878) + Cycle 37 (905) */
    return toast("Enter only a username for the account, not a link, just @, or hidden characters");
  const before=x.account;x.account=val.trim();
  if(!store.set("sm-inbox",inbox)){x.account=before;return;}
  renderInbox();toast("Account saved");
}
function delInbox(id){
  const i=inbox.findIndex(y=>y.id===id);if(i<0)return;
  const removed=inbox[i];inbox.splice(i,1);
  if(!store.set("sm-inbox",inbox)){inbox.splice(i,0,removed);return;}
  if(inboxOpen.dm===id)inboxOpen.dm=null;
  if(inboxOpen.comment===id)inboxOpen.comment=null;
  const kind=removed.kind==="comment"?"comment":"dm",was=inboxOpen[kind];
  renderInbox();renderNavCounts();
  (document.querySelector("#"+INBOX_PANES[kind].list+" .inbox-item.active")||document.querySelector("#"+INBOX_PANES[kind].list+" .inbox-item"))?.focus({preventScroll:true});
  toast(kind==="comment"?"Comment deleted":"Message deleted",()=>{inbox.splice(Math.min(i,inbox.length),0,removed);
    if(store.set("sm-inbox",inbox)){if(was==null)inboxOpen[kind]=removed.id;renderInbox();renderNavCounts();}});
}

// ---- Analytics: har platform ka card, tafseel, muqabla ----
// Data abhi manual record + backend stats se ata hai. Live number native connection
// connect honay ke baad backend /api/analytics/refresh se ayega.
let analyticsRange=30, analyticsPlatform="", anOwn=null; /* anOwn: {from,to} while own dates are chosen */
const fmtNum=n=>Number(n||0).toLocaleString("en");
function setAnalyticsRange(days){analyticsRange=days;anOwn=null;anGrow=true;
  document.querySelectorAll(".an-range [data-range]").forEach(b=>b.setAttribute("aria-pressed",String(+b.dataset.range===days)));
  renderStats();}
function selectAnalyticsPlatform(name){analyticsPlatform=analyticsPlatform===name?"":name;renderStats();}
function statsInRange(){
  if(anOwn)return stats.filter(x=>x.date>=anOwn.from&&x.date<=anOwn.to);
  if(!analyticsRange)return stats.slice();
  const today=karachiDate(); /* Cycle 21 (562) */
  const cutStr=addDaysISO(today,-(analyticsRange-1))||"0000-01-01"; /* Cycle 33 (832) */
  return stats.filter(x=>x.date>=cutStr&&x.date<=today);
}
function platformSeries(name,rows){return rows.filter(x=>x.platform===name).slice().sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:0);}
function growthOf(series){
  if(series.length<2)return null;
  const latest=series[series.length-1],prev=series[series.length-2];
  const diff=latest.followers-prev.followers;
  return {diff:diff,pct:prev.followers>0?Math.round(diff/prev.followers*1000)/10:null};
}
function growthHTML(g){
  if(!g)return '<span class="lbl">add another record to see growth</span>';
  if(g.diff>0)return `<span class="an-up">+${fmtNum(g.diff)}${g.pct!==null?" ("+g.pct+"%)":""}</span> since last record`;
  if(g.diff<0)return `<span class="an-down">-${fmtNum(Math.abs(g.diff))}${g.pct!==null?" ("+g.pct+"%)":""}</span> since last record`;
  return "same as last record";
}
function sparkline(series,color){
  if(series.length<2)return "";
  /* Cycle 31 (792): sparkline aakhri 60 record par hai, hazaaron
     points ki polyline mobile par nahi banti */
  const vals=series.slice(-60).map(x=>x.followers),max=Math.max.apply(null,vals),min=Math.min.apply(null,vals);
  const w=160,h=36,span=(max-min)||1;
  const pts=vals.map((v,i)=>Math.round(i/(vals.length-1)*w)+","+(h-3-Math.round((v-min)/span*(h-6)))).join(" ");
  const c=esc(color||"var(--color-accent)"),last=pts.split(" ").pop().split(",");
  return `<svg class="spark" width="100%" height="${h}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" role="img" aria-label="Followers chart, from ${fmtNum(vals[0])} to ${fmtNum(vals[vals.length-1])}"><polygon points="0,${h} ${pts} ${w},${h}" fill="${c}" opacity="0.14"/><polyline class="spark-line" points="${pts}" fill="none" stroke="${c}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${last[0]}" cy="${last[1]}" r="3.5" fill="${c}"/></svg>`;
}

/* ===== Analytics dashboard: what changed, trend, posting activity, best posts, best time, client report ===== */
let actSummary="",analyticsMetric="",anSample=null,anToday="",anGrow=true,anPlot=null;
let anBestBy="result_reach",anResultId=0,anRestAll=false,anByHand=false,anTopAll=false,anHeatBy="posts",anCmpSort="followers";
const AN_METRICS=[["followers","Followers"],["reach","Reach"],["engagement","Engagement"],["posts","Posts"]];
const AN_MON=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const AN_DOW=["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];
const AN_PARTS=[["Morning",5,11],["Midday",11,15],["Afternoon",15,19],["Evening",19,24],["Night",0,5]];
const AN_STATES=[["posted","Posted"],["planned","Planned"],["late","Late, not marked posted"],["draft","Draft"]];
const AN_RESULTS=[["result_reach","Reach"],["result_saves","Saves"],["result_clicks","Clicks"]];
const anNorm=a=>String(a||"").trim().replace(/^@+/,"").normalize("NFC").toLowerCase();
const anDow=d=>(new Date(d+"T00:00:00Z").getUTCDay()+6)%7;
const anGap=(a,b)=>Math.round((Date.parse(b+"T00:00:00Z")-Date.parse(a+"T00:00:00Z"))/864e5);
const anDay=(d,year)=>+d.slice(8)+" "+AN_MON[+d.slice(5,7)-1]+(year||d.slice(0,4)!==(anToday||karachiDate()).slice(0,4)?" "+d.slice(0,4):"");
const anSpan=(a,b)=>a===b?anDay(a):(a.slice(0,7)===b.slice(0,7)?String(+a.slice(8)):anDay(a))+" to "+anDay(b);
const anShort=n=>{n=Number(n)||0;let i=0,x=Math.abs(n);const u=["","K","M","B","T"];
  while(i<4&&(x>=1000||Math.round(x)>=1000)){x/=1000;i++;}
  return (n<0?"-":"")+(i&&x<100?String(Math.round(x*10)/10):String(Math.round(x)))+u[i];};
const anBig=n=>Math.abs(n)>=1e7?anShort(n):fmtNum(n);
const anArrow=up=>'<svg viewBox="0 0 12 12" width="10" height="10" aria-hidden="true"><path d="'+(up?"M6 2.5 10 8.5H2z":"M6 9.5 2 3.5h8z")+'" fill="currentColor"/></svg>';
const anTipAttr=(t,r,f)=>`data-tip="${esc(JSON.stringify({t,r,f:f||""}))}"`; /* r: [value, label, platform, state] */
const anChip=(p,cls)=>`<i class="an-tile ${cls||"posted"}" aria-hidden="true">${platIcon(p)||esc(String(p||"?").slice(0,1))}</i>`;
const anCap=(p,n)=>{const t=String(effectiveVariant(p)||p.text||"").replace(/\s+/g," ").trim();return t.length>n?sliceChars(t,n-1).trim()+"…":t;};
function anSampleStats(){
  const t=karachiDate(),rows=[];
  [["Instagram","@yourbrand",[2100,2180,2290,2350,2480],[5200,6100,5800,7400,7900],[310,360,340,450,480]],
   ["LinkedIn Profile","",[860,880,905,930,960],[1400,1500,1900,1700,2100],[88,95,130,110,150]],
   ["YouTube","",[1240,1260,1310,1390,1450],[3100,2900,3800,4200,4600],[190,170,240,300,330]]].forEach(([pl,ac,f,r,e])=>f.forEach((v,i)=>
    rows.push({id:"sample"+pl+i,platform:pl,account:ac,date:addDaysISO(t,-(4-i)*7+1>0?0:-(4-i)*7),followers:v,reach:r[i],engagement:e[i],posts_count:3})));
  return rows;
}
const anUseSample=()=>stats.length===0&&anSample!==false;
function toggleAnalyticsSample(){anSample=!anUseSample();analyticsPlatform="";renderStats();}
function anAllGroups(real){
  const m=new Map();
  (!real&&anUseSample()?anSampleStats():stats).forEach(x=>{const k=x.platform+"|"+anNorm(x.account);let g=m.get(k);
    if(!g){g={key:k,raw:x.platform+"|"+(x.account||""),platform:x.platform,account:x.account||"",rows:[]};m.set(k,g);}g.rows.push(x);});
  const all=[...m.values()];all.forEach(g=>g.rows.sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:0));
  return all;
}
function anGroups(real){
  const all=anAllGroups(real),named=new Set(all.filter(g=>anNorm(g.account)).map(g=>g.platform));
  return all.filter(g=>anNorm(g.account)||!named.has(g.platform)); /* a platform-wide row steps aside once named accounts exist */
}
/* Reach and engagement are saved as 0 when the field was left empty, so 0 means "not entered" and is never read as a drop */
const AN_HAS={followers:()=>true,reach:r=>+r.reach>0,engagement:r=>+r.reach>0||+r.engagement>0};
const anAsOf=(g,d,field)=>{const has=AN_HAS[field||"followers"];let r=null;for(const x of g.rows){if(x.date>d)break;if(has(x))r=x;}return r;};
function anTotalAt(groups,field,d){let s=0,seen=false;groups.forEach(g=>{const r=anAsOf(g,d,field);if(r){s+=Number(r[field])||0;seen=true;}});return seen?s:null;}
/* The record to compare with: the last one before the period, or the first one inside it for an account that started later */
function anWas(g,field,before,now){
  const old=before?anAsOf(g,before,field):null;if(old)return old;
  const first=g.rows.find(AN_HAS[field]);return first&&first!==now?first:null;
}
/* Change of the same accounts on both sides, so adding an account is never shown as growth */
function anChange(groups,field,today,before){
  let cur=null,base=0,now=0,cmp=0,logged=0,late=0;
  groups.forEach(g=>{const r=anAsOf(g,today,field);if(!r)return;cur=(cur||0)+(+r[field]||0);
    if(!before||r.date>before)logged++;
    const w=anWas(g,field,before,r);if(!w)return;
    cmp++;base+=+w[field]||0;now+=+r[field]||0;if(before&&w.date>before)late++;});
  return {cur,diff:cmp&&logged?now-base:null,pct:cmp&&logged&&base>=20&&Math.abs(now-base)<base*3?Math.round(Math.abs(now-base)/base*1000)/10:null,cmp,logged,late}; /* from 1 to 15 is 14 more, not 1400% */
}
function anRate(groups,today,before){
  let e=0,r=0,e0=0,r0=0,e1=0,r1=0,logged=0;
  groups.forEach(g=>{const n=anAsOf(g,today,"reach");if(!n)return;e+=+n.engagement||0;r+=+n.reach;if(!before||n.date>before)logged++;
    const w=anWas(g,"reach",before,n);if(!w)return;e0+=+w.engagement||0;r0+=+w.reach;e1+=+n.engagement||0;r1+=+n.reach;});
  const pc=(a,b)=>Math.round(a/b*1000)/10;
  return {cur:r?pc(e,r):null,diff:r0&&r1&&logged?Math.round((e1/r1-e0/r0)*1000)/10:null,logged};
}
/* Points are real record dates. The line enters the plot from the record before the period; that first point carries no dot. */
function anSeries(groups,field,from,to){
  const has=AN_HAS[field],dates=new Set();groups.forEach(g=>g.rows.forEach(r=>{if(r.date<=to&&has(r))dates.add(r.date);}));
  const all=[...dates].sort(),ds=from?all.filter(d=>d>=from):all;if(!ds.length)return [];
  let pts=ds.map(d=>({d,v:anTotalAt(groups,field,d)||0}));
  if(pts.length>60){const step=Math.ceil(pts.length/60);pts=pts.filter((_,i)=>(pts.length-1-i)%step===0);}
  const old=from?all.filter(d=>d<from).pop():"";
  if(old&&ds[0]>from){const v=anTotalAt(groups,field,old)||0;pts.unshift({d:from,v:v+(pts[0].v-v)*anGap(old,from)/anGap(old,pts[0].d),edge:true});}
  return pts;
}
/* One account "platform|account", a whole platform "platform|*", or several of them with a line break between */
function anScope(groups,value=analyticsPlatform){
  if(!value)return null;
  if(value.includes("\n")){const parts=value.split("\n").map(v=>anScope(groups,v)),keys=new Set(parts.flatMap(s=>s.groups.map(g=>g.key)));
    return {platform:"",account:"",label:parts.length+" accounts",parts,groups:groups.filter(g=>keys.has(g.key))};}
  const at=value.indexOf("|"),platform=at<0?value:value.slice(0,at),name=at<0?"*":value.slice(at+1),all=name==="*";
  return {platform,account:all?"":name,label:platform+(all||!name?"":" "+name),groups:groups.filter(g=>g.platform===platform&&(all||anNorm(g.account)===anNorm(name)))};
}
/* A post without an account belongs to the platform's only account, or to its default one */
function anPostIn(p,scope,groups){
  if(!scope)return true;if(scope.parts)return scope.parts.some(s=>anPostIn(p,s,groups));if(p.platform!==scope.platform)return false;if(!anNorm(scope.account))return true;
  if(anNorm(p.account))return anNorm(p.account)===anNorm(scope.account);
  return groups.filter(g=>g.platform===scope.platform).length<2||anNorm(defaultAccountFor(scope.platform))===anNorm(scope.account);
}
const anState=p=>p.status==="posted"?"posted":p.status==="draft"?"draft":p.date<anToday||(p.date===anToday&&isOverduePost(p))?"late":"planned";
/* People who asked for the message of a post with Comment to DM. The Comments page counts them, so both show one number. */
function anDmAsks(scope,groups,from,to){
  const dm=window.OmniCommentDmInbox,rules=posts.filter(p=>p.dm&&anPostIn(p,scope,groups));
  return rules.length&&dm?dm.asked(new Set(rules.map(p=>p.id)),from,to):null;
}
/* The days on show and the same number of days before them. end is today, or the last of the own dates. */
function anWindow(){
  const now=karachiDate(),end=anOwn?anOwn.to:now,days=anOwn?anGap(anOwn.from,anOwn.to)+1:analyticsRange||0;
  return {now,end,days,start:days?addDaysISO(end,-(days-1)):"",before:days?addDaysISO(end,-days):"",prevFrom:days?addDaysISO(end,-(2*days-1)):""};
}
function anContext(real){
  const w=anWindow(),{days,start,before,prevFrom}=w,today=w.end;anToday=w.now;
  const all=anGroups(real),scope=anScope(all),groups=(scope?scope.groups:all).filter(g=>g.rows[0].date<=today),mine=posts.filter(p=>anPostIn(p,scope,all));
  const done=mine.filter(p=>p.status==="posted"&&p.date&&(!start||p.date>=start)&&p.date<=today);
  const prevDone=days?mine.filter(p=>p.status==="posted"&&p.date&&p.date>=prevFrom&&p.date<=before).length:0;
  const first=[...mine.filter(p=>p.date&&p.date<=today).map(p=>p.date),...groups.map(g=>g.rows[0].date)].sort()[0]||today;
  return {today,now:w.now,own:!!anOwn,days,start,before,prevFrom,all,scope,groups,mine,done,prevDone,first,sample:!real&&anUseSample(),
    period:(start?anDay(start):anDay(first))+" to "+anDay(today,true),
    fol:anChange(groups,"followers",today,before),reach:anChange(groups,"reach",today,before),eng:anChange(groups,"engagement",today,before),rate:anRate(groups,today,before),
    dm:anDmAsks(scope,all,start,today),dmPrev:days?anDmAsks(scope,all,prevFrom,before):null};
}
/* What changed, in one sentence. Demo numbers never enter it. */
function anSentence(c){
  const n=c.done.length,you=[];
  if(n||c.prevDone)you.push("published "+plural(n,"post","posts")+(c.days?" ("+c.prevDone+" in the "+c.days+" days before)":""));
  if(!c.sample&&c.fol.diff!==null)you.push(c.fol.diff?(c.fol.diff>0?"gained ":"lost ")+fmtNum(Math.abs(c.fol.diff))+(Math.abs(c.fol.diff)===1?" follower":" followers"):"kept the same number of followers");
  const r=c.reach,reach=!c.sample&&r.diff!==null?(r.diff?"weekly reach went "+(r.diff>0?"up":"down")+" by "+(r.pct===null?fmtNum(Math.abs(r.diff)):r.pct+"%"):"weekly reach stayed the same"):"";
  const when=c.own?(c.start===c.today?"On ":"From ")+anSpan(c.start,c.today):c.days?"In the last "+c.days+" days":"Since "+anDay(c.first);
  let s=you.length?when+" you "+you.join(reach?", ":" and ")+(reach?(you.length>1?",":"")+" and your "+reach:""):reach?when+" your "+reach:!c.sample&&c.fol.logged?when+" you logged your first account numbers":c.own?"Nothing was published or logged "+(c.start===c.today?"on ":"from ")+anSpan(c.start,c.today):c.days?"Nothing was published or logged in the last "+c.days+" days":"Nothing is published or logged yet";
  return (c.scope?c.scope.label+": "+s.charAt(0).toLowerCase()+s.slice(1):s)+".";
}
function anDelta(diff,pct,word,unit){
  if(!diff)return '<span class="an-delta"><span>No change</span> '+esc(word)+"</span>";
  return '<span class="an-delta '+(diff>0?"up":"down")+'"><b>'+anArrow(diff>0)+(diff>0?"+":"-")+(unit?Math.abs(diff)+" "+unit:anBig(Math.abs(diff)))+(pct?" ("+pct+"%)":"")+"</b> "+esc(word)+"</span>";
}
function anMini(vals){
  if(vals.length<2)return "";
  const w=96,h=32,max=Math.max(...vals),min=Math.min(...vals),span=max-min,Y=v=>span?Math.round((h-6-(v-min)/span*(h-12))*10)/10:h/2;
  const pts=vals.map((v,i)=>[Math.round((4+i/(vals.length-1)*(w-10))*10)/10,Y(v)]),last=pts[pts.length-1];
  return `<svg class="an-mini" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true"><polyline points="${pts.map(p=>p.join(",")).join(" ")}"/><circle cx="${last[0]}" cy="${last[1]}" r="4"/></svg>`;
}
const anNice=v=>{const p=Math.pow(10,Math.floor(Math.log10(v))),f=v/p;return (f<=1?1:f<=2?2:f<=5?5:10)*p;};
function anTicks(lo,hi){
  const pad=hi>lo?(hi-lo)*.08:Math.max(1,hi*.05),step=Math.max(1,anNice((hi-lo+2*pad)/4)),y0=Math.max(0,Math.floor((lo-pad)/step)*step),out=[];
  for(let v=y0;out.length<8;v+=step){out.push(v);if(v>=hi)break;}
  const max=out[out.length-1],unit=max>=1e12?[1e12,"T"]:max>=1e9?[1e9,"B"]:max>=1e6?[1e6,"M"]:max>=1e5?[1e3,"K"]:null,dec=unit?Math.max(0,Math.min(3,-Math.floor(Math.log10(step/unit[0])+1e-9))):0;
  return {ticks:out,label:v=>unit&&v?(v/unit[0]).toFixed(dec)+unit[1]:fmtNum(v)};
}
function anLineSVG(P,W,H,still){
  const pts=P.pts,vs=pts.map(p=>p.v),lo=Math.min(...vs),hi=Math.max(...vs),{ticks,label}=anTicks(lo,hi),y0=ticks[0],y1=ticks[ticks.length-1];
  const L=Math.max(...ticks.map(t=>label(t).length))*6.6+14,R=14,T=12,B=30,t0=P.from,span=Math.max(0,anGap(P.from,P.to));
  const X=d=>span?Math.round((L+anGap(t0,d)/span*(W-L-R))*10)/10:Math.round(L+(W-L-R)/2),Y=v=>Math.round((T+(1-(v-y0)/(y1-y0))*(H-T-B))*10)/10;
  const grid=ticks.map(v=>`<line class="an-gl${v===y0?" base":""}" x1="${L}" x2="${W-R}" y1="${Y(v)}" y2="${Y(v)}"/><text class="an-ax" x="${L-8}" y="${Y(v)+4}" text-anchor="end">${label(v)}</text>`).join("");
  const n=span?Math.min(span,Math.max(2,Math.min(6,Math.floor((W-L-R)/96)))):0;
  let xs="";for(let i=0;i<=n;i++){const d=addDaysISO(t0,Math.round(span*i/(n||1)));xs+=`<text class="an-ax" x="${X(d)}" y="${H-8}" text-anchor="${!n?"middle":i===0?"start":i===n?"end":"middle"}">${esc(anDay(d))}</text>`;}
  const path=pts.map((p,i)=>(i?"L":"M")+X(p.d)+","+Y(p.v)).join(""),end=pts[pts.length-1],real=pts.filter(p=>!p.edge),few=real.length<=16;
  const area=pts.length>1?`<path class="an-area" d="${path}L${X(end.d)},${H-B}L${X(pts[0].d)},${H-B}Z"/><path class="an-line" d="${path}"/>`:"";
  const marks=real.map((p,i)=>{const x=X(p.d),y=Y(p.v),a=i?(X(real[i-1].d)+x)/2:L,b=i<real.length-1?(X(real[i+1].d)+x)/2:W-R,last=i===real.length-1;
    const dot=`<circle class="an-dot${last?" last":few?"":" quiet"}" cx="${x}" cy="${y}" r="${last?5:4}" data-at/>`;
    if(still)return dot;
    const was=real[i-1],rows=[[fmtNum(p.v),P.label]];if(was)rows.push([(p.v>=was.v?"+":"-")+fmtNum(Math.abs(p.v-was.v)),"since "+anDay(was.d)]);
    const parts=P.groups.length>1?P.groups.map(g=>[g,anAsOf(g,p.d,P.field)]).filter(r=>r[1]).sort((m,o)=>o[1][P.field]-m[1][P.field]):[];
    parts.slice(0,5).forEach(([g,r])=>rows.push([fmtNum(r[P.field]),g.account||g.platform,g.platform]));
    return `<g class="an-pt" tabindex="${last?0:-1}" role="img" aria-label="${esc(anDay(p.d,true)+": "+fmtNum(p.v)+" "+P.label.toLowerCase())}" ${anTipAttr(AN_DOW[anDow(p.d)]+", "+anDay(p.d),rows,parts.length>5?"and "+plural(parts.length-5,"more account","more accounts"):"")}><rect x="${a}" y="${T}" width="${Math.max(1,b-a)}" height="${H-T-B}"/><line class="an-cross" x1="${x}" x2="${x}" y1="${T}" y2="${H-B}"/>${dot}</g>`;}).join("");
  return `<svg class="an-svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="${still?"img":"group"}" aria-label="${esc(P.label+", "+(real.length>1?"from "+fmtNum(real[0].v)+" on "+anDay(real[0].d)+" to ":"")+fmtNum(end.v)+" on "+anDay(end.d))}">${grid}${xs}${area}${still?marks:`<g data-rove="1">${marks}</g>`}</svg>`;
}
/* Drawn after the panel is in the page, at its real width, so the text is never stretched */
function anPaintLine(){
  const el=document.getElementById("an-plot");if(!el||!anPlot)return;
  const w=el.clientWidth;if(!w&&el.childElementCount)return;
  el.innerHTML=anLineSVG(anPlot,Math.max(260,w||640),w&&w<520?220:320);
}
const anListTable=(sum,head,rows)=>rows.length?`<details class="ad-data an-list"><summary>${sum}</summary><div class="an-listwrap"><table><thead><tr>${head.map((h,i)=>`<th${i?' class="num"':""}>${h}</th>`).join("")}</tr></thead><tbody>${rows.map(r=>"<tr>"+r.map((v,i)=>i?`<td class="num">${v}</td>`:`<th scope="row">${v}</th>`).join("")+"</tr>").join("")}</tbody></table></div></details>`:"";
/* Columns: posts per day, week, month or year, whichever fits the length of the period */
function anBuckets(list,from,to){
  const n=anGap(from,to)+1,unit=n<=16?"day":n<=190?"week":n<=1100?"month":"year",out=[];
  let d=unit==="day"?from:unit==="week"?addDaysISO(from,-anDow(from)):unit==="month"?from.slice(0,8)+"01":from.slice(0,5)+"01-01";
  while(d&&d<=to&&out.length<60){const next=unit==="day"?addDaysISO(d,1):unit==="week"?addDaysISO(d,7):unit==="month"?addDaysISO(d.slice(0,8)+"28",4).slice(0,8)+"01":(+d.slice(0,4)+1)+"-01-01";
    const last=addDaysISO(next,-1);out.push({from:d<from?from:d,to:last>to?to:last,start:d,posts:[],
      label:unit==="year"?d.slice(0,4):unit==="month"?AN_MON[+d.slice(5,7)-1]+(d.slice(5,7)==="01"||!out.length?" "+d.slice(2,4):""):String(+(d<from?from:d).slice(8)),sub:unit==="day"?AN_DOW[anDow(d)].slice(0,3):unit==="week"?AN_MON[+(d<from?from:d).slice(5,7)-1]:""});d=next;}
  let i=0;list.filter(p=>p.date>=from&&p.date<=to).sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:0).forEach(p=>{while(i<out.length-1&&p.date>out[i].to)i++;out[i].posts.push(p);});
  return {unit,list:out};
}
const anCount=ps=>{const n={posted:0,planned:0,late:0,draft:0};ps.forEach(p=>n[anState(p)]++);return n;};
const anSay=n=>AN_STATES.filter(s=>n[s[0]]).map(s=>n[s[0]]+" "+s[1].toLowerCase()).join(", ");
const anStateTile=st=>`<i class="an-tile ${st}" aria-hidden="true"></i>`;
const anLegend=n=>`<ul class="an-legend">${AN_STATES.filter(s=>n[s[0]]||s[0]==="posted"||s[0]==="planned").map(s=>`<li>${anStateTile(s[0])}<b>${fmtNum(n[s[0]])}</b> ${s[1]}</li>`).join("")}</ul>`;
function anColumns(list,from,to,width){
  const {unit,list:bs}=anBuckets(list,from,to),{ticks,label}=anTicks(0,Math.max(1,...bs.map(b=>b.posts.length))),top=ticks[ticks.length-1];
  const every=Math.ceil(bs.length/Math.max(3,Math.floor((width||640)/(unit==="month"?46:30)))),caps=bs.length<=20,at=bs.findIndex(b=>b.from<=anToday&&b.to>=anToday);
  const cols=bs.map((b,i)=>{const n=anCount(b.posts),t=b.posts.length,now=b.from<=anToday&&b.to>=anToday,title=unit==="day"?AN_DOW[anDow(b.from)]+", "+anDay(b.from):unit==="month"?AN_MON[+b.start.slice(5,7)-1]+" "+b.start.slice(0,4):unit==="year"?b.start.slice(0,4):anSpan(b.from,b.to);
    const rows=AN_STATES.filter(s=>n[s[0]]).map(s=>[n[s[0]],s[1],"",s[0]]);
    return `<button type="button" class="an-col${now?" now":""}" tabindex="${now||(i===bs.length-1&&!bs.some(x=>x.from<=anToday&&x.to>=anToday))?0:-1}" data-an="${unit==="day"?"day":"cal"}" data-v="${b.from}" data-n="${t}" aria-label="${esc(title+(now?", now":"")+": "+(anSay(n)||"no posts"))}" ${anTipAttr(title,rows.length?rows:[["0","posts"]],unit==="day"?(t?"Press to open this day in the queue":""):"Press to open this month in the calendar")}><span class="an-col-p">${t?`<span class="an-col-s" data-dyn="height:${t/top*100}%">${caps?`<b>${t}</b>`:""}${["draft","planned","late","posted"].filter(s=>n[s]).map(s=>`<i class="${s}" data-dyn="flex-grow:${n[s]}"></i>`).join("")}</span>`:""}</span><span class="an-col-l">${now||(i%every===0&&(at<0||Math.abs(i-at)>=every))?`<b>${b.label}</b>${b.sub&&(unit==="day"||i===0||now||b.start.slice(5,7)!==bs[i-1].start.slice(5,7)||every>1)?b.sub:""}`:""}</span></button>`;}).join("");
  return `<div class="an-cols"><div class="an-cols-y" aria-hidden="true">${ticks.slice().reverse().map(t=>`<span>${label(t)}</span>`).join("")}</div><div class="an-cols-p" data-dyn="--n:${ticks.length-1}" role="group" aria-label="Posts per ${unit}" data-rove="1">${cols}</div></div>`+
    anListTable("View these numbers as a list",[unit.charAt(0).toUpperCase()+unit.slice(1),...AN_STATES.map(s=>s[1].split(",")[0])],bs.filter(b=>b.posts.length).map(b=>{const n=anCount(b.posts);return [unit==="day"?anDay(b.from):anSpan(b.from,b.to),...AN_STATES.map(s=>n[s[0]])];}));
}
/* One tile per post, one column per day, grouped in weeks. Weeks sit side by side on a wide panel and stack on a narrow one. */
function anTimeline(list,from,to){
  const byDay=new Map();list.forEach(p=>{if(!byDay.has(p.date))byDay.set(p.date,[]);byDay.get(p.date).push(p);});
  const max=Math.max(3,Math.min(5,...[Math.max(...[...byDay.values()].map(v=>v.length),0)])),weeks=[];
  for(let w=addDaysISO(from,-anDow(from));w&&w<=to;w=addDaysISO(w,7)){let total=0;
    const days=AN_DOW.map((name,i)=>{const d=addDaysISO(w,i);if(d<from||d>to)return `<span class="an-day out" aria-hidden="true"><span class="an-stack"></span><span class="an-dn">${+d.slice(8)}</span></span>`;
      const ps=(byDay.get(d)||[]).sort((a,b)=>(a.time||"")<(b.time||"")?-1:1),now=d===anToday,past=d<anToday,cut=ps.length>max?max-1:ps.length;total+=ps.length;
      const rows=ps.slice(0,6).map(p=>[clockText(p.time)||"No time",AN_STATES.find(s=>s[0]===anState(p))[1].split(",")[0]+": "+anCap(p,44),p.platform,anState(p)]);
      const foot=ps.length?(ps.length>6?"and "+(ps.length-6)+" more. ":"")+"Press to open this day in the queue":past?"No posts":"Press to write a post for this day";
      return `<button type="button" class="an-day${now?" now":past?" past":""}" tabindex="${now?0:-1}"${now?' aria-current="date"':""} data-an="day" data-v="${d}" data-n="${ps.length}" aria-label="${esc(name+" "+anDay(d)+(now?", today":"")+": "+(ps.length?anSay(anCount(ps))+". "+ps.slice(0,4).map(p=>p.platform+(p.time?" at "+p.time:"")).join(", "):"no posts"))}" ${anTipAttr(name+", "+anDay(d)+(now?", today":""),rows,foot)}><span class="an-stack">${ps.slice(0,cut).map(p=>anChip(p.platform,anState(p))).join("")}${cut<ps.length?`<b class="an-plus">+${ps.length-cut}</b>`:""}</span><span class="an-dn">${+d.slice(8)}</span></button>`;}).join("");
    const a=w<from?from:w,b=addDaysISO(w,6)>to?to:addDaysISO(w,6);
    weeks.push(`<div class="an-wk"><div class="an-wk-d">${days}</div><div class="an-wk-l"><b>${anSpan(a,b)}</b><span>${total?plural(total,"post","posts"):"No posts"}</span></div></div>`);}
  return `<div class="an-weeks" data-dyn="--an-rows:${max}" role="group" aria-label="Posts by day" data-rove="7"><div class="an-wk-h" aria-hidden="true">${AN_DOW.map(n=>`<span>${n.slice(0,3)}</span>`).join("")}</div>${weeks.join("")}</div>`+
    anListTable("View these numbers as a list",["Day",...AN_STATES.map(s=>s[1].split(",")[0])],[...byDay.keys()].sort().map(d=>{const n=anCount(byDay.get(d));return [anDay(d),...AN_STATES.map(s=>n[s[0]])];}));
}
function anActivity(c,width){
  const first=c.mine.filter(p=>p.date).map(p=>p.date).sort()[0]||c.today,from=c.start||(first<c.today?first:c.today),ahead=c.own?c.today:addDaysISO(c.today,6),to=addDaysISO(ahead,6-anDow(ahead));
  const inView=c.mine.filter(p=>p.date&&p.date>=from&&p.date<=to),most=Math.max(0,...Object.values(inView.reduce((m,p)=>{m[p.date]=(m[p.date]||0)+1;return m;},{})));
  const later=c.mine.filter(p=>p.date>to&&p.status!=="posted").length,noDate=c.mine.filter(p=>!p.date&&p.status!=="posted").length;
  const span=c.days||Math.max(7,anGap(first,c.today)+1),perWeek=Math.round(c.done.length/(span/7)*10)/10,tiles=anGap(from,to)<56&&most<=8;
  /* the platform list always shows every platform, so a second press can move the filter */
  const by={};posts.filter(p=>p.date&&p.date>=from&&p.date<=to&&p.status!=="draft").forEach(p=>{(by[p.platform]=by[p.platform]||{posted:0,planned:0,late:0})[anState(p)]++;});
  const plats=Object.entries(by).map(([n,x])=>({n,x,t:x.posted+x.planned+x.late})).sort((a,b)=>b.t-a.t),sum=plats.reduce((s,p)=>s+p.t,0),maxP=plats.length?plats[0].t:1,on=c.scope?c.scope.platform:"";
  const bars=plats.length?`<div class="an-plats"><h4>By platform <span>${plural(sum,"post","posts")}, drafts not counted. Press one to see only that platform.</span></h4><div class="an-plat-g">${plats.map(({n,x,t})=>{const pc=Math.round(t/sum*100);
    return `<button type="button" class="an-plat" aria-pressed="${on===n}" data-an="scope" data-v="${esc(n)}|*" data-fkey="an-plat-${esc(n)}" aria-label="${esc(n+": "+plural(t,"post","posts")+", "+pc+"% of all. "+anSay({...x,draft:0}))}" ${anTipAttr(n,AN_STATES.slice(0,3).filter(s=>x[s[0]]).map(s=>[x[s[0]],s[1],"",s[0]]),pc+"% of the posts in this view")}>${anChip(n,"pl")}<span class="an-plat-n">${esc(n)}</span><span class="an-bar" data-dyn="width:${t/maxP*100}%">${["posted","late","planned"].filter(s=>x[s]).map(s=>`<i class="${s}" data-dyn="flex-grow:${x[s]}"></i>`).join("")}</span><span class="an-plat-v"><b>${fmtNum(t)}</b> ${pc}%</span></button>`;}).join("")}</div></div>`:"";
  const notes=[later?plural(later,"post is","posts are")+" planned after "+anDay(to)+".":"",noDate?plural(noDate,"post has","posts have")+" no date yet.":""].filter(Boolean).join(" ");
  return `<section class="panel an-act"><div class="an-h"><div><h3 class="ad-ct">Posting activity</h3><p class="ad-cs">${anSpan(from,to)}. ${c.done.length?perWeek+" posted a week on average.":"Nothing marked posted in this period."}</p></div>${anLegend(anCount(inView))}</div>${
    inView.length?(tiles?anTimeline(inView,from,to):anColumns(inView,from,to,width)):`<p class="ad-none">No dated posts here${c.scope?" for "+esc(c.scope.label):""} yet. Give a post a date and it shows on its day.<span class="emptyact"><button type="button" class="ghost" data-act="openSection" data-ev="click" data-args='["composer"]'>Write a post</button></span></p>`}${notes?`<p class="an-note">${notes} <button type="button" class="plain" data-an="${later?"cal":"queue"}" data-v="${later?addDaysISO(to,1):""}">${later?"Open the calendar":"Open the queue"}</button></p>`:""}${bars}</section>`;
}
/* Best posts. Numbers of a connected account come from the server; typing them in is the second way.
   Posts that could not be read stand under their reason, with the one step that solves it. */
function anBestPosts(c){
  const key=anBestBy.slice(7),name=AN_RESULTS.find(r=>r[0]===anBestBy)[1],online=!!backend.token,val=p=>resultOf(p,key);
  const ranked=c.done.filter(p=>val(p)>0).sort((a,b)=>val(b)-val(a)),top=ranked.slice(0,anTopAll?50:5),max=top.length?val(top[0]):1;
  const rest=c.done.filter(p=>!hasResult(p)).sort((a,b)=>a.date<b.date?1:-1),withR=c.done.length-rest.length,groups=[];
  rest.forEach(p=>{const i=resultWhy(p),why=i?i.why:"";let g=groups.find(x=>x.why===why);if(!g)groups.push(g={why,step:i?i.step:"",list:[]});g.list.push(p);});
  groups.sort((a,b)=>!!b.step-!!a.step);
  const limit=anRestAll?50:groups.length>1?3:5,cut=groups.some(g=>g.list.length>(groups.length>1?3:5)),need=groups.some(g=>g.step);
  const form=p=>`<form class="an-res" data-an-form="${numId(p.id)}">${AN_RESULTS.map(([k,l])=>`<label>${l}<input type="text" inputmode="numeric" autocomplete="off" name="${k}" value="${p[k]||""}" placeholder="0"></label>`).join("")}<span class="an-res-a"><button type="submit" class="btn small">Save</button><button type="button" class="ghost small" data-an="result" data-v="0">Cancel</button></span>${resultLater(p)?`<p class="an-res-n">${esc(resultLater(p))}</p>`:""}<p class="an-err" role="alert" hidden></p></form>`;
  const who=p=>`<span class="an-post-t"><span>${esc(anCap(p,90))}</span><small>${esc(p.platform)}, ${anDay(p.date)}</small>${resultSource(p)?`<small class="an-post-s">${esc(resultSource(p))}</small>`:""}</span>`;
  const row=(p,need)=>{const open=anResultId===p.id,views=!p[anBestBy]&&key==="reach",told=(p.result_info||{}).got||{};
    return `<li class="an-post${open?" open":""}">${anChip(p.platform,"pl")}${who(p)}${need?"":`<span class="an-post-b" tabindex="0" role="img" aria-label="${esc(resultWords(p))}" ${anTipAttr(anCap(p,60),[...AN_RESULTS.map(([k,l])=>[p[k]?fmtNum(p[k]):"0",l]),...(told.views===undefined?[]:[[fmtNum(told.views),"Views"]])],p.platform+", "+anDay(p.date)+(p.time?" at "+p.time:""))}><span class="an-bar"><i class="posted" data-dyn="width:${val(p)/max*100}%"></i></span><b>${anBig(val(p))}${views?"<small>views</small>":""}</b></span>`}${open?"":`<span class="an-post-a">${need&&resultWhy(p)&&resultWhy(p).step!=="connect"?resultStepBtn(p):""}<button type="button" class="plain" data-an="result" data-v="${numId(p.id)}" data-fkey="an-res-${numId(p.id)}" aria-label="${need?"Add":"Edit"} results of ${esc(p.platform)} post from ${anDay(p.date)}">${need?"Add":"Edit"}</button></span>`}${open?form(p):""}</li>`;};
  const byHand=anByHand||rest.some(p=>p.id===anResultId);
  const hand=rest.length?`<button type="button" class="an-fold" aria-expanded="${byHand}" aria-controls="an-rest" data-an="byhand" data-fkey="an-byhand"><span>${withR||need?plural(rest.length,"posted post has","posted posts have")+" no results"+(need?". See what "+(rest.length===1?"it needs":"they need"):""):"Type results in yourself"}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button>
    <div id="an-rest"${byHand?"":" hidden"}>${groups.map(g=>(g.why?`<div class="an-grp"><p>${g.list.length>1?plural(g.list.length,"post","posts")+". ":""}${esc(g.why)}</p>${g.step==="connect"?resultStepBtn(g.list[0]):""}</div>`:"")+`<ul class="an-posts">${g.list.slice(0,limit).map(p=>row(p,true)).join("")}</ul>`).join("")}${cut?`<button type="button" class="plain" data-an="restall" data-fkey="an-restall">${anRestAll?"Show fewer":rest.length>50&&groups.length<2?"Show the newest 50":"Show all "+rest.length}</button>`:""}</div>`:"";
  /* why a post is missing from this ranking although its numbers came in */
  const gaps=[...new Set(c.done.filter(p=>p.result_info&&p.result_info.note&&!val(p)&&p.result_info.got[key]===undefined&&p.result_info.at).map(p=>p.result_info.note))].slice(0,2).join(" ");
  const none=!c.done.length?`<p class="ad-none">No post is marked Posted ${c.days?"in this period":"yet"}. ${c.scope?"Try all accounts or a longer period.":"Mark a post as Posted in the queue and rank it here."}<span class="emptyact"><button type="button" class="ghost" data-act="openSection" data-ev="click" data-args='["queue"]'>Open the queue</button></span></p>`
    :withR?`<p class="an-note">No post has ${name.toLowerCase()} yet. Pick another number.</p>`
    :`<div class="an-auto"><b>No results yet</b><p>${online?"The numbers your platform gives come in by themselves for posts of a connected account.":"Sign in and connect an account, and OmniSocial reads the numbers its platform gives for your posts."}</p>${connections.some(x=>x.status==="connected")?"":`<button type="button" class="btn small" data-act="openSection" data-ev="click" data-args='["connect"]'>Connect an account</button>`}</div>`;
  const src=online&&c.done.length?anSource():null;
  return `<section class="panel an-best"><div class="an-h"><div><h3 class="ad-ct">What worked best</h3><p class="ad-cs">${withR?"Posted posts with results, by "+name.toLowerCase()+(top.some(p=>!p[anBestBy])?", or by views where the platform gives no reach":""):"Your posts, ranked by reach, saves or clicks"}</p></div>${withR?`<div class="an-seg" role="group" aria-label="Rank posts by">${AN_RESULTS.map(([k,l])=>`<button type="button" aria-pressed="${k===anBestBy}" data-an="best" data-v="${k}" data-fkey="an-best-${k}">${l}</button>`).join("")}</div>`:""}</div>${
    src?`<div class="an-src" id="an-src"><p role="status">${esc(src.text)}</p>${src.button?`<button type="button" class="ghost small" data-an="read" data-fkey="an-read"${anRead.busy?' aria-busy="true"':""}>Refresh</button>`:""}</div>${src.stale?`<div class="an-grp"><p>${esc(src.stale.result_info.why)}</p>${resultStepBtn(src.stale)}</div>`:""}`:""}${
    top.length?`<ol class="an-posts">${top.map(p=>row(p)).join("")}</ol>${ranked.length>5?`<button type="button" class="plain" data-an="topall" data-fkey="an-topall">${anTopAll?"Show the best 5":"Show "+(ranked.length>50?"the best 50":"all "+ranked.length)}</button>`:""}`:none}${gaps?`<p class="an-note">${esc(gaps)}</p>`:""}${hand}</section>`;
}
/* Best time: every post is measured against the usual reach of its own platform, so a big account does not win for its hour */
function anBestTime(c){
  const key=p=>p.platform+"|"+anNorm(p.account),part=p=>{const h=parseInt(String(p.time).slice(0,2),10);return AN_PARTS.findIndex(x=>h>=x[1]&&h<x[2]);};
  const list=c.mine.filter(p=>p.status==="posted"&&p.date&&p.time&&p.result_reach>0&&part(p)>=0),sum=new Map();
  list.forEach(p=>{const s=sum.get(key(p))||[0,0];s[0]+=p.result_reach;s[1]++;sum.set(key(p),s);});
  const use=list.filter(p=>sum.get(key(p))[1]>1),need=6,lift=p=>p.result_reach/(sum.get(key(p))[0]/sum.get(key(p))[1]);
  const pick=of=>{const m=new Map();use.forEach(p=>{const k=of(p);if(!m.has(k))m.set(k,[]);m.get(k).push(p);});
    const r=[...m].filter(x=>x[1].length>1).map(([k,ps])=>({k,n:ps.length,x:ps.reduce((s,p)=>s+lift(p),0)/ps.length})).sort((a,b)=>b.x-a.x);return r.length>1&&r[0].x>=1.05?r[0]:null;};
  return {use,need,part,lift,enough:use.length>=need,time:use.length>=need?pick(part):null,day:use.length>=need?pick(p=>anDow(p.date)):null,cells:list};
}
function anRhythm(c){
  const bt=anBestTime(c),byRes=anHeatBy==="results"&&bt.cells.length>0,cells=AN_DOW.map(()=>AN_PARTS.map(()=>[]));
  (byRes?bt.cells:c.mine.filter(p=>p.status!=="draft"&&p.date&&p.time&&(!c.start||p.date>=c.start)&&(!c.own||p.date<=c.today))).forEach(p=>{const i=bt.part(p);if(i>=0)cells[anDow(p.date)][i].push(p);});
  const val=ps=>ps.length?(byRes?Math.round(ps.reduce((s,p)=>s+p.result_reach,0)/ps.length):ps.length):0,flat=cells.flat(),max=Math.max(byRes?1:3,...flat.map(val)),any=flat.some(x=>x.length);
  const grid=any?`<div class="an-heat" role="group" aria-label="${byRes?"Average reach":"Posts"} by weekday and time of day" data-rove="5"><span></span>${AN_PARTS.map(p=>`<span class="an-hc" aria-hidden="true"><b>${p[0]}</b><small>${String(p[1]).padStart(2,"0")} to ${p[2]===24?"24":String(p[2]).padStart(2,"0")}</small></span>`).join("")}${AN_DOW.map((n,r)=>`<span class="an-hr" aria-hidden="true">${n.slice(0,3)}</span>`+cells[r].map((ps,i)=>{const v=val(ps),t=n+" "+AN_PARTS[i][0].toLowerCase();
    return `<span class="an-hm lv${v?Math.min(4,Math.ceil(v/max*4)):0}" tabindex="${r||i?-1:0}" role="img" aria-label="${esc(t+": "+(byRes&&ps.length?"average reach "+fmtNum(v)+" from ":"")+plural(ps.length,"post","posts"))}" ${anTipAttr(t,byRes&&ps.length?[[fmtNum(v),"average reach"],[ps.length,ps.length===1?"post":"posts"]]:[[ps.length,ps.length===1?"post":"posts"]],byRes?"":Object.entries(ps.reduce((m,p)=>{m[p.platform]=(m[p.platform]||0)+1;return m;},{})).map(([k,x])=>k+" "+x).join(", "))}>${v?(byRes?anShort(v):v):""}</span>`;}).join("")).join("")}</div>`
    :'<p class="ad-none">Posts with a date and a time show their rhythm here.</p>';
  const more=bt.need-bt.use.length,up=x=>Math.round((x.x-1)*100)+"% above your usual reach";
  const best=bt.time||bt.day?`<b>${esc([bt.day?AN_DOW[bt.day.k]:"",bt.time?AN_PARTS[bt.time.k][0].toLowerCase():""].filter(Boolean).join(" and ").replace(/^./,x=>x.toUpperCase()))}</b><span>${[bt.day?AN_DOW[bt.day.k]+" posts get "+up(bt.day):"",bt.time?AN_PARTS[bt.time.k][0].toLowerCase()+" posts get "+up(bt.time):""].filter(Boolean).join(", ").replace(/^./,x=>x.toUpperCase())}. Based on ${bt.use.length} posts with results.</span>`
    :bt.enough?`<b>No time stands out yet</b><span>Your ${bt.use.length} posts with results reach about the same at every time. Try one new time slot and compare.</span>`
    :`<b>Not enough data yet</b><span>Add the reach of ${plural(more,"more posted post","more posted posts")}, at least two on the same platform, and your best time shows here.</span><span class="an-meter" role="img" aria-label="${bt.use.length} of ${bt.need} posts ready"><i data-dyn="width:${bt.use.length/bt.need*100}%"></i></span><small>${bt.use.length} of ${bt.need} posts ready</small>`;
  return `<section class="panel an-rhythm"><div class="an-h"><div><h3 class="ad-ct">When you post</h3><p class="ad-cs">${byRes?"Average reach of posted posts, all time":"Posted, planned and late posts"+(c.days?" in this view":"")}</p></div>${bt.cells.length?`<div class="an-seg" role="group" aria-label="Colour the grid by"><button type="button" aria-pressed="${!byRes}" data-an="heat" data-v="posts" data-fkey="an-heat-p">Posts</button><button type="button" aria-pressed="${byRes}" data-an="heat" data-v="results" data-fkey="an-heat-r">Reach</button></div>`:""}</div>${grid}<div class="an-time"><h4>Best time to post</h4>${best}</div></section>`;
}
function anCompare(){
  const el=document.getElementById("an-compare");if(!el)return;
  const {end:today,before,days}=anWindow(),shown=new Set(anGroups(true).map(g=>g.key));
  const rows=anAllGroups(true).filter(g=>anAsOf(g,today)).map(g=>{const f=anAsOf(g,today),r=anAsOf(g,today,"reach"),ch=anChange([g],"followers",today,before);
    return {g,end:f,followers:+f.followers||0,change:ch.diff,first:ch.logged,pct:ch.pct,reach:r?+r.reach:null,engagement:r?+r.engagement||0:null,rate:r?Math.round((+r.engagement||0)/r.reach*1000)/10:null,posts_count:+f.posts_count||0,date:f.date,old:!!before&&f.date<=before};});
  if(!rows.length){el.innerHTML='<div class="empty"><b>Comparison starts with your first record.</b></div>';return;}
  const cols=[["followers","Followers"],["change",days?"Change, "+plural(days,"day","days"):"Change since first"],["reach","Weekly reach"],["engagement","Engagement"],["rate","Engagement rate"],["posts_count","Posts a week"],["date","Last logged"]];
  const val=(r,k)=>r[k]===null?-Infinity:r[k];rows.sort((a,b)=>val(a,anCmpSort)<val(b,anCmpSort)?1:val(a,anCmpSort)>val(b,anCmpSort)?-1:b.followers-a.followers);
  const max=Math.max(1,...rows.map(r=>r.followers)),none='<span class="an-nil">Not logged</span>';
  el.innerHTML=`<label class="an-cmp-sort">Sort by <select data-an-sort aria-label="Sort accounts by">${cols.map(([k,l])=>`<option value="${k}"${k===anCmpSort?" selected":""}>${l}</option>`).join("")}</select></label><table class="an-table an-cmp"><thead><tr><th scope="col">Account</th>${cols.map(([k,l])=>`<th scope="col" class="num" aria-sort="${k===anCmpSort?"descending":"none"}"><button type="button" data-an="sort" data-v="${k}" data-fkey="an-sort-${k}">${l}</button></th>`).join("")}</tr></thead><tbody>${rows.map(r=>{
    const cells={followers:`<span class="an-cmp-f"><b>${anBig(r.followers)}</b><span class="an-bar"><i class="posted" data-dyn="width:${r.followers/max*100}%"></i></span></span>`,change:r.change===null?'<span class="an-nil">'+(r.first?"First record":"No new record")+'</span>':r.change?`<span class="an-delta ${r.change>0?"up":"down"}"><b>${anArrow(r.change>0)}${r.change>0?"+":"-"}${anBig(Math.abs(r.change))}${r.pct?" ("+r.pct+"%)":""}</b></span>`:"0",
      reach:r.reach===null?none:anBig(r.reach),engagement:r.engagement===null?none:anBig(r.engagement),rate:r.rate===null?none:r.rate+"%",posts_count:fmtNum(r.posts_count),date:anDay(r.date)+(r.old?' <span class="an-nil">before this period</span>':"")};
    const on=analyticsPlatform.split("\n").includes(r.g.raw);
    return `<tr class="${on?"sel":""}"><th scope="row"><button type="button" class="an-cmp-a" aria-pressed="${on}" data-act="selectAnalyticsPlatform" data-ev="click" data-args='["${escArg(r.g.raw)}"]'>${anChip(r.g.platform,"pl")}<span>${esc(r.g.account||r.g.platform)}<small>${esc(r.g.account?r.g.platform:"Whole platform")}${shown.has(r.g.key)?"":", not added to the totals"}</small></span></button></th>${cols.map(([k,l])=>`<td class="num" data-l="${l}">${cells[k]}</td>`).join("")}</tr>`;}).join("")}</tbody></table>`;
}
/* ---- Own dates, several accounts, the posts of a day and the table per platform ---- */
function setAnalyticsDates(from,to){anOwn={from,to};anGrow=true;renderStats();}
/* What can be ticked: every account with numbers, and a platform that only has posts */
function anChoices(all){
  const plats=[...new Set([...all.map(g=>g.platform),...posts.filter(p=>p.date).map(p=>p.platform)])].sort((a,b)=>a.localeCompare(b));
  return plats.flatMap(p=>{const gs=all.filter(g=>g.platform===p&&anNorm(g.account));return gs.length?gs.map(g=>({v:g.raw,platform:p,account:g.account})):[{v:p+"|*",platform:p,account:""}];});
}
function anTicked(all){const on=analyticsPlatform.split("\n");return new Set(anChoices(all).filter(x=>on.includes(x.v)||on.includes(x.platform+"|*")).map(x=>x.v));}
const anScopeNames=s=>s.parts?s.parts.slice(0,6).map(x=>x.label).join(", ")+(s.parts.length>6?" and "+(s.parts.length-6)+" more":""):s.label;
const anInitials=name=>(String(name).replace(/[^\p{L}\p{N}\s]/gu," ").trim().split(/\s+/).slice(0,2).map(w=>[...w][0]||"").join("")||"?").toUpperCase();
/* One small window under the control row: the dates or the accounts */
let anPopKind="",anPopFrom=null;
function anClosePop(back){const p=document.getElementById("an-pop");if(!p||p.hidden)return;p.hidden=true;p.replaceChildren();document.getElementById("an-own").setAttribute("aria-expanded","false");anPopKind="";if(back&&anPopFrom)anPopFrom.focus({preventScroll:true});}
function anMonth(back){const now=karachiDate(),first=now.slice(0,8)+"01";if(!back)return [first,now];const last=addDaysISO(first,-1);return [last.slice(0,8)+"01",last];}
function anOpenPop(kind,from){
  const p=document.getElementById("an-pop"),again=anPopKind===kind;anClosePop(again);if(again)return;
  anPopKind=kind;anPopFrom=from;
  if(kind==="dates"){
    const w=anWindow(),now=w.now,a=w.start||addDaysISO(now,-6),b=w.end;
    p.setAttribute("aria-label","Choose dates");from.setAttribute("aria-expanded","true");
    p.innerHTML=`<form novalidate><div class="an-pop-q"><button type="button" class="ghost small" data-pop="month">This month</button><button type="button" class="ghost small" data-pop="last">Last month</button></div>
      <div class="an-pop-d"><label>First day<input type="date" id="an-from" aria-label="First day" max="${now}" value="${a}" required></label><label>Last day<input type="date" id="an-to" aria-label="Last day" max="${now}" value="${b}" required></label></div>
      <p class="an-pop-s" id="an-pop-s" role="status"></p><button type="submit" class="btn small">Show these dates</button></form>`;
    anPopDates();
  }else{
    const all=anGroups(),on=anTicked(all);p.setAttribute("aria-label","Choose accounts");
    p.innerHTML=`<fieldset class="an-pop-l"><legend>Accounts on this page</legend><label class="an-pop-i"><input type="checkbox" data-pick=""${on.size?"":" checked"}><span>All accounts</span></label>${anChoices(all).map(x=>`<label class="an-pop-i"><input type="checkbox" data-pick="${esc(x.v)}"${on.has(x.v)?" checked":""}>${anChip(x.platform,"pl")}<span>${esc(x.account||x.platform)}${x.account?`<small>${esc(x.platform)}</small>`:""}</span></label>`).join("")}</fieldset><button type="button" class="btn small" data-pop="close">Done</button>`;
  }
  p.hidden=false;
  const box=p.parentElement.getBoundingClientRect(),at=from.getBoundingClientRect().left-box.left;
  p.style.setProperty("--an-x",Math.max(0,Math.min(at,box.width-p.offsetWidth))+"px");
  p.scrollIntoView({block:"nearest",behavior:"instant"});p.querySelector(kind==="dates"?"button":"input").focus({preventScroll:true});
}
/* Says which days are compared while they are being chosen */
function anPopDates(){
  const a=document.getElementById("an-from").value,b=document.getElementById("an-to").value,s=document.getElementById("an-pop-s"),now=karachiDate();
  const bad=!a||!b?"Choose the first and the last day.":a>b?"The first day is after the last day.":b>now?"The last day is after today.":a<"2000-01-01"?"The first day is too long ago.":"";
  s.classList.toggle("over",!!bad);const n=bad?0:anGap(a,b)+1;
  s.textContent=bad||anSpan(a,b)+", compared with "+anSpan(addDaysISO(a,-n),addDaysISO(a,-1));
  return bad?null:[a,b];
}
function anBuildPops(sec,range){
  const box=document.createElement("div");box.className="an-pops";box.innerHTML='<div class="an-pop" id="an-pop" role="dialog" hidden></div>';range.after(box);
  const pop=box.firstElementChild;
  pop.addEventListener("submit",e=>{e.preventDefault();const d=anPopDates();if(!d)return document.getElementById("an-from").focus();anClosePop(true);setAnalyticsDates(...d);});
  pop.addEventListener("click",e=>{const b=e.target.closest("[data-pop]");if(!b)return;anClosePop(true);if(b.dataset.pop!=="close")setAnalyticsDates(...anMonth(b.dataset.pop==="last"));});
  pop.addEventListener("input",e=>{if(e.target.type==="date")anPopDates();});
  pop.addEventListener("change",e=>{const i=e.target;if(i.dataset.pick===undefined)return;
    const all=anGroups(),list=anChoices(all),on=anTicked(all);if(!i.dataset.pick)on.clear();else if(i.checked)on.add(i.dataset.pick);else on.delete(i.dataset.pick);
    analyticsPlatform=on.size===list.length?"":list.filter(x=>on.has(x.v)).map(x=>x.v).join("\n");renderStats();});
  box.addEventListener("keydown",e=>{if(e.key==="Escape"&&!pop.hidden){e.stopPropagation();anClosePop(true);}});
  document.addEventListener("click",e=>{if(!pop.hidden&&!pop.contains(e.target)&&!e.target.closest("#an-own,#an-scope,#dp-pop"))anClosePop();});
}
function anPaintPops(c){
  const b=document.getElementById("an-own");if(!b)return;
  b.textContent=anOwn?anSpan(anOwn.from,anOwn.to):"Dates";b.setAttribute("aria-label",anOwn?"Dates: "+b.textContent:"Choose dates");
  b.parentElement.querySelectorAll("[data-range]").forEach(x=>x.setAttribute("aria-pressed",String(x===b?!!anOwn:!anOwn&&+x.dataset.range===analyticsRange)));
  if(anPopKind==="pick"){const on=anTicked(c.all);document.querySelectorAll("#an-pop [data-pick]").forEach(i=>{i.checked=i.dataset.pick?on.has(i.dataset.pick):!on.size;});}
}
/* The exact days on show and the days they are compared with */
const anWhen=c=>`<p class="an-when">${c.days?anSpan(c.start,c.today)+", compared with "+anSpan(c.prevFrom,c.before):"All time, "+anSpan(c.first,c.today)}</p>`;
/* Likes, comments and views are only known when the platform gave them */
const anGot=(p,k)=>{const v=((p.result_info||{}).got||{})[k];return v===undefined?null:v;};
const anNum=(p,k)=>k==="reach"?p.result_reach||anGot(p,"reach"):anGot(p,k);
const anStamp=iso=>{const d=new Date(iso);return anDay(localDate(d))+", "+clockText(String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0"));};
function anPostNums(p){
  const all=[["Reach",p.result_reach||anGot(p,"reach")],["Views",anGot(p,"views")],["Likes",anGot(p,"likes")],["Comments",anGot(p,"comments")],["Saves",p.result_saves||anGot(p,"saves")],["Clicks",p.result_clicks||anGot(p,"clicks")]].filter(x=>x[1]!==null);
  return all.map(([l,v],i)=>(i?l.toLowerCase():l)+" "+fmtNum(v)).join(", ");
}
/* The posts of one day with their pictures and numbers. A press opens the post. */
function anOpenDay(d){
  const list=anContext().mine.filter(p=>p.date===d).sort((a,b)=>(a.time||"")<(b.time||"")?-1:1);if(!list.length)return openQueueDay(d);
  const row=p=>{const st=anState(p),nums=anPostNums(p),live=safeUrl(p.live_url);return `<li><button type="button" class="an-dayp-b" data-post="${numId(p.id)}">${OmniPostParts.tile?OmniPostParts.tile(p,""):anChip(p.platform,"pl")}<span><b dir="auto">${esc(anCap(p,120))}</b><small>${esc(p.platform)}${p.account?" "+esc(p.account):""}${p.time?", "+clockText(p.time):""}. ${AN_STATES.find(s=>s[0]===st)[1]}</small>${nums?`<small>${nums}</small>`:st==="posted"?"<small>No numbers yet</small>":""}</span></button>${live?`<a class="plain" href="${esc(live)}" target="_blank" rel="noopener noreferrer" aria-label="Open the live ${esc(p.platform)} post in a new tab">Live post</a>`:""}</li>`;};
  postDialog({title:AN_DOW[anDow(d)]+", "+anDay(d),id:"an-day",body:`<p class="sub">${plural(list.length,"post","posts")}. Press one to open it.</p><ul class="an-dayp">${list.map(row).join("")}</ul><div class="row"><button type="button" class="ghost" data-day-queue>Open this day in the queue</button></div>`,
    wire:dlg=>dlg.addEventListener("click",e=>{const b=e.target.closest("[data-post]");
      if(b){dlg.close();openCalPost(+b.dataset.post);}else if(e.target.closest("[data-day-queue]")){dlg.close();openQueueDay(d);}})});
}
/* Posts of the period and the sum of their numbers, next to the same number of days before. A sum without any number stays empty. */
function anPlatformRows(c,scoped){
  const list=scoped?c.mine:posts,groups=scoped?c.groups:c.all,posted=list.filter(p=>p.status==="posted"&&p.date);
  const sum=(ps,k)=>{let s=0,n=0;ps.forEach(p=>{const v=anNum(p,k);if(v!==null){s+=v;n++;}});return n?s:null;};
  const pair=(now,was,k)=>{const a=sum(now,k),b=sum(was,k),v=a===null&&!now.length&&b!==null?0:a;return {now:v,diff:v===null||b===null?null:v-b};};
  const make=(name,ps,gs)=>{
    const now=ps.filter(p=>(!c.start||p.date>=c.start)&&p.date<=c.today),was=c.days?ps.filter(p=>p.date>=c.prevFrom&&p.date<=c.before):[];let reach=pair(now,was,"reach");
    if(reach.now===null&&name){const v=pair(now,was,"views");if(v.now!==null)reach={...v,views:true};}
    const at=now.map(p=>(p.result_info||{}).at||"").sort().pop(),typed=now.some(p=>(p.result_reach||p.result_saves||p.result_clicks)&&!(p.result_info||{}).at),rec=gs.map(g=>anAsOf(g,c.today)).filter(Boolean).sort((a,b)=>a.date<b.date?1:-1)[0],fol=anChange(gs,"followers",c.today,c.before);
    return {name,ps:now.length+was.length,posts:{now:now.length,diff:c.days?now.length-was.length:null},reach,likes:pair(now,was,"likes"),comments:pair(now,was,"comments"),fol:{now:fol.cur,diff:c.days?fol.diff:null},
      from:[at?"Posts loaded "+anStamp(at):typed?"Posts typed in":now.length?"No numbers of posts yet":"",rec?(c.sample?"Demo followers":(rec.source==="api"?"Followers loaded ":!rec.source||rec.source==="manual"?"Followers typed in ":"Followers imported ")+anDay(rec.date)):"No followers logged"].filter(Boolean)};};
  const rows=[...new Set([...groups.map(g=>g.platform),...posted.map(p=>p.platform)])].map(n=>make(n,posted.filter(p=>p.platform===n),groups.filter(g=>g.platform===n))).filter(r=>r.ps||r.fol.now!==null);
  rows.sort((a,b)=>b.posts.now-a.posts.now||(b.fol.now||0)-(a.fol.now||0));
  if(!scoped&&rows.length>1)rows.unshift({...make("",posted,groups),from:[]});
  return rows;
}
function anPlatforms(c){
  const rows=anPlatformRows(c),cols=[["posts","Posts"],["reach","Reach"],["likes","Likes"],["comments","Comments"],["fol","Followers"]],views=rows.filter(r=>r.reach.views).map(r=>r.name);
  const some=k=>rows.some(r=>["reach","likes","comments"].some(x=>r[x][k]!==null)),noOld=c.days>0&&some("now")&&!some("diff"); /* nothing to compare with: said once under the table, not in every cell */
  const cell=(x,k)=>x.now===null?`<span class="an-nil">${k==="fol"?"Not logged":"No numbers"}</span>`:`<b>${anBig(x.now)}</b>${x.views?" <small>views</small>":""}${!c.days?"":x.diff===null?noOld?"":'<span class="an-delta">No earlier numbers</span>':x.diff?`<span class="an-delta ${x.diff>0?"up":"down"}"><b>${anArrow(x.diff>0)}${x.diff>0?"+":"-"}${anBig(Math.abs(x.diff))}</b></span>`:'<span class="an-delta">No change</span>'}`;
  const on=n=>n?!!c.scope&&(c.scope.parts||[c.scope]).some(s=>s.platform===n):!c.scope,known=rows.some(r=>r.likes.now!==null||r.comments.now!==null);
  const notes=[noOld?"No earlier reach, likes or comments from "+anSpan(c.prevFrom,c.before)+" to compare with.":"",views.length?views.join(" and ")+(views.length===1?" gives":" give")+" views instead of reach. Views are not added to the total.":"",known?"":"Likes and comments come in with the numbers of a connected account."].filter(Boolean).join(" ");
  return `<section class="panel an-pf"><div class="an-h"><div><h3 class="ad-ct">Results by platform</h3><p class="ad-cs">Reach, likes and comments of the posts in this period. Press a row to see only that platform.</p></div></div>${rows.length?`<div class="an-pfw"><table class="an-table an-cmp an-pft"><thead><tr><th scope="col">Platform</th>${cols.map(([,l])=>`<th scope="col" class="num">${l}</th>`).join("")}<th scope="col">Where the numbers come from</th></tr></thead><tbody>${rows.map(r=>`<tr class="${r.name&&on(r.name)?"sel":""}" data-an="scope" data-v="${r.name?esc(r.name)+"|*":""}"><th scope="row"><button type="button" class="an-cmp-a" aria-pressed="${on(r.name)}" data-an="scope" data-v="${r.name?esc(r.name)+"|*":""}" data-fkey="an-pf-${esc(r.name)}">${r.name?anChip(r.name,"pl"):""}<span>${esc(r.name||"All platforms")}</span></button></th>${cols.map(([k,l])=>`<td class="num" data-l="${l}">${cell(r[k],k)}</td>`).join("")}<td class="an-pf-s"${r.from.length?' data-l="Where the numbers come from"':""}>${r.from.map(t=>`<small>${esc(t)}</small>`).join("")}</td></tr>`).join("")}</tbody></table></div>${notes?`<p class="an-note">${esc(notes)}</p>`:""}`:'<p class="ad-none">A platform shows here once one of its posts is marked Posted or its followers are logged.</p>'}</section>`;
}
/* The posts of the period with every number that is known. An empty cell means the platform did not give it. */
function exportAnalyticsPosts(){
  const c=anContext(true),rows=c.done.slice().sort((a,b)=>a.date+(a.time||"")<b.date+(b.time||"")?-1:1),v=x=>x===null?"":x;if(!rows.length)return toast("No post is marked Posted in this period");
  downloadText("omnisocial-post-results.csv",["date,time,platform,account,text,reach,views,likes,comments,saves,clicks,loaded_from,loaded_at,link",
    ...rows.map(p=>[p.date,p.time,p.platform,p.account,effectiveVariant(p)||p.text,...["reach","views","likes","comments"].map(k=>v(anNum(p,k))),p.result_saves||v(anGot(p,"saves")),p.result_clicks||v(anGot(p,"clicks")),(p.result_info||{}).at?p.result_info.from:"",(p.result_info||{}).at||"",safeUrl(p.live_url)].map(csvCell).join(","))].join("\n")+"\n");
  toast(plural(rows.length,"post","posts")+" exported to CSV");
}
function setAnalyticsMetric(m){analyticsMetric=m;anGrow=true;renderStats();}
function clearAnalyticsPlatform(){analyticsPlatform="";renderStats();}
function setAnalyticsScope(v){analyticsPlatform=v===analyticsPlatform?"":v;renderStats();}
/* The filter: every account with numbers, and every platform with posts */
function anPaintScope(all){
  const sel=document.getElementById("an-scope");if(!sel)return;
  const plats=[...new Set([...all.map(g=>g.platform),...posts.filter(p=>p.date).map(p=>p.platform)])].sort((a,b)=>a.localeCompare(b)),opts=[["","All accounts"]];
  plats.forEach(p=>{const gs=all.filter(g=>g.platform===p&&anNorm(g.account));opts.push([p+"|*",p+(gs.length>1?", all accounts":"")]);
    if(gs.length>1||(gs.length&&analyticsPlatform===gs[0].raw))gs.forEach(g=>opts.push([g.raw,p+" "+g.account]));});
  if(analyticsPlatform.includes("\n")){const known=anChoices(all).map(x=>x.v);analyticsPlatform=analyticsPlatform.split("\n").filter(v=>known.includes(v)).join("\n");}
  if(analyticsPlatform&&!opts.some(o=>o[0]===analyticsPlatform)){const s=anScope(all);if(s.parts||s.groups.length||posts.some(p=>p.platform===s.platform))opts.push([analyticsPlatform,s.label]);else analyticsPlatform="";}
  if(anChoices(all).length>2)opts.push(["pick","Choose accounts"]);
  sel.innerHTML=opts.map(([v,l])=>`<option value="${esc(v)}">${esc(l)}</option>`).join("");sel.value=analyticsPlatform;
}
function anBuild(sec){
  const range=sec.querySelector(".an-range"),box=document.createElement("div");box.id="an-dash";box.className="ad an-ad";range.after(box);
  /* the older stacked blocks stay in the page for the tests that pin them, but are not shown */
  ["an-insight","an-totals","an-cards","an-detail"].forEach(id=>{const e=document.getElementById(id);if(e)e.hidden=true;});
  const b30=range.querySelector('[data-range="30"]');
  if(b30&&!range.querySelector('[data-range="90"]')){const b=b30.cloneNode(true);b.dataset.range="90";b.setAttribute("aria-pressed","false");b.setAttribute("data-args","[90]");b.textContent="90 days";b30.after(b);}
  const spacer=range.querySelector(".spacer");
  spacer.insertAdjacentHTML("beforebegin",'<button type="button" class="chipbtn" data-range="own" id="an-own" aria-pressed="false" aria-haspopup="dialog" aria-expanded="false" data-an="dates">Dates</button><select id="an-scope" aria-label="Account or platform"></select>');
  range.insertAdjacentHTML("beforeend",'<button type="button" class="btn small" id="an-log-open" data-act="openLog" data-ev="click">Log numbers</button><button type="button" class="ghost small" data-act="printAnalytics" data-ev="click">Client report</button><details class="ad-menu"><summary class="ghost small">Export</summary><div class="ad-menu-list"></div></details>');
  const menu=range.querySelector(".ad-menu"),list=menu.querySelector(".ad-menu-list"),csv=range.querySelector('[data-act="exportAnalyticsCSV"]');
  csv.classList.remove("small");csv.textContent="Numbers as CSV";list.append(csv);
  list.insertAdjacentHTML("beforeend",'<button type="button" class="ghost" data-an="postcsv">Posts and results as CSV</button><button type="button" class="ghost" data-act="exportAnalyticsReport" data-ev="click">Report as text (Markdown)</button>');
  menu.addEventListener("click",e=>{if(e.target.closest("button"))menu.open=false;});
  menu.addEventListener("keydown",e=>{if(e.key==="Escape"&&menu.open){menu.open=false;menu.querySelector("summary").focus();}});
  document.addEventListener("click",e=>{if(menu.open&&!menu.contains(e.target))menu.open=false;});
  sec.querySelector("#an-compare").previousElementSibling.textContent="Compare accounts";
  anBuildLog(sec,range);anBuildPops(sec,range);
  sec.addEventListener("change",e=>{if(e.target.id==="an-scope"){if(e.target.value==="pick"){e.target.value=analyticsPlatform;return anOpenPop("pick",e.target);}analyticsPlatform=e.target.value;renderStats();}
    if(e.target.matches("[data-an-sort]")){anCmpSort=e.target.value;anCompare();el("[data-an-sort]")?.focus();}});
  const el=q=>sec.querySelector(q),redraw=fn=>()=>{fn();renderStats();};
  sec.addEventListener("submit",e=>{const f=e.target.closest("[data-an-form]");if(f){e.preventDefault();anSaveResult(f);}});
  sec.addEventListener("click",e=>{
    const b=e.target.closest("[data-an]");if(!b)return;const v=b.dataset.v||"";
    const run={scope:()=>setAnalyticsScope(v),day:()=>{if(+b.dataset.n)anOpenDay(v);else if(v>=karachiDate())calDay(v);},dates:()=>anOpenPop("dates",b),postcsv:()=>exportAnalyticsPosts(),cal:()=>anOpenCalendar(v),queue:()=>openSection("queue"),
      best:redraw(()=>{anBestBy=v;}),heat:redraw(()=>{anHeatBy=v;}),restall:redraw(()=>{anRestAll=!anRestAll;}),topall:redraw(()=>{anTopAll=!anTopAll;}),
      read:()=>void readNow(),
      byhand:()=>{const open=anByHand||anResultId&&!!el("#an-rest:not([hidden])");anByHand=!open;if(open)anResultId=0;renderStats();el('[data-fkey="an-byhand"]')?.focus();},
      result:()=>{const was=anResultId;anResultId=+v;renderStats();if(anResultId)el(".an-res input")?.focus();else el(`[data-fkey="an-res-${was}"]`)?.focus();},
      sort:()=>{anCmpSort=v;anCompare();el(`[data-fkey="an-sort-${v}"]`)?.focus();},
      logpick:()=>{const at=v.indexOf("|");anLogPick(v.slice(0,at),v.slice(at+1));document.getElementById("a-followers").focus();},
      logclose:()=>{document.getElementById("an-log").open=false;document.getElementById("an-log-open").focus();},logcancel:()=>{anLogStop();anLogSync(true);document.getElementById("a-followers").focus();}}[b.dataset.an];
    if(run)run();});
  anTips(sec);
  if(window.ResizeObserver){let w=0;new ResizeObserver(()=>{if(box.clientWidth&&box.clientWidth!==w){w=box.clientWidth;requestAnimationFrame(anPaintLine);}}).observe(box);}
  return box;
}
function anOpenCalendar(d){const t=localDate();setCalView("month");calOffset=(+d.slice(0,4)-+t.slice(0,4))*12+(+d.slice(5,7)-+t.slice(5,7));openSection("calendar");}
/* One tooltip for every chart: mouse, keyboard focus and touch. On touch the first tap shows it, the second tap opens the day. */
let anTipFor=null;
function anTipHide(){const t=document.getElementById("an-tip");if(t)t.hidden=true;if(anTipFor)anTipFor.classList.remove("on");anTipFor=null;}
function anTipShow(m){
  if(anTipFor===m)return;anTipHide();let d;try{d=JSON.parse(m.dataset.tip);}catch(e){return;}
  let t=document.getElementById("an-tip");
  if(!t){t=document.createElement("div");t.id="an-tip";t.className="an-tip";t.setAttribute("aria-hidden","true");document.body.append(t);}
  t.innerHTML=`<b class="an-tip-t">${esc(d.t)}</b>${(d.r||[]).map(([v,l,p,s])=>`<span class="an-tip-r">${p?anChip(p,s||"pl"):s?anStateTile(s):""}<b>${esc(v)}</b><span>${esc(l)}</span></span>`).join("")}${d.f?`<small>${esc(m.dataset.an==="day"&&+m.dataset.n?d.f.replace(/Press .*/,"Press to see the posts of this day"):d.f)}</small>`:""}`;
  t.hidden=false;m.classList.add("on");anTipFor=m;
  const r=(m.querySelector("[data-at]")||m.querySelector(".an-col-s")||m).getBoundingClientRect(),w=t.offsetWidth,h=t.offsetHeight,top=r.top-h-10;
  t.style.left=Math.max(8,Math.min(innerWidth-w-8,r.left+r.width/2-w/2))+"px";t.style.top=(top>=8?top:Math.min(innerHeight-h-8,r.bottom+10))+"px";
}
function anTips(sec){
  let touch=false;
  sec.addEventListener("pointerdown",e=>{touch=e.pointerType==="touch";},true);
  sec.addEventListener("pointerover",e=>{if(e.pointerType==="touch")return;const m=e.target.closest("[data-tip]");if(m)anTipShow(m);else anTipHide();});
  sec.addEventListener("pointerleave",e=>{if(e.pointerType!=="touch")anTipHide();});
  sec.addEventListener("focusin",e=>{const m=e.target.closest("[data-tip]");if(m&&m.matches(":focus-visible"))anTipShow(m);else if(!touch)anTipHide();});
  sec.addEventListener("focusout",()=>{if(!touch)anTipHide();});
  sec.addEventListener("click",e=>{if(!touch)return;const m=e.target.closest("[data-tip]");if(!m)return anTipHide();
    const opens=["day","cal"].includes(m.dataset.an);if(opens&&anTipFor===m)return anTipHide();
    anTipShow(m);if(opens)e.stopPropagation();},true);
  document.addEventListener("pointerdown",e=>{if(anTipFor&&!sec.contains(e.target))anTipHide();});
  /* scrolling hides the tooltip; a mark that still has the keyboard focus gets it back when the scroll ends */
  let back=0,off=null;
  addEventListener("scroll",()=>{anTipHide();clearTimeout(back);const m=document.activeElement;if(!m||m===off||!sec.contains(m)||!m.matches("[data-tip]:focus-visible"))return;
    back=setTimeout(()=>{const r=m.getBoundingClientRect();if(m===document.activeElement&&r.bottom>0&&r.top<innerHeight)anTipShow(m);},90);},{passive:true,capture:true});
  sec.addEventListener("keydown",e=>{
    if(e.key==="Escape"&&anTipFor){off=anTipFor;return anTipHide();}off=null;
    const row=e.target.closest("[data-rove]"),m=e.target.closest("[data-tip]");if(!row||!m||!row.contains(m))return;
    const all=[...row.querySelectorAll("[data-tip]")],step=+row.dataset.rove,i=all.indexOf(m),to={ArrowRight:i+1,ArrowLeft:i-1,ArrowDown:i+step,ArrowUp:i-step,Home:0,End:all.length-1}[e.key];
    if(to===undefined)return;e.preventDefault();const n=all[Math.max(0,Math.min(all.length-1,to))];if(n===m)return;m.tabIndex=-1;n.tabIndex=0;n.focus({focusVisible:true});});
}
function anNotes(c){
  const end=c.today;c={...c,today:c.now}; /* these notes are about now, also while older dates are on show */
  const out=[],lateList=c.mine.filter(p=>(p.status==="ready"||p.status==="review")&&p.date&&anState(p)==="late").sort((a,b)=>a.date<b.date?-1:1);
  if(lateList.length)out.push(["warn",plural(lateList.length,"post is","posts are")+" past "+(lateList.length===1?"its":"their")+" time and not marked Posted.","day",lateList[0].date,"Open "+anDay(lateList[0].date)]);
  if(!c.sample){const old=c.groups.filter(g=>anGap(g.rows[g.rows.length-1].date,c.today)>7);
    if(old.length)out.push(["warn",(old.length===1?(old[0].account||old[0].platform)+" was":old.length+" accounts were")+" last logged more than a week ago.","log",old[0].raw,"Log numbers"]);
    const lead=c.days?c.groups.map(g=>({g,x:anChange([g],"followers",end,c.before).diff})).filter(r=>r.x>0).sort((a,b)=>b.x-a.x)[0]:null;
    if(lead&&c.groups.length>1)out.push(["up",lead.g.platform+(lead.g.account?" "+lead.g.account:"")+" grew most, +"+fmtNum(lead.x)+" followers."]);}
  const daysPosted=[...new Set(c.mine.filter(p=>p.status==="posted"&&p.date&&p.date<=c.today).map(p=>p.date))].sort(),last=daysPosted[daysPosted.length-1],set=new Set(daysPosted);
  const next=c.mine.filter(p=>(p.status==="ready"||p.status==="review")&&p.date&&anState(p)==="planned").sort((a,b)=>(a.date+(a.time||""))<(b.date+(b.time||""))?-1:1)[0];
  let streak=0,d=set.has(c.today)?c.today:addDaysISO(c.today,-1);while(d&&set.has(d)){streak++;d=addDaysISO(d,-1);}
  const gap=last?anGap(last,c.today):0;
  if(gap>=4)out.push(["warn","Nothing marked Posted for "+gap+" days."+(next?"":" Nothing is planned either.")]);
  else if(streak>=2)out.push(["up","You have posted "+streak+" days in a row."]);
  if(next)out.push(["info","Next up: "+next.platform+", "+(next.date===c.today?"today":anDay(next.date))+(next.time?" at "+next.time:"")+".","day",next.date,"Open"]);
  return out.slice(0,4);
}
function renderAnalyticsDash(){
  const sec=document.getElementById("s-analytics");if(!sec)return;
  const box=document.getElementById("an-dash")||anBuild(sec),width=box.clientWidth,c=anContext();anTipHide();
  const picked=analyticsPlatform;anPaintScope(c.all);anPaintPops(c);if(analyticsPlatform!==picked)return renderAnalyticsDash();
  const {days,groups,scope,done}=c,hasStats=groups.length>0,anyStats=c.all.length>0;
  actSummary=c.mine.some(p=>p.date)?anSentence({...c,sample:true}):"";
  const cmp=document.getElementById("an-compare"),real=stats.length>0;if(cmp){cmp.hidden=!real;cmp.previousElementSibling.hidden=!real;}
  const act=document.activeElement,fkey=act&&box.contains(act)?act.dataset.fkey:"";
  if(!anyStats&&!posts.length){
    box.innerHTML='<div class="empty ad-empty"><b>Nothing to analyse yet.</b> Write a post to see your posting rhythm, or log follower numbers to see growth.<div class="emptyact"><button type="button" class="btn" data-act="openSection" data-ev="click" data-args=\'["composer"]\'>Write a post</button><button type="button" class="ghost" data-act="openLog" data-ev="click">Log numbers</button></div></div>';
    return;
  }
  /* ---- Numbers at a glance; each one opens its chart ---- */
  const metric=analyticsMetric||(hasStats?"followers":"posts"),ago=x=>days&&!(x&&x.late&&x.late===x.cmp)?c.own?"vs "+anDay(c.before):"vs "+days+" days ago":"since the first record",flat=t=>`<span class="an-delta">${t}</span>`;
  const card=(m,label,val,delta,spark,tip)=>`<button type="button" class="an-kpi" aria-pressed="${metric===m}" data-act="setAnalyticsMetric" data-ev="click" data-args='["${m}"]' data-fkey="an-kpi-${esc(label)}" ${tip}><span class="an-kl">${label}</span><b class="an-kv">${val}</b>${spark||""}${delta}</button>`;
  const num=(label,field,x)=>{const s=anSeries(groups,field,c.start,c.today).map(p=>p.v),vals=s.length?s:[];
    return card(field,label,x.cur===null?"Not logged":anBig(x.cur),x.cur===null?flat("Log it to see it here"):x.diff===null?flat(x.logged?"First record, nothing to compare yet":"No new record in this period"):anDelta(x.diff,x.pct,ago(x)),anMini(vals),
      anTipAttr(label,x.cur===null?[]:[[fmtNum(x.cur),"latest record of "+plural(groups.length,"account","accounts")],...(vals.length>1?[[fmtNum(Math.max(...vals)),"highest"],[fmtNum(Math.round(Math.min(...vals))),"lowest"]]:[])],(field==="followers"?"":"Numbers of the last 7 days before each record. ")+(days?"Compared with the last record up to "+anDay(c.before)+". ":"")+(x.late&&days?plural(x.late,"account is","accounts are")+" compared with a first record inside this period.":"")));};
  const start='<div class="an-kpi an-kpi-start"><b>Add your first numbers to see growth</b><span class="an-delta">'+(backend.token&&connections.some(x=>x.status==="connected")?"Followers and reach come in by themselves for connected accounts whose platform gives them. Log the others once a week.":(backend.token?"Connect":"Sign in and connect")+" an account, and OmniSocial reads the numbers its platform gives. Or log them once a week.")+' This page then draws the trend, the ranking and the change.</span><span class="emptyact"><button type="button" class="btn small" data-act="openLog" data-ev="click">Log numbers</button><button type="button" class="ghost small" data-act="toggleAnalyticsSample" data-ev="click">Preview with sample numbers</button></span></div>';
  const diffPosts=done.length-c.prevDone,postKpi=card("posts","Posts published",fmtNum(done.length),days?anDelta(diffPosts,null,"vs the "+days+" days before"):flat("Since "+anDay(c.first)),"",anTipAttr("Posts published",[[fmtNum(done.length),"marked Posted"],...(days?[[fmtNum(c.prevDone),"in the "+days+" days before"]]:[])],"Counted from the OmniSocial queue."+(days?" Compared with "+anSpan(c.prevFrom,c.before)+".":"")));
  const dmKpi=c.dm===null?"":`<div class="an-kpi" tabindex="0" role="group" aria-label="Comment to DM requests" ${anTipAttr("Comment to DM requests",[[fmtNum(c.dm),c.dm===1?"person asked for the message":"people asked for the message"]],"From the comments saved in OmniSocial. Each person counts once per post.")}><span class="an-kl">Comment to DM requests</span><b class="an-kv">${fmtNum(c.dm)}</b>${days?anDelta(c.dm-c.dmPrev,null,"vs the "+days+" days before"):flat("All saved comments")}</div>`;
  const rate=c.rate,kpis=`<div class="an-kpis2${dmKpi&&anyStats?" five":""}">`+(anyStats?num("Followers","followers",c.fol)+num("Weekly reach","reach",c.reach)+
    card("engagement","Engagement rate",rate.cur===null?"Not logged":rate.cur+"%",rate.cur===null?flat("Needs reach and engagement"):rate.diff===null?flat(rate.logged?"First record, nothing to compare yet":"No new record in this period"):anDelta(rate.diff,null,ago(c.reach),"points"),"",anTipAttr("Engagement rate",rate.cur===null?[]:[[rate.cur+"%","of the people reached"]],"Likes and comments divided by reach, from the latest records."))+postKpi+dmKpi:postKpi+dmKpi+start)+"</div>";
  /* ---- Main chart ---- */
  const label=(AN_METRICS.find(m=>m[0]===metric)||AN_METRICS[0])[1],x={followers:c.fol,reach:c.reach,engagement:c.eng}[metric];let chart="",list="";anPlot=null;
  if(metric==="posts"){
    const from=c.start||c.mine.filter(p=>p.date&&p.date<=c.today).map(p=>p.date).sort()[0]||c.today,dated=c.mine.filter(p=>p.status==="posted"&&p.date);
    chart=done.length?anColumns(dated,from,c.today,width):`<p class="ad-none">No post is marked Posted ${c.own?"from "+anSpan(c.start,c.today):days?"in the last "+days+" days":"yet"}.<span class="emptyact"><button type="button" class="ghost" data-act="openSection" data-ev="click" data-args='["queue"]'>Open the queue</button></span></p>`;
  }else{
    const pts=hasStats?anSeries(groups,metric,c.start,c.today):[],own=pts.filter(p=>!p.edge);
    if(!pts.length)chart='<p class="ad-none">'+(hasStats?"No "+label.toLowerCase()+" logged in this period. Pick a longer period or log new numbers.":"Log numbers for one account to draw its "+label.toLowerCase()+" trend.")+'<span class="emptyact"><button type="button" class="ghost" data-act="openLog" data-ev="click">Log numbers</button></span></p>';
    else{anPlot={pts,label,field:metric,groups,from:days?c.start:own[0].d,to:days||own.length<2?c.today:own[own.length-1].d};if(!days&&own.length<2)anPlot.to=anPlot.from;
      const fresh=days?groups.filter(g=>{const f=g.rows.find(AN_HAS[metric]);return f&&f.date>c.before&&own.some(p=>p.d<f.date);}):groups.filter(g=>{const f=g.rows.find(AN_HAS[metric]);return f&&f.date>own[0].d;});
      chart='<div class="an-plot" id="an-plot"></div>'+(own.length<2&&pts.length<2?'<p class="an-note">One record so far. Log the same account again in a week and a line appears.</p>':"")+
        (fresh.length?`<p class="an-note">The line steps up where ${esc(fresh.length<3?fresh.map(g=>(g.account||g.platform)+" was added on "+anDay(g.rows.find(AN_HAS[metric]).date)).join(" and "):plural(fresh.length,"account was","accounts were")+" added")}. The change above does not count that as growth.</p>`:"");
      list=anListTable("View these numbers as a list",["Date",label],own.slice().reverse().map(p=>[anDay(p.d,true),fmtNum(p.v)]));}
  }
  const head=metric==="posts"?[fmtNum(done.length),days?anDelta(diffPosts,null,"vs the "+days+" days before"):flat("Since "+anDay(c.first))]:!x||x.cur===null?["",""]:[anBig(x.cur),x.diff===null?flat(x.logged?"First record, nothing to compare yet":"No new record in this period"):anDelta(x.diff,x.pct,ago(x))];
  const main=`<section class="panel ad-chart"><div class="an-h"><div><h3 class="ad-ct">${label}</h3><p class="ad-cs">${esc(scope?scope.label:"All accounts")}, ${c.own?anSpan(c.start,c.today):days?"last "+days+" days":"all time"}</p></div><div class="ad-cv"><b>${head[0]}</b>${head[1]}</div></div><div class="an-seg" role="group" aria-label="Chart shows">${AN_METRICS.map(([k,l])=>`<button type="button" aria-pressed="${k===metric}" data-act="setAnalyticsMetric" data-ev="click" data-args='["${k}"]' data-fkey="an-m-${k}">${l}</button>`).join("")}</div><div class="ad-plot">${chart}</div>${list}</section>`;
  /* ---- Accounts ---- */
  const ranked=c.all.filter(g=>anAsOf(g,c.today)).map(g=>{const end=anAsOf(g,c.today);return {g,end,ch:anChange([g],"followers",c.today,c.before)};}).sort((a,b)=>b.end.followers-a.end.followers),maxF=Math.max(1,...ranked.map(r=>r.end.followers));
  const accs=`<section class="panel an-accs"><h3 class="ad-ct">Accounts</h3><p class="ad-cs">${anyStats?"Followers, and the change "+(days?"in "+days+" days":"since the first record"):"No account numbers yet"}</p>${anyStats?ranked.slice(0,6).map(({g,end,ch})=>{const on=!!scope&&(scope.parts||groups.length===1)&&groups.includes(g),rr=anAsOf(g,c.today,"reach");return `<button type="button" class="an-acc" aria-pressed="${on}" data-act="selectAnalyticsPlatform" data-ev="click" data-args='["${escArg(g.raw)}"]' data-fkey="an-acc-${esc(g.key)}" ${anTipAttr((g.account?g.account+", ":"")+g.platform,[[fmtNum(end.followers),"followers"],...(rr?[[fmtNum(rr.reach),"weekly reach"],[Math.round(rr.engagement/rr.reach*1000)/10+"%","engagement rate"]]:[])],"Last logged "+anDay(end.date)+". Press to see only this account.")}>${anChip(g.platform,"pl")}<span class="an-acc-n">${esc(g.account||g.platform)}${g.account?`<small>${esc(g.platform)}</small>`:""}</span><span class="an-acc-v"><b>${anBig(end.followers)}</b>${ch.diff?`<small class="an-delta ${ch.diff>0?"up":"down"}">${ch.diff>0?"+":"-"}${anBig(Math.abs(ch.diff))}</small>`:`<small class="an-delta">${ch.diff===0?"No change":ch.logged?"First record":"No new record"}</small>`}</span><span class="an-bar"><i class="posted" data-dyn="width:${end.followers/maxF*100}%"></i></span></button>`;}).join("")+(ranked.length>6?`<p class="an-note">6 largest of ${ranked.length}. All of them are under Compare accounts.</p>`:"")+(ranked.length?"":'<p class="an-note">No numbers were logged up to these dates.</p>'):'<p class="an-note">Log followers for an account to see it here.</p><div class="emptyact"><button type="button" class="ghost" data-act="openLog" data-ev="click">Log numbers</button></div>'}${backend.token?anRead.accounts.filter(a=>a.step).slice(0,2).map(a=>`<div class="an-grp"><p>${esc(a.reason)}</p><button type="button" class="plain" data-act="openSection" data-ev="click" data-args='["connect"]'>Connect the account</button></div>`).join(""):""}</section>`;
  const sample=c.sample?'<div class="ad-sample"><span><b>Demo numbers.</b> The follower, reach and engagement numbers are not yours and nothing is saved. Log your own and they replace this preview.</span><button type="button" class="btn small" data-act="openLog" data-ev="click">Log my numbers</button><button type="button" class="ghost small" data-act="toggleAnalyticsSample" data-ev="click">Exit preview</button></div>':"";
  const icon={up:anArrow(true),warn:"!",info:""},notes=anNotes(c),clear=scope?`<button type="button" class="ghost small" data-act="clearAnalyticsPlatform" data-ev="click">Show all accounts</button>`:"";
  const sum=`<section class="panel an-sum"><div class="an-sum-h"><p class="an-sum-t" role="status">${esc(anSentence(c))}</p>${clear}</div>${notes.length?`<ul class="an-notes">${notes.map(([t,s,a,v,l])=>`<li class="${t}"><i aria-hidden="true">${icon[t]}</i><span>${esc(s)}</span>${a?`<button type="button" class="plain" data-an="${a==="log"?"logpick":a}" data-v="${esc(v)}" data-n="1">${esc(l)}</button>`:""}</li>`).join("")}</ul>`:""}</section>`;
  box.classList.toggle("an-grow",anGrow);anGrow=false;
  box.innerHTML=anWhen(c)+sample+sum+kpis+'<div class="an-main">'+main+accs+"</div>"+anActivity(c,width)+'<div class="an-two">'+anBestPosts(c)+anRhythm(c)+"</div>"+anPlatforms(c);
  anPaintLine();
  if(fkey)[...box.querySelectorAll("[data-fkey]")].find(e=>e.dataset.fkey===fkey)?.focus({preventScroll:true});
}
/* Results of one post. A team post is saved on the server first, the same way the queue does it. */
async function anSaveResult(form){
  const p=posts.find(x=>x.id===+form.dataset.anForm),err=form.querySelector(".an-err");if(!p)return toast("This post could not be found");
  const fail=(m,el)=>{err.textContent=m;err.hidden=false;if(el){el.setAttribute("aria-invalid","true");el.focus();}};
  form.querySelectorAll("[aria-invalid]").forEach(i=>i.removeAttribute("aria-invalid"));err.hidden=true;
  const next={};for(const [k,l] of AN_RESULTS){const i=form.elements[k],n=i.value.trim()===""?0:_num(i.value);
    if(!Number.isInteger(n)||n<0||n>1e12)return fail(l+": enter a whole number, for example 1200 or 1.2k.",i);next[k]=n;}
  const old={...Object.fromEntries(AN_RESULTS.map(([k])=>[k,p[k]||0])),result_info:p.result_info||null};
  if(!AN_RESULTS.some(([k])=>next[k]||old[k]))return fail("Enter at least one number.",form.elements.result_reach);
  const what="Result entered: reach "+next.result_reach+", saves "+next.result_saves+", clicks "+next.result_clicks,team=!!(p.workspace_id&&p.server_id);
  if(team){
    if(!backend.token)return fail("This is a team post. Log in under Settings to save its results.");
    const hist=[...(Array.isArray(p.history)?p.history:[]),{at:karachiDate(),what}].slice(-30);
    try{await beFetch("/api/posts/"+p.server_id,{method:"PUT",body:JSON.stringify({...next,history:JSON.stringify(hist)})});p.history=hist;}
    catch(e){return fail("The server did not save it: "+e.message);}
  }
  Object.assign(p,next);if(AN_RESULTS.some(([k])=>next[k]!==old[k]))resultTyped(p);if(!team)addHistory(p,what);
  if(!store.set("sm-posts",posts)){if(!team){Object.assign(p,old);p.history.pop();}return;}
  const left=anContext().done.filter(x=>x.id!==p.id&&!hasResult(x)).sort((a,b)=>a.date<b.date?1:-1)[0],adding=!AN_RESULTS.some(([k])=>old[k]);
  anResultId=adding&&left?left.id:0;renderPosts();renderDash();renderStats();
  const f=document.querySelector("#s-analytics .an-res input")||document.querySelector(`#s-analytics [data-fkey="an-res-${p.id}"]`);if(f)f.focus({preventScroll:!!anResultId});
  toast("Results saved",team?undefined:()=>{Object.assign(p,old);if(store.set("sm-posts",posts)){anResultId=0;renderPosts();renderDash();renderStats();}});
}
/* ---- Numbers of posts and accounts, read by the server from the connected platforms ---- */
const ANREAD_HOUR=3600000,RESULT_STEPS={link:"Add the link",connect:"Connect the account",account:"Choose the account"};
let anRead={busy:false,wait:0,msg:"",err:"",accounts:[],accAt:0,conn:null,run:null};
function agoText(iso){
  const m=Math.floor((Date.now()-Date.parse(iso))/60000),h=Math.floor(m/60),d=Math.floor(h/24);
  return !(m>=1)?"just now":m<60?plural(m,"minute ago","minutes ago"):h<24?plural(h,"hour ago","hours ago"):d<30?plural(d,"day ago","days ago"):anDay(localDate(new Date(iso)));
}
/* The answer of the server belongs to this platform, account and link. When one of them changes, it is asked again. */
const resultKey=p=>[p.platform,anNorm(p.account),p.live_url||""].join("|");
const hasResult=p=>!!(p.result_reach||p.result_saves||p.result_clicks||(p.result_info&&p.result_info.at));
/* Some platforms give views and no reach. Views are kept apart and only stand in for the ranking. */
const resultOf=(p,k)=>p["result_"+k]||(k==="reach"?((p.result_info||{}).got||{}).views||0:0);
const resultTyped=p=>{p.result_info=cleanResultInfo({...(p.result_info||{}),typed:new Date().toISOString()});};
function resultWords(p){
  const got=(p.result_info||{}).got||{},read=Object.keys(got).length>0;
  return [...RESULT_KEYS.filter(k=>p["result_"+k]||!read||got[k]!==undefined).map(k=>k+" "+fmtNum(p["result_"+k])),...(got.views===undefined?[]:["views "+fmtNum(got.views)])].join(", ");
}
/* "From Instagram, 2 hours ago", "Typed in", or both */
function resultSource(p){
  const i=p.result_info||{},got=i.got||{},own=RESULT_KEYS.filter(k=>p["result_"+k]&&p["result_"+k]!==got[k]);
  if(i.at&&(got.views!==undefined||RESULT_KEYS.some(k=>got[k]!==undefined&&got[k]===(p["result_"+k]||0))))
    return "From "+i.from+", "+agoText(i.at)+(own.length?". "+own.join(" and ").replace(/^./,x=>x.toUpperCase())+" typed in":"");
  return own.length?"Typed in"+(i.typed?", "+agoText(i.typed):""):"";
}
/* Says before typing which numbers will not stay */
function resultLater(p){
  const i=p.result_info||{},k=i.at?RESULT_KEYS.filter(x=>i.got[x]!==undefined):[];
  return k.length?"The next reading from "+i.from+" replaces "+(k.length>1?k.slice(0,-1).join(", ")+" and ":"")+k[k.length-1]+".":"";
}
/* The reason a posted post could not be read, as long as it still fits the post */
function resultWhy(p){const i=p.result_info;return backend.token&&p.status==="posted"&&i&&i.why&&i.key===resultKey(p)?i:null;}
function resultStepBtn(p){
  const i=resultWhy(p);if(!i||!i.step)return "";
  return `<button type="button" class="plain res-step" data-act="resultStep" data-ev="click" data-args='[${numId(p.id)}]' data-fkey="res-step-${numId(p.id)}"${i.step==="connect"?"":` aria-label="${RESULT_STEPS[i.step]} of the ${esc(p.platform)} post from ${esc(p.date?anDay(p.date):"no date")}"`}>${RESULT_STEPS[i.step]}</button>`;
}
function resultStep(id){
  const p=posts.find(x=>x.id===id),i=p&&resultWhy(p);if(!i)return;
  if(i.step==="link")editPostResult(id,"link");else if(i.step==="account")editPost(id);else openSection("connect");
}
const connNow=()=>connections.map(c=>c.id+":"+c.status).join();
/* Numbers of the last three months are read again after an hour, older ones after a week. */
function readDue(p){
  if(p.status!=="posted"||!p.date||p.date>karachiDate())return false;
  const i=p.result_info||{},t=Date.parse(i.checked||"");
  if(!t||i.key!==resultKey(p)||(["connect","account"].includes(i.step)&&anRead.conn!==connNow()))return true;
  return Date.now()-t>(anGap(p.date,karachiDate())>90?168:1)*ANREAD_HOUR;
}
/* Puts the answers on the posts. Only numbers the platform gave are written, and nothing typed in after that reading is lost. */
function applyResults(rows){
  const out={read:0,same:0,stuck:0,left:0};
  rows.forEach(r=>{
    const p=r&&posts.find(x=>r.ref?String(x.id)===r.ref:x.server_id===r.id);if(!p||p.status!=="posted")return;
    if(["waiting","later","limit"].includes(r.status)){out.left++;return;}
    const old=p.result_info||{},n=r.numbers||{};
    if(r.live_url&&!p.live_url&&liveUrl(r))p.live_url=liveUrl(r);
    if(r.read_at&&r.read_at!==old.at&&r.read_at>(old.typed||""))RESULT_KEYS.forEach(k=>{if(n[k]!==undefined)p["result_"+k]=n[k];});
    if(r.status==="read")r.read_at===old.at?out.same++:out.read++;else out.stuck++;
    p.result_info=cleanResultInfo({from:r.from||old.from||p.platform,at:r.read_at||old.at,typed:old.typed,checked:r.checked_at||new Date().toISOString(),key:resultKey(p),why:r.reason,step:r.step,note:r.note,got:r.read_at?n:old.got});
  });
  if(rows.length)store.set("sm-posts",posts);
  return out;
}
/* The line above the ranking: when it was read, or what is happening now */
function anSource(){
  const done=posts.filter(p=>p.status==="posted"&&p.result_info),last=done.map(p=>p.result_info.at).sort().pop();
  const viewer=myRole==="viewer",stale=done.find(p=>p.result_info.at&&resultWhy(p)&&p.result_info.step==="connect");
  return {button:!viewer,stale,text:anRead.busy?"Reading the numbers of your posts…":anRead.err||anRead.msg||(last?"Last read "+agoText(last)+".":done.length?"No post could be read yet.":"Nothing was read yet.")+(viewer?" An editor of this workspace can refresh.":"")};
}
function anSourcePaint(){
  const el=document.getElementById("an-src");if(!el)return;
  el.querySelector("p").textContent=anSource().text;const b=el.querySelector("button");
  if(b)anRead.busy?b.setAttribute("aria-busy","true"):b.removeAttribute("aria-busy");
}
/* New numbers appear without moving the page, closing a list or touching a form that is being filled in. */
function anRepaint(){
  if(currentSection!=="analytics")return refreshPostViews();
  const box=document.getElementById("an-dash");
  if(!box||[...box.querySelectorAll(".an-res input")].some(i=>i===document.activeElement||i.value!==i.defaultValue))return anSourcePaint();
  const open=[...box.querySelectorAll("details")].map(d=>d.open),part=[...box.querySelectorAll("section")].find(x=>x.getBoundingClientRect().bottom>90);
  const cls=part&&"section."+[...part.classList].join("."),top=part&&part.getBoundingClientRect().top,y=window.scrollY;
  renderStats();
  box.querySelectorAll("details").forEach((d,i)=>{if(open[i])d.open=true;});
  const now=y>0&&cls&&box.querySelector(cls);if(now)window.scrollTo({top:y+now.getBoundingClientRect().top-top+(window.scrollY-y),behavior:"instant"});
}
async function readResults({ids=null,all=false}={}){
  if(!backend.token)return null;
  if(anRead.busy){if(!ids)return null;await anRead.run;}
  const sum={read:0,same:0,stuck:0,left:0,asked:0};let free;
  Object.assign(anRead,{busy:true,msg:"",err:"",run:new Promise(r=>{free=r;})});anSourcePaint();
  try{
    if(!workspaceId||!workspaces.length)await loadWorkspaces();
    const list=posts.filter(p=>ids?ids.includes(p.id):p.status==="posted"&&(all||readDue(p))).sort((a,b)=>a.date<b.date?1:-1).slice(0,100),byWs=new Map();
    list.forEach(p=>{const ws=(p.server_id&&p.workspace_id)||workspaceId;if(ws)byWs.set(ws,[...(byWs.get(ws)||[]),p.id]);});
    for(const [ws,own] of byWs){
      if(((workspaces.find(w=>w.id===ws)||{}).role||myRole)==="viewer"){await loadSavedResults(ws);continue;}
      let left=own;
      for(let round=0;left.length&&round<12;round++){
        const part=left.slice(0,25),send=part.map(id=>posts.find(p=>p.id===id)).filter(Boolean);left=left.slice(25);if(!send.length)continue;
        const d=await beFetch("/api/analytics/live/posts/refresh",{method:"POST",quiet:true,body:JSON.stringify({workspace_id:ws,
          posts:send.map(p=>({ref:String(p.id),...(p.server_id?{id:p.server_id}:{}),platform:p.platform,account:p.account||"",date:p.date||"",live_url:p.live_url||""}))})});
        const rows=d.posts||[],got=applyResults(rows),later=rows.filter(r=>r.status==="later").map(r=>+r.ref);
        ["read","same","stuck","left"].forEach(k=>{sum[k]+=got[k];});sum.asked+=send.length;sum.left-=later.length;
        if(later.length===send.length){sum.left+=later.length+left.length;break;}
        left=[...later,...left];
        if(rows.some(r=>r.status==="limit")){sum.left+=left.length;sum.limit=true;break;}
        if(got.read&&left.length)anRepaint();
      }
    }
    anRead.conn=connNow();
    if(sum.left)anRead.wait=Date.now()+ANREAD_HOUR;
  }catch(e){
    anRead.wait=Date.now()+ANREAD_HOUR;sum.failed=true;
    anRead.err=e.status===404?"Your server is older and cannot read post numbers yet. Update it, or type them in.":"The numbers could not be read. "+e.message+(/[.?]$/.test(e.message)?"":".");
  }
  anRead.busy=false;free();
  return sum;
}
/* Followers and the reach of the last seven days, for every connected account that gives them */
async function readAccounts(){
  if(!workspaceId||!workspaces.length)await loadWorkspaces();
  const out={names:[],count:0};
  if(!workspaceId||myRole==="viewer")return out;
  const d=await beFetch("/api/analytics/live/accounts/refresh",{method:"POST",quiet:true,body:JSON.stringify({workspace_id:workspaceId,date:karachiDate()})}),rows=d.accounts||[];
  anRead.accAt=Date.now();anRead.accounts=rows.filter(a=>a.reason);out.count=rows.length;
  if(applyAccountRows(rows.map(a=>a.record)))anRepaint();
  out.names=rows.filter(a=>a.status==="read").map(a=>a.from+(a.account?" "+a.account:""));
  return out;
}
/* One record a week plus the newest one, like the numbers people type in. A record that was typed in is never replaced. */
function applyAccountRows(rows){
  const before=JSON.stringify(stats);
  rows.forEach(r=>{
    const row=r&&r.followers!==null&&sanitizeStats([{...r,source:"api"}])[0];if(!row)return;
    const own=stats.filter(x=>anSame(x,row.platform,row.account)).sort((a,b)=>a.date<b.date?1:-1),[last,older]=own,same=own.find(x=>x.date===row.date);
    if(same){if(same.source==="api")Object.assign(same,row,{posts_count:row.posts_count||same.posts_count});}
    else if(!editingStatKey&&last&&older&&last.source==="api"&&last.date<row.date&&older.date>addDaysISO(row.date,-7))Object.assign(last,row);
    else if(stats.length<5000)stats.push(row);});
  if(JSON.stringify(stats)===before)return false;
  if(store.set("sm-stats",stats))return true;
  stats=JSON.parse(before);return false;
}
/* What the server has read before, for a colleague's team posts and for people who may only look */
async function loadSavedResults(only){
  const ids=only?[only]:[...new Set(posts.filter(p=>p.status==="posted"&&p.server_id&&p.workspace_id).map(p=>p.workspace_id))];
  for(const id of ids){
    try{const d=await beFetch("/api/analytics/live/posts/results?workspace_id="+id,{quietRead:true});if(applyResults(d.posts||[]).read)anRepaint();}
    catch(e){if(only)throw e;return;}
  }
}
/* Opening Analytics reads what is due in the background */
async function quietResults(){
  if(!backend.token||anRead.busy||Date.now()<anRead.wait)return;
  Object.assign(anRead,{msg:"",err:""});
  if(posts.some(readDue)){const was=JSON.stringify(posts);await readResults();if(JSON.stringify(posts)!==was)anRepaint();else anSourcePaint();}
  if(Date.now()-anRead.accAt>ANREAD_HOUR){anRead.accAt=Date.now();try{await readAccounts();}catch(e){/* the numbers already here stay */}}
}
/* The Refresh button */
async function readNow(){
  if(anRead.busy)return;
  const sum=await readResults({all:true});if(!sum)return;
  if(!sum.failed){
    const more=sum.stuck?" "+plural(sum.stuck,"post","posts")+" could not be read, see why below.":"";
    anRead.msg=!sum.asked?"There is no posted post to read yet.":sum.limit?"The limit for this hour is reached. The other posts are read later.":sum.read?plural(sum.read,"post was","posts were")+" read just now."+more
      :sum.same?"Already up to date. A platform is asked at most once an hour."+more:more.trim()||"There was nothing new to read.";}
  anRepaint();
  try{await readAccounts();}catch(e){/* shown for the posts already */}
}
/* A new link is tried at once, so the numbers are there without a second step */
async function readLinkedPost(id){
  const sum=await readResults({ids:[id]}),p=posts.find(x=>x.id===id),i=p&&p.result_info;if(!sum)return;
  anRepaint();
  if(sum.read)toast("The numbers of this post came in from "+i.from);else if(sum.stuck&&i&&i.why)toast(i.why);
}
/* ---- Log numbers: pick the account, type, save, and the next account is ready ---- */
const AN_FIELDS=[["a-followers","followers","Followers"],["a-reach","reach","Reach"],["a-engagement","engagement","Engagement"],["a-posts","posts_count","Posts"]];
const anVal=id=>(document.getElementById(id)||{}).value||"";
/* data-pre holds what the form filled in by itself; a field that differs was typed by the user */
const anLogDirty=()=>AN_FIELDS.some(([id])=>anVal(id)!==(document.getElementById(id).dataset.pre||""));
function anLogFill(row,all){AN_FIELDS.forEach(([id,k])=>{const i=document.getElementById(id),v=row&&(row[k]||k==="followers")?String(row[k]):"";
  if(all||i.value===(i.dataset.pre||""))i.value=v;i.dataset.pre=v;i.removeAttribute("aria-invalid");});}
const anSame=(x,plat,acc)=>x.platform===plat&&anNorm(x.account)===anNorm(acc);
function anBuildLog(sec,range){
  const h=[...sec.querySelectorAll("h2.sectitle")].find(x=>x.textContent.trim()==="Log numbers"),grid=sec.querySelector(".loggrid"),tools=sec.querySelector("#a-search").closest(".toolbar"),list=sec.querySelector("#stats");
  const log=document.createElement("details");log.id="an-log";log.className="ad-log panel an-log";
  log.innerHTML='<summary><span class="ad-log-t" id="an-log-t">Log numbers</span><span class="ad-log-s" id="an-log-s">Pick an account, type the numbers from the platform, save. The next account opens by itself.</span></summary><div class="an-log-accs" id="an-log-accs" role="group" aria-label="Account"></div>';
  h.nextElementSibling.remove();h.replaceWith(Object.assign(document.createElement("h2"),{className:"sectitle",id:"an-rec-h",textContent:"Saved records"}));
  log.append(grid);range.after(log);
  AN_FIELDS.forEach(([id])=>{const i=document.getElementById(id);i.insertAdjacentHTML("afterend",`<small class="an-hint" id="${id}-hint" aria-live="polite"></small>`);i.setAttribute("aria-describedby",id+"-hint");
    i.addEventListener("input",()=>{i.removeAttribute("aria-invalid");anLogHints();});});
  ["a-posts","a-reach","a-engagement"].forEach(id=>{document.getElementById(id).placeholder="Optional";});
  const save=grid.querySelector('[data-act="addStat"]'),acts=document.createElement("div");acts.className="an-log-a";save.before(acts);acts.append(save);save.id="a-save";
  acts.insertAdjacentHTML("beforeend",'<button type="button" class="ghost" id="a-cancel" data-an="logcancel" hidden>Cancel edit</button><button type="button" class="ghost" data-an="logclose">Close</button>');
  const live=range.querySelector('[data-act="refreshLiveAnalytics"]');
  log.insertAdjacentHTML("beforeend",'<div class="an-log-f"><p id="an-log-note" role="status"></p></div>');if(live)log.lastElementChild.append(live);
  const rec=document.createElement("details");rec.className="an-recs";rec.id="an-recs";rec.innerHTML='<summary><span id="an-recs-s">Show saved records</span></summary>';
  document.getElementById("an-rec-h").after(rec);rec.append(tools,list);
  const date=document.getElementById("a-date");date.max=karachiDate();if(!date.value)date.value=karachiDate();
  ["a-platform","a-account","a-date"].forEach(id=>document.getElementById(id).addEventListener("change",()=>anLogSync(false)));
  log.addEventListener("toggle",()=>{document.getElementById("an-log-open").setAttribute("aria-expanded",String(log.open));if(!log.open&&editingStatKey&&!anLogDirty())anLogStop();});
}
/* accounts with numbers first, then the ones set up under Accounts */
function anLogAccounts(){
  const out=anGroups(true).map(g=>({platform:g.platform,account:g.account})),seen=new Set(out.map(a=>a.platform+"|"+anNorm(a.account)));
  if(!out.length)PLATFORMS.forEach(p=>{const pl=basePlatform(p.name),k=pl+"|"+anNorm(p.user);if(!isPlaceholderHandle(p.user)&&resolvePlatform(pl)&&!seen.has(k)){seen.add(k);out.push({platform:pl,account:p.user});}});
  return out.slice(0,24);
}
const anLogPrev=(plat,acc,date)=>{let r=null;stats.forEach(x=>{if(anSame(x,plat,acc)&&x.date<date&&(!r||x.date>r.date))r=x;});return r;};
const anLogAt=(plat,acc,date)=>stats.find(x=>x.date===date&&anSame(x,plat,acc))||null;
function anLogPick(plat,acc,keep){
  const p=document.getElementById("a-platform"),a=document.getElementById("a-account");if(!keep)anLogStop();document.getElementById("an-log").open=true;
  p.value=plat;renderAnalyticsAccountSelect(false);
  if(acc&&![...a.options].some(o=>o.value===acc)){const same=[...a.options].find(o=>o.value&&anNorm(o.value)===anNorm(acc));if(same)acc=same.value;else a.add(new Option(acc,acc));}
  a.value=acc||"";p.dispatchEvent(new CustomEvent("omni-sync"));anPlatIcon();if(!keep)anLogSync(true);
}
/* the small platform icon next to the select follows a change event only, so repaint it here */
function anPlatIcon(){const i=document.getElementById("a-platform-ico");if(i)i.innerHTML=platIcon(anVal("a-platform"))||"";}
function anLogStop(){editingStatKey=null;anLogFill(null,true);anLogPaint();}
function anLogSync(force){
  if(!editingStatKey)anLogFill(anLogAt(anVal("a-platform"),anVal("a-account"),anVal("a-date")),force);
  anLogPaint();
}
function anLogHints(){
  const plat=anVal("a-platform"),acc=anVal("a-account"),date=anVal("a-date")||karachiDate(),prev=anLogPrev(plat,acc,date);
  AN_FIELDS.forEach(([id,k])=>{const h=document.getElementById(id+"-hint"),i=document.getElementById(id);if(!h||i.getAttribute("aria-invalid")==="true")return;h.className="an-hint";
    const was=prev&&(+prev[k]>0||k==="followers")?+prev[k]:null,n=i.value.trim()===""?NaN:_num(i.value),ok=Number.isInteger(n)&&n>=0;
    if(was===null){h.textContent=k==="followers"?"First record for this account":k==="reach"?"Shown on the platform as reach or impressions":"";return;}
    const d=n-was;h.textContent=ok?(d?(d>0?"+":"-")+fmtNum(Math.abs(d))+" since ":"Same as ")+anDay(prev.date)+(was>=20&&(n>was*5||n*5<was)?". Very different, check it":""):"Last: "+fmtNum(was)+", "+anDay(prev.date);
    h.classList.toggle("warn",ok&&was>=20&&(n>was*5||n*5<was));});
}
function anLogPaint(msg){
  const box=document.getElementById("an-log-accs");if(!box)return;
  const today=karachiDate(),date=anVal("a-date")||today,plat=anVal("a-platform"),acc=anVal("a-account"),edit=!!editingStatKey,at=anLogAt(plat,acc,date),list=anLogAccounts();
  box.innerHTML=list.map(a=>{const r=anLogAt(a.platform,a.account,date),last=anLogPrev(a.platform,a.account,date),on=anSame(a,plat,acc);
    return `<button type="button" class="an-log-c${r?" done":""}" aria-pressed="${on}" data-an="logpick" data-v="${esc(a.platform+"|"+a.account)}">${anChip(a.platform,"pl")}<span>${esc(a.account||a.platform)}<small>${r?"Logged for "+(date===today?"today":anDay(date)):last?"Last logged "+anDay(last.date):"Not logged yet"}</small></span></button>`;}).join("");
  document.getElementById("an-log-t").textContent=edit?"Edit the record of "+anDay(editingStatKey.split("\n")[1])+", "+(editingStatKey.split("\n")[2]||editingStatKey.split("\n")[0]):"Log numbers";
  document.getElementById("a-save").textContent=edit?"Save changes":"Save";document.getElementById("a-cancel").hidden=!edit;
  const left=list.filter(a=>!anLogAt(a.platform,a.account,date)).length;
  document.getElementById("an-log-note").textContent=(msg?msg+" ":"")+(edit?"":at?"Already logged for "+(date===today?"today":anDay(date))+". Saving replaces those numbers.":msg&&!left?"Every account is logged for "+(date===today?"today":anDay(date))+".":"");
  anLogHints();
}
function anLogError(id,msg){const i=document.getElementById(id),h=document.getElementById(id+"-hint");i.setAttribute("aria-invalid","true");if(h){h.className="an-hint err";h.textContent=msg;}else toast(msg);i.focus();}
function openLog(){const d=document.getElementById("an-log");if(!d)return;d.open=true;
  if(!editingStatKey&&!anLogDirty()){const day=document.getElementById("a-date");day.max=day.value=karachiDate();const list=anLogAccounts(),date=anVal("a-date"),next=list.find(a=>!anLogAt(a.platform,a.account,date))||list[0];if(next)anLogPick(next.platform,next.account);else anLogSync(true);}
  d.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"nearest"});
  const f=document.getElementById("a-followers");if(f)setTimeout(()=>f.focus({preventScroll:true}),60);}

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
  return bounds&&bounds.from?bounds.from+" to "+bounds.to:"Through "+((bounds&&bounds.to)||karachiDate());
}
function analyticsPriorPeriod(observations,current,today,bounds){
  const days=analyticsRange,win=days?{from:addDaysISO(today,1-2*days),to:addDaysISO(today,-days)}:null;
  if(!win||!win.from||!win.to||!current||(bounds&&bounds.from&&current.date<bounds.from)||(bounds&&bounds.to&&current.date>bounds.to))return "";
  const currentSource=current.source||"manual";
  let prior=null;
  for(let i=observations.length-1;i>=0;i--){
    const row=observations[i];
    if(row.date>=win.from&&row.date<=win.to&&(row.source||"manual")===currentSource){prior=row;break;}
  }
  const windowLabel=analyticsPeriod(win);
  if(!prior)return '<p class="sub an-sub">No matching prior-period record from '+esc(currentSource)+' ('+esc(windowLabel)+').</p>';
  const metricValues=analyticsMetrics.map(([key,label])=>{
    const a=current[key],b=prior[key];
    let delta="Change unavailable";
    if(a!=null&&b!=null){
      const sign=a>b?"+":a<b?"−":"";
      delta=sign+fmtNum(Math.abs(a-b))+" change";
    }
    return '<li><strong>'+esc(label)+'</strong>: '+fmtNum(a)+' vs '+fmtNum(b)+' · '+delta+'</li>';
  }).join("");
  return '<div class="an-prior-period"><h4>Compare with the previous '+days+' days</h4>'+
    '<p class="sub an-sub">'+esc(current.date)+' vs '+esc(prior.date)+' · '+esc(currentSource)+
    '. Latest matching observations, not period totals.</p><ul>'+metricValues+'</ul></div>';
}
function analyticsSources(rows){
  const counts=new Map();
  for(const row of rows){
    const label=row.source||"manual";
    counts.set(label,(counts.get(label)||0)+1);
  }
  return [...counts].map(([source,count])=>fmtNum(count)+" "+source+(count===1?"":"s")).join(" · ");
}
function renderAnalytics(){
  const rows=statsInRange();
  const cardsEl=document.getElementById("an-cards"),totEl=document.getElementById("an-totals"),
        detEl=document.getElementById("an-detail"),cmpEl=document.getElementById("an-compare");
  if(!cardsEl)return;
  renderAnalyticsDash();
  // Cycle 7 (215): card platform+account ka hai, 4 Instagram accounts
  // aik series mein nahi ghultay
  const data=[];
  PLATFORM_DEFS.forEach(def=>{
    /* Cycle 15 (406): '@Pixel' aur 'pixel' aik hi account hai,
       card aur series alag alag nahi bantay */
    const normAcc=a=>String(a||"").trim().replace(/^@+/,"") /* Cycle 34 (839) */.normalize("NFC").toLowerCase(); /* Cycle 26 (676) */
    // Range se purana aakhri record chhupta nahi: accounts saaray
    // records se atay hain, range se bahar wala "purana record" label
    // ke saath dikhta hai.
    const accounts=[...new Map(stats.filter(x=>x.platform===def.name)
      .map(x=>[normAcc(x.account),x.account||""])).values()];
    (accounts.length?accounts:[""]).forEach(account=>{
      const series=rows.filter(x=>x.platform===def.name&&normAcc(x.account)===normAcc(account))
        .slice().sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:0);
      const allSeries=stats.filter(x=>x.platform===def.name&&normAcc(x.account)===normAcc(account))
        .slice().sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:0);
      const latest=series[series.length-1]||allSeries[allSeries.length-1]||null;
      const stale=!!(latest&&!series.length);
      const prevBefore=analyticsRange&&series.length
        ? stats.filter(x=>x.platform===def.name&&normAcc(x.account)===normAcc(account)&&x.date<series[0].date)
            .slice().sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:0) /* Cycle 18 (491) */.slice(-1) : [];
      data.push({def:def,account:account,key:def.name+"|"+account,
        series:series,latest:latest,stale:stale,
        growth:stale?null:growthOf([...prevBefore,...series])});
    });
  });
  /* Cycle 30 (760) + Model QA M4: bare "@" normalized cleanly via analyticsRollup so totals never double-count */
  const currentItems=data.filter(x=>x.latest&&!x.stale);
  const rollup=analyticsRollup(currentItems.map(x=>x.latest));
  const includedLatest=new Set(rollup.contributed);
  const withData=currentItems.filter(x=>includedLatest.has(x.latest));
  const staleCount=data.filter(x=>x.stale).length;
  const tot=k=>withData.reduce((n,x)=>n+(+x.latest[k]||0),0);
  totEl.innerHTML=`
    <div class="hero-kpi"><div class="l">Total followers</div><div class="n">${fmtNum(tot("followers"))}</div><div class="hero-sub">${withData.length?("across "+withData.length+" accounts"):"Add your first record below"}</div></div>
    <div><div class="n">${fmtNum(tot("reach"))}</div><div class="l">Reach (latest)</div></div>
    <div><div class="n">${fmtNum(tot("engagement"))}</div><div class="l">Engagement (latest)</div></div>
    <div><div class="n">${fmtNum(tot("posts_count"))}</div><div class="l">Posts (latest)</div></div>`
    +(staleCount?`<div><div class="n">${staleCount}</div><div class="l">Older records, not in totals</div></div>`:"");
  const insEl=document.getElementById("an-insight");
  if(insEl){const live=data.filter(x=>x.latest&&!x.stale);
    if(!live.length)insEl.innerHTML=actSummary?"<b>"+actSummary+"</b><span>Log followers for one account below to add growth and your top platform.</span>":"<b>Start with one account.</b><span>Log its followers below — growth and your top platform show here.</span>";
    else{const top=live.slice().sort((a,b)=>b.latest.followers-a.latest.followers)[0];
      const grow=live.filter(x=>x.growth&&x.growth.diff>0).sort((a,b)=>b.growth.diff-a.growth.diff)[0];
      const rate=tot("reach")>0?Math.round(tot("engagement")/tot("reach")*1000)/10:null;
      insEl.innerHTML=`<b>${esc(top.def.name)} has the most followers in the latest records: ${fmtNum(top.latest.followers)}.</b><span>${grow?esc(grow.def.name)+" grew most since its previous record, +"+fmtNum(grow.growth.diff)+". ":""}${rate!==null?"Engagement is "+rate+"% of reach across the latest records.":""}</span>`;}}
  const cardOrder=data.slice().sort((a,b)=>(b.latest&&!b.stale?1:0)-(a.latest&&!a.stale?1:0)||(b.latest?b.latest.followers:-1)-(a.latest?a.latest.followers:-1));
  /* Only platforms with numbers get a card; 37 empty "Add numbers" cards said nothing */
  const visibleCards=cardOrder.filter(x=>x.latest);
  const addMore=document.getElementById("an-add-more");if(addMore)addMore.hidden=!visibleCards.length;
  const noNums=document.getElementById("an-nonums");if(noNums)noNums.hidden=!!visibleCards.length;
  cardsEl.innerHTML=visibleCards.map(({def,account,key,series,latest,growth,stale})=>{
    const sel=analyticsPlatform===key;
    if(!latest)return `<button type="button" class="an-card an-empty" aria-pressed="${sel}" data-act="selectAnalyticsPlatform" data-ev="click" data-args='["${escArg(key)}"]'>
      <span class="pname">${platChip(def.name)}${esc(def.name)}${account?" — "+esc(account):""}</span>
      <span class="nodata dblock">Add numbers</span></button>`;
    const rate=latest.reach>0?Math.round(latest.engagement/latest.reach*1000)/10:null;
    return `<button type="button" class="an-card" aria-pressed="${sel}" data-act="selectAnalyticsPlatform" data-ev="click" data-args='["${escArg(key)}"]'>
      <span class="pname">${platChip(def.name)}${esc(def.name)}${account?" — "+esc(account):""}</span>
      <span class="big dblock">${fmtNum(latest.followers)}</span>
      <span class="lbl">followers · ${growthHTML(growth)}</span>
      <span class="mini"><span>Reach <b>${fmtNum(latest.reach)}</b></span><span>Engagement <b>${fmtNum(latest.engagement)}</b>${rate!==null?" ("+rate+"%)":""}</span><span>Posts <b>${fmtNum(latest.posts_count)}</b></span></span>
      ${sparkline(series,def.color)}
      <span class="lbl lbl-block">${stale?"Older record, from before this range: ":"Latest record "}${esc(latest.date)}${latest.source&&latest.source!=="manual"?" · "+esc(["bulkpublish","upload-post","postfast"].includes(latest.source)?"imported":latest.source):""}${stale?". Add new numbers to update it":""}</span>
    </button>`;
  }).join("");
  // Tafseel: chuna hua platform, waqt ke saath chart
  const chosen=data.find(x=>x.key===analyticsPlatform);
  if(chosen&&chosen.latest&&chosen.stale){
    detEl.innerHTML=`<div class="panel an-detail">
      <div class="title an-title">${esc(chosen.def.name)}${chosen.account?" — "+esc(chosen.account):""} details</div>
      <p class="sub an-sub">This is an older record from ${esc(chosen.latest.date)}, before this range, with ${fmtNum(chosen.latest.followers)} followers at the time. Add new numbers to update growth and the chart.</p>
      <div class="emptyact"><button type="button" class="btn" data-act="focusStatForm" data-ev="click" data-args='["${escArg(chosen.def.name)}"]'>Add new record</button></div></div>`;
  }else if(chosen&&chosen.latest){
    const detailSeries=chosen.series.slice(-60); /* Cycle 30 (771): hazaaron column nahi bantay */
    const max=Math.max.apply(null,detailSeries.map(x=>x.followers).concat([1]));
    detEl.innerHTML=`<div class="panel an-detail">
      <div class="title an-title">${esc(chosen.def.name)}${chosen.account?" — "+esc(chosen.account):""} details</div>
      <p class="sub an-sub">${fmtNum(chosen.latest.followers)} followers, ${growthHTML(chosen.growth)}. Reach ${fmtNum(chosen.latest.reach)}, engagement ${fmtNum(chosen.latest.engagement)}, posts ${fmtNum(chosen.latest.posts_count)}.</p>
      ${chosen.series.length>60?`<p class="sub an-sub">Chart shows the latest 60 records of ${chosen.series.length} total.</p>`:""}
      <div class="chart" role="img" aria-label="${esc(chosen.def.name)} followers chart: ${detailSeries.map(x=>esc(x.date)+" "+fmtNum(x.followers)).join(", ")}">
      ${detailSeries.map(x=>`<div class="col"><span class="v">${fmtNum(x.followers)}</span><i data-dyn="height:${Math.max(3,Math.round(x.followers/max*88))}px;background:${esc(chosen.def.color)}"></i><span class="k">${esc(x.date.slice(5))}</span></div>`).join("")}
      </div></div>`;
  }else if(chosen){
    detEl.innerHTML=`<div class="empty an-detail"><b>No record yet for ${esc(chosen.def.name)}.</b> Add the first numbers and the card and chart will appear here.
      <div class="emptyact"><button type="button" class="btn" data-act="focusStatForm" data-ev="click" data-args='["${escArg(chosen.def.name)}"]'>Add first record</button></div></div>`;
  }else detEl.innerHTML="";
  anCompare();
}
function renderAnalyticsAccountSelect(keep){
  const sel=document.getElementById("a-account");if(!sel||sel.tagName!=="SELECT")return;
  const plat=document.getElementById("a-platform").value;
  const cur=keep?sel.value:"";
  const accounts=accountsForPlatform(plat);
  stats.filter(x=>x.platform===plat&&x.account).forEach(x=>{
    if(!accounts.some(h=>normHandle(h)===normHandle(x.account)))accounts.push(x.account);});
  if(cur&&!accounts.includes(cur))accounts.push(cur);
  sel.innerHTML='<option value="">No account selected (platform total)</option>'
    +accounts.map(h=>`<option value="${esc(h)}">${esc(h)}</option>`).join("");
  sel.value=cur&&accounts.includes(cur)?cur:(accounts.includes(defaultAccountFor(plat))?defaultAccountFor(plat):"");
}
window.__renderAnalyticsAccount=renderAnalyticsAccountSelect;
function focusStatForm(platform){anLogPick(platform,defaultAccountFor(platform));document.getElementById("a-followers").focus();}
function exportAnalyticsCSV(){
  const rows=statsInRange().slice().sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:a.platform.localeCompare(b.platform)); /* Cycle 18 (491) */
  if(!rows.length)return toast("Add a record first to export");
  // Cycle 9 (264): account '=...' se shuru ho to spreadsheet formula
  // ban jata tha, csvCell wali rok yahan bhi hai
  const csv=["\uFEFFdate,platform,account,followers,reach,engagement,posts,source", /* Cycle 35 (867): Excel Urdu sahi parhta hai */
    ...rows.map(r=>[r.date,r.platform,r.account||"",r.followers,r.reach,r.engagement,r.posts_count,r.source||"manual"].map(csvCell).join(","))].join("\n")+"\n";
  const a=document.createElement("a");
  a.href=URL.createObjectURL(new Blob([csv],{type:"text/csv"}));
  a.download="omnisocial-analytics.csv";a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),4000);
  toast(rows.length+" records exported to CSV");
}
async function refreshLiveAnalytics(btn){return withBusy(btn,()=>refreshLiveAnalyticsInner());}
async function refreshLiveAnalyticsInner(){
  if(!backend.token){
    if(await askConfirm("Reading numbers from an account needs a sign in and a connected account. Until then, type the numbers in here.",{okLabel:"Open sign in"}))openSettings(true);
    return;}
  try{
    const got=await readAccounts();
    if(got.names.length)return toast("Followers and reach came in for "+got.names.join(", "));
    if(got.count)return toast(anRead.accounts.length?anRead.accounts[0].reason:"The connected accounts gave no new numbers. Your own records are unchanged");
    /* A server can also have one source of its own for all accounts */
    const data=await beFetch("/api/analytics/refresh",{method:"POST",body:"{}"});
    if(applyAccountRows((data.records||[]).map(r=>r&&r.row))){anRepaint();return toast("Numbers received for "+(data.saved||[]).join(", "));}
    if(await askConfirm("No connected account can give followers and reach yet. Connect one, or type the numbers in here.",{okLabel:"Connect an account"}))openSection("connect");
  }catch(e){toast(e.message);}
}

function renderStats(){
  const el=document.getElementById("stats");
  renderAnalytics();
  const recs=document.getElementById("an-recs");
  if(recs){recs.hidden=recs.previousElementSibling.hidden=!stats.length;document.getElementById("an-recs-s").textContent="Show "+plural(stats.length,"saved record","saved records")+" to edit or delete";}
  if(!document.getElementById("an-log")?.contains(document.activeElement))anLogPaint();
  if(!stats.length){el.innerHTML='<div class="empty"><b>No records yet.</b> Use Log numbers above.</div>';setCount("a-count","");renderNavCounts();return;}
  const q=searchFold(((document.getElementById("a-search")||{}).value||"").trim()); /* Cycle 26 (682) */
  const f=(document.getElementById("a-filter")||{}).value||"";
  const sort=(document.getElementById("a-sort")||{}).value||"new";
  const max=Math.max.apply(null,stats.map(x=>+x.followers||0).concat([1]));
  let rows=stats.map((x,idx)=>({s:x,idx:idx})).filter(({s})=>(!f||s.platform===f)&&(!q||searchFold(s.platform) /* Cycle 32 (811) */.includes(q) /* Cycle 26 (682) */||searchFold(String(s.account||"")) /* Cycle 32 (811) */.includes(q) /* Cycle 26 (682) */||String(s.date).includes(q)||searchFold(String(s.source||"")) /* Cycle 32 (811) */.includes(q) /* Cycle 26 (682) */ /* Cycle 18 (492) */));
  if(sort==="followers")rows.sort((a,b)=>(+b.s.followers||0)-(+a.s.followers||0));
  else if(sort==="reach")rows.sort((a,b)=>(+b.s.reach||0)-(+a.s.reach||0));
  else rows.sort((a,b)=>a.s.date<b.s.date?1:a.s.date>b.s.date?-1:b.idx-a.idx);
  /* Cycle 31 (792): record list pehlay 200, search/filter se baqi */
  const shownRows=rows.slice(0,200);
  setCount("a-count",shownRows.length+" / "+plural(stats.length,"record","records")+" shown"+(rows.length>shownRows.length?", use search or filters to find the rest":""));
  // Cycle 11 (320): pichla record har row par poori list se nahi
  // dhunda jata, aik dafa map banta hai
  const prevByIdx=new Map();
  const byKey=new Map();
  stats.map((x,idx)=>({x,idx})).slice()
    .sort((a,b)=>a.x.date<b.x.date?-1:a.x.date>b.x.date?1:a.idx-b.idx)
    .forEach(({x,idx})=>{
      const k=x.platform+"\n"+String(x.account||"").trim().replace(/^@+/,"") /* Cycle 34 (839) */.normalize("NFC").toLowerCase(); /* Cycle 15 (406) + Cycle 26 (676) */
      prevByIdx.set(idx,byKey.get(k)||null);
      byKey.set(k,x);
    });
  el.innerHTML=shownRows.length?shownRows.map(({s,idx})=>{ /* Cycle 31 (792) */
    const prev=prevByIdx.get(idx);
    const diff=prev?(+s.followers)-(+prev.followers):null;
    const growth=diff===null?"":diff>0?`, <span class="ok">${diff.toLocaleString("en")} more</span> than last record`:diff<0?`, <span data-dyn="color:var(--color-danger)">${Math.abs(diff).toLocaleString("en")} less</span> than last record`:", same as last record";
    return `<div class="item"><div class="main">
    <div class="meta"><span>${esc(anDay(s.date,true))}</span><span class="plat-name">${platChip(s.platform)}${esc(s.platform)}</span>${s.account?`<span>${esc(s.account)}</span>`:""}${s.source&&s.source!=="manual"?`<span>${esc(["bulkpublish","upload-post","postfast"].includes(s.source)?"imported":s.source)}</span>`:""}</div>
    <div class="text"><b class="fwmed">${Number(s.followers).toLocaleString("en")}</b> followers, ${s.reach?"reach "+fmtNum(s.reach)+", engagement "+fmtNum(s.engagement):s.engagement?"engagement "+fmtNum(s.engagement):"reach not logged"}${s.posts_count?", posts "+fmtNum(s.posts_count):""}${growth}</div>
    <div class="an-bar an-rec-bar mw420" role="img" aria-label="${esc(s.platform)} followers ${Number(s.followers).toLocaleString("en")}"><i class="posted" data-dyn="width:${Math.max(0,Math.min(100,Math.round((+s.followers||0)/max*100)))}%"></i></div>
  </div><div class="acts"><button type="button" class="plain" data-fkey="stat-edit-${idx}" data-act="editStat" data-ev="click" data-args='[${idx}]' aria-label="Edit ${esc((s.account||s.platform)+", "+s.date)}">Edit</button><button type="button" class="plain danger" data-fkey="stat-del-${idx}" data-act="delStat" data-ev="click" data-args='[${idx}]' aria-label="Delete ${esc((s.account||s.platform)+", "+s.date)}">Delete</button></div></div>`;}).join(""):
    '<div class="empty"><b>No record matches.</b> Change the search or platform filter to see the rest.</div>';
  renderNavCounts();
}
function delStat(idx){const removed=stats[idx];if(!removed)return;
  stats.splice(idx,1);
  if(!store.set("sm-stats",stats)){stats.splice(idx,0,removed);return;}
  preserveFocus(()=>{renderStats();renderDash();});
  toast("Record deleted",()=>{stats.splice(Math.min(idx,stats.length),0,removed);
    if(store.set("sm-stats",stats)){renderStats();renderDash();}});}
function editStat(idx){const s=stats[idx];if(!s)return;
  anLogStop();anLogPick(s.platform,s.account||"",true);
  const d=document.getElementById("a-date");d.value=s.date;
  editingStatKey=s.platform+"\n"+s.date+"\n"+(s.account||"");
  anLogFill(s,true);
  anLogPaint();
  document.getElementById("an-log").scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"nearest"});
  document.getElementById("a-followers").focus({preventScroll:true});}
let editingStatKey=null; /* Cycle 13 (359) */
async function addStat(){
  AN_FIELDS.forEach(([id])=>document.getElementById(id).removeAttribute("aria-invalid"));anLogHints();
  const fRaw=anVal("a-followers").trim(),rRaw=anVal("a-reach").trim(),eRaw=anVal("a-engagement").trim(),pcRaw=anVal("a-posts").trim(); /* Cycle 39 (946) */
  /* Cycle 39 (946): 1,000 aur 12.5k bhi asal number hain */
  const num39=v=>{const n=_num(v);return Number.isFinite(n)&&n>=0&&Number.isInteger(n)?String(n):null;};
  const f=num39(fRaw),r=rRaw===""?"":num39(rRaw),e=eRaw===""?"":num39(eRaw),pc=pcRaw===""?"":num39(pcRaw);
  if(f===null)return anLogError("a-followers",fRaw?"Enter a whole number, for example 1200 or 12.5k":"Enter the number of followers");
  for(const [v,id] of [[r,"a-reach"],[e,"a-engagement"],[pc,"a-posts"]])
    if(v===null)return anLogError(id,"Enter a whole number, for example 1200 or 12.5k");
  const plat=anVal("a-platform"),today=anVal("a-date")||karachiDate(); /* Cycle 21 (562) */
  if(!validDate(today))return toast("Enter a valid date");
  // Cycle 9 (265): mustaqbil ka record latest ban jata tha, be-had bara
  // number sync par girta tha
  if(today>karachiDate())return toast("That date is in the future. Enter today or an earlier date.");
  for(const [v,id,cap] of [[f,"a-followers",1e12],[r,"a-reach",1e12],[e,"a-engagement",1e12],[pc,"a-posts",1e9]])
    if(+(v||0)>cap)return anLogError(id,"This number is too large. Check it.");
  const account=anVal("a-account").trim();
  if(charCount(account)>120) /* Cycle 18 (490) */return toast("Keep the account within 120 characters"); /* Cycle 14 (380/384) */
  if(hasBadChars(account)||linkLikeAccount(account)||badHandleShape(account)
      ||/^@+$/.test(account)||invisibleHandle(account)) /* Cycle 36 (878) + Cycle 37 (905) */
    return toast("Enter only a username for the account, not a link, just @, or hidden characters");
  const snapshot=JSON.parse(JSON.stringify(stats)),editing=editingStatKey;
  /* Cycle 13 (359): edit mein platform/date/account badal do to
     purana record bhi reh jata tha aur naya bhi ban jata tha.
     Edit wala purana record pehle hat-ta hai, phir naya lagta hai. */
  if(editing){
    const [ep,ed,ea]=editing.split("\n");
    const oldIdx=stats.findIndex(x=>x.platform===ep&&x.date===ed&&(x.account||"")===ea);
    if(oldIdx>=0&&(ep!==plat||ed!==today||ea!==account))stats.splice(oldIdx,1);
  }
  const existing=stats.findIndex(x=>x.date===today&&anSame(x,plat,account)); /* Cycle 14 (380) */
  /* Cycle 37 (906): had asal naye record par hai. Wahi record
     update ho to had nahi lagti, doosray account ka naya record
     5,000 se aagay nahi jata, purana editing key bhi nahi bachata */
  if(existing<0&&stats.length>=5000){stats=snapshot;return toast("Records are at the 5,000 limit. Delete some older records first.");}
  if(existing>=0){
    /* the form shows the numbers already saved, so an emptied field is meant */
    stats[existing]={...stats[existing],date:today,platform:plat,account:account,followers:+f,reach:+(r||0),engagement:+(e||0),posts_count:+(pc||0),source:"manual"};
  }else stats.push({date:today,platform:plat,account:account,followers:+f,reach:+(r||0),engagement:+(e||0),posts_count:+(pc||0),source:"manual"});
  if(!store.set("sm-stats",stats)){stats=snapshot;return;}
  anLogStop();anGrow=true;renderStats();renderDash();
  toast(existing>=0||editing?"Record updated":"Record saved",()=>{const now=stats;stats=snapshot;
    if(store.set("sm-stats",stats)){renderStats();renderDash();anLogSync(false);}else stats=now;});
  const who=(account||plat)+" saved.";
  if(editing){document.getElementById("an-log").open=false;anLogPaint(who);
    const row=stats.findIndex(x=>x.date===today&&anSame(x,plat,account)),b=document.querySelector(`#stats [data-fkey="stat-edit-${row}"]`);if(b)b.focus();return;}
  const list=anLogAccounts(),at=list.findIndex(a=>anSame(a,plat,account)),next=[...list.slice(at+1),...list.slice(0,at+1)].find(a=>!anLogAt(a.platform,a.account,today));
  if(next)anLogPick(next.platform,next.account);else anLogSync(true);
  anLogPaint(who);const first=document.getElementById("a-followers");first.focus({preventScroll:true});if(!next)first.select();
}
/* ---------- Library: link in bio ----------
   Links are in sm-bio ({name,url,sort,hidden?}). The title, text and colours of the bio page are in sm-prefs.bioPage. */
let libTab="media",libFolder="",libType="",bioOnline={key:"",state:"idle",page:null,error:""};
const libHits={};
const libQuery=()=>searchFold((document.getElementById("lib-search")?.value||"").trim());
const bioKey=u=>{try{const x=new URL(safeBioUrl(u));return x.protocol+"//"+x.host+x.pathname.replace(/\/$/,"")+x.search+x.hash;}catch(e){return safeBioUrl(u);}};
const bioHost=u=>u.startsWith("mailto:")?u.slice(7):u.startsWith("tel:")?u.slice(4):(()=>{try{return new URL(u).hostname.replace(/^www\./,"")}catch(e){return u}})();
const bioVisible=()=>bio.filter(b=>!b.hidden&&safeBioUrl(b.url));
/* Checks a typed address and says in plain words what is wrong. skip = the row being edited. */
function bioUrlCheck(raw,skip=-1){
  const t=_clean(String(raw||"")).trim();
  if(!t)return{ok:false,empty:true,msg:""};
  const url=safeBioUrl(t);let host="";try{host=new URL(url).hostname}catch(e){}
  const web=/^https?:/.test(url),whole=!web||/\.[^.\d][^.]*$/.test(host)||host==="localhost"||/^[\d.]+$/.test(host)||host.startsWith("[");
  if(!url||!whole)return{ok:false,msg:
    /^(javascript|data|file|vbscript|blob):/i.test(t)?"This kind of address cannot be used on a page. Use a web address, an email or a phone number."
    :/^[\d\s()+.-]{6,}$/.test(t)?"For a phone number, start with + and the country code, like +92 300 1234567."
    :/\s/.test(t)?"There is a space in this address. Remove it and check it again."
    :/^h?tt?ps?\s*[:;]?\/+/i.test(t)&&!/^https?:\/\//i.test(t)?"The start is mistyped. A web address starts with https://"
    :t.includes("@")?"This email address is not complete. Example: name@example.com"
    :!/\./.test(t.replace(/^https?:\/\//i,""))?"The ending is missing, such as .com or .pk"
    :"This is not a complete web address. Example: https://your-site.com"};
  if(url.length>500)return{ok:false,msg:"This address is too long. The limit is 500 characters."};
  const twin=bio.find((b,j)=>j!==skip&&bioKey(b.url)===bioKey(url));
  if(twin)return{ok:false,msg:"This address is already in your list, as \""+twin.name+"\"."};
  if(/\.(con|cmo|ocm|vom|cpm|comm)$/i.test(host))return{ok:true,url,warn:true,msg:"Check the ending of "+host+". It looks like a typing mistake for .com"};
  if(/^http:/.test(url))return{ok:true,url,warn:true,msg:"This address starts with http, so some browsers show a warning. Use https if the site has it."};
  return{ok:true,url,msg:url.startsWith("mailto:")?"Opens a new email to "+bioHost(url):url.startsWith("tel:")?"Calls "+bioHost(url):/^https?:/i.test(t)?"The address looks right. After adding it, press Open to test it.":"Will be saved as "+url};
}
function paintLibNote(id,text,tone){const el=document.getElementById(id);if(!el)return;
  el.textContent=text||"";el.classList.toggle("over",tone==="bad");el.classList.toggle("warn",tone==="warn");el.hidden=!text;}
function checkBioInput(value){const c=bioUrlCheck(value);paintLibNote("bio-check",c.msg,c.ok?(c.warn?"warn":""):"bad");}
/* A small mark for a link: the platform it opens, otherwise the first letter of its address. */
function bioMark(link){
  const url=safeBioUrl(link),host=bioHost(url),low=url.toLowerCase();
  const plat=/^https:\/\/(wa\.me|api\.whatsapp)/.test(low)?"WhatsApp":/youtu\.be/.test(low)?"YouTube":/t\.me\//.test(low)?"Telegram":/^https:\/\/(www\.)?(x|twitter)\.com/.test(low)?"X (Twitter)"
    :Object.keys(PLAT_ICONS).find(k=>k.length>1&&k!=="Google"&&host.toLowerCase().includes(k.toLowerCase()+"."));
  return `<span class="v-thumb s lib-mark" aria-hidden="true"${plat?"":` data-tint="${nameTint(host)}"`}>${plat?platIcon(plat):esc((/^mailto:/.test(low)?"@":/^tel:/.test(low)?"#":host.slice(0,1)||"?").toUpperCase())}</span>`;
}
function renderBio(){
  const el=document.getElementById("bio-list");if(!el)return;
  const q=libQuery(),rows=bio.map((b,i)=>({b,i})).filter(({b})=>!q||searchFold(b.name+" "+b.url).includes(q));
  libHits.bio=rows.length;
  el.innerHTML=(rows.length?rows.slice(0,200).map(({b,i})=>{ /* Cycle 34 (853) */
    const url=safeBioUrl(b.url),web=/^https?:/.test(url),target=web?' target="_blank" rel="noopener noreferrer"':"";
    return `<div class="item lib-link${b.hidden?" is-off":""}" data-bio="${i}">${!q&&bio.length>1?`<button type="button" class="draghandle lib-drag" aria-label="Move ${esc(b.name)}. Drag it, or press the up and down arrow keys." title="Drag to change the order">⠿</button>`:""}
    ${bioMark(b.url)}<div class="main"><div class="title" dir="auto">${esc(b.name)}${b.hidden?' <span class="mod-badge">Hidden</span>':""}</div>
    <div class="desc">${url?`<a href="${esc(url)}"${target}>${esc(b.url)}</a>`:esc(b.url)}</div></div>
    <div class="acts">${url?`<a class="ghost" href="${esc(url)}"${target} aria-label="Open ${esc(b.name)}">Open</a>`:""}
    <button type="button" class="ghost" data-act="editBio" data-ev="click" data-args='[${i}]' aria-label="Edit ${esc(b.name)}">Edit</button>
    ${kebabMenu("More actions for "+b.name,[["Copy link","copyBioLink","["+i+"]"],["Use in a post","bioToPost","["+i+"]"],[b.hidden?"Show on my page":"Hide from my page","toggleBio","["+i+"]"]]
      .concat(i>0?[["Move up","moveBio","["+i+",-1]"]]:[],i<bio.length-1?[["Move down","moveBio","["+i+",1]"]]:[],[["Delete","delBio","["+i+"]",true]]))}</div></div>`;}).join(""):
    q?"":'<div class="empty"><b>No links yet.</b> Add the link people ask for most, such as your portfolio or your booking page, then the rest.</div>')
    +(rows.length>200?'<div class="empty">Showing the first 200 of '+rows.length+' links. Use the search to find the others.</div>':"");
  renderBioPage();
}
function bioFocus(i,sel){const row=document.querySelector('#bio-list .item[data-bio="'+i+'"]');if(!row)return;
  (row.querySelector(sel||".icon-more")||row.querySelector("button"))?.focus({preventScroll:true});row.scrollIntoView({block:"nearest"});}
function saveBio(before){if(store.set("sm-bio",bio)){renderBio();renderLibrary();return true;}bio=before;renderBio();return false;}
function addBio(){
  const nameEl=document.getElementById("bio-name"),urlEl=document.getElementById("bio-url");
  const name=_clean(nameEl.value).trim(),c=bioUrlCheck(urlEl.value);
  const stop=(el,msg)=>{paintLibNote("bio-check",msg,"bad");el.focus();};
  if(!hasVisible(name))return stop(nameEl,"Give the link a name first, such as Portfolio.");
  if(charCount(name)>120) /* Cycle 18 (490) + Cycle 24 (645) */return stop(nameEl,"Keep the name within 120 characters.");
  if(!c.ok)return stop(urlEl,c.msg||"Enter the address the link should open.");
  if(bio.length>=5000)return stop(nameEl,"You have 5,000 links, which is the limit. Delete some old ones first."); /* Cycle 34 (853) */
  const before=bio.slice();
  bio.push({name:name,url:c.url,sort:bio.reduce((m,b)=>Math.max(m,+b.sort||0),-1)+1}); /* Cycle 27 (704) */
  if(!saveBio(before))return;
  nameEl.value="";urlEl.value="";paintLibNote("bio-check",c.warn?c.msg:"",c.warn?"warn":"");nameEl.focus();
  toast("Link added");
}
/* Funnel share links: the same bio list and the same draft the rest of the app uses. */
function addBioLink(name,url){
  const clean=safeBioUrl(url);
  if(!clean||clean.length>500){toast("Add a valid web address first");return false;}
  if(bio.some(b=>bioKey(b.url)===bioKey(clean))){toast("This link is already in your bio links");return false;}
  if(bio.length>=5000){toast("Links are at the 5,000 limit. Delete some older links first.");return false;}
  bio.push({name:String(name||"Link").slice(0,120),url:clean,sort:bio.reduce((m,b)=>Math.max(m,+b.sort||0),-1)+1});
  if(!store.set("sm-bio",bio)){bio.pop();return false;}
  renderBio();renderLibrary();toast("Added to your bio links");return true;
}
function addLinkToPost(url){
  if(!url)return toast("Add a valid web address first");
  openSection("composer");
  const el=document.getElementById("p-text"),had=el.value.trim();
  if(!el.value.includes(url)){el.value=had?el.value.replace(/\s+$/,"")+"\n\n"+url:"\n\n"+url;el.dispatchEvent(new Event("input",{bubbles:true}));}
  el.focus();if(!had)el.setSelectionRange(0,0);
  toast(had?"Link added to the end of your draft":"Link added. Write your caption above it");
}
function bioToPost(i){const b=bio[i];if(b)addLinkToPost(safeBioUrl(b.url));}
/* One window for the Library: edit a link, choose a site, choose a posted post. */
function libWindow(title,body,opts={}){
  let d=document.getElementById("lib-dialog");
  if(!d){d=document.createElement("dialog");d.className="ask lib-dialog";d.id="lib-dialog";d.setAttribute("aria-labelledby","lib-dialog-title");
    document.body.appendChild(d);
    d.addEventListener("submit",e=>{e.preventDefault();d._save&&d._save();});
    d.addEventListener("click",e=>{if(e.target===d&&!d._save)d.close();});}
  d._save=opts.save||null;
  d.innerHTML=`<form class="ask-pad" novalidate><h2 class="lib-window-title" id="lib-dialog-title">${esc(title)}</h2>${body}
    <div class="ask-actions"><button type="button" class="ghost" data-act="closeDialog" data-ev="click" data-args='["lib-dialog"]'>${opts.save?"Cancel":"Close"}</button>${opts.save?`<button type="submit" class="btn">${esc(opts.ok||"Save")}</button>`:""}</div></form>`;
  if(!d.open)d.showModal();
  const first=d.querySelector(opts.focus||"input,textarea,select,button");if(first){first.focus();if(first.select)first.select();}
  return d;
}
function editBio(i){
  const b=bio[i];if(!b)return;
  const d=libWindow("Edit link",`<label class="flabel" for="bio-edit-name">Name</label><input id="bio-edit-name" autocomplete="off" dir="auto" maxlength="200">
    <label class="flabel" for="bio-edit-url">Address</label><input id="bio-edit-url" type="url" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false">
    <p class="hintline" id="bio-edit-check" role="status" hidden></p>
    <label class="lib-check"><input type="checkbox" id="bio-edit-show"> Show this link on my bio page</label>`,{save});
  const v=id=>d.querySelector("#"+id);
  v("bio-edit-name").value=b.name;v("bio-edit-url").value=b.url;v("bio-edit-show").checked=!b.hidden;v("bio-edit-name").select();
  const check=()=>{const same=v("bio-edit-url").value.trim()===b.url,c=same?{ok:true,url:b.url,msg:""}:bioUrlCheck(v("bio-edit-url").value,i);
    paintLibNote("bio-edit-check",c.msg||(c.ok?"":"Enter the address the link should open."),c.ok?(c.warn?"warn":""):"bad");return c;};
  v("bio-edit-url").addEventListener("input",check);
  function save(){
    const name=_clean(v("bio-edit-name").value).trim(),c=check();
    if(!hasVisible(name)||charCount(name)>120){paintLibNote("bio-edit-check",hasVisible(name)?"Keep the name within 120 characters.":"Give the link a name.","bad");return v("bio-edit-name").focus();}
    if(!c.ok)return v("bio-edit-url").focus();
    const before=bio.slice(),next={name,url:c.url,sort:b.sort};if(!v("bio-edit-show").checked)next.hidden=true;
    bio[i]=next;d.close();
    if(saveBio(before)){bioFocus(i,'[data-act="editBio"]');toast("Link updated");}
  }
}
function toggleBio(i){
  const b=bio[i];if(!b)return;
  const before=bio.slice(),next={...b};if(b.hidden)delete next.hidden;else next.hidden=true;bio[i]=next;
  if(!saveBio(before))return;
  bioFocus(i);toast(next.hidden?"Hidden from your bio page. It stays in this list.":"Shown on your bio page");
}
function moveBioTo(from,to){
  if(from===to||!bio[from]||to<0||to>=bio.length)return false;
  const before=bio.slice(),rows=bio.slice();
  rows.splice(to,0,rows.splice(from,1)[0]);bio=rows.map((b,k)=>({...b,sort:k}));
  return saveBio(before);
}
function moveBio(i,dir){
  const j=i+dir;if(j<0||j>=bio.length)return toast(dir<0?"Already at the top":"Already at the bottom");
  if(moveBioTo(i,j)){bioFocus(j);toast("Moved to place "+(j+1)+" of "+bio.length);}
}
/* Same feel as the Queue: the lifted row follows the pointer and the others make room. */
function wireBioDrag(){
  const box=document.getElementById("bio-list");if(!box)return;
  box.addEventListener("keydown",e=>{
    const h=e.target.closest(".lib-drag");if(!h||(e.key!=="ArrowUp"&&e.key!=="ArrowDown"))return;
    e.preventDefault();const i=+h.closest("[data-bio]").dataset.bio,j=i+(e.key==="ArrowUp"?-1:1);
    if(moveBioTo(i,j)){bioFocus(j,".lib-drag");toast("Moved to place "+(j+1)+" of "+bio.length);}
  });
  box.addEventListener("pointerdown",e=>{
    const handle=e.target.closest(".lib-drag");if(!handle||e.button)return;
    const card=handle.closest("[data-bio]"),rows=[...box.querySelectorAll("[data-bio]")];if(rows.length<2)return;
    e.preventDefault();handle.focus({preventScroll:true});
    try{handle.setPointerCapture(e.pointerId);}catch(err){}
    const startY=e.clientY,startScroll=window.scrollY,still=matchMedia("(prefers-reduced-motion: reduce)").matches;
    const home=rows.map(r=>{const q=r.getBoundingClientRect();return{r,top:q.top+window.scrollY,h:q.height};});
    const me=rows.indexOf(card),gap=Math.max(0,home[1].top-home[0].top-home[0].h);
    let y=startY,target=me,raf=0;
    box.classList.add("is-reordering");card.classList.add("dragging");rows.forEach(r=>{if(r!==card)r.classList.add("drag-shift");});
    const place=()=>{
      const dy=y-startY+(window.scrollY-startScroll),mid=home[me].top+home[me].h/2+dy;
      card.style.transform="translateY("+dy+"px)";
      target=me;home.forEach((x,i)=>{if(i<me&&mid<x.top+x.h/2)target=Math.min(target,i);if(i>me&&mid>x.top+x.h/2)target=Math.max(target,i);});
      const shift=home[me].h+gap;
      home.forEach((x,i)=>{if(i===me)return;const m=i>me&&i<=target?-shift:i<me&&i>=target?shift:0;x.r.style.transform=m?"translateY("+m+"px)":"";});
    };
    const edge=()=>{const H=window.innerHeight,z=90,v=y<z?-Math.ceil((z-y)/6):y>H-z?Math.ceil((y-(H-z))/6):0;
      if(v&&!still){window.scrollBy(0,v);place();}raf=requestAnimationFrame(edge);};
    const move=ev=>{y=ev.clientY;place();};
    const end=ev=>{
      handle.removeEventListener("pointermove",move);handle.removeEventListener("pointerup",end);handle.removeEventListener("pointercancel",end);
      cancelAnimationFrame(raf);box.classList.remove("is-reordering");
      rows.forEach(r=>{r.classList.remove("drag-shift","dragging");r.style.transform="";});
      if(ev.type==="pointerup"&&target!==me&&moveBioTo(+card.dataset.bio,+home[target].r.dataset.bio)){bioFocus(target,".lib-drag");toast("Moved to place "+(target+1)+" of "+bio.length);}
    };
    handle.addEventListener("pointermove",move);handle.addEventListener("pointerup",end);handle.addEventListener("pointercancel",end);
    raf=requestAnimationFrame(edge);
  });
}
function delBio(i){const removed=bio[i];if(!removed)return;
  const before=bio.slice();bio.splice(i,1);
  if(!saveBio(before))return;
  if(bio.length)bioFocus(Math.min(i,bio.length-1));else document.getElementById("bio-name")?.focus();
  toast("Link deleted",()=>{const now=bio.slice();bio.splice(Math.min(i,bio.length),0,removed);if(saveBio(now))bioFocus(Math.min(i,bio.length-1));});}
function copyBioLink(i){const b=bio[i];if(!b)return;
  const u=safeBioUrl(b.url);if(!u)return toast("This link is not valid, so it was not copied"); /* Cycle 39 (943) */
  copyText(u,"Link copied");}
function copyBio(){
  const rows=bioVisible().map(b=>({name:b.name,url:safeBioUrl(b.url)})),hidden=bio.filter(b=>b.hidden).length;
  if(!rows.length)return toast(hidden?"All your links are hidden. Show at least one first":"Add a link first");
  copyText(rows.map(b=>b.name+": "+b.url).join("\n"),plural(rows.length,"link","links")+" copied"+(hidden?". "+plural(hidden,"hidden link was","hidden links were")+" left out":""));
}
/* Pages made in Sites & Funnels. Only the web address the person saved there is used, none is made up. */
function bioSites(){
  const all=store.get("sm-sites",[]);
  return (Array.isArray(all)?all:[]).filter(p=>p&&typeof p==="object"&&p.id).map(p=>({id:String(p.id),name:_str(p.name,120).trim()||"Page without a name",
    kind:{website:"Website",funnel:"Funnel",bio:"Bio page"}[p.kind]||"Page",url:safeUrl(p.domain)}));
}
function pickBioSite(){
  const rows=bioSites();
  libWindow("Choose from Sites & Funnels",rows.length?`<p class="sub">Only pages with a saved web address can be linked.</p><ul class="lib-pick">${rows.map((p,i)=>{
      const have=p.url&&bio.some(b=>{const k=bioKey(b.url),mine=bioKey(p.url);return k===mine||k.startsWith(mine+"?")||k.startsWith(mine+"/?");});
      return `<li><div><b dir="auto">${esc(p.name)}</b><span>${esc(p.kind)}. ${p.url?esc(p.url):"No web address yet. Publish it and save its address first."}</span></div>${have?'<span class="mod-badge ok">In your list</span>'
        :p.url?`<button type="button" class="ghost" data-act="addBioSite" data-ev="click" data-args='[${i}]' aria-label="Add ${esc(p.name)}">Add</button>`
        :`<button type="button" class="ghost" data-act="openBioSite" data-ev="click" data-args='[${i}]' aria-label="Open it: ${esc(p.name)} in Sites and Funnels">Open it</button>`}</li>`;}).join("")}</ul>`
    :'<p class="sub">You have no pages in Sites &amp; Funnels yet. Make one there, save its web address, then choose it here.</p><div class="row mb4"><button type="button" class="btn" data-act="closeAndOpen" data-ev="click" data-args=\'["lib-dialog","sites"]\'>Go to Sites &amp; Funnels</button></div>');
}
function addBioSite(i){const p=bioSites()[i];if(p&&addBioLink(p.name,p.url))closeDialog("lib-dialog");}
function openBioSite(i){const p=bioSites()[i];closeDialog("lib-dialog");if(!p||!window.OmniSites?.openProject?.(p.id,"edit"))openSection("sites");}

/* The bio page itself. The preview, the downloaded file and the page look the same because they share this markup and these styles. */
const BIO_PAGE_CSS=`*{box-sizing:border-box}
.page{--bg:#ffffff;--card:#f7f6fb;--text:#18181b;--soft:#55555e;--line:#dcd8ec;--accent:#6634d9;display:flex;flex-direction:column;align-items:center;gap:18px;padding:44px 20px 40px;background:var(--bg);color:var(--text);font:16px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;text-align:center;overflow-wrap:anywhere}
.page.dark{--bg:#141415;--card:#1f1f22;--text:#ededed;--soft:#a1a1a6;--line:#3a3a40;--accent:#a78bfa}
.mark{width:72px;height:72px;border-radius:50%;display:grid;place-items:center;background:var(--accent);color:var(--bg);font-size:28px;font-weight:600}
h1{margin:0;font-size:22px;line-height:1.3;font-weight:650}
.about{margin:-8px 0 0;max-width:36ch;color:var(--soft);white-space:pre-line}
ul{list-style:none;margin:6px 0 0;padding:0;width:100%;max-width:520px;display:grid;gap:12px}
a{display:block;padding:14px 18px;border:1px solid var(--line);border-radius:14px;background:var(--card);color:var(--text);font-weight:600;text-decoration:none}
a:hover{border-color:var(--accent)}
a:focus-visible{outline:3px solid var(--accent);outline-offset:2px}
small{display:block;margin-top:2px;font-size:13px;font-weight:400;color:var(--soft)}`;
function bioPage(){const p=store.get("sm-prefs",null)?.bioPage;
  return{title:_str(p?.title,80).trim(),about:_str(p?.about,200),theme:p?.theme==="dark"?"dark":"light"};}
const bioTitle=()=>bioPage().title||_str(store.get("sm-profile-name",""),80).trim()||"My links";
function saveBioPage(field,value){
  if(!["title","about","theme"].includes(field))return;
  const old=store.get("sm-prefs",null),base=old&&typeof old==="object"&&!Array.isArray(old)?old:{};
  if(store.set("sm-prefs",{...base,bioPage:{...bioPage(),[field]:value}}))renderBioPage();
}
function bioPageBody(){
  const p=bioPage(),title=bioTitle();
  return `<main class="page${p.theme==="dark"?" dark":""}"><div class="mark" aria-hidden="true">${esc(sliceChars(title.replace(/^[@#\s]+/,"")||title,1).toUpperCase())}</div>
<h1 dir="auto">${esc(title)}</h1>${p.about.trim()?`\n<p class="about" dir="auto">${esc(p.about.trim())}</p>`:""}
<ul>${bioVisible().map(b=>{const u=safeBioUrl(b.url);return `\n<li><a href="${esc(u)}"${/^https?:/.test(u)?' target="_blank" rel="noopener"':""}><span dir="auto">${esc(b.name)}</span><small>${esc(bioHost(u))}</small></a></li>`;}).join("")}
</ul></main>`;
}
function downloadBioPage(){
  const n=bioVisible().length;
  if(!n){document.getElementById("bio-name")?.focus();return toast(bio.length?"All your links are hidden. Show at least one first":"Add a link first, then download the page");}
  const about=bioPage().about.trim();
  downloadText("link-in-bio.html",`<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(bioTitle())}</title>${about?`\n<meta name="description" content="${esc(about.replace(/\s+/g," "))}">`:""}
<style>
html,body{margin:0;height:100%}
body>.page{min-height:100%}
${BIO_PAGE_CSS}
</style>
</head>
<body>
${bioPageBody()}
</body>
</html>
`,"text/html;charset=utf-8",true);
  toast("Page saved to your downloads as link-in-bio.html, with "+plural(n,"link","links"));
}
function renderBioPage(){
  const box=document.getElementById("bio-page"),setup=document.getElementById("bio-setup");if(!box||!setup)return;
  if(!setup.firstElementChild)setup.innerHTML=`<h3 class="sectitle">Your bio page</h3>
    <div class="v-form"><div><label class="flabel" for="bio-page-title">Page title</label><input id="bio-page-title" autocomplete="off" dir="auto" maxlength="80" data-act="saveBioPage" data-ev="input" data-args='["title","$value"]'></div>
    <div><label class="flabel" for="bio-page-about">A short line about you (optional)</label><textarea id="bio-page-about" rows="2" dir="auto" maxlength="200" placeholder="What you do and who it is for" data-act="saveBioPage" data-ev="input" data-args='["about","$value"]'></textarea></div></div>
    <h3 class="sectitle">Put it in your profile</h3>
    <p class="sub">Download the page as one file, link-in-bio.html. Upload it to any web hosting, then put its address in your Instagram or TikTok profile.</p>
    <button type="button" class="ghost" data-act="downloadBioPage" data-ev="click">Download the page</button>
    <div class="lib-online" id="bio-online"></div>`;
  if(!box.firstElementChild)box.innerHTML=`<div class="lib-page-head"><h3 class="lib-sub">What visitors see</h3>
    <div class="seg" role="group" aria-label="Page colours">${["light","dark"].map(t=>`<button type="button" class="chipbtn" data-bio-theme="${t}" data-act="saveBioPage" data-ev="click" data-args='["theme","${t}"]'>${t==="light"?"Light":"Dark"}</button>`).join("")}</div></div>
    <div class="lib-phone" id="bio-preview" role="region" aria-label="Preview of your bio page" tabindex="0"></div>`;
  const p=bioPage(),t=document.getElementById("bio-page-title"),a=document.getElementById("bio-page-about");
  t.placeholder=bioTitle();if(document.activeElement!==t)t.value=p.title;if(document.activeElement!==a)a.value=p.about;
  box.querySelectorAll("[data-bio-theme]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.bioTheme===p.theme)));
  const host=document.getElementById("bio-preview"),root=host.shadowRoot||host.attachShadow({mode:"open"});
  if("adoptedStyleSheets" in root&&!root.adoptedStyleSheets.length){const s=new CSSStyleSheet();s.replaceSync(BIO_PAGE_CSS+"\n:host>.page{min-height:100%}");root.adoptedStyleSheets=[s];}
  root.innerHTML=bioVisible().length?bioPageBody():'<div class="page'+(p.theme==="dark"?" dark":"")+'"><p class="about">'+(bio.length?"All your links are hidden. Use the menu on a link to show it here.":"Your links show here as soon as you add one.")+"</p></div>";
  renderBioOnline();
}
/* Online page: needs a login to the person's own OmniSocial server, which serves it at /bio/<id>. */
const bioOnlineKey=()=>backend.token&&backend.url?backend.url+"|"+backend.token:"";
const bioOnlineLinks=()=>bioVisible().map(b=>({name:sliceChars(b.name,100),url:safeBioUrl(b.url)})).filter(b=>b.url.startsWith("https://")).slice(0,20);
const bioOnlineUrl=()=>bioOnline.page?backend.url.trim().replace(/\/$/,"")+"/bio/"+bioOnline.page.id:"";
function renderBioOnline(){
  const el=document.getElementById("bio-online");if(!el)return;
  const key=bioOnlineKey();
  if(bioOnline.key!==key)bioOnline={key,state:"idle",page:null,error:""};
  if(!key){el.innerHTML='<h4>Put it online from here</h4><p class="hintline">This needs a login to your own OmniSocial server. Without one, use the downloaded file.</p><button type="button" class="ghost" data-act="openSettings" data-ev="click" data-args="[true]">Go to login</button>';return;}
  if(bioOnline.state==="idle"&&document.getElementById("s-library").classList.contains("active"))loadBioOnline();
  const {state,page,error}=bioOnline,links=bioOnlineLinks(),left=bioVisible().length-links.length;
  const changed=page&&(page.title!==bioTitle()||page.theme!==bioPage().theme||JSON.stringify(page.links.map(l=>[l.name,l.url]))!==JSON.stringify(links.map(l=>[l.name,l.url])));
  const url=bioOnlineUrl(),local=/^http:\/\/(localhost|127\.0\.0\.1)/.test(url),clicks=page?(page.clicks||[]).reduce((a,b)=>a+(+b||0),0):0;
  const btn=(act,label,cls="ghost")=>`<button type="button" class="${cls}" data-act="${act}" data-ev="click"${state==="busy"?" disabled":""}>${label}</button>`;
  el.innerHTML="<h4>Put it online from here</h4>"+(state==="idle"||state==="loading"?'<p class="hintline" role="status">Asking your server…</p>'
    :state==="failed"?`<p class="hintline over" role="alert">${esc(error)}</p><div class="lib-acts">${btn("loadBioOnline","Try again")}</div>`
    :(page?`<p class="lib-online-url"><a href="${esc(safeUrl(url))}" target="_blank" rel="noopener noreferrer">${esc(url)}</a></p>
        <p class="hintline" role="status">${changed?"Your latest changes are not online yet.":"Online and up to date."} ${plural(clicks,"click","clicks")} so far.${local?" This address opens only on this computer.":""}</p>`
        :'<p class="hintline">Your page is not online yet. Anyone with the address will be able to open it.</p>')
      +(error?`<p class="hintline over" role="alert">${esc(error)}</p>`:"")
      +(left>0?`<p class="hintline">${plural(left,"link stays","links stay")} off the online page. It takes up to 20 links that start with https.</p>`:"")
      +(bioPage().about.trim()?'<p class="hintline">The short line about you is only in the downloaded page.</p>':"")
      +`<div class="lib-acts">${page?(changed?btn("publishBioPage","Update the online page","btn"):"")+btn("copyBioOnline","Copy address")+btn("unpublishBioPage","Take it offline"):btn("publishBioPage","Put it online","btn")}</div>`);
}
async function bioOnlineCall(method,body){
  const key=bioOnline.key;bioOnline.state=method==="GET"?"loading":"busy";bioOnline.error="";renderBioOnline();
  try{
    const d=await beFetch("/api/public-bio",method==="GET"?{quietRead:true}:{method,body:JSON.stringify(body)});
    if(key!==bioOnline.key)return false;
    if(method!=="GET")syncIdle();
    bioOnline={key,state:"ready",page:d&&d.page&&typeof d.page.id==="string"&&Array.isArray(d.page.links)?d.page:null,error:""};renderBioOnline();return true;
  }catch(e){
    if(key!==bioOnline.key)return renderBioOnline(),false;
    const msg=e.status===404?"This server cannot show bio pages yet. Update it, or use the downloaded file."
      :e.status===409?"The online page was changed somewhere else. The newest version is loaded now, so try again.":e.message||"The server did not answer. Try again.";
    if(e.status===409){bioOnline.state="idle";await bioOnlineCall("GET");bioOnline.error=msg;}
    else{bioOnline.state=method==="GET"?"failed":"ready";bioOnline.error=msg;}
    renderBioOnline();return false;
  }
}
function loadBioOnline(){return bioOnlineCall("GET");}
async function publishBioPage(){
  const links=bioOnlineLinks();
  if(!links.length)return toast("Add at least one link that starts with https first");
  const first=!bioOnline.page;
  if(await bioOnlineCall("PUT",{version:bioOnline.page?bioOnline.page.version:null,title:sliceChars(bioTitle(),80),theme:bioPage().theme,links}))
    toast(first?"Your bio page is online. Copy its address into your profile":"The online page is updated");
}
async function unpublishBioPage(){
  if(!bioOnline.page||!(await askConfirm("Take your bio page offline? Its address stops working and its click count is lost. Your links stay here.",{okLabel:"Take it offline"})))return;
  if(await bioOnlineCall("DELETE",{version:bioOnline.page.version}))toast("Your bio page is offline");
}
function copyBioOnline(){const u=bioOnlineUrl();if(u)copyText(u,"Address copied");}
/* Extra data kept outside the main lists: accounts and queue times, plus the module data (Contacts, Competitors, Sites, Campaigns, AI replies, media library, WhatsApp). */
const BACKUP_EXTRA_KEYS=["sm-custom-accounts","sm-account-overrides","sm-accounts-list","sm-queue-slots","sm-tz","sm-profile-name","sm-signatures","sm-queue-sort","sm-bulk-text",
  "sm-contacts","sm-competitors","sm-competitors-meta","sm-sites","sm-campaigns","sm-ai-dm","sm-media-library","sm-media-files","sm-wa-local-threads",
  "sm-wa-saved-replies","sm-wa-thread-meta","sm-wa-tools","sm-wa-local-rule-drafts","sm-brands","sm-prefs","sm-notif-state","sm-ai-chats","sm-outreach-opt-outs","sm-outreach-templates","sm-ideas","sm-whatsapp"];
const BACKUP_STORAGE_KEYS=["sm-posts","sm-notes","sm-stats","sm-outreach","sm-connected","sm-bio","sm-custom","sm-media","sm-inbox","sm-theme","sm-composer-draft","sm-employees",...BACKUP_EXTRA_KEYS];
const restoreObserved=new Map();
function recordBackupBaseline(key,raw){
  if(BACKUP_STORAGE_KEYS.includes(key))restoreObserved.set(key,raw);
}
if(typeof window!=="undefined")window.recordBackupBaseline=recordBackupBaseline;
function recordBackupBaselineKey(key,raw){
  if(BACKUP_STORAGE_KEYS.includes(key))restoreObserved.set(key,raw);
}
if(typeof window!=="undefined")window.recordBackupBaselineKey=recordBackupBaselineKey;
function readPersonalBackupSnapshot(){
  const extra={};
  BACKUP_EXTRA_KEYS.filter(k=>{try{return localStorage.getItem(k)!==null;}catch(e){return false;}}).forEach(k=>{
    try{extra[k]=JSON.parse(localStorage.getItem(k));}catch(e){}});
  return extra;
}
function exportData(){
  let theme="";try{theme=localStorage.getItem("sm-theme")||""}catch(e){}
  /* Cycle 15 (412): apnay add kiye accounts, naam ki tabdeeli,
     queue waqt aur timezone bhi backup mein jatay hain */
  const extra=readPersonalBackupSnapshot();
  const data={version:1,exportedAt:new Date().toISOString(),workspace:window.OmniWorkspaces?.current(),employees:members,posts:posts,notes:notes,stats:stats,outreach:outreach,connected:connected,bio:bio,customItems:customItems,mediaLinks:mediaLinks,inbox:inbox,extra:extra,settings:{theme:theme,backendUrl:backend.url||"",backendEmail:backend.email||""}};
  const save=(blob,ext)=>{const a=document.createElement("a");a.href=URL.createObjectURL(blob);
    a.download="omnisocial-backup-"+(window.OmniWorkspaces?.backupName()||"")+karachiDate()+"."+ext;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);try{localStorage.setItem("sm-last-backup",karachiDate())}catch(e){}renderBackupNote();toast("Backup downloaded");}; /* Cycle 24 (646): backup tareekh Karachi par hai */
  if(window.OmniMedia)window.OmniMedia.backup(data,save); /* asks "with files or without" when posts use photos or videos */
  else save(new Blob([JSON.stringify(data,null,2)],{type:"application/json"}),"json");
}
function renderBackupNote(){const el=document.getElementById("backup-note");if(!el)return;
  let last="";try{last=localStorage.getItem("sm-last-backup")||""}catch(e){}
  el.textContent=!last?"No backup yet. Export one today.":
    daysSince(last)>=7?"Last backup was on "+last+". Export again.":
    "Last backup taken on "+last+".";}
/* Module data from a backup file: known keys only, right shape, size caps, no script URLs or prototype keys. Self-contained on purpose. */
function validateBackupPreferences(extra){
  const isObj=v=>!!v&&typeof v==="object"&&!Array.isArray(v);
  const badKeys=new Set(["__proto__","constructor","prototype"]);
  const badUrl=/^\s*(?:javascript|vbscript|file):|^\s*data:\s*(?!image\/(?:png|jpeg|webp|gif);base64,)/i;
  const urlKeys=new Set(["url","src","thumbSrc","media","formAction","href","website","link","avatar","photo"]);
  const strip=(t,max)=>String(t).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g,"").slice(0,max);
  const clean=(val,depth,hint)=>{
    if(depth>8)return undefined;
    if(val===null||typeof val==="boolean")return val;
    if(typeof val==="number")return Number.isFinite(val)?val:0;
    if(typeof val==="string"){
      const big=["customHtml","customCss","customJs","thumbSrc","src","photo"].includes(hint);
      const text=strip(val,big?120000:8000);
      return urlKeys.has(hint)&&badUrl.test(text)?"":text;}
    if(Array.isArray(val)){const out=[];
      const cap=depth===0?2000:hint==="messages"?1000:200; /* a long chat keeps its newest messages */
      if(hint==="messages")val=val.slice(-cap);
      for(let i=0;i<val.length&&i<cap;i++){const item=clean(val[i],depth+1,"");if(item!==undefined)out.push(item);}
      return out;}
    if(isObj(val)){const out={};let n=0;
      for(const [k,v] of Object.entries(val)){if(badKeys.has(k)||n>=(depth===0?500:64))continue;
        const item=clean(v,depth+1,k);if(item!==undefined){out[k]=item;n++;}}
      return out;}
    return undefined;};
  const safeCount=n=>{const num=Number(n);return Number.isSafeInteger(num)&&num>=0?num:0;};
  const cleanSites=list=>list.map(raw=>{
    const proj=clean(raw,1,"");if(!isObj(proj))return null;
    if(Object.hasOwn(proj,"kind")&&!["website","funnel","bio"].includes(proj.kind))proj.kind="website";
    if(Object.hasOwn(proj,"accent")&&!/^#[0-9a-f]{6}$/i.test(String(proj.accent||"")))proj.accent="#6d28d9";
    if(Array.isArray(proj.versions))proj.versions=proj.versions.filter(isObj).slice(0,50).map((ver,i)=>({...ver,num:Number.isSafeInteger(Number(ver.num))&&Number(ver.num)>0?Number(ver.num):i+1}));
    if(Array.isArray(proj.pages))proj.pages=proj.pages.filter(isObj).slice(0,30).map(pg=>{
      const next={...pg};
      if(Object.hasOwn(next,"mode")&&next.mode!=="code")next.mode="visual";
      if(Object.hasOwn(next,"leads"))next.leads=safeCount(next.leads);
      if(isObj(next.ab)){const ab={...next.ab};
        if(Object.hasOwn(ab,"active")&&ab.active!=="B")ab.active="A";
        if(isObj(ab.leads))ab.leads={A:safeCount(ab.leads.A),B:safeCount(ab.leads.B)};
        next.ab=ab;}
      return next;});
    return proj;}).filter(Boolean);
  const listCaps={"sm-contacts":2000,"sm-competitors":200,"sm-sites":100,"sm-campaigns":200,"sm-media-library":40,"sm-media-files":500,"sm-wa-local-threads":200,"sm-wa-saved-replies":100,"sm-brands":50,"sm-ai-chats":30,"sm-signatures":30,"sm-outreach-opt-outs":5000,"sm-ideas":500};
  const mapCaps={"sm-competitors-meta":64,"sm-ai-dm":64,"sm-wa-thread-meta":500,"sm-wa-tools":8,"sm-wa-local-rule-drafts":8,"sm-prefs":32,"sm-notif-state":500,"sm-outreach-templates":8,"sm-whatsapp":8};
  const out={};
  for(const [k,saved] of Object.entries(isObj(extra)?extra:{})){
    /* older lists of brands to leave alone hold plain names */
    const value=k==="sm-outreach-opt-outs"&&Array.isArray(saved)?saved.map(x=>typeof x==="string"?{brand:x}:x):saved;
    if(Object.hasOwn(listCaps,k)){
      if(!Array.isArray(value)||value.length>listCaps[k]||!value.every(isObj))continue;
      out[k]=k==="sm-sites"?cleanSites(value):value.map(item=>clean(item,1,"")).filter(isObj);
    }else if(Object.hasOwn(mapCaps,k)){
      if(!isObj(value)||Object.keys(value).length>mapCaps[k])continue;
      out[k]=clean(value,0,"")||{};
    }else if(k==="sm-bulk-text"&&typeof value==="string"&&value)out[k]=sliceChars(value,200000);
  }
  return out;
}
function importData(input){
  const file=input.files[0];input.value="";
  if(!file)return;
  const packed=!!window.OmniMedia&&window.OmniMedia.isPack(file); /* a ZIP backup carries the photos and videos too */
  if(!packed&&file.size>10485760)return toast("File is too large. Provide a backup file under 10 MB.");
  if(file.size===0)return toast("File is empty. Provide a backup file.");
  let pack=null;
  (packed?window.OmniMedia.openPack(file).then(p=>{pack=p;return p.text;}):file.text()).then(async t=>{
    let d;try{d=JSON.parse(t)}catch(e){return toast("This backup file is not valid; the JSON could not be read")}
    if(!d||typeof d!=="object"||Array.isArray(d))return toast("This backup file is not valid");
    if(d.version!==undefined&&d.version!==1)return toast("This backup is from a newer version. Update the tool first; import stopped.");
    const known=["posts","notes","stats","outreach","connected","bio","customItems","mediaLinks","inbox","settings","extra"]; /* Cycle 15 (412) */
    if(!known.some(k=>k in d))return toast("No OmniSocial data found in this file; import stopped");
    const newPosts=sanitizePosts(d.posts),newOutreach=sanitizeOutreach(d.outreach),
      newStats=sanitizeStats(d.stats),newBio=sanitizeBio(d.bio),
      newNotes=sanitizeNotes(d.notes),newConnected=sanitizeConnected(d.connected);
    const newCustom=sanitizeCustom(d.customItems);
    const newMedia=sanitizeMedia(d.mediaLinks);
/* Cycle 31 (778): ginati poori hai — inbox, media links, notes
       aur connected nishaan bhi, warna import andazay se hota tha */
    const newInbox=sanitizeInbox(d.inbox);
    const noteCount=o=>o&&typeof o==="object"&&!Array.isArray(o)?Object.keys(o).length:0;
    const counts="Backup: "+plural(newPosts.length,"post","posts")+", "+plural(newOutreach.length,"brand","brands")+
      ", "+plural(newStats.length,"analytics record","analytics records")+", "+plural(newBio.length,"bio link","bio links")+
      ", "+plural(newCustom.length,"custom set","custom sets")+", "+plural(newMedia.length,"media link","media links")+
      ", "+plural(newInbox.length,"inbox message","inbox messages")+", "+plural(noteCount(newNotes),"note","notes")+
      ", "+plural(Object.keys(newConnected).length,"connected marker","connected markers")+".\nCurrently here: "+
      plural(posts.length,"post","posts")+", "+plural(outreach.length,"brand","brands")+
      ", "+plural(stats.length,"analytics record","analytics records")+", "+plural(bio.length,"bio link","bio links")+
      ", "+plural(customItems.length,"custom set","custom sets")+", "+plural(mediaLinks.length,"media link","media links")+
      ", "+plural(inbox.length,"inbox message","inbox messages")+", "+plural(noteCount(notes),"note","notes")+
      ", "+plural(Object.keys(connected).length,"connected marker","connected markers")+"."
    const rawCount=(v)=>Array.isArray(v)?v.length:0;
    const dropped=(rawCount(d.posts)-newPosts.length)+(rawCount(d.outreach)-newOutreach.length)
      +(rawCount(d.stats)-newStats.length)+(rawCount(d.bio)-newBio.length)
      +(rawCount(d.customItems)-newCustom.length)+(rawCount(d.mediaLinks)-newMedia.length)
      +(rawCount(d.inbox)-newInbox.length) /* Cycle 15 (412) */
      +(d.notes&&typeof d.notes==="object"&&!Array.isArray(d.notes)?Math.max(0,noteCount(d.notes)-noteCount(newNotes)):0)
      +(d.connected&&typeof d.connected==="object"&&!Array.isArray(d.connected)?Math.max(0,noteCount(d.connected)-Object.keys(newConnected).length):0); /* Cycle 31 (778) */
    const here=window.OmniWorkspaces?.several()?window.OmniWorkspaces.current().name:"",from=d.workspace&&typeof d.workspace==="object"?String(d.workspace.name||"").slice(0,60):"";
    const where=!here?"":from&&from!==here?"This file is from the workspace \""+from+"\", but \""+here+"\" is open. Its data will be replaced by the file.\n":"Goes into the workspace \""+here+"\" only.\n";
    if(!(await askConfirm(where+counts+"."+(pack&&pack.note?" "+pack.note:"")+(dropped?" "+plural(dropped,"record","records")+" will be skipped as invalid or duplicate.":"")+" Only the sections in the backup will change; other data stays as is. Exporting from Settings first is recommended. Import now?")))return;
    const fileNote=pack?await pack.restore():"",oldFiles=window.OmniMedia?window.OmniMedia.filesIn(posts):[];
    const snapshot=snapshotAll();
    // Cycle 10 (292): jo hisa backup mein hai hi nahi, wo yahan ka
    // data nahi urata. Sirf aya hua hisa badalta hai.
    if(Array.isArray(d.posts))posts=newPosts;
    if(Array.isArray(d.outreach))outreach=newOutreach;
    if(Array.isArray(d.stats))stats=newStats;
    if(Array.isArray(d.bio))bio=newBio;
    if(d.notes&&typeof d.notes==="object"&&!Array.isArray(d.notes))notes=newNotes;
    if(d.connected&&typeof d.connected==="object")connected=newConnected;
    if(Array.isArray(d.inbox))inbox=newInbox; /* Cycle 31 (778) */
    if(Array.isArray(d.customItems))customItems=newCustom;
    if(Array.isArray(d.mediaLinks))mediaLinks=newMedia;
    if(Array.isArray(d.employees)){members=sanitizeMembers(d.employees);saveMembers();renderEmployees();paintAssigneeSelect();}
    // Cycle 11 (312): settings tab lagti hain jab data save ho jaye.
    // Pehle save fail honay par bhi theme/backend badal jata tha aur
    // token saaf ho jata tha, purana data wapis anay ke bawajood.
    const applyImportSettings=()=>{
    if(d.settings&&typeof d.settings==="object"){
      if(d.settings.theme==="light"||d.settings.theme==="dark"){
        document.documentElement.dataset.theme=d.settings.theme;
        try{saveOmniTheme(d.settings.theme)}catch(e){}paintTheme();}
      /* A backup file never changes where you sign in. Legacy URL/email are ignored, so a file from someone else
         cannot point your login at another server or swap your account email. */
      beSave();}
    };
    if(!saveAll()){restoreAll(snapshot);saveAll();renderAll();return;}
    applyImportSettings();
    /* Cycle 15 (412): accounts/queue waqt/timezone wapis lagtay hain.
       Sirf maloom keys, shakal jaanch kar. Page refresh par naye
       accounts list mein ayenge. */
    let extraApplied=false;
    if(d.extra&&typeof d.extra==="object"&&!Array.isArray(d.extra)){
      const okAcc=c=>c&&typeof c.name==="string"&&typeof c.user==="string"&&hasVisible(c.name)&&c.user.trim()&&!invisibleHandle(c.user) /* Cycle 31 (775) */&&charCount(c.name)<=120&&charCount(c.user)<=120&&!hasBadChars(c.name)&&!hasBadChars(c.user)&&!linkLikeAccount(c.user)&&!badHandleShape(c.user)&&!/^@+$/.test(c.user.trim()); /* Cycle 28 (728) */
      const okExtra={"sm-custom-accounts":v=>Array.isArray(v)&&v.length<=100&&v.every(okAcc),
        "sm-accounts-list":v=>Array.isArray(v)&&v.length<=100&&v.every(okAcc), /* Cycle 29 (742) */
        /* Cycle 29 (751): override asal mein {name,user} hota hai,
           purani jaanch string maang kar sab rok deti thi. */
        "sm-account-overrides":v=>v&&typeof v==="object"&&!Array.isArray(v)&&Object.keys(v).length<=100&&Object.entries(v).every(([k,val])=>/^\d+$/.test(k)&&val&&typeof val==="object"&&typeof val.name==="string"&&typeof val.user==="string"&&hasVisible(val.name)&&!invisibleHandle(val.user)&&charCount(val.name)<=120&&charCount(val.user)<=120&&!!val.user.trim() /* Cycle 31 (775) */&&!hasBadChars(val.name)&&!hasBadChars(val.user)),
        "sm-queue-sort":v=>QUEUE_SORTS.includes(v),
        "sm-queue-slots":v=>Array.isArray(v)&&v.length<=24&&v.every(t=>normTime(t)), /* Cycle 38 (935) */
        "sm-profile-name":v=>typeof v==="string"&&charCount(v)<=60&&!hasBadChars(v),
        "sm-tz":v=>typeof v==="string"&&normTz38(v)&&["asia/karachi","asia_karachi","karachi_pakistan","asia/dubai","asia_dubai","dubai_uae" /* Cycle 40 (963) */,"europe/london","america/new_york","america/los_angeles","utc","pkt","karachi","dubai","london","nyc","new_york","los_angeles","la","gmt","utc+5","utc+05:00","gmt+5","pakistan_time","utc+4","utc+04:00","utc+0"] /* Cycle 39 (941) */.includes(v.trim().toLowerCase().replace(/\s*\/\s*/g,"/").replace(/[\s-]+/g,"_"))}; /* Cycle 38 (920) */
      Object.keys(okExtra).forEach(k=>{if(k in d.extra&&okExtra[k](d.extra[k])){
        const extraVal=k==="sm-queue-slots"?[...new Set(d.extra[k].map(t=>normTime(t)))].sort() /* Cycle 38 (935) */
          :k==="sm-tz"?normTz38(d.extra[k]):d.extra[k]; /* Cycle 38 (920) */
        try{localStorage.setItem(k,JSON.stringify(extraVal));extraApplied=true;}catch(e){}}});
    }
    const modulePrefs=validateBackupPreferences(d.extra);
    Object.entries(modulePrefs).forEach(([k,v])=>{try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}});
    if(modulePrefs["sm-competitors"])reloadCompetitors();
    if(modulePrefs["sm-ai-chats"])reloadAiChats();
    window.OmniSettings?.apply();
    if(Object.keys(modulePrefs).length){window.OmniContacts?.load?.();window.OmniCampaigns?.load?.();window.OmniSites?.load?.();window.OmniWhatsAppInbox?.refresh?.();
      window.OmniContacts?.render?.();window.OmniCampaigns?.render?.();window.OmniSites?.render?.();}
    resetEditUI();resetComposerSettings();document.getElementById("p-text").value="";
    clearComposerDraftStorage();paintDraftState();
    renderAll();toast("Data imported: "+counts+(extraApplied?". Refresh the page to apply accounts and queue times":"")+fileNote); /* Cycle 15 (412) */
    if(window.OmniMedia)window.OmniMedia.afterImport(oldFiles);
  }).catch(()=>toast("Import failed. Check the file and try again."));
}
function updateCount(){
  if(window.__paintCommentCount)window.__paintCommentCount();
  const plat=document.getElementById("p-platform").value,lim=LIMITS[plat]||2200;
  /* Cycle 23 (618): ginati usi shakl par hai jo asal mein jayegi */
  const ownVar=preserveText(plat==="X (Twitter)"?document.getElementById("p-variant-x").value
    :(plat==="LinkedIn Profile"||plat==="LinkedIn Page")?document.getElementById("p-variant-li").value:""); /* Cycle 32 (798) */
  const n=charCount(ownVar||document.getElementById("p-text").value);
  const el=document.getElementById("p-count");
  /* Cycle 39 (947): #123 aur link wala # hashtag nahi hai, pehlay
     comment walay hashtag bhi ginati mein hain, preview jaisa hisaab */
  const tagCount=([document.getElementById("p-text").value,document.getElementById("p-comment").value].join("\n")
    .match(/(^|[^\p{L}\p{N}_\/:.;#])(#(?=[\p{L}\p{N}_]*[\p{L}_])[\p{L}\p{N}_]+)/gmu)||[]).length;
  el.textContent=n.toLocaleString("en")+" / "+lim.toLocaleString("en")+" characters, "+plat+(tagCount?", "+tagCount+" hashtags":"")+(n>lim?" — over the limit, shorten it":"");
  el.style.color=n>lim?"var(--color-danger)":"";
  const bar=document.getElementById("p-bar");
  bar.style.width=Math.min(100,Math.round(n/lim*100))+"%";
  bar.classList.toggle("over",n>lim);document.getElementById("p-bar-wrap").setAttribute("aria-valuenow",Math.min(100,Math.round(n/lim*100)));
  const ring=document.getElementById("p-ring"),rv=document.getElementById("p-ring-val");
  if(ring&&rv){rv.style.strokeDashoffset=String(50.3*(1-Math.min(1,n/lim)));ring.classList.toggle("over",n>lim);}
  const info=pvInfo(plat),hint=document.getElementById("best-hint");
  if(hint)hint.textContent="Suggested: "+info.bestLabel+" Pakistan time (estimate).";
  try{renderPlatformChips()}catch(e){}
}
async function addUtm(){const el=document.getElementById("p-text");
  /* Cycle 39 (948): www wala, markdown wala aur band qaus wala
     link bhi asal link hai, qaus link ka hisa ho to nahi kat-ta */
  const m=el.value.match(/(?:https?:\/\/|www\.)[^\s<>"']+/i);
  if(!m)return toast("Add a link to the caption first, then apply UTM");
  let rawLink=m[0].replace(/[.,!?;:'"]+$/,"");
  while(rawLink.endsWith(")")&&(rawLink.match(/\)/g)||[]).length>(rawLink.match(/\(/g)||[]).length)rawLink=rawLink.slice(0,-1);
  const source=(await askPrompt("UTM source, e.g. instagram")||"").trim();
  if(!source)return;
  const mediumRaw=await askPrompt("UTM medium, e.g. social");
  if(mediumRaw===null)return; /* Cycle 20 (536): cancel matlab cancel */
  const medium=mediumRaw.trim()||"social";
  const campaignRaw=await askPrompt("UTM campaign, e.g. reel-launch");
  if(campaignRaw===null)return;
  const campaign=campaignRaw.trim();
  const clean=s=>s.toLowerCase().replace(/\s+/g,"-");
  let tagged;
  try{const u=new URL(/^www\./i.test(rawLink)?"https://"+rawLink:rawLink); /* Cycle 39 (948) */
    // Cycle 10 (293): purana UTM dobara nahi lagta, #hash ke baad
    // query nahi ghusti, jumlay ka full stop link mein nahi jata
    u.searchParams.set("utm_source",clean(source));
    u.searchParams.set("utm_medium",clean(medium));
    if(campaign)u.searchParams.set("utm_campaign",clean(campaign));else u.searchParams.delete("utm_campaign"); /* Cycle 20 (536): purana campaign nahi rehta */
    tagged=u.toString();
  }catch(e){return toast("That link is not valid. Fix the link first.");}
  el.value=el.value.replace(rawLink,tagged);
  el.dispatchEvent(new Event("input"));toast("UTM added");}
let previewPlatform=null;
const avatarTextColor=hex=>{const m=/^#([0-9a-f]{6})$/i.exec(String(hex||""));if(!m)return "#fff";
  const n=parseInt(m[1],16),lum=(0.2126*(n>>16&255)+0.7152*(n>>8&255)+0.0722*(n&255))/255;
  return lum>0.6?"#141415":"#fff";};
function loadMediaPreview(btn){const img=document.createElement("img");img.src=btn.dataset.url;
  img.alt="Post photo preview";img.loading="lazy";img.referrerPolicy="no-referrer";
  img.onerror=()=>btn.replaceWith(document.createTextNode("Photo could not load. Check the link."));
  btn.replaceWith(img);}
const pvInfo=plat=>PLATFORM_DEFS.find(p=>p.name===plat)||PLATFORM_DEFS[0];
const pvTags=t=>esc(t).replace(/(^|[^\p{L}\p{N}_\/:.;#])(#(?=[\p{L}\p{N}_]*[\p{L}_])[\p{L}\p{N}_]+)/gu,'$1<span class="pv-tag">$2</span>'); /* Cycle 35 (856): URL/email wala # aur #123 hashtag nahi, lookbehind bhi nahi (purana Safari) */
function pvSpecific(plat,text){
  const first=(text||"").split("\n")[0]||"";
  const map={"YouTube":"<b>Title:</b> type it on YouTube, up to "+YOUTUBE_TITLE_LIMIT+" characters."+(hasVisible(first)?charCount(first)>YOUTUBE_TITLE_LIMIT?" Your first line has "+charCount(first)+", so shorten it if you use it.":" Your first line fits: "+esc(first):"")+"<br>Use a 1280x720 thumbnail.",
    "Pinterest":"<b>Board:</b> choose the board for this pin on Pinterest.<br>A 1000x1500 (2:3) photo works best.",
    "Reddit":"<b>Subreddit:</b> choose the community for this post on Reddit; each community has its own rules.",
    "Instagram":"<b>Photo/Reel:</b> 1080x1350 photo, 1080x1920 reel. Use the first comment for hashtags.",
    "TikTok":"<b>Video:</b> 1080x1920; make the point clear in the first 2 seconds.",
    "LinkedIn Profile":"<b>Tone:</b> professional; put the main point in the first 2 lines, then the details.",
    "X (Twitter)":"<b>Short post:</b> 280 characters, one idea, link at the end.",
    "WhatsApp Business":"<b>Status/Broadcast:</b> 1080x1920 status; broadcasts are sent to each person individually."};
  return map[plat]?'<div class="pv-specific">'+map[plat]+"</div>":"";
}
const MEDIA_SIZES={"Instagram":"1080x1350 photo, 1080x1920 reel","YouTube":"1280x720 thumbnail, video 1920x1080","TikTok":"1080x1920 video","Pinterest":"1000x1500 pin","LinkedIn Profile":"1200x627 photo","Facebook Page":"1200x630 photo","X (Twitter)":"1600x900 photo"};
function renderPreview(){
  const plat=previewPlatform||document.getElementById("p-platform").value;
  const info=pvInfo(plat),lim=info.limit;
  let text=document.getElementById("p-text").value;
  // Cycle 14 (382): preview mein bhi wahi shakl jo publish hogi
  if(plat==="X (Twitter)"&&hasVisible(document.getElementById("p-variant-x").value))text=document.getElementById("p-variant-x").value; /* Cycle 32 (798) */
  if((plat==="LinkedIn Profile"||plat==="LinkedIn Page")&&hasVisible(document.getElementById("p-variant-li").value))text=document.getElementById("p-variant-li").value; /* Cycle 21 (560) */
  const media=document.getElementById("p-media").value.trim();
  const comment=preserveText(document.getElementById("p-comment").value); /* Cycle 32 (798) */
  const date=document.getElementById("p-date").value,time=document.getElementById("p-time").value;
  document.getElementById("pv-who").textContent="Preview on "+plat;
  const mh=document.getElementById("media-hint");
  if(mh)mh.textContent=MEDIA_SIZES[plat]?"Media size for "+plat+": "+MEDIA_SIZES[plat]+".":"";
  const pvSel=document.getElementById("pv-select");if(pvSel&&pvSel.value!==plat)pvSel.value=plat;
  /* Cycle 30 (764): preview sirf limit+280 tak segment karta hai,
     poora 70,000 har key par nahi ghumta */
  const headParts=(()=>{const out=[];if(_segmenter){for(const part of _segmenter.segment(text)){if(out.length>=lim+280)break;out.push(part.segment);}}else out.push(...[...text].slice(0,lim+280));return out;})(); /* Cycle 33 (819) */
  const visible=headParts.slice(0,lim).join(""),cut=headParts.slice(lim,lim+280).join("");
  const textCount=charCount(text);
  const chosenAccount=plat===document.getElementById("p-platform").value
    ? (document.getElementById("p-account").value||info.who) : info.who;
  const initials=chosenAccount.replace(/^@+/,"") /* Cycle 21 (558) */.split(/[\s._-]+/).filter(Boolean).slice(0,2).map(x=>firstGrapheme(x).toUpperCase()) /* Cycle 32 (813) */.join("")||"OS";
  const files=window.OmniMedia&&window.OmniMedia.has()?"<div data-om-preview></div>":"",picFirst=["Instagram","TikTok","YouTube","Pinterest","Snapchat"].includes(plat);
  document.getElementById("pv-body").innerHTML=`<div class="pv-card">
    <div class="pv-profile"><span class="pv-avatar" data-dyn="background:${esc(info.color)};color:${avatarTextColor(info.color)}" aria-hidden="true">${esc(initials)}</span>
      <span><span class="pv-name">${esc(chosenAccount)}</span><br><span class="pv-handle">${esc(plat)}${isConnectedAccount(plat,chosenAccount)?" — connected":""}</span></span>
      <span class="pv-platform plat-name">${platChip(plat)}${esc(plat)}</span></div>
    ${picFirst?files:""}<div class="pv-text">${text?pvTags(visible)+(cut?`<span class="pv-cut" title="This part is over the limit">${pvTags(cut)}${textCount>lim+280?"…":""}</span>`:""):'<span class="placeholder">Write a caption and the preview will build here.</span>'}</div>
    ${picFirst?"":files}${pvSpecific(plat,text)}
    ${media?(/^data:image\//i.test(media)
      ?`<div class="pv-media-box mt3"><img src="${esc(media)}" alt="Post photo preview" class="pv-img"></div>` /* Cycle 15 (405): base64 ka poora text preview mein nahi chapta */
      :/\.(png|jpe?g|gif|webp|avif)(\?|#|$)/i.test(media)&&safeUrl(media).startsWith("https://")
      ?`<div class="pv-media-box mt3"><button type="button" class="ghost" data-url="${esc(safeUrl(media))}" data-act="loadMediaPreview" data-ev="click" data-args='["$this"]'>Load photo preview (from an external server)</button></div>`
      :`<div class="pv-media-box mt3">Photo / video<br>${esc(/^data:/.test(media)?"File attached from your phone, stored only in this browser":media)}</div>`):""}
    ${comment?`<div class="pv-comment"><b>${esc(chosenAccount)}</b> ${pvTags(sliceChars(comment,500))}${charCount(comment)>500?"…":""}</div>`:""}
  </div>`;
  const mediaEl=document.getElementById("pv-media");mediaEl.hidden=true;mediaEl.textContent="";
  document.getElementById("pv-count").innerHTML=textCount.toLocaleString("en")+" / "+lim.toLocaleString("en")+" characters"+
    (textCount>lim?' <span class="pv-over">'+(textCount-lim).toLocaleString("en")+' over; the cut-off part is shown in red</span>':"");
  document.getElementById("pv-when").textContent=date?("Schedule: "+date+(time?" "+clockText(time):"")):"No date set yet";
  document.getElementById("pv-comment").textContent=comment?"First comment is in the preview":"";
  if(window.OmniMedia)window.OmniMedia.onPreview();
}
function fillPlatformSelect(id,all){const el=document.getElementById(id);if(!el)return;const cur=el.value;
  el.innerHTML=(all?'<option value="">All platforms</option>':"")+PLATFORM_DEFS.map(p=>`<option>${esc(p.name)}</option>`).join("");
  if([...el.options].some(o=>o.value===cur))el.value=cur;}
["p-platform","a-platform","in-platform","acc-add-platform"].forEach(id=>fillPlatformSelect(id,false));
["q-platform","a-filter"].forEach(id=>fillPlatformSelect(id,true));
document.getElementById("pv-select").innerHTML=PLATFORM_DEFS.map(p=>`<option>${esc(p.name)}</option>`).join("");
document.getElementById("q-platform").innerHTML='<option value="">All platforms</option>'+PLATFORM_DEFS.map(p=>`<option>${esc(p.name)}</option>`).join("");
let showAllTimes=false;
function renderBestTimes(){
  const el=document.getElementById("best-times");if(!el)return;
  const sorted=PLATFORM_DEFS.slice().sort((a,b)=>(anyConnectedPlatform(b.name)?1:0)-(anyConnectedPlatform(a.name)?1:0));
  const rows=showAllTimes?sorted:sorted.slice(0,7);
  el.innerHTML=rows.map(p=>`<div><span class="plat-name">${platChip(p.name)}${esc(p.name)}${anyConnectedPlatform(p.name)?" — connected":""}</span><b>${esc(p.bestLabel)}</b></div>`).join("")
    +(PLATFORM_DEFS.length>7?`<button type="button" class="more-times" data-act="toggleAllTimes" data-ev="click">${showAllTimes?"Show less":"Show times for the other "+(PLATFORM_DEFS.length-7)+" platforms"}</button>`:"");
}
renderBestTimes();
document.getElementById("pv-select").addEventListener("change",e=>{previewPlatform=e.target.value;renderPreview();});
["p-text","p-media","p-comment","p-date","p-time","p-variant-x","p-variant-li"].forEach(id=>{
  document.getElementById(id).addEventListener("input",renderPreview);
});
document.getElementById("p-platform").addEventListener("change",()=>{previewPlatform=null;renderAccountSelect();renderPreview();});
document.getElementById("p-account").addEventListener("change",e=>{
  try{localStorage.setItem("sm-account-"+document.getElementById("p-platform").value,e.target.value)}catch(err){}
  renderPreview();});
document.getElementById("p-text").addEventListener("input",updateCount);
document.getElementById("p-platform").addEventListener("change",updateCount);
/* ---------- Library: hashtags, captions, hooks, calls to action, prompts ----------
   All in sm-custom: {kind,name,content,use?,folder?}. use tells the kinds of template apart: caption, hook or cta. */
const LIB_TYPES={
  hashtag:{kind:"hashtag",tab:"sets",label:"Hashtag set",many:"hashtag sets",hint:"#reels #videoediting #yourcity"},
  caption:{kind:"template",tab:"captions",label:"Caption",many:"captions",hint:"Paste a caption you want to use again. Put the parts you change each time in [brackets]."},
  hook:{kind:"template",tab:"captions",label:"Hook",many:"hooks",hint:"The first line that makes people stop. Example: 6 minutes of footage, 90 seconds of story."},
  cta:{kind:"template",tab:"captions",label:"Call to action",many:"calls to action",hint:"The last line that asks for something. Example: Send us a message to book your date."},
  prompt:{kind:"prompt",tab:"prompts",label:"AI prompt",many:"AI prompts",hint:"The instruction you give to an AI tool, such as: Write 3 caption options for this reel."},
  note:{kind:"note",tab:"prompts",label:"Note",many:"notes",hint:""},
  media:{kind:"media",tab:"prompts",label:"Media note",many:"media notes",hint:""}};
const libTypeOf=x=>x.kind==="template"?(["hook","cta"].includes(x.use)?x.use:"caption"):x.kind;
const LIB_EXAMPLES={hashtag:TAGSETS,prompt:PROMPTS,template:TEMPLATES};
/* A row is one of the person's own items (its number) or a built-in example ("hashtag:2"). */
function libItem(ref){
  if(typeof ref==="number")return customItems[ref];
  const [kind,n]=String(ref).split(":"),x=(LIB_EXAMPLES[kind]||[])[+n];
  return x&&{kind,name:x[0],content:x[1],...(kind==="template"?{use:/hook/i.test(x[0])?"hook":"caption"}:{})};
}
/* Hashtags one post may have, from the platforms' own rules. Instagram went from 30 to 5 in December 2025. */
const TAG_LIMITS={Instagram:5,Threads:1,YouTube:60};
const tagsIn=t=>[...new Map((String(t||"").match(/#[\p{L}\p{N}\p{M}_\u200C\u200D]+/gu)||[]).map(x=>[normSearch(x),x])).values()];
/* Any typed list becomes clean hashtags: # added, repeats removed, commas and new lines accepted. */
function parseTags(text){
  const seen=new Map(),broken=[];let repeated=0;
  for(const word of String(text||"").split(/[\s,،;؛]+/))for(const part of word.split("#")){
    const w=part.replace(/[.!?:]+$/,"");if(!hasVisible(w))continue;
    if(seen.has(normSearch(w))){repeated++;continue;}
    seen.set(normSearch(w),"#"+w);
    if(/[^\p{L}\p{N}\p{M}_\u200C\u200D]/u.test(w))broken.push("#"+w);
  }
  return{tags:[...seen.values()],repeated,broken};
}
const tagCountText=n=>plural(n,"hashtag","hashtags")+(n>TAG_LIMITS.YouTube?". Instagram allows 5, and above 60 YouTube ignores them all":n>TAG_LIMITS.Instagram?". Instagram allows 5 in one post":"");

/* Adds text to the open draft. What is already written always stays. */
function insertInDraft(text,where,msg){
  openSection("composer");
  const el=document.getElementById("p-text"),before=el.value,had=before.trim();
  const end=before.replace(/\s+$/,""),lastLine=end.split("\n").pop().trim();
  const joinTags=/^#/.test(text)&&/^(#\S+\s*)+$/.test(lastLine);
  const at=!had||where==="start"?0:end.length+(joinTags?1:2);
  el.value=!had?text:where==="start"?text+"\n\n"+before.replace(/^\s+/,""):end+(joinTags?" ":"\n\n")+text;
  el.dispatchEvent(new Event("input",{bubbles:true}));renderPreview();
  const after=el.value,gap=/\[[^\]\n]{2,}\]/.exec(text);
  el.focus();if(gap)el.setSelectionRange(at+gap.index,at+gap.index+gap[0].length);else el.setSelectionRange(at+text.length,at+text.length);
  toast(msg+(gap?". Replace the parts in brackets":""),()=>{
    if(el.value!==after)return setTimeout(()=>toast("You changed the text since, so nothing was taken out"));
    el.value=before;el.dispatchEvent(new Event("input",{bubbles:true}));renderPreview();});
}
function useLibItem(ref){
  const x=libItem(ref);if(!x)return;
  const el=document.getElementById("p-text"),had=el.value.trim();
  if(x.kind!=="hashtag"||!tagsIn(x.content).length){
    if(had&&el.value.includes(x.content.trim())){openSection("composer");el.focus();return toast("This text is already in your draft");}
    const first=libTypeOf(x)==="hook";
    return insertInDraft(x.content.trim(),first?"start":"end",!had?"Added to a new draft":first?"Added as the first line of your draft":"Added to the end of your draft");
  }
  const comment=document.getElementById("p-comment").value,have=new Set(tagsIn(el.value+" "+comment).map(normSearch));
  const all=tagsIn(x.content),add=all.filter(t=>!have.has(normSearch(t)));
  if(!add.length){openSection("composer");el.focus();return toast("These hashtags are already in your draft");}
  const total=have.size+add.length,over=[...new Set([document.getElementById("p-platform").value,...(window.__crossSelection?window.__crossSelection():[])])].filter(p=>TAG_LIMITS[p]&&total>TAG_LIMITS[p])[0];
  insertInDraft(add.join(" "),"end",plural(add.length,"hashtag","hashtags")+" added"+(all.length>add.length?", "+(all.length-add.length)+" already there":"")
    +(over?". This post now has "+total+", and "+over+" allows "+TAG_LIMITS[over]:""));
}
function copyLibItem(ref){const x=libItem(ref);if(x)copyText(x.content,LIB_TYPES[libTypeOf(x)].label+" copied");}

/* The form for a new item and for changes. libEditing is the row number, or -1 for a new one. */
let libEditing=-1,libFormStart="";
/* One name per folder, in the spelling that was saved first. */
const libFolders=()=>[...new Map(customItems.filter(x=>x.folder).reverse().map(x=>[normSearch(x.folder),x.folder])).values()].sort((a,b)=>a.localeCompare(b));
document.body.insertAdjacentHTML("beforeend",`<dialog class="ask lib-dialog" id="lib-item-dialog" aria-labelledby="lib-item-title"><form class="ask-pad" id="lib-item-form" novalidate>
  <h2 class="lib-window-title" id="lib-item-title">New item</h2>
  <label class="flabel" for="custom-kind">What is it?</label><select id="custom-kind">${["hashtag","caption","hook","cta","prompt"].map(t=>`<option value="${t}">${LIB_TYPES[t].label}</option>`).join("")}</select>
  <label class="flabel" for="custom-name">Name</label><input id="custom-name" autocomplete="off" dir="auto" maxlength="200" placeholder="A name you will recognise later">
  <label class="flabel" for="custom-content">Text</label><textarea id="custom-content" rows="6" dir="auto" autocapitalize="off"></textarea>
  <p class="hintline" id="lib-item-info" role="status"></p>
  <label class="flabel" for="custom-folder">Folder (optional)</label><input id="custom-folder" list="lib-folder-list" autocomplete="off" dir="auto" maxlength="60" placeholder="Such as a client or a topic"><datalist id="lib-folder-list"></datalist>
  <p class="hintline over" id="lib-item-error" role="alert" hidden></p>
  <div class="ask-actions"><button type="button" class="ghost" data-act="closeLibForm" data-ev="click">Cancel</button><button type="submit" class="btn">Save</button></div></form></dialog>`);
const libFormNow=()=>["kind","name","content","folder"].map(k=>document.getElementById("custom-"+k).value).join("\n\n");
function paintLibForm(){
  const type=document.getElementById("custom-kind").value,text=document.getElementById("custom-content"),info=document.getElementById("lib-item-info");
  text.placeholder=LIB_TYPES[type]?.hint||"";paintLibNote("lib-item-error","");
  if(type!=="hashtag"){info.textContent=text.value.trim()?charCount(text.value).toLocaleString("en")+" characters":"";info.classList.remove("warn");return;}
  const p=parseTags(text.value),n=p.tags.length;
  info.textContent=!n?"Separate them with spaces, commas or new lines. The # is added for you.":tagCountText(n)+"."
    +(p.repeated?" "+plural(p.repeated,"repeated one","repeated ones")+" will be removed.":"")
    +(p.broken.length?" "+p.broken.slice(0,2).join(" ")+" stops working at the mark inside it, so use letters and numbers only.":"");
  info.classList.toggle("warn",n>TAG_LIMITS.Instagram||p.broken.length>0);
}
function openLibForm(title,x,type){
  const d=document.getElementById("lib-item-dialog"),kind=document.getElementById("custom-kind");
  kind.querySelector("[data-extra]")?.remove();
  if(![...kind.options].some(o=>o.value===type)){const o=new Option(LIB_TYPES[type].label,type);o.dataset.extra="1";kind.add(o);}
  document.getElementById("lib-item-title").textContent=title;
  kind.value=type;document.getElementById("custom-name").value=x.name||"";document.getElementById("custom-content").value=x.content||"";document.getElementById("custom-folder").value=x.folder||"";
  document.getElementById("lib-folder-list").innerHTML=libFolders().map(f=>`<option value="${esc(f)}"></option>`).join("");
  paintLibForm();libFormStart=libFormNow();
  if(!d.open)d.showModal();
  document.getElementById("custom-name").focus();
}
function newLibItem(type,preset){libEditing=-1;
  const f=libFolders().find(x=>normSearch(x)===libFolder)||"";
  if(type==="caption"&&["hook","cta"].includes(libType)&&!preset)type=libType;
  openLibForm("New "+LIB_TYPES[type].label.replace(/^[A-Z](?=[a-z])/,c=>c.toLowerCase()),{folder:f,...preset},type);}
function editCustomItem(i){const x=customItems[i];if(!x)return;libEditing=i;openLibForm("Edit "+x.name,x,libTypeOf(x));}
/* A built-in example stays as it is. Changing it makes the person's own version. */
function editBuiltinItem(kind,idx){const x=libItem(kind+":"+idx);if(x)newLibItem(libTypeOf(x),{name:x.name,content:x.content});}
async function closeLibForm(){
  if(libFormNow()!==libFormStart&&!(await askConfirm("Close without saving? What you typed here will be lost.",{okLabel:"Close without saving"})))return;
  document.getElementById("lib-item-dialog").close();
}
document.getElementById("lib-item-dialog").addEventListener("cancel",e=>{e.preventDefault();closeLibForm();});
document.getElementById("lib-item-form").addEventListener("input",paintLibForm);
document.getElementById("lib-item-form").addEventListener("submit",e=>{e.preventDefault();addCustomItem();});
function addCustomItem(){
  const v=id=>_clean(document.getElementById("custom-"+id).value),type=v("kind"),kind=LIB_TYPES[type].kind;
  const name=v("name").trim(),typed=sliceChars(v("folder").trim(),40).trim(),folder=libFolders().find(f=>normSearch(f)===normSearch(typed)&&f.toLowerCase()===typed.toLowerCase())||typed,content=kind==="hashtag"?parseTags(v("content")).tags.join(" "):v("content");
  const stop=(id,msg)=>{paintLibNote("lib-item-error",msg,"bad");document.getElementById("custom-"+id).focus();};
  if(!hasVisible(name))return stop("name","Give it a name, so you can find it later.");
  if(charCount(name)>120)return stop("name","Keep the name within 120 characters.");
  if(!hasVisible(content))return stop("content",kind==="hashtag"?"Add at least one hashtag.":"Write or paste the text first.");
  if(charCount(content)>5000)return stop("content","Keep the text within 5,000 characters. It has "+charCount(content).toLocaleString("en")+" now."); /* Cycle 14 (384) */
  if(customItems.some((x,j)=>j!==libEditing&&x.kind===kind&&normSearch(x.name)===normSearch(name)))return stop("name","You already have one with this name. Choose another name."); /* Cycle 27 (705) */
  if(libEditing<0&&customItems.length>=5000)return stop("name","You have 5,000 saved items, which is the limit. Delete some old ones first."); /* Cycle 34 (853) */
  const before=customItems.slice(),isNew=libEditing<0,at=isNew?customItems.length:libEditing;
  customItems[at]={kind,name,content,...(kind==="template"?{use:type}:{}),...(folder?{folder}:{})};
  if(!store.set("sm-custom",customItems)){customItems=before;return;}
  document.getElementById("lib-item-dialog").close();
  if(libFolder&&libFolder!==normSearch(folder))libFolder="";if(libType&&libType!==type)libType="";
  libTab=LIB_TYPES[type].tab;renderLibrary();libFocus(at);
  toast(LIB_TYPES[type].label+(isNew?" saved":" updated"));
}
function libFocus(i){const c=document.querySelector('#s-library [data-lib="'+i+'"]');if(!c)return;
  c.querySelector("button")?.focus({preventScroll:true});c.scrollIntoView({block:"nearest"});}
function delCustomItem(i){const removed=customItems[i];if(!removed)return;
  const before=customItems.slice();customItems.splice(i,1);
  if(!store.set("sm-custom",customItems)){customItems=before;return;}
  if(libFolder&&!libFolders().some(f=>normSearch(f)===libFolder))libFolder="";
  renderLibrary();document.querySelector('[data-libgroup="'+LIB_TYPES[libTypeOf(removed)].tab+'"] .lib-new')?.focus({preventScroll:true});
  toast(LIB_TYPES[libTypeOf(removed)].label+" deleted",()=>{const now=customItems.slice();customItems.splice(Math.min(i,customItems.length),0,removed);
    if(store.set("sm-custom",customItems)){renderLibrary();libFocus(i);}else customItems=now;});}

/* The head of each list: its title, what it is for, and the button that adds to it. */
[["tags","Hashtag sets",'<button type="button" class="btn lib-new" data-act="newLibItem" data-ev="click" data-args=\'["hashtag"]\'>New hashtag set</button>',
   '<p class="sub mb3 lib-tool">One post can have 5 hashtags on Instagram (it was 30 until December 2025), 1 topic on Threads and 60 on YouTube. Elsewhere they only count as text.</p>'],
 ["lib-captions","Captions, hooks and calls to action",'<button type="button" class="ghost" data-act="pickPostedPost" data-ev="click">Save from a post</button><button type="button" class="btn lib-new" data-act="newLibItem" data-ev="click" data-args=\'["caption"]\'>New</button>',
   '<p class="sub mb3 lib-tool">Texts you use again. A hook is the first line, a call to action is the last.</p><div class="chips lib-tool lib-types" id="lib-types" role="group" aria-label="What to show"></div>'],
 ["prompts","AI prompts",'<button type="button" class="btn lib-new" data-act="newLibItem" data-ev="click" data-args=\'["prompt"]\'>New prompt</button>',
   '<p class="sub mb3 lib-tool">Instructions you copy into an AI tool.</p>']]
  .forEach(([id,title,buttons,more])=>document.getElementById(id).insertAdjacentHTML("beforebegin",`<div class="lib-head"><h2 class="sectitle">${title}</h2><div class="lib-acts lib-tool">${buttons}</div></div>${more}`));
function libCard(x,ref){
  const own=typeof ref==="number",arg=JSON.stringify([ref]),type=libTypeOf(x),label=x.kind==="hashtag"||x.kind==="prompt"?"":LIB_TYPES[type].label,n=x.kind==="hashtag"?tagsIn(x.content).length:-1;
  const btn=(act,text,cls)=>`<button type="button" class="${cls}" data-act="${act}" data-ev="click" data-args='${arg}' aria-label="${esc(text+": "+x.name)}">${text}</button>`;
  const use=btn("useLibItem","Use in a post","ghost"),copy=btn("copyLibItem","Copy",x.kind==="prompt"?"ghost":"ghost v-quiet"),prompt=x.kind==="prompt";
  return `<div class="item lib-card" data-lib="${ref}"><div class="lib-card-head"><div class="title" dir="auto">${esc(x.name)}</div>
    <div class="acts">${kebabMenu("More actions for "+x.name,own?[["Edit","editCustomItem",arg],[prompt?"Use in a post":"Copy",prompt?"useLibItem":"copyLibItem",arg],["Delete","delCustomItem",arg,true]]
      :[["Change it and save as mine","editBuiltinItem",JSON.stringify([x.kind,+String(ref).split(":")[1]])],[prompt?"Use in a post":"Copy",prompt?"useLibItem":"copyLibItem",arg]])}</div></div>
    ${label||x.folder?`<div class="lib-badges">${label?`<span class="mod-badge">${label}</span>`:""}${x.folder?`<span class="mod-badge accent" dir="auto">${esc(x.folder)}</span>`:""}</div>`:""}
    <div class="lib-text" dir="auto">${esc(charCount(x.content)>700?sliceChars(x.content,700)+"…":x.content)}</div>
    <div class="lib-card-foot">${n>=0?`<span class="lib-count${n>TAG_LIMITS.Instagram?" warn":""}">${n?tagCountText(n):"No hashtags in this text. Edit it to change what it is."}</span>`:""}
    <div class="lib-acts">${prompt?copy:use}${own?btn("editCustomItem","Edit","ghost v-quiet"):prompt?"":copy}</div></div></div>`;
}
function renderLibList(id,types,empty){
  const box=document.getElementById(id);if(!box)return 0;
  const q=libQuery(),hit=x=>types.includes(libTypeOf(x))&&(q?searchFold([x.name,x.content,x.folder,LIB_TYPES[libTypeOf(x)].label].join(" ")).includes(q)
    :(!libFolder||normSearch(x.folder||"")===libFolder)&&(!libType||x.kind!=="template"||libTypeOf(x)===libType));
  const own=customItems.map((x,i)=>[x,i]).filter(([x])=>hit(x));
  const ready=(LIB_EXAMPLES[LIB_TYPES[types[0]].kind]||[]).map((_,n)=>{const ref=LIB_TYPES[types[0]].kind+":"+n;return[libItem(ref),ref];}).filter(([x])=>hit(x));
  box.innerHTML=(own.length?own.slice(0,200).map(([x,i])=>libCard(x,i)).join(""):q?"":`<div class="empty">${libFolder?"<b>Nothing of this kind in this folder.</b> Choose All folders to see the rest.":empty}</div>`)
    +(own.length>200?`<div class="empty">Showing the first 200 of ${own.length}. Use the search to find the others.</div>`:"") /* Cycle 34 (853) */
    +(ready.length?`<h3 class="lib-sub">Examples to start from</h3>`+ready.map(([x,ref])=>libCard(x,ref)).join(""):"");
  return own.length+ready.length;
}
function renderCustomItems(){
  libHits.sets=renderLibList("tags",["hashtag"],"<b>No hashtag sets of your own yet.</b> Save the hashtags you use most, then add them to any post in one press.");
  libHits.captions=renderLibList("lib-captions",["caption","hook","cta"],libType?"<b>No "+LIB_TYPES[libType].many+" yet.</b> Press New to save the first one.":"<b>No saved captions yet.</b> Save a caption, a hook or a call to action, or take one from a post that worked.");
  libHits.prompts=renderLibList("prompts",["prompt","note","media"],"<b>No prompts of your own yet.</b> Save the instructions you give to AI tools, so you do not have to type them again.");
  const sug=document.getElementById("tag-suggest");
  if(sug)sug.innerHTML=[...customItems.filter(x=>x.kind==="hashtag").slice(0,200) /* Cycle 34 (853) */.map(x=>[x.name,x.content]),...TAGSETS]
    .map(([n,t])=>`<button type="button" class="chipbtn" data-act="addTagSet" data-ev="click" data-args='["$this"]' data-t="${esc(t)}">${esc(n)}</button>`).join("");
  renderTemplates();
}
/* The template list inside Write a post: the person's own first, then the examples. */
function renderTemplates(){
  const box=document.getElementById("templates");if(!box)return;
  box.innerHTML=[...customItems.filter(x=>x.kind==="template").slice(0,100).map(x=>[x.name,x.content]),...TEMPLATES].map(([n,t])=>
   `<button type="button" class="item clickrow" data-act="useTemplate" data-ev="click" data-args='["$this"]' data-t="${esc(t)}">
  <div class="main"><div class="title" dir="auto">${esc(n)}</div><div class="desc" dir="auto">${esc(t)}</div></div></button>`).join("");
}

/* Save a post that worked, or the open draft, as a caption to use again. */
let libPosts=[];
function pickPostedPost(){
  const draft=document.getElementById("p-text").value;
  libPosts=posts.filter(p=>p.status==="posted").sort((a,b)=>String(b.date||"").localeCompare(String(a.date||""))).slice(0,60)
    .map(p=>({text:effectiveVariant(p),meta:p.platform+(p.date?", "+p.date:"")}));
  if(draft.trim())libPosts.unshift({text:draft,meta:"The draft you are writing now"});
  libWindow("Save a post as a caption",libPosts.length?`<p class="sub">Choose a post that worked. You can change the text before you save it.</p><ul class="lib-pick">${libPosts.map((p,i)=>
      `<li><div><b dir="auto">${esc(sliceChars(p.text.trim(),160))}</b><span>${esc(p.meta)}</span></div><button type="button" class="ghost" data-act="savePostedPost" data-ev="click" data-args='[${i}]' aria-label="Choose post ${i+1}">Choose</button></li>`).join("")}</ul>`
    :'<p class="sub">You have no posted posts yet. When a post is out, mark it as posted in the Queue. It then shows up here.</p><div class="row mb4"><button type="button" class="btn" data-act="closeAndOpen" data-ev="click" data-args=\'["lib-dialog","queue"]\'>Open the Queue</button></div>');
}
function savePostedPost(i){
  const p=libPosts[i];if(!p)return;closeDialog("lib-dialog");
  const text=p.text.trim();
  const first=text.split("\n")[0].replace(/#\S+/g,"").trim()||"Saved caption",name=charCount(first)>50?sliceChars(first,50).replace(/\s+\S*$/,""):first;
  newLibItem("caption",{name,content:text});
}
async function renameLibFolder(){
  const old=libFolders().find(f=>normSearch(f)===libFolder);if(!old)return;
  const name=await askPrompt("New name for the folder "+old+". Leave it empty to remove the folder; the items in it stay.",old);if(name===null)return;
  const next=sliceChars(_clean(name).trim(),40).trim(),before=customItems.slice();
  customItems=customItems.map(x=>{if(normSearch(x.folder||"")!==normSearch(old))return x;const {folder,...rest}=x;return next?{...rest,folder:next}:rest;});
  if(!store.set("sm-custom",customItems)){customItems=before;return;}
  libFolder=normSearch(next);renderLibrary();
  toast(next?"Folder renamed":"Folder removed. Its items are still here",()=>{customItems=before;if(store.set("sm-custom",customItems)){libFolder=normSearch(old);renderLibrary();}});
}
function addMediaLink(){
  const name=document.getElementById("media-name").value.trim();
  const url=safeUrl(document.getElementById("media-url").value.trim());
  if(!name||!url)return toast("Enter a name and a valid https link");
  if(hasBadChars(name))return toast("The name contains hidden control characters. Enter plain text."); /* Cycle 36 (878) */
  if(charCount(name)>113||charCount(url)>500) /* Cycle 18 (490) */return toast("Keep the name within 113 characters and the link within 500"); /* Cycle 14 (384) */
  const normMedia=u=>{try{const x=new URL(safeUrl(u));return x.protocol+"//"+x.host+x.pathname.replace(/\/$/,"")+x.search+x.hash;}catch(e){return safeUrl(u);}}; /* Cycle 37 (909): bio jaisa duplicate hisaab, path ke harf asal hain */
  if(mediaLinks.some(x=>normMedia(x.url)===normMedia(url)))return toast("This link is already saved");
  if(mediaLinks.some(x=>normSearch(x.name)===normSearch(name))) /* Cycle 27 (705) */return toast("A media link with this name already exists. Choose another name.");
  if(mediaLinks.length>=5000)return toast("Media links are at the 5,000 limit. Delete some older links first."); /* Cycle 34 (853) */
  mediaLinks.push({name:name,url:url});
  if(!store.set("sm-media",mediaLinks)){mediaLinks.pop();return;}
  document.getElementById("media-name").value="";document.getElementById("media-url").value="";
  renderLibrary();toast("Media link saved");}
function delMediaLink(i){const removed=mediaLinks[i];if(!removed)return;
  mediaLinks.splice(i,1);
  if(!store.set("sm-media",mediaLinks)){mediaLinks.splice(i,0,removed);return;}
  renderLibrary();toast("Media link deleted",()=>{mediaLinks.splice(Math.min(i,mediaLinks.length),0,removed);
    if(store.set("sm-media",mediaLinks))renderLibrary();});}
function renderMediaLinks(q=libQuery()){
  const el=document.getElementById("media-list");if(!el)return;
  q=searchFold(String(q||"").trim());
  const fileHits=window.OmniMedia?window.OmniMedia.renderLibrary(q):0;
  const normMedia2=u=>{try{const x=new URL(safeUrl(u));return x.protocol+"//"+x.host+x.pathname.replace(/\/$/,"")+x.search+x.hash;}catch(e){return safeUrl(u);}}; /* Cycle 37 (909) */
  const fromPosts=[...new Map(posts.map(p=>safeUrl(p.media)).filter(Boolean).map(u=>[normMedia2(u),u])).values()]
    .filter(u=>!mediaLinks.some(x=>normMedia2(x.url)===normMedia2(u))).map(u=>({name:"Used in a post",url:u,post:true}));
  const all=[...mediaLinks.map((x,i)=>({...x,i:i})),...fromPosts];
  const matches=[];
  for(const x of all){
    const name=searchFold(x.name||""),url=searchFold(x.url||"");
    if(q&&!name.includes(q)&&!url.includes(q))continue;
    matches.push(x);
  }
  const rows=matches.slice(0,200);
  /* Cycle 34 (853): pehle 200 media link, kul ginati neeche hai */
  el.innerHTML=(rows.length?rows.map(x=>`<div class="item">${bioMark(x.url)}<div class="main"><div class="title">${esc(x.name)}</div>
    <div class="desc"><a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">${esc(x.url)}</a></div></div>
    <div class="acts"><button type="button" class="ghost" data-act="useMediaInComposer" data-ev="click" data-args='["${escArg(x.url)}"]'>Use in composer</button>
    ${kebabMenu("More actions for "+x.name,[["Copy link","copyText","[\""+escArg(x.url)+"\",\"Media link copied\"]"]].concat(x.post?[]:[["Delete","delMediaLink","["+x.i+"]",true]]))}</div></div>`).join("")
    :(q?'<div class="empty"><b>No media links match that search.</b></div>':'<div class="empty"><b>No media links saved yet.</b> Add a photo or video link above and attach it from the composer.</div>'))
    +(matches.length>200?'<div class="empty">Showing the first 200 media links of '+matches.length+' matching total.</div>':"");
  return matches.length+fileHits;
}
async function useMediaInComposer(url){
  const el=document.getElementById("p-media");
  if(el.value.trim()&&el.value.trim()!==url
    &&!(await askConfirm("This post already has a link. Replace it with this one?")))return;
  el.value=url;
  openSection("composer");renderPreview();saveComposerDraft();
  toast("Media link added to the composer");
}
const csvCell=v=>{let t=String(v??"");if(/^[\s']*[=+\-@|＝＋－＠]/.test(t)||/^'*[\t\r]/.test(t))t="'"+t; /* Cycle 36 (893): | se shuru value bhi spreadsheet formula nahi banti */ /* Cycle 32 (815) */ /* Cycle 17 (457) */
  return /[",\n\r]/.test(t)?'"'+t.replace(/"/g,'""')+'"':t;};
/* Takes off the ' that csvCell put before a cell that looks like a formula. The two patterns belong together: every export must come back unchanged. */
const csvUnguard=v=>/^'[\s']*[=+\-@|＝＋－＠]/.test(v)||/^'+[\t\r]/.test(v)?v.slice(1):v; /* Cycle 26 (683) + Cycle 34 (854) + Cycle 36 (893) */
function downloadText(name,text,type,plain){
  const a=document.createElement("a");
  a.href=URL.createObjectURL(new Blob([(plain?"":"\uFEFF")+text],{type:type||"text/csv;charset=utf-8"})); /* Cycle 35 (867) */
  a.download=name;document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),4000);}
const downloadCSV=(name,rows)=>downloadText(name,rows.map(r=>r.map(csvCell).join(",")).join("\n")+"\n"); /* Cycle 24 (646) */
const CSV_HEAD={posts:["date","time","platform","account","status","text","comment","media","recycle","post_type","timezone","variants","result_reach","result_saves","result_clicks","comment_to_dm"],
  outreach:["brand","from_account","date","status","website_issue","note","reply","next_action","status_date","status_dates",
    "person","email","phone","profile_link","website_link","outcome","contact_again_on","first_dm","follow_up_1","follow_up_2"]};
function exportCSV(kind){
  if(kind==="posts"){
    if(!posts.length)return toast("There are no posts to export yet");
    /* Cycle 15 (411): qism, timezone, variant aur result bhi CSV
       mein jatay hain, wapis import par post adhoori nahi banti.
       Phone wali photo CSV mein nahi jati (base64 se file phoolti hai). */
    downloadCSV("omnisocial-posts-"+karachiDate()+".csv",[CSV_HEAD.posts,
      ...posts.map(p=>[p.date,p.time,p.platform,p.account,p.status,p.text,p.comment,/^data:/.test(p.media||"")?"":p.media,p.recycle,p.post_type||"post",p.timezone||"Asia/Karachi",JSON.stringify(p.variants||{}),p.result_reach||0,p.result_saves||0,p.result_clicks||0,p.dm?JSON.stringify(p.dm):""])]);
    /* Cycle 30 (768): jo CSV mein nahi gaya, wo saaf kaha jata hai */
    const teamN=posts.filter(p=>p.workspace_id).length;
    const photoN=posts.filter(p=>/^data:/.test(p.media||"")||(Array.isArray(p.files)&&p.files.length)).length;
    toast(plural(posts.length,"post","posts")+" exported to CSV"
      +(teamN?". "+plural(teamN,"team post","team posts")+" will become personal on re-import":"")
      +(photoN?". Uploaded photos and videos of "+plural(photoN,"post","posts")+" are not in the CSV, only in a backup":""));
  }else{
    if(!outreach.length)return toast("There are no brands to export yet");
    /* Cycle 29 (744): status ki tareekhein bhi jatay hain */
    downloadCSV("omnisocial-brands-"+karachiDate()+".csv",[CSV_HEAD.outreach,
      ...outreach.map(o=>[o.brand,o.from,o.date,o.status,o.website_issue||"",o.note||"",o.reply||"",o.next_action||"",o.statusDate||"",JSON.stringify(o.statusDates||{}),
        o.person||"",o.email||"",o.phone||"",o.profile_url||"",o.website||"",o.outcome||"",o.revisit||"",o.messages?.sent||"",o.messages?.followup||"",o.messages?.followup2||""])]);
    toast(plural(outreach.length,"brand","brands")+" exported to CSV");
  }
}
/* A small file that imports without errors: it shows commas, quotes, a second line and Urdu. */
function exampleCSV(kind){
  const next=addDaysISO(karachiDate(),1),today=karachiDate();
  downloadCSV("example-"+(kind==="posts"?"posts":"brands")+".csv",kind==="posts"?[["date","time","platform","account","status","text","comment","media","post_type"],
    [next,"18:30","Instagram","","draft","Three cuts, one story. Which one is \"the\" opening shot?","#reels #videoediting","","reel"],
    [next,"10:00","LinkedIn Profile","","draft","First line of the post.\nSecond line, after a line break.","","https://example.com/cover.jpg","post"],
    ["","","Facebook Page","","draft","آج کی نئی ویڈیو دیکھیں، اور اپنی رائے بتائیں۔","","","post"]]
   :[["brand","from_account","date","status","website_issue","note","reply","next_action"],
    ["Green Leaf Cafe","",today,"sent","Slow home page, no menu","Asked for a \"quick look\"","","Follow up on Friday"],
    ["نور بیکری","",today,"sent","","","","Send two sample reels"]]);
  toast("Example file saved to your downloads");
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
  const rows=[];let row=[],cell="",quoted=false,afterQuote=false,line=1;row.line=1; /* the line of the file where the row starts */
  for(let i=0;i<text.length;i++){const c=text[i];if(c==="\n")line++;
    if(quoted){if(c==='"'){if(text[i+1]==='"'){cell+='"';i++;}else{quoted=false;afterQuote=true;}}else cell+=c;}
    /* Cycle 37 (911): cell se pehle walay space ke baad quote bhi
       quoted cell hai, caption comma par nahi toot-ta */
    else if(c==='"'&&cell.trim()===""){cell="";quoted=true;}
    else if(afterQuote&&(c===" "||c==="\t")){/* band quote ke baad walay space caption nahi hain */}
    else if(c===delim){row.push(cell);cell="";afterQuote=false;}
    else if(c==="\n"){row.push(cell);rows.push(row);row=[];row.line=line;cell="";afterQuote=false;}
    /* Cycle 38 (930): "abc"x ya "abc" "def" kharab CSV hai,
       chup chaap abc x nahi banta, poora import rukta hai */
    else if(afterQuote)return null;
    else{cell+=c;afterQuote=false;}} /* Cycle 16 (436): beech wala quote caption ka hisa hai */
  if(quoted)return null; /* Cycle 37 (911): band na hua quote poori file kharab hai, aadha import nahi */
  if(cell||row.length){row.push(cell);rows.push(row);}
  return rows.filter(r=>r.some(c=>String(c).trim()));
}
/* CSV import in two steps: read the file and show what will happen, then add only what the person confirms.
   csvPlan = {kind,file,head,unused,lines:[{line,cells,label,item?,why?,note?}]}, csvDone = {kind,ids,skipped}. */
let csvPlan=null,csvDone=null,csvError="";
const CSV_ALIASES={caption:"text",post_text:"text",content:"text",message:"text",platform_name:"platform",channel:"platform",network:"platform",account_handle:"account",account_name:"account",handle:"account",username:"account",first_comment:"comment",media_link:"media",media_url:"media",image_url:"media",video_url:"media",image:"media",photo_url:"media",posttype:"post_type",type:"post_type",time_zone:"timezone",tz:"timezone",from:"from_account",sender_account:"from_account",website:"website_issue",issue:"website_issue",next:"next_action",reach:"result_reach",saves:"result_saves",clicks:"result_clicks",scheduled_date:"date",schedule_date:"date",publish_date:"date",post_date:"date",scheduled_time:"time",publish_time:"time",brand_name:"brand",company:"brand",dm_date:"date",sent_date:"date",caption_text:"text",post_caption:"text",social_platform:"platform",social_network:"platform",account_username:"account",profile_handle:"account",brand_handle:"brand",scheduled_at:"date",publish_at:"date"}; /* Cycle 40 (970) */ /* Cycle 39 (952): doosray tools walay header bhi chaltay hain */
const csvShort=v=>'"'+(charCount(v)>40?sliceChars(v,40)+"…":v)+'"';
const csvPostKey=p=>[p.platform,p.text,p.date||"",p.time||"",String(p.account||"").trim().replace(/^@+/,"").normalize("NFC").toLowerCase()].join("\n");
/* One post line. Returns {item,note} when it can be added, or {why} in plain words. */
function readPostLine(get,getRaw,seen,line){
  const notes=[],plain=n=>{const v=getRaw(n);if(!hasBadChars(v))return v;notes.push("Hidden marks were removed from the "+(n==="text"?"text":"first comment"));return _clean(v);};
  const text=plain("text"),comment=plain("comment"),plat=resolvePlatform(get("platform")); /* Cycle 29 (745) */
  if(!hasVisible(text))return{why:"The text is empty."};
  if(!get("platform"))return{why:"The platform is missing. Write one, such as Instagram."};
  if(!plat)return{why:csvShort(get("platform"))+" is not a platform in OmniSocial. Example: Instagram."};
  if(comment.trim()&&!hasVisible(comment))return{why:"The first comment has no readable text."};
  const rawDate=get("date"),date=rawDate?(normDate39(rawDate)||normDate39(rawDate.split(/[ T]/)[0])):""; /* Cycle 39 (937) + Cycle 40 (970): scheduled_at */
  if(rawDate&&!date)return{why:csvShort(rawDate)+" is not a date. Write it like 2026-12-25."};
  const rawTime=get("time")||(rawDate.split(/[ T]/)[1]||""),time=rawTime?normTime(rawTime):""; /* Cycle 38 (922) + Cycle 40 (970) */
  if(get("time")&&!time)return{why:csvShort(get("time"))+" is not a time. Write it like 18:30."};
  const handle=normHandle40(get("account")); /* Cycle 40 (957) */
  if(get("account")&&(invisibleHandle(get("account"))||charCount(handle)>120||linkLikeAccount(handle)||badHandleShape(handle)||/^@+$/.test(handle)))return{why:"The account "+csvShort(get("account"))+" cannot be used. Write a name, such as @yourname."}; /* Cycle 20 (535) + Cycle 26 (672) + Cycle 28 (724) */
  const account=handle||defaultAccountFor(plat);
  const key=csvPostKey({platform:plat,text,date,time,account}); /* Cycle 30 (756) */
  if(seen.has(key))return{why:seen.get(key)?"This is the same post as line "+seen.get(key)+".":"You already have this post."};
  const media=safeUrl(get("media"));
  if(get("media")&&(!media||media.length>500))return{why:"The photo or video link is not a complete web address."}; /* Cycle 22 (573) + Cycle 28 (725) */
  const status=get("status")?normEnum38(get("status"),Object.keys(STATUS_LABEL),""):"draft"; /* Cycle 38 (928) */
  if(!status)return{why:csvShort(get("status"))+" is not a status. Use draft, review, ready or posted."};
  if(get("recycle")&&!/^(0|7|14|30)(\s*days?)?$|^every\s+(7|14|30)\s+days?$|^(none|off|never|no|weekly|fortnightly|monthly|every week|1 week|2 weeks|every month|1 month)$/i.test(get("recycle")))return{why:"Repeat can be 0, 7, 14 or 30 days."}; /* Cycle 40 (965) */
  const type=get("post_type")?normEnum38(get("post_type"),["post","reel","story","carousel","video","text"],""):"post";
  if(!type)return{why:csvShort(get("post_type"))+" is not a post type. Use post, reel, story, carousel, video or text."}; /* Cycle 38 (928) */
  const zone=get("timezone")?normTz38(get("timezone")):"Asia/Karachi";
  if(get("timezone")&&!["asia/karachi","asia/dubai","europe/london","america/new_york","america/los_angeles","utc","pkt","karachi","dubai","london","nyc","new_york","los_angeles","la","gmt","utc+5","utc+05:00","gmt+5","pakistan_time","utc+4","utc+04:00","utc+0"].includes(get("timezone").toLowerCase().replace(/\s*\/\s*/g,"/").replace(/[\s-]+/g,"_")))return{why:csvShort(get("timezone"))+" is not a time zone OmniSocial has. Use Asia/Karachi, Asia/Dubai, Europe/London, America/New_York, America/Los_Angeles or UTC."}; /* Cycle 38 (920/928) */
  let variants={};
  if(get("variants")){
    let raw=null;try{raw=JSON.parse(get("variants"));}catch(e){}
    if(raw&&typeof raw==="object"&&!Array.isArray(raw)){
      for(const [k,v] of Object.entries(raw)){const name=resolvePlatform(k); /* Cycle 38 (921) */
        if(!name||Object.hasOwn(variants,name)||!Object.hasOwn(LIMITS,name)||typeof v!=="string"||hasBadChars(v)||charCount(v)>LIMITS[name]||(v.trim()&&!hasVisible(v))){variants=null;break;} /* Cycle 31 (777) */
        variants[name]=v;}
    }else variants=null;
    if(!variants)return{why:"The variants cell is damaged. Leave it empty, or copy it again from an exported file."};
  }
  let dm=null;if(get("comment_to_dm")){dm=OmniPostParts.cleanDm(get("comment_to_dm"));if(!dm)return{why:"The comment_to_dm cell is damaged. Leave it empty, or copy it again from an exported file."};}
  const num=n=>{const v=get(n)?_num(get(n)):0;return Number.isInteger(v)&&v>=0&&v<=1000000000000?v:-1;}; /* Cycle 39 (946): 1,000 / 12.5k */
  const results={result_reach:num("result_reach"),result_saves:num("result_saves"),result_clicks:num("result_clicks")};
  if(Object.values(results).some(v=>v<0))return{why:"Reach, saves and clicks must be whole numbers."};
  if(status==="posted"&&date&&(date>todayInTz(zone)||(time&&postDueMs({date,time,timezone:zone})>Date.now())))return{why:"It is marked as posted, but the date is in the future. Use ready, or correct the date."}; /* Cycle 38 (928) */
  /* Cycle 23 (623): draft/review lambi ho sakti hai; ready/posted par asal shakl limit mein ho */
  const own=variants[plat]||(plat==="LinkedIn Page"?variants["LinkedIn Profile"]:"")||"",shown=own.trim()?own:text,limit=LIMITS[plat]||70000;
  if(charCount(text)>70000||charCount(comment)>5000)return{why:charCount(comment)>5000?"The first comment is longer than 5,000 characters.":"The text is longer than 70,000 characters."};
  if(["ready","posted"].includes(status)&&charCount(shown)>limit)return{why:"The text has "+charCount(shown).toLocaleString("en")+" characters and "+plat+" allows "+limit.toLocaleString("en")+". Shorten it, or set the status to draft."};
  if(["ready","posted"].includes(status)&&charCount(comment)>Math.min(5000,limit))return{why:"The first comment is too long for "+plat+"."};
  if(status==="ready"&&!date)notes.push("No date, so it comes in as a draft");
  if(!handle)notes.push("No account given, so "+account+" is used");
  seen.set(key,line); /* Cycle 24 (650) */
  return{note:notes.join(". "),item:{platform:plat,account,date,time,status:status==="ready"&&!date?"draft":status,text,comment,media,recycle:normRecycle39(get("recycle")),post_type:type,timezone:zone,...results,
    workspace_id:null,workspace_name:"",server_id:null,history:[{at:karachiDate(),what:"Imported from CSV"}],variants,...(dm?{dm}:{})}}; /* Cycle 15 (411) */
}
/* Brand files from other tools use many column names. A website column with real links is a link, otherwise it is the noticed issue. */
function outreachCsvHead(rows,head){
  const known={profile:"profile_link",profile_url:"profile_link",instagram:"profile_link",instagram_url:"profile_link",instagram_link:"profile_link",website_url:"website_link",web:"website_link",site:"website_link",url:"website_link",
    contact:"person",contact_name:"person",contact_person:"person",person_name:"person",mail:"email",email_address:"email",mobile:"phone",phone_number:"phone",whatsapp:"phone",whatsapp_number:"phone",contact_again:"contact_again_on"};
  const raw=rows[0].map(h=>String(h).trim().toLowerCase().replace(/[\s-]+/g,"_"));
  raw.forEach((k,i)=>{if(Object.hasOwn(known,k)&&!head.includes(known[k]))head[i]=known[k];
    else if(k==="website"&&!head.includes("website_link")&&rows.slice(1,60).some(r=>/^\S+\.\S+$/.test(String(r[i]||"").trim())&&safeUrl(r[i])))head[i]="website_link";});
  if(!head.includes("brand"))for(const k of ["handle","username","account","name"]){const i=raw.indexOf(k);if(i>=0){head[i]="brand";break;}}
}
/* One brand line, same idea. */
function readBrandLine(get,getRaw,seen,line){
  const notes=[],plain=n=>{const v=getRaw(n);if(!hasBadChars(v))return v;notes.push("Hidden marks were removed");return _clean(v);};
  const brand=normBrand(get("brand")),from=get("from_account"),today=karachiDate();
  if(!brand)return{why:"The brand name is empty."};
  if(charCount(brand)>120||(brand.startsWith("@")&&badHandleShape(brand)))return{why:"The brand name "+csvShort(brand)+" cannot be used. Write a name of up to 120 characters."};
  if(seen.has(normSearch(brand)))return{why:seen.get(normSearch(brand))?"This is the same brand as line "+seen.get(normSearch(brand))+".":"You already have this brand."}; /* Cycle 27 (705) */
  const date=get("date")?normDate39(get("date")):today;
  if(!date)return{why:csvShort(get("date"))+" is not a date. Write it like 2026-12-25."};
  if(date>today)return{why:"The date is in the future. Use the day you wrote to the brand."}; /* Cycle 14 (389) */
  const todo=/^(todo|to send|dm to send|not sent|new)$/i.test(get("status"))||(!get("status")&&!get("date")); /* no first message yet */
  const status=todo?"todo":get("status")?normEnum38(get("status"),OUT_ORDER,""):"sent"; /* Cycle 38 (928) */
  if(!status)return{why:csvShort(get("status"))+" is not a status. Use todo, sent, followup, followup2, replied or closed."};
  if(from&&(charCount(from)>60||linkLikeAccount(from)||badHandleShape(from)||/^@+$/.test(from)||invisibleHandle(from)))return{why:"The account "+csvShort(from)+" cannot be used. Write a name, such as @yourname."};
  const more={website_issue:plain("website_issue"),note:plain("note"),reply:plain("reply"),next_action:plain("next_action")};
  const long=Object.entries({website_issue:1000,note:1000,reply:1000,next_action:500}).find(([k,n])=>charCount(more[k])>n); /* Cycle 22 (579) */
  if(long)return{why:"The cell "+long[0]+" is longer than "+long[1].toLocaleString("en")+" characters."};
  /* Cycle 29 (744): status tareekhein wapis atay hain */
  let dates=todo?{}:{sent:date};
  if(!todo&&get("status_dates")){
    let raw=null;dates={};try{raw=JSON.parse(get("status_dates"));}catch(e){}
    if(raw&&typeof raw==="object"&&!Array.isArray(raw)){
      for(const [k,v] of Object.entries(raw)){const key=String(k).trim().toLowerCase().replace(/[\s_-]+/g,""),d=normDate39(v); /* Cycle 39 (937/939) */
        if(!OUT_ORDER.includes(key)||Object.hasOwn(dates,key)||!d||d>today){dates=null;break;}dates[key]=d;}
    }else dates=null;
    if(!dates||(dates.sent&&dates.sent!==date))return{why:"The status_dates cell does not fit the other cells. Leave it empty, or copy it again from an exported file."};
    dates.sent=date;let prev="";
    for(const k of OUT_ORDER)if(dates[k]){if(dates[k]<prev)return{why:"The dates of the steps are not in order."};prev=dates[k];}
  }
  if(!todo&&get("status_date")){const d=normDate39(get("status_date"));
    if(!d||d>today||d<date||(dates[status]&&dates[status]!==d))return{why:"The status_date "+csvShort(get("status_date"))+" does not fit the first date."};
    dates[status]=d;}
  if(!todo&&!dates[status])dates[status]=date;
  Object.assign(more,outExtras({person:get("person"),email:get("email"),phone:get("phone"),profile_url:get("profile_link")||(/\//.test(get("brand"))?get("brand"):""),website:get("website_link"),
    outcome:get("outcome").toLowerCase().replace(/[\s-]+/g,"_").replace(/^not_interested$/,"no"),revisit:get("contact_again_on"),messages:{sent:getRaw("first_dm"),followup:getRaw("follow_up_1"),followup2:getRaw("follow_up_2")}}));
  seen.set(normSearch(brand),line);
  return{note:[...new Set(notes)].join(". "),item:{brand,from:from||"" /* Cycle 31 (776) */,date,status,statusDate:todo?date:dates[status],statusDates:dates,...more}};
}
/* Reads the whole file. Returns {error} or a plan. Nothing is saved here. */
function planCSV(text,kind,file){
  const rows=parseCSV(text),isPosts=kind==="posts";
  if(!rows)return{error:"The quotes in this file do not close properly, so it cannot be read safely. Open it in Excel or Google Sheets, save it as CSV again, then try again."}; /* Cycle 37 (911) + Cycle 38 (930) */
  if(rows.length<2)return{error:"There are no lines under the column names. Download the example to see how the file should look."};
  const head=rows[0].map(h=>{const k=String(h).trim().toLowerCase().replace(/[\s-]+/g,"_");return CSV_ALIASES[k]||k;}); /* Cycle 38 (928) */
  if(!isPosts)outreachCsvHead(rows,head);
  const twice=head.find((h,i)=>h&&head.indexOf(h)!==i); /* Cycle 25 (664) */
  if(twice)return{error:"The column "+csvShort(twice)+" is there twice. Keep one of them and try again."};
  const need=isPosts?["text","platform"]:["brand"],missing=need.filter(n=>!head.includes(n));
  if(missing.length)return{error:(isPosts?head.includes("brand"):head.includes("text")&&head.includes("platform"))?"This looks like a file with "+(isPosts?"brands. Use Import brands":"posts. Use Import posts")+" for it."
    :"The column "+missing.join(" and ")+" is missing. This file has: "+head.filter(Boolean).slice(0,8).join(", ")+". Download the example to see the names."};
  const seen=new Map();
  if(isPosts)posts.forEach(x=>seen.set(csvPostKey(x),0));
  else outreach.forEach(o=>seen.set(normSearch(o.brand),0));
  let room=5000-(isPosts?posts:outreach).length; /* Cycle 31 (777) */
  const lines=rows.slice(1).map(r=>{
    const raw=n=>{const i=head.indexOf(n);return csvUnguard(i>=0?String(r[i]||""):"");},get=n=>{const i=head.indexOf(n);return csvUnguard(i>=0?String(r[i]||"").trim():"");}; /* Cycle 29 (745) */
    const label=isPosts?raw("text"):get("brand");
    const got=r.length>head.length?{why:"This line has more cells than there are column names. A text with a comma needs quotes around it."} /* Cycle 25 (664) */
      :room<=0?{why:"You have 5,000 "+(isPosts?"posts":"brands")+", which is the limit."}:(isPosts?readPostLine:readBrandLine)(get,raw,seen,r.line);
    if(got.item)room--;
    return{line:r.line,cells:r,label:sliceChars(label.trim().replace(/\s+/g," "),140),...got};
  });
  return{kind,file,head:rows[0],lines,unused:rows[0].filter((h,i)=>String(h).trim()&&head[i]!=="problem"&&!CSV_HEAD[kind].includes(head[i]))};
}
async function readCsvFile(file){
  const buf=new Uint8Array(await file.arrayBuffer());
  if(buf[0]===0x50&&buf[1]===0x4B)return{error:"This is an Excel file, not a CSV. In Excel choose Save as, pick CSV UTF-8, then choose the new file here."};
  if((buf[0]===0xFF&&buf[1]===0xFE)||(buf[0]===0xFE&&buf[1]===0xFF))return{text:new TextDecoder(buf[0]===0xFF?"utf-16le":"utf-16be").decode(buf)};
  try{return{text:new TextDecoder("utf-8",{fatal:true}).decode(buf)};}
  catch(e){return{error:"Some letters in this file would come in damaged. In Excel choose Save as and pick CSV UTF-8, then try again. Nothing was added."};}
}
async function importCSV(input,kind){
  const file=input.files[0];input.value="";if(!file)return;
  csvPlan=null;csvDone=null;csvError="";
  if(file.size>10485760)csvError="This file is larger than 10 MB. Split it into smaller files.";
  else{
    let got;try{got=await readCsvFile(file);}catch(e){got={error:"The file could not be opened. Choose it again."};}
    const plan=got.error?got:planCSV(got.text,kind,file.name);
    if(plan.error)csvError=plan.error;else csvPlan=plan;
  }
  renderCsvTools();
  /* Brand outreach has its own Import button. The lines to check are shown in Library, so open them there. */
  if(!document.getElementById("s-library").classList.contains("active")){openSection("library");showLibTab("csv");}
  const box=document.getElementById("csv-review");box.focus({preventScroll:true});box.scrollIntoView({block:"start",behavior:"instant"});
}
function confirmCSV(){
  const plan=csvPlan;if(!plan)return;
  const isPosts=plan.kind==="posts",before=isPosts?posts.slice():outreach.slice(),ids=[];
  /* The list can have changed since the file was checked, also in another tab */
  const key=x=>isPosts?csvPostKey(x):normSearch(x.brand),have=new Set(before.map(key));
  const good=plan.lines.filter(l=>l.item&&!have.has(key(l.item))).slice(0,Math.max(0,5000-before.length));
  good.forEach(l=>{const id=uid();ids.push(id);
    if(isPosts)posts.push({id,order:nextOrder(),...l.item});else outreach.push({id,...l.item});});
  if(!store.set(isPosts?"sm-posts":"sm-outreach",isPosts?posts:outreach)){if(isPosts)posts=before;else outreach=before;return;}
  const done={kind:plan.kind,ids,left:plan.lines.length-good.length,undone:false};csvPlan=null;csvDone=done;
  afterCsvChange(isPosts);document.getElementById("csv-review").focus({preventScroll:true});
  toast(plural(ids.length,isPosts?"post":"brand",isPosts?"posts":"brands")+" added",()=>undoCSV(done));
}
function undoCSV(which){
  const done=which?.ids?which:csvDone;if(!done||done.undone)return;
  const isPosts=done.kind==="posts",gone=new Set(done.ids),before=isPosts?posts:outreach,rest=before.filter(x=>!gone.has(x.id));
  const put=list=>{if(isPosts)posts=list;else outreach=list;return store.set(isPosts?"sm-posts":"sm-outreach",list);};
  if(!put(rest)){if(isPosts)posts=before;else outreach=before;return;}
  done.undone=true;done.count=before.length-rest.length;csvDone=done;afterCsvChange(isPosts);
  document.getElementById("csv-review")?.focus({preventScroll:true});
  toast("Import undone",()=>{const now=isPosts?posts:outreach,back=before.filter(x=>gone.has(x.id)&&!now.some(y=>y.id===x.id));
    if(put([...now,...back])){done.undone=false;csvDone=done;}else if(isPosts)posts=now;else outreach=now;
    afterCsvChange(isPosts);});
}
function afterCsvChange(isPosts){if(isPosts)renderPosts();else renderOutreach();renderDash();renderNavCounts();renderCsvTools();}
function cancelCSV(){csvPlan=null;csvDone=null;csvError="";renderCsvTools();document.querySelector("#csv-tools button")?.focus({preventScroll:true});}
/* The lines that could not be added, with the reason in one more column. Correct them in Excel and import the file again. */
function downloadCsvProblems(){
  const p=csvPlan;if(!p)return;
  const cols=p.head.map((h,i)=>i).filter(i=>String(p.head[i]).trim().toLowerCase()!=="problem"),last=p.head.length-1;
  downloadCSV("lines-to-fix.csv",[[...cols.map(i=>p.head[i]),"problem"],...p.lines.filter(l=>l.why).map(l=>[...cols.map(i=>csvUnguard(String((i===last?l.cells.slice(i).join(","):l.cells[i])??""))),l.why])]);
  toast("Saved to your downloads as lines-to-fix.csv");
}
function renderCsvTools(){
  const box=document.getElementById("csv-tools");if(!box)return;
  const card=(kind,title,text)=>`<div class="lib-csv-card"><h3 class="lib-sub">${title}</h3><p class="hintline">${text}</p><div class="lib-acts">
    <label class="btn importlabel lib-file">Import ${title.toLowerCase()}<input type="file" accept=".csv,text/csv" class="sr-file" aria-label="Import ${title.toLowerCase()} from a CSV file" data-act="importCSV" data-ev="change" data-args='["$this","${kind}"]'></label>
    <button type="button" class="ghost" data-act="exportCSV" data-ev="click" data-args='["${kind}"]'>Export ${title.toLowerCase()}</button>
    <button type="button" class="ghost" data-act="exampleCSV" data-ev="click" data-args='["${kind}"]' aria-label="Download an example file for ${title.toLowerCase()}">Example file</button></div></div>`;
  let review="";
  if(csvError)review=`<div class="lib-review"><h3 class="lib-sub">Nothing was added</h3><p class="lib-problem" role="alert">${esc(csvError)}</p><div class="lib-acts"><button type="button" class="ghost" data-act="cancelCSV" data-ev="click">Close</button></div></div>`;
  else if(csvPlan){
    const good=csvPlan.lines.filter(l=>l.item),bad=csvPlan.lines.filter(l=>l.why),one=csvPlan.kind==="posts"?"post":"brand",many=one+"s";
    const row=l=>`<li><span class="lib-line">Line ${l.line}</span><div><b dir="auto">${l.label?esc(l.label):"No text"}</b>${l.item&&csvPlan.kind==="posts"?`<span>${esc([l.item.platform,l.item.date?l.item.date+(l.item.time?" at "+l.item.time:""):"No date",STATUS_LABEL[l.item.status]].join(", "))}</span>`:""}${l.why?`<span class="lib-problem">${esc(l.why)}</span>`:l.note?`<span>${esc(l.note)}.</span>`:""}</div></li>`;
    review=`<div class="lib-review"><h3 class="lib-sub">Check before you import</h3><p class="hintline" dir="auto">${esc(csvPlan.file)}: ${plural(good.length,one,many)} will be added${bad.length?", "+plural(bad.length,"line has a problem and stays out","lines have a problem and stay out"):". No problems found"}.${csvPlan.unused.length?" Columns that are not used: "+esc(csvPlan.unused.slice(0,8).join(", "))+".":""}</p>
      <div class="lib-acts">${good.length?`<button type="button" class="btn" data-act="confirmCSV" data-ev="click">Add ${plural(good.length,one,many)}</button>`:""}${bad.length?'<button type="button" class="ghost" data-act="downloadCsvProblems" data-ev="click">Download the lines to fix</button>':""}<button type="button" class="ghost" data-act="cancelCSV" data-ev="click">Cancel</button></div>
      ${bad.length?`<h4>Needs a correction (${bad.length})</h4><ul class="lib-lines">${bad.slice(0,100).map(row).join("")}</ul>${bad.length>100?`<p class="hintline">Showing the first 100. The download has all of them.</p>`:""}`:""}
      ${good.length?`<h4>Will be added (${good.length})</h4><ul class="lib-lines">${good.slice(0,50).map(row).join("")}</ul>${good.length>50?`<p class="hintline">Showing the first 50 of ${good.length}.</p>`:""}`:""}</div>`;
  }else if(csvDone){
    const isPosts=csvDone.kind==="posts",one=isPosts?"post":"brand",many=one+"s";
    review=`<div class="lib-review"><h3 class="lib-sub">${csvDone.undone?"Import undone":plural(csvDone.ids.length,one,many)+" added"}</h3><p class="hintline" role="status">${csvDone.undone?plural(csvDone.count,"imported "+one+" was","imported "+many+" were")+" taken out again. Everything else is as before."
      :(csvDone.left?plural(csvDone.left,"line was","lines were")+" left out. ":"")+"Not what you wanted? You can still undo the whole import."}</p><div class="lib-acts">${csvDone.undone?"":`<button type="button" class="btn" data-act="openSection" data-ev="click" data-args='["${isPosts?"queue":"outreach"}"]'>${isPosts?"Open the Queue":"See the brands"}</button><button type="button" class="ghost" data-act="undoCSV" data-ev="click">Undo this import</button>`}<button type="button" class="ghost" data-act="cancelCSV" data-ev="click">Close</button></div></div>`;
  }
  box.innerHTML=`<div class="lib-csv">${card("posts","Posts","Plan many posts in a spreadsheet, or keep a copy of all your posts.")}${card("outreach","Brands","The brands you write to, with status and notes.")}</div>
    <div id="csv-review" tabindex="-1" aria-label="Import result">${review}</div>
    <details class="lib-cols"><summary>Which columns can the file have?</summary><dl>
      <dt>Posts</dt><dd>text and platform are needed. You can add date (2026-12-25), time (18:30), account, status (draft, review, ready or posted), comment, media (a web address), post_type, recycle and timezone.</dd>
      <dt>Brands</dt><dd>brand is needed. You can add from_account, date, status (todo, sent, followup, followup2, replied or closed), person, email, phone, profile_link, website_link, website_issue, note, reply and next_action. A line without a date and status is added with a DM to send.</dd>
      <dt>In Excel</dt><dd>Choose Save as and pick CSV UTF-8, so Urdu and other letters stay correct.</dd></dl></details>`;
}
renderCsvTools();
/* Reminders on this device. They need an open tab: nothing here runs on a server. */
const REMIND_LINE="They show only while OmniSocial is open in this browser.";
function remindersOn(){return "Notification" in window&&Notification.permission==="granted"&&store.get("sm-prefs",null)?.reminders!==false;}
/* sm-prefs.quiet = {on:true,from:"22:00",to:"08:00"}, in the time of this device */
function inQuietHours(){
  const q=store.get("sm-prefs",null)?.quiet;if(!q||!q.on||!validTime(q.from)||!validTime(q.to)||q.from===q.to)return false;
  const d=new Date(),t=String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0");
  return q.from<q.to?t>=q.from&&t<q.to:t>=q.from||t<q.to;
}
function paintNotifyState(){
  const el=document.getElementById("notify-state");if(!el)return;
  el.textContent=!("Notification" in window)?"This browser does not support alerts. The bell still lists everything."
    :Notification.permission==="denied"?"Alerts are blocked. Allow notifications for this site in your browser settings."
    :remindersOn()?"Alerts are on. "+REMIND_LINE:"Alerts are off. "+REMIND_LINE;
}
/* Only ever called from a click: Settings, or the row at the top of the bell. */
async function enableNotifications(){
  if(!("Notification" in window)){paintNotifyState();return toast("This browser does not support alerts");}
  const perm=await Notification.requestPermission();
  if(perm==="granted"){
    const prefs=store.get("sm-prefs",null)||{};
    if(prefs.reminders===false&&!store.set("sm-prefs",{...prefs,reminders:true}))return;
    patchNotifState({on:null});await checkNotifications(); /* what is already waiting is in the bell, it does not all arrive at once */
    showReminder("Alerts are on",REMIND_LINE,"on");
  }
  paintNotifyState();renderNotif();window.OmniSettings?.refresh();
  toast(perm==="granted"?"Alerts are on":perm==="denied"?"Alerts are blocked. Allow notifications for this site in your browser settings.":"Alerts stay off");
}
function showReminder(title,body,id){
  const opt={body,tag:"omni-"+id,icon:"icon-192.png",data:{alert:id}};
  try{const n=new Notification(title,opt);n.onclick=()=>{window.focus();n.close();openNotifById(id);};}
  catch(e){navigator.serviceWorker?.ready.then(r=>r.showNotification(title,opt)).catch(()=>{});} /* Android allows them only through the service worker */
}
/* One reminder per item, once. The list of items already told is shared by every tab, and one tab checks at a time. */
async function checkNotifications(){
  if(!remindersOn())return;
  const run=()=>{
    const st=notifState(),now=Date.now(),first=!st.on,here=!document.hidden&&document.hasFocus();
    const {needs,alerts}=notifItems();
    const due=[...needs,...alerts].filter(n=>n.remind&&n.remind.at<=now&&!n.read&&!(st[n.id]&&st[n.id].told));
    /* A message that arrives while you are looking at the page shows in the bell only */
    const seen=due.filter(n=>first||here&&(n.kind==="messages"||n.kind==="comments"));
    const tell=first||inQuietHours()?[]:due.filter(n=>!seen.includes(n)).slice(0,4);
    if(!first&&!seen.length&&!tell.length)return;
    const patch={on:{}};[...seen,...tell].forEach(n=>{patch[n.id]={told:1};});
    if(patchNotifState(patch,true))tell.forEach(n=>showReminder(n.remind.title,n.remind.body,n.id));
  };
  try{if(navigator.locks)await navigator.locks.request("sm-reminders",run);else run();}catch(e){}
}
/* One search over every tab. While it is on, each tab with a match shows its results and the forms step aside. */
function renderLibrary(){
  const sec=document.getElementById("s-library"),q=libQuery(); /* Cycle 26 (682) */
  renderBio();renderCustomItems();
  const files=renderMediaLinks(q);
  libHits.media=typeof files==="number"?files:document.querySelectorAll("#media-list .item").length;
  sec.classList.toggle("is-searching",!!q);
  sec.querySelectorAll(".libgroup").forEach(g=>{const id=g.dataset.libgroup;g.style.display=(q?id!=="csv"&&libHits[id]>0:id===libTab)?"":"none";});
  sec.querySelectorAll("[data-libtab]").forEach(b=>b.setAttribute("aria-pressed",String(!q&&b.dataset.libtab===libTab)));
  const found=Object.values(libHits).reduce((a,b)=>a+(+b||0),0),none=document.getElementById("lib-none");
  document.getElementById("lib-count").textContent=q?plural(found,"item found","items found"):"";
  none.hidden=!q||found>0;
  none.innerHTML=none.hidden?"":`<b>Nothing found for "${esc(document.getElementById("lib-search").value.trim())}".</b> The search looks at names, texts, addresses and folders in every tab. Try a shorter word.<div class="lib-acts"><button type="button" class="ghost" data-act="clearLibSearch" data-ev="click">Clear the search</button></div>`;
  renderLibFilters(q);
  window.moveLibInd?.(true);
}
function clearLibSearch(){const s=document.getElementById("lib-search");s.value="";renderLibrary();s.focus();}
function showLibTab(tab){
  libTab=tab;const s=document.getElementById("lib-search");if(s)s.value="";
  renderLibrary();
  document.querySelector('[data-libtab="'+tab+'"]')?.scrollIntoView({block:"nearest",inline:"nearest"});
}
function renderLibFilters(q){
  const box=document.getElementById("lib-folders"),types=document.getElementById("lib-types"),folders=libFolders();
  const show=!q&&folders.length>0&&["sets","captions","prompts"].includes(libTab);
  const chip=(act,val,label,on)=>`<button type="button" class="chipbtn" data-fkey="${act}-${esc(val)}" data-act="${act}" data-ev="click" data-args='["${escArg(val)}"]' aria-pressed="${on}">${esc(label)}</button>`;
  preserveFocus(()=>{
    box.hidden=!show;
    box.innerHTML=show?chip("setLibFolder","","All folders",!libFolder)+folders.map(f=>chip("setLibFolder",normSearch(f),f,libFolder===normSearch(f))).join("")
      +(libFolder?'<button type="button" class="plain" data-act="renameLibFolder" data-ev="click">Rename or remove this folder</button>':""):"";
    types.innerHTML=[["","All"],["caption","Captions"],["hook","Hooks"],["cta","Calls to action"]].map(([v,l])=>chip("setLibType",v,l,libType===v)).join("");
  });
}
function setLibFolder(f){libFolder=f;renderLibrary();}
function setLibType(t){libType=t;renderLibrary();}
async function useTemplate(el){
  const t=document.getElementById("p-text");
  if(t.value.trim()&&t.value.trim()!==el.dataset.t.trim()&&
     !(await askConfirm("A caption is already written. Applying this template will replace it. Continue?")))return;
  t.value=el.dataset.t;t.dispatchEvent(new Event("input"));updateCount();renderPreview();t.focus();
  toast(/\[[^\]\n]{2,}\]/.test(el.dataset.t)?"Template loaded. Replace the bracketed parts with your own detail":"Caption loaded");
}
renderCustomItems();renderMediaLinks();
document.getElementById("week").innerHTML=WEEK.map(([d,t])=>
 `<div class="item"><div class="main week-row">
  <span class="week-day">${esc(d)}</span>
  <span class="desc">${esc(t)}</span></div></div>`).join("");
const draftEl=document.getElementById("p-text");
try{const dv2=JSON.parse(localStorage.getItem("sm-composer-draft-v2")||"null");
  if(dv2&&typeof dv2==="object")window.__pendingDraft=dv2; // backend banne ke baad lagta hai, neeche
  else{const saved=localStorage.getItem("sm-composer-draft");
    if(saved&&!draftEl.value)draftEl.value=saved;}}catch(e){}
function paintDraftState(){
  const el=document.getElementById("draft-state");if(!el)return;
  const curDraft=collectComposerDraft();
  el.textContent=(draftEl.value.trim()||draftHasContent(curDraft))
    ?"Draft saved automatically, "+new Date().toLocaleTimeString("en",{hour:"numeric",minute:"2-digit"})
      +(curDraft.mediaDropped?". Photos/videos from your phone are not saved in the draft and must be re-attached after reload":"") /* Cycle 24 (641) */
    :"";
}
["p-text","p-media","p-comment","p-date","p-time","p-variant-x","p-variant-li"]
  .forEach(id=>document.getElementById(id).addEventListener("input",saveComposerDraft));
["p-platform","p-account","p-status","p-type","p-tz","p-workspace","p-recycle"]
  .forEach(id=>document.getElementById(id).addEventListener("change",saveComposerDraft));
paintDraftState();
document.getElementById("bulk-text").addEventListener("input",updateBulkCount);
{const kept=store.get("sm-bulk-text","");if(typeof kept==="string"&&kept)document.getElementById("bulk-text").value=kept;}
updateBulkCount();
function onEnter(id,fn){const el=document.getElementById(id);if(!el)return;
  /* Scan fix: Enter dabaye rakhne par key repeat se wahi kaam
     baar baar nahi chalta (double invite/workspace nahi banta) */
  el.addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.repeat&&!(e.shiftKey&&el.tagName==="TEXTAREA")){e.preventDefault();fn();}});}
onEnter("o-brand",addOutreach);
onEnter("a-followers",addStat);onEnter("a-reach",addStat);
onEnter("a-engagement",addStat);onEnter("a-posts",addStat);
(function fillAnalyticsPlatforms(){const opts=PLATFORM_DEFS.map(d=>`<option>${esc(d.name)}</option>`).join("");const a=document.getElementById("a-platform");if(a)a.innerHTML=opts;const f=document.getElementById("a-filter");if(f)f.innerHTML='<option value="">All platforms</option>'+opts;})();
document.getElementById("a-platform").addEventListener("change",()=>renderAnalyticsAccountSelect(false));
document.getElementById("in-platform").addEventListener("change",()=>{renderInboxAccountSelect(false);paintInboxLogForm();});
document.getElementById("in-kind").addEventListener("change",paintInboxLogForm);
renderAnalyticsAccountSelect(false);renderInboxAccountSelect(false);
onEnter("bio-name",addBio);onEnter("bio-url",addBio);
onEnter("be-url",()=>backendAuth("login"));
onEnter("be-email",()=>backendAuth("login"));
onEnter("be-pass",()=>backendAuth("login"));
/* Scan fix: baqi add/invite walay khaanon mein bhi Enter wahi
   kaam karta hai jo saath wala button karta hai. Pehle in mein
   Enter dabane se kuch hota hi nahi tha. */
onEnter("o-issue",addOutreach);
onEnter("in-sender",addInbox);onEnter("in-message",addInbox);
onEnter("team-new-ws",()=>createWorkspace());
onEnter("team-email",()=>inviteMember());
onEnter("team-accept-ws",()=>acceptInvite());
onEnter("team-accept-token",()=>acceptInvite());
onEnter("media-name",addMediaLink);onEnter("media-url",addMediaLink);
onEnter("slot-times",()=>document.getElementById("slot-save").click());
const themeBtn=document.getElementById("theme-toggle");
function paintTheme(){const light=document.documentElement.dataset.theme==="light";
  themeBtn.setAttribute("aria-label",light?"Switch to dark theme":"Switch to light theme");
  themeBtn.title=light?"Switch to dark theme":"Switch to light theme";
  const ti=document.getElementById("theme-icon");if(ti)ti.innerHTML=light
    ?'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/></svg>'
    :'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
  themeBtn.setAttribute("aria-pressed",String(light));
  const pt=document.querySelector(".pp-theme span");if(pt)pt.textContent=themeBtn.title;
  const mt=document.getElementById("more-theme");if(mt&&ti){mt.innerHTML=ti.innerHTML;mt.setAttribute("aria-label",themeBtn.title);}
  const meta=document.querySelector('meta[name="theme-color"]');
  if(meta)meta.setAttribute("content",light?"#f7f7f5":"#141415");
  // Issue 6: favicon aur manifest bhi theme ke saath badaltay hain
  const fav=document.getElementById("favicon");
  if(fav)fav.href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><rect width='100' height='100' rx='22' fill='"+(light?"%23f7f7f5":"%2319191b")+"'/><circle cx='50' cy='50' r='14' fill='%238b5cf6'/></svg>";
  const man=document.getElementById("manifest-link");
  if(man)man.href="manifest-light.webmanifest";}
themeBtn.addEventListener("click",()=>{const next=document.documentElement.dataset.theme==="light"?"dark":"light";
  document.documentElement.dataset.theme=next;try{saveOmniTheme(next)}catch(e){}
  const pr=appPrefs();if(pr.look?.theme==="system"){const look={...pr.look};delete look.theme;store.set("sm-prefs",{...pr,look});}
  paintTheme();});
paintTheme();
if("serviceWorker" in navigator&&location.protocol.startsWith("http")){
  navigator.serviceWorker.register("sw.js").then(reg=>{
    reg.addEventListener("updatefound",()=>{const nw=reg.installing;if(!nw)return;
      nw.addEventListener("statechange",()=>{
        if(nw.state==="installed"&&navigator.serviceWorker.controller)
          toast("A new version is available. Refresh the page",()=>location.reload());});});
  }).catch(()=>{});
}
/* One line under the top bar for what the user must know about the app itself: nothing is saved, storage is full, no network.
   theme.js watches every save and sends "omni-storage"; many modules drop a failed save without a word. */
const BIG_KEYS={"sm-media-library":["Saved media","library"],"sm-media":["Media links","library"],"sm-posts":["Posts","queue"],"sm-sites":["Sites","sites"],
  "sm-inbox":["Messages","inbox"],"sm-wa-local-threads":["WhatsApp chats","whatsapp"],"sm-contacts":["Contacts","contacts"],"sm-stats":["Analytics records","analytics"],
  "sm-competitors":["Competitors","competitors"],"sm-outreach":["Brand outreach","outreach"],"sm-ai-chats":["AI chats","assistant"]};
let offlineSeen=false;
function paintAppNotice(){
  let box=document.getElementById("app-notice");
  const why=(window.OmniStorage||{}).state,off=!navigator.onLine&&!offlineSeen;
  const kind=why||(off?"offline":"");
  if(!kind){if(box)box.remove();return;}
  if(box&&box.dataset.kind===kind)return;
  if(!box){box=document.createElement("div");box.id="app-notice";document.querySelector(".topbar").after(box);}
  box.dataset.kind=kind;box.setAttribute("role",kind==="offline"?"status":"alert");
  const btn=(go,label,cls)=>'<button type="button" class="'+cls+' small" data-notice="'+go+'">'+esc(label)+"</button>";
  if(kind==="blocked")box.innerHTML="<p><b>Nothing you do here is being saved.</b> This browser blocks storage for OmniSocial, so your work is lost when this tab closes or reloads. Allow cookies and site data for this site, or open it in a normal window.</p><div>"
    +btn("backup","Download a backup","btn")+btn("retry","Try again","ghost")+"</div>";
  else if(kind==="full"){
    const top=Object.keys(BIG_KEYS).map(k=>{let n=0;try{n=(localStorage.getItem(k)||"").length;}catch(e){}return [n,k];}).sort((a,b)=>b[0]-a[0])[0];
    const [label,page]=BIG_KEYS[top[1]];
    box.innerHTML="<p><b>Your last change was not saved.</b> The storage of this browser is full. Download a backup, then delete something you no longer need."
      +(top[0]>200000?" "+esc(label)+" take the most space ("+(top[0]/1048576).toFixed(1)+" MB).":"")+"</p><div>"
      +btn("backup","Download a backup","btn")+btn("open:"+page,"Open "+pageLabel(page),"ghost")+"</div>";
  }else box.innerHTML="<p><b>You are offline.</b> Keep working: posts, notes and replies are saved on this device. Sending and connected accounts wait for the internet.</p><div>"+btn("close","OK","ghost")+"</div>";
}
document.addEventListener("click",e=>{
  const b=e.target.closest("[data-notice]");if(!b)return;
  const go=b.dataset.notice;
  if(go==="backup")exportData();
  else if(go==="retry")location.reload();
  else if(go==="close"){offlineSeen=true;paintAppNotice();}
  else if(go.startsWith("open:"))openSection(go.slice(5));
});
/* An empty list always offers the next step. A page that brings its own button keeps it; a list emptied by a search or filter is left alone. */
const EMPTY_STEPS={outreach:["outreach-list","Add a brand","#o-brand"],inbox:["inbox-list","Log a message","#in-log-toggle"],
  comments:["cm-list","Sign in to load comments","#comments-signin","Connect an account","connect"],competitors:["comp-mixed","Add a competitor","#comp-name"],
  contacts:["crm-list","Add a contact","#crm-add-toggle"],team:["emp-list","Add a team member","#emp-add-btn"],library:["bio-list","Add a link","#bio-name"]};
function offerNextStep(){
  const step=EMPTY_STEPS[currentSection],box=step&&document.querySelector("#"+step[0]+" .empty");
  if(!box||box.querySelector("button,a")||/\b(match|filter|search|showing)/i.test(box.textContent))return;
  const to=document.querySelector(step[2]),other=!(to&&to.getClientRects().length)&&step[3];
  if(!to&&!other)return;
  const row=document.createElement("div"),b=document.createElement("button");
  row.className="emptyact";b.type="button";b.className="ghost";b.textContent=other||step[1];
  b.addEventListener("click",()=>{
    if(other)return openSection(step[4]);
    if(to.matches("button"))return to.click();
    to.scrollIntoView({block:"center",behavior:"instant"});to.focus({preventScroll:true});});
  row.append(b);box.append(row);
}
let stepTick=0;
new MutationObserver(()=>{if(EMPTY_STEPS[currentSection]&&!stepTick)stepTick=requestAnimationFrame(()=>{stepTick=0;offerNextStep();});})
  .observe(document.getElementById("main"),{childList:true,subtree:true});
/* Phone keyboard open: the tab bar makes room, and the field being typed in stays in sight */
(()=>{
  const vv=window.visualViewport,root=document.documentElement;if(!vv)return;
  let full=vv.height,width=vv.width;
  const field=()=>{const a=document.activeElement;return a&&a.matches("textarea,select,[contenteditable=true],input:not([type=checkbox]):not([type=radio]):not([type=button]):not([type=file]):not([type=range])")?a:null;};
  const check=()=>{
    if(Math.abs(vv.width-width)>1){width=vv.width;full=vv.height;}
    full=Math.max(full,vv.height);
    const f=field(),open=!!f&&vv.scale<1.05&&innerWidth<900&&full-vv.height>150;
    root.classList.toggle("kb-open",open);
    root.style.setProperty("--kb",(open?Math.max(0,Math.round(innerHeight-vv.height-vv.offsetTop)):0)+"px"); /* what the keyboard covers of the page */
    if(!open)return;
    const r=f.getBoundingClientRect(),low=vv.offsetTop+vv.height;
    if(r.bottom>low-12||r.top<vv.offsetTop)f.scrollIntoView({block:r.height>vv.height*.6?"start":"center",behavior:"instant"});};
  vv.addEventListener("resize",check);
  document.addEventListener("focusout",()=>setTimeout(check,60));
  document.addEventListener("focusin",()=>setTimeout(check,60));
})();
window.addEventListener("omni-storage",paintAppNotice);
window.addEventListener("offline",()=>{offlineSeen=false;paintAppNotice();});
window.addEventListener("online",()=>{paintAppNotice();toast("Back online");});
/* With unsaved work in this tab only, ask before it is thrown away */
window.addEventListener("beforeunload",e=>{if((window.OmniStorage||{}).lost?.()){e.preventDefault();e.returnValue="";}});

// ---- Backend mode (optional): URL + login ho to API se sync, warna localStorage ----
let backend=store.get("sm-backend",{url:"",token:"",email:""});
if(!backend||typeof backend!=="object"||Array.isArray(backend))backend={url:"",token:"",email:""};
backend={url:typeof backend.url==="string"?backend.url:"",token:"",
  email:typeof backend.email==="string"?backend.email.trim().toLowerCase():""};
/* Security (reel DfuHwbZyZPw audit): auth token sessionStorage mein, tab band = token khatam.
   Purana localStorage token ek dafa session mein le kar local se saaf kar do. */
try{const _lt=store.get("sm-backend",{}).token;const _st=sessionStorage.getItem("sm-backend-token");
/* A copy in localStorage is always the newest one: Chrome can hand back an old sessionStorage after a trip to another site. */
backend.token=(typeof _lt==="string"&&_lt)||_st||"";
if(backend.token)sessionStorage.setItem("sm-backend-token",backend.token);
store.set("sm-backend",{url:backend.url,email:backend.email});}catch(e){}
// Issue 48: kaam chaltay hue button band, do click se do request nahi
async function withBusy(btn,fn){
  if(btn){if(btn.disabled)return;btn.disabled=true;btn.setAttribute("aria-busy","true");}
  try{return await fn();}
  finally{if(btn){btn.disabled=false;btn.removeAttribute("aria-busy");}}
}
function beStatus(msg){const el=document.getElementById("be-status");if(el)el.textContent=msg;}
function localDataTotal(){
  return posts.filter(p=>!p.workspace_id).length+outreach.length+stats.length
    +bio.length+inbox.length+customItems.length+mediaLinks.length;
}
function localOwnerScope(){
  try{return localStorage.getItem("sm-local-owner")||""}catch(e){return "";}
}
function setLocalOwner(){
  try{localStorage.setItem("sm-local-owner",(backend.url||"")+"|"+(backend.email||""))}catch(e){}
}
function paintSyncBanner(hide){
  const box=document.getElementById("sync-banner");if(!box)return;
  if(hide||!backend.token){box.hidden=true;return;}
  const scope=(backend.url||"")+"|"+(backend.email||"");
  const owner=localOwnerScope(),total=localDataTotal();
  const txt=document.getElementById("sync-banner-text");
  const clearBtn=document.getElementById("sync-clear-btn");
  const mineBtn=document.getElementById("sync-mine-btn");
  box.hidden=false;
  if(total>0&&owner&&owner!==scope){
    const prevEmail=owner.split("|").slice(1).join("|")||"a previous user";
    txt.textContent="Note: this browser contains local data for "+prevEmail+" ("
      +plural(total,"item","items")+"). This data will not be sent to the server for "+(backend.email||"the new user")
      +" automatically; push is paused. Pulling server data will replace the old data. You can also clear the old local data and start fresh, or confirm below if this data is yours.";
    if(clearBtn)clearBtn.hidden=false;
    if(mineBtn)mineBtn.hidden=false;
  }else if(total>0&&!owner){
    txt.textContent="You are logged in, but the data in this browser may be out of date and may not belong to this account ("
      +plural(total,"item","items")+"). Pull the server data and check it before sending anything. You will be asked before pushing.";
    if(clearBtn)clearBtn.hidden=false;
    if(mineBtn)mineBtn.hidden=false;
  }else{
    txt.textContent="You are logged in. The data in this browser may be out of date. Pull the latest server data from here.";
    if(clearBtn)clearBtn.hidden=true;
    if(mineBtn)mineBtn.hidden=true;
  }
}
/* Photos, site pictures and WhatsApp files live outside localStorage, in one store for the whole browser.
   Each clean-up keeps what another workspace still uses. */
async function clearSavedFiles(){
  for(const go of [()=>window.OmniMedia?.clearAll(),()=>window.OmniSites?.purgeImages?.(),()=>window.OmniWhatsAppInbox?.purgeFiles?.()])
    try{await go();}catch(e){}
}
async function clearLocalForNewUser(){
  const total=localDataTotal();
  if(!(await askConfirm("Clear the old local data in this browser ("+total+" items: posts, brands, analytics, links, inbox)? You will stay logged in to the backend. Exporting first is recommended. The page will reload after clearing.")))return;
  const keep=new Set(["sm-backend","sm-backend-host","sm-theme","sm-tz"]);
  (window.OmniWorkspaces?.ownKeys()||Object.keys(localStorage)).filter(k=>/^(sm|wt)-/.test(k)&&!keep.has(k))
    .forEach(k=>localStorage.removeItem(k));
  await clearSavedFiles();
  setLocalOwner();
  toast("Old local data cleared. Reloading the page");
  setTimeout(()=>location.reload(),700);
}
async function claimLocalData(){
  if(!(await askConfirm("Confirm this local data belongs to this account ("+(backend.email||"")+")? Push will then run without being paused.")))return;
  if(localOwnerScope()&&localOwnerScope()!==syncScope()){forgetServerIds();store.set("sm-posts",posts);}
  setLocalOwner();paintSyncBanner();
  toast("Confirmed. This data will be treated as belonging to this account");
}
function setSync(state,msg){
  const dot=document.getElementById("sync-dot"),txt=document.getElementById("sync-text");
  if(dot)dot.className="syncdot"+(state==="on"?" on":state==="busy"?" busy":state==="err"?" err":"");
  if(txt)txt.textContent=msg;
}
function syncIdle(){
  if(backend.token&&backend.url)setSync("on","Backend logged in as "+(backend.email||"")+" — local data may be out of date; pull it from Settings");
  else setSync("","Local mode — data is stored in this browser");
}
function syncDone(what){
  const t=new Date().toLocaleTimeString("en",{hour:"numeric",minute:"2-digit"});
  setSync("on",what+" at "+t);
}
/* The page shows what fits: signed out or signed in to a server. */
function paintOnline(){document.documentElement.classList.toggle("is-online",!!backend.token);window.OmniSettings?.refresh();}
function beSave(){let ok=true;try{backend.token?sessionStorage.setItem("sm-backend-token",backend.token):sessionStorage.removeItem("sm-backend-token");}catch(e){ok=false;}ok=store.set("sm-backend",{url:backend.url,email:backend.email})&&ok;paintOnline();return ok;}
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
    // Cycle 9 (251) + Cycle 12 (330): address badla ya khali kiya,
    // dono sooraton mein purana token is server ka nahi raha.
    // Pehle khali karke naya address likhne par token bach jata tha
    // aur naye server ko chala jata tha.
    backend.token="";endWorkspaceSession();
    try{localStorage.removeItem("sm-sync-hashes");localStorage.removeItem("sm-backend-host");}catch(e){}
  }
  backend.url=next;
}
/* Changes on every sign-in, sign-out or server change, so a slow answer for the previous account is never shown to the next one. */
let authEpoch=0;
function endWorkspaceSession(){authEpoch++;connections=[];myRole="";workspaceId=null;teamMembers=[];workspaces=[];auditLog=[];publishFailed=[];}
function personalSyncScope(){return backend.url+"|"+backend.email+"|"+backend.token;}
/* Why this browser's own inbox can't be mixed with the signed-in workspace: another tab changed the login, or the records belong to someone else. */
function manualInboxBlock(){
  try{
    const saved=JSON.parse(localStorage.getItem("sm-backend")||"null");
    if(!backend.token)return saved?.token?"session":"";
    /* another tab changed the login (the token itself is only in this tab) */
    if(!saved||saved.url!==backend.url||saved.email!==backend.email||(saved.token&&saved.token!==backend.token))return "session";
    const owner=localStorage.getItem("sm-local-owner")||"";
    if(owner===backend.url+"|"+backend.email)return "";
    const records=localStorage.getItem("sm-inbox");
    if(owner||localDataTotal()||(records&&records!=="[]"))return "owner";
    return "";
  }catch{return backend.token?"session":"";}
}
/* Server errors can arrive in Roman Urdu; the interface is English only. */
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
    "Is workspace mein ye karne ki ijazat nahi hai":"You do not have permission to do this in this online team.",
    "Workspace nahi mila ya access nahi":"Online team not found, or you have no access to it.",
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
    "Two teammates must approve this exact draft. Open Team approvals in Queue.":"Two people must approve this post first. Set it to In review, then press Review in Queue.",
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
    [/^Akhri owner/i,"Assign another owner before leaving or deleting this online team."],
    [/^Editor .* ready nahi/i,"Editors can submit posts for review; an admin or owner must mark them Ready."],
    [/^Viewer .* sirf dekh/i,"Viewers have read-only access to this online team."],
    [/^Duplicate account/i,"This social account already exists."]
  ];
  for(const [re,en] of patterns){if(re.test(msg))return en;}
  if(code==="CHANNEL_HOLD")return "Publishing is paused or this slot was missed. Check Connections or reschedule in Edit.";
  return msg;
}
async function beFetch(path,opts){
  const url=(backend.url||"").trim().replace(/\/$/,"");
  if(!url)throw new Error("Enter the backend address first");
  let parsed;try{parsed=new URL(url)}catch(e){throw new Error("Invalid backend address. Start it with https://")}
  if(parsed.protocol==="http:"&&parsed.hostname==="[::1]")throw new Error("Use 127.0.0.1 instead of [::1] in the backend address; browsers block [::1] addresses"); /* Scan fix */
  if((parsed.protocol!=="https:"&&!["localhost","127.0.0.1","[::1]"].includes(parsed.hostname)) /* Cycle 31 (785) */||parsed.username||parsed.password||parsed.search||parsed.hash)throw new Error("The backend address must use https with no password or query string, or the browser will block it"); /* Cycle 12 (330) */
  const quietRead=(opts?.quietRead===true&&(!opts.method||opts.method==="GET"))||opts?.quiet===true; /* background refreshes don't touch the sync status */
  if(!quietRead)setSync("busy","Contacting the backend…");
  const ctrl=new AbortController();const timer=setTimeout(()=>ctrl.abort(),30000);
  // Cycle 9 (251): login/register/reset/verify par purana token nahi
  // jata. Backend address badal kar login karo to puranay server ka
  // token naye server ko leak ho jata tha.
  const noAuth=["/api/auth/login","/api/auth/register","/api/auth/forgot-password",
    "/api/auth/reset-password","/api/auth/verify-email"].includes(path);
  const extraHeaders=(opts&&opts.headers)||{},requestToken=backend.token;
  let res;try{res=await fetch(url+path,Object.assign({},opts||{},{signal:ctrl.signal,headers:{"Content-Type":"application/json",...(backend.token&&!noAuth?{Authorization:"Bearer "+backend.token}:{}),...extraHeaders}}));}
  catch(e){if(!quietRead)setSync("err","Could not reach the backend. Local data is safe");
    throw new Error(e.name==="AbortError"?"The server did not respond within 30 seconds. Try again":"Could not reach the server. Check the address and your internet connection")}
  finally{clearTimeout(timer)}
  const data=await res.json().catch(()=>({}));
  const currentUrl=(backend.url||"").trim().replace(/\/$/,"");
  if(!noAuth&&path!=="/api/auth/logout"&&(requestToken!==backend.token||url!==currentUrl))
    throw new Error("The server session changed. Try again after signing in.");
  if(!res.ok){
    if(res.status===401&&requestToken&&requestToken===backend.token&&url===currentUrl&&!path.startsWith("/api/auth/")){
      backend.token="";beSave();endWorkspaceSession();window.OmniYouTubeComments?.reset();
      try{localStorage.setItem("sm-sync-hashes",JSON.stringify({scope:backend.url+"|"+(backend.email||""),map:{},version:null /* Cycle 11 (298): yahan d tha hi nahi, puranay hash saaf nahi hotay thay */}))}catch(e){}
      setSync("err","Backend login expired. Log in again in Settings");
      beStatus("Your login has expired. Log in again in Settings. Local data is safe.");
      renderConnect();renderTeam();renderComposerWorkspace();
      throw Object.assign(new Error("Your login has expired. Log in again in Settings"),{status:401});
    }
    if(!quietRead)setSync("err","The backend rejected the request. See Settings for details");
    throw Object.assign(new Error(localizeServerError(data.error,data.code,res.status)),{status:res.status,code:data.code});
  }
  return data;
}
/* Cycle 21 (557): reset/verify token aur forgot email bhi usi
   server ko jati hai jis ki tasdeeq login par hoti hai */
async function confirmBackendHost(what){
  let host="";try{host=new URL(backend.url).host}catch(e){toast("Invalid backend address. Start it with https://");return false;}
  let confirmed="";try{confirmed=localStorage.getItem("sm-backend-host")||""}catch(e){}
  if(confirmed===host)return true;
  if(!(await askConfirm(what+" will be sent to this server:\n"+host+"\n\nIs this the server you set up yourself? If someone else gave you this address, cancel.")))return false;
  try{localStorage.setItem("sm-backend-host",host)}catch(e){}
  return true;
}
async function backendAuth(mode,btn){return withBusy(btn,()=>backendAuthInner(mode));}
async function backendAuthInner(mode){
  setBackendUrlFromInput();
  backend.email=document.getElementById("be-email").value.trim().toLowerCase(); /* Cycle 21 (568) */
  const pass=document.getElementById("be-pass").value;
  if(!backend.url||!backend.email||!pass){["be-url","be-email","be-pass"].map(id=>document.getElementById(id)).find(i=>!i.value.trim())?.focus();return toast("Enter the address, email, and password");}
  /* The server keeps queue, links and team posts per sign-in, so the same one in two workspaces would mix two clients */
  const taken=window.OmniWorkspaces?.signedInElsewhere(backend.url,backend.email);
  if(taken){const text="This sign-in already keeps the data of \""+taken+"\". Use another email for this workspace, or open \""+taken+"\" from the workspace name at the top.";beStatus(text);return toast(text);}
  if(!(await confirmBackendHost("Your email and password")))return; /* Cycle 21 (557) */
  try{
    const data=await beFetch("/api/auth/"+mode,{method:"POST",body:JSON.stringify({email:backend.email,password:pass})});
    backend.token=data.token;const beSaved=beSave();document.getElementById("be-pass").value="";syncDone("Backend login completed");
    if(!beSaved)toast("Logged in, but it could not be saved in this browser. You will need to log in again after refreshing");
    beStatus("Logged in: "+backend.email+" ("+backend.url+"). The data in this browser may be out of date. Use Get data from server below to bring in the server copy.");
    {const scope=backend.url+"|"+backend.email,owner=localOwnerScope();
     if(localDataTotal()===0||owner===scope)setLocalOwner();}
    paintSyncBanner();
    endWorkspaceSession();connected={};store.set("sm-connected",connected); /* Cycle 14 (387): puranay account ke nishaan naye par nahi */
    try{localStorage.setItem("sm-sync-hashes",JSON.stringify({scope:backend.url+"|"+(backend.email||""),map:{},version:null}))}catch(e){}
    loadConnections();loadTeam();loadPublishQueue();window.OmniOutreachStops?.sync();
    toast(mode==="register"?"Account created and logged in":"Logged in");
  }catch(e){beStatus("Failed: "+e.message);toast(e.message);}
}
async function backendLogout(){
  window.OmniWhatsAppInbox?.leave();window.OmniSites?.resetSelection?.();window.OmniYouTubeComments?.reset();
  // Issue 74: server par bhi token band, saaray devices se logout
  if(backend.token&&backend.url){try{await beFetch("/api/auth/logout",{method:"POST",body:"{}"});}catch(e){}}
  backend.token="";beSave();connected={};store.set("sm-connected",connected); /* Cycle 14 (387) */
  try{localStorage.removeItem("sm-sync-hashes")}catch(e){}
  endWorkspaceSession();
  syncIdle();renderConnect();renderTeam();paintSyncBanner(true);
  if(document.getElementById("s-whatsapp")?.classList.contains("active"))void window.OmniWhatsAppInbox?.enter();
  beStatus("Logged out of the backend. Local data is unchanged");toast("Logged out of the backend");}
async function changePassword(btn){
  if(!backend.token)return toast("Log in to the backend first");
  const cur=await askPrompt("Enter your current password","","password");if(cur===null)return;
  const next=await askPrompt("Enter a new password (at least 8 characters)","","password");if(next===null)return;
  if(charCount(next)<8||charCount(next)>128||!next.trim())return toast("The new password must be 8 to 128 characters and not only spaces"); /* Cycle 22 (585) + Cycle 25 (665) */
  return withBusy(btn,async()=>{
    try{const d=await beFetch("/api/auth/change-password",{method:"POST",
      body:JSON.stringify({current_password:cur,new_password:next})});
      backend.token=d.token;beSave();beStatus("Password changed. Other devices have been logged out");
      toast("Password changed");}
    catch(e){beStatus("Failed: "+e.message);toast(e.message);}
  });
}
async function forgotPassword(btn){
  setBackendUrlFromInput();
  backend.email=document.getElementById("be-email").value.trim().toLowerCase(); /* Cycle 21 (568) */
  if(!backend.url||!backend.email)return toast("Enter the backend address and email to receive a reset token");
  if(!(await confirmBackendHost("Your email")))return; /* Cycle 21 (557) */
  return withBusy(btn,async()=>{
    try{
      const d=await beFetch("/api/auth/forgot-password",{method:"POST",
        body:JSON.stringify({email:backend.email})});
      beStatus(d.message+" The token will arrive by email/webhook. Then choose I have a reset token.");
      toast("If the account exists, a reset token has been sent");
    }catch(e){beStatus("Failed: "+e.message);toast(e.message);}
  });
}
async function resetWithToken(btn){
  setBackendUrlFromInput();
  if(!backend.url)return toast("Enter the backend address first");
  const token=await askPrompt("Enter the reset token from your email");
  if(token===null||!token.trim())return;
  const next=await askPrompt("Enter a new password (at least 8 characters)","","password");
  if(next===null)return;
  if(charCount(next)<8||charCount(next)>128||!next.trim())return toast("The new password must be 8 to 128 characters and not only spaces"); /* Cycle 22 (585) + Cycle 25 (665) */
  if(!(await confirmBackendHost("Your reset token and new password")))return; /* Cycle 21 (557) */
  return withBusy(btn,async()=>{
    try{
      const d=await beFetch("/api/auth/reset-password",{method:"POST",
        body:JSON.stringify({token:token.trim(),new_password:next})});
      beStatus(d.message);toast("Password changed. Log in now");
    }catch(e){beStatus("Failed: "+e.message);toast(e.message);}
  });
}
async function verifyEmailFlow(btn){
  setBackendUrlFromInput();
  if(!backend.url)return toast("Enter the backend address first");
  const token=await askPrompt("Enter the verification token from your email. If it has not arrived, leave this blank and tap OK to send a new one (login required)");
  if(token===null)return;
  if(token.trim()&&!(await confirmBackendHost("Your verification token")))return; /* Cycle 21 (557) */
  return withBusy(btn,async()=>{
    try{
      if(token.trim()){
        await beFetch("/api/auth/verify-email",{method:"POST",
          body:JSON.stringify({token:token.trim()})});
        beStatus("Email verified");toast("Email verified");
      }else{
        if(!backend.token)return toast("Log in first to send a new verification token");
        const d=await beFetch("/api/auth/resend-verify",{method:"POST",body:"{}"});
        beStatus(d.message||"Verification token sent");
        toast(d.email_verified?"Email is already verified":"Verification token sent");
      }
    }catch(e){beStatus("Failed: "+e.message);toast(e.message);}
  });
}
/* What the server had after the last sync: one short mark per row, kept in "sm-sync-rows". It tells work that was added or
   changed here and not sent yet (a pull keeps it) from work that another device deleted or changed. */
const SYNC_ROWS={
  posts:{one:"post",many:"posts",rows:()=>posts.filter(p=>!p.workspace_id),key:p=>p.server_id?"s"+p.server_id:"new"+p.id,
    sig:p=>[p.platform,p.account||"",p.text,p.comment||"",/^data:/.test(p.media||"")?"":p.media||"",p.date||"",p.time||"",p.status,+p.recycle||0,p.post_type||"post",p.timezone||"",
      +p.result_reach||0,+p.result_saves||0,+p.result_clicks||0,Object.entries(p.variants||{}).filter(e=>e[1]).sort(),dmForServer(p)]},
  outreach:{one:"brand",many:"brands",rows:()=>outreach,key:o=>normSearch(o.brand),sig:o=>[o.from||"",o.date||"",o.status,o.note||"",o.website_issue||"",o.reply||"",o.next_action||""]},
  inbox:{one:"message",many:"messages",rows:()=>inbox,key:x=>normSearch([x.platform,x.account,x.sender,x.message].join("\n")),sig:x=>[x.reply||"",x.status]},
  library:{one:"saved set",many:"saved sets",rows:()=>customItems,key:x=>x.kind+"\n"+normSearch(x.name),sig:x=>[x.content]},
  media:{one:"media link",many:"media links",rows:()=>mediaLinks,key:x=>normSearch(x.name),sig:x=>[x.url]},
  bio:{one:"bio link",many:"bio links",rows:()=>bio,key:b=>bioKey(b.url),sig:b=>[b.name]},
  stats:{one:"analytics record",many:"analytics records",rows:()=>stats,key:x=>normSearch([x.platform,x.date,x.account].join("\n")),sig:x=>[x.followers,x.reach,x.engagement,x.posts_count]},
  notes:{one:"account note",many:"account notes",rows:(from=notes)=>PLATFORMS.map((p,i)=>({i,k:connKey(basePlatform(p.name),p.user),note:from[i]||""})).filter(x=>x.note),key:x=>x.k,sig:x=>[x.note]}
};
const syncMark=v=>{const t=JSON.stringify(v);let a=5381,b=52711;for(let i=0;i<t.length;i++){const c=t.charCodeAt(i);a=Math.imul(a,33)^c;b=Math.imul(b,31)^c;}return (a>>>0).toString(36)+(b>>>0).toString(36);};
const markRows=(list,rows)=>rows.filter(x=>x.status!=="todo").map(x=>[x,syncMark(SYNC_ROWS[list].sig(x))]);
const toMarks=(list,pairs)=>Object.fromEntries(pairs.map(([x,m])=>[syncMark(SYNC_ROWS[list].key(x)),m]));
const syncScope=()=>(backend.url||"")+"|"+(backend.email||"");
function readSyncMarks(){const v=store.get("sm-sync-rows",null);return v&&v.scope===syncScope()&&v.rows&&typeof v.rows==="object"?v.rows:{};}
function saveSyncMarks(rows){try{localStorage.setItem("sm-sync-rows",JSON.stringify({scope:syncScope(),rows}))}catch(e){try{localStorage.removeItem("sm-sync-rows")}catch(x){}}}
/* Ids of another account's server mean nothing on this one */
const forgetServerIds=()=>posts.forEach(p=>{if(!p.workspace_id)p.server_id=null;});
/* Finds the post here for every post on the server: by server id, else by platform, date and text. A post found by its text gets the id,
   so it is still the same post after another device changes the text. */
function matchServerPosts(rows){
  const key=x=>[x.platform,x.date||"",x.text].join("\n"),byId=new Map(),byText=new Map(),out=new Map();
  SYNC_ROWS.posts.rows().forEach(p=>{if(p.server_id)byId.set(p.server_id,p);else{const k=key(p);byText.has(k)?byText.get(k).push(p):byText.set(k,[p]);}});
  rows.forEach(x=>{const p=byId.get(x.id)||(byText.get(key(x))||[]).shift();if(p){p.server_id=x.id;out.set(x.id,p);}});
  return out;
}
/* The server rows, with the work of this browser that is not on the server yet. Changed on both sides: the server row is used. */
function mergeSynced(list,server,marks,foreign){
  const def=SYNC_ROWS[list],here=def.rows(),seen=!foreign&&marks[list],left=new Map(foreign?[]:here.map(x=>[def.key(x),x])),rows=[],both=[];let kept=0;
  server.forEach(x=>{const k=def.key(x),old=left.get(k),was=seen&&seen[syncMark(k)],now=old&&was&&syncMark(def.sig(old)),there=now&&syncMark(def.sig(x));left.delete(k);
    if(!now||now===was||now===there)rows.push(x);
    else if(there===was){rows.push(old);kept++;}
    else{rows.push(x);both.push(old);}});
  const own=[...left.values()].filter(x=>{const was=seen&&seen[syncMark(def.key(x))];return seen&&(!was||syncMark(def.sig(x))!==was);});
  return{rows:[...rows,...own],kept:kept+own.length,own,both,lost:foreign?here.length:left.size-own.length};
}
async function backendPush(btn){return withBusy(btn,()=>backendPushInner());}
async function backendPushInner(){
  setBackendUrlFromInput(); // Cycle 11 (319): address badla ho to purana server chup chaap nahi chalta
  if(!backend.token)return toast("Log in first");
  {const scope=(backend.url||"")+"|"+(backend.email||""),owner=localOwnerScope(),total=localDataTotal();
   if(total>0&&owner!==scope){
     const prevEmail=owner?owner.split("|").slice(1).join("|"):"unknown";
     if(!(await askConfirm("The local data in this browser ("+plural(total,"item","items")+") "
       +(owner?"appears to belong to "+prevEmail+", not "+(backend.email||"this account")
              :"may not belong to this account")
       +". Send this data to this account's server? Sending it to the wrong account will overwrite that account's data. Pulling and checking first is recommended."))){
       paintSyncBanner();return toast("Push paused. Resolve this in the banner below first");}
     if(owner)forgetServerIds();
     setLocalOwner();
   }}
  const syncDoneChunks=[];let syncCurrentChunk=""; /* Cycle 24 (633) */
  try{
    const personalPosts=posts.filter(p=>!p.workspace_id);
    const teamCount=posts.length-personalPosts.length;
    const hasDm=personalPosts.some(dmForServer),dmOk=hasDm&&await dmOnServer();
    const chunks={
      posts:personalPosts.map(p=>{const row=Object.assign({},p,{server_id:p.server_id||null,sort_order:Math.min(100000000,Math.max(0,Math.round(+p.order||0))), /* Cycle 36 (881) */
        /* Cycle 15 (405): phone wali photo server par nahi jati, us
           ki wajah se poora posts sync nahi girta. Photo yahin rehti hai. */
        media:/^data:/.test(p.media||"")?"":(p.media||""),
        history:JSON.stringify(p.history||[]),variants:JSON.stringify(p.variants||{})});
        delete row.id;delete row.order;delete row.workspace_name;
        delete row.dm;delete row.files;delete row.live_url;delete row.result_info;delete row.assignee; /* the team list is only in this browser, the server refuses the field */if(dmOk&&dmForServer(p))row.comment_dm=dmForServer(p);return row;}),
      outreach:outreach.filter(o=>o.status!=="todo").map(o=>({brand:o.brand,from_account:o.from||"",date:o.date||"",status:o.status,
        status_date:o.statusDate||o.date||"",status_dates:o.statusDates||{},
        note:o.note||"",website_issue:o.website_issue||"",reply:o.reply||"",next_action:o.next_action||""})),
      stats:stats,
      bio:bio.map((b,i)=>({name:b.name,url:b.url,sort:i})),
      /* Cycle 13 (365): media links bhi server jatay hain (library
         note ki shakal mein), warna doosray device par ghayab thay */
      library:[...customItems.map((x,i)=>({kind:x.kind,name:x.name,content:x.content,sort:i})),
        ...mediaLinks.map((x,i)=>({kind:"media",name:x.name,content:x.url,sort:customItems.length+i}))], /* Cycle 17 (456) + Cycle 23 (621): sort had ke andar rehta hai */
      inbox:inbox.map(x=>({platform:x.platform,account:x.account||"",sender:x.sender||"",
        message:x.message,reply:x.reply||"",status:x.status,received_at:x.received_at||"",
        ...(x.kind==="comment"&&x.platform&&hasVisible(x.account)&&hasVisible(x.sender)?{message_type:"comment"}:{})})),
      /* Cycle 17 (473): '@handle'/'handle' duplicate account sync nahi girata */
      accounts:(()=>{const seenAcc=new Map();
        PLATFORMS.forEach((p,i)=>{const base=basePlatform(p.name);
          /* Cycle 23 (621): "Account lagana hai" jaisa placeholder
             asal account ban kar server nahi jata */
          if(isPlaceholderHandle(p.user)&&!(notes[i]||"").trim())return;
          const k=base+"\n"+String(p.user||"").trim().replace(/^@+/,"") /* Cycle 34 (839) */.normalize("NFC").toLowerCase(); /* Cycle 27 (705) */
          const row={platform:base,handle:p.user,note:notes[i]||"",connected:isConnectedAccount(base,p.user)};
          if(!seenAcc.has(k))seenAcc.set(k,row);
          else if(!seenAcc.get(k).note&&row.note)seenAcc.get(k).note=row.note;});
        return [...seenAcc.values()];})()
    };
    // Issue 66/128: har hisa alag request mein jata hai (bara data bhi
    // chal jata hai), aur jo hisa pichli sync se nahi badla wo dobara
    // nahi jata. Server par absent hisa purana mehfooz rehta hai.
    // Cycle 7 (227): hash server+email ke saath bandha hai. Doosray
    // account/server par login karke push karo to puranay hash ki wajah
    // se hisa skip nahi hota. Hash SHA-256 hai, chhota djb2 nahi.
    const hashScope=backend.url+"|"+(backend.email||"");
    let allHashes={};try{allHashes=JSON.parse(localStorage.getItem("sm-sync-hashes")||"{}")}catch(e){}
    let hashes=(allHashes&&allHashes.scope===hashScope&&allHashes.map)?allHashes.map:{};
    // 100-user test: server ka sync_version yaad rakho. Doosray device ne
    // beech mein data badla ho to push 409 dega aur pehle pull karna parega,
    // doosray device ka data chup chaap nahi urega.
    let syncVersion=(allHashes&&allHashes.scope===hashScope&&Number.isInteger(allHashes.version))?allHashes.version:null;
    const saveSyncState=()=>{try{localStorage.setItem("sm-sync-hashes",JSON.stringify({scope:hashScope,map:hashes,version:syncVersion}))}catch(e){}};
    const hashOf=async txt=>{
      try{
        const buf=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(txt));
        return [...new Uint8Array(buf)].map(b=>b.toString(16).padStart(2,"0")).join("");
      }catch(e){let h=5381;for(let i=0;i<txt.length;i++)h=((h<<5)+h+txt.charCodeAt(i))>>>0;return "djb2-"+txt.length+"-"+h;}
    };
    /* Cycle 23 (621): had se bara hisa pehle hi saaf rukta hai,
       aadha sync ho kar baqi nahi girta */
    const tooBig=Object.entries(chunks).find(([,rows])=>rows.length>5000);
    if(tooBig){beStatus("Sync failed: "+tooBig[0]+" has more than 5,000 items ("+tooBig[1].length+"). Reduce it and send again. Server data is unchanged.");
      return toast("Sync failed: "+tooBig[0]+" exceeds the 5,000 item limit");}
    const counts={};let skipped=0;
    const marks=readSyncMarks(),sentRows=Object.fromEntries(Object.keys(SYNC_ROWS).map(k=>[k,markRows(k,SYNC_ROWS[k].rows())]));
    const remember=lists=>{lists.forEach(k=>{marks[k]=toMarks(k,sentRows[k]);});saveSyncMarks(marks);};
    for(const [key,rows] of Object.entries(chunks)){
      syncCurrentChunk=key; /* Cycle 24 (633) */
      const body=JSON.stringify({[key]:rows});
      const h=await hashOf(body);
      if(hashes[key]===h){counts[key]=rows.length;skipped++;syncDoneChunks.push(key);continue;}
      const payload=syncVersion===null?{[key]:rows}:{[key]:rows,base_version:syncVersion};
      const data=await beFetch("/api/sync",{method:"POST",body:JSON.stringify(payload)});
      Object.assign(counts,data.counts||{});
      if(Number.isInteger(data.sync_version))syncVersion=data.sync_version;
      hashes[key]=h;
      if(key==="posts"&&personalPosts.some(p=>!p.server_id)){ /* learn the ids of new posts */
        let known=false;
        try{const now=await beFetch("/api/sync",{quietRead:true});known=now.sync_version===syncVersion;if(known)matchServerPosts(_arr(now.posts).filter(x=>x&&!x.workspace_id));}catch(e){}
        store.set("sm-posts",posts);
        rows.forEach((row,i)=>{row.server_id=personalPosts[i].server_id||null;});hashes[key]=await hashOf(JSON.stringify({[key]:rows}));
        if(known)remember(["posts"]);else{delete marks.posts;saveSyncMarks(marks);}
      }else remember(key==="library"?["library","media"]:key==="accounts"?["notes"]:[key]);
      saveSyncState();
      syncDoneChunks.push(key); /* Cycle 24 (633) */
    }
    syncDone("Saved to server");
    beStatus("Saved to server: "+plural(counts.posts||0,"personal post","personal posts")+", "+plural(counts.outreach||0,"outreach brand","outreach brands")+", "+plural(counts.bio||0,"bio link","bio links")+", "+plural(counts.library||0,"saved set","saved sets")
      +(skipped?". "+plural(skipped,"unchanged section was","unchanged sections were")+" not resent":"")
      +(hasDm&&!dmOk?". Comment to DM stays in this browser until your server is updated":"")
      +(teamCount?". "+plural(teamCount,"team post","team posts")+" were not synced; they are already in the server approval flow":"")
      +(personalPosts.some(p=>/^data:/.test(p.media||""))?". Photos added from your phone were not sent to the server; they stay in this browser":"")
      +". Theme is not synced to the server; it is included in backups."); /* Cycle 15 (405) */
    setLocalOwner();paintSyncBanner(true);
    toast("Data sent to the server");
  }catch(e){
    if(e.code==="sync_conflict"||e.code==="base_version_required")
      e.message="The server has newer data than this browser, so it was not overwritten. Choose Get data from server first. It shows what changes here before anything is replaced. Then send again.";
    /* Cycle 24 (633): aadha sync save ho gaya ho to sach wahi hai,
       poora fail nahi likha jata */
    if(syncDoneChunks.length){
      const msg="Part of the sync was saved ("+syncDoneChunks.join(", ")
        +"), then it stopped at the "+(syncCurrentChunk||"next")+" section: "+e.message
        +". Push again; saved sections will not be resent.";
      beStatus(msg);toast(msg);
    }else{beStatus("Failed: "+e.message);toast(e.message);}
  }
}
async function backendPull(btn){return withBusy(btn,()=>backendPullInner());}
async function backendPullInner(){
  setBackendUrlFromInput();
  if(!backend.token)return toast("Log in first");
  try{
    const d=await beFetch("/api/sync");
    if(!d||typeof d!=="object"||Array.isArray(d))throw new Error("The server returned data in an unexpected format");
    const teamPosts=posts.filter(p=>p.workspace_id);
    // Cycle 12 (328): server jawab mein jo hisa hai hi nahi (purana
    // backend), wo yahan ka data nahi urata. Sirf aya hua hisa badalta hai.
    const hasPosts=Array.isArray(d.posts),hasOutreach=Array.isArray(d.outreach),
      hasStats=Array.isArray(d.stats),hasBio=Array.isArray(d.bio);
    const owner=localOwnerScope(),foreign=!!owner&&owner!==syncScope(),marks=readSyncMarks();
    if(!foreign&&!d.sync_version&&localDataTotal()&&[d.posts,d.outreach,d.stats,d.bio,d.library,d.inbox,d.accounts].every(v=>!_arr(v).length)){
      beStatus("The server has no data for this account yet, so nothing was changed here. Choose Send data to server to copy the data of this browser to it.");
      return toast("Nothing on the server yet. Your data is unchanged");}
    const serverPosts=_arr(d.posts).filter(x=>x&&!x.workspace_id),mine=foreign?new Map():matchServerPosts(serverPosts);
    let newPersonal=sanitizePosts(serverPosts.map(x=>{const old=mine.get(x.id);return Object.assign({},x,keepLocalParts(x,old),{id:old?old.id:uid(),server_id:x.id});}));
    const newOutreach=sanitizeOutreach(_arr(d.outreach).map(o=>Object.assign({},o,{from:o.from_account||o.from||""})));
    const newStats=sanitizeStats(d.stats);
    const newBio=sanitizeBio(d.bio);
    const counts="On the server: "+plural(newPersonal.length,"personal post","personal posts")+", "
      +plural(newOutreach.length,"outreach brand","outreach brands")+", "
      +plural(newStats.length,"analytics record","analytics records")+", "
      +plural(newBio.length,"bio link","bio links")+".\n"
      +"In this browser: "+plural(posts.filter(p=>!p.workspace_id).length,"personal post","personal posts")+", "
      +plural(outreach.length,"outreach brand","outreach brands")+", "
      +plural(stats.length,"analytics record","analytics records")+", "
      +plural(bio.length,"bio link","bio links")+".";
    const newInbox=foreign?sanitizeInbox(d.inbox):keepInboxExtras(sanitizeInbox(d.inbox));
    let newNotes=notes,newConnected=connected,skippedNotes=0;
    if(Array.isArray(d.accounts)){
      newNotes={};newConnected={};
      d.accounts.forEach(a=>{
        if(!a||typeof a!=="object")return;
        /* Cycle 23 (621): note ka milan @ aur baray chhotay harf par nahi rukta */
        const normH=h=>String(h||"").trim().replace(/^@+/,"").normalize("NFC").toLowerCase(); /* Cycle 27 (705) */
        const j=PLATFORMS.findIndex(x=>basePlatform(x.name)===a.platform&&normH(x.user)===normH(a.handle));
        if(j>=0)newNotes[j]=_str(a.note,500);
        else if(a.note)skippedNotes++;
        if(a.connected)newConnected[connKey(a.platform,a.handle)]=true;
      });
      // Asal connections ka haal accounts wali purani nishaan se upar hai
      connections.forEach(c=>{newConnected[connKey(c.platform,c.handle)]=c.status==="connected";});
    }
    /* the server has no "hidden" for a link, and no folder or caption type for a saved set */
    const off=new Set(foreign?[]:bio.filter(b=>b.hidden).map(b=>bioKey(b.url))),mySets=new Map(foreign?[]:customItems.map(x=>[SYNC_ROWS.library.key(x),x]));
    const libRows=_arr(d.library).filter(x=>x&&typeof x==="object");
    const isMedia=x=>(x.kind==="media"||(x.kind==="note"&&String(x.name||"").startsWith("Media: ")))&&safeUrl(x.content); /* Cycle 17 (456): purana note wala tareeqa bhi parha jata hai */
    const newMedia=sanitizeMedia(libRows.filter(isMedia).map(x=>({name:x.kind==="media"?String(x.name):String(x.name).slice(7),url:x.content}))); /* Cycle 17 (456) */
    const newSets=sanitizeCustom(libRows.filter(x=>!isMedia(x)).map(x=>{const old=mySets.get(normEnum38(x.kind,["hashtag","prompt","template","note","media"],"hashtag")+"\n"+normSearch(String(x.name||"").trim()));return{...x,use:old?.use,folder:old?.folder};}));
    const hasInbox=Array.isArray(d.inbox),hasLibrary=Array.isArray(d.library),fresh={...(hasPosts?{posts:newPersonal}:{}),
      ...(hasOutreach?{outreach:foreign?newOutreach:keepOutreachExtras(newOutreach)}:{}),...(hasInbox?{inbox:newInbox}:{}),...(hasLibrary?{library:newSets,media:newMedia}:{}),
      ...(hasBio?{bio:newBio.map(b=>off.has(bioKey(b.url))?{...b,hidden:true}:b)}:{}),...(hasStats?{stats:newStats}:{}),...(Array.isArray(d.accounts)?{notes:SYNC_ROWS.notes.rows(newNotes)}:{})};
    const merged=Object.fromEntries(Object.entries(fresh).map(([k,rows])=>[k,mergeSynced(k,rows,marks,foreign)]));
    const list=pick=>Object.entries(merged).map(([k,m])=>[pick(m),SYNC_ROWS[k]]).filter(x=>x[0]).map(([n,w])=>plural(n,w.one,w.many)).join(", ");
    const kept=list(m=>m.kept),both=list(m=>m.both.length),lost=list(m=>m.lost);
    if(!(await askConfirm(counts+"\nServer data will replace the personal data in this browser."
      +(teamPosts.length?" Team posts will be kept.":"")
      +(kept?"\nStays, because it was added or changed here and is not on the server yet: "+kept+".":"")
      +(both?"\nChanged here and on the server: "+both+". The server version is used"+(merged.posts?.both.length?", and your version of a post is kept as a draft":"")+".":"")
      +(lost?"\nWarning: not on the server, so it will be removed here: "+lost+".":"")
      +"\nContinue?")))return;
    const undo=["sm-sync-rows","sm-sync-hashes","sm-local-owner"].map(k=>[k,localStorage.getItem(k)]),snapshot=snapshotAll();
    if(hasPosts){
      if(!foreign)merged.posts.own.forEach(p=>{p.server_id=null;});
      const copies=merged.posts.both.map(p=>{const c=Object.assign(clonePost(p),{id:uid(),server_id:null,status:"draft"});addHistory(c,"Your version from this browser. The server had a newer one");return c;});
      newPersonal=[...merged.posts.rows,...copies];}
    if(hasPosts)posts=[...newPersonal,...teamPosts];
    if(hasOutreach)outreach=dedupeIds(merged.outreach.rows);
    if(hasStats)stats=merged.stats.rows;
    if(hasBio)bio=merged.bio.rows;
    notes=merged.notes?Object.fromEntries(merged.notes.rows.map(x=>[x.i,x.note])):newNotes;connected=sanitizeConnected(newConnected); /* Cycle 29 (746) */
    if(hasInbox)inbox=dedupeIds(merged.inbox.rows);
    if(hasLibrary){mediaLinks=merged.media.rows;customItems=merged.library.rows;}
    if(!saveAll()){restoreAll(snapshot);saveAll();renderAll();
      beStatus("Server data arrived but could not be saved in this browser. Your previous data was restored");
      setSync("err","Save failed. Previous local data is safe");return;}
    // Cycle 12 (329): sync version tab yaad hota hai jab data asal
    // mein save ho jaye. Pehle save fail honay par bhi naya version
    // lag jata tha aur agla push puranay local data se server ka
    // naya data ura deta tha, 409 bhi nahi ata tha.
    try{localStorage.setItem("sm-sync-hashes",JSON.stringify({scope:backend.url+"|"+(backend.email||""),map:{},version:Number.isInteger(d.sync_version)?d.sync_version:null}))}catch(e){}
    saveSyncMarks(Object.fromEntries(Object.entries(fresh).map(([k,rows])=>[k,toMarks(k,markRows(k,rows))])));
    if(foreign){resetEditUI();resetComposerSettings();document.getElementById("p-text").value="";clearComposerDraftStorage();paintDraftState();} /* the text belongs to someone else */
    renderAll();renderAccountSelect();
    syncDone("Data pulled from server");
    beStatus("Data pulled from server: "+plural(serverPosts.length,"personal post","personal posts")+", "+plural(newOutreach.length,"outreach brand","outreach brands")
      +(teamPosts.length?". "+plural(teamPosts.length,"team post","team posts")+" kept":"")
      +(kept?". Only in this browser until you choose Send data to server: "+kept:"")
      +(both?". Changed on both sides, server version used: "+both:"")
      +(skippedNotes?". "+plural(skippedNotes,"note","notes")+" did not match any account and were skipped rather than applied to the wrong account":""));
    setLocalOwner();paintSyncBanner(true);
    toast("Server data applied",()=>{restoreAll(snapshot);undo.forEach(([k,v])=>{try{v===null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch(e){}});
      saveAll();renderAll();renderAccountSelect();paintSyncBanner();beStatus("Your data from before is back. Nothing was changed on the server.");});
  }catch(e){beStatus("Failed: "+e.message);toast(e.message);}
}
(function initBackend(){
  /* Scan fix: purana save shuda http://[::1] address load par hi
     127.0.0.1 ban jata hai, warna health check aur har fetch CSP
     se rukta rehta tha. Host badla hai is liye agli dafa server ki
     tasdeeq dobara hogi, token wahi rehta hai (wahi machine hai). */
  if(/^http:\/\/\[::1\]/i.test(backend.url||"")){
    backend.url=backend.url.replace(/^http:\/\/\[::1\]/i,"http://127.0.0.1");beSave();}
  const u=document.getElementById("be-url"),e=document.getElementById("be-email");
  if(u&&backend.url)u.value=backend.url;
  if(e&&backend.email)e.value=backend.email;
  if(backend.token){beStatus("Backend login saved: "+(backend.email||"")+" ("+backend.url+"). The data in this browser may be out of date. Use Get data from server below to bring in the server copy.");
    paintSyncBanner();loadConnections();loadTeam();loadPublishQueue();}
  syncIdle();
  let healthBusy=false;
  setInterval(()=>{if(backend.token&&backend.url&&!document.hidden&&!healthBusy){
    healthBusy=true;
    fetch(backend.url.trim().replace(/\/+$/,"")+"/health",{signal:AbortSignal.timeout(10000)}).then(r=>{
      if(r.ok){if(currentSection!=="queue")loadPublishQueue(); /* a post that failed meanwhile shows in the bell */
        const t=document.getElementById("sync-text");
        if(t&&/not responding|could not reach/i.test(t.textContent))syncIdle();}
      else setSync("err","Backend is not responding");})
    .catch(()=>setSync("err","Could not reach the backend. Local data is safe"))
    .finally(()=>{healthBusy=false;});
  }},120000);
})();
/* ---- WhatsApp: shared inbox (whatsapp-inbox.js mounts at #wa-inbox-mount) and the companion service address ---- */
const WA_DEFAULT_URL="http://localhost:4000";
const WA_LOCAL_HOSTS=["localhost","127.0.0.1"];
function cleanWaUrl(v){
  try{const u=new URL(String(v||"").trim());
    if(!/^https?:$/.test(u.protocol)||u.username||u.password||u.href.includes("?")||u.href.includes("#"))return "";
    if(u.protocol==="http:"&&!["localhost","127.0.0.1"].includes(u.hostname))return "";
    return u.origin+u.pathname.replace(/\/+$/,"");}catch(e){return "";}
}
function waUrl(){return cleanWaUrl(store.get("sm-whatsapp-url",""))||WA_DEFAULT_URL;}
/* The page is built here, not in index.html, to keep that file under its byte budget. The inbox itself mounts at #wa-inbox-mount. */
(function buildWhatsappPage(){
  const sec=document.getElementById("s-whatsapp"),mount=document.getElementById("wa-inbox-mount");if(!sec||!mount)return;
  mount.insertAdjacentHTML("beforebegin",'<h2 class="pagetitle"><span class="plat-select-ico wa-title-ico" id="wa-title-ico" aria-hidden="true"></span>WhatsApp</h2>'
    +'<p class="sub">One shared inbox for every customer conversation.</p>');
  const card=(t,d)=>'<div class="item"><div class="main"><div class="title">'+t+'</div><div class="desc">'+d+'</div></div></div>';
  sec.insertAdjacentHTML("beforeend",
    '<details id="wa-companion" class="wa-companion"><summary>Companion service setup</summary>'
    +'<div class="wa-setup" data-wa-state="unchecked"><div class="wa-setup-head"><div><h2>Check service</h2>'
    +'<p class="hintline">Saving this URL checks service reachability only. It does not connect the workspace inbox or verify your WhatsApp number.</p></div>'
    +'<div id="wa-ready-action"></div></div>'
    +'<div class="row row-end"><div class="grow2-200"><label class="flabel" for="wa-url">Service URL</label>'
    +'<input id="wa-url" type="url" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="WhatsApp service URL" placeholder="http://localhost:4000"></div>'
    +'<button type="button" class="btn" data-act="saveWhatsAppUrl" data-ev="click" data-args=\'["$this"]\'>Save and check</button>'
    +'<button type="button" class="ghost" data-act="checkWhatsApp" data-ev="click" data-args=\'["$this"]\'>Check again</button></div>'
    +'<div class="desc statusline" id="wa-status" role="status">Status not checked</div><div class="list" id="wa-facts"></div></div>'
    +'<details class="wa-guide" id="wa-setup-guide"><summary>Set up the WhatsApp tool</summary><ol class="steps">'
    +'<li>In a terminal, open the tool folder: <code>cd whatsapp-tool</code></li>'
    +'<li><code>npm install</code>, then <code>npm run build</code></li>'
    +'<li>Copy <code>apps/api/.env.example</code> to <code>apps/api/.env</code> and set <code>OWNER_EMAIL</code>, <code>OWNER_PASSWORD</code> and <code>JWT_SECRET</code> in that file</li>'
    +'<li><code>npm start</code>. The dashboard opens at <code>http://localhost:4000</code>.</li>'
    +'<li>Ask the OmniSocial server administrator to bind the companion installation to the selected workspace. Keep the service key on the server, never in the browser.</li>'
    +'<li>In the companion dashboard, connect and verify your WhatsApp Business number through Meta Cloud API before using live messaging.</li></ol>'
    +'<div id="wa-manual-action"><a class="ghost" id="wa-open" href="http://localhost:4000/" target="_blank" rel="noopener noreferrer">Open dashboard</a></div></details>'
    +'<details class="wa-guide"><summary>What the companion inbox can do</summary><div class="list">'
    +card("Owner inbox","Once the workspace is set up, authorized teammates can read and reply above. Use the companion dashboard for orders and automation settings.")
    +card("Reply drafts","In draft mode, approve replies before they are sent.")
    +card("Shopping in chat","Customers can browse products and build a cart in WhatsApp. Orders need your confirmation.")
    +card("Payment review","Compare the payment screenshot against the order amount and time. Orders need approval.")
    +card("Voice notes and photos","Review voice notes and match photos to your catalog.")
    +card("Manual takeover","Taking over pauses automation. A manual reply does not resume it. Resume allows the companion\u2019s configured rules again.")
    +card("Reply language","Set the reply language in the companion dashboard.")
    +'</div></details><p class="sub">Service reachability does not confirm a connected number or message delivery. See <code>whatsapp-tool/README.md</code> for details.</p></details>'
    +'<details class="wa-companion"><summary>Agent preferences on this device</summary><div class="panel formcard">'
    +'<div class="row mb4"><div class="grow200"><label class="flabel" for="wa-agent">Agent name</label><input id="wa-agent" aria-label="Agent name" placeholder="Name customers see"></div>'
    +'<div><label class="flabel" for="wa-limit">Daily message limit</label><input id="wa-limit" type="number" min="1" max="10000" inputmode="numeric" aria-label="Daily message limit" placeholder="e.g. 200" class="w170"></div></div>'
    +'<div class="row"><button type="button" class="btn" data-act="saveWhatsapp" data-ev="click">Save settings</button></div></div>'
    +'<p class="sub">Saved here for reference. Set the live values in the companion dashboard. A person can take over any chat.</p></details>'
    +'<p class="wa-related"><button type="button" class="plain" data-act="openSection" data-ev="click" data-args=\'["inbox"]\'>Open Messages</button> <span class="meta-text">Instagram, Facebook and other DMs are there.</span></p>');
})();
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
function renderWhatsapp(){
  const s=store.get("sm-whatsapp",{});const set=(id,val)=>{const el=document.getElementById(id);if(el&&document.activeElement!==el)el.value=val||"";};
  set("wa-agent",s.agent);set("wa-limit",s.limit);
  const base=waUrl(),url=document.getElementById("wa-url");
  if(url&&document.activeElement!==url&&document.querySelector(".wa-setup")?.dataset.waState!=="unsaved")url.value=base;
  const open=document.getElementById("wa-open");
  if(open){open.href=base+"/";open.textContent=WA_LOCAL_HOSTS.includes(new URL(base).hostname)?"Open local dashboard":"Open dashboard";}
}
function saveWhatsapp(){
  const g=id=>{const el=document.getElementById(id);return el?el.value.trim():"";};
  const limit=Math.min(10000,Math.max(0,parseInt(g("wa-limit"),10)||0));
  if(!store.set("sm-whatsapp",{...store.get("sm-whatsapp",{}),agent:g("wa-agent").slice(0,80),limit:limit||""}))return;
  toast("Agent preferences saved");
}
/* Connected comments page and the app bridge used by meta-inbox.js, yt-comments.js and listening.js. */
window.OmniAppHooks=Object.freeze({beFetch,getBackend:()=>backend,getWorkspaceId:()=>workspaceId,getSessionEpoch:()=>authEpoch});
(function buildCommentsPage(){
  const inboxEl=document.getElementById("s-inbox");
  const title=inboxEl?.querySelector(".pagetitle"),sub=inboxEl?.querySelector(".pagetitle ~ .sub");
  if(title&&sub&&!inboxEl.querySelector(".pagehead")){
    const head=document.createElement("div"),inner=document.createElement("div"),acts=document.createElement("div");
    head.className="pagehead inbox-pagehead";acts.className="inbox-head-actions";
    acts.innerHTML='<button type="button" class="btn small inbox-log-btn" id="in-log-toggle" aria-expanded="false" aria-controls="in-add" data-act="toggleInboxLog" data-ev="click" data-args=\'["dm"]\'>+ Log message</button>'
      +'<button type="button" class="ghost small" id="in-sources-jump" data-act="jumpInboxSources" data-ev="click" data-args=\'["dm"]\'>Connected sources</button>';
    title.before(head);head.append(inner,acts);inner.append(title,sub);
  }
  const addDet=document.getElementById("in-add");
  if(addDet){
    addDet.classList.add("inbox-log-drawer");
    addDet.addEventListener("toggle",()=>["in-log-toggle","cm-log-toggle"].forEach(id=>{const b=document.getElementById(id);
      if(b)b.setAttribute("aria-expanded",String(addDet.open&&!!b.closest(".section")?.contains(addDet)));}));
    addDet.querySelector('#in-kind option[value="comment"]').textContent="Comment";
    const add=addDet.querySelector('[data-act="addInbox"]');
    if(add&&!document.getElementById("in-post")){
      add.insertAdjacentHTML("beforebegin",'<div class="grow160" id="in-post-wrap" hidden><label class="flabel" for="in-post">Post</label><select id="in-post"></select><input id="in-post-other" autocomplete="off" maxlength="120" aria-label="First words of the post" placeholder="First words of the post" hidden></div>'
        +'<div class="grow160"><label class="flabel" for="in-when">Received on</label><input id="in-when" type="date"></div>');
      add.insertAdjacentHTML("afterend",'<button type="button" class="ghost" data-act="addInbox" data-ev="click" data-args="[true]">Add and log another</button>');
      document.getElementById("in-post").addEventListener("change",()=>{paintInboxLogForm();const o=document.getElementById("in-post-other");if(!o.hidden)o.focus();});
    }
  }
  const dmBar=inboxEl?.querySelector(".toolbar"),dmList=document.getElementById("inbox-list");
  if(inboxEl&&dmBar&&dmList&&!document.getElementById("inbox-workspace-dm")){
    const ws=document.createElement("div");ws.className="inbox-workspace";ws.id="inbox-workspace-dm";ws.dataset.threadOpen="false";
    const listPane=document.createElement("div");listPane.className="inbox-list-pane";
    const detailPane=document.createElement("div");detailPane.className="inbox-detail-pane";detailPane.id="inbox-detail-dm";detailPane.setAttribute("aria-live","polite");
    const dock=document.createElement("div");dock.className="inbox-sources-dock";dock.id="inbox-sources";
    dmBar.classList.add("inbox-list-toolbar");
    dmBar.before(ws);
    listPane.append(dmBar,dmList);
    ws.append(listPane,detailPane);
    ws.after(dock);
  }
  const section=document.createElement("section");
  section.id="s-comments";section.className="section";
  section.innerHTML='<div class="pagehead inbox-pagehead"><div><h2 class="pagetitle" id="comments-title" tabindex="-1">Comments</h2><p class="sub">Comments from every platform, with the post they belong to. Write the reply here, then post it there.</p></div><div class="inbox-head-actions"><button type="button" class="btn small inbox-log-btn" id="cm-log-toggle" aria-expanded="false" aria-controls="in-add" data-act="toggleInboxLog" data-ev="click" data-args=\'["comment"]\'>+ Log comment</button><button type="button" class="ghost small" id="comments-signin" data-act="openSettings" data-ev="click" data-args=\'[true]\' hidden>Sign in for Comments</button><button type="button" class="ghost small" id="cm-sources-jump" data-act="jumpInboxSources" data-ev="click" data-args=\'["comment"]\'>Sources &amp; listening</button></div></div><div class="inbox-rail" id="cm-rail" role="group" aria-label="Platforms"></div><div class="inbox-workspace" id="inbox-workspace-comment" data-thread-open="false"><div class="inbox-list-pane"><div class="toolbar inbox-list-toolbar"><input id="cm-search" type="search" autocapitalize="off" spellcheck="false" autocomplete="off" aria-label="Search comments" placeholder="Search comment, person, or post" data-act="debouncedRender" data-ev="input" data-args=\'["renderInbox"]\'><select id="cm-filter" aria-label="Filter comments by status" data-act="renderInbox" data-ev="change"><option value="">All statuses</option><option value="new">Unread</option><option value="read">Seen</option><option value="replied">Replied</option><option value="closed">Done</option></select><button type="button" class="ghost small" data-act="markAllSeen" data-ev="click" data-args=\'["comment"]\'>Mark all seen</button><span class="resultcount" id="cm-count" role="status"></span></div><div class="list" id="cm-list"></div></div><div class="inbox-detail-pane" id="inbox-detail-comment" aria-live="polite"></div></div><div class="inbox-sources-dock" id="comments-sources"></div>';
  inboxEl.after(section);
})();
function paintCommentsSignIn(){const b=document.getElementById("comments-signin");if(b)b.hidden=!!backend.token;}
function renderAll(){
  // Cycle 6 (124): saaray section har dafa nahi bante, sirf khula wala
  renderBackupNote();renderNavCounts();updateCount();renderPreview();updateBulkCount();
  const active=document.querySelector(".section.active");
  const name=active?active.id.replace("s-",""):"dashboard";
  ({dashboard:renderDash,queue:renderPosts,calendar:renderCal,outreach:renderOutreach,
    accounts:renderAccounts,connect:renderConnect,team:renderTeam,analytics:renderStats,inbox:renderInbox,competitors:renderCompetitors,whatsapp:renderWhatsapp,contacts:()=>window.OmniContacts?.render(),comments:()=>{paintCommentsSignIn();renderInbox();},campaigns:()=>window.OmniCampaigns?.render(),sites:()=>window.OmniSites?.render(),
    library:renderLibrary}[name]||(()=>{}))();
}
renderAll();
try{history.scrollRestoration="manual";}catch(e){}
if(!location.hash||!(applyInviteHash()||applyConnectHash()))openAddress(location.hash);
pageReady=true;paintAppNotice();
/* After a reload, pages built by other files only have their full height once everything has loaded */
{const from=pageState();if(from&&from.y)window.addEventListener("load",()=>{if(currentSection===from.page)window.scrollTo({top:from.y,behavior:"instant"});},{once:true});}
setInterval(()=>{if(document.hidden||!document.getElementById("s-dashboard").classList.contains("active"))return;
  // Cycle 9 (272): minute wala refresh focus aur khuli history band kar deta tha
  const dash=document.getElementById("s-dashboard");
  if(dash.contains(document.activeElement)&&document.activeElement!==document.body)return;
  if(dash.querySelector("details[open]"))return;
  renderDash();},60000);
const shortcutsDlg=document.getElementById("shortcuts");
document.getElementById("shortcuts-btn")?.addEventListener("click",()=>shortcutsDlg.showModal());
document.getElementById("shortcuts-close").addEventListener("click",()=>shortcutsDlg.close());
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
  if(k==="n"){e.preventDefault();openSection("composer");document.getElementById("p-text").focus();}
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
  document.querySelectorAll('#posts .item[data-post-id="'+id+'"],#dash-next .item[data-post-id="'+id+'"]').forEach(item=>{
    item.classList.toggle("selected",on);const box=item.querySelector(".pick");if(box)box.checked=on;});
  renderBulkBar();}
function clearSelect(){selectedPosts.clear();refreshPostViews();}
function clearQueueFilters(){document.getElementById("q-search").value="";recycleOnly=false;const rb=document.getElementById("q-recycle-btn");if(rb)rb.setAttribute("aria-pressed","false");["q-workspace","q-assignee"].forEach(id=>{const el=document.getElementById(id);if(el)el.value="";});
  document.getElementById("q-filter").value="";document.getElementById("q-platform").value="";renderPosts();}
function bulkStatus(status){
  const ids=[...selectedPosts].filter(id=>posts.some(p=>p.id===id));
  if(!ids.length)return;
  const snap=JSON.parse(JSON.stringify(posts));
  let done=0,skipped=0,pastReady=0; /* Cycle 25 (660) */
  const skipWhy={date:0,limit:0,future:0,comment:0}; /* Cycle 17 (472) + Cycle 28 (722) */
  let teamSkipped=0,same=0;
  const recycleCopies=[];let recycleFull=0; /* Cycle 37 (910) */
  ids.forEach(id=>{const p=posts.find(x=>x.id===id);
    if(p.workspace_id){teamSkipped++;return;}
    if(status==="ready"&&!p.date){skipped++;skipWhy.date++;return;}
    /* Cycle 15 (410): limit se lambi post bulk mein ready/posted
       nahi hoti, warna sync aur scheduler dono par girti thi */
    if((status==="ready"||status==="posted")
      &&charCount(effectiveVariant(p))>(LIMITS[p.platform]||70000)) /* Cycle 19 (501) */{skipped++;skipWhy.limit++;return;}
    if((status==="ready"||status==="posted")&&charCount(p.comment||"")>Math.min(5000,LIMITS[p.platform]||5000)){skipped++;skipWhy.comment++;return;} /* Cycle 28 (722) */
    if(status==="posted"&&p.date&&(p.date>todayInTz(p.timezone)||(p.time&&postDueMs(p)>Date.now()))){skipped++;skipWhy.future++;return;} /* Cycle 13 (352) + 15 (399) + Cycle 27 (692) */
    const wasPosted=p.status==="posted";
    if(p.status===status){same++;return;}
    if(status!=="posted")delete p.live_url;
    if(status==="ready"&&postDueMs(p)<=Date.now())pastReady++; /* Cycle 25 (660) */
    p.status=status;done++;
    if(status==="posted"&&!p.date)p.date=todayInTz(p.timezone); /* Cycle 21 (564) */
    // Cycle 10 (294): bulk posted par bhi history aur recycle copy
    // waisi hi banti hai jaisi aik post par banti hai
    addHistory(p,"Bulk status: "+STATUS_LABEL[status]);
    if(status==="posted"&&p.recycle&&!wasPosted){
      const target=addDaysISO(todayInTz(p.timezone),+p.recycle); /* Cycle 33 (832) */
      if(target&&posts.length+recycleCopies.length>=5000)recycleFull++; /* Cycle 37 (910) */
      else if(target&&!posts.some(x=>x.id!==p.id&&x.status==="draft"&&x.platform===p.platform&&x.text===p.text&&x.date===target&&sameAccount(x.account,p.account) /* Cycle 30 (756) */)
          &&!recycleCopies.some(x=>x.platform===p.platform&&x.text===p.text&&x.date===target&&sameAccount(x.account,p.account))) /* Cycle 30 (756) */
        recycleCopies.push(Object.assign(clonePost(p),{id:uid(),order:nextOrder()+recycleCopies.length,
          status:"draft",date:target,server_id:null,workspace_id:null,workspace_name:""}));
    }});
  const why=[skipWhy.date?skipWhy.date+" with no date":"",skipWhy.limit?skipWhy.limit+" over the character limit":"",skipWhy.future?skipWhy.future+" scheduled in the future":"",skipWhy.comment?skipWhy.comment+" with a first comment that is too long":""].filter(Boolean).join(", "); /* Cycle 17 (472) */
  if(!done)return toast(skipped?"No status was changed. Skipped: "+why:teamSkipped?"Team post status cannot be changed in bulk. Use the approval flow":"These posts are "+STATUS_LABEL[status]+" already");
  posts.push(...recycleCopies);
  if(!store.set("sm-posts",posts)){posts=snap;return;}
  const changed=new Set(ids),copies=new Set(recycleCopies.map(x=>x.id));
  selectedPosts.clear();refreshPostViews();
  toast(plural(done,"post","posts")+" marked as "+STATUS_LABEL[status]
    +(skipped?". "+plural(skipped,"post","posts")+" skipped ("+why+")":"")
    +(pastReady?". "+(pastReady===1?"1 post was already past its scheduled time and is due now":pastReady+" posts were already past their scheduled time and are due now"):"") /* Cycle 25 (660) */
    +(recycleFull?". The queue is at the 5,000 limit, so "+plural(recycleFull,"recycled copy","recycled copies")+" could not be created":"") /* Cycle 37 (910) */
    +(teamSkipped?". "+plural(teamSkipped,"team post","team posts")+" unchanged; their status changes through approval":""),()=>{
    const old=new Map(snap.filter(x=>changed.has(x.id)).map(x=>[x.id,x]));
    posts=posts.filter(x=>!copies.has(x.id)).map(x=>old.get(x.id)||x);
    if(store.set("sm-posts",posts))refreshPostViews();});}
function bulkCopy(){
  const sel=posts.filter(p=>selectedPosts.has(p.id));
  if(!sel.length)return;
  copyText(sel.map(p=>"--- "+p.platform+(p.date?" "+p.date:"")+" ---\n"+effectiveVariant(p)+ /* Cycle 19 (501) */(p.comment?"\nFirst comment: "+sliceChars(p.comment,Math.min(5000,LIMITS[p.platform]||5000)):"")).join("\n\n"), /* Cycle 15 (410) + Cycle 28 (723) */
    plural(sel.length,"post","posts")+" copied");}
async function bulkDelete(){
  const ids=new Set([...selectedPosts].filter(id=>posts.some(p=>p.id===id)));
  if(!ids.size)return;
  // Cycle 9 (260): team post sirf yahan se delete hoti thi, server par
  // reh jati thi aur wapis aa jati thi. Bulk mein team post nahi urti.
  const teamIds=new Set([...ids].filter(id=>{const p=posts.find(x=>x.id===id);return p&&p.workspace_id;}));
  const personalIds=new Set([...ids].filter(id=>!teamIds.has(id)));
  if(!personalIds.size)return toast("Team posts cannot be deleted in bulk. Delete them one by one through the approval flow");
  const hiddenCount=[...personalIds].filter(id=>!lastVisiblePostIds.has(id)).length;
  if(!(await askConfirm("Delete "+plural(personalIds.size,"post","posts")+"?"
    +(hiddenCount?" "+hiddenCount+" of them are hidden by the current filter and will also be deleted.":"")
    +(teamIds.size?" "+plural(teamIds.size,"team post","team posts")+" will not be deleted; they are on the server.":"")
    +" Undo will be available briefly after deletion.")))return;
  const snap=JSON.parse(JSON.stringify(posts));
  const removedPosts=posts.filter(p=>personalIds.has(p.id));
  posts=posts.filter(p=>!personalIds.has(p.id));
  if(!store.set("sm-posts",posts)){posts=snap;return;}
  selectedPosts.clear();refreshPostViews();
  // Cycle 12 (337): Undo sirf uri hui posts wapis lata hai, beech
  // mein bani nayi posts nahi urtin
  toast(plural(personalIds.size,"post deleted","posts deleted")
    +(teamIds.size?". "+plural(teamIds.size,"team post","team posts")+" not deleted; they are on the server":""),()=>{
    const have=new Set(posts.map(x=>x.id));
    posts.push(...removedPosts.filter(x=>!have.has(x.id)));
    if(store.set("sm-posts",posts))refreshPostViews();});}
function closeMoreMenus(focusBtn){
  document.querySelectorAll(".more-menu").forEach(m=>m.hidden=true);
  document.querySelectorAll('[aria-haspopup="menu"]').forEach(b=>b.setAttribute("aria-expanded","false"));
  if(focusBtn)focusBtn.focus({preventScroll:true});
}
function toggleMore(btn,id){
  const menu=btn.parentElement.querySelector(".more-menu");
  const open=!menu.hidden;
  closeMoreMenus();
  menu.hidden=open;btn.setAttribute("aria-expanded",String(!open));
  if(!menu.hasAttribute("aria-label"))menu.setAttribute("aria-label",btn.getAttribute("aria-label")||"More actions");
  if(!open){menu.classList.remove("opens-up","opens-end");menu.style.removeProperty("--menu-max");
    /* It stays between the top bar and the tab bar: upwards near the bottom edge, and it scrolls inside when neither side has room */
    const tabs=document.getElementById("bottomnav").getBoundingClientRect(),b=btn.getBoundingClientRect(),box=menu.getBoundingClientRect();
    const down=(tabs.height?tabs.top:window.innerHeight)-b.bottom-12,up=b.top-(tabs.height?(window.innerWidth>760?84:68):12);
    if(menu.scrollHeight>down&&up>down)menu.classList.add("opens-up");
    menu.style.setProperty("--menu-max",Math.max(96,Math.floor(menu.classList.contains("opens-up")?up:down))+"px");
    if(box.left<8)menu.classList.add("opens-end");
    const first=menu.querySelector("button");if(first)first.focus({preventScroll:menu.classList.contains("opens-up")});}
}
document.addEventListener("click",e=>{
  const item=e.target.closest(".more-menu [role=menuitem]");
  if(item)closeMoreMenus(item.closest(".more-menu").parentElement.querySelector('[aria-haspopup="menu"]')); /* the choice is made: the menu closes and focus returns to its button */
  else if(!e.target.closest(".acts"))closeMoreMenus();
});
document.addEventListener("keydown",e=>{
  const menu=document.querySelector(".more-menu:not([hidden])");
  if(!menu)return;
  const btn=menu.parentElement.querySelector('[aria-haspopup="menu"]');
  const items=[...menu.querySelectorAll("button")];
  const i=items.indexOf(document.activeElement);
  if(e.key==="Escape"){e.preventDefault();closeMoreMenus(btn);}
  else if(e.key==="ArrowDown"){e.preventDefault();items[(i+1)%items.length].focus();}
  else if(e.key==="ArrowUp"){e.preventDefault();items[(i-1+items.length)%items.length].focus();}
  else if(e.key==="Tab"){closeMoreMenus();}
});
/* A list draws itself again after an action, and the button that was just pressed goes away with the old rows. The
   keyboard would then start again at the top of the page. This puts it back on the same button in the new rows, else
   on the one that took its place, else on the page title. */
(()=>{
  const USE="button,a[href],input:not([type=hidden]),select,textarea,summary,[tabindex]",NEXT="button,a[href],summary,select";
  const seen=e=>e.isConnected&&!e.disabled&&e.getClientRects().length>0&&getComputedStyle(e).visibility!=="hidden"&&!e.closest("[inert]");
  const same=e=>e.tagName+JSON.stringify(e.dataset)+(e.getAttribute("aria-label")||e.textContent||"").replace(/[\d\s]+/g," ").trim().slice(0,60);
  const layer=()=>[...document.querySelectorAll("dialog[open]")].pop()||null;
  let onPage=null,inDialog=null;
  document.addEventListener("focusin",e=>{const el=e.target;if(!el.matches||!el.matches(USE)||el.closest("#toast"))return;
    const rec={el,id:el.id,fkey:el.dataset.fkey||"",same:same(el),up:[],box:el.closest("dialog,.section")};
    for(let a=el.parentElement;a&&a!==document.body;a=a.parentElement){rec.up.push([a,[...a.querySelectorAll(NEXT)].indexOf(el)]);if(a===rec.box)break;}
    if(el.closest("dialog"))inDialog=rec;else onPage=rec;});
  document.addEventListener("pointerdown",e=>{if(!e.target.closest||!e.target.closest(USE+",label"))onPage=inDialog=null;});
  function back(){
    const a=document.activeElement;if(a&&a!==document.body&&a!==document.documentElement)return;
    const top=layer(),rec=top?inDialog:onPage,root=top||document.querySelector(".section.active");
    if(!rec||!root||(top&&rec.box!==top))return;
    if(rec.el.isConnected&&rec.el.disabled)return; /* it is saving; looked at again when it is ready */
    const all=[...(rec.box?root:document).querySelectorAll(USE)].filter(seen);
    let to=seen(rec.el)?rec.el:(rec.id&&all.find(x=>x.id===rec.id))||(rec.fkey&&all.find(x=>x.dataset.fkey===rec.fkey))||all.find(x=>same(x)===rec.same);
    if(!to&&(top||rec.box===root)){const near=rec.up.find(([x,i])=>x.isConnected&&i>=0&&[...x.querySelectorAll(NEXT)].some(seen));
      if(near){const left=[...near[0].querySelectorAll(NEXT)];to=left.slice(near[1]).find(seen)||left.slice(0,near[1]).reverse().find(seen);}}
    if(!to){to=root.querySelector(":is(h1,h2,h3,.pagetitle)");if(to&&!to.hasAttribute("tabindex"))to.tabIndex=-1;}
    if(to)to.focus({preventScroll:true});
  }
  let timers=[];const soon=()=>{timers.forEach(clearTimeout);timers=[0,300,1200].map(ms=>setTimeout(back,ms));};
  ["click","change","close"].forEach(t=>document.addEventListener(t,soon,true));
  document.addEventListener("keydown",e=>{if(e.key==="Escape"||e.key==="Delete")soon();},true);
  new MutationObserver(()=>{if((onPage||inDialog)&&document.activeElement===document.body)back();}).observe(document.body,{childList:true,subtree:true});
})();
function skeletonRows(){return '<div class="skel" aria-hidden="true"><i></i><i></i></div>'.repeat(3)+
  '<p class="sr-only" role="status">Loading</p>';}
function errorRow(title,msg,retry){
  return '<div class="errbox"><b>'+esc(title)+'</b> '+esc(msg)+
  '<div class="emptyact"><button type="button" class="ghost" data-act="'+esc(retry)+'" data-ev="click">Try again</button></div></div>';}

// Onboarding: sirf jab kaam baqi ho, phir ghayab
function renderOnboard(){
  const box=document.getElementById("onboard");if(!box)return;
  let dismissed=false;try{dismissed=localStorage.getItem("sm-onboard-done")==="1"}catch(e){}
  // Issue 22/164: local nishaan asal connection nahi. Backend mode mein
  // provider-confirmed connection par done; local mein qadam nishaan ke
  // saath bhi khula rehta hai aur sach likha ata hai.
  const realConnected=!!backend.token&&connections.some(c=>c.status==="connected");
  const localMark=!backend.token&&connectedAccountCount()>0;
  const steps=[
    {done:realConnected||localMark,title:"Connect an account",sub:localMark?"Marked locally only. Log in so the backend confirms it.":"Approve on the platform screen. Password stays out.",btn:"Connect",go:"connect"},
    {done:posts.length>0,title:"Write your first post",sub:"Caption, platform, account. Preview checks the limit.",btn:"Write a post",go:"composer"},
    {done:posts.some(p=>p.status==="ready"||p.status==="posted"),title:"Give it a date",sub:"Pick a time, mark Ready. Due today shows first.",btn:"Open queue",go:"queue"}];
  if(steps.every(x=>x.done)){box.innerHTML="";return;}
  if(dismissed){box.innerHTML='<p class="hintline">Getting-started steps are hidden. '
    +'<button type="button" class="plain" data-act="reopenOnboard" data-ev="click">Show again</button></p>';return;}
  box.innerHTML=`<div class="onboard"><h2>Three steps to a working queue</h2>
    <ol>${steps.map((x,i)=>`<li class="${x.done?"done":""}"><span class="stepnum" aria-hidden="true">${x.done?"✓":i+1}</span><div class="step"><b>${esc(x.title)}</b><span>${esc(x.sub)}</span></div>
      ${x.done?'<span class="done-mark">Done</span>':`<button type="button" class="ghost small" data-act="openSection" data-ev="click" data-args='["${escArg(x.go)}"]'>${esc(x.btn)}</button>`}</li>`).join("")}</ol>
    <div class="row mt4"><button type="button" class="plain" data-act="skipOnboard" data-ev="click">Skip for now</button></div></div>`;
}
function skipOnboard(){try{localStorage.setItem("sm-onboard-done","1")}catch(e){}renderOnboard();}
function reopenOnboard(){try{localStorage.removeItem("sm-onboard-done")}catch(e){}renderOnboard();}

// Composer platform chips: aam platform pehle, baqi "Saaray" ke peeche
const COMMON_PLATFORMS=["Instagram","LinkedIn Profile","Facebook Page","YouTube","TikTok","X (Twitter)","Threads"];
function selectedPlatforms(){
  const cur=document.getElementById("p-platform").value;
  const cross=window.__crossSelection?window.__crossSelection():[];
  return [cur,...cross.filter(n=>n!==cur)];
}
function renderPlatformChips(){
  const box=document.getElementById("platform-chips");if(!box)return;
  const sel=selectedPlatforms(),cur=sel[0];
  const label=document.getElementById("platform-dd-label");
  if(label)label.textContent=sel.length>2?sel.slice(0,2).join(", ")+" +"+(sel.length-2):sel.join(", ");
  const count=document.getElementById("platform-dd-count");
  if(count){count.textContent=sel.length+" selected";count.hidden=sel.length<2;}
  window.__pillPop=null;
  box.innerHTML=sel.map(n=>`<span class="sel-chip">${platIcon(n,"on-violet")}${esc(n)}${(n===cur?(document.getElementById("p-account")||{}).value:defaultAccountFor(n))?' <span class="sel-chip-acct">'+esc(n===cur?document.getElementById("p-account").value:defaultAccountFor(n))+"</span>":""}${n===cur?' <em>Main</em>':""}<button type="button" aria-label="Remove ${esc(n)}" data-remove-platform="${esc(n)}">\u00d7</button></span>`).join("");
  box.querySelectorAll("[data-remove-platform]").forEach(b=>b.addEventListener("click",()=>{
    if(window.__togglePlatformSelection)window.__togglePlatformSelection(b.dataset.removePlatform);}));
}
/* The live preview sits beside the caption on wide screens and right under it on phones. */
(function(){const box=document.querySelector("#s-composer .previewbox"),side=document.getElementById("pv-slot-side"),low=document.getElementById("pv-slot-mobile");
  if(!box||!side||!low)return;const mq=matchMedia("(max-width:900px)");
  const place=()=>{(mq.matches?low:side).appendChild(box);};place();
  mq.addEventListener?mq.addEventListener("change",place):mq.addListener(place);})();
function togglePlatformDropdown(force){
  const panel=document.getElementById("platform-dd-panel"),btn=document.getElementById("platform-dd-btn");
  if(!panel||!btn)return;
  const open=force!==undefined?force:panel.hidden;
  panel.hidden=!open;btn.setAttribute("aria-expanded",String(open));
  if(open){if(window.__renderCross)window.__renderCross();
    const q=document.getElementById("platform-search");if(q)q.focus();}
}
document.getElementById("platform-dd-btn")?.addEventListener("click",e=>{e.stopPropagation();togglePlatformDropdown();});
document.getElementById("platform-dd-panel")?.addEventListener("click",e=>e.stopPropagation());
document.addEventListener("click",()=>togglePlatformDropdown(false));
document.addEventListener("keydown",e=>{if(e.key!=="Escape")return;const panel=document.getElementById("platform-dd-panel"),inside=panel&&panel.contains(document.activeElement);
  togglePlatformDropdown(false);if(inside)document.getElementById("platform-dd-btn")?.focus();});
document.getElementById("platform-dd-panel")?.addEventListener("focusout",e=>{const to=e.relatedTarget;if(to&&!to.closest("#platform-dd-panel,#platform-dd-btn"))togglePlatformDropdown(false);});
document.getElementById("platform-search")?.addEventListener("input",()=>{
  if(window.__renderCross)window.__renderCross();});
function pickPlatform(name){
  const sel=document.getElementById("p-platform");sel.value=name;
  try{const r=[name,...JSON.parse(localStorage.getItem("sm-recent-platforms")||"[]").filter(x=>x!==name)].slice(0,4);
    localStorage.setItem("sm-recent-platforms",JSON.stringify(r));}catch(e){}
  previewPlatform=null;renderAccountSelect();updateCount();renderPreview();renderPlatformChips();
  if(window.__renderCross)window.__renderCross();
  saveComposerDraft();
}
fillOutreachFrom();
function addTagSet(el){
  const c=document.getElementById("p-comment");
  const have=new Set(c.value.split(/\s+/).filter(Boolean));
  const add=el.dataset.t.split(/\s+/).filter(t=>!have.has(t));
  if(!add.length)return toast("These hashtags are already added");
  const joined=(c.value.trim()?c.value.trim()+" ":"")+add.join(" ");
  const cLim=Math.min(5000,LIMITS[document.getElementById("p-platform").value]||5000); /* Cycle 23 (618) */
  if(charCount(joined)>cLim)return toast("The first comment would exceed "+cLim.toLocaleString("en")+" characters. Shorten it first"); /* Cycle 15 (416) */
  c.value=joined;
  c.dispatchEvent(new Event("input"));renderPreview();
  const total=tagsIn(document.getElementById("p-text").value+" "+joined).length,over=selectedPlatforms().find(p=>TAG_LIMITS[p]&&total>TAG_LIMITS[p]);
  toast("Hashtags added"+(over?". This post now has "+total+", and "+over+" allows "+TAG_LIMITS[over]:""));
}
renderPlatformChips();renderAccountSelect();renderComposerWorkspace();
// workspace sirf draft mein rehta hai, agli post par chup chaap nahi lagta

// Bottom nav + Aur sheet (mobile par roz ka kaam angoothay ke paas)
/* Same names, order and unread counts as the sidebar. Messages, Comments and WhatsApp are three separate places. */
const MORE_SECTIONS=[["inbox","Messages"],["comments","Comments"],["whatsapp","WhatsApp"],["calendar","Calendar"],["outreach","Brand outreach"],["contacts","Contacts"],["campaigns","Ads & Campaigns"],["sites","Sites & Funnels"],
  ["accounts","Accounts"],["connect","Connect accounts"],["analytics","Analytics"],["competitors","Competitors"],["team","My team"],["library","Library"],["settings","Settings"]];
/* Runs while the page is still loading too, so it only reads the page, never a constant declared further down. */
function paintMoreCounts(){
  let total=0;
  for(const out of document.querySelectorAll("#more-list [data-more-count]")){
    const src=document.getElementById(out.dataset.moreCount);
    const n=src&&src.classList.contains("alert")?parseInt(src.textContent,10)||0:0;
    out.textContent=n?String(n):"";out.hidden=!n;total+=n;
  }
  const mo=document.getElementById("more-open");if(!mo)return;
  mo.classList.toggle("has-new",total>0);
  mo.setAttribute("aria-label",total?"More sections, "+plural(total,"item","items")+" waiting":"More sections");
}
function syncBottom(name){
  const mark=(b,on)=>{if(on)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current");};
  document.querySelectorAll("#bottomnav button[data-s]").forEach(b=>{const on=b.dataset.s===name;b.classList.toggle("active",on);mark(b,on);});
  let inMore=false;
  document.querySelectorAll("#more-list [data-more]").forEach(b=>{const on=b.dataset.more===name;inMore=inMore||on;mark(b,on);});
  const mo=document.getElementById("more-open");if(mo){mo.classList.toggle("active",inMore);mark(mo,inMore);}
  const ready=posts.filter(p=>p.status==="ready").length;
  const bn=document.getElementById("bn-queue");if(bn)bn.textContent=ready?ready+" ready":"";
  const bd=document.getElementById("bn-due");const due=dueCount();
  if(bd)bd.textContent=due?due+" outreach due":"";
  paintMoreCounts();
}
document.querySelectorAll("#bottomnav button[data-s]").forEach(b=>
  b.addEventListener("click",()=>openSection(b.dataset.s)));
const moreSheet=document.getElementById("more-sheet");
/* The sidebar count each row repeats. */
const MORE_COUNT_IDS={inbox:"nav-inbox-count",comments:"nav-comments-count",whatsapp:"nav-whatsapp",outreach:"nav-outreach"};
const moreIcon=s=>document.querySelector('#nav button[data-s="'+s+'"] .navicon')?.outerHTML||"";
const moreRow=([s,l,id=MORE_COUNT_IDS[s]])=>
  `<button type="button" class="cmd-item" data-more="${s}" data-act="closeAndOpen" data-ev="click" data-args='["more-sheet","${escArg(s)}"]'>${moreIcon(s)}<span>${l.replace("&","&amp;")}</span>${id?`<span class="more-count" data-more-count="${id}" hidden></span>`:""}</button>`;
/* The sheet is read from the side bar: the same pages, order and groups, without the pages that have their own tab.
   A group gets a heading when the side bar names it: text in .navgroup, or data-title on .navsep. */
let moreBuilt="";
function buildMore(){
  const names=new Map(MORE_SECTIONS),groups=[{title:"",rows:[]}];
  document.querySelectorAll("#nav :is(button[data-s],.navsep,.navgroup)").forEach(el=>{
    if(!el.matches("button")){const title=(el.dataset.title||el.textContent).trim();
      if(groups.at(-1).rows.length)groups.push({title,rows:[]});else if(title)groups.at(-1).title=title;return;}
    const s=el.dataset.s;
    if(!el.hidden&&document.getElementById("s-"+s)&&!document.querySelector('#bottomnav button[data-s="'+s+'"]'))groups.at(-1).rows.push([s,names.get(s)||pageLabel(s)]);});
  const html=groups.filter(g=>g.rows.length).map(g=>`<div class="more-group" role="group"${g.title?` aria-label="${esc(g.title)}"`:""}>${g.title?`<p>${esc(g.title)}</p>`:""}<div class="more-rows">${g.rows.map(moreRow).join("")}</div></div>`).join("");
  if(html!==moreBuilt)document.getElementById("more-list").innerHTML=moreBuilt=html;
}
buildMore();addEventListener("load",()=>{buildMore();syncBottom(currentSection);});
document.getElementById("more-open").addEventListener("click",()=>{buildMore();syncBottom(currentSection);
  moreSheet.showModal();const l=document.getElementById("more-list");if(l)l.scrollTop=0;moreSheet.scrollTop=0;});
moreSheet.addEventListener("click",e=>{if(e.target===moreSheet)moreSheet.close();});
/* A tap does not focus a button in Safari, so the way back is set here */
moreSheet.addEventListener("close",()=>{if(document.activeElement===document.body)document.getElementById("more-open").focus({preventScroll:true});});

/* Phones: the top bar leaves while the page scrolls down and is back on the first move up. */
(()=>{
  const root=document.documentElement,bar=document.querySelector(".topbar"),side=document.querySelector("body>aside"),small=matchMedia("(max-width:899px)");
  let last=window.scrollY||0,run=0,away=false;
  const show=v=>{if(v===away)return;away=v;root.classList.toggle("bar-away",v);};
  const busy=()=>document.querySelector("#notif-panel:not([hidden]),#profile-pop:not([hidden]),#ws-menu:not([hidden])")||bar.contains(document.activeElement)&&document.activeElement.matches(":focus-visible");
  addEventListener("scroll",()=>{
    const y=Math.max(0,Math.min(scrollY,root.scrollHeight-innerHeight)),d=y-last;last=y;
    root.classList.toggle("bar-line",y>4);
    if(!small.matches||y<64)return show(false);
    if(!d||Math.abs(d)>innerHeight)return; /* a jump to another place is not a scroll by hand */
    run=(d>0)===(run>0)?run+d:d;
    if(run<-8)show(false);else if(run>24&&side.offsetHeight<120&&!busy())show(true);
  },{passive:true});
  bar.addEventListener("focusin",()=>show(false));side.addEventListener("focusin",()=>show(false));
})();

/* Phones: a dialog is a sheet at the bottom edge. Pull it down to close it; Back closes it too. */
(()=>{
  const phone=matchMedia("(max-width:760px)");let s=null;
  /* On the first page there is no earlier entry, so Back would leave the app instead of closing the sheet */
  new MutationObserver(list=>{if(pageReady&&pageIndex===0&&innerWidth<900&&list.some(r=>r.target.matches("dialog[open]")))
    history.pushState({page:currentSection,i:++pageIndex,y:Math.round(scrollY)},"",location.href);}).observe(document.body,{attributes:true,attributeFilter:["open"],subtree:true});
  const free=e=>{ /* nothing between the finger and the sheet can still scroll up, or sideways */
    for(let n=e.target;n;n=n.parentElement){
      if(n.scrollTop>0&&n!==document.documentElement)return false;
      if(n.scrollWidth>n.clientWidth+4&&/auto|scroll/.test(getComputedStyle(n).overflowX)&&!n.matches("dialog"))return false;
      if(n.matches("dialog"))return true;}
    return false;};
  addEventListener("touchstart",e=>{
    s=null;const d=e.target.closest?.("dialog[open]");
    if(!d||!phone.matches||e.touches.length>1||e.target===d||e.target.closest('input,textarea,select,canvas,video,[contenteditable=true],.draghandle,[draggable="true"]')||!free(e))return;
    s={d,x:e.touches[0].clientX,y:e.touches[0].clientY,at:e.timeStamp,by:0,on:false};
  },{passive:true});
  addEventListener("touchmove",e=>{
    if(!s)return;const t=e.touches[0],by=t.clientY-s.y,x=Math.abs(t.clientX-s.x);
    if(!s.on){if(by<-4||x>10&&x>by){s=null;return;}if(by<8)return;s.on=true;s.y=t.clientY;s.d.classList.add("is-pulled");return;}
    s.by=Math.max(0,by);if(e.cancelable)e.preventDefault();s.d.style.setProperty("--pull",s.by+"px");
  },{passive:false});
  const drop=e=>{
    if(!s)return;const {d,by,on,at}=s;s=null;if(!on)return;
    const shut=e.type==="touchend"&&(by>110||by>36&&by/(e.timeStamp-at)>.5);
    d.classList.remove("is-pulled");
    if(shut&&d.dispatchEvent(new Event("cancel",{cancelable:true}))&&d.open)d.close(); /* a dialog with unsaved text asks first */
    if(d.open)d.style.setProperty("--pull","0px");
  };
  addEventListener("touchend",drop);addEventListener("touchcancel",drop);
  document.addEventListener("close",e=>setTimeout(()=>e.target.style?.removeProperty("--pull"),260),true); /* it leaves from where the finger left it */
})();
syncBottom((location.hash||"#dashboard").slice(1).split("/")[0]||"dashboard");

// Command palette Ctrl+K
const cmdDlg=document.getElementById("cmd"),cmdInput=document.getElementById("cmd-input"),cmdList=document.getElementById("cmd-list");
let cmdItems=[],cmdActive=0,cmdCache=null; // Cycle 11 (320): har harf par poori list dobara nahi banti
const CMD_BOLT='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 3 5 13h6l-1 8 8-10h-6z"/></svg>';
function cmdData(){
  const items=[];
  /* Go to: built from the sidebar itself, so names, order and icons always match it */
  document.querySelectorAll("#nav button[data-s]:not([hidden])").forEach(b=>{
    const ic=b.querySelector("svg"),label=(b.getAttribute("title")||b.textContent).trim();
    if(label)items.push({label,group:"Go to",icon:ic?ic.outerHTML:"",run:()=>b.click()});});
  /* Settings come from the page itself, so a new setting is found without a second list. */
  const near=h=>{let out="";for(let n=h&&h.nextElementSibling,k=0;n&&!/^H[23]$/.test(n.tagName)&&k<6;n=n.nextElementSibling,k++)out+=" "+n.textContent.slice(0,240);return out;};
  (window.OmniSettings?.tabs||[]).forEach(t=>items.push({label:t.label,sub:t.desc,words:near(document.querySelector("#st-panel-"+t.id+" h2")),group:"Settings",icon:CMD_BOLT,run:()=>openSection("settings/"+t.id)}));
  const act=(label,words,run)=>items.push({label,words,group:"Actions",icon:CMD_BOLT,run}),go=g=>()=>window.OmniAnswers?.open(g);
  act("Write a new post","create compose caption draft",()=>{openSection("composer");document.getElementById("p-text").focus();});
  act("Apply suggested time","best time schedule",()=>{openSection("composer");bestTime();});
  act("Ask the AI assistant","chat question help",()=>{openSection("assistant");document.getElementById("chat-input")?.focus();});
  act("Add or connect an account","handle login link",()=>{openSection("accounts");openConnectPop();});
  act("Add a follower record","analytics log reach stats",()=>{openSection("analytics");focusStatForm("");});
  act("Add a competitor","rival",()=>{openSection("competitors");focusCompetitorForm();});
  const press=(s,id)=>()=>{openSection(s);document.getElementById(id)?.click();};
  act("Log a message","dm inbox new message received",press("inbox","in-log-toggle"));
  act("Add a contact","new lead customer person",press("contacts","crm-add-toggle"));
  act("Add a brand","new outreach first dm pitch",()=>{openSection("outreach");document.getElementById("o-brand").focus();});
  act("New campaign","ad ads add plan budget",()=>window.OmniCampaigns?.newCampaign());
  act("New funnel","add make landing page",press("sites","site-new-funnel"));
  act("New website","add make site page",press("sites","site-new-website"));
  act("Add a team member","new invite staff employee",press("team","emp-add-btn"));
  act("Export backup","download save data",()=>exportData());
  act("Switch theme","dark light mode",()=>themeBtn.click());
  act("Keyboard shortcuts","keys help",()=>shortcutsDlg.showModal());
  items.push(...(window.OmniWorkspaces?.commands()||[]));
  posts.slice().sort((a,b)=>b.id-a.id).forEach(p=>items.push({
    label:p.platform+": "+sliceChars(p.text,60) /* Cycle 21 (559) */,sub:STATUS_LABEL[p.status]+(p.date?", "+p.date:""),
    group:"Posts",icon:platChip(p.platform),run:()=>editPost(p.id)}));
  const list=key=>{const v=store.get(key,[]);return Array.isArray(v)?v.filter(x=>x&&typeof x==="object"):[];};
  const text=(t,n)=>sliceChars(String(t||"").replace(/\s+/g," ").trim(),n);
  list("sm-contacts").forEach(c=>items.push({label:String(c.name||c.handle||c.phone||"Contact"),sub:[(String(c.stage||"")[0]||"").toUpperCase()+String(c.stage||"").slice(1).replace("_"," "),c.phone||c.email||c.handle].filter(Boolean).join(", "),
    words:[c.email,c.phone,String(c.phone||"").replace(/\D/g,""),c.handle,c.channel,Array.isArray(c.tags)?c.tags.join(" "):c.tags,c.owner].join(" "),group:"Contacts",icon:avaChip(c.name||"?"),run:go({to:"contact",id:c.id})}));
  inbox.slice().sort((a,b)=>String(b.received_at||"").localeCompare(String(a.received_at||""))).forEach(x=>{const k=x.kind==="comment";items.push({label:(x.sender||x.platform)+": "+text(x.message,60),sub:x.platform+", "+(INBOX_LABEL[x.status]||""),words:text(x.message,400)+" "+(x.post||""),
    group:k?"Comments":"Messages",icon:avaChip(x.sender||x.platform),run:go({to:"chat",id:x.id,kind:k?"comment":"dm"})});});
  (window.OmniWhatsAppInbox?.threads?.()||[]).forEach(t=>items.push({label:t.name+": "+text(t.inbound?.[t.inbound.length-1]||"No message yet",60),sub:[t.phone,t.unread?"unread":""].filter(Boolean).join(", "),words:String(t.phone||"").replace(/\D/g,"")+" "+(t.inbound||[]).slice(-20).join(" "),
    group:"WhatsApp",icon:platChip("WhatsApp Business"),run:go({to:"wa",id:t.id})}));
  outreach.forEach(o=>items.push({label:o.brand,sub:OUT_LABEL[o.status]+(isDue(o)?", follow-up due":""),words:(o.note||"")+" "+(o.from||""),
    group:"Brands",icon:avaChip(o.brand),run:go({to:"brand",id:o.brand})}));
  (window.OmniSites?.listProjects?.()||[]).forEach(p=>items.push({label:p.name,sub:p.kind==="funnel"?"Funnel":"Website",words:"site page",group:"Sites & Funnels",icon:CMD_BOLT,run:go({to:"site",id:p.id})}));
  list("sm-campaigns").forEach(c=>items.push({label:String(c.name||"Campaign"),sub:[c.platform,window.OmniAnswers?.campaignStatus(c.status)].filter(Boolean).join(", "),words:"ad ads",group:"Campaigns",icon:CMD_BOLT,run:go({to:"campaign",id:c.id})}));
  competitors.forEach(c=>items.push({label:c.name,sub:[c.handle,c.platform].filter(Boolean).join(", "),words:c.note,group:"Competitors",icon:avaChip(c.name),run:go({to:"competitor",id:c.id})}));
  PLATFORMS.forEach((p,i)=>items.push({label:p.name,sub:isPlaceholderHandle(p.user)?"Needs a handle":p.user,words:notes[i]||"",group:"Accounts",icon:platChip(basePlatform(p.name)),
    run:()=>{openAccountRow(i);openAccountPop(i);}}));
  const lib=(label,sub,words,tab,find)=>items.push({label,sub,words,group:"Library",icon:CMD_BOLT,run:go({to:"lib",tab,id:find})});
  bio.forEach(b=>lib(b.name,"Link in bio",b.url,"bio",b.name));mediaLinks.forEach(m=>lib(m.name,"Media link",m.url,"media",m.name));
  customItems.forEach(c=>lib(c.name,c.kind==="prompt"?"Prompt":"Hashtag set",text(c.content||c.text,300),"sets",c.name));
  TAGSETS.forEach(t=>lib(t[0],"Hashtag set",t[1],"sets",t[0]));PROMPTS.forEach(t=>lib(t[0],"Prompt",t[1],"sets",t[0]));
  [...document.querySelectorAll("#s-settings h3")].filter(h=>!h.closest("article")&&h.textContent.trim()).forEach(h=>
    items.push({label:h.textContent.trim(),sub:"Settings",words:near(h),group:"Settings",icon:CMD_BOLT,run:()=>openSettingAt(h)}));
  (window.OmniAnswers?.helpTopics?.()||[]).forEach(t=>items.push({label:t.title,sub:"How to",words:t.words,group:"Help",icon:CMD_BOLT,run:()=>{openSection("assistant");sendChat("How do I "+t.title[0].toLowerCase()+t.title.slice(1)+"?");}}));
  /* Cycle 36 (890): folded text aik dafa banta hai, har keystroke
     par 5,000 label dobara fold nahi hotay */
  items.forEach(x=>{x.name=searchFold(x.label);x.folded=searchFold(x.label+" "+(x.sub||"")+" "+x.group+" "+(x.words||""));});
  return items;
}
function openSettingAt(h){
  openSection("settings/"+(h.closest("[data-set]")?.dataset.set||"")); /* one group is open at a time */
  setTimeout(()=>{h.scrollIntoView({block:"start",behavior:"instant"});h.classList.add("as-flash");setTimeout(()=>h.classList.remove("as-flash"),1600);},80);
}
/* True when two words differ by one small slip: a wrong, missing, extra or swapped letter (two slips in a long word). */
function typoNear(a,b){
  if(a===b)return true;const n=a.length,m=b.length,max=Math.min(n,m)>=8?2:1;
  if(Math.min(n,m)<4||Math.abs(n-m)>max)return false;
  let p2=[],p1=Array.from({length:m+1},(_,j)=>j);
  for(let i=1;i<=n;i++){const cur=[i];let low=i;
    for(let j=1;j<=m;j++){const same=a[i-1]===b[j-1]?0:1;let v=Math.min(p1[j]+1,cur[j-1]+1,p1[j-1]+same);
      if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])v=Math.min(v,p2[j-2]+1);cur[j]=v;if(v<low)low=v;}
    if(low>max)return false;p2=p1;p1=cur;}
  return p1[m]<=max;
}
/* How well one entry fits: every word must be found, a match at the start of the name counts most. */
function cmdScore(x,ws,loose){
  let s=0;const phrase=ws.join(" ");
  if(x.name===phrase)s+=60;else if(x.name.startsWith(phrase))s+=30;
  for(const w of ws){
    const at=(" "+x.name).indexOf(" "+w);
    if(at>=0)s+=at===0?14:10;else if(x.name.includes(w)&&w.length>2)s+=6;
    else if((" "+x.folded).includes(" "+w))s+=4;else if(w.length>2&&x.folded.includes(w))s+=2;
    else if(loose&&w.length>3){x.parts=x.parts||[...new Set(x.folded.split(/[^\p{L}\p{N}]+/u))];if(x.parts.some(y=>typoNear(w,y)||(y.length>w.length&&w.length>4&&[0,1].some(n=>typoNear(w,y.slice(0,w.length+n))))))s+=1;else return 0;}
    else return 0;
  }
  return s+({"Go to":3,Actions:2,Contacts:1,Accounts:1}[x.group]||0);
}
const CMD_ALL={Posts:q=>{openSection("queue");setQueueFilter("");document.getElementById("q-search").value=q;renderPosts();},Contacts:q=>{openSection("contacts");const e=document.getElementById("crm-search");if(e){e.value=q;window.OmniContacts?.render?.();}},
  Brands:q=>{openSection("outreach");document.getElementById("o-search").value=q;renderOutreach();},Library:q=>window.OmniAnswers?.open({to:"lib",tab:"sets",id:q})};
/* Best groups first, up to five of each, then a way to see the rest and to ask the assistant. */
function cmdFind(raw){
  const ws=searchFold(raw).split(/\s+/).filter(Boolean),pick=loose=>cmdCache.map(x=>({x,s:cmdScore(x,ws,loose)})).filter(r=>r.s>0);
  let hits=pick(false),close=false;if(!hits.length){hits=pick(true);close=hits.length>0;}
  const groups=new Map();hits.sort((a,b)=>b.s-a.s).forEach(r=>{if(!groups.has(r.x.group))groups.set(r.x.group,[]);groups.get(r.x.group).push(r.x);});
  const out=[];
  for(const [g,xs] of groups){const n=groups.size===1?20:5;out.push(...xs.slice(0,n));
    if(xs.length>n&&CMD_ALL[g])out.push({label:"See all "+xs.length+" in "+g,group:g,icon:CMD_BOLT,run:()=>CMD_ALL[g](raw)});}
  out.push({label:'Ask the assistant: "'+sliceChars(raw,60)+'"',group:hits.length?"More":"Try this",icon:CMD_BOLT,run:()=>{openSection("assistant");sendChat(raw);}});
  if(!hits.length)out.push({label:"Write a post about it",group:"Try this",icon:CMD_BOLT,run:()=>{openSection("assistant");sendChat("Write a caption for "+raw);}});
  return {items:out.slice(0,60),none:!hits.length,close};
}
function renderCmd(){
  const raw=cmdInput.value.trim();
  if(!cmdCache)cmdCache=cmdData();
  /* With nothing typed, show only where to go and what to do. */
  const found=raw?cmdFind(raw):{items:cmdCache.filter(x=>x.group==="Go to"||x.group==="Actions")};cmdItems=found.items;
  cmdActive=Math.min(cmdActive,Math.max(0,cmdItems.length-1));
  let last="";
  cmdList.innerHTML=(found.none?`<div class="cmd-empty" role="presentation"><b>Nothing found for "${esc(sliceChars(raw,60))}"</b>Try a name, a word from a post, or a setting.</div>`:found.close?'<div class="cmd-empty small" role="presentation">No exact match. Closest results:</div>':"")+cmdItems.map((x,i)=>{
    const head=x.group!==last?`<div class="cmd-group" role="presentation">${esc(x.group)}</div>`:"";last=x.group;
    return head+`<button type="button" id="cmd-opt-${i}" class="cmd-item${i===cmdActive?" active":""}" role="option" aria-selected="${i===cmdActive}" data-i="${i}">
      <span class="cmd-ic" aria-hidden="true">${x.icon||""}</span>
      <span class="cmd-tx">${esc(x.label)}${x.sub?`<span class="sub2">${esc(x.sub)}</span>`:""}</span>
      <kbd class="cmd-enter" aria-hidden="true">Enter</kbd></button>`;}).join("");
  cmdList.querySelectorAll(".cmd-item").forEach(b=>b.addEventListener("click",()=>runCmd(+b.dataset.i)));
  if(cmdItems.length)cmdInput.setAttribute("aria-activedescendant","cmd-opt-"+cmdActive);
  else cmdInput.removeAttribute("aria-activedescendant");
  const act=document.getElementById("cmd-opt-"+cmdActive);if(act&&cmdDlg.open)act.scrollIntoView({block:"nearest"});
}
function runCmd(i){const x=cmdItems[i];if(!x)return;cmdDlg.close();x.run();}
function openCmd(){cmdInput.placeholder=innerWidth<=760?"Search everything":"Search posts, people, brands, settings";
  if(!cmdDlg.querySelector(".cmd-x")){cmdInput.insertAdjacentHTML("afterend",'<button type="button" class="cmd-x" aria-label="Close search">&times;</button>');cmdDlg.querySelector(".cmd-x").addEventListener("click",()=>cmdDlg.close());}
  if(!cmdDlg.querySelector(".cmd-foot"))cmdDlg.insertAdjacentHTML("beforeend",'<div class="cmd-foot" aria-hidden="true"><span><kbd>&uarr;</kbd><kbd>&darr;</kbd> move</span><span><kbd>Enter</kbd> open</span><span><kbd>Esc</kbd> close</span></div>');
  cmdList.classList.remove("cmd-in");void cmdList.offsetWidth;cmdList.classList.add("cmd-in");setTimeout(()=>cmdList.classList.remove("cmd-in"),700);
  cmdInput.value="";cmdActive=0;cmdCache=null;renderCmd();cmdDlg.showModal();cmdInput.focus();}
document.getElementById("cmd-open").addEventListener("click",openCmd);
document.querySelectorAll('button[data-s="accounts"]').forEach(b=>b.addEventListener("click",()=>requestAnimationFrame(playAccAnim)));
["acc-group","acc-conn"].forEach(id=>{const el=document.getElementById(id);if(el)el.addEventListener("change",()=>requestAnimationFrame(playAccAnim));});
/* Notifications: one list of what waits for the user. Each thing is in it once, the most urgent first. */
let notifTab="all",notifOpenRow="",notifShown={};
/* sm-notif-state: one small record per notice, {read,hide,told} and a snooze time. An id carries the state of its
   item, so a notice that was dismissed comes back when the fact behind it changes. */
function notifState(){const s=store.get("sm-notif-state",null);return s&&typeof s==="object"&&!Array.isArray(s)?s:{};}
function patchNotifState(changes,quiet){
  let s=notifState();const now=Date.now();
  Object.entries(changes).forEach(([id,c])=>{if(c===null)delete s[id];else s[id]=c.at?c:{...s[id],...c,at:now};}); /* a whole old record, from Undo, is put back as it was */
  const ids=Object.keys(s);
  if(ids.length>200){
    const live=new Set(["on","ask"]);const all=notifItems();
    [...all.needs,...all.alerts,...all.away].forEach(n=>{live.add(n.id);live.add(n.key);});
    s=Object.fromEntries(ids.map(id=>[id,s[id]]).filter(([id,v])=>live.has(id)||now-(v.at||0)<60*864e5)
      .sort((a,b)=>live.has(b[0])-live.has(a[0])||(b[1].at||0)-(a[1].at||0)).slice(0,480));}
  if(!quiet)return store.set("sm-notif-state",s);
  try{localStorage.setItem("sm-notif-state",JSON.stringify(s));return true;}catch(e){return false;}
}
/* The bell counts what is unread in its panel. */
function paintNotifBadge(){
  const nb=document.getElementById("notif-badge");if(!nb)return;
  const {needs,alerts}=notifItems(),n=[...needs,...alerts].filter(x=>!x.read).length;
  nb.hidden=!n;nb.textContent=n>9?"9+":String(n);
  document.getElementById("notif-btn")?.setAttribute("aria-label",n?"Notifications, "+n+" unread":"Notifications");
  const panel=document.getElementById("notif-panel");
  if(panel&&!panel.hidden){clearTimeout(paintNotifBadge.list);paintNotifBadge.list=setTimeout(()=>{if(!panel.hidden)renderNotif();},60);}
  if(remindersOn()&&document.hasFocus()){clearTimeout(paintNotifBadge.told);paintNotifBadge.told=setTimeout(checkNotifications,1500);}
}
/* A follow-up date saved on a contact: followUpAt (a day or a full time) with an optional followUpNote. */
function contactFollowUp(c){
  const key=Object.keys(c||{}).find(k=>/^(next_?)?follow_?up(_?(at|on|date))?$/i.test(k)&&c[k]);if(!key||c.optedOut||c.followUpDone)return null;
  const v=c[key],raw=String(typeof v==="object"?v.at||v.date||v.on||"":v),ms=Date.parse(raw);
  if(v.done||!Number.isFinite(ms))return null;
  const day=validDate(raw)?raw:localDate(new Date(ms));
  return {day,ms:validDate(raw)?new Date(raw+"T09:00:00").getTime():ms,note:String(c.followUpNote||typeof v==="object"&&v.note||"")};
}
/* Each kind can be switched off in Settings, Notifications (sm-prefs.mute). */
function notifItems(){
  const needs=[],alerts=[],prefs=store.get("sm-prefs",null)||{},mute=prefs.mute||{},st=notifState(),now=Date.now(),today=karachiDate(),tz=store.get("sm-tz","Asia/Karachi");
  /* Dates and time zones are slow to work out, and many rows share them */
  const once=fn=>{const m=new Map();return (k,x)=>{if(!m.has(k))m.set(k,fn(x===undefined?k:x));return m.get(k);};},dayName=once(inboxWhen),dayIn=once(todayInTz),dueOf=once(postDueMs);
  const nine=new Date().setHours(9,0,0,0); /* day based reminders wait for the morning */
  const cut=(t,n)=>{t=String(t||"").slice(0,600).replace(/\s+/g," ").trim();return t.length>n?sliceChars(t,n).trimEnd()+"…":t;};
  const add=(list,n)=>{n.key=n.key||n.id;if(n.read===undefined)n.read=!!st[n.id]?.read;
    if(n.remind)n.remind.at=Math.max(n.remind.at,st[n.key]?.snooze||0);list.push(n);};
  connections.filter(c=>c.expiry_state==="expiring_soon"||c.status==="reconnect_needed").forEach(c=>{
    const now2=c.status==="reconnect_needed",title="Reconnect "+c.platform;
    add(needs,{id:"conn-"+c.platform+"-"+(c.handle||"")+"-"+(now2?"lost":"soon"),kind:"tokens",plat:c.platform,rank:0,t:0,title,sub:c.handle||"",when:now2?"Posts cannot go out until you approve it again":"The connection ends soon",
      tag:now2?"Not connected":"Ends soon",cls:now2?"bad":"due",go:"account",ref:c.platform+"|"+(c.handle||""),remind:{at:nine,title,body:(c.handle?c.handle+". ":"")+(now2?"It needs your approval again.":"The connection ends soon.")}});});
  /* A post is listed when it is due today, late, waiting for review, or ready with no date. Later posts stay in the calendar. */
  posts.forEach(p=>{
    if(p.status==="posted")return;
    const days=p.date&&validDate(p.date)?daysBetween(p.date,today):null;
    const due=days===null?Infinity:Math.abs(days)<=1?dueOf(p.date+"|"+p.time+"|"+p.timezone,p):Date.parse(p.date+"T"+(validTime(p.time)?p.time:"09:00")+":00Z");
    const late=due<now,isToday=!late&&days!==null&&Math.abs(days)<=1&&p.date===dayIn(p.timezone);
    const state=late?"late":isToday?"today":p.status==="review"?"review":p.status==="ready"&&days===null?"ready":"";if(!state)return;
    const plat=basePlatform(p.platform),text=cut(effectiveVariant(p),90),justNow=late&&now-due<36e5,zone=p.timezone&&p.timezone!==tz?" "+p.timezone.split("/").pop().replace(/_/g," ")+" time":"";
    const title=plat.replace(/ Profile$| \(.*$/,"")+" post "+({late:justNow?"is due now":"is overdue",today:"is due today",review:"is waiting for review",ready:"is ready, with no date"})[state];
    add(needs,{id:"post-"+p.id+"-"+state+"-"+(p.date||"")+(p.time||""),key:"post-"+p.id,kind:"posts",plat,rank:{late:1,today:2,review:4,ready:5}[state],t:due===Infinity?p.id:due,title,sub:text,
      when:(days===null?"":dayName(p.date)+(validTime(p.time)?" at "+clockText(p.time)+zone:""))+(p.status==="draft"?" · still a draft":p.status==="review"&&state!=="review"?" · still in review":""),
      tag:{late:justNow?"Due now":"Overdue",today:"Due today",review:"In review",ready:"Ready"}[state],cls:{late:"bad",today:"due",review:"info",ready:"ok"}[state],
      go:"queue",ref:p.id,remind:late?{at:due,title,body:text}:null});});
  outreach.filter(isDue).forEach(o=>{
    if(o.status!=="sent"&&o.status!=="followup"){ /* the owner chose a day to write again */
      const title="Contact "+o.brand+" again",sub="You planned this for "+dayName(o.revisit);
      return add(needs,{id:"out-"+o.id+"-again-"+o.revisit,kind:"followups",icon:o.brand,rank:3,t:Date.parse(o.revisit)||0,title,sub,when:o.next_action?"Next: "+cut(o.next_action,60):"Planned day",
        tag:"Follow-up",cls:"due",go:"outreach",ref:o.id,remind:{at:nine,title,body:sub+"."}});}
    const second=o.status==="followup",since=o.statusDates&&o.statusDates[second?"followup":"sent"]||second&&o.statusDate||o.date,title="Follow up with "+o.brand;
    const sub=(second?"The first follow-up went out ":"The DM went out ")+plural(daysSince(since),"day ago","days ago");
    add(needs,{id:"out-"+o.id+"-"+o.status+"-"+since,kind:"followups",icon:o.brand,rank:3,t:Date.parse(since),title,sub,when:o.next_action?"Next: "+cut(o.next_action,60):second?"Second follow-up":"First follow-up",
      tag:"Follow-up",cls:"due",go:"outreach",ref:o.id,remind:{at:nine,title,body:sub+"."}});});
  const wa=store.get("sm-wa-tools",null);
  (Array.isArray(wa?.scheduled)?wa.scheduled:[]).forEach(f=>{const at=Date.parse(f&&f.at||"");if(!(at<=now))return;
    const title="WhatsApp follow-up for "+(f.name||"a chat"),sub=cut(f.msg,90);
    add(needs,{id:"was-"+f.id+"-"+f.at,kind:"followups",icon:f.name||"WhatsApp",rank:3,t:at,title,sub,when:"Planned for "+dayName(localDate(new Date(at)))+", you send it yourself",
      tag:"Follow-up",cls:"due",go:"whatsapp",ref:f.chat,draft:String(f.msg||""),remind:{at,title,body:sub}});});
  const crm=store.get("sm-contacts",[]),dev=localDate();
  (Array.isArray(crm)?crm:[]).forEach(c=>{const f=contactFollowUp(c);if(!f||f.day>dev)return;
    const title="Follow up with "+c.name,sub=cut(f.note,90)||(c.funnelName?"In the funnel "+c.funnelName:"From your contacts");
    add(needs,{id:"crm-"+c.id+"-"+f.ms,kind:"followups",icon:c.name,rank:3,t:f.ms,title,sub,when:dayName(f.day)+(c.funnelName&&f.note?" · "+c.funnelName:""),
      tag:f.day<dev?"Overdue":"Due today",cls:f.day<dev?"bad":"due",go:"contacts",ref:c.id,remind:{at:f.ms,title,body:sub}});});
  publishFailed.forEach(q=>{const plat=basePlatform(q.platform),held=q.verification_required, /* held: nobody knows yet if it went out, so never call it "not published" */
      title=plat.replace(/ Profile$| \(.*$/,"")+(held?" post: check if it went out":" post was not published"),sub=cut(q.text,90);
    add(needs,{id:(held?"chk-":"pub-")+q.id,kind:"posts",plat,rank:0,t:0,title,sub,when:held?"The platform gave no clear answer":cut(q.detail,120)||"The server could not publish it",tag:held?"Check":"Failed",cls:held?"due":"bad",go:"publish",ref:q.post_id,remind:{at:0,title,body:sub}});});
  if(typeof shareNewsCount!=="undefined"&&shareNewsCount)add(needs,{id:"share-"+today+"-"+shareNewsCount,kind:"posts",icon:"Client",rank:3,t:now,title:plural(shareNewsCount,"new client reply","new client replies"),
    sub:"On the posts you shared for approval",when:"",tag:"Reply",cls:"info",go:"share"});
  /* Same rule as the note in Settings: a week old, or never. A browser that holds only starter data needs no backup. */
  let last="";try{last=localStorage.getItem("sm-last-backup")||"";}catch(e){}
  const starter=store.get("sm-demo",null)?.ids||{},own=(list,k)=>{const m=new Set(starter[k]||[]);return list.some(x=>!m.has(String(x.id)));};
  if(last?daysSince(last)>=7:own(posts,"sm-posts")||own(inbox,"sm-inbox")||own(outreach,"sm-outreach")){
    const sub=last?"The last one was "+plural(daysSince(last),"day ago","days ago"):"Nothing has been backed up yet";
    add(needs,{id:"backup-"+(last||"never")+"-"+today.slice(0,7),kind:"backup",icon:"Backup",rank:6,t:0,title:"Back up your data",sub,when:"Settings, Backup",tag:"Backup",cls:"info",go:"backup",remind:{at:nine,title:"Back up your data",body:sub+"."}});}
  /* Messages and comments stay here until they are answered or marked done. New in the inbox is unread here. */
  inbox.forEach(x=>{if(x.reply||x.status!=="new"&&x.status!=="read")return;
    const cm=x.kind==="comment",who=x.sender||x.platform,title=who+(cm?" commented":" sent a message");
    add(alerts,{id:"msg-"+x.id,kind:cm?"comments":"messages",icon:who,t:x.id,day:x.received_at||"",title,sub:cut(x.message,90),read:x.status!=="new",
      when:[dayName(x.received_at),x.platform,cm&&x.post?"on "+cut(x.post,40):""].filter(Boolean).join(" · "),go:cm?"comments":"inbox",ref:x.id,msg:x.id,
      remind:x.status==="new"?{at:0,title,body:cut(x.message,90)}:null});});
  /* WhatsApp: one row for each chat with something unread, from OmniWhatsAppInbox */
  waChats().filter(t=>t.unread).forEach(t=>{const sub=cut(t.inbound[t.inbound.length-1]||"New message",90),title=t.name+" sent "+(t.unread>1?t.unread+" WhatsApp messages":"a WhatsApp message");
    add(alerts,{id:"wa-"+t.id+"-"+t.inbound.length,key:"wa-"+t.id,kind:"messages",icon:t.name,t:now,day:"9",title,sub,when:"WhatsApp",read:false,go:"whatsapp",ref:t.id,chat:t.id,remind:{at:0,title,body:sub}});});
  needs.sort((a,b)=>a.rank-b.rank||a.t-b.t);
  alerts.sort((a,b)=>a.read-b.read||b.day.localeCompare(a.day)||b.t-a.t);
  const snoozed=n=>(st[n.key]?.snooze||0)>now,shown=n=>!mute[n.kind]&&!(st[n.id]&&st[n.id].hide),on=n=>shown(n)&&!snoozed(n);
  return {needs:needs.filter(on),alerts:alerts.filter(on),away:[...needs,...alerts].filter(n=>shown(n)&&snoozed(n))};
}
function daysBetween(a,b){return Math.round((Date.parse(b+"T00:00:00Z")-Date.parse(a+"T00:00:00Z"))/864e5);}
function notifFind(id){const {needs,alerts,away}=notifItems();return [...needs,...alerts,...away].find(n=>n.id===id);}

/* Read and unread. A message keeps one state for the bell and its own page, so Seen there is read here. */
function markNotifs(items,read,msg){
  const st=notifState(),flags={},back={},chats={},chatsBack={},msgs=[];
  items.forEach(n=>{
    if(n.msg){const x=inbox.find(y=>y.id===n.msg);if(x&&x.status===(read?"new":"read"))msgs.push(x);}
    else if(n.chat){const t=waChats().find(y=>y.id===n.chat);if(t){chats[t.id]=0;chatsBack[t.id]=t.unread;}}
    else{flags[n.id]={read:read?1:0};back[n.id]=st[n.id]||null;}});
  const setMsgs=(rows,to)=>{if(!rows.length)return true;const from=rows.map(x=>x.status);rows.forEach(x=>{x.status=to;});
    if(store.set("sm-inbox",inbox))return true;rows.forEach((x,i)=>{x.status=from[i];});return false;};
  if(Object.keys(flags).length&&!patchNotifState(flags))return false;
  if(!setMsgs(msgs,read?"read":"new")||!setChatUnread(chats))return false;
  notifChanged(msgs.length>0);
  if(msg)toast(msg,()=>{
    if(Object.keys(back).length)patchNotifState(back);
    setMsgs(msgs.filter(x=>inbox.includes(x)&&x.status===(read?"read":"new")),read?"new":"read");setChatUnread(chatsBack);notifChanged(msgs.length>0);});
  return true;
}
function setChatUnread(map){
  if(!Object.keys(map).length)return true;
  const rows=store.get("sm-wa-local-threads",null);if(!Array.isArray(rows))return true;
  rows.forEach(r=>{if(r&&Object.hasOwn(map,r.id))r.unreadCount=map[r.id];});
  if(!store.set("sm-wa-local-threads",rows))return false;
  recordBackupBaselineKey("sm-wa-local-threads",JSON.stringify(rows));window.OmniWhatsAppInbox?.refresh?.();return true;
}
function notifChanged(inboxToo){renderNavCounts();renderNotif();
  if(inboxToo&&document.querySelector("#s-inbox.active,#s-comments.active"))refreshSection();}
function hideNotif(n){const was=notifState()[n.id]||null;
  if(!patchNotifState({[n.id]:{hide:1}}))return;notifChanged();
  toast("Dismissed from the bell",()=>{patchNotifState({[n.id]:was});notifChanged();});}
function snoozeNotif(n){const st=notifState(),d=new Date();d.setDate(d.getDate()+1);d.setHours(8,0,0,0);
  const back={[n.key]:st[n.key]||null,[n.id]:st[n.id]||null};
  if(!patchNotifState({[n.id]:{told:0},[n.key]:{told:0,snooze:d.getTime()}}))return;notifChanged();
  toast("Back tomorrow at 8:00",()=>{patchNotifState(back);notifChanged();});}

/* Opening a notice goes to the item itself and shows where it is. */
function showFound(el){
  if(!el)return false;
  const shut=el.closest("details:not([open])");if(shut)shut.open=true;
  if(!el.matches("a,button,input,select,textarea"))el.tabIndex=-1;
  el.scrollIntoView({block:"center",behavior:"instant"});el.focus({preventScroll:true});
  el.classList.add("nt-found");setTimeout(()=>el.classList.remove("nt-found"),2400);return true;
}
function openNotif(n){
  closeNotif();
  if(!n.read&&!n.msg&&!n.chat)patchNotifState({[n.id]:{read:1}});
  const gone=()=>toast("This item is not here anymore");
  const go={
    queue(){const find=()=>document.querySelector('#posts [data-post-id="'+numId(n.ref)+'"]');
      openSection("queue");if(find())return showFound(find());
      const who=document.getElementById("q-assignee");if(who)who.value="";clearQueueFilters();
      if(!find()){queueShowLimit=posts.length;renderPosts();}
      showFound(find())||gone();},
    share(){openSection("queue");showFound(document.getElementById("share-links-list"));},
    publish(){openSection("queue");showFound(document.getElementById("publish-queue"));},
    outreach(){const find=()=>document.querySelector('#outreach-list [data-fkey="out-status-'+numId(n.ref)+'"]')?.closest(".item");
      openSection("outreach");if(find())return showFound(find());
      document.getElementById("o-search").value="";document.getElementById("o-filter").value="";document.getElementById("o-sort").value="due";renderOutreach();
      showFound(find())||gone();},
    contacts(){openSection("contacts");window.OmniContacts?.openContact(n.ref);},
    account(){const [plat,handle]=n.ref.split("|"),i=PLATFORMS.findIndex(p=>basePlatform(p.name)===plat&&normHandle(p.user)===normHandle(handle));
      openSection(i<0?"connect":"accounts");if(i>=0)openAccountPop(i);},
    backup(){openSection("settings/backup");showFound(document.getElementById("backup-anchor"));},
    whatsapp(){openSection("whatsapp");window.OmniWhatsAppHub?.show("chats");let tries=0;
      const open=()=>{if(window.OmniWhatsAppInbox?.openThread?.(n.ref,n.draft||""))return;
        if(++tries<15)return void setTimeout(open,150);if(n.draft!==undefined)window.OmniWhatsAppHub?.show("tools");gone();};open();},
    inbox(){const kind=n.go==="comments"?"comment":"dm",cfg=INBOX_PANES[kind];openSection(n.go);
      if(!inbox.some(x=>x.id===n.ref))return gone();
      if(!document.querySelector("#"+cfg.list+' [data-id="'+numId(n.ref)+'"]')){inboxPlat[kind]="";document.getElementById(cfg.search).value="";document.getElementById(cfg.filter).value="";}
      openInboxChat(n.ref,kind);}
  };
  (go[n.go]||go.inbox)();renderNavCounts();
}
function openNotifById(id){const n=notifFind(id);if(n)openNotif(n);else openNotifPanel();}
navigator.serviceWorker?.addEventListener("message",e=>{if(e.data&&typeof e.data.alert==="string")openNotifById(e.data.alert);});

function renderNotif(){
  const list=document.getElementById("notif-list"),panel=document.getElementById("notif-panel");if(!list||panel.hidden)return;
  const {needs,alerts,away}=notifItems(),all=[...needs,...alerts],fresh=all.filter(n=>!n.read).length;
  const nn=document.getElementById("notif-new");nn.textContent=fresh?fresh+" unread":"";nn.hidden=!fresh;
  document.getElementById("notif-allread").hidden=!fresh;
  const dots='<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><circle cx="5" cy="12" r="1.8" fill="currentColor"/><circle cx="12" cy="12" r="1.8" fill="currentColor"/><circle cx="19" cy="12" r="1.8" fill="currentColor"/></svg>';
  const row=n=>{const open=notifOpenRow===n.id;
    return `<div class="nt-row${n.read?"":" unread"}" role="listitem" data-nid="${esc(n.id)}"><button type="button" class="notif-item" data-nt="open">${n.plat?`<span class="nt-plat">${platChip(n.plat)}</span>`:avaChip(n.icon)}<span class="notif-main"><b>${esc(n.title)}${n.read?"":'<span class="sr-only">, unread</span>'}</b><span>${esc(n.sub)}</span><small class="nt-meta">${n.tag?`<em class="${n.cls}">${esc(n.tag)}</em>`:""}${n.when?`<span>${esc(n.when)}</span>`:""}</small></span>${n.read?"":'<i class="notif-dot" aria-hidden="true"></i>'}</button><button type="button" class="nt-more" data-nt="more" aria-expanded="${open}" aria-label="Options for ${esc(n.title)}" title="Options">${dots}</button>${open?`<div class="nt-acts" role="group" aria-label="Options"><button type="button" class="ghost small" data-nt="read">${n.read?"Mark as unread":"Mark as read"}</button><button type="button" class="ghost small" data-nt="snooze">Snooze until tomorrow</button><button type="button" class="ghost small" data-nt="hide">Dismiss</button></div>`:""}</div>`;};
  const group=(key,label,items)=>{if(!items.length)return "";const max=notifShown[key]||40;
    return `<div class="notif-group" id="nt-g-${key}">${label}<span>${items.length}</span></div><div role="list" aria-labelledby="nt-g-${key}">${items.slice(0,max).map(row).join("")}</div>`
      +(items.length>max?`<button type="button" class="ghost small nt-all" data-nt="all" data-key="${key}">Show ${Math.min(40,items.length-max)} more</button>`:"");};
  const html=(notifTab!=="alerts"?group("needs","Needs you",needs):"")+(notifTab!=="needs"?group("alerts","Messages and comments",alerts):"");
  const empty=notifTab==="alerts"?["No message is waiting for a reply.","New messages, comments and WhatsApp chats show up here.","inbox","Open Messages"]
    :notifTab==="needs"?["Nothing is due.","Posts and follow-ups show up here on the day they are due.","composer","Write a post"]
    :["You are all caught up.","Posts that are due, new messages and follow-ups show up here.","composer","Write a post"];
  /* Keep the place in the list and the focus when it is drawn again */
  const act=document.activeElement,rowEl=act&&list.contains(act)?act.closest("[data-nid]"):null,at=rowEl?[...list.querySelectorAll("[data-nid]")].indexOf(rowEl):-1,nt=act&&act.dataset?act.dataset.nt:"",top=list.scrollTop;
  list.innerHTML=html||`<div class="empty"><b>${empty[0]}</b> ${empty[1]}<div class="emptyact"><button type="button" class="ghost small" data-nt="go" data-go="${empty[2]}">${empty[3]}</button></div></div>`;
  list.scrollTop=top;
  if(rowEl){const rows=[...list.querySelectorAll("[data-nid]")],same=rows.find(r=>r.dataset.nid===rowEl.dataset.nid);
    ((same&&same.querySelector('[data-nt="'+nt+'"]'))||(same||rows[Math.min(at,rows.length-1)])?.querySelector(".notif-item")||panel).focus({preventScroll:!!same});}
  else if(act&&act.closest&&act.closest("#notif-panel")&&act.hidden)panel.focus();
  const ask="Notification" in window&&Notification.permission==="default"&&needs.length&&!notifState().ask;
  document.getElementById("notif-foot").innerHTML=
    (ask?`<div class="nt-ask"><p><b>Show an alert when something is due?</b> ${REMIND_LINE}</p><div><button type="button" class="btn small" data-nt="ask">Turn on alerts</button><button type="button" class="plain small" data-nt="noask">Not now</button></div></div>`:"")
    +(away.length?`<div class="nt-line"><span>${plural(away.length,"item","items")} snoozed</span><button type="button" class="plain small" data-nt="wake">Show now</button></div>`:"")
    +`<div class="nt-line"><span>${remindersOn()?"Alerts are on while OmniSocial is open":""}</span><button type="button" class="plain small" data-nt="go" data-go="inbox">Open Messages</button><button type="button" class="plain small" data-nt="prefs">Settings</button></div>`;
}
function openNotifPanel(){const panel=document.getElementById("notif-panel");if(!panel)return;
  panel.hidden=false;notifOpenRow="";notifShown={};renderNotif();document.getElementById("notif-list").scrollTop=0;
  document.getElementById("notif-btn")?.setAttribute("aria-expanded","true");
  (panel.querySelector(".notif-item")||panel).focus({preventScroll:true});}
function closeNotif(back){const panel=document.getElementById("notif-panel");if(!panel||panel.hidden)return;
  panel.hidden=true;const b=document.getElementById("notif-btn");if(b){b.setAttribute("aria-expanded","false");if(back)b.focus();}}
(function(){
  const panel=document.getElementById("notif-panel"),btn=document.getElementById("notif-btn");if(!panel||!btn)return;
  btn.setAttribute("aria-haspopup","dialog");btn.setAttribute("aria-expanded","false");btn.setAttribute("aria-controls","notif-panel");
  panel.tabIndex=-1;panel.insertAdjacentHTML("beforeend",'<div id="notif-foot"></div>');
  const allBtn=document.getElementById("notif-allread");allBtn.textContent="Mark all read";
  const tabs=panel.querySelector(".notif-tabs");tabs.setAttribute("role","group");
  const alertsTab=tabs.querySelector('[data-notif-tab="alerts"]');if(alertsTab)alertsTab.textContent="Messages";
  btn.addEventListener("click",e=>{e.stopPropagation();if(panel.hidden)openNotifPanel();else closeNotif();});
  document.addEventListener("click",e=>{if(!panel.hidden&&e.target.isConnected&&!e.target.closest("#notif-panel,#notif-btn,#toast"))closeNotif();});
  panel.addEventListener("focusout",e=>{const to=e.relatedTarget;if(to&&!panel.hidden&&!to.closest("#notif-panel,#notif-btn,#toast"))closeNotif();});
  tabs.addEventListener("click",e=>{const b=e.target.closest("[data-notif-tab]");if(!b)return;notifTab=b.dataset.notifTab;
    tabs.querySelectorAll("[data-notif-tab]").forEach(x=>x.setAttribute("aria-pressed",String(x===b)));document.getElementById("notif-list").scrollTop=0;renderNotif();});
  allBtn.addEventListener("click",()=>{const {needs,alerts}=notifItems(),items=[...needs,...alerts].filter(n=>!n.read);
    if(items.length&&markNotifs(items,true,plural(items.length,"item","items")+" marked as read"))(panel.querySelector(".notif-item")||panel).focus({preventScroll:true});});
  const act=(what,el)=>{
    const row=el.closest("[data-nid]"),n=row&&notifFind(row.dataset.nid);
    if(row&&!n)return renderNotif();
    if(what==="open")return openNotif(n);
    if(what==="more"){notifOpenRow=notifOpenRow===n.id?"":n.id;renderNotif();
      const acts=panel.querySelector(".nt-acts");if(acts)acts.scrollIntoView({block:"nearest"});return;}
    if(row)notifOpenRow="";
    if(what==="read")return markNotifs([n],!n.read,n.chat?"Marked as read":"");
    if(what==="snooze")return snoozeNotif(n);
    if(what==="hide")return hideNotif(n);
    if(what==="all"){notifShown[el.dataset.key]=(notifShown[el.dataset.key]||40)+40;return renderNotif();}
    if(what==="wake"){const st=notifState();patchNotifState(Object.fromEntries(Object.entries(st).filter(([,v])=>v.snooze).map(([id,v])=>[id,{snooze:0}])));notifChanged();return (panel.querySelector(".notif-item")||panel).focus();}
    if(what==="ask")return enableNotifications();
    if(what==="noask"){patchNotifState({ask:{hide:1}});return renderNotif();}
    if(what==="prefs"){closeNotif();openSection("settings/notifications");return showFound(document.getElementById("notifications-anchor"));}
    if(what==="go"){closeNotif();openSection(el.dataset.go);}
  };
  panel.addEventListener("click",e=>{const b=e.target.closest("[data-nt]");if(b)act(b.dataset.nt,b);});
  document.addEventListener("keydown",e=>{
    if(panel.hidden)return;
    if(e.key==="Escape"&&!document.querySelector("dialog[open]")){e.preventDefault();e.stopPropagation();
      const row=notifOpenRow&&panel.contains(document.activeElement);if(row){const id=notifOpenRow;notifOpenRow="";renderNotif();
        [...panel.querySelectorAll("[data-nid]")].find(r=>r.dataset.nid===id)?.querySelector(".nt-more").focus();return;}
      return closeNotif(true);}
    if(!panel.contains(document.activeElement)||e.altKey||e.ctrlKey||e.metaKey)return;
    const items=[...panel.querySelectorAll(".notif-item")],here=document.activeElement.closest("[data-nid]"),i=here?items.indexOf(here.querySelector(".notif-item")):-1;
    const to={ArrowDown:Math.min(i+1,items.length-1),ArrowUp:Math.max(i-1,0),Home:0,End:items.length-1}[e.key];
    if(to!==undefined&&items[to]){e.preventDefault();items[to].focus();}
    else if(e.key==="Delete"&&here){e.preventDefault();act("hide",here.firstElementChild);}
  },true);
})();

/* The same data open in two tabs: a change made in the other one is taken over here at once, so no tab shows
   old data or saves it over newer data. Rows keep their object, so work in progress on one stays connected. */
function mergeRows(cur,next){const old=new Map(cur.filter(x=>x&&x.id!==undefined).map(x=>[x.id,x]));
  const rows=next.map(n=>{const o=old.get(n.id);if(!o)return n;Object.keys(o).forEach(k=>{if(!(k in n))delete o[k];});return Object.assign(o,n);});
  cur.length=0;rows.forEach(r=>cur.push(r));}
function mergeMap(cur,next){Object.keys(cur).forEach(k=>delete cur[k]);Object.assign(cur,next);}
const TAB_DATA={
  "sm-posts":v=>mergeRows(posts,sanitizePosts(v)),"sm-inbox":v=>mergeRows(inbox,sanitizeInbox(v)),"sm-outreach":v=>mergeRows(outreach,sanitizeOutreach(v)),
  "sm-stats":v=>mergeRows(stats,sanitizeStats(v)),"sm-bio":v=>mergeRows(bio,sanitizeBio(v)),"sm-custom":v=>mergeRows(customItems,sanitizeCustom(v)),"sm-media":v=>mergeRows(mediaLinks,sanitizeMedia(v)),
  "sm-notes":v=>mergeMap(notes,sanitizeNotes(v)),"sm-connected":v=>mergeMap(connected,sanitizeConnected(v)),
  "sm-assignees":v=>{members=sanitizeMembers(v);renderEmployees();},
  "sm-competitors":()=>{competitors=loadCompetitors();},
  "sm-accounts-list":v=>{const rows=(Array.isArray(v)?v:[]).filter(a=>a&&typeof a.name==="string"&&typeof a.user==="string"&&resolvePlatform(basePlatform(a.name)));
    if(rows.length){PLATFORMS.splice(0,PLATFORMS.length,...rows.slice(0,100).map(a=>({name:a.name,user:a.user,url:safeUrl(a.url)||"",color:/^#[0-9a-f]{6}$/i.test(a.color||"")?a.color:"#888"})));refreshAccountDropdowns();}},
  "sm-contacts":()=>{window.OmniContacts?.load?.();},
  "sm-wa-local-threads":()=>{window.OmniWhatsAppInbox?.refresh?.();},"sm-wa-thread-meta":()=>{window.OmniWhatsAppInbox?.refresh?.();},"sm-wa-saved-replies":()=>{window.OmniWhatsAppInbox?.refresh?.();},
  "sm-sites":()=>{if(currentSection!=="sites")window.OmniSites?.load?.();},"sm-campaigns":()=>{if(currentSection!=="campaigns")window.OmniCampaigns?.load?.();}
};
let tabTimer=0,lastTyped=0;
document.addEventListener("input",()=>{lastTyped=Date.now();},true);
/* Draws the open page again and gives back what was typed. Sites and Campaigns guard their own open forms. */
function refreshSection(){
  clearTimeout(tabTimer);
  if(Date.now()-lastTyped<2000||document.querySelector("dialog[open]")){tabTimer=setTimeout(refreshSection,2000);return;}
  if(currentSection==="sites"||currentSection==="campaigns")return renderNavCounts();
  const sec=document.querySelector(".section.active"),act=document.activeElement,held=act&&sec&&sec.contains(act)&&act.id?act:null,caret=held&&typeof held.selectionStart==="number"?held.selectionStart:null;
  const typed=sec?[...sec.querySelectorAll("textarea[id],input[id]:not([type=file],[type=checkbox],[type=radio])")].filter(f=>f.value!==f.defaultValue).map(f=>[f,f.value]):[];
  /* A reply in progress keeps its chat open, a newer message must not take its place */
  if(!inboxIsMobile())typed.forEach(([f])=>{if(f.dataset.chatId&&Object.hasOwn(inboxOpen,f.dataset.chatKind))inboxOpen[f.dataset.chatKind]=Number(f.dataset.chatId);});
  renderAll();
  typed.forEach(([f,v])=>{const n=document.getElementById(f.id);if(n&&n!==f&&!n.value&&(n.dataset.chatId||"")===(f.dataset.chatId||""))n.value=v;});
  if(held&&!held.isConnected){const n=document.getElementById(held.id);if(n){n.focus({preventScroll:true});if(caret!==null)try{n.setSelectionRange(caret,caret);}catch(e){}}}
}
window.addEventListener("storage",e=>{
  /* localStorage is a view of one workspace here, the event names the real storage. No storageArea: passed on by workspaces.js */
  const area=e.storageArea,ws=window.OmniWorkspaces;
  if(area&&area!==localStorage&&!(ws&&ws.isLocal(area))||e.key!==null&&(!e.key.startsWith("sm-")||e.key.endsWith("-tmp")))return;
  const keys=e.key===null?Object.keys(TAB_DATA):[e.key];
  if(keys.some(k=>TAB_DATA[k])){
    keys.forEach(k=>{try{TAB_DATA[k](store.get(k,null));}catch(err){}});
    /* These pages write their own number in the side bar when they open */
    [["sm-contacts","nav-contacts"],["sm-sites","nav-sites"],["sm-campaigns","nav-campaigns"]].forEach(([k,id])=>{if(!keys.includes(k))return;
      const el=document.getElementById(id),v=store.get(k,[]);if(el)el.textContent=Array.isArray(v)&&v.length?String(v.length):"";});
    renderNavCounts();clearTimeout(tabTimer);tabTimer=setTimeout(refreshSection,120);
  }else if(e.key==="sm-prefs"||e.key==="sm-notif-state"){paintNotifBadge();paintNotifyState();}
  else if(e.key==="sm-theme"&&/^(light|dark)$/.test(e.newValue||"")&&document.documentElement.dataset.theme!==e.newValue){document.documentElement.dataset.theme=e.newValue;paintTheme();}
});
(function(){
  const btn=document.getElementById("profile-btn"),pop=document.getElementById("profile-pop");if(!btn||!pop)return;
  pop.innerHTML=`<div class="pp-head"><span class="sup sup-ava pp-ava" id="pp-ava" aria-hidden="true">Me</span><div class="pp-id"><b id="pp-name">Your name</b><span id="pp-status">Local only. Data stays in this browser.</span></div></div><button type="button" class="pp-edit" role="menuitem" data-pgo="rename">Edit name</button><div class="pp-list"><button type="button" role="menuitem" data-pgo="accounts"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg><span>Accounts</span></button><button type="button" role="menuitem" data-pgo="settings"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/></svg><span>Settings</span></button><button type="button" role="menuitem" data-pgo="backend"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="11" width="18" height="10" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg><span>Server login</span></button><button type="button" role="menuitem" class="pp-theme" data-pgo="theme"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/></svg><span>${esc(themeBtn.title)}</span></button><button type="button" role="menuitem" data-pgo="shortcuts"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/></svg><span>Keyboard shortcuts</span></button></div><div class="pp-sep" role="separator"></div><div class="pp-list"><a role="menuitem" href="help.html"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 1-1 1.7M12 17h.01"/></svg><span>Help</span></a><a role="menuitem" href="privacy.html"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3 4 6v6c0 5 3.4 8 8 9 4.6-1 8-4 8-9V6l-8-3Z"/></svg><span>Privacy</span></a><a role="menuitem" href="terms.html"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z"/><path d="M14 3v5h5M9 13h6M9 17h6"/></svg><span>Terms</span></a></div>`;
  const initials=n=>(n.trim().split(/\s+/).slice(0,2).map(w=>w[0]).join("")||"Me").toUpperCase();
  function paint(){const name=store.get("sm-profile-name","")||"";
    document.getElementById("pp-name").textContent=name||"Add your name";
    const ini=name?initials(name):"Me";document.getElementById("pp-ava").textContent=ini;btn.querySelector(".sup-ava").textContent=ini;
    document.getElementById("pp-status").textContent=backend&&backend.token?"Signed in as "+(backend.email||"your backend account"):"Local only. Data stays in this browser.";}
  function toggle(force){const open=force!==undefined?force:pop.hidden;pop.hidden=!open;btn.setAttribute("aria-expanded",String(open));
    if(open){paint();const f=pop.querySelector("button,a");if(f)f.focus();}}
  btn.addEventListener("click",e=>{e.stopPropagation();toggle();});
  pop.addEventListener("click",e=>e.stopPropagation());
  document.addEventListener("click",()=>toggle(false));
  document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!pop.hidden){toggle(false);btn.focus();}});
  pop.addEventListener("focusout",e=>{const to=e.relatedTarget;if(to&&to!==btn&&!pop.contains(to))toggle(false);});
  pop.addEventListener("keydown",e=>{const items=[...pop.querySelectorAll("[role=menuitem]")],i=items.indexOf(document.activeElement),n=items.length;
    const to={ArrowDown:(i+1)%n,ArrowUp:(i-1+n)%n,Home:0,End:n-1}[e.key];if(i<0||to===undefined)return;e.preventDefault();items[to].focus();});
  pop.addEventListener("click",async e=>{const b=e.target.closest("[data-pgo]");if(!b)return;const k=b.dataset.pgo;toggle(false);if(k==="theme"){themeBtn.click();return;}
    if(k==="rename"){const v=await askPrompt("Your name, shown on your profile.",store.get("sm-profile-name","")||"");
      if(v===null||v===undefined)return;const t=String(v).trim().slice(0,60);store.set("sm-profile-name",t);paint();toast(t?"Name saved":"Name cleared");return;}
    if(k==="shortcuts"){shortcutsDlg.showModal();return;}
    if(k==="backend"){openSection("settings/login");return;}
    openSection(k);});
  document.addEventListener("sm-profile-change",paint);
  paint();})();
/* The answers live in assistant-answers.js: exact numbers from this browser's data, help, and caption drafts. */
function aiAnswer(q){return window.OmniAnswers?window.OmniAnswers.plain(q):"The answers did not load. Refresh the page and ask again.";}
function askAI(q){
  const out=document.getElementById("ai-answer");if(!out)return;
  out.textContent=aiAnswer(q);
}
document.getElementById("ai-ask")?.addEventListener("click",()=>askAI(document.getElementById("ai-input")?.value));
document.getElementById("ai-input")?.addEventListener("keydown",e=>{if(e.key==="Enter")askAI(e.target.value);});
document.querySelectorAll("[data-ai-q]").forEach(b=>b.addEventListener("click",()=>{
  const inp=document.getElementById("ai-input");if(inp)inp.value=b.dataset.aiQ;askAI(b.dataset.aiQ);}));
/* AI assistant page: chats are kept in this browser and are part of the backup. */
const CHAT_MAX=30,CHAT_MSGS=200;
function loadAiChats(){const v=store.get("sm-ai-chats",[]);return Array.isArray(v)?v.filter(c=>c&&typeof c==="object"&&Array.isArray(c.msgs)).map(c=>({...c,id:numId(c.id)||uid(),msgs:c.msgs.filter(m=>m&&typeof m==="object"&&!m.wait)})):[];}
let aiChats=loadAiChats();
let aiChatId=aiChats.length?aiChats[0].id:null;
function saveAiChats(){return store.set("sm-ai-chats",aiChats.slice(0,CHAT_MAX).map(c=>({...c,msgs:c.msgs.filter(m=>!m.wait).slice(-CHAT_MSGS)})));}
function reloadAiChats(){aiChats=loadAiChats();aiChatId=aiChats.length?aiChats[0].id:null;renderAssistant();}
function currentChat(){return aiChats.find(c=>c.id===aiChatId)||null;}
function chatMsgHTML(m,i){
  if(m.role==="user")return `<div class="chat-msg user"><span class="sup sup-ava" aria-hidden="true">You</span><div class="chat-bubble">${esc(m.text)}</div></div>`;
  const rows=Array.isArray(m.rows)?m.rows:[],links=Array.isArray(m.links)?m.links:[],asks=Array.isArray(m.asks)?m.asks:[],c=m.cap&&typeof m.cap==="object"?m.cap:null;
  const row=(r,k)=>{const tx=`<b>${esc(r.t)}</b>${r.s?`<span>${esc(r.s)}</span>`:""}`;
    return r.go?`<button type="button" class="as-row" data-as-row="${i}:${k}">${tx}</button>`:`<div class="as-row">${tx}</div>`;};
  const by=m.by||(c&&c.by),about=c?[c.platform,c.lang==="ur"?"Roman Urdu":"English"].filter(Boolean).join(" · "):"";
  return `<div class="chat-msg ai${m.wait?" wait":""}"><span class="sup sup-ava" aria-hidden="true">AI</span><div class="chat-bubble">
    <p class="as-text">${esc(m.text)}</p>
    ${rows.length?`<div class="as-rows">${rows.map(row).join("")}</div>`:""}
    ${c?`<div class="as-cap"><label class="flabel" for="as-cap-${i}">Caption draft${about?" · "+esc(about):""}</label><textarea id="as-cap-${i}" data-as-cap="${i}" rows="6" spellcheck="true">${esc(c.text)}</textarea>
      ${c.note?`<p class="as-by">${esc(c.note)}</p>`:""}
      <div class="as-acts"><button type="button" class="btn" data-as-use="${i}">Use in a post</button><button type="button" class="ghost" data-as-again="${i}">Another version</button><button type="button" class="ghost" data-as-copy="${i}">Copy</button></div></div>`:""}
    ${links.length?`<div class="as-acts">${links.map((l,k)=>`<button type="button" class="${k?"ghost":"btn"}" data-as-link="${i}:${k}">${esc(l.l)}</button>`).join("")}</div>`:""}
    ${asks.length?`<div class="as-asks">${asks.map((a,k)=>`<button type="button" class="chipbtn" data-as-ask="${i}:${k}">${esc(a)}</button>`).join("")}</div>`:""}
    ${by?`<p class="as-by">Written by ${esc(by)} on this computer. Check it before you use it.</p>`:c?'<p class="as-by">Built from writing patterns, not by an AI model.</p>':""}
  </div></div>`;
}
function renderAssistant(){
  try{void aiChats;}catch(e){return;} /* hash se seedha khule to init ke baad render hoga */
  const hist=document.getElementById("chat-history"),box=document.getElementById("chat-messages");
  if(!hist||!box)return;
  hist.innerHTML=aiChats.length?aiChats.map(c=>
    `<div class="chat-hist-item${c.id===aiChatId?" active":""}" role="listitem">
       <button type="button" class="chat-hist-open" data-chat-open="${numId(c.id)}"${c.id===aiChatId?' aria-current="true"':""}>${esc(c.title||"New chat")}</button>
       <button type="button" class="chat-hist-del chat-hist-name" data-chat-name="${numId(c.id)}" title="Rename" aria-label="Rename chat ${esc(c.title||"")}"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16zM13 7l4 4"/></svg></button>
       <button type="button" class="chat-hist-del" data-chat-del="${numId(c.id)}" title="Delete" aria-label="Delete chat ${esc(c.title||"")}">×</button>
     </div>`).join("")
    :'<div class="chat-hist-empty">No chats yet. Ask your first question.</div>';
  const chat=currentChat(),busy=!!(chat&&chat.msgs.length);
  box.innerHTML=busy?chat.msgs.map(chatMsgHTML).join("")
    :`<div class="chat-empty"><span class="sup sup-ava" aria-hidden="true">AI</span>
       <b>How can I help with today's work?</b>
       <span>Ask about your posts, followers and messages, get a caption, or ask how something works.</span>
       <span class="chat-plat-row" aria-hidden="true">${["Instagram","Facebook","LinkedIn","YouTube","TikTok"].map(n=>platChip(n)).join("")}</span></div>`;
  document.querySelector("#s-assistant .chat-main")?.classList.toggle("has-chat",busy);
  const model=window.OmniAnswers?.modelName?.()||"",note=document.querySelector("#s-assistant .chat-note");
  if(note)note.textContent="Answers come from your work on this device. "+(model?"Captions are written by "+model+" on this computer.":"Captions are built from writing patterns, not by an AI model.");
  box.querySelectorAll("textarea").forEach(growField);
  box.scrollTop=box.scrollHeight;
}
function growField(t){t.style.setProperty("height","auto");t.style.setProperty("height",Math.min(t.scrollHeight+2,t.id==="chat-input"?160:420)+"px");}
/* On a phone the page scrolls, not the message list, so the new answer is brought into view. */
function showLastMsg(){const box=document.getElementById("chat-messages"),last=box&&box.lastElementChild;
  if(last&&box.scrollHeight<=box.clientHeight+2){const q=last.previousElementSibling||last;q.scrollIntoView({block:"start",behavior:"instant"});}}
function lastCaption(chat){for(let i=chat.msgs.length-1;i>=0;i--)if(chat.msgs[i].cap)return chat.msgs[i].cap;return null;}
async function addAnswer(chat,reply,ask){
  const live=window.OmniAnswers?.modelName?.();
  if(!live||!(reply.cap||reply.miss)){chat.msgs.push({role:"ai",...reply});return;}
  const wait={role:"ai",text:"Writing with "+live+" on this computer. This can take a while.",wait:true};
  chat.msgs.push(wait);renderAssistant();showLastMsg();
  const r=reply.cap?await window.OmniAnswers.modelCaption(reply.cap):await window.OmniAnswers.modelAnswer(ask);
  const at=chat.msgs.indexOf(wait),done=!r?{...reply,text:reply.cap?live+" did not answer, so this draft is built from writing patterns.":reply.text}
    :reply.cap?{...reply,cap:{...reply.cap,text:r.text,note:"",by:r.by}}:{text:r.text,by:r.by};
  if(at>=0)chat.msgs[at]={role:"ai",...done};
}
async function sendChat(q){
  const text=String(q||"").trim().slice(0,4000);if(!text)return;
  let chat=currentChat();
  if(!chat){chat={id:Date.now(),title:sliceChars(text,42),msgs:[]};aiChats.unshift(chat);aiChatId=chat.id;}
  if(!chat.msgs.length&&!chat.named)chat.title=sliceChars(text,42);
  const last=lastCaption(chat);
  chat.msgs.push({role:"user",text});
  aiChats=[chat,...aiChats.filter(c=>c.id!==chat.id)].slice(0,CHAT_MAX);
  const inp=document.getElementById("chat-input");if(inp){inp.value="";growField(inp);}
  await addAnswer(chat,window.OmniAnswers?window.OmniAnswers.answer(text,{last}):{text:aiAnswer(text)},text);
  saveAiChats();renderAssistant();showLastMsg();
  if(inp&&!matchMedia("(pointer: coarse)").matches)inp.focus({preventScroll:true});
}
/* Puts a draft into Write a post. A draft or an edit that is already open there is only replaced after a yes. */
async function useInPost(d,msg){
  if(editId){if(!(await askConfirm("You are editing a post. Stop editing it and start a new one with this text?",{okLabel:"Start new"})))return false;await cancelEdit();}
  if(draftHasContent(collectComposerDraft())&&!(await askConfirm("Write a post already has a draft. Replace it with this one?",{okLabel:"Replace"}))){openSection("composer");return false;}
  applyComposerDraft({text:d.text,platform:LIMITS[d.platform]?d.platform:document.getElementById("p-platform").value,type:d.type||"post"});
  if(window.__renderCross)window.__renderCross();
  openSection("composer");saveComposerDraft();
  const t=document.getElementById("p-text");t.focus({preventScroll:true});t.setSelectionRange(0,0);
  toast(msg||"Added to Write a post. Check it, then add it to the queue");return true;
}
(function chatWire(){
  const old=document.getElementById("chat-input"),box=document.getElementById("chat-messages"),hist=document.getElementById("chat-history");if(!old||!box||!hist)return;
  let inp=old;
  if(old.tagName!=="TEXTAREA"){inp=document.createElement("textarea");inp.id="chat-input";inp.rows=1;inp.maxLength=4000;
    inp.placeholder=innerWidth<=760?"Ask, or get a caption":"Ask about your work, or ask for a caption";inp.setAttribute("aria-label","Message the AI assistant");inp.setAttribute("enterkeyhint","send");old.replaceWith(inp);}
  inp.addEventListener("input",()=>growField(inp));
  inp.addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey&&!e.isComposing){e.preventDefault();sendChat(inp.value);}});
  document.getElementById("chat-send")?.addEventListener("click",()=>{if(inp.value.trim())sendChat(inp.value);else inp.focus();});
  document.getElementById("chat-new")?.addEventListener("click",()=>{aiChatId=null;renderAssistant();inp.focus();});
  const sug=document.getElementById("chat-suggest");
  if(sug)sug.insertAdjacentHTML("beforeend",["Who is waiting for a reply?","How many followers do I have?"].map(q=>`<button type="button" class="chipbtn" data-chat-q="${esc(q)}">${esc(q)}</button>`).join(""));
  sug?.addEventListener("click",e=>{const b=e.target.closest("[data-chat-q]");if(b)sendChat(b.dataset.chatQ);});
  hist.addEventListener("click",async e=>{
    const open=e.target.closest("[data-chat-open]"),del=e.target.closest("[data-chat-del]"),name=e.target.closest("[data-chat-name]");
    if(open){aiChatId=+open.dataset.chatOpen;renderAssistant();return;}
    if(name){const c=aiChats.find(x=>x.id===+name.dataset.chatName);if(!c)return;
      const v=await askPrompt("Name of this chat.",c.title||"");if(v===null||v===undefined||!String(v).trim())return;
      c.title=sliceChars(String(v).trim(),60);c.named=true;if(saveAiChats())toast("Chat renamed");renderAssistant();return;}
    if(del){const id=+del.dataset.chatDel,at=aiChats.findIndex(x=>x.id===id);if(at<0)return;
      const gone=aiChats[at],was=aiChatId;aiChats.splice(at,1);if(aiChatId===id)aiChatId=aiChats.length?aiChats[0].id:null;
      saveAiChats();renderAssistant();
      toast("Chat deleted",()=>{if(!aiChats.some(x=>x.id===id))aiChats.splice(Math.min(at,aiChats.length),0,gone);aiChatId=was;saveAiChats();renderAssistant();});}
  });
  const at=(el,k)=>{const [i,j]=el.dataset[k].split(":").map(Number),m=currentChat()?.msgs[i];return {m,i,j};};
  box.addEventListener("click",async e=>{
    const b=e.target.closest("button");if(!b)return;const chat=currentChat();if(!chat)return;
    if(b.dataset.asRow){const x=at(b,"asRow");window.OmniAnswers?.open(x.m?.rows?.[x.j]?.go);}
    else if(b.dataset.asLink){const x=at(b,"asLink");window.OmniAnswers?.open(x.m?.links?.[x.j]?.go);}
    else if(b.dataset.asAsk){const x=at(b,"asAsk");sendChat(x.m?.asks?.[x.j]);}
    else if(b.dataset.asCopy){copyText(at(b,"asCopy").m.cap.text,"Caption copied");}
    else if(b.dataset.asUse){const c=at(b,"asUse").m.cap;useInPost({text:c.text,platform:c.platform});}
    else if(b.dataset.asAgain){const c=at(b,"asAgain").m.cap,spec={...c,n:(c.n|0)+1};["text","note","by"].forEach(k=>delete spec[k]);
      await addAnswer(chat,window.OmniAnswers.captionReply(spec,"Another version of the same caption."),"");saveAiChats();renderAssistant();showLastMsg();}
  });
  let t=0;
  box.addEventListener("input",e=>{const a=e.target.closest("[data-as-cap]");if(!a)return;const m=currentChat()?.msgs[+a.dataset.asCap];
    if(m&&m.cap){m.cap.text=a.value.slice(0,8000);growField(a);clearTimeout(t);t=setTimeout(saveAiChats,400);}});
})();
renderAssistant();
document.addEventListener("DOMContentLoaded",()=>renderAssistant()); /* once more when the answers file is there, for the line under the box */

cmdInput.addEventListener("input",()=>{cmdActive=0;renderCmd();});
cmdInput.addEventListener("keydown",e=>{
  if(e.key==="ArrowDown"){e.preventDefault();cmdActive=Math.min(cmdActive+1,cmdItems.length-1);renderCmd();}
  else if(e.key==="ArrowUp"){e.preventDefault();cmdActive=Math.max(cmdActive-1,0);renderCmd();}
  else if(e.key==="Enter"&&!e.isComposing){e.preventDefault();runCmd(cmdActive);}
  else if(e.key==="Escape"){e.preventDefault();cmdDlg.close();} /* a search field would only clear its text */
  else if((e.key==="Home"||e.key==="End")&&e.ctrlKey){e.preventDefault();cmdActive=e.key==="Home"?0:cmdItems.length-1;renderCmd();}
});
cmdDlg.addEventListener("click",e=>{if(e.target===cmdDlg)cmdDlg.close();});
document.addEventListener("keydown",e=>{
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="k"){
    e.preventDefault();cmdDlg.open?cmdDlg.close():openCmd();}
});
/* Cycle 7 (142): share link khulay to sirf wahi post dikhti hai.
   Backend address link mein hai, koi login/token nahi bheja jata. */
let shareCtx=null,shareLoadSeq=0;
async function openShareView(){
  const q=new URLSearchParams(location.search);
  const token=q.get("share"),be=(q.get("be")||"").replace(/\/+$/,"");
  if(!token||!be)return;
  let parsed;try{parsed=new URL(be)}catch(e){return;}
  /* Cycle 13 (361): password/query/hash wala backend address share
     link se bhi nahi chalta, token ghalat jagah nahi jata */
  if(parsed.username||parsed.password||parsed.search||parsed.hash)return;
  if(parsed.protocol!=="https:"&&!["localhost","127.0.0.1"].includes(parsed.hostname))return;
  shareCtx={token:token,be:be};
  const dlg=document.getElementById("share-dialog"),seq=++shareLoadSeq;
  try{
    const res=await fetch(be+"/api/share/"+encodeURIComponent(token));
    const d=await res.json().catch(()=>({}));
    if(seq!==shareLoadSeq)return; /* a newer load is on its way, an old answer must not replace it */
    if(!res.ok)throw new Error(d.error||"This link is not working");
    const p=d.post||{};
    document.getElementById("share-body").innerHTML=
      `<div class="pv-card"><div class="meta"><span>${esc(p.platform||"")}${p.account?" — "+esc(p.account):""}</span>`
      +`<span>${esc(p.date||"")}${p.time?" "+esc(clockText(p.time)):""}${p.timezone&&p.timezone!=="Asia/Karachi"?" ("+esc(p.timezone)+")":""}</span></div>` /* Cycle 15 (409) */
      +`<div class="text">${esc(p.text||"")}</div>`
      +(p.comment?`<div class="desc mt2">First comment: ${esc(p.comment)}</div>`:"")
      +(safeUrl(p.media)?`<div class="desc mt2">Media: <a href="${esc(safeUrl(p.media))}" target="_blank" rel="noopener noreferrer">${esc(p.media)}</a></div>`:"")
      +`</div>`;
    const dec={approve:"Approved",changes:"Changes requested",comment:"Comment"};
    document.getElementById("share-comments").innerHTML=(d.comments||[]).map(c=>
      `<div class="item"><div class="main"><div class="meta"><span>${esc(c.name||"Client")}</span><span>${esc(dec[c.decision]||c.decision)}</span></div>`
      +(c.body?`<div class="text">${esc(c.body)}</div>`:"")+`</div></div>`).join("");
    if(!dlg.open)dlg.showModal();
  }catch(e){
    if(seq!==shareLoadSeq)return;
    document.getElementById("share-body").innerHTML='<div class="empty"><b>This link no longer works.</b> '+esc(e.message)+'</div>';
    if(!dlg.open)dlg.showModal();
  }
}
let shareSending=false;
async function sendShareDecision(decision){
  if(!shareCtx||shareSending)return; // Cycle 9 (273): do click, do comment nahi
  shareSending=true;
  const shareBtns=document.querySelectorAll("#share-dialog .ask-actions button");
  shareBtns.forEach(b=>b.disabled=true);
  const name=document.getElementById("share-name").value.trim();
  const body=preserveText(document.getElementById("share-comment").value); /* Cycle 32 (800) */
  if(charCount(name)>80||charCount(body)>2000) /* Cycle 18 (490) */{shareSending=false;shareBtns.forEach(b=>b.disabled=false);
    return toast("Keep the name within 80 characters and the comment within 2,000");} /* Cycle 15 (409) */
  if(decision==="comment"&&!body){shareSending=false;shareBtns.forEach(b=>b.disabled=false);
    return toast("Write a comment first");}
  if(hasBadChars(name)||hasBadChars(body)){shareSending=false;shareBtns.forEach(b=>b.disabled=false); /* Cycle 36 (878) */
    return toast("The name or comment contains hidden control characters. Use plain text");}
  try{
    const res=await fetch(shareCtx.be+"/api/share/"+encodeURIComponent(shareCtx.token)+"/comment",{
      method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({name:name,body:body,decision:decision})});
    const d=await res.json().catch(()=>({}));
    if(!res.ok)throw new Error(d.error||"Could not send");
    document.getElementById("share-comment").value="";
    toast(d.note?d.note:decision==="approve"?(d.due_immediately?"Approved. This post is past its scheduled time and is due now":d.approved_applied||d.post_status==="ready"||d.post_status==="posted"?"Approved, thank you":"Approval sent. A team admin will also review it"):decision==="changes"?"Change request sent":"Comment sent"); /* Cycle 17 (468) + Cycle 27 (708) + Cycle 28 (718) */
    openShareView();
  }catch(e){toast(e.message);}
  finally{shareSending=false;shareBtns.forEach(b=>b.disabled=false);}
}
renderOnboard();paintNotifyState();checkNotifications();openShareView();
/* Every minute, also when the tab is in the background: that is when a reminder is useful. */
let clockDay=karachiDate();
setInterval(()=>{renderNavCounts();checkNotifications();
  if(clockDay!==karachiDate()){clockDay=karachiDate();refreshSection();}},60000); /* Cycle 15 (421): page khula rahe to due ki khabar bhi ati hai */

/* Cycle 8 (82): inline onclick khatam. Saaray handler data-act se
   aik hi jagah chaltay hain, CSP mein unsafe-inline nahi hai.
   data-args JSON hai; $this/$value/$checked/$datasetT khaas nishaan hain. */
function toggleQueueFilter(el){document.body.classList.toggle("qfilter-open");
  el.setAttribute("aria-expanded",document.body.classList.contains("qfilter-open"));}
function closeDialog(id){const d=document.getElementById(id);if(d)d.close();}
function closeAndOpen(id,section){closeDialog(id);openSection(section);}
function goInbox(){openSection("inbox");}
function goSettings(){openSection("settings");}
/* Opens Settings; with true it also focuses the first backend sign-in field. Used by the WhatsApp inbox sign-in prompt. */
function openSettings(focusSignIn=false){openSection(focusSignIn===true?"settings/login":"settings");
  if(focusSignIn===true)requestAnimationFrame(()=>{const input=["be-url","be-email","be-pass"].map(id=>document.getElementById(id)).find((x,i)=>x&&(i===2||!x.value));
    if(input&&input.getClientRects().length){input.scrollIntoView({block:"center",behavior:"instant"});input.focus({preventScroll:true});}});}
function closeAndInbox(id){closeDialog(id);goInbox();}
function closeAndCmd(id){closeDialog(id);openCmd();}
function closeAndTheme(id){closeDialog(id);document.getElementById("theme-toggle").click();}
function toggleAllTimes(){showAllTimes=!showAllTimes;renderBestTimes();}
function toggleAllPlatforms(){showAllPlatforms=!showAllPlatforms;renderPlatformChips();}
function rememberPrev(el){el.dataset.prev=el.value;}

/* Competitors: who to watch, their numbers by date, the posts that work for them, and what to make from all that.
   People type the numbers in. A public count is read only where the platform offers it officially, and only when asked. */
const COMP_FORMATS=["Reel or short","Carousel","Photo","Video","Text"];
const COMP_REMIND=[[7,"a week"],[14,"two weeks"],[30,"a month"],[0,"never"]];
const compTopics=v=>{const seen=new Set();return (Array.isArray(v)?v:String(v??"").split(/[,;\n]+/)).map(x=>sliceChars(String(x??"").replace(/^[\s#]+/,"").replace(/\s+/g," ").trim(),40)).filter(x=>x&&!seen.has(normSearch(x))&&seen.add(normSearch(x))).slice(0,12);};
/* Small pictures only: a backup file accepts texts of up to 120,000 characters */
const compPic=v=>typeof v==="string"&&v.length<118000&&/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(v)?v:"";
function cleanCompetitor(x){
  const num=v=>{const n=v===""||v===null||v===undefined?NaN:Math.round(Number(v));return Number.isFinite(n)&&n>=0&&n<1e11?n:null;},str=(v,n)=>String(v??"").slice(0,n);
  const c={...x,id:numId(x.id)||uid(),name:str(x.name,120),handle:str(x.handle,120),platform:str(x.platform,60),url:safeUrl(x.url)||"",note:str(x.note??x.topHookNote,1000),topics:compTopics(x.topics??x.contentPillars)};
  c.log=(Array.isArray(x.log)?x.log:[]).filter(r=>r&&validDate(r.date)&&num(r.followers)!==null).map(r=>({date:r.date,followers:num(r.followers),posts:num(r.posts)})).sort((a,b)=>a.date<b.date?-1:1).slice(-200);
  const seen=str(x.checkedAt,10);if(!c.log.length&&num(x.followers)&&validDate(seen))c.log=[{date:seen,followers:num(x.followers),posts:num(x.cadence)}]; /* older records hold one number on the competitor itself */
  c.ideas=(Array.isArray(x.ideas)?x.ideas:[]).filter(r=>r&&String(r.text||"").trim()).map(r=>({id:numId(r.id)||uid(),text:str(r.text,300),why:str(r.why,300),format:COMP_FORMATS.includes(r.format)?r.format:COMP_FORMATS[0],url:safeUrl(r.url)||"",date:validDate(r.date)?r.date:"",
    topics:compTopics(r.topics),stat:str(r.stat,60),thumbSrc:compPic(r.thumbSrc),used:validDate(r.used)?r.used:""})).slice(-60);
  return c;
}
const cleanCompetitors=v=>(Array.isArray(v)?v:[]).filter(x=>x&&typeof x==="object"&&String(x.name||"").trim()).slice(0,200).map(cleanCompetitor);
/* A sample record is one the sample data added. Once the user changes it, it gets an id of its own and is theirs. */
const compSampleIds=()=>{const ids=store.get("sm-demo",null)?.ids?.["sm-competitors"];return new Set(Array.isArray(ids)?ids.map(String):[]);};
const compIsSample=c=>compSampleIds().has(String(c.id));
const compOwnIt=c=>{if(compIsSample(c)){const old=c.id;c.id=uid();if(compUi.sel===old)compUi.sel=c.id;}};
function loadCompetitors(){
  const list=cleanCompetitors(store.get("sm-competitors",[])),more=window.OmniDemoData?.rivals,ids=compSampleIds();
  /* Sample data from an older version had one number and no posts */
  if(more)list.forEach(c=>{const s=!c.ideas.length&&c.log.length<2&&ids.has(String(c.id))&&more()[c.name];if(s)Object.assign(c,cleanCompetitor({...c,...s}));});
  return list;
}
let competitors=loadCompetitors();
const compUi={tab:"numbers",days:90,plat:"",topic:"",q:"",sort:"followers",sel:0,fmt:"",who:"",ptopic:"",more:false,adding:false};
function saveCompetitors(){const ok=store.set("sm-competitors",competitors);renderNavCounts();return ok;}
function reloadCompetitors(){competitors=loadCompetitors();renderCompetitors();}
const compById=id=>competitors.find(c=>numId(c.id)===numId(id));
const compUrl=c=>c.url||profileUrl({name:c.platform,user:c.handle,url:""});
const compDay=d=>new Date(d+"T00:00:00Z").toLocaleDateString("en-GB",{day:"numeric",month:"short",timeZone:"UTC",...(d.slice(0,4)===karachiDate().slice(0,4)?{}:{year:"numeric"})});
const compLast=c=>c.log[c.log.length-1];
const compFace=(c,plat,size)=>faceChip(c.name.replace(/[^\p{L}\p{N}]+/gu," ").trim()||c.name,plat,size);
const compUnder=c=>c.handle&&c.handle!==c.name?c.handle:c.platform||"No handle";
const compSide=p=>/^(LinkedIn|Facebook|Instagram|TikTok)/.exec(p||"")?.[0]||p||"Other";
const compPct=p=>{const a=Math.abs(p),t=a>=10?Math.round(a):Math.round(a*10)/10;return (t===0?"":p>0?"+":"-")+t+"%";};
const compWeek=n=>String(Math.round(n*10)/10);
/* 18,400 and 18.4K and 1,2M are all numbers people read on a profile. "" gives null, anything else NaN. */
function compNum(v){
  const t=String(v??"").replace(/[\s\u00a0]+/g,"");if(!t)return null;
  const m=/^(\d+(?:[.,]\d+)?)([kmb])$/i.exec(t);if(m)return Math.round(Number(m[1].replace(",","."))*{k:1e3,m:1e6,b:1e9}[m[2].toLowerCase()]);
  const n=/^\d{1,3}([.,]\d{3})+$/.test(t)?Number(t.replace(/[.,]/g,"")):/^\d+$/.test(t)?Number(t):NaN;return n<1e11?n:NaN;
}
/* Change from the last record before a date, or from the first record there is */
function compChange(rows,from){
  const last=rows[rows.length-1];if(!last||rows.length<2)return null;
  const old=(from?rows.filter(r=>r.date<=from).pop():null)||rows[0];if(old.date===last.date)return null;
  const diff=last.followers-old.followers;return {diff,pct:old.followers?diff/old.followers*100:null,since:old.date};
}
const compFrom=()=>compUi.days?addDaysISO(karachiDate(),-compUi.days):"";
/* Days between checks: 0 switches the reminder off */
const compRemindDays=()=>{const m=store.get("sm-competitors-meta",null),d=m&&typeof m==="object"?m.remindDays:undefined;return COMP_REMIND.some(x=>x[0]===d)?d:7;};
function compDueList(){const d=compRemindDays(),ids=compSampleIds(),today=karachiDate();return d?competitors.filter(c=>!ids.has(String(c.id))&&(!c.log.length||compLast(c).date<addDaysISO(today,-d))):[];}

/* The user's own largest account on the same platform, from Analytics. Made-up numbers are never compared. */
function compOwn(side){
  if(stats.length===0)return null;
  return anGroups().filter(g=>compSide(g.platform)===side).map(g=>({name:g.account||g.platform,rows:g.rows.map(r=>({date:r.date,followers:Number(r.followers)||0})).filter(r=>r.followers>0)}))
    .filter(g=>g.rows.length).sort((a,b)=>b.rows[b.rows.length-1].followers-a.rows[a.rows.length-1].followers)[0]||null;
}
/* Own posts that went out, per week, over the last four weeks */
function compOwnWeek(side){const from=addDaysISO(karachiDate(),-27),today=karachiDate();
  return posts.filter(p=>p.status==="posted"&&p.date>=from&&p.date<=today&&compSide(basePlatform(p.platform))===side).length/4;}
const compWeekly=c=>c.log.filter(r=>r.posts!==null).slice(-1)[0]?.posts??null;

/* Reads the platform, the handle and the kind of post from a pasted link */
function compFromLink(v){
  const t=String(v||"").trim();if(/\s/.test(t)||!/^(?:https?:\/\/|(?:[a-z0-9-]+\.)+[a-z]{2,}\/)/i.test(t))return null;
  let u;try{u=new URL(/^https?:/i.test(t)?t:"https://"+t);}catch(e){return null;}
  const full=u.hostname.toLowerCase(),host=full.replace(/^(?:www|m|mobile|web|[a-z]{2})\.(?=[^.]+\.[a-z]+)/,""),seg=u.pathname.split("/").filter(Boolean).map(s=>{try{return decodeURIComponent(s);}catch(e){return s;}}),[a="",b="",c=""]=seg;
  const who=h=>h&&/^@?[\p{L}\p{N}._-]{1,100}$/u.test(h)?"@"+h.replace(/^@/,""):"",keep=u.searchParams.get("v")?"?v="+encodeURIComponent(u.searchParams.get("v")):u.searchParams.get("id")?"?id="+encodeURIComponent(u.searchParams.get("id")):"";
  const out=(platform,handle,format)=>({platform,handle:handle||"",post:!!format,format:format||"",url:safeUrl("https://"+full+u.pathname+keep)||""});
  if(host==="instagram.com"){if(/^(p|reels?|tv)$/.test(a)&&b)return out("Instagram","",a==="p"?"Photo":COMP_FORMATS[0]);if(/^(p|reel)$/.test(b))return out("Instagram",who(a),b==="p"?"Photo":COMP_FORMATS[0]);
    return a==="stories"?out("Instagram",who(b),COMP_FORMATS[0]):who(a)&&!/^(explore|accounts|direct|about)$/.test(a)?out("Instagram",who(a)):null;}
  if(host==="tiktok.com")return /^v[mt]\./.test(full)||a==="t"?out("TikTok","",COMP_FORMATS[0]):a[0]!=="@"?null:out("TikTok",who(a),b==="video"?COMP_FORMATS[0]:b==="photo"?"Carousel":"");
  if(full==="youtu.be")return out("YouTube","","Video");
  if(host==="youtube.com")return a==="watch"||a==="live"?out("YouTube","","Video"):a==="shorts"?out("YouTube","",COMP_FORMATS[0]):a[0]==="@"?out("YouTube",who(a)):a==="channel"?out("YouTube",""):/^(c|user)$/.test(a)?out("YouTube",b):null;
  if(full==="fb.watch")return out("Facebook Page","","Video");
  if(host==="facebook.com"||host==="fb.com"){if(a==="groups")return out("Facebook Group",b,/^(posts|permalink)$/.test(c)?"Text":"");if(/^(reel|watch)$/.test(a))return out("Facebook Page","",a==="reel"?COMP_FORMATS[0]:"Video");
    if(/^(share|photo|photo\.php|story\.php|permalink\.php)$/.test(a))return out("Facebook Page","","Photo");if(a==="profile.php")return out("Facebook Page","");if(a==="pages")return out("Facebook Page",b);
    return who(a)?out("Facebook Page",who(a),/^(posts|photos)$/.test(b)?"Photo":b==="videos"?"Video":""):null;}
  if(host==="linkedin.com")return a==="in"?out("LinkedIn Profile",who(b)):/^(company|school|showcase)$/.test(a)?out("LinkedIn Page",who(b)):/^(posts|feed|pulse)$/.test(a)?out("LinkedIn Profile","","Text"):null;
  if(host==="x.com"||host==="twitter.com")return !who(a)||/^(i|home|explore|search)$/.test(a)?null:out("X (Twitter)",who(a),b==="status"?"Text":"");
  if(host==="threads.net"||host==="threads.com")return a[0]==="@"?out("Threads",who(a),b==="post"?"Text":""):null;
  if(/^(?:[a-z]{2}\.)?pinterest\.[a-z.]+$/.test(host))return a==="pin"?out("Pinterest","","Photo"):who(a)?out("Pinterest",who(a)):null;
  if(host==="snapchat.com")return a==="add"?out("Snapchat",who(b)):a[0]==="@"?out("Snapchat",who(a)):null;
  if(host==="bsky.app")return a==="profile"&&b?out("Bluesky",who(b),c==="post"?"Text":""):null;
  if(host==="reddit.com")return /^(u|user)$/.test(a)&&b?out("Reddit","u/"+b):a==="r"&&b?out("Reddit","r/"+b,c==="comments"?"Text":""):null;
  if(full==="t.me")return who(a==="s"?b:a)?out("Telegram Channel",who(a==="s"?b:a),/^\d+$/.test(a==="s"?c:b)?"Text":""):null;
  if(/\.tumblr\.com$/.test(host))return out("Tumblr","@"+host.split(".")[0]);
  return /^@[\w.]+$/.test(a)?out("Mastodon",a+"@"+full,/^\d+$/.test(b)?"Text":""):null;
}
const compNameOf=h=>String(h||"").replace(/^@|^[ur]\//g,"").replace(/@.+$|\.bsky\.social$/,"").split(/[._-]+/).filter(Boolean).map(w=>w[0].toUpperCase()+w.slice(1)).join(" ");

/* ---- the page ---- */
const compWide=matchMedia("(min-width:1180px)");
compWide.addEventListener("change",()=>{if(currentSection==="competitors")renderCompetitors();});
const compAct=(act,args,label,cls,more)=>`<button type="button" class="${cls||"ghost"}" data-act="${act}" data-ev="click" data-args='${args||"[]"}'${more||""}>${label}</button>`;
const compSelect=(k,label,opts)=>`<label class="rv-pick"><span class="sr-only">${label}</span><select data-act="setCompUi" data-ev="change" data-args='["${k}","$value"]' data-fkey="comp-${k}">${opts.map(([v,l])=>`<option value="${esc(v)}"${String(compUi[k])===String(v)?" selected":""}>${esc(l)}</option>`).join("")}</select></label>`;
const compAllTopics=()=>{const m=new Map();competitors.forEach(c=>[...c.topics,...c.ideas.flatMap(x=>x.topics)].forEach(t=>{if(!m.has(normSearch(t)))m.set(normSearch(t),t);}));return [...m].sort((a,b)=>a[1].localeCompare(b[1]));};
const compHasTopic=(list,t)=>!t||list.some(x=>normSearch(x)===t);
const compPlatforms=()=>{const m=new Map();competitors.forEach(c=>{const s=compSide(c.platform);m.set(s,(m.get(s)||0)+1);});return [...m].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));};
function renderCompetitors(){
  try{compUi;}catch(e){return;} /* opening the page straight at #competitors runs this before the list is loaded */
  const top=document.getElementById("comp-top"),mixed=document.getElementById("comp-mixed"),gaps=document.getElementById("comp-gaps"),band=document.getElementById("comp-band"),add=document.getElementById("comp-add");if(!top||!mixed||!band)return;
  const some=competitors.length>0,saved=competitors.reduce((n,c)=>n+c.ideas.length,0),ui=compUi;
  if(!some)ui.tab="numbers";if(!compById(ui.sel))ui.sel=0;
  if(ui.plat&&!competitors.some(c=>compSide(c.platform)===ui.plat))ui.plat="";if(ui.who&&!compById(ui.who))ui.who="";
  const topics=new Set(compAllTopics().map(x=>x[0]));["topic","ptopic"].forEach(k=>{if(ui[k]&&!topics.has(ui[k]))ui[k]="";});
  const tab=(k,l,n)=>`<button type="button" role="tab" id="comp-tab-${k}" aria-selected="${ui.tab===k}" aria-controls="${{numbers:"comp-top",posts:"comp-mixed",gaps:"comp-gaps"}[k]}" tabindex="${ui.tab===k?0:-1}" data-act="showCompTab" data-ev="click" data-args='["${k}"]' data-fkey="comp-tab-${k}">${l}${n?` <span class="n">${n}</span>`:""}</button>`;
  const samples=competitors.filter(compIsSample).length;
  preserveFocus(()=>{
    add.hidden=some&&!ui.adding;document.getElementById("comp-add-close").hidden=!some;
    document.getElementById("comp-acts").innerHTML=some?`${ui.adding?"":compAct("focusCompetitorForm","[]","Add competitor","ghost",' data-fkey="comp-add-open"')}${ui.tab==="posts"?compAct("openCompForm",'["idea",0]',"Save a post","btn"):ui.tab==="numbers"?compAct("openCompForm",'["all",0]',"Log numbers",ui.adding?"ghost":"btn"):""}
      ${kebabMenu("More for Competitors",[["Add several at once","openCompetitorAI","[]"],["Export numbers (CSV)","exportCompetitors",'["numbers"]'],["Export saved posts (CSV)","exportCompetitors",'["posts"]'],...(samples?[["Remove sample competitors","clearCompSamples","[]",1]]:[])])}`:"";
    band.hidden=!some;band.innerHTML=some?tab("numbers","Compare")+tab("posts","Posts that work",saved)+tab("gaps","Ideas for you"):"";
    top.hidden=ui.tab!=="numbers";mixed.hidden=ui.tab!=="posts";gaps.hidden=ui.tab!=="gaps";
    top.innerHTML=some?compNumbersHTML():compStartHTML();if(some)compPaintList();
    mixed.innerHTML=ui.tab==="posts"?compBoardHTML():"";gaps.innerHTML=ui.tab==="gaps"?compGapsHTML():"";
  });
  const view=document.getElementById("comp-view");if(view?.open){const c=compById(view.dataset.id);if(c)compPaintView(c);else view.close();}
}
const compStartHTML=()=>`<div class="empty"><b>See who grows faster than you</b> Add three to five accounts you compete with. Once a week, write down their followers and save the posts that do well.<div class="emptyact">${compAct("openCompetitorAI","[]","Add several at once","ghost v-quiet")}</div></div>`;
function showCompTab(k,focus){compUi.adding=false;compUi.tab=["numbers","posts","gaps"].includes(k)?k:"numbers";renderCompetitors();if(focus)document.getElementById("comp-tab-"+compUi.tab)?.focus();}
document.getElementById("comp-band")?.addEventListener("keydown",e=>{
  if(!e.target.closest("[role=tab]"))return;const list=["numbers","posts","gaps"],at=list.indexOf(compUi.tab),to={ArrowRight:(at+1)%3,ArrowLeft:(at+2)%3,Home:0,End:2}[e.key];
  if(to!==undefined){e.preventDefault();showCompTab(list[to],true);}});
function setCompUi(k,v){if(!Object.hasOwn(compUi,k))return;compUi[k]=k==="days"?+v:k==="who"?numId(v)||"":v;if(k==="q")return compPaintList();renderCompetitors();}
/* The sample accounts go, everything the user added or changed stays */
function clearCompSamples(){const before=competitors.slice(),n=before.filter(compIsSample).length;if(!n)return;competitors=before.filter(c=>!compIsSample(c));
  if(!saveCompetitors()){competitors=before;return;}renderCompetitors();toast(plural(n,"sample competitor","sample competitors")+" removed",()=>{competitors=[...before,...competitors.filter(c=>!before.includes(c))];saveCompetitors();renderCompetitors();});}
function clearCompFilters(){Object.assign(compUi,{plat:"",topic:"",q:"",fmt:"",who:"",ptopic:""});renderCompetitors();}

/* ---- Compare ---- */
function compShown(){
  const {plat,topic,q,sort}=compUi,s=normSearch(q).trim(),from=compFrom(),grow=c=>compChange(c.log,from)?.pct??-Infinity;
  const list=competitors.filter(c=>(!plat||compSide(c.platform)===plat)&&compHasTopic([...c.topics,...c.ideas.flatMap(x=>x.topics)],topic)&&(!s||normSearch([c.name,c.handle,c.platform,c.note,...c.topics].join(" ")).includes(s)));
  const by={followers:(a,b)=>(compLast(b)?.followers??-1)-(compLast(a)?.followers??-1),growth:(a,b)=>grow(b)-grow(a)||0,old:(a,b)=>(compLast(a)?.date||"").localeCompare(compLast(b)?.date||""),name:(a,b)=>a.name.localeCompare(b.name),added:(a,b)=>competitors.indexOf(b)-competitors.indexOf(a)};
  return list.sort((a,b)=>(by[sort]||by.followers)(a,b)||a.name.localeCompare(b.name));
}
const compSince=()=>compUi.days?"in the last "+compUi.days+" days":"since the first record";
function compHeadline(list){
  if(!list.some(c=>c.log.length))return "Write down their followers today. Next week you see who grows.";
  const from=compFrom(),best=list.map(c=>({c,g:compChange(c.log,from)})).filter(x=>x.g&&x.g.pct!==null).sort((a,b)=>b.g.pct-a.g.pct)[0];
  if(!best)return "One number each so far. Log them again in a week to see who grows.";
  const side=compSide(best.c.platform),own=compOwn(side),og=own&&compChange(own.rows,best.g.since),when=from&&best.g.since>from?"since "+compDay(best.g.since):compSince();
  if(best.g.pct<=0)return `Nobody you watch has grown ${esc(when)}.`;
  const by=p=>compPct(Math.abs(p)).replace("+",""),you=!og||og.pct===null?"":compPct(og.pct)==="0%"?"You stayed level":og.pct<0?"You lost "+by(og.pct):"You grew "+by(og.pct);
  return `<b>${esc(best.c.name)}</b> grew ${by(best.g.pct)} ${esc(when)}${list.length>1?", more than anyone else you watch":""}.${you?` ${you} on ${esc(side)}.`:""}`;
}
function compDueText(due){const n=compRemindDays();
  return due.length>1?due.length+" of "+competitors.length+" have no numbers from the last "+n+" days.":due[0].log.length?`The last numbers of ${due[0].name} are from ${compDay(compLast(due[0]).date)}.`:`${due[0].name} has no numbers yet.`;}
function compNumbersHTML(){
  const ui=compUi,plats=compPlatforms(),topics=compAllTopics(),due=compDueList();
  return `<div class="rv-say"><p>${compHeadline(compShown())}</p>${due.length?`<p class="rv-due">${esc(compDueText(due))}</p>`:competitors.every(compIsSample)?'<p class="rv-due sample">These are sample accounts. Add your own to replace them.</p>':""}</div>
  <div class="rv-tools"><div class="seg" role="group" aria-label="Period">${[[30,"30 days"],[90,"90 days"],[0,"All"]].map(([d,l])=>`<button type="button" class="chipbtn" aria-pressed="${ui.days===d}" data-act="setCompUi" data-ev="click" data-args='["days",${d}]' data-fkey="comp-days-${d}">${l}</button>`).join("")}</div><span class="rv-gap"></span>
    ${competitors.length>7||ui.q?`<label class="rv-pick rv-find"><span class="sr-only">Search competitors</span><input type="search" value="${esc(ui.q)}" placeholder="Search" data-act="setCompUi" data-ev="input" data-args='["q","$value"]' data-fkey="comp-q"></label>`:""}
    ${plats.length>1?compSelect("plat","Platform",[["","All platforms"],...plats.map(([p,n])=>[p,p+" ("+n+")"])]):""}${topics.length&&competitors.length>7?compSelect("topic","Topic",[["","All topics"],...topics]):""}
    ${competitors.length>1?compSelect("sort","Sort by",[["followers","Most followers"],["growth","Fastest growth"],["old","Oldest numbers"],["name","Name"],["added","Newest first"]]):""}</div>
  <div class="v-split rv-split"><div class="v-sheet rv-list" id="comp-list"></div>${compWide.matches?'<div class="v-side v-sheet rv-side" id="comp-detail" role="region" aria-label="The chosen competitor"></div>':""}</div>`;
}
function compRow(c,max,from,ids,all){
  const last=compLast(c),g=compChange(c.log,from),sample=!all&&ids.has(String(c.id)),days=last?daysSince(last.date):0,old=!ids.has(String(c.id))&&compRemindDays()>0&&last&&days>compRemindDays(),id=numId(c.id);
  return `<li><button type="button" class="rv-row" id="comp-${id}" data-fkey="comp-row-${id}" data-act="openCompetitor" data-ev="click" data-args='[${id}]'${compWide.matches?` aria-pressed="${compUi.sel===c.id}"`:' aria-haspopup="dialog"'}>
    ${compFace(c)}<span class="rv-who"><b>${esc(c.name)}</b><span>${esc(compUnder(c))}${sample?" · Sample":""}${old?` · ${days} days old`:""}</span></span>
    ${last?`<span class="rv-bar" aria-hidden="true"><i data-dyn="width:${Math.max(1.5,last.followers/max*100)}%"></i></span><span class="rv-n"><b>${anBig(last.followers)}</b><span class="sr-only"> followers</span></span>${compGrow(g)}`:'<span class="rv-none">No numbers yet</span>'}</button></li>`;
}
const compGrow=g=>!g||g.pct===null?'<span class="rv-grow"><span class="sr-only">no change to show yet</span></span>':`<span class="rv-grow">${compPct(g.pct)}</span>`;
const compMe='<span class="rv-me" aria-hidden="true">You</span>';
function compOwnRow(side,own,max,from,platform){
  if(!own)return `<li class="rv-row you none">${compMe}<span class="rv-who"><span>No ${esc(side)} numbers of yours in Analytics</span></span><button type="button" class="ghost v-quiet" data-act="compLogOwn" data-ev="click" data-args='["${escArg(platform)}"]' aria-label="Add your own ${esc(side)} followers">Add yours</button></li>`;
  const last=own.rows[own.rows.length-1];
  return `<li class="rv-row you">${compMe}<span class="rv-who"><b>${esc(own.name)}</b><span>Your account</span></span><span class="rv-bar" aria-hidden="true"><i data-dyn="width:${Math.max(1.5,last.followers/max*100)}%"></i></span><span class="rv-n"><b>${anBig(last.followers)}</b><span class="sr-only"> followers</span></span>${compGrow(compChange(own.rows,from))}</li>`;
}
function compPaintList(){
  const box=document.getElementById("comp-list");if(!box)return;
  const list=compShown(),from=compFrom(),ids=compSampleIds(),all=competitors.every(c=>ids.has(String(c.id))),groups=new Map();
  list.forEach(c=>{const s=compSide(c.platform);if(!groups.has(s))groups.set(s,[]);groups.get(s).push(c);});
  /* By size or by name, the platform with the most competitors stands first. Other orders start with their first row. */
  const parts=[...groups];if(/^(followers|name)$/.test(compUi.sort))parts.sort((a,b)=>b[1].length-a[1].length);
  if(list.length&&!list.some(c=>c.id===compUi.sel))compUi.sel=parts[0][1][0].id;
  box.innerHTML=list.length?parts.map(([side,rows],i)=>{
    const own=compOwn(side),mine=own?own.rows[own.rows.length-1].followers:0,max=Math.max(1,mine,...rows.map(c=>compLast(c)?.followers||0)),html=rows.map(c=>({n:compLast(c)?.followers??-1,h:compRow(c,max,from,ids,all)}));
    /* In the list by size, the own account stands at its place between the others */
    let at=html.length;if(own&&compUi.sort==="followers"){at=html.findIndex(x=>x.n<mine);if(at<0)at=html.length;}
    html.splice(at,0,{h:compOwnRow(side,own,max,from,rows[0].platform)});
    return `<section class="rv-group"><h3>${platIcon(rows[0].platform)}<span>${esc(side)}</span>${i?"":`<small aria-hidden="true">Followers</small><small aria-hidden="true">${compUi.days?compUi.days+" days":"Change"}</small>`}</h3><ul>${html.map(x=>x.h).join("")}</ul></section>`;}).join("")
    :`<div class="empty"><b>Nobody matches</b> Change the search or the filter.<div class="emptyact">${compAct("clearCompFilters","[]","Show all")}</div></div>`;
  const side=document.getElementById("comp-detail"),c=compById(compUi.sel);if(side){side.hidden=!list.length;side.innerHTML=c&&list.length?compDetailHTML(c):"";}
}
/* Two lines that start at 0%: them and you. The names stand at the ends of the lines. */
function compChart(c,own){
  const from=compFrom(),base=(from?c.log.filter(r=>r.date<=from).pop():null)||c.log[0],rows=c.log.filter(r=>r.date>=base?.date);
  if(rows.length<2||!base.followers)return rows.length?'<p class="rv-wait">One number so far. The next one starts the line.</p>':`<p class="rv-wait">No numbers yet. ${compAct("openCompForm",`["log",${numId(c.id)}]`,"Log their followers","ghost")}</p>`;
  const obase=own&&(own.rows.filter(r=>r.date<=base.date).pop()||own.rows[0]),orows=own?own.rows.filter(r=>r.date>=obase.date).map(r=>r===obase&&r.date<base.date?{...r,date:base.date}:r):[];
  const end=[rows,orows].flat().reduce((m,r)=>r.date>m?r.date:m,rows[0].date),span=Math.max(1,daysSince(base.date)-daysSince(end)),X=d=>Math.max(0,(daysSince(base.date)-daysSince(d))/span*100);
  const line=(list,b)=>list.map(r=>({x:X(r.date),v:(r.followers-b.followers)/b.followers*100,r})),them=line(rows,base),you=orows.length>1&&obase.followers?line(orows,obase):[];
  const all=[...them,...you].map(p=>p.v),lo=Math.min(0,...all),hi=Math.max(.5,...all),step=anNice((hi-lo)/3),y0=Math.floor(lo/step)*step,ticks=[];for(let v=y0;ticks.length<7;v+=step){ticks.push(Math.round(v*1000)/1000);if(v>=hi)break;}
  const top=ticks[ticks.length-1],Y=v=>(top-v)/(top-y0)*100,poly=(p,k)=>`<polyline class="${k}" points="${p.map(q=>q.x.toFixed(2)+","+Y(q.v).toFixed(2)).join(" ")}" vector-effect="non-scaling-stroke"/>`;
  const dots=(p,k,who)=>p.map((q,i)=>`<span class="rv-dot ${k}${p.length>4&&i<p.length-1?" quiet":""}${q.x>70?" end":q.x<20?" start":""}" tabindex="0" role="img" data-tip2="${esc(compDay(q.r.date)+": "+fmtNum(q.r.followers)+(i?", "+compPct(q.v):""))}" aria-label="${esc(who+", "+compDay(q.r.date)+": "+fmtNum(q.r.followers)+" followers"+(i?", "+compPct(q.v):""))}" data-dyn="left:${q.x.toFixed(2)}%;top:${Y(q.v).toFixed(2)}%"></span>`).join("");
  let a=Y(them[them.length-1].v),b=you.length?Y(you[you.length-1].v):0;if(you.length&&Math.abs(a-b)<24){const mid=Math.min(88,Math.max(12,(a+b)/2)),up=a<=b;a=mid+(up?-12:12);b=mid+(up?12:-12);}
  const name=(k,l,p,y)=>`<span class="rv-end ${k}" data-dyn="top:${y.toFixed(1)}%"><b>${esc(l)}</b> ${compPct(p[p.length-1].v)}</span>`;
  return `<figure class="rv-chart"><figcaption>Follower growth since ${esc(compDay(base.date))}</figcaption><div class="rv-plot"><div class="rv-y" aria-hidden="true">${ticks.slice().reverse().map(t=>`<span>${t}%</span>`).join("")}</div><div class="rv-area"><div class="rv-grid" aria-hidden="true">${ticks.map(t=>`<i${t===0?' class="zero"':""} data-dyn="top:${Y(t).toFixed(2)}%"></i>`).join("")}</div>
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">${you.length?poly(you,"you"):""}${poly(them,"them")}</svg>${dots(you,"you","You")}${dots(them,"them",c.name)}</div><div class="rv-ends">${name("them",sliceChars(c.name,16),them,a)}${you.length?name("you","You",you,b):""}</div></div>
    <div class="rv-x" aria-hidden="true"><span>${esc(compDay(base.date))}</span><span>${esc(compDay(end))}</span></div></figure>`;
}
function compVersus(c,own){
  const last=compLast(c),side=compSide(c.platform);if(!last||!own)return "";
  const mine=own.rows[own.rows.length-1].followers,k=last.followers/mine,g=compChange(c.log,compFrom()),og=g&&compChange(own.rows,g.since);
  const size=k>=2?`They have ${k>=10?Math.round(k):Math.round(k*10)/10} times your followers on ${side}`:k<=.5?`You have ${1/k>=10?Math.round(1/k):Math.round(10/k)/10} times their followers on ${side}`:last.followers===mine?`You have the same number of followers on ${side}`:`They have ${fmtNum(Math.abs(last.followers-mine))} ${last.followers>mine?"more":"fewer"} followers than you on ${side}`;
  return esc(size)+(og&&og.pct!==null&&g.pct!==null&&compPct(og.pct)!==compPct(g.pct)?og.pct>g.pct?", but you grow faster.".replace(", but",k>=1?", but":" and"):", and they grow faster.".replace(", and",k>=1?" and":", but"):".");
}
function compDetailHTML(c,inDialog){
  const id=numId(c.id),own=compOwn(compSide(c.platform)),last=compLast(c),g=compChange(c.log,compFrom()),wk=compWeekly(c),url=compIsSample(c)?"":compUrl(c),shots=c.ideas.slice().reverse(),h=inDialog?"h2":"h3";
  return `<header class="rv-top">${compFace(c,c.platform,"l")}<div class="rv-id"><${h} id="comp-name-${inDialog?"d":"s"}">${esc(c.name)}</${h}><p>${esc(compUnder(c))}</p>${url?`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer" aria-label="Open the profile of ${esc(c.name)} in a new tab">Open profile</a>`:""}</div>
      <div class="acts">${kebabMenu("More for "+c.name,[["Numbers and history","openCompForm",`["log",${id}]`],["Edit","openCompForm",`["edit",${id}]`],["Remove","delCompetitor",`[${id}]`,1]])}</div></header>
    ${last?`<dl class="rv-facts"><div><dd>${anBig(last.followers)}</dd><dt>followers${g?`, ${compPct(g.pct??0)} since ${esc(compDay(g.since))}`:` on ${esc(compDay(last.date))}`}</dt></div>${wk===null?"":`<div><dd>${compWeek(wk)}</dd><dt>posts a week, you ${compWeek(compOwnWeek(compSide(c.platform)))}</dt></div>`}</dl>`:""}
    ${compChart(c,own)}${last&&own?`<p class="rv-vs">${compVersus(c,own)}</p>`:""}
    <section class="rv-why"><h4>Why you watch them</h4>${c.note?`<p>${esc(c.note)}</p>`:`<p>${compAct("openCompForm",`["edit",${id}]`,"Write a note","ghost v-quiet")}</p>`}${c.topics.length?`<p class="rv-topics">${c.topics.map(esc).join(", ")}</p>`:""}</section>
    <section class="rv-few"><h4>Posts that work for them</h4><div class="rv-strip">${shots.slice(0,3).map(x=>`<button type="button" class="rv-mini" data-act="openCompForm" data-ev="click" data-args='["idea",${id},"",${numId(x.id)}]' aria-label="Open the saved post: ${esc(sliceChars(x.text,80))}">${compShot(c,x)}</button>`).join("")}${shots.length<3?`<button type="button" class="rv-mini rv-new" data-act="openCompForm" data-ev="click" data-args='["idea",${id}]'><span aria-hidden="true">+</span>Save a post</button>`:""}</div>
      ${shots.length>3?compAct("showCompPosts",`[${id}]`,"Show all "+shots.length,"ghost v-quiet"):""}</section>`;
}
const COMP_MANY={"Reel or short":"reels and shorts","Carousel":"carousels","Photo":"photo posts","Video":"long videos","Text":"text posts"},COMP_ONE={"Reel or short":"reel or short","Carousel":"carousel","Photo":"photo","Video":"long video","Text":"text post"};
const compFmtIcon=f=>`<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${{"Reel or short":'<rect x="6" y="3" width="12" height="18" rx="3"/><path d="M10.5 9v6l4.5-3z" fill="currentColor"/>',"Carousel":'<rect x="3" y="6" width="12" height="12" rx="2"/><path d="M18 8v8M21 10v4"/>',"Photo":'<rect x="4" y="4" width="16" height="16" rx="3"/><path d="m5 17 5-5 4 4 2-2 3 3"/>',"Video":'<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10 9v6l5-3z" fill="currentColor"/>',"Text":'<path d="M5 7h14M5 12h14M5 17h8"/>'}[f]||""}</svg>`;
/* The picture of a saved post. Without one, its words stand on the colour of the competitor. */
const compShot=(c,x,inner)=>x.thumbSrc?`<span class="v-pic"><img src="${esc(x.thumbSrc)}" alt="" loading="lazy">${inner||""}</span>`:`<span class="v-pic rv-words" data-tint="${nameTint(c.name.replace(/[^\p{L}\p{N}]+/gu," ").trim()||c.name)}"><span>${inner?`<b role="heading" aria-level="3">${esc(x.text)}</b>`:esc(x.text)}</span>${inner||""}</span>`;
function compPaintView(c){const d=document.getElementById("comp-view");d.dataset.id=numId(c.id);
  d.innerHTML=`<div class="rv-side">${compDetailHTML(c,true)}</div><div class="rv-shut"><button type="button" class="ghost" data-comp-shut>Close</button></div>`;d.setAttribute("aria-labelledby","comp-name-d");}
/* Beside the list on a wide screen, in a window on a small one */
function openCompetitor(id){const c=compById(id);if(!c)return;compUi.sel=c.id;
  if(compWide.matches){preserveFocus(compPaintList);return;}
  let d=document.getElementById("comp-view");
  if(!d){d=document.createElement("dialog");d.id="comp-view";d.className="ask comp-dialog rv-view";document.body.appendChild(d);d.addEventListener("click",e=>{if(e.target===d||e.target.closest("[data-comp-shut]"))d.close();});d.addEventListener("close",()=>{if(d.open)return;d.innerHTML="";document.getElementById("comp-"+numId(d.dataset.id))?.focus({preventScroll:true});});}
  compPaintView(c);if(!d.open)d.showModal();d.scrollTop=0;
}
/* Brings one competitor into view and marks it for a moment. Search and the assistant come in here. */
function showCompetitor(id){const c=compById(id);if(!c)return;compMark(c.id);if(!compWide.matches)openCompetitor(c.id);}
function compMark(id){
  compUi.tab="numbers";compUi.sel=id;if(!compShown().some(c=>c.id===id))Object.assign(compUi,{plat:"",topic:"",q:""});renderCompetitors();
  const el=document.getElementById("comp-"+numId(id));if(!el)return;el.scrollIntoView({block:"center",behavior:"instant"});el.classList.add("as-flash");setTimeout(()=>el.classList.remove("as-flash"),1600);}
function compLogOwn(platform){openSection("analytics");focusStatForm(platform);}

/* ---- Posts that work ---- */
function compBoardHTML(){
  const ui=compUi,all=competitors.flatMap(c=>c.ideas.map(x=>({c,x}))).sort((a,b)=>(b.x.date||"").localeCompare(a.x.date||"")||b.x.id-a.x.id);
  if(!all.length)return `<div class="empty"><b>No posts saved yet</b> When a post does well for a competitor, save a screenshot and what it is about. Then make your own version.<div class="emptyact">${compAct("openCompForm",'["idea",0]',"Save the first post","ghost")}</div></div>`;
  const fmts=COMP_FORMATS.filter(f=>all.some(({x})=>x.format===f)),who=competitors.filter(c=>c.ideas.length),topics=[...new Map(all.flatMap(({x})=>x.topics).map(t=>[normSearch(t),t]))].sort((a,b)=>a[1].localeCompare(b[1]));
  const shown=all.filter(({c,x})=>(!ui.fmt||x.format===ui.fmt)&&(!ui.who||c.id===ui.who)&&compHasTopic(x.topics,ui.ptopic)),ids=competitors.every(compIsSample)?new Set():compSampleIds();
  const chip=(v,l)=>`<button type="button" class="chipbtn" aria-pressed="${ui.fmt===v}" data-act="setCompUi" data-ev="click" data-args='["fmt","${v}"]' data-fkey="comp-fmt-${v}">${l}</button>`;
  return `<div class="rv-tools">${fmts.length>1?`<div class="rv-chips" role="group" aria-label="Format">${chip("","All")}${fmts.map(f=>chip(f,f)).join("")}</div>`:""}<span class="rv-gap"></span>${who.length>1?compSelect("who","Competitor",[["","All competitors"],...who.map(c=>[c.id,c.name])]):""}${topics.length?compSelect("ptopic","Topic",[["","All topics"],...topics]):""}</div>
    ${shown.length?`<div class="v-tiles rv-board">${shown.map(({c,x})=>compPost(c,x,ids.has(String(c.id)))).join("")}</div>`:`<div class="empty"><b>No saved post fits</b> Choose another format, competitor or topic.<div class="emptyact">${compAct("clearCompFilters","[]","Show all")}</div></div>`}`;
}
function compPost(c,x,sample){
  const a=`[${numId(c.id)},${numId(x.id)}]`,short=esc(sliceChars(x.text,60)),mark=`<span class="rv-mark">${platIcon(c.platform)}${x.date?esc(compDay(x.date)):esc(compSide(c.platform))}</span>`;
  return `<article class="v-tile rv-post">${compShot(c,x,mark)}
    <div class="rv-post-b">${x.thumbSrc?`<h3 class="v-title">${esc(x.text)}</h3>`:""}<p class="v-meta">${esc(c.name)}, ${COMP_ONE[x.format]}${sample?", sample":""}</p>${x.stat?`<p class="rv-stat">${esc(x.stat)}</p>`:""}${x.why?`<p class="rv-because">${esc(x.why)}</p>`:""}</div>
    <div class="acts rv-foot">${compAct("planLike",a,"Make my version","ghost",` aria-label="Make my version: ${short}"`)}${kebabMenu("More for the post: "+sliceChars(x.text,60),[["Save the idea to Library","compToLibrary",a],...(x.url?[["Open their post","openCompPost",a]]:[]),["Edit","openCompForm",`["idea",${numId(c.id)},"",${numId(x.id)}]`],["Remove","delCompIdea",a,1]])}</div>
    ${x.used?`<p class="v-status posted">Draft made on ${esc(compDay(x.used))}</p>`:""}</article>`;
}
function showCompPosts(id){document.getElementById("comp-view")?.close();Object.assign(compUi,{who:compById(id)?.id||"",fmt:"",ptopic:""});showCompTab("posts",true);}
function openCompPost(cid,id){const u=safeUrl(compById(cid)?.ideas.find(x=>x.id===numId(id))?.url);if(u)window.open(u,"_blank","noopener,noreferrer");}
function delCompIdea(cid,id){const c=compById(cid);if(!c)return;const at=c.ideas.findIndex(x=>x.id===numId(id));if(at<0)return;
  const [gone]=c.ideas.splice(at,1);compOwnIt(c);if(!saveCompetitors()){c.ideas.splice(at,0,gone);return;}
  renderCompetitors();toast("Saved post removed",()=>{c.ideas.splice(at,0,gone);saveCompetitors();renderCompetitors();});}

/* ---- Your chances: what they do and you do not ---- */
const compWords=t=>normSearch(t).split(/[^\p{L}\p{N}]+/u).filter(w=>w.length>2&&!/^(and|the|for|with|your|our|how|why|you|from)$/.test(w)).map(w=>w.length>4?w.replace(/(?:ies|ing|es|s|ed)$/,""):w);
function compGaps(){
  const from=addDaysISO(karachiDate(),-90),mine=posts.filter(p=>!p.date||p.date>=from).map(p=>({date:p.date||"",words:normSearch(p.text+" "+(p.comment||"")).split(/[^\p{L}\p{N}]+/u)})),m=new Map();
  competitors.forEach(c=>{const add=(t,x)=>{const k=normSearch(t),g=m.get(k)||{t,who:new Map(),posts:[]};g.who.set(c.id,c);if(x)g.posts.push({c,x});m.set(k,g);};c.topics.forEach(t=>add(t));c.ideas.forEach(x=>x.topics.forEach(t=>add(t,x)));});
  return [...m.values()].map(g=>{const want=compWords(g.t),hits=want.length?mine.filter(p=>want.every(w=>p.words.some(v=>v.startsWith(w)))):[];
    return {...g,hits:hits.length,last:hits.map(p=>p.date).sort().pop()||""};}).sort((a,b)=>!!a.hits-!!b.hits||b.posts.length-a.posts.length||b.who.size-a.who.size||a.t.localeCompare(b.t));
}
function compGapsHTML(){
  const gaps=compGaps(),open=gaps.filter(g=>!g.hits),shown=compUi.more?gaps:gaps.slice(0,8),names=g=>{const n=[...g.who.values()].map(c=>c.name);return n.length>2?n[0]+" and "+(n.length-1)+" others":n.join(" and ");};
  const row=(g,i)=>`<li class="v-row"><span class="rv-stack">${[...g.who.values()].slice(0,3).map(c=>compFace(c,"","s")).join("")}</span><div class="v-row-main"><b class="v-title">${esc(g.t)}</b><p class="v-meta">${esc(names(g))}${g.posts.length?", "+plural(g.posts.length,"saved post","saved posts"):""}${g.hits?". You have "+plural(g.hits,"post","posts")+" on it":""}</p></div>
    <div class="acts">${g.hits?"":compAct("planGap",`["${escArg(g.t)}"]`,"Write a post",i?"ghost":"btn",` aria-label="Write a post about ${esc(g.t)}"`)}${kebabMenu("More for "+g.t,[...(g.hits?[["Write another post","planGap",`["${escArg(g.t)}"]`]]:[]),["Save the idea to Library","gapToLibrary",`["${escArg(g.t)}"]`]])}</div></li>`;
  /* The mix of formats: their saved posts next to the posts of the last 90 days here */
  const from=addDaysISO(karachiDate(),-90),kind={reel:"Reel or short",story:"Reel or short",carousel:"Carousel",video:"Video",text:"Text"},byPlat={TikTok:"Reel or short",YouTube:"Video"},theirs=competitors.flatMap(c=>c.ideas.map(x=>x.format)),ours=posts.filter(p=>p.date>=from).map(p=>kind[p.post_type]||byPlat[compSide(basePlatform(p.platform))]||(p.media||p.files?.length?"Photo":"Text"));
  const share=(list,f)=>list.length?Math.round(list.filter(x=>x===f).length/list.length*100):0,pair=(label,a,b,max,fmt,icon,who)=>`<li><b>${icon||""}${esc(label)}</b>${[["them",a,who||"They"],["you",b,"You"]].map(([k,v,l])=>`<span class="rv-pair ${k}"><span>${esc(l)}</span><span class="rv-bar" aria-hidden="true"><i data-dyn="width:${v?Math.max(2,v/max*100):0}%"></i></span><b>${fmt(v)}</b></span>`).join("")}</li>`;
  const mix=COMP_FORMATS.map(f=>[f,share(theirs,f),share(ours,f)]).filter(x=>x[1]||x[2]).sort((a,b)=>b[1]-a[1]),maxMix=Math.max(1,...mix.flatMap(x=>[x[1],x[2]])),lead=mix.slice().sort((a,b)=>(b[1]-b[2])-(a[1]-a[2]))[0];
  const pace=compPlatforms().map(([side])=>{const top=competitors.filter(c=>compSide(c.platform)===side&&compWeekly(c)!==null).sort((a,b)=>compWeekly(b)-compWeekly(a))[0];return top&&{side,top,n:compWeekly(top),mine:compOwnWeek(side)};}).filter(Boolean),maxPace=Math.max(1,...pace.flatMap(p=>[p.n,p.mine]));
  return `<div class="v-split rv-split rv-gaps"><section><div class="rv-say"><p>${!gaps.length?"Which subjects do they post about?":open.length?`They cover ${plural(open.length,"topic","topics")} you did not post about in the last 90 days.`:"You covered all of their topics in the last 90 days."}</p></div>
      ${gaps.length?`<ul class="v-rows rv-topic-list">${shown.map(row).join("")}</ul>${gaps.length>8?compAct("setCompUi",`["more",${!compUi.more}]`,compUi.more?"Show fewer":"Show all "+gaps.length,"ghost v-quiet",' data-fkey="comp-more"'):""}`:`<div class="empty"><b>No topics yet</b> Add a few words to a competitor or a saved post, such as pricing or behind the scenes. Here you then see what you have not written about.<div class="emptyact">${compAct("openCompForm",`["edit",${numId((compById(compUi.sel)||competitors[0]).id)}]`,"Add topics")}</div></div>`}</section>
    <div class="v-side v-sheet rv-mix"><section><h3>Formats</h3>${theirs.length>=3?`<p class="v-meta">${!ours.length?"You have no dated posts from the last 90 days to compare with.":lead&&lead[1]-lead[2]>=10?`They make more ${COMP_MANY[lead[0]]} than you do.`:"Your mix is close to theirs."}</p><ul class="rv-pairs">${mix.map(([f,a,b])=>pair(f,a,b,maxMix,v=>v+"%",compFmtIcon(f))).join("")}</ul><p class="rv-note">Theirs: ${plural(theirs.length,"saved post","saved posts")}. Yours: ${plural(ours.length,"post","posts")} of the last 90 days.</p>`
      :`<p class="v-meta">Save three or more of their posts to compare formats. You have ${theirs.length}.</p>`}</section>
    <section><h3>Posts a week</h3>${pace.length?`<ul class="rv-pairs">${pace.map(p=>pair(p.side,p.n,p.mine,maxPace,compWeek,platIcon(p.top.platform),p.top.name)).join("")}</ul><p class="rv-note">Theirs is what you logged. Yours is the average of the last four weeks, counted from posts marked Posted.</p>`
      :'<p class="v-meta">Fill in "Posts in 7 days" when you log their numbers, and the comparison shows here.</p>'}</section></div></div>`;
}
function planGap(t){const g=compGaps().find(x=>normSearch(x.t)===normSearch(t)),p=g?.posts[0];return planTopic(p?p.x.text:t,p?p.c.platform:g?[...g.who.values()][0].platform:"",p?compKind(p.x.format):"other");}
function gapToLibrary(t){const p=compGaps().find(x=>normSearch(x.t)===normSearch(t))?.posts[0];newLibItem("hook",{name:sliceChars(t,120),content:p?p.x.text+(p.x.why?"\n\nWhy it works: "+p.x.why:""):t,folder:"From competitors"});}
function compToLibrary(cid,id){const c=compById(cid),x=c?.ideas.find(r=>r.id===numId(id));if(x)newLibItem("hook",{name:sliceChars(x.text,120),content:x.text+(x.why?"\n\nWhy it works: "+x.why:""),folder:"From competitors"});}
function compKind(f){return f==="Carousel"?"carousel":/^(Reel|Video)/.test(f)?"video":"other";}

/* ---- adding ---- */
function compAddHint(text,bad){const el=document.getElementById("comp-add-hint");el.innerHTML=text;el.classList.toggle("bad",!!bad);}
function compReadLink(){
  const el=document.getElementById("comp-handle"),v=el.value.trim(),x=compFromLink(v),sel=document.getElementById("comp-platform"),name=document.getElementById("comp-name");
  if(x){sel.value=x.platform;paintPlatSelect("comp-platform","comp-platform-ico");if(x.handle&&!x.post&&(!name.value.trim()||name.dataset.auto===name.value)){name.value=compNameOf(x.handle);name.dataset.auto=name.value;}}
  compAddHint(!v?"":x?.post?"This is the link of one post. Paste the link of the profile, or save the post under Posts that work.":x?`Found: ${esc(x.platform)}${x.handle?", "+esc(x.handle):". Write their name too."}`:/^https?:|\.[a-z]{2,}\//i.test(v)?"This address is not one we recognise. Choose the platform and write the name.":"",x?.post);
}
(function compAddWire(){
  const box=document.getElementById("comp-add"),h=document.getElementById("comp-handle");if(!box||!h)return;
  h.addEventListener("input",compReadLink);
  box.addEventListener("keydown",e=>{if(e.key==="Enter"&&e.target.matches("input")){e.preventDefault();addCompetitor();}else if(e.key==="Escape"&&competitors.length&&!e.target.matches("select"))closeCompAdd();});
})();
function closeCompAdd(){compUi.adding=false;renderCompetitors();document.querySelector('[data-fkey="comp-add-open"]')?.focus();}
function addCompetitor(){
  const el=id=>document.getElementById(id),raw=el("comp-handle").value.trim(),link=compFromLink(raw),handle=link?link.handle:/[/\s]/.test(raw)&&safeUrl(raw)?"":raw,platform=el("comp-platform").value,url=link&&!link.post?link.url:!link&&/^https?:/i.test(raw)?safeUrl(raw)||"":"";
  const name=el("comp-name").value.trim()||compNameOf(handle),stop=(id,t)=>{compAddHint(t,true);el(id).focus();};
  if(link?.post)return stop("comp-handle","This is the link of one post. Paste the link of the profile instead.");
  if(!name)return raw?stop("comp-name","Write a name for them."):stop("comp-handle","Paste the link of their profile, or write a handle.");
  if(competitors.length>=200)return stop("comp-handle","The list is full at 200. Remove one you no longer watch first.");
  const same=competitors.find(c=>c.platform===platform&&(handle&&normHandle(c.handle)===normHandle(handle)||!handle&&c.name.toLowerCase()===name.toLowerCase()));
  if(same){compMark(same.id);return stop("comp-handle",esc(same.name)+" is already in your list.");}
  const c=cleanCompetitor({id:uid(),name,handle:handle&&!/^@|^[ur]\/|\s/.test(handle)&&!/^(Facebook|LinkedIn)/.test(platform)?"@"+handle:handle,platform,url});competitors.push(c);
  if(!saveCompetitors()){competitors.pop();return;}
  ["comp-name","comp-handle"].forEach(id=>{el(id).value="";});compUi.adding=true;
  Object.assign(compUi,{tab:"numbers",sel:c.id,plat:"",topic:"",q:""});renderCompetitors();
  compAddHint(`<b>${esc(c.name)}</b> is in your list. Paste the next one, or ${compAct("openCompForm",`["log",${numId(c.id)}]`,"log their numbers now","plain")}`);el("comp-handle").focus({preventScroll:true});
}
function focusCompetitorForm(){compUi.adding=true;renderCompetitors();compAddHint("");const el=document.getElementById("comp-handle");if(el){el.scrollIntoView({block:"center",behavior:"smooth"});el.focus({preventScroll:true});}}
function delCompetitor(id){const at=competitors.findIndex(c=>numId(c.id)===numId(id));if(at<0)return;
  const [gone]=competitors.splice(at,1);if(!saveCompetitors()){competitors.splice(at,0,gone);return;}
  renderCompetitors();toast("Removed "+gone.name,()=>{if(!compById(gone.id))competitors.splice(Math.min(at,competitors.length),0,gone);saveCompetitors();compMark(gone.id);});}

/* "Make my version": an own draft on the same subject, ready to edit in Write a post. */
function planTopic(topic,platform,kind){
  document.getElementById("comp-view")?.close();
  const cap=window.OmniAnswers?.writeCaption({topic:sliceChars(topic,90),platform,lang:"en",n:0});
  return useInPost({text:cap?cap.text:topic,platform,type:kind==="carousel"?"carousel":kind==="video"?"reel":"post"},"A draft on the same subject is in Write a post. Make it your own");
}
async function planLike(cid,id){const c=compById(cid);if(!c)return;
  const x=c.ideas.find(r=>r.id===numId(id))||c.ideas[c.ideas.length-1];
  if(!x)return openCompForm("idea",cid);
  if(await planTopic(x.text,c.platform,compKind(x.format))===true){x.used=karachiDate();saveCompetitors();}}

/* ---- public counts ---- */
const COMP_SERVER={"Instagram":"Instagram","YouTube":"YouTube","X (Twitter)":"X","Reddit":"Reddit"};
const compReadable=c=>!!c.handle&&!compIsSample(c)&&(c.platform==="Bluesky"||(c.platform==="Mastodon"&&/^@?[^@\s]+@[^@\s]+\.[a-z]+$/i.test(c.handle))||(!!COMP_SERVER[c.platform]&&!!backend.token));
/* Bluesky and Mastodon answer anyone. The others answer the server, with the user's own connected account. */
async function compRead(c){
  const h=c.handle.trim().replace(/^@/,""),ask=async(url,where)=>{let r;try{r=await fetch(url,{credentials:"omit",referrerPolicy:"no-referrer",signal:AbortSignal.timeout(12000)});}catch(e){throw new Error(where+" did not answer");}
    if(!r.ok)throw new Error(where+" does not know this handle");return r.json();},num=n=>{if(!Number.isInteger(n)||n<0)throw new Error("No public number");return n;};
  if(c.platform==="Bluesky")return num((await ask("https://public.api.bsky.app/xrpc/app.bsky.actor.getProfile?actor="+encodeURIComponent(h.includes(".")?h:h+".bsky.social"),"Bluesky")).followersCount);
  if(c.platform==="Mastodon"){const [u,host]=h.split("@");return num((await ask("https://"+host+"/api/v1/accounts/lookup?acct="+encodeURIComponent(u),host)).followers_count);}
  const d=await beFetch("/api/complete/competitors/on-connect",{method:"POST",body:JSON.stringify({competitors:[{platform:COMP_SERVER[c.platform],handle:h}]})});
  if(!d.top5?.length)throw new Error(d.errors?.[0]?.message||"No answer. Your own "+compSide(c.platform)+" account must be connected on the server");
  return num(d.top5[0].reach);
}

/* ---- one window for the forms ----
   edit: details. log: numbers of one competitor. all: numbers of everybody. idea: a post that worked. */
function openCompForm(mode,id,said,iid){
  if(!competitors.length)return focusCompetitorForm();
  const c=compById(id)||(mode==="all"||mode==="idea"?compById(compUi.who)||compById(compUi.sel)||competitors[0]:null);if(!c)return;
  const x=mode==="idea"&&iid?c.ideas.find(r=>r.id===numId(iid)):null;
  let d=document.getElementById("comp-dialog");if(!d)d=compDialogMake();
  d.dataset.mode=mode;d.dataset.id=numId(c.id);d.dataset.idea=x?numId(x.id):"";d._pic=x?x.thumbSrc:"";d._odd="";d.classList.toggle("wide",mode==="all");
  const field=(l,k,inner,cls)=>`<div class="field${cls?" "+cls:""}"><label class="flabel" for="cf-${k}">${l}</label>${inner}</div>`,opts=(list,v)=>list.map(o=>`<option${o===v?" selected":""}>${esc(o)}</option>`).join("");
  const date=field("Date","date",`<input id="cf-date" type="date" required aria-label="Date" max="${karachiDate()}" value="${karachiDate()}">`),topics=v=>`<input id="cf-topics" maxlength="300" autocomplete="off" placeholder="pricing, before and after" value="${esc(v.join(", "))}">`;
  let title,body,save,shut="Cancel";
  if(mode==="edit"){title="Edit "+c.name;save="Save";
    body=field("Name","name",`<input id="cf-name" maxlength="120" required autocomplete="off" value="${esc(c.name)}">`)+`<div class="rv-2">`+field("Handle","handle",`<input id="cf-handle" maxlength="120" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="@brand" value="${esc(c.handle)}">`)
      +field("Platform","platform",`<select id="cf-platform">${opts(PLATFORM_DEFS.some(p=>p.name===c.platform)?PLATFORM_DEFS.map(p=>p.name):[c.platform,...PLATFORM_DEFS.map(p=>p.name)],c.platform)}</select>`)+"</div>"
      +field("Profile link (optional)","url",`<input id="cf-url" type="url" inputmode="url" autocapitalize="off" spellcheck="false" placeholder="https://" value="${esc(c.url)}">`)
      +field("Why you watch them","note",`<textarea id="cf-note" rows="3" maxlength="1000" placeholder="What they do well: hooks, formats, offers">${esc(c.note)}</textarea>`)+field("Topics they post about","topics",topics(c.topics)+'<p class="hintline">Separate them with commas. Ideas for you compares them with your own posts.</p>');}
  else if(mode==="log"){title="Numbers for "+c.name;save="Save numbers";shut="Done";const url=compIsSample(c)?"":compUrl(c);
    body=`<p class="sub">Read the number on their profile and write it here. 18.4K works too.${url?` <a href="${esc(url)}" target="_blank" rel="noopener noreferrer">Open profile</a>`:""}</p><div class="rv-3">${date}`
      +field("Followers","followers",`<input id="cf-followers" type="text" inputmode="decimal" autocomplete="off" required${compLast(c)?` placeholder="${fmtNum(compLast(c).followers)}"`:""}>`)+field("Posts in 7 days","posts",`<input id="cf-posts" type="text" inputmode="numeric" autocomplete="off" placeholder="Optional">`)+`</div>`
      +(c.log.length?`<ul class="comp-log" aria-label="Saved records">${c.log.slice().reverse().slice(0,30).map(r=>`<li><span>${esc(compDay(r.date))}</span><b>${fmtNum(r.followers)}</b><span>${r.posts===null?"":plural(r.posts,"post","posts")}</span><button type="button" class="plain danger" data-comp-unlog="${esc(r.date)}" aria-label="Remove the record of ${esc(compDay(r.date))}">Remove</button></li>`).join("")}</ul>`:"");}
  else if(mode==="all"){title="Log numbers";save="Save numbers";const list=competitors.slice().sort((a,b)=>(compLast(a)?.date||"").localeCompare(compLast(b)?.date||"")||a.name.localeCompare(b.name));
    body=`<p class="sub">Open each profile, read the number, write it here. 18.4K works too. Leave a row empty to skip it.</p><div class="rv-all-top">${date}${list.some(compReadable)?'<button type="button" class="ghost" data-comp-read>Read the public ones for me</button>':""}</div>
      <div class="rv-all-h" aria-hidden="true"><span>Followers</span><span>Posts in 7 days</span></div><ul class="rv-all">${list.map(k=>{const i=numId(k.id),last=compLast(k),url=compIsSample(k)?"":compUrl(k);return `<li data-comp-row="${i}">${compFace(k,k.platform)}<div class="rv-who"><b>${esc(k.name)}</b><span>${url?`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer" aria-label="Open the profile of ${esc(k.name)}">${esc(k.handle||"Open profile")}</a>`:esc(k.handle||k.platform)}</span></div>
        <label><span>Followers</span><input data-k="followers" type="text" inputmode="decimal" autocomplete="off" aria-label="Followers of ${esc(k.name)}" placeholder="${last?fmtNum(last.followers):"0"}"></label><label><span>Posts in 7 days</span><input data-k="posts" type="text" inputmode="numeric" autocomplete="off" aria-label="Posts of ${esc(k.name)} in the last 7 days" placeholder="${compWeekly(k)??"-"}"></label>
        <p class="rv-row-note" role="status">${last?"Last: "+esc(compDay(last.date)):"No numbers yet"}</p></li>`;}).join("")}</ul>
      <label class="rv-remind">Remind me on this page when a number is older than <select id="cf-remind">${COMP_REMIND.map(([n,l])=>`<option value="${n}"${n===compRemindDays()?" selected":""}>${l}</option>`).join("")}</select></label>`;}
  else{title=x?"Saved post":"Save a post that works";save="Save post";
    body=(competitors.length>1?field("Whose post is it?","who",`<select id="cf-who">${competitors.map(k=>`<option value="${numId(k.id)}"${k===c?" selected":""}>${esc(k.name)}${competitors.some(o=>o!==k&&o.name===k.name)?" ("+esc(k.platform)+")":""}</option>`).join("")}</select>`):"")
      +field("Link to the post (optional)","link",`<input id="cf-link" type="url" inputmode="url" autocapitalize="off" spellcheck="false" placeholder="https://" value="${esc(x?.url||"")}">`)
      +field("What is it about?","text",`<input id="cf-text" maxlength="300" required autocomplete="off" placeholder="Their first line, or the subject" value="${esc(x?.text||"")}">`)
      +`<div class="rv-2">`+field("Format","format",`<select id="cf-format">${opts(COMP_FORMATS,x?.format)}</select>`)+field("Numbers it shows (optional)","stat",`<input id="cf-stat" maxlength="60" autocomplete="off" placeholder="120K views" value="${esc(x?.stat||"")}">`)+"</div>"
      +field("Why it works (optional)","why",`<input id="cf-why" maxlength="300" autocomplete="off" placeholder="The result is in the first second" value="${esc(x?.why||"")}">`)+field("Topics (optional)","topics",topics(x?.topics||[]))
      +`<div class="rv-drop" id="cf-drop"></div>`;}
  d.innerHTML=`<form class="ask-pad" novalidate><h2 class="sectitle nomargin" id="comp-dialog-title">${esc(title)}</h2>${body}
    <p class="field-error" id="cf-error" role="alert"></p><p class="comp-said" id="cf-said" role="status">${esc(said||"")}</p><div class="ask-actions">${x?'<button type="button" class="plain danger rv-left" data-comp-drop-idea>Remove</button>':""}<button type="button" class="ghost" data-comp-close>${shut}</button><button type="submit" class="btn">${save}</button></div></form>`;
  if(mode==="idea")compPaintPic(d);
  if(!d.open)d.showModal();if(said===undefined||said==="")d.scrollTop=0;
  (mode==="log"?d.querySelector("#cf-followers"):mode==="all"?d.querySelector("[data-comp-row] input"):x?d.querySelector("#cf-text"):d.querySelector("input")).focus();
}
function compDialogMake(){
  const d=document.createElement("dialog");d.id="comp-dialog";d.className="ask comp-dialog";d.setAttribute("aria-labelledby","comp-dialog-title");document.body.appendChild(d);
  d.addEventListener("submit",saveCompForm);
  d.addEventListener("close",()=>{if(!d.open)d.innerHTML="";}); /* other windows use the same field names */
  let down=null;d.addEventListener("mousedown",e=>{down=e.target;});
  d.addEventListener("click",e=>{const on=s=>e.target.closest(s);
    if(on("[data-comp-close]")||(e.target===d&&down===d&&!compTyped(d)))return d.close();
    if(on("[data-comp-read]"))return compReadAll(d,on("[data-comp-read]"));
    if(on("[data-comp-unpic]")){d._pic="";compPaintPic(d);d.querySelector("#cf-pic").focus();return;}
    if(on("[data-comp-drop-idea]")){const cid=+d.dataset.id,i=+d.dataset.idea;d.close();return delCompIdea(cid,i);}
    const x=on("[data-comp-unlog]");if(!x)return;const k=compById(d.dataset.id),at=k?k.log.findIndex(r=>r.date===x.dataset.compUnlog):-1;if(at<0)return;
    const [gone]=k.log.splice(at,1);compOwnIt(k);saveCompetitors();renderCompetitors();openCompForm("log",k.id,"Record removed.");
    const back=document.createElement("button");back.type="button";back.className="plain";back.textContent="Undo";
    back.addEventListener("click",()=>{k.log.push(gone);k.log.sort((a,b)=>a.date<b.date?-1:1);saveCompetitors();renderCompetitors();openCompForm("log",k.id,"Record is back.");});
    d.querySelector("#cf-said").append(" ",back);});
  d.addEventListener("input",e=>{
    if(e.target.id==="cf-link"){const x=compFromLink(e.target.value);if(!x)return;if(x.post)d.querySelector("#cf-format").value=x.format;
      const who=x.handle&&competitors.find(c=>c.platform===x.platform&&normHandle(c.handle)===normHandle(x.handle)),s=d.querySelector("#cf-who");if(who&&s)s.value=numId(who.id);}
    else if(e.target.id==="cf-url"){const x=compFromLink(e.target.value),h=d.querySelector("#cf-handle");if(x&&!x.post){d.querySelector("#cf-platform").value=x.platform;if(x.handle&&!h.value.trim())h.value=x.handle;}}});
  d.addEventListener("change",e=>{
    if(e.target.id==="cf-pic"&&e.target.files[0])compTakePic(d,e.target.files[0]);
    else if(e.target.id==="cf-remind"){const m=store.get("sm-competitors-meta",null);store.set("sm-competitors-meta",{...(m&&typeof m==="object"&&!Array.isArray(m)?m:{}),remindDays:+e.target.value});renderCompetitors();}});
  /* Enter goes to the next number, and saves on the last one */
  d.addEventListener("keydown",e=>{if(e.key!=="Enter"||d.dataset.mode!=="all"||!e.target.matches(".rv-all input"))return;const all=[...d.querySelectorAll('.rv-all input[data-k="'+e.target.dataset.k+'"]')],next=all[all.indexOf(e.target)+1];if(next){e.preventDefault();next.focus();}});
  const pic=l=>[...(l||[])].find(f=>/^image\//.test(f.type));
  d.addEventListener("paste",e=>{const f=d.dataset.mode==="idea"&&pic(e.clipboardData?.files);if(f){e.preventDefault();compTakePic(d,f);}});
  d.addEventListener("dragover",e=>{if(d.dataset.mode==="idea"&&e.dataTransfer?.types.includes("Files"))e.preventDefault();});
  d.addEventListener("drop",e=>{const f=d.dataset.mode==="idea"&&pic(e.dataTransfer?.files);if(!e.dataTransfer?.types.includes("Files"))return;e.preventDefault();if(f)compTakePic(d,f);});
  return d;
}
const compTyped=d=>[...d.querySelectorAll("input:not([type=file]):not([type=date]),textarea")].some(i=>i.value!==i.defaultValue)||(d.dataset.mode==="idea"&&d._pic!==(compById(d.dataset.id)?.ideas.find(x=>x.id===+d.dataset.idea)?.thumbSrc||""));
function compPaintPic(d){const box=d.querySelector("#cf-drop");if(!box)return;
  box.innerHTML=(d._pic?`<img src="${esc(d._pic)}" alt="The picture of this post">`:"")+`<label class="rv-file"><input type="file" id="cf-pic" accept="image/*"><span class="ghost">${d._pic?"Change picture":"Add a picture"}</span></label>${d._pic?'<button type="button" class="plain" data-comp-unpic>Remove picture</button>':'<p class="hintline">Choose a screenshot, drop it here or paste it.</p>'}`;}
async function compTakePic(d,file){
  const err=d.querySelector("#cf-error");err.textContent="";
  try{const img=await createImageBitmap(file),k=Math.min(1,480/Math.max(img.width,img.height*.75)),cv=document.createElement("canvas");cv.width=Math.max(1,Math.round(img.width*k));cv.height=Math.max(1,Math.round(img.height*k));cv.getContext("2d").drawImage(img,0,0,cv.width,cv.height);
    let out="";for(const q of [.72,.5,.3]){out=cv.toDataURL("image/webp",q);if(!/^data:image\/webp/.test(out))out=cv.toDataURL("image/jpeg",q);if(out.length<60000)break;}
    if(!compPic(out))throw new Error("big");if(!d.open||d.dataset.mode!=="idea")return;d._pic=out;compPaintPic(d);
  }catch(e){err.textContent="This picture could not be read. Use a JPG, PNG or WebP file, or a screenshot.";}
}
async function compReadAll(d,btn){
  const rows=[...d.querySelectorAll("[data-comp-row]")].map(el=>({el,c:compById(el.dataset.compRow)})).filter(x=>x.c&&compReadable(x.c));
  btn.disabled=true;btn.textContent="Reading…";let ok=0,server=false;
  for(const {el,c} of rows){const note=el.querySelector(".rv-row-note"),inp=el.querySelector('[data-k="followers"]');if(!d.open)return;if(inp.value.trim())continue;note.textContent="Reading…";server=server||!!COMP_SERVER[c.platform];
    try{const n=await compRead(c);if(!inp.value.trim())inp.value=fmtNum(n);note.textContent="Read just now. Check it and save.";note.classList.remove("bad");ok++;}catch(e){note.textContent=e.message+". Write the number yourself.";note.classList.add("bad");}}
  if(server)syncIdle();btn.disabled=false;btn.textContent="Read the public ones for me";const said=d.querySelector("#cf-said");if(said)said.textContent=ok?plural(ok,"number","numbers")+" read. Nothing is saved yet.":"No number could be read.";
}
function saveCompForm(e){
  e.preventDefault();const d=document.getElementById("comp-dialog"),mode=d.dataset.mode,q=k=>d.querySelector("#cf-"+k),v=k=>(q(k)?.value||"").trim(),before=JSON.stringify(competitors);let c=compById(d.dataset.id);if(!c)return d.close();
  const say=t=>{q("error").textContent=t;if(t&&q("said"))q("said").textContent="";},bad=(el,t)=>{say(t);el.focus();},back=()=>{competitors=JSON.parse(before);say("This did not fit in the browser's storage. Remove old pictures or posts, or save it without a picture.");};
  /* A number far from the last one is asked about once: usually it is a slip of a zero */
  const odd=(k,n,el)=>{const last=k.log.filter(r=>r.date<=v("date")).pop(),key=k.id+":"+n;if(!last||last.followers<50||(n<last.followers*4&&n>last.followers/4)||d._odd===key)return false;d._odd=key;bad(el,`${fmtNum(n)} is far from the last number of ${k.name}, ${fmtNum(last.followers)}. Correct it, or press Save again to keep it.`);return true;};
  const put=(k,n,p)=>{const old=k.log.find(r=>r.date===v("date"));compOwnIt(k);k.log=[...k.log.filter(r=>r!==old),{date:v("date"),followers:n,posts:p??old?.posts??null}].sort((a,b)=>a.date<b.date?-1:1).slice(-200);k.followers=compLast(k).followers;k.checkedAt=compLast(k).date;};
  say("");
  if(mode==="log"||mode==="all"){if(!validDate(v("date")))return bad(q("date"),"Choose the date you read the number.");if(v("date")>karachiDate())return bad(q("date"),"The date cannot be in the future.");}
  if(mode==="edit"){if(!v("name"))return bad(q("name"),"Write a name.");if(v("url")&&!safeUrl(v("url")))return bad(q("url"),"This link does not look right. Start it with https://");
    Object.assign(c,{name:v("name"),handle:v("handle"),platform:v("platform"),url:safeUrl(v("url"))||"",note:v("note"),topics:compTopics(v("topics"))});compOwnIt(c);
    if(!saveCompetitors())return back();d.close();compMark(c.id);return toast("Competitor saved");}
  if(mode==="log"){const n=compNum(v("followers")),p=compNum(v("posts"));if(n===null||Number.isNaN(n))return bad(q("followers"),"Write the follower count, such as 18,400 or 18.4K.");if(p!==null&&!(p<=999))return bad(q("posts"),"Write the number of posts, or leave it empty.");
    if(odd(c,n,q("followers")))return;put(c,n,p);if(!saveCompetitors())return back();renderCompetitors();return openCompForm("log",c.id,"Numbers saved.");}
  if(mode==="all"){const rows=[...d.querySelectorAll("[data-comp-row]")].map(el=>{const f=el.querySelector('[data-k="followers"]'),p=el.querySelector('[data-k="posts"]');return {k:compById(el.dataset.compRow),f,p,n:compNum(f.value),m:compNum(p.value)};}).filter(r=>r.k&&(r.n!==null||r.m!==null));
    if(!rows.length)return bad(d.querySelector("[data-comp-row] input"),"Write at least one number, or press Cancel.");
    for(const r of rows){if(r.n===null||Number.isNaN(r.n))return bad(r.f,`Write the follower count of ${r.k.name}, such as 18,400 or 18.4K.`);if(r.m!==null&&!(r.m<=999))return bad(r.p,`Write how many posts ${r.k.name} made, or leave it empty.`);if(odd(r.k,r.n,r.f))return;}
    rows.forEach(r=>put(r.k,r.n,r.m));if(!saveCompetitors())return back();d.close();compUi.tab="numbers";renderCompetitors();
    return toast("Numbers saved for "+plural(rows.length,"competitor","competitors"),()=>{competitors=JSON.parse(before);saveCompetitors();renderCompetitors();});}
  if(!v("text"))return bad(q("text"),"Write what the post is about.");if(v("link")&&!safeUrl(v("link")))return bad(q("link"),"This link does not look right. Start it with https://");
  const old=c.ideas.find(x=>x.id===+d.dataset.idea),to=compById(v("who"))||c,row={...(old||{id:uid(),date:karachiDate(),used:""}),text:v("text"),why:v("why"),format:v("format"),url:safeUrl(v("link"))||"",stat:v("stat"),topics:compTopics(v("topics")),thumbSrc:compPic(d._pic)};
  if(!old&&to.ideas.length>=60)return say(to.name+" has 60 saved posts, which is the limit. Remove an old one first.");
  if(old&&to===c)c.ideas[c.ideas.indexOf(old)]=row;else{if(old)c.ideas.splice(c.ideas.indexOf(old),1);to.ideas.push(row);}
  compOwnIt(to);if(to!==c&&old)compOwnIt(c);if(!saveCompetitors())return back();
  d.close();if(!old){compUi.sel=to.id;if(compUi.tab==="posts")Object.assign(compUi,{fmt:"",who:"",ptopic:""});}renderCompetitors();toast(old?"Saved post updated":"Post saved");
}
function exportCompetitors(kind){
  const numbers=kind!=="posts",rows=numbers?competitors.flatMap(c=>(c.log.length?c.log:[{date:"",followers:"",posts:null}]).map(r=>[c.name,c.platform,c.handle,compUrl(c),r.date,r.followers,r.posts??"",c.topics.join(", ")])):competitors.flatMap(c=>c.ideas.map(x=>[c.name,c.platform,x.text,x.format,x.why,x.stat,x.topics.join(", "),x.url,x.date,x.used]));
  if(!rows.length)return toast(numbers?"There is nothing to export yet":"No posts are saved yet");
  downloadCSV("competitors-"+(numbers?"numbers":"posts")+"-"+karachiDate()+".csv",[numbers?["competitor","platform","handle","profile_link","date","followers","posts_in_7_days","topics"]:["competitor","platform","about","format","why_it_works","numbers","topics","link","saved_on","own_draft_on"],...rows]);
  toast(plural(rows.length,"row","rows")+" exported");
}
renderCompetitors();
/* Team members on this device: add, edit, remove, assign posts */
/* Clean a list of team members from storage or a backup file: valid shape, unique ids, bounded text */
function sanitizeMembers(list){const seen=new Set(),out=[];
  (Array.isArray(list)?list:[]).forEach(m=>{if(out.length>=200||!m||typeof m!=="object")return;
    const id=String(m.id||"").replace(/[^A-Za-z0-9_-]/g,"").slice(0,40),name=String(m.name||"").replace(/\s+/g," ").trim().slice(0,60);
    if(!id||!name||seen.has(id))return;seen.add(id);
    const email=String(m.email||"").trim().slice(0,120),phone=String(m.phone||"").trim().slice(0,24);
    out.push({id,name,job:String(m.job||"").trim().slice(0,60),email:/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)?email:"",
      phone:/^\+?[0-9 ()-]{6,24}$/.test(phone)?phone:"",role:["editor","admin","viewer"].includes(m.role)?m.role:"editor"});});
  return out;}
var members=sanitizeMembers(store.get("sm-assignees",[]));
function memberName(id){const m=(members||[]).find(x=>x.id===id);return m?m.name:"";}
function saveMembers(){const ok=store.set("sm-assignees",members);return ok!==false;}
function paintAssigneeSelect(){const sel=document.getElementById("p-assignee");if(!sel||!members)return;const cur=sel.value;
  sel.innerHTML='<option value="">Nobody</option>'+members.map(m=>`<option value="${esc(m.id)}">${esc(m.name)}${m.job?" — "+esc(m.job):""}</option>`).join("");
  sel.value=members.some(m=>m.id===cur)?cur:"";paintQueueAssignee();}
function paintQueueAssignee(){const w=document.getElementById("q-workspace");if(!w||!members)return;
  let sel=document.getElementById("q-assignee");
  if(!sel){sel=document.createElement("select");sel.id="q-assignee";sel.setAttribute("aria-label","Filter by team member");
    sel.setAttribute("data-act","renderPosts");sel.setAttribute("data-ev","change");w.insertAdjacentElement("afterend",sel);}
  const cur=sel.value;
  sel.innerHTML='<option value="">Anyone</option><option value="none">Not assigned</option>'+members.map(m=>`<option value="${esc(m.id)}">${esc(m.name)}</option>`).join("");
  sel.value=[...sel.options].some(o=>o.value===cur)?cur:"";sel.hidden=!members.length;}
/* A WhatsApp chat link only when the number carries its country code (+ or 00), so no country is ever guessed */
function waLink(phone){const p=String(phone||"").trim();if(!/^(\+|00)/.test(p))return"";
  const d=p.replace(/\D/g,"").replace(/^00/,"");if(d.length<8||d.length>15)return"";
  return '<a class="ghost small" href="https://wa.me/'+d+'" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp '+esc(p)+'">WhatsApp</a>';}
function renderEmployees(){const box=document.getElementById("emp-list");if(!box||!members)return;
  const used=id=>posts.filter(p=>p.assignee===id).length;
  document.getElementById("emp-count").textContent=members.length?plural(members.length,"member","members"):"No members yet";
  box.innerHTML=members.length?members.map(m=>`<div class="item" data-emp="${esc(m.id)}"><div class="main"><div class="meta"><span class="sup sup-ava" aria-hidden="true">${esc((m.name.split(/\s+/).slice(0,2).map(w=>w[0]).join("")||"?").toUpperCase())}</span><b>${esc(m.name)}</b><span class="badge">${esc(m.role||"editor")}</span></div>
    <div class="desc">${[m.job,m.email,m.phone].filter(Boolean).map(esc).join(" · ")||"No contact details"}</div>
    ${window.OmniSettings?.memberWork(m)||`<div class="desc">${plural(used(m.id),"post","posts")} assigned</div>`}</div>
    <div class="acts">${waLink(m.phone)}<button type="button" class="ghost small" data-act="openEmployee" data-ev="click" data-args='["${esc(m.id)}"]' aria-label="Edit ${esc(m.name)}">Edit</button>
    <button type="button" class="ghost small danger" data-act="removeEmployee" data-ev="click" data-args='["${esc(m.id)}"]' aria-label="Remove ${esc(m.name)}">Remove</button></div></div>`).join("")
    :'<div class="empty">Nobody here yet. Add a team member, then give them posts from here or in Write a post under More options.</div>';
  window.OmniSettings?.paintFree();paintAssigneeSelect();}
let empEditId="";renderEmployees();
function openEmployee(id){const dlg=document.getElementById("emp-dialog");if(!dlg)return;
  const m=members.find(x=>x.id===id)||null;empEditId=m?m.id:"";
  document.getElementById("emp-form-title").textContent=m?"Edit team member":"Add team member";
  document.getElementById("emp-name").value=m?m.name:"";document.getElementById("emp-job").value=m?m.job||"":"";
  document.getElementById("emp-email").value=m?m.email||"":"";document.getElementById("emp-phone").value=m?m.phone||"":"";
  document.getElementById("emp-role").value=m?m.role||"editor":"editor";document.getElementById("emp-error").textContent="";
  if(!dlg.open)dlg.showModal();document.getElementById("emp-name").focus();}
function removeEmployee(id){const m=members.find(x=>x.id===id);if(!m)return;
  askConfirm("Remove "+m.name+"? Their posts stay, but become unassigned.").then(yes=>{if(!yes)return;
    const at=members.indexOf(m),theirs=new Set(posts.filter(p=>p.assignee===id).map(p=>p.id));
    const save=()=>{saveMembers();store.set("sm-posts",posts);renderEmployees();if(typeof renderPosts==="function")renderPosts();};
    members=members.filter(x=>x.id!==id);posts.forEach(p=>{if(p.assignee===id)p.assignee="";});save();
    toast(m.name+" removed",()=>{if(members.some(x=>x.id===id))return;members.splice(at,0,m);posts.forEach(p=>{if(theirs.has(p.id)&&!p.assignee)p.assignee=id;});save();});});}
document.body.insertAdjacentHTML("beforeend",`<dialog class="ask employee-dialog" id="emp-dialog" aria-labelledby="emp-form-title"> <form id="emp-form" class="ask-pad employee-form" novalidate> <h2 class="sectitle nomargin" id="emp-form-title">Add team member</h2> <p class="sub" id="emp-form-hint">Saved in this browser only. No invitation is sent.</p> <div class="field"><label class="flabel" for="emp-name">Name</label><input id="emp-name" required autocomplete="off" maxlength="60"></div> <div class="field"><label class="flabel" for="emp-job">Job title (optional)</label><input id="emp-job" autocomplete="off" maxlength="60"></div> <div class="field"><label class="flabel" for="emp-email">Email (optional)</label><input id="emp-email" type="email" autocomplete="off" spellcheck="false" maxlength="120"></div> <div class="field"><label class="flabel" for="emp-phone">WhatsApp number (optional)</label><input id="emp-phone" type="tel" inputmode="tel" autocomplete="off" maxlength="24"></div> <div class="field"><label class="flabel" for="emp-role">Role (for reference)</label><select id="emp-role"><option value="editor">Editor</option><option value="admin">Admin</option><option value="viewer">Viewer</option></select></div> <p class="field-error" id="emp-error" role="alert"></p> <div class="ask-actions"><button type="button" class="ghost" id="emp-cancel">Cancel</button><button type="submit" class="btn" id="emp-save">Save member</button></div> </form></dialog>`);
(function(){const dlg=document.getElementById("emp-dialog"),form=document.getElementById("emp-form");if(!dlg||!form)return;
  document.getElementById("emp-cancel").addEventListener("click",()=>dlg.close());
  form.addEventListener("submit",e=>{e.preventDefault();const err=document.getElementById("emp-error");
    const name=document.getElementById("emp-name").value.trim().replace(/\s+/g," ");
    const email=document.getElementById("emp-email").value.trim(),phone=document.getElementById("emp-phone").value.trim();
    if(!name){err.textContent="Enter a name.";return;}
    if(email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){err.textContent="That email does not look right.";return;}
    if(phone&&!/^\+?[0-9 ()-]{6,24}$/.test(phone)){err.textContent="Use digits, spaces, + or dashes for the number.";return;}
    if(members.some(m=>m.id!==empEditId&&m.name.toLowerCase()===name.toLowerCase())){err.textContent="Someone with this name is already on the list.";return;}
    if(!empEditId&&members.length>=200){err.textContent="The list is full (200 members).";return;}
    const rec={id:empEditId||"m"+Date.now().toString(36)+Math.random().toString(36).slice(2,6),name:name.slice(0,60),
      job:document.getElementById("emp-job").value.trim().slice(0,60),email:email.slice(0,120),phone:phone.slice(0,24),role:document.getElementById("emp-role").value};
    if(empEditId)members=members.map(m=>m.id===empEditId?rec:m);else members.push(rec);
    if(!saveMembers()){err.textContent="Could not save. Browser storage may be full or blocked.";return;}
    dlg.close();renderEmployees();toast(name+(empEditId?" updated":" added"));
    const sel=document.getElementById("p-assignee");if(sel&&!empEditId&&document.getElementById("s-composer").classList.contains("active"))sel.value=rec.id;
    if(typeof renderPosts==="function")renderPosts();});})();
/* Restored small tools: first-comment counter, discard draft, analytics report, competitor list from an AI assistant */
async function discardDraft(){
  if(editId)return toast("You are editing a saved post. Use Cancel edit instead.");
  if(!draftHasContent(collectComposerDraft()))return toast("There is no draft to discard");
  if(!await askConfirm("Discard this draft? The caption and settings will be cleared."))return;
  restoreStashOrClear(null);
  if(window.__clearCrossSelection)window.__clearCrossSelection();
  renderPlatformChips();updateCount();renderPreview();toast("Draft discarded");
}
/* The report uses real records only, never the demo numbers, and the same totals as the page */
function anReportRows(c){
  return c.groups.map(g=>{const f=anAsOf(g,c.today),r=anAsOf(g,c.today,"reach"),ch=anChange([g],"followers",c.today,c.before);
    return {g,f,reach:r?+r.reach:null,eng:r?+r.engagement||0:null,rate:r?Math.round((+r.engagement||0)/r.reach*1000)/10:null,ch:ch.diff};}).sort((a,b)=>b.f.followers-a.f.followers);
}
const anSigned=n=>n===null?"No new record":(n>0?"+":n<0?"-":"")+fmtNum(Math.abs(n));
const anTopPosts=c=>c.done.filter(p=>p.result_reach||p.result_saves||p.result_clicks).sort((a,b)=>(b.result_reach||0)-(a.result_reach||0)||(b.result_saves||0)-(a.result_saves||0)).slice(0,5);
const anByPlatform=c=>Object.entries(c.done.reduce((m,p)=>{m[p.platform]=(m[p.platform]||0)+1;return m;},{})).sort((a,b)=>b[1]-a[1]);
function analyticsReportMD(){
  const c=anContext(true);if(!c.groups.length&&!c.done.length)return "";
  const cell=s=>String(s).replace(/\|/g,"\\|"),none="not logged",brand=anBrand(),lines=["# "+(brand?brand+", social media report":"OmniSocial analytics report"),"",
    "Period: "+c.period+(c.days?", compared with "+anSpan(c.prevFrom,c.before):"")+". Accounts: "+(c.scope?anScopeNames(c.scope):"all")+". Made on "+anDay(c.now,true)+".","",anSentence(c),""];
  if(c.done.length)lines.push("## Posts published","",...anByPlatform(c).map(([p,n])=>"- "+p+": "+n),"");
  if(c.groups.length)lines.push("## Accounts","","| Platform | Account | Followers | Change | Weekly reach | Engagement | Engagement rate | Last logged |","| --- | --- | ---: | ---: | ---: | ---: | ---: | --- |",
    ...anReportRows(c).map(r=>"| "+[r.g.platform,r.g.account||"-",fmtNum(r.f.followers),anSigned(r.ch),r.reach===null?none:fmtNum(r.reach),r.eng===null?none:fmtNum(r.eng),r.rate===null?none:r.rate+"%",r.f.date].map(cell).join(" | ")+" |"),"");
  const top=anTopPosts(c);
  if(top.length)lines.push("## Best posts","","| Post | Platform | Date | Reach | Saves | Clicks |","| --- | --- | --- | ---: | ---: | ---: |",...top.map(p=>"| "+[anCap(p,80),p.platform,p.date,fmtNum(p.result_reach),fmtNum(p.result_saves),fmtNum(p.result_clicks)].map(cell).join(" | ")+" |"),"");
  lines.push("Followers, reach and engagement are the latest records logged for each account. Posts are the ones marked Posted in OmniSocial.");
  return lines.join("\n")+"\n";
}
function exportAnalyticsReport(){
  const md=analyticsReportMD();if(!md)return toast("Mark a post as Posted or log numbers first to build a report");
  const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([md],{type:"text/markdown"}));
  a.download="omnisocial-analytics-report.md";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000);toast("Report saved as Markdown");
}
/* The active brand gives the name; a typed name is remembered in sm-prefs */
function anBrand(){const all=store.get("sm-brands",[]),on=(Array.isArray(all)?all:[]).find(b=>b&&b.active),prefs=store.get("sm-prefs",{})||{};const ws=window.OmniWorkspaces?.current?.()||{};return String((on&&on.name)||prefs.reportBrand||(ws.name==="My workspace"?"":ws.name)||"").trim();}
function anPaper(brand,note){
  const c=anContext(true),kpi=(l,v,s)=>`<div><span>${l}</span><b>${v}</b><small>${s}</small></div>`,ago=c.own?anDay(c.before):c.days?c.days+" days ago":"the first record";
  const d=(x,unit)=>x.cur===null?"":x.diff===null?"Nothing to compare yet":x.diff?(x.diff>0?"+":"-")+(unit?Math.abs(x.diff)+" "+unit:fmtNum(Math.abs(x.diff)))+(x.pct?" ("+x.pct+"%)":"")+" vs "+ago:"No change vs "+ago;
  const pts=c.groups.length?anSeries(c.groups,"followers",c.start,c.today):[],own=pts.filter(p=>!p.edge),top=anTopPosts(c),by=anByPlatform(c),max=by.length?by[0][1]:1;
  const table=(head,rows)=>`<table><thead><tr>${head.map((h,i)=>`<th scope="col"${i?' class="num"':""}>${h}</th>`).join("")}</tr></thead><tbody>${rows.map(r=>"<tr>"+r.map((v,i)=>i?`<td class="num">${v}</td>`:`<th scope="row">${v}</th>`).join("")+"</tr>").join("")}</tbody></table>`;
  return `<header>${brand?`<span class="ws-tile an-paper-m" data-color="${esc((window.OmniWorkspaces?.current?.()||{}).color||"violet")}" aria-hidden="true">${esc(anInitials(brand))}</span>`:""}<div><h1>${esc(brand||"Social media report")}</h1><p>${brand?"Social media report, ":""}${c.period}${c.scope?", "+esc(anScopeNames(c.scope)):""}</p>${c.days?`<p>Compared with ${anSpan(c.prevFrom,c.before)}</p>`:""}</div></header>
    <p class="an-paper-s">${esc(anSentence(c))}</p>${note?`<p class="an-paper-n">${esc(note)}</p>`:""}
    <div class="an-paper-k">${kpi("Posts published",fmtNum(c.done.length),c.days?c.prevDone+" in the "+c.days+" days before":"All time")}${c.groups.length?kpi("Followers",fmtNum(c.fol.cur),d(c.fol))+(c.reach.cur===null?"":kpi("Weekly reach",fmtNum(c.reach.cur),d(c.reach))+kpi("Engagement rate",c.rate.cur+"%",d(c.rate,"points"))):""}${c.dm===null?"":kpi("Comment to DM requests",fmtNum(c.dm),"From saved comments")}</div>
    ${own.length>1?`<section><h2>Followers</h2>${anLineSVG({pts,label:"Followers",field:"followers",groups:c.groups,from:c.days?c.start:own[0].d,to:c.days?c.today:own[own.length-1].d},680,200,true)}</section>`:""}
    ${by.length?`<section><h2>Posts by platform</h2><ul class="an-paper-b">${by.map(([p,n])=>`<li><span>${esc(p)}</span><span class="an-bar" data-dyn="width:${n/max*100}%"><i class="posted"></i></span><b>${n}</b></li>`).join("")}</ul></section>`:""}
    ${top.length?`<section><h2>Best posts</h2>${table(["Post","Date","Reach","Saves","Clicks"],top.map(p=>[esc(anCap(p,80))+`<small>${esc(p.platform)}</small>`,anDay(p.date),fmtNum(p.result_reach),fmtNum(p.result_saves),fmtNum(p.result_clicks)]))}</section>`:""}
    ${(rows=>rows.length?`<section><h2>Results by platform</h2>${table(["Platform","Posts","Reach","Likes","Comments"],rows.map(r=>[esc(r.name),fmtNum(r.posts.now),...["reach","likes","comments"].map(k=>r[k].now===null?"No numbers":fmtNum(r[k].now)+(r[k].views?" views":""))]))}</section>`:"")(anPlatformRows(c,true).filter(r=>r.posts.now&&["reach","likes","comments"].some(k=>r[k].now!==null)))}
    ${c.groups.length?`<section><h2>Accounts</h2>${table(["Account","Followers","Change","Weekly reach","Engagement rate"],anReportRows(c).map(r=>[esc(r.g.account||r.g.platform)+(r.g.account?`<small>${esc(r.g.platform)}</small>`:""),fmtNum(r.f.followers),anSigned(r.ch),r.reach===null?"Not logged":fmtNum(r.reach),r.rate===null?"Not logged":r.rate+"%"]))}</section>`:""}
    <footer>Account numbers are the latest ones logged for each account. Posts are the ones marked Posted.</footer>`;
}
function printAnalytics(){
  if(!anGroups(true).length&&!posts.some(p=>p.status==="posted"))return toast("Mark a post as Posted or log numbers first to make a report");
  let d=document.getElementById("an-report");
  if(!d){
    d=document.createElement("dialog");d.id="an-report";d.className="cmd an-rep";d.setAttribute("aria-labelledby","an-rep-t");
    d.innerHTML=`<div class="an-rep-h"><h2 class="sheet-title" id="an-rep-t">Client report</h2><button type="button" class="ghost small" data-rep="close">Close</button></div>
      <form class="an-rep-f"><label>Brand name<input id="an-rep-brand" type="text" maxlength="80" autocomplete="off" placeholder="Shown at the top"></label><label>Period<select id="an-rep-days"><option value="7">Last 7 days</option><option value="30">Last 30 days</option><option value="90">Last 90 days</option><option value="0">All time</option></select></label><label>Accounts<select id="an-rep-scope"></select></label><label class="wide">Note for the client, optional<textarea id="an-rep-note" rows="2" maxlength="600"></textarea></label><div class="an-rep-a"><button type="submit" class="btn">Print or save as PDF</button><span>In the print window, choose Save as PDF to get a file.</span></div></form>
      <div class="an-rep-p" tabindex="0" role="region" aria-label="Report preview"><article class="an-paper"></article></div>`;
    document.body.append(d);
    const el=id=>document.getElementById(id),paint=()=>{d.querySelector(".an-paper").innerHTML=anPaper(el("an-rep-brand").value.trim(),el("an-rep-note").value.trim());};d.paint=paint;
    d.addEventListener("input",e=>{if(e.target.matches("input,textarea"))paint();});
    d.addEventListener("change",e=>{if(e.target.id==="an-rep-days"){if(e.target.value==="own")setAnalyticsDates(d.own.from,d.own.to);else setAnalyticsRange(+e.target.value);}else if(e.target.id==="an-rep-scope"){analyticsPlatform=e.target.value;renderStats();}else return;paint();});
    d.addEventListener("click",e=>{if(e.target===d||e.target.closest('[data-rep="close"]'))d.close();});
    d.querySelector("form").addEventListener("submit",e=>{e.preventDefault();const name=el("an-rep-brand").value.trim();
      if(name!==anBrand())store.set("sm-prefs",{...(store.get("sm-prefs",{})||{}),reportBrand:name});
      /* a copy outside the dialog prints over as many pages as it needs */
      const copy=document.createElement("div");copy.id="an-print";copy.append(d.querySelector(".an-paper").cloneNode(true));document.body.append(copy);
      const title=document.title,done=()=>{copy.remove();document.title=title;document.documentElement.classList.remove("an-printing");removeEventListener("afterprint",done);};
      document.title=(name?name+" ":"")+"social media report "+karachiDate();document.documentElement.classList.add("an-printing");addEventListener("afterprint",done);window.print();});
  }
  const scope=document.getElementById("an-rep-scope"),src=document.getElementById("an-scope");scope.innerHTML=src.innerHTML;scope.querySelector('[value="pick"]')?.remove();scope.value=analyticsPlatform;
  const per=document.getElementById("an-rep-days");per.querySelector('[value="own"]')?.remove();d.own=anOwn;if(anOwn)per.add(new Option(anSpan(anOwn.from,anOwn.to),"own"));per.value=anOwn?"own":String(analyticsRange);
  const b=document.getElementById("an-rep-brand");if(!b.value)b.value=anBrand();
  d.paint();d.showModal();b.focus();
}
function openCompetitorAI(){const d=document.getElementById("comp-ai-dialog");if(!d)return;
  const niche=document.getElementById("comp-ai-niche"),plat=(document.getElementById("comp-platform")||{}).value||"Instagram";
  const paint=()=>{document.getElementById("comp-ai-prompt").value="List 10 real social media accounts that compete with this business: "+(niche.value.trim()||"[describe your business and city]")+".\nFocus on "+plat+" where possible.\nAnswer with one account per line in exactly this format: Name | @handle | Platform\nOnly include accounts you are sure exist. No other text.";};
  niche.oninput=paint;paint();document.getElementById("comp-ai-error").textContent="";d.showModal();document.getElementById("comp-ai-paste").focus();}
/* One account per line: a profile link, a handle, or Name | @handle | Platform */
function parseCompetitorLines(text,defPlat){
  const alias=[["instagram","Instagram"],["youtube","YouTube"],["tiktok","TikTok"],["linkedin","LinkedIn Page"],["facebook","Facebook Page"],["twitter","X (Twitter)"],["threads","Threads"],["pinterest","Pinterest"],["snapchat","Snapchat"],["bluesky","Bluesky"],["mastodon","Mastodon"],["reddit","Reddit"],["telegram","Telegram Channel"]];
  const out=[];out.unread=0; /* lines that are no account: a sentence, an address nobody knows */
  String(text||"").split(/\r?\n/).forEach(raw=>{
    const line=raw.replace(/^\s*(?:[-*\u2022>]|\d{1,2}[.)])\s+/,"").replace(/\*\*|`/g,"").replace(/^\||\|$/g,"").trim();
    if(!line||/^name\s*\|/i.test(line)||/^[-| :]+$/.test(line))return;
    const word=line.split(/[\s|,]+/).find(w=>compFromLink(w)),link=word&&compFromLink(word);
    if(link){if(link.post){out.unread++;return;}const said=line.replace(word,"").split("|").map(x=>x.replace(/@[\w.-]{2,}/g,"").replace(/^[\s,:\u2013\u2014-]+|[\s,:\u2013\u2014-]+$/g,"").trim()).find(x=>x&&!alias.some(([k])=>x.toLowerCase().includes(k))),name=said||compNameOf(link.handle);
      if(name)out.push({name:name.slice(0,120),handle:link.handle,platform:link.platform,url:link.url});else out.unread++;return;}
    const parts=line.split(/\s*[|\t]\s*|\s+[-\u2013\u2014]\s+/).map(x=>x.trim()).filter(Boolean);
    let name=parts[0]||"";
    if(/https?:\/\//i.test(line)||/[:?]$/.test(line)||(parts.length<2&&line.split(/\s+/).length>6)){out.unread++;return;}
    const handle=(parts.find(p=>/^@[\w.-]{2,}$/.test(p))||(line.match(/@[\w.-]{2,}/)||[])[0]||"");
    const low=(parts.length>1?parts.slice(1).join(" "):line).toLowerCase(),hit=alias.find(([k])=>low.includes(k))||(/\bx\b/.test(low)?["x","X (Twitter)"]:null);
    name=name.replace(/@[\w.-]+/g,"").trim()||compNameOf(handle);
    if(name.length<2||name.length>120){out.unread++;return;}
    out.push({name,handle:handle.slice(0,120),platform:hit?hit[1]:defPlat});});
  return out;
}
(function(){
  const c=document.getElementById("p-comment");
  if(c&&!document.getElementById("first-comment-count")){
    const p=document.createElement("p");p.className="hintline";p.id="first-comment-count";p.setAttribute("aria-live","polite");c.insertAdjacentElement("afterend",p);
    window.__paintCommentCount=()=>{const n=charCount(preserveText(c.value));const lim=Math.min(5000,LIMITS[document.getElementById("p-platform").value]||2200);
      p.textContent=n?n.toLocaleString("en")+" of "+lim.toLocaleString("en")+" characters in the first comment":"";p.classList.toggle("over",n>lim);};
    c.addEventListener("input",window.__paintCommentCount);window.__paintCommentCount();}
  const more=document.querySelector("#s-composer .more-actions-menu");
  if(more&&!more.querySelector('[data-act="discardDraft"]'))more.insertAdjacentHTML("beforeend",'<button type="button" class="ghost" data-act="discardDraft" data-ev="click">Discard draft</button>');
  document.body.insertAdjacentHTML("beforeend",`<dialog class="ask comp-ai-dialog" id="comp-ai-dialog" aria-labelledby="comp-ai-title"><div class="ask-pad">
    <h2 class="sectitle nomargin" id="comp-ai-title">Add several competitors</h2>
    <div class="field"><label class="flabel" for="comp-ai-paste">One account per line</label><textarea id="comp-ai-paste" rows="6" placeholder="https://www.instagram.com/rivalstudio&#10;Rival Studio | @rivalstudio | Instagram" aria-describedby="comp-ai-hint"></textarea><p class="hintline" id="comp-ai-hint">A profile link, or name, handle and platform.</p></div>
    <p class="field-error" id="comp-ai-error" role="alert"></p>
    <details class="comp-ai-ask"><summary>No list yet? Ask an AI assistant</summary>
      <p class="sub">Copy this request into ChatGPT, Claude or Gemini and paste its answer above. Check that the accounts exist.</p>
      <div class="field"><label class="flabel" for="comp-ai-niche">Your business and city</label><input id="comp-ai-niche" maxlength="160" autocomplete="off" placeholder="Video editing studio in Lahore"></div>
      <div class="field"><label class="flabel" for="comp-ai-prompt">Request to copy</label><textarea id="comp-ai-prompt" rows="5" readonly></textarea></div>
      <button type="button" class="ghost" id="comp-ai-copy">Copy request</button></details>
    <div class="ask-actions"><button type="button" class="ghost" id="comp-ai-close">Cancel</button><button type="button" class="btn" id="comp-ai-add">Add to my list</button></div></div></dialog>`);
  const dlg=document.getElementById("comp-ai-dialog");
  if(new URLSearchParams(location.search).get("entry")==="signin")setTimeout(()=>openSettings(true),200);
  document.getElementById("comp-ai-close").addEventListener("click",()=>dlg.close());
  document.getElementById("comp-ai-copy").addEventListener("click",()=>copyText(document.getElementById("comp-ai-prompt").value,"Request copied. Paste it into your AI assistant."));
  document.getElementById("comp-ai-add").addEventListener("click",()=>{const err=document.getElementById("comp-ai-error");
    const found=parseCompetitorLines(document.getElementById("comp-ai-paste").value,(document.getElementById("comp-platform")||{}).value||"Instagram");
    if(!found.length){err.textContent="No accounts found. Write one per line: a profile link, or Name | @handle | Platform.";document.getElementById("comp-ai-paste").focus();return;}
    const before=competitors.slice(),same=(k,x)=>k.platform===x.platform&&(x.handle&&k.handle?normHandle(k.handle)===normHandle(x.handle):k.name.toLowerCase()===x.name.toLowerCase());let skipped=0;const fresh=[];
    found.forEach(x=>{if(competitors.length>=200||competitors.some(k=>same(k,x))){skipped++;return;}const c=cleanCompetitor({id:uid(),...x});fresh.push(c);competitors.push(c);});
    if(!fresh.length){err.textContent=competitors.length>=200?"The list is full at 200.":"All of those are already in your list.";return;}
    if(!saveCompetitors()){competitors=before;return;}
    compUi.adding=false;dlg.close();document.getElementById("comp-ai-paste").value="";compMark(fresh[0].id);
    toast(plural(fresh.length,"competitor","competitors")+" added"+(skipped?", "+skipped+" already in your list":"")+(found.unread?", "+plural(found.unread,"line","lines")+" not recognised":""),()=>{const gone=new Set(fresh);competitors=competitors.filter(c=>!gone.has(c));saveCompetitors();renderCompetitors();});});
})();
/* Date picker: replaces the browser's grey date popup with one that matches the app (Monday first, quick picks, keyboard) */
(function(){
  const MONTHS=["January","February","March","April","May","June","July","August","September","October","November","December"];
  const DOW=["Mo","Tu","We","Th","Fr","Sa","Su"];
  const pad=n=>String(n).padStart(2,"0"),iso=(y,m,d)=>y+"-"+pad(m+1)+"-"+pad(d);
  const parse=v=>{const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(v||"");return m?{y:+m[1],m:+m[2]-1,d:+m[3]}:null;};
  const fmtLong=(y,m,d)=>new Date(y,m,d).toLocaleDateString("en-GB",{weekday:"long",day:"numeric",month:"long",year:"numeric"});
  const addDays=(o,n)=>{const t=new Date(o.y,o.m,o.d+n);return {y:t.getFullYear(),m:t.getMonth(),d:t.getDate()};};
  let pop=null,input=null,view=null,focus=null;
  const todayObj=()=>parse(karachiDate())||{y:new Date().getFullYear(),m:new Date().getMonth(),d:new Date().getDate()};
  const svg='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 10h18"/></svg>';
  function close(restore){if(!pop)return;pop.hidden=true;if(restore&&input)(input.parentNode.querySelector(".dp-open")||input).focus();input=null;}
  function inRange(o){const v=iso(o.y,o.m,o.d);return !(input.min&&v<input.min)&&!(input.max&&v>input.max);}
  function pick(o){if(!inRange(o))return;input.value=iso(o.y,o.m,o.d);
    input.dispatchEvent(new Event("input",{bubbles:true}));input.dispatchEvent(new Event("change",{bubbles:true}));close(true);}
  function paint(){
    const t=todayObj(),sel=parse(input.value),first=new Date(view.y,view.m,1);
    const lead=(first.getDay()-weekStartDay()+7)%7,cells=[];
    for(let i=0;i<42;i++){const o=addDays({y:view.y,m:view.m,d:1},i-lead);cells.push(o);}
    const same=(a,b)=>a&&b&&a.y===b.y&&a.m===b.m&&a.d===b.d;
    pop.innerHTML=`<div class="dp-head"><button type="button" class="dp-nav" data-dp="prev" aria-label="Previous month"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 6-6 6 6 6"/></svg></button>
      <b class="dp-title" aria-live="polite">${MONTHS[view.m]} ${view.y}</b>
      <button type="button" class="dp-nav" data-dp="next" aria-label="Next month"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg></button></div>
      <div class="dp-grid" role="grid" aria-label="${MONTHS[view.m]} ${view.y}"><div class="dp-row" role="row">${weekOrder(DOW).map(d=>`<span class="dp-dow" role="columnheader">${d}</span>`).join("")}</div>${cells.map((o,i)=>{
        const out=o.m!==view.m,cls=["dp-day",out?"out":"",same(o,t)?"today":"",same(o,sel)?"sel":"",same(o,focus)?"focus":""].filter(Boolean).join(" ");
        return `${i%7?"":'<div class="dp-row" role="row">'}<button type="button" role="gridcell" class="${cls}" tabindex="${same(o,focus)?0:-1}" data-d="${iso(o.y,o.m,o.d)}" aria-label="${fmtLong(o.y,o.m,o.d)}" aria-selected="${same(o,sel)}"${inRange(o)?"":" disabled"}>${o.d}</button>${i%7===6?"</div>":""}`;}).join("")}</div>
      <div class="dp-foot"><button type="button" class="dp-quick" data-dp="today">Today</button><button type="button" class="dp-quick" data-dp="tomorrow">Tomorrow</button><button type="button" class="dp-quick" data-dp="week">In a week</button>${input.required?"":'<button type="button" class="dp-quick dp-clear" data-dp="clear">Clear</button>'}</div>`;
  }
  function place(){const r=input.getBoundingClientRect(),w=Math.min(300,innerWidth-16);
    pop.style.width=w+"px";pop.classList.toggle("dp-sheet",innerWidth<=560);
    if(innerWidth<=560){pop.style.left="8px";pop.style.top="";return;}
    const h=pop.offsetHeight||330;let top=r.bottom+6;if(top+h>innerHeight-8&&r.top-h-6>8)top=r.top-h-6;
    pop.style.left=Math.max(8,Math.min(r.left,innerWidth-w-8))+"px";pop.style.top=Math.max(8,top)+"px";}
  function open(el){
    if(!pop){pop=document.createElement("div");pop.id="dp-pop";pop.className="dp-pop";pop.setAttribute("role","dialog");pop.setAttribute("aria-modal","true");pop.setAttribute("aria-label","Choose a date");pop.hidden=true;document.body.appendChild(pop);
      pop.addEventListener("click",e=>{e.stopPropagation();const b=e.target.closest("button");if(!b)return;
        if(b.dataset.d){pick(parse(b.dataset.d));return;}
        const k=b.dataset.dp,t=todayObj();
        if(k==="prev"||k==="next"){const n=new Date(view.y,view.m+(k==="next"?1:-1),1);view={y:n.getFullYear(),m:n.getMonth(),d:1};focus={y:view.y,m:view.m,d:1};paint();return;}
        if(k==="today")pick(t);if(k==="tomorrow")pick(addDays(t,1));if(k==="week")pick(addDays(t,7));
        if(k==="clear"){input.value="";input.dispatchEvent(new Event("input",{bubbles:true}));input.dispatchEvent(new Event("change",{bubbles:true}));close(true);}});
      pop.addEventListener("keydown",e=>{
        const f=focus||todayObj();let n=null;
        if(e.key==="Escape"){e.preventDefault();close(true);return;}
        if(e.key==="Tab"){const f=[...pop.querySelectorAll("button:not([disabled])")].filter(b=>b.tabIndex>=0),i=f.indexOf(document.activeElement);e.preventDefault();(f[(i+(e.shiftKey?-1:1)+f.length)%f.length]||f[0]).focus();return;}
        if(!e.target.closest(".dp-day"))return; /* the arrows, Home and End move between days only */
        if(e.key==="ArrowLeft")n=addDays(f,-1);else if(e.key==="ArrowRight")n=addDays(f,1);else if(e.key==="ArrowUp")n=addDays(f,-7);else if(e.key==="ArrowDown")n=addDays(f,7);
        else if(e.key==="PageUp")n=new Date(f.y,f.m-1,f.d);else if(e.key==="PageDown")n=new Date(f.y,f.m+1,f.d);
        else if(e.key==="Home")n=addDays(f,-((new Date(f.y,f.m,f.d).getDay()-weekStartDay()+7)%7));else if(e.key==="End")n=addDays(f,6-((new Date(f.y,f.m,f.d).getDay()-weekStartDay()+7)%7));
        if(n){e.preventDefault();if(n instanceof Date)n={y:n.getFullYear(),m:n.getMonth(),d:n.getDate()};focus=n;view={y:n.y,m:n.m,d:1};paint();const b=pop.querySelector(".dp-day.focus");if(b)b.focus();}});
      document.addEventListener("click",e=>{if(pop&&!pop.hidden&&!e.target.closest(".dp-wrap"))close(false);});
      addEventListener("resize",()=>{if(pop&&!pop.hidden&&input)place();});
      addEventListener("scroll",()=>{if(pop&&!pop.hidden&&input&&innerWidth>560)place();},true);}
    if(input===el&&!pop.hidden){close(true);return;}
    const host=el.closest("dialog")||document.body;if(pop.parentNode!==host)host.appendChild(pop); /* a dialog covers everything outside it */
    input=el;const cur=parse(el.value)||todayObj();focus={y:cur.y,m:cur.m,d:cur.d};view={y:cur.y,m:cur.m,d:1};
    paint();pop.hidden=false;place();const b=pop.querySelector(".dp-day.focus");if(b)b.focus({preventScroll:true});}
  function enhance(el){if(el.dataset.dp)return;el.dataset.dp="1";
    const wrap=document.createElement("span");wrap.className="dp-wrap";el.before(wrap);wrap.appendChild(el);
    const btn=document.createElement("button");btn.type="button";btn.className="dp-open";btn.innerHTML=svg;btn.setAttribute("aria-label","Choose "+(el.getAttribute("aria-label")||"date").toLowerCase());
    btn.addEventListener("click",e=>{e.stopPropagation();open(el);});wrap.appendChild(btn);}
  document.querySelectorAll('input[type="date"]').forEach(enhance);
  new MutationObserver(ms=>ms.forEach(m=>m.addedNodes.forEach(n=>{if(n.nodeType!==1)return;if(n.matches&&n.matches('input[type="date"]'))enhance(n);n.querySelectorAll&&n.querySelectorAll('input[type="date"]').forEach(enhance);}))).observe(document.body,{childList:true,subtree:true});
})();
/* Settings: jump bar, theme choice (reuses the topbar toggle so there is one code path), default time zone */
function jumpTo(id){const el=document.getElementById(id);const tab=el?.closest("[data-set]")?.dataset.set;if(tab)return openSection("settings/"+tab);if(el)el.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"start"});}
function syncThemeSeg(){const t=appPrefs().look?.theme==="system"?"system":document.documentElement.dataset.theme;
  document.querySelectorAll("[data-theme-choice]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.themeChoice===t)));}
function setTheme(t){const want=t==="system"?(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"):t;
  if(document.documentElement.dataset.theme!==want)document.getElementById("theme-toggle")?.click();
  else try{saveOmniTheme(want)}catch(e){}
  const pr=appPrefs(),look={...pr.look};if(t==="system")look.theme="system";else delete look.theme;
  store.set("sm-prefs",{...pr,look});syncThemeSeg();window.OmniSettings?.saved();}
new MutationObserver(syncThemeSeg).observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]});
function paintSettingsExtras(){syncThemeSeg();
  const sel=document.getElementById("set-tz"),src=document.getElementById("p-tz");if(!sel||!src)return;
  if(!sel.options.length)sel.innerHTML=src.innerHTML;
  sel.value=store.get("sm-tz","Asia/Karachi");}
document.getElementById("set-tz")?.addEventListener("change",e=>{
  const src=document.getElementById("p-tz");const ok=store.set("sm-tz",e.target.value);window.OmniSettings?.saved(ok);
  if(src){src.value=e.target.value;src.dispatchEvent(new Event("change"));}});
const ACTIONS={resultStep,openInboxContact,clearInboxFilters,pickInboxPost,setInboxPost,cancelInboxEdit,writeInboxReplyAi,toggleCalBestTimes,exportCalendarICS,clearCalFilters,calBestDay,scheduleCalDraftNextSlot,focusCompetitorForm,toggleAccDemo,openAccountPop,openConnectPop,closeAccPop,popConnect,popDisconnect,popAddConnect,toggleAnalyticsSample,closeAccAdd,setAnalyticsMetric,clearAnalyticsPlatform,openLog,discardDraft,exportAnalyticsReport,printAnalytics,openCompetitorAI,openEmployee,removeEmployee,jumpTo,setTheme,setInboxView,setInboxPlatform,openInboxChat,closeInboxChat,toggleInboxLog,jumpInboxSources,insertInboxQuickReply,copyInboxReply,copyCommentForDM,setInboxStatus,setInboxAccount,markAllSeen,setInboxReaction,editInboxReply,clearInboxReply,saveInboxReply,addCompetitor,delCompetitor,renderCompetitors,renderWhatsapp,saveWhatsapp,saveWhatsAppUrl,checkWhatsApp,openSettings,openQueueDay,claimLocalData,clearLocalForNewUser,copyPendingInvite,pruneSelection,editBio,editBuiltinItem,editCustomItem,editInboxAccount,editOutreachDate,loadShareLinks,moveBio,reopenOnboard,revokeShareLink,setOutreachStatus,useMediaInComposer,loadConnections,loadPublishQueue,loadTeam,pickPlatform,acceptInvite,addAccountConnect,addBio,addCustomItem,addInbox,addMediaLink,addOutreach,addPost,addStat,addTagSet,addUtm,backendAuth,backendLogout,backendPull,backendPush,bestTime,bulkAdd,bulkCopy,bulkDelete,bulkStatus,calDay,calMove,cancelEdit,changePassword,changeRole,clearQueueFilters,clearSelect,closeAndCmd,closeAndInbox,closeAndOpen,closeAndTheme,closeDialog,connectPlatform,copyAllPlatforms,copyBio,copyBioLink,copyPost,copyText,createWorkspace,cycleInbox,cycleStatus,debouncedRender,delBio,delCustomItem,delInbox,delMediaLink,delOutreach,delPost,delStat,disconnectPlatform,doCopySelected,dupPost,editOutreachNote,editPost,editPostResult,editStat,enableNotifications,exportAnalyticsCSV,exportCSV,exportData,focusStatForm,forgotPassword,hookHelp,importCSV,importData,inviteMember,loadMediaPreview,movePost,openCalPost,openSection,recyclePost,refreshLiveAnalytics,rememberPrev,removeMember,renderAccounts,renderCal,renderConnect,renderInbox,renderOutreach,renderPosts,renderStats,replyInbox,resetWithToken,retryPublish,saveNote,selectAnalyticsPlatform,sendShareDecision,setAnalyticsRange,setCalView,setQueueFilter,sharePostLink,showMorePosts,skipOnboard,switchWorkspace,toggleAllPlatforms,toggleAllTimes,toggleMore,toggleQueueFilter,toggleRecycleOnly,toggleSelect,useTemplate,verifyEmailFlow,popMark,popLogin,clearAccFilters,openCompForm,planLike,planTopic,delCompIdea,compLogOwn,checkBioInput,bioToPost,toggleBio,pickBioSite,addBioSite,openBioSite,saveBioPage,downloadBioPage,loadBioOnline,publishBioPage,unpublishBioPage,copyBioOnline,newLibItem,useLibItem,copyLibItem,closeLibForm,pickPostedPost,savePostedPost,setLibFolder,setLibType,renameLibFolder,clearLibSearch,exampleCSV,confirmCSV,undoCSV,cancelCSV,downloadCsvProblems,postNow,selectAllShown,openOutreach,paintOutreachMode,openOutreachTemplates,saveOutreachTemplates,resetOutreachTemplate,clearOutreachFilters,focusOutreachForm,copyOutreachMsg,resetOutreachMsg,markOutreachSent,saveOutreachIssue,saveOutreachReply,saveOutreachDetails,restartOutreach,stopOutreach,allowOutreach,allowOutreachBrand,moveOutreachToContacts,openOutreachContact,closeConnPop,connNoticeGo,connNoticeClose,connGoLogin,connGoWhatsApp,connEditApp,connCopyReturn,connCopySteps,connCopyAsk,connRemoveApp,openCompetitor,showCompTab,setCompUi,clearCompFilters,clearCompSamples,showCompPosts,openCompPost,closeCompAdd,planGap,gapToLibrary,compToLibrary,exportCompetitors,showCompetitor};
function runAction(el,suffix){
  // Cycle 9 (249/267): aik element par do kaam hon (note focus+change)
  // to doosra data-act2 hai, duplicate attribute browser ignore kar deta
  // tha aur note save hi nahi hota tha. Ghalat act/args par chup nahi,
  // toast mein saaf wajah ati hai, async ghalti bhi yahin pakri jati hai.
  const name=el.dataset["act"+(suffix||"")];
  const fn=ACTIONS[name];
  if(!fn){toast("This button is not working ("+name+"). Refresh the page and try again");return;}
  let args=[];
  try{args=JSON.parse(el.dataset["args"+(suffix||"")]||"[]")}
  catch(e){toast("This button has invalid data. Refresh the page and try again");return;}
  if(!Array.isArray(args)){toast("This button has invalid data. Refresh the page and try again");return;}
  args=args.map(a=>a==="$this"?el:a==="$value"?el.value:a==="$checked"?el.checked:a==="$datasetT"?el.dataset.t:a);
  try{
    const out=fn(...args);
    if(out&&typeof out.catch==="function")out.catch(err=>toast(err&&err.message?err.message:"Something went wrong. Try again"));
  }catch(err){toast(err&&err.message?err.message:"Something went wrong. Try again");}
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
function applyDyn(root){
  (root.querySelectorAll?root.querySelectorAll("[data-dyn]"):[]).forEach(el=>{
    el.style.cssText=el.dataset.dyn;el.removeAttribute("data-dyn");});
}
applyDyn(document);
new MutationObserver(ms=>ms.forEach(m=>m.addedNodes.forEach(n=>{
  if(n.nodeType===1){if(n.dataset&&n.dataset.dyn){n.style.cssText=n.dataset.dyn;n.removeAttribute("data-dyn");}applyDyn(n);}
}))).observe(document.body,{childList:true,subtree:true});


async function applyTryIt(){
  /* Cycle 21 (570): website caption URL mein nahi bhejti, wahi
     browser ki session storage se ata hai; purana link phir bhi
     parha jata hai aur foran address se hat jata hai */
  let saved=null;
  try{saved=JSON.parse(sessionStorage.getItem("sm-try-caption")||"null");
    sessionStorage.removeItem("sm-try-caption");}catch(e){}
  const q=new URLSearchParams(location.search);
  if(!saved&&!q.has("try-text"))return;
  const text=sliceChars(String((saved&&saved.text)||q.get("try-text")||""),70000); /* Cycle 22 (592) */
  const plat=resolvePlatform((saved&&saved.platform)||q.get("try-platform")||"");
  const media=String((saved&&saved.media)||q.get("try-media")||"").trim();
  const comment=sliceChars(String((saved&&saved.comment)||q.get("try-comment")||""),plat?Math.min(5000,LIMITS[plat]):2200); /* Cycle 22 (592) + Cycle 25 (659): had platform wali hai */
  history.replaceState(null,"",location.pathname+"#composer");
  /* Cycle 31 (791): caption khali ho lekin media/comment aya ho to
     wo gum nahi hota, composer mein lagta hai aur wajah saaf hai */
  const cleanComment=hasVisible(comment)?comment:"";
  if(!text.trim()&&!media&&!cleanComment)return; /* Cycle 31 (791) */
  const cur=document.getElementById("p-text").value;
  if(cur.trim()&&cur.trim()!==text.trim()
    &&!(await askConfirm("There is already a draft in the composer. Applying the caption from the website will replace it. Apply it?"))){
    openSection("composer");return;}
  if(plat)document.getElementById("p-platform").value=plat;
  renderAccountSelect();renderPlatformChips();
  if(window.__renderCross)window.__renderCross();
  document.getElementById("p-text").value=text;
  document.getElementById("p-comment").value=cleanComment; /* Cycle 31 (791) */
  const cleanMedia=media&&safeUrl(media).length<=500?safeUrl(media):""; /* Cycle 28 (725) */
  document.getElementById("p-media").value=cleanMedia;
  openSection("composer");updateCount();renderPreview();saveComposerDraft();
  document.getElementById("p-text").focus();
  toast(!text.trim()
    ?"Media/comment received from the website. Write a caption and schedule it"
    :media&&!cleanMedia
    ?"Caption received from the website. The media link was invalid, so it was not applied"
    :"Caption from the website added to the composer. Schedule it now"); /* Cycle 31 (791) */
}
/* Basic-missing fixes (2026-12-12): wo cheezain jo honi chahiye theen */
(function(){
  // 1) Cross-post chips: aik caption, kai platforms ki queue
  const crossSel=new Set();
  try{const dv2=JSON.parse(localStorage.getItem("sm-composer-draft-v2")||"null");
    (window.__pendingCross||(dv2&&Array.isArray(dv2.cross)?dv2.cross:[]))
      .forEach(n=>{if(LIMITS[n])crossSel.add(n);});}catch(e){}
  function renderCross(){
    const box=document.getElementById("platform-list");if(!box)return;
    const cur=document.getElementById("p-platform").value;
    crossSel.delete(cur);
    const q=(document.getElementById("platform-search")?.value||"").trim().toLowerCase();
    const rank=n=>{const i=COMMON_PLATFORMS.indexOf(n);return i<0?99:i;};
    const rows=PLATFORM_DEFS.filter(p=>!q||p.name.toLowerCase().includes(q)).sort((a,b)=>rank(a.name)-rank(b.name));
    box.innerHTML=rows.length?rows.map(p=>{
      const on=p.name===cur||crossSel.has(p.name);
      const pop=window.__rowPop===p.name;
      return `<label class="platform-row${on?" on":""}${pop?" pop":""}">
        <input type="checkbox" data-cross="${esc(p.name)}" ${on?"checked":""} aria-label="Post to ${esc(p.name)}">
        <span class="platform-row-chip" aria-hidden="true">${platChip(p.name)}</span>
        <span class="platform-row-main"><b>${esc(p.name)}</b>${p.name===cur&&accountsForPlatform(cur).length>1
          ?`<select class="row-account" aria-label="Account to post from on ${esc(p.name)}">${accountsForPlatform(cur).map(a=>`<option value="${esc(a)}"${a===(document.getElementById("p-account").value||"")?" selected":""}>${esc(a)}</option>`).join("")}</select>`
          :`<span>${esc((p.name===cur&&document.getElementById("p-account").value)||defaultAccountFor(p.name)||p.who||"")}</span>`}</span>
        ${p.name===cur?'<span class="badge review">Main</span>':""}
      </label>`;
    }).join(""):'<p class="hintline">No platform matches that search.</p>';
    window.__rowPop=null;
    box.querySelectorAll(".row-account").forEach(sel=>{
      sel.addEventListener("change",()=>{const pa=document.getElementById("p-account");pa.value=sel.value;
        pa.dispatchEvent(new Event("change"));renderAccountSelect(sel.value);
        const again=document.querySelector("#platform-list .row-account");if(again)again.focus();});});
    box.querySelectorAll("[data-cross]").forEach(c=>c.addEventListener("change",()=>{
      window.__rowPop=c.dataset.cross;window.__togglePlatformSelection(c.dataset.cross);}));
    renderPlatformChips();
  }
  window.__togglePlatformSelection=function(name){
    const cur=document.getElementById("p-platform").value;
    if(name===cur){
      if(!crossSel.size){toast("Pick at least one account to post to");renderCross();return;}
      const next=[...crossSel][0];crossSel.delete(next);pickPlatform(next);
    }else if(crossSel.has(name)){crossSel.delete(name);renderCross();}
    else{crossSel.add(name);renderCross();}
    if(window.__saveComposerDraft)window.__saveComposerDraft();
  };
  window.__renderCross=renderCross;
  window.__crossSelection=()=>[...crossSel];
  window.__setCrossSelection=arr=>{crossSel.clear();
    (Array.isArray(arr)?arr:[]).forEach(n=>{if(LIMITS[n])crossSel.add(n);});renderCross();};
  window.__clearCrossSelection=()=>{crossSel.clear();renderCross();};
  window.__crossPost=function(data){
    let made=0;const skipped=[],dup=[],skippedComment=[],full35=[]; /* Cycle 29 (741) + Cycle 35 (872) */
    crossSel.forEach(name=>{
      if(name===data.platform)return;
      const lim=LIMITS[name]||2200;
      const rawVariant=data.variants?data.variants[name]:"";const txt=(typeof rawVariant==="string"&&rawVariant.trim())?rawVariant:data.text; /* Cycle 19 (501) */
      if(charCount(txt)>lim){skipped.push(name);return;}
      if(charCount(data.comment||"")>Math.min(5000,lim)){skippedComment.push(name);return;} /* Cycle 29 (741) */
      // chuna hua account wahan bhi hai to wohi, warna us platform ka
      // yaad wala ya connected account, warna default
      const accounts=accountsForPlatform(name);
      let remembered="";try{remembered=localStorage.getItem("sm-account-"+name)||""}catch(e){}
      const connectedAcc=accounts.find(h=>isConnectedAccount(name,h));
      const account=accounts.includes(data.account)?data.account
        :(remembered&&accounts.includes(remembered)?remembered
        :(connectedAcc||defaultAccountFor(name)));
      /* Cycle 30 (756): duplicate sirf usi account par hai */
      if(posts.some(x=>x.text===txt&&x.platform===name&&x.date===data.date&&sameAccount(x.account,account))){dup.push(name);return;}
      if(posts.length>=5000){full35.push(name);return;} /* Cycle 35 (872) */
      posts.push(Object.assign(clonePost(data),{id:uid(),order:nextOrder(),platform:name,
        account:account,text:txt,server_id:null,workspace_id:null,workspace_name:""}));
      made++;
    });
    crossSel.clear();renderCross();
    const parts=[];
    if(made)parts.push("Also added to "+made+" more platform"+(made===1?"":"s"));
    if(skipped.length)parts.push("Not added to "+skipped.join(", ")+": caption over the character limit");
    if(skippedComment.length)parts.push("Not added to "+skippedComment.join(", ")+": first comment over the character limit"); /* Cycle 29 (741) */
    if(dup.length)parts.push("Already on "+dup.join(", ")+", so no duplicate was created");
    if(full35.length)parts.push("Not added to "+full35.join(", ")+": queue is at the 5,000 limit"); /* Cycle 35 (872) */
    return parts.join(". ");
  };
  // 2) Account edit/add: handles hardcode thay, naya user apna likh hi nahi sakta tha
  /* Cycle 29 (742): handle link, sirf @, ya ?/# wala nahi hota */
  const validHandle29=h=>{const s=String(h||"").trim();
    return !!s&&charCount(s)<=120&&!hasBadChars(s)&&!!normHandle(s)&&!invisibleHandle(s) /* Cycle 31 (775) */
      &&!/^(https?:|www\.)/i.test(s)&&!badHandleShape(s);}; /* Cycle 35 (868) + Cycle 37 (896/901) */
  const overrides=store.get("sm-account-overrides",{});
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
  try{const savedList=store.get("sm-accounts-list",null);
    if(Array.isArray(savedList)&&savedList.length<=100){
      const seenAcc=new Set(); /* Cycle 29 (742) */
      const cleanList=savedList.filter(c=>c&&typeof c.name==="string"&&typeof c.user==="string"
        &&c.name.length<=120&&validHandle29(c.user)&&!hasBadChars(c.name)&&hasVisible(c.name)&&resolvePlatform(basePlatform(c.name))) /* Cycle 31 (775) */
        .map(c=>({name:c.name,user:c.user.trim(),url:safeUrl(c.url)||"",
          color:/^#[0-9a-f]{6}$/i.test(c.color||"")?c.color:"#888"}))
        .filter(c=>{const k=basePlatform(c.name)+"|"+normHandle(c.user);
          if(seenAcc.has(k))return false;seenAcc.add(k);return true;});
      if(cleanList.length||!savedList.length)PLATFORMS.splice(0,PLATFORMS.length,...cleanList); /* a damaged list never removes the accounts, an emptied one does */
    }}catch(e){}
  const persistAccounts=()=>store.set("sm-accounts-list",
    PLATFORMS.map(p=>({name:p.name,user:p.user,url:p.url||"",color:p.color||"#888"})));
  /* Saves the name, handle and note of one account. Returns what is wrong, or nothing when it is saved. */
  window.__saveAccount=(i,nameIn,userIn,noteIn)=>{
    const p=PLATFORMS[i];if(!p)return "This account is no longer in the list.";
    const platName=basePlatform(p.name),name=String(nameIn||"").trim(),user=String(userIn||"").trim(),note=String(noteIn||"").trim();
    if(!user)return "Enter the handle, for example @brand.";
    if(name&&!hasVisible(name))return "Enter a name with visible text.";
    if(charCount(name)>80||charCount(user)>120)return "Keep the name within 80 characters and the handle within 120.";
    if(hasBadChars(name)||hasBadChars(note)||!validHandle29(user))return "Enter only the username as the handle, not a full link or just @.";
    if(charCount(note)>500)return "Keep the note within 500 characters.";
    if(PLATFORMS.some((x,j)=>j!==i&&basePlatform(x.name)===platName&&normHandle(x.user)===normHandle(user))
      ||connections.some(c=>c.platform===platName&&normHandle(c.handle)===normHandle(user)&&normHandle(c.handle)!==normHandle(p.user)))return "This account is already in the list.";
    const prev={name:p.name,user:p.user,url:p.url},oldKey=connKey(platName,p.user),newKey=connKey(platName,user),was=!!connected[oldKey],oldNote=notes[i];
    const back=renameAccountUses(platName,p.user,user);if(!back)return "This could not be saved. The previous details are back.";
    /* The platform stays in front of the name, because connecting and publishing read it from there. */
    p.name=!name||name===platName?platName:name.startsWith(platName+" — ")?name:platName+" — "+name;p.user=user;
    if(normHandle(prev.user)!==normHandle(user)||!prev.url)p.url=profileUrl({name:p.name,user,url:""})||"";
    if(was&&oldKey!==newKey){delete connected[oldKey];connected[newKey]=true;}
    if(note)notes[i]=note;else delete notes[i];
    if(!persistAccounts()||!store.set("sm-connected",connected)||!store.set("sm-notes",notes)){
      back();Object.assign(p,prev);if(was&&oldKey!==newKey){delete connected[newKey];connected[oldKey]=true;}if(oldNote)notes[i]=oldNote;else delete notes[i];
      persistAccounts();store.set("sm-connected",connected);store.set("sm-notes",notes);renderAccounts();
      return "This could not be saved. The previous details are back.";}
    overrides[i]={name:p.name,user:p.user};store.set("sm-account-overrides",overrides);
    renderAccounts();renderConnect();refreshAccountDropdowns();return "";
  };
  document.addEventListener("click",async e=>{
    const db=e.target.closest("[data-delete-account]");
    if(db){const i=+db.dataset.deleteAccount,p=PLATFORMS[i];if(!p)return;
      if(connFor(basePlatform(p.name),p.user)?.status==="connected"&&!(await askConfirm(p.name+" is still connected on the server. Removing it here only takes it off this list. Remove it?",{okLabel:"Remove"})))return;
      const oldNotes=notes,oldConnected=Object.assign({},connected);
      const removed=PLATFORMS.splice(i,1)[0];
      const newNotes={};Object.entries(notes).forEach(([k,v])=>{const idx=/^\d+$/.test(k)?+k:NaN; /* Cycle 35 (869): ghair-number note key delete par nahi urti */
        if(!Number.isInteger(idx))newNotes[k]=v;else if(idx<i)newNotes[idx]=v;else if(idx>i)newNotes[idx-1]=v;});
      notes=newNotes;
      delete connected[connKey(basePlatform(removed.name),removed.user)];
      if(!persistAccounts()||!store.set("sm-notes",notes)||!store.set("sm-connected",connected)){
        PLATFORMS.splice(i,0,removed);notes=oldNotes;connected=oldConnected;
        persistAccounts();store.set("sm-notes",notes);store.set("sm-connected",connected);
        renderAccounts();renderConnect();refreshAccountDropdowns();
        return toast("Account deletion could not be saved. Nothing changed");}
      const paint=()=>{renderAccounts();renderConnect();refreshAccountDropdowns();renderNavCounts();};paint();
      const key=connKey(basePlatform(removed.name),removed.user);
      toast(removed.name+" removed",()=>{const at=Math.min(i,PLATFORMS.length),back={};PLATFORMS.splice(at,0,removed);
        Object.entries(notes).forEach(([k,v])=>{back[/^\d+$/.test(k)&&+k>=at?+k+1:k]=v;});if(oldNotes[i])back[at]=oldNotes[i];notes=back;
        if(key in oldConnected)connected[key]=oldConnected[key];
        persistAccounts();store.set("sm-notes",notes);store.set("sm-connected",connected);paint();openAccountRow(at);});return;}
    const eb=e.target.closest("[data-edit-account]");
    if(eb){showAccPop({mode:"edit",i:+eb.dataset.editAccount,platform:"",q:""});return;}
    if(e.target.id==="add-account-btn"){
      const box=document.getElementById("acc-add");
      if(box){box.open=true;box.scrollIntoView({block:"nearest"});document.getElementById("acc-add-handles").focus();}
      return;}
    if(e.target.id==="acc-add-submit"){
      /* One platform, any number of handles (one per line). Each handle is checked like a single add. */
      const resolved=resolvePlatform(document.getElementById("acc-add-platform").value);
      if(!resolved)return toast("Choose a platform");
      const handles=[...new Set(document.getElementById("acc-add-handles").value.split(/[\n,]+/).map(x=>x.trim()).filter(Boolean))];
      if(!handles.length)return toast("Enter at least one handle");
      if(handles.length>20)return toast("Add up to 20 accounts at a time");
      const def=PLATFORM_DEFS.find(d=>d.name===resolved);
      const added=[],skipped=[];
      for(const user of handles){
        if(charCount(user)>120||!validHandle29(user)){skipped.push(user);continue;}
        if(PLATFORMS.length>=100){skipped.push(user);continue;}
        if(PLATFORMS.some(p=>basePlatform(p.name)===resolved&&normHandle(p.user)===normHandle(user))
          ||connections.some(c=>c.platform===resolved&&normHandle(c.handle)===normHandle(user))){skipped.push(user);continue;}
        const acc={name:resolved+" — "+user.replace(/^@+/,""),user,url:"",color:def?def.color:"#888"};
        acc.url=profileUrl(acc)||"";PLATFORMS.push(acc);added.push(acc);}
      if(added.length&&!persistAccounts()){PLATFORMS.splice(PLATFORMS.length-added.length,added.length);
        renderAccounts();renderConnect();refreshAccountDropdowns();
        return toast("Accounts could not be saved and were not added");}
      if(added.length){const savedCustom=Array.isArray(customAccounts)?customAccounts:[];
        added.forEach(a=>savedCustom.push(a));store.set("sm-custom-accounts",savedCustom);
        document.getElementById("acc-add-handles").value="";
        renderAccounts();renderConnect();refreshAccountDropdowns();
        if(!document.getElementById("acc-pop")?.open){closeAccAdd();openAccountRow(PLATFORMS.length-1);}}
      toast(added.length?plural(added.length,"account","accounts")+" added to "+resolved+(skipped.length?". Skipped "+skipped.length+": "+skipped.slice(0,3).join(", ")+(skipped.length>3?"...":"")+" (not a valid handle, or already listed)":"")+". Open one to mark it as used or connect it"
        :"Nothing added. Each handle was invalid or already listed.");
      return;}
    if(e.target.id==="nav-settings"){goSettings();return;}
    if(e.target.id==="nav-inbox"){goInbox();return;}
    if(e.target.id==="reset-data-btn"){
      const many=!!window.OmniWorkspaces?.several(),wsName=many?window.OmniWorkspaces.current().name:"";
      const typed=await askPrompt((many?"This removes everything in the workspace \""+wsName+"\": posts, messages, contacts, analytics, files and settings. Your other workspaces stay as they are.":"This removes everything OmniSocial saved in this browser: posts, messages, contacts, analytics, files and settings.")+" It cannot be undone, so export a backup first. Type DELETE to go on.");
      if(typed===null)return;
      if(typed.trim().toUpperCase()!=="DELETE")return toast("Nothing was cleared. Type DELETE to confirm.");
      (window.OmniWorkspaces?.ownKeys()||Object.keys(localStorage)).filter(k=>/^(sm|wt)-/.test(k)).forEach(k=>localStorage.removeItem(k)); /* wt- are v108 names */
      try{localStorage.setItem("sm-demo-off","1")}catch(err){} /* or the sample workspace would fill the empty app again */
      await clearSavedFiles();
      /* the file storage is one for the whole browser, so it goes only when no other workspace can need it */
      if(!many)try{for(const db of await indexedDB.databases())if(/omni/i.test(db.name||""))indexedDB.deleteDatabase(db.name);}catch(err){}
      toast("Data cleared. Reloading the page");setTimeout(()=>location.reload(),700);return;}

    if(["ws-rename-btn","ws-leave-btn","ws-delete-btn","delete-account-btn"].includes(e.target.id)){
      if(!backend.token)return toast("Log in to the backend first. This action happens on the server");
      try{
        if(e.target.id==="delete-account-btn"){
          const pass=await askPrompt("Enter your password to delete your account","","password"); /* Cycle 16 (432) */if(pass===null)return;
          if(!(await askConfirm("Your backend account and server data will be permanently deleted. Are you sure?")))return;
          await beFetch("/api/auth/me",{method:"DELETE",body:JSON.stringify({password:pass})});
          backendLogout();toast("Account deleted");return;
        }
        if(!workspaceId)return toast("Choose an online team first");
        if(e.target.id==="ws-rename-btn"){
          const curWs=workspaces.find(w=>w.id===workspaceId);
          const name=await askPrompt("New team name",curWs?curWs.name:"");if(name===null||!name.trim())return; /* Cycle 15 (423) */
          await beFetch("/api/workspaces/"+workspaceId,{method:"PUT",body:JSON.stringify({name:name.trim()})});
          toast("Name updated");
        }else if(e.target.id==="ws-leave-btn"){
          if(!(await askConfirm("Leave this team? You will not be able to return without a new invite.")))return;
          await beFetch("/api/workspaces/"+workspaceId+"/leave",{method:"POST",body:"{}"});
          toast("You left the team");
        }else{
          if(!(await askConfirm("The online team will be deleted, its members will lose access, and the accounts connected to it will be disconnected. Posts will become personal, ready posts will become drafts, and share links will stop working. Are you sure?")))return; /* Cycle 15 (400/423) */
          await beFetch("/api/workspaces/"+workspaceId,{method:"DELETE"});
          toast("Online team deleted");
        }
        workspaceId=null;await loadTeam();
      }catch(err){toast(err.message);}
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
      if(!v.length)return toast("Enter times like this: 09:00, 13:00, 19:00");
      if(!store.set("sm-queue-slots",v))return;
      renderSlotHint();
      toast("Queue times saved"+(badParts.length?". These times were invalid and were not saved: "+badParts.slice(0,5).join(", "):"")
        +(parts.filter(x=>normTime(x)).length>24?". Only the first 24 times were saved":""));return;}
    if(e.target.id==="queue-slot-btn"){
      const slotTz=(document.getElementById("p-tz")||{}).value||"Asia/Karachi";
      const slotPlat=document.getElementById("p-platform").value;
      const slotAccount=(document.getElementById("p-account")||{}).value||"";
      const now=new Date(),today=todayInTz(slotTz); /* Cycle 21 (569): kal bhi isi timezone se */
      const nowTime=Object.fromEntries(new Intl.DateTimeFormat("en-CA",{timeZone:slotTz,hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).formatToParts(now).map(x=>[x.type,x.value]));
      /* Cycle 23 (624): waqt sirf isi platform/account/timezone ki
         anay wali post se bhara mana jata hai. Saaray waqt bharay
         hon to aglay dinon mein khali waqt milta hai, bhara hua
         waqt chup chaap nahi lagta. */
      const normH=h=>String(h||"").trim().replace(/^@+/,"").normalize("NFC").toLowerCase(); /* Cycle 27 (705) */
      let date="",time="";
      for(let dayOff=0;dayOff<=14&&!time;dayOff++){
        const ds=addDaysISO(today,dayOff);if(!ds)continue; /* Cycle 33 (832) */
        const taken=new Set(posts.filter(p=>p.date===ds&&p.time&&p.status!=="posted"
          &&p.platform===slotPlat&&normH(p.account)===normH(slotAccount)
          &&(p.timezone||"Asia/Karachi")===slotTz).map(p=>p.time));
        time=slotsFor(ds).find(t=>!taken.has(t)&&(dayOff>0||t>(nowTime.hour+":"+nowTime.minute)))||"";
        if(time)date=ds;
      }
      if(!time)return toast([0,1,2,3,4,5,6].some(n=>slotsFor(addDaysISO(today,n)).length)?"Every queue time that day already has a post, and so do the next two weeks. Add another time in Settings, Queue times, or set the date and time yourself":"Your queue has no times. Add one in Settings, Queue times, or set the date and time yourself");
      document.getElementById("p-date").value=date;document.getElementById("p-time").value=time;
      if(document.getElementById("p-status").value==="draft")document.getElementById("p-status").value="ready";
      renderPreview();saveComposerDraft();toast("Queue time set: "+date+" "+clockText(time));return;}
  });
  function renderSlotHint(){
    const slots=cleanSlots29(store.get("sm-queue-slots",null)); /* Cycle 29 (743) */
    const inp=document.getElementById("slot-times");if(inp&&!inp.value)inp.value=slots.join(", ");
    const hint=document.getElementById("slot-hint");if(hint)hint.innerHTML="Queue times: "+(appPrefs().queue?.byDay?"different for each weekday":esc(slots.map(clockText).join(", ")))
      +'. <button type="button" class="plain" data-act="openSection" data-ev="click" data-args=\'["settings/queue"]\'>Change</button>';
  }
  window.__renderSlotHint=renderSlotHint;
  const tz=document.getElementById("p-tz");
  if(tz){let draftTz="";try{const dv2=JSON.parse(localStorage.getItem("sm-composer-draft-v2")||"null");
      if(dv2&&dv2.tz)draftTz=dv2.tz;}catch(e){}
    tz.value=draftTz||store.get("sm-tz","Asia/Karachi");
    tz.addEventListener("change",()=>{store.set("sm-tz",tz.value);paintTzHint();});
    paintTzHint();}
  const platSel=document.getElementById("p-platform");
  if(platSel)platSel.addEventListener("change",renderCross);
  renderCross();renderSlotHint();renderAccounts();
  if(window.__pendingDraft){const edit=window.__pendingDraft.editing;applyComposerDraft(window.__pendingDraft);window.__pendingDraft=null;
    if(edit)document.addEventListener("DOMContentLoaded",()=>resumeEdit(edit));} /* after the photo and Comment to DM parts are loaded */
  const oDate=document.getElementById("o-date");
  if(oDate&&!oDate.value)oDate.value=karachiDate(); /* Cycle 21 (562) */
  applyTryIt();
})();

/* Deep-fix 2026-12-19: platform select icons, library tabs, slot time
   inputs, file picker label. Rang ka matlab fix hai: lime growth,
   coral attention, cyan info, pink AI, violet brand. */
function paintPlatSelect(selId,icoId){
  const sel=document.getElementById(selId),ico=document.getElementById(icoId);
  if(!sel||!ico)return;
  ico.innerHTML=platChip(sel.value||"Instagram");
}
function paintSlotTimes(){
  const raw=store.get("sm-queue-slots",null);
  const slots=cleanSlots29(raw);
  const inputs=[...document.querySelectorAll(".slot-time")];
  inputs.forEach((el,i)=>{el.value=slots[i]||"";});
  const hidden=document.getElementById("slot-times");
  if(hidden)hidden.value=slots.join(", ");
}
(function deepFixWire(){
  const comp=document.getElementById("comp-platform");
  if(comp&&!comp.options.length)comp.innerHTML=PLATFORM_DEFS.map(d=>`<option>${esc(d.name)}</option>`).join("");
  [["in-platform","in-platform-ico"],["a-platform","a-platform-ico"],["comp-platform","comp-platform-ico"],["acc-add-platform","acc-add-platform-ico"]]
    .forEach(([a,b])=>{const el=document.getElementById(a);if(el){paintPlatSelect(a,b);
      el.addEventListener("change",()=>paintPlatSelect(a,b));}});
  const wa=document.getElementById("wa-title-ico");
  if(wa)wa.innerHTML=platChip("WhatsApp Business");
  document.querySelectorAll("[data-libtab]").forEach(btn=>btn.addEventListener("click",()=>showLibTab(btn.dataset.libtab)));
  wireBioDrag();renderLibrary();
  /* "Edit bio links in Library" on the Sites page lands on the right tab, whichever one was open before. */
  document.addEventListener("click",e=>{if(e.target.closest?.("#site-open-bio-lib"))libTab="bio";},true);
  paintSlotTimes();
  document.addEventListener("click",e=>{
    if(e.target&&e.target.id==="slot-save"){
      const vals=[...document.querySelectorAll(".slot-time")].map(el=>el.value).filter(Boolean);
      const hidden=document.getElementById("slot-times");
      if(hidden&&vals.length)hidden.value=vals.join(", ");
    }
  },true);
})();

/* Motion module. The page fade, lists, menus and tabs live in motion.js and motion.css.
   Settings can switch movement off with data-motion="reduce" on the html element. */
function MOTION_RM(){return document.documentElement.dataset.motion==="reduce"||matchMedia("(prefers-reduced-motion: reduce)").matches;}
if(window.gsap)document.body.classList.add("gsap-on");
let todayBarsGrown=false;
function animateSection(sec){
  if(!sec)return;
  window.OmniMotion?.page(sec);
  /* The small chart on Today grows once, the first time it is seen */
  if(todayBarsGrown||sec.id!=="s-dashboard"||!window.gsap||MOTION_RM())return;
  const bars=[...sec.querySelectorAll(".chart .col i")].slice(0,24);
  if(!bars.length)return;
  todayBarsGrown=true;
  gsap.fromTo(bars,{scaleY:.12},{scaleY:1,duration:.4,ease:"power3.out",stagger:.02,overwrite:"auto",clearProps:"transform"});
}
/* The marker behind the chosen tab (Library, Notifications). It takes its new size at once and then glides
   from the old place with a transform, so nothing around it is laid out again. */
function initTabIndicator(containerSel,btnSel){
  const box=document.querySelector(containerSel);if(!box)return;
  const ind=document.createElement("span");ind.className="tab-ind";ind.setAttribute("aria-hidden","true");
  box.prepend(ind);
  let at=null,glide=null;
  const move=(animate)=>{
    const active=box.querySelector(btnSel+'[aria-pressed="true"]');
    if(!active||!active.offsetWidth)return;
    const to={x:active.offsetLeft,y:active.offsetTop,w:active.offsetWidth,h:active.offsetHeight},from=at;
    if(from&&["x","y","w","h"].every(k=>from[k]===to[k]))return;
    at=to;glide?.cancel();glide=null;
    for(const [k,v] of [["left",to.x],["top",to.y],["width",to.w],["height",to.h]])ind.style.setProperty(k,v+"px");
    ind.style.setProperty("opacity","1");
    if(animate&&from&&!MOTION_RM()&&!document.hidden)glide=ind.animate(
      [{transform:`translate(${from.x-to.x}px,${from.y-to.y}px) scale(${from.w/to.w},${from.h/to.h})`},{transform:"none"}],
      {duration:200,easing:"cubic-bezier(.22,1,.36,1)"});
  };
  box.addEventListener("click",e=>{if(e.target.closest(btnSel))requestAnimationFrame(()=>move(true));});
  if(window.ResizeObserver)new ResizeObserver(()=>move(false)).observe(box);
  addEventListener("resize",()=>move(false));
  requestAnimationFrame(()=>move(false));
  return move;
}
window.moveLibInd=initTabIndicator(".libtabs","[data-libtab]");
window.moveNotifInd=initTabIndicator(".notif-tabs","[data-notif-tab]");
/* Pehli load par jo section khula hai us ka entrance */
requestAnimationFrame(()=>animateSection(document.querySelector(".section.active")));
