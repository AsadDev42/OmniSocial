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
const WEEK=[["Monday","Tutorial reel"],["Tuesday","LinkedIn post plus a design post"],["Wednesday","Before/after reel"],
 ["Thursday","Client result or testimonial"],["Friday","AI video experiment"],["Saturday","Behind the scenes"],["Sunday","Weekly recap and next-week teaser"]];
const PROMPTS=[
 ["Write a caption","Write 3 caption options for this reel. First line states the result, body stays under 80 words, one call to action, 5 hashtags. Do not invent numbers."],
 ["Content ideas","Give me 7 reel ideas for a video editor this week, with a hook for each."],
 ["LinkedIn post","Write a LinkedIn post about my experience: simple English, short lines, a question at the end."],
 ["Outreach DM","Write a short English DM for this brand: start with Hello, name one real problem, soft close, no double dashes."]];
const _debTimers={};function debouncedRender(fn){clearTimeout(_debTimers[fn]);_debTimers[fn]=setTimeout(()=>window[fn]&&window[fn](),180);}
const store={get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){toast("Could not save. Browser storage is full. Export a backup from Settings and clear old data.");return false}}};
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
const OUT_LABEL={sent:"DM sent",followup:"Follow-up 1",followup2:"Follow-up 2",replied:"Reply received",closed:"Closed"};
const OUT_ORDER=["sent","followup","followup2","replied","closed"];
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
const isDue=o=>{
  const sent=(o.statusDates&&o.statusDates.sent)||o.date;
  const fu=(o.statusDates&&o.statusDates.followup)||o.statusDate||o.date;
  return (o.status==="sent"&&daysSince(sent)>=3)||(o.status==="followup"&&daysSince(fu)>=4);
};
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
const avaChip=name=>{const t=String(name||"?").replace(/^@/,"").trim();const ini=(t.split(/[\s._-]+/).filter(Boolean).slice(0,2).map(w=>w[0]).join("")||"?").toUpperCase();return `<span class="sup sup-ava" aria-hidden="true">${esc(ini)}</span>`;};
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
function sanitizePosts(v){const rows=dedupeIds(_arr(v).slice(0,50000) /* Cycle 34 (842): pehle valid 5,000, kharab rows asal ko nahi kaat-tin */.filter(x=>x&&typeof x==="object"&&resolvePlatform(x.platform)&&hasVisible(_str(x.text,70000))) /* Cycle 30 (753) */.map(x=>({id:numId(x.id),platform:resolvePlatform(x.platform), /* Cycle 19 (520): anjaan platform Instagram nahi banta, khali post nahi rehti */text:_str(x.text,70000),comment:hasVisible(_str(x.comment,5000))?_str(x.comment,5000):"" /* Cycle 31 (773) */,media:dataMediaOk(x.media)?x.media.trim():(safeUrl(x.media).length<=500?safeUrl(x.media):"") /* Cycle 22 (573): 500 se lamba link sync gira deta tha */,date:normDate39(x.date) /* Cycle 15 (405) + Cycle 39 (937) */,time:normTime(x.time),status:normEnum38(x.status,Object.keys(STATUS_LABEL),"draft") /* Cycle 38 (922/931) */ /* Cycle 25 (654) */,recycle:normRecycle39(x.recycle) /* Cycle 39 (945) */,assignee:_str(x.assignee,40).replace(/[^A-Za-z0-9_-]/g,""),order:Number.isFinite(_num(x.order??x.sort_order))?Math.min(100000000,Math.max(0,Math.round(_num(x.order??x.sort_order)))):0 /* Cycle 23 (613) */,account:(linkLikeAccount(_str(x.account,120))||badHandleShape(_str(x.account,120))||/^@+$/.test(normHandle40(_str(x.account,120)) /* Cycle 40 (957) */)||invisibleHandle(_str(x.account,120)))?"":normHandle40(_str(x.account,120)) /* Cycle 40 (957) */ /* Cycle 32 (808) */ /* Cycle 25 (667) + Cycle 26 (672) + Cycle 31 (773) */, /* Cycle 19 (520) */workspace_id:serverId(x.workspace_id)||null,workspace_name:_str(x.workspace_name,120).trim() /* Cycle 32 (808) */,server_id:serverId(x.server_id)||null,post_type:normEnum38(x.post_type,["post","reel","story","carousel","video","text"],"post"),timezone:normTz38(x.timezone) /* Cycle 38 (920/931) */, /* Cycle 15 (399) */result_reach:Math.min(1000000000000,Math.max(0,Math.floor(_num(x.result_reach)||0))),result_saves:Math.min(1000000000000,Math.max(0,Math.floor(_num(x.result_saves)||0))),result_clicks:Math.min(1000000000000,Math.max(0,Math.floor(_num(x.result_clicks)||0))),history:(()=>{let h=x.history;if(typeof h==="string"){try{h=JSON.parse(h)}catch(e){h=[]}}return Array.isArray(h)?h.slice(-30).map(e=>e&&typeof e==="object"?{...e,at:normDate39(e.at)}:e).filter(e=>e&&validDate(e.at)&&e.at<=karachiDate() /* Cycle 39 (937) */&&hasVisible(_str(e.what,120))&&typeof e.what==="string"&&e.what.length<=1920).map(e=>({at:e.at,what:_str(e.what,120)})) /* Cycle 33 (821) */:[] /* Cycle 25 (668) + Cycle 30 (763) */})(),variants:(()=>{let v=x.variants;if(typeof v==="string"){try{v=JSON.parse(v)}catch(e){v={}}}return (v&&typeof v==="object"&&!Array.isArray(v))?Object.fromEntries(Object.entries(v).map(([k,val])=>[resolvePlatform(k),val]).filter(([k],i,arr)=>k&&Object.hasOwn(LIMITS,k)&&arr.findIndex(x=>x[0]===k)===i) /* Cycle 25 (654) + Cycle 39 (953): ig wali variant key bhi asal platform hai, pehli jeet-ti hai */.slice(0,19).map(([k,val])=>[k,(typeof val==="string"&&val.length<=LIMITS[k]*16&&hasVisible(_clean(val)))?sliceChars(_clean(val),LIMITS[k]):""]) /* Cycle 33 (821) */ /* Cycle 31 (773): na-dikhne wali variant saaf */ /* Cycle 27 (703): variant mein control/bidi nahi rehta, warna sync girta tha */ /* Cycle 18 (480) */) /* Cycle 15 (404): Facebook wali lambi variant 3000 par nahi kat-ti */:{}})() /* Cycle 12 (340): string wali history/variants bhi utni hi saaf hoti hai jitni object wali */})));
  /* Cycle 13 (369): wahi server_id do posts par ho to doosri ka
     server link toot jata hai, warna share/edit ghalat post par jata tha */
  const seenServer=new Set();rows.forEach(x=>{if(x.server_id){if(seenServer.has(x.server_id))x.server_id=null;else seenServer.add(x.server_id);}});
  /* Cycle 27 (692): mustaqbil ki date/time wali posted post import
     par draft rehti hai, warna sync server par girta tha aur
     post waqt se pehle posted dikhti thi. */
  rows.forEach(x=>{if(x.status==="posted"&&x.date&&(x.date>todayInTz(x.timezone)||postDueMs(x)>Date.now()))x.status="draft";});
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
    const cap=(n,max)=>Math.min(max,Math.max(0,Math.floor(_num(n)||0))); /* Cycle 23 (613) */
    const row={date:normDate39(x.date),platform:resolvePlatform(x.platform) /* Cycle 39 (937) */,account:(linkLikeAccount(_str(x.account,120))||badHandleShape(_str(x.account,120))||/^@+$/.test(normHandle40(_str(x.account,120)) /* Cycle 40 (957) */)||invisibleHandle(_str(x.account,120)))?"":normHandle40(_str(x.account,120)) /* Cycle 40 (957) */ /* Cycle 32 (808) */ /* Cycle 25 (667) + Cycle 26 (672) + Cycle 31 (773) */, /* Cycle 19 (520) */followers:cap(x.followers,1000000000000),reach:cap(x.reach,1000000000000),engagement:cap(x.engagement,1000000000000),posts_count:cap(x.posts_count??x.posts,1000000000),source:normEnum38(x.source,["manual","mcp","bulkpublish","upload-post","postfast","api"],"manual") /* Cycle 38 (931) + Cycle 39 (939) */};
    byKey.set(row.platform+"|"+row.date+"|"+row.account.trim().replace(/^@+/,"") /* Cycle 32 (808) */.normalize("NFC").toLowerCase(),row); /* Cycle 25 (663) */}); /* Cycle 14 (380) */
  return [...byKey.values()].slice(0,5000); /* Cycle 34 (842) */}
const INBOX_LABEL={new:"Unread",read:"Seen",replied:"Replied",closed:"Done"};
function sanitizeInbox(v){return dedupeIds(_arr(v).slice(0,50000) /* Cycle 34 (842) */.filter(x=>x&&typeof x==="object"&&hasVisible(_str(x.message,5000))) /* Cycle 30 (753) */.map(x=>({id:numId(x.id),platform:resolvePlatform(x.platform)||"",account:(linkLikeAccount(_str(x.account,120))||badHandleShape(_str(x.account,120))||/^@+$/.test(normHandle40(_str(x.account,120)) /* Cycle 40 (957) */)||invisibleHandle(_str(x.account,120)))?"":normHandle40(_str(x.account,120)) /* Cycle 40 (957) */ /* Cycle 32 (808) */ /* Cycle 25 (667) + Cycle 26 (672) + Cycle 31 (773) */,sender: /* Cycle 19 (520) + Cycle 26 (687) + Cycle 27 (706): link ya sirf @ wala sender naam nahi hai */(linkLikeAccount(_str(x.sender,120))||/^@+$/.test(_str(x.sender,120).trim())||invisibleHandle(_str(x.sender,120))||(_str(x.sender,120).trim().startsWith("@")&&badHandleShape(_str(x.sender,120))))?"":_str(x.sender,120).trim() /* Cycle 32 (808) */ /* Cycle 31 (773) */,message:_str(x.message,5000),reply:_str(x.reply,5000),status:normEnum38(x.status,Object.keys(INBOX_LABEL),"new") /* Cycle 38 (931) */ /* Cycle 25 (654) */,kind:x.kind==="comment"?"comment":"dm",post:_str(x.post,120).trim(),reaction:_str(x.reaction,20).trim(),received_at:normDate39(x.received_at)&&normDate39(x.received_at)<=karachiDate()?normDate39(x.received_at):karachiDate() /* Cycle 39 (937) */ /* Cycle 21 (562) */ /* Cycle 18 (489/494) */})).slice(0,5000)); /* Cycle 34 (842) */}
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
  if(platform==="Instagram")return "@pixel_2tech";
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
  variants:p.variants&&typeof p.variants==="object"?Object.assign({},p.variants):{}});
const addHistory=(p,what)=>{if(!Array.isArray(p.history))p.history=[];p.history.push({at:karachiDate(),what:what});p.history=p.history.slice(-30);}; /* Cycle 23 (614) */
const nextOrder=()=>Math.min(100000000,posts.reduce((m,x)=>Math.max(m,+x.order||0),-1)+1); /* Cycle 36 (881): order had se aagay ja kar sync nahi girata */
function snapshotAll(){return JSON.parse(JSON.stringify({posts:posts,outreach:outreach,stats:stats,bio:bio,notes:notes,connected:connected,customItems:customItems,mediaLinks:mediaLinks,inbox:inbox}));}
function restoreAll(snap){posts=snap.posts;outreach=snap.outreach;stats=snap.stats;bio=snap.bio;notes=snap.notes;connected=snap.connected;if(snap.customItems)customItems=snap.customItems;if(snap.mediaLinks)mediaLinks=snap.mediaLinks;if(snap.inbox)inbox=snap.inbox;}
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
  if(key){const el=document.querySelector('[data-fkey="'+key+'"]');if(el)el.focus({preventScroll:true});}}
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
function toast(msg,undoFn){
  const el=document.getElementById("toast");
  el.textContent=msg;el.classList.add("show");el.classList.toggle("action",!!undoFn);
  if(undoFn){const b=document.createElement("button");b.type="button";b.textContent="Undo";
    b.onclick=()=>{undoFn();el.classList.remove("show","action")};el.appendChild(b);}
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove("show","action"),undoFn?15000:2200);
}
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
    okBtn.textContent=(opts&&opts.okLabel)||"OK";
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
  const prev=el.textContent;el.textContent=txt;
  el.classList.toggle("alert",/\b(new|due|ready|overdue|unread)\b/i.test(txt)); /* attention counts show a dot, the rest only on hover */
  /* A count that really changed gives one small bump, so a queued post or a new reply is felt */
  if(prev&&txt&&prev!==txt&&!matchMedia("(prefers-reduced-motion: reduce)").matches){
    el.classList.remove("bump");void el.offsetWidth;el.classList.add("bump");
    setTimeout(()=>el.classList.remove("bump"),700);}}
function renderNavCounts(){
  const freshInbox=inbox.filter(x=>x.status==="new").length;
  const ready=posts.filter(p=>p.status==="ready").length;
  setCount("nav-queue",(posts.length?plural(posts.length,"post","posts")+(ready?", "+ready+" ready":""):"")
    +(typeof shareNewsCount!=="undefined"&&shareNewsCount?", "+plural(shareNewsCount,"new client reply","new client replies"):""));
  const due=dueCount();
  setCount("nav-outreach",due?due+" due":(outreach.length?plural(outreach.length,"brand","brands"):""));
  const freshCm=inbox.filter(x=>x.status==="new"&&x.kind==="comment").length,freshDm=freshInbox-freshCm;
  setCount("nav-inbox-count",freshDm?freshDm+" new":"");
  setCount("nav-comments-count",freshCm?freshCm+" new":"");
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
[["whatsapp","contacts","Contacts","user-check"],["competitors","campaigns","Campaigns & AI","megaphone"],["campaigns","sites","Sites & Funnels","globe"]].forEach(([after,id,label,icon])=>{
  const ref=document.querySelector('#nav button[data-s="'+after+'"]');if(!ref||document.getElementById("nav-"+id))return;
  ref.insertAdjacentHTML("afterend",'<button type="button" data-s="'+id+'" title="'+label.replace("&","&amp;")+'"><svg class="navicon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><use href="vendor/design/lucide-nav.svg#'+icon+'"/></svg>'+label.replace("&","&amp;")+'<span class="count" id="nav-'+id+'"></span></button>');
});
let currentSection="dashboard"; /* name of the open section; yt-comments.js, composer-media.js and others read it */
document.getElementById("nav").addEventListener("click",e=>{
  const b=e.target.closest("button");if(!b)return;
  if(!b.dataset.s)return; /* Inbox/Settings jump entries: document handler opens the real section */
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
    accounts:renderAccounts,analytics:renderStats,competitors:renderCompetitors,whatsapp:renderWhatsapp,contacts:()=>window.OmniContacts?.render(),comments:()=>{paintCommentsSignIn();renderInbox();},campaigns:()=>window.OmniCampaigns?.render(),sites:()=>window.OmniSites?.render(),inbox:renderInbox,settings:()=>{renderBackupNote();paintSlotTimes();paintSettingsExtras();},library:()=>{renderBio();renderLibrary();renderMediaLinks();renderCustomItems();}}[b.dataset.s]||(()=>{}))();
  if(b.dataset.s==="whatsapp"){
    if(cleanWaUrl(store.get("sm-whatsapp-url","")))checkWhatsApp();
    else paintWaStatus("Status not checked. Save a companion URL or choose Check again to test "+WA_DEFAULT_URL+".",null,"unchecked");
    window.OmniWhatsAppInbox?.enter();
  }else window.OmniWhatsAppInbox?.leave();
  if(b.dataset.s==="connect")loadConnections();
  if(b.dataset.s==="team")loadTeam();
  if(b.dataset.s==="queue"){loadPublishQueue();loadShareLinks();}
  if(b.dataset.s==="composer")renderComposerWorkspace();
  syncBottom(b.dataset.s);history.replaceState(null,"","#"+b.dataset.s);window.scrollTo({top:0});
  requestAnimationFrame(()=>{animateSection(document.getElementById("s-"+b.dataset.s));if(b.dataset.s==="library"&&window.moveLibInd)moveLibInd(false);});
});
function openSection(name){const b=[...document.querySelectorAll("nav button[data-s]")].find(x=>x.dataset.s===name);if(b)b.click();} /* Cycle 12 (339): ghalat hash selector gira nahi sakta */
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
  history.replaceState(null,"","#team");
  toast(backend.token?"Invite filled in. Tap Join team."
    :"Invite filled in. First log in to the backend with your email in Settings, then tap Join team here.");
  return true;
}
window.addEventListener("hashchange",()=>{if(!applyInviteHash())openSection(location.hash.slice(1));});

/* One three-dot menu for the secondary actions of a row. items: [label, action, args JSON, danger?] */
function kebabMenu(label,items){
  return `<button type="button" class="ghost icon-more" aria-haspopup="menu" aria-expanded="false" aria-label="${esc(label)}" title="More actions" data-act="toggleMore" data-ev="click" data-args='["$this",0]'><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><circle cx="12" cy="5" r="1.8" fill="currentColor"/><circle cx="12" cy="12" r="1.8" fill="currentColor"/><circle cx="12" cy="19" r="1.8" fill="currentColor"/></svg></button>
    <div class="more-menu" role="menu" hidden>${items.map(i=>`<button type="button" role="menuitem"${i[3]?' class="danger"':""} data-act="${i[1]}" data-ev="click" data-args='${i[2]}'>${esc(i[0])}</button>`).join("")}</div>`;
}
function postHTML(p,selectable){
  /* Cycle 30 (759): 70,000 wala caption queue/dashboard mein poora
     nahi chapta, mobile sust ho jata tha. Poora Edit/Copy mein hai. */
  const effText=effectiveVariant(p); /* Cycle 32 (810): card wahi dikhata hai jo publish hogi */
  const shownText=charCount(effText)>600?sliceChars(effText,600)+"… (full caption in Edit or Copy)":effText;
  const shownComment=p.comment&&charCount(p.comment)>300?sliceChars(p.comment,300)+"…":p.comment;
  return `<div class="item${selectable&&selectedPosts.has(p.id)?" selected":""}" data-post-id="${numId(p.id)}">${selectable?`<input type="checkbox" class="pick" aria-label="Select post" ${selectedPosts.has(p.id)?"checked":""} data-act="toggleSelect" data-ev="change" data-args='[${numId(p.id)},"$checked"]'>`:""}<span class="draghandle" title="Drag to reorder" aria-hidden="true">⠿</span><div class="main">
    <div class="meta">${platChip(p.platform)}<span>${esc(p.platform)}${p.account?" — "+esc(p.account):""}</span>${p.workspace_id?`<span class="badge review">Team: ${esc(p.workspace_name||("workspace "+p.workspace_id))}</span>`:""}<span>${esc({post:"Post",reel:"Reel/Short",story:"Story",carousel:"Carousel",video:"Video",text:"Text"}[p.post_type]||"Post")}</span><span>${esc(p.date||"no date set")}${p.time?" "+esc(p.time):""}${p.timezone&&p.timezone!=="Asia/Karachi"?" ("+esc(p.timezone)+")":""}</span>${isOverduePost(p)?'<span class="badge due">Overdue</span>':""}<span class="badge ${esc(p.status)}">${STATUS_LABEL[p.status]||esc(p.status)}</span></div>
    <div class="text">${esc(shownText)}</div>
    ${p.comment?`<div class="desc mt2">First comment: ${esc(shownComment)}</div>`:""}
    ${p.recycle?`<div class="desc mt2">Repeats every ${esc(p.recycle)} days</div>`:""}
    ${p.assignee&&memberName(p.assignee)?`<div class="desc mt2">Assigned to ${esc(memberName(p.assignee))}</div>`:""}
    ${(p.result_reach||p.result_saves||p.result_clicks)?`<div class="desc mt2">Result: reach ${Number(p.result_reach||0).toLocaleString("en")}, saves ${Number(p.result_saves||0).toLocaleString("en")}, clicks ${Number(p.result_clicks||0).toLocaleString("en")}</div>`:""}
    ${p.history&&p.history.length?`<details class="desc mt2"><summary>History (${p.history.length})</summary>${p.history.slice().reverse().map(h=>esc(h.at)+" — "+esc(h.what)).join("<br>")}</details>`:""}
    ${safeUrl(p.media)?`<div class="meta mt2">Media: <a href="${esc(safeUrl(p.media))}" target="_blank" rel="noopener noreferrer">${esc(p.media)}</a></div>`:""}
  </div><div class="acts">
    <button type="button" class="ghost" data-act="editPost" data-ev="click" data-args='[${numId(p.id)}]'>Edit</button>
    <button type="button" class="ghost icon-more" aria-haspopup="menu" aria-expanded="false" aria-label="More actions for this post" title="More actions" data-fkey="post-more-${numId(p.id)}" data-act="toggleMore" data-ev="click" data-args='["$this",${numId(p.id)}]'><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><circle cx="12" cy="5" r="1.8" fill="currentColor"/><circle cx="12" cy="12" r="1.8" fill="currentColor"/><circle cx="12" cy="19" r="1.8" fill="currentColor"/></svg></button>
    <div class="more-menu" role="menu" hidden>
      <button type="button" role="menuitem" data-act="copyPost" data-ev="click" data-args='[${numId(p.id)}]'>Copy caption</button>
      <button type="button" role="menuitem" data-fkey="post-more-${numId(p.id)}" data-act="cycleStatus" data-ev="click" data-args='[${numId(p.id)}]'>Change status</button>
      <button type="button" role="menuitem" data-act="dupPost" data-ev="click" data-args='[${numId(p.id)}]'>Duplicate</button>
      <button type="button" role="menuitem" data-act="recyclePost" data-ev="click" data-args='[${numId(p.id)}]'>Recycle</button>
      <button type="button" role="menuitem" data-act="editPostResult" data-ev="click" data-args='[${numId(p.id)}]'>Add results (reach/saves/clicks)</button>
      <button type="button" role="menuitem" data-act="sharePostLink" data-ev="click" data-args='[${numId(p.id)}]'>Share with client (share link)</button>
      <button type="button" role="menuitem" data-act="movePost" data-ev="click" data-args='[${numId(p.id)},-1]'>Move up in queue</button>
      <button type="button" role="menuitem" data-act="movePost" data-ev="click" data-args='[${numId(p.id)},1]'>Move down in queue</button>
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
function manualSortGate(){ /* Cycle 30 (757): date sort mein move
   manual order chup chaap badalta tha, screen par kuch nahi hota tha */
  const sortEl=document.getElementById("q-sort");
  if(sortEl&&sortEl.value!=="manual"){sortEl.value="manual";renderPosts();
    toast("Switched to the My order sort first. Now move it up or down.");return false;}
  return true;}
function movePost(id,dir){
  if(!manualSortGate())return;
  const visible=manualOrder().filter(p=>lastVisiblePostIds.has(p.id));
  const list=visible.some(p=>p.id===id)?visible:manualOrder();
  const i=list.findIndex(p=>p.id===id);const j=i+dir;
  if(i<0||j<0||j>=list.length)return toast(dir<0?"Already at the top":"Already at the bottom");
  const t=list[i];list[i]=list[j];list[j]=t;
  const saved=list===visible?saveVisibleOrder(list):saveOrder(list);
  const sortEl=document.getElementById("q-sort");if(sortEl)sortEl.value="manual";
  preserveFocus(()=>{renderPosts();renderDash();});
  if(saved)toast("Order updated");
}
function reorderPost(dragId,targetId){
  if(dragId===targetId)return;
  if(!manualSortGate())return; /* Cycle 30 (757) */
  const visible=manualOrder().filter(p=>lastVisiblePostIds.has(p.id));
  const list=(visible.some(p=>p.id===dragId)&&visible.some(p=>p.id===targetId))?visible:manualOrder(); /* Cycle 19 (519) */
  const from=list.findIndex(p=>p.id===dragId),to=list.findIndex(p=>p.id===targetId);
  if(from<0||to<0)return;
  const moved=list.splice(from,1)[0];list.splice(to,0,moved);
  const saved=list===visible?saveVisibleOrder(list):saveOrder(list);
  const sortEl=document.getElementById("q-sort");if(sortEl)sortEl.value="manual";
  renderPosts();renderDash();if(saved)toast("Order saved");
}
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
setInterval(()=>{if(!document.hidden&&document.getElementById("s-dashboard")?.classList.contains("active"))renderLiveNext();},30000);
function renderDash(){
  const now=new Date();
  renderLiveNext();
  document.getElementById("dash-title").textContent="Today";
  const counts={draft:0,review:0,ready:0,posted:0};
  posts.forEach(p=>counts[p.status]=(counts[p.status]||0)+1);
  const due=dueCount();
  /* Cycle 23 (614): dashboard ki tareekh Karachi par hai */
  const dateStr=new Date(karachiDate()+"T12:00:00Z").toLocaleString("en",{weekday:"long",day:"numeric",month:"long",timeZone:"UTC"});
  document.getElementById("dash-sub").textContent=dateStr+" — "+(
    counts.ready?plural(counts.ready,"post ready","posts ready")+" to publish or copy-paste.":
    posts.length>counts.posted?plural(posts.length-counts.posted,"post","posts")+" waiting in the queue, none Ready yet.":
    posts.length?"All "+plural(posts.length,"post is","posts are")+" marked Posted. Write the next one.":
    "No posts yet. Write the first one.");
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
  const next=posts.filter(p=>p.status!=="posted").sort((a,b)=>(postDueMs(a)-postDueMs(b))||(a.id-b.id)).slice(0,4); /* Cycle 18 (491) + Cycle 19 (518) */
  document.getElementById("dash-next").innerHTML=next.length?next.map(postHTML).join(""):
    '<div class="empty"><b>No posts yet.</b> Write the first one and give it a date.<div class="emptyact"><button type="button" class="btn" data-act="openSection" data-ev="click" data-args=\'[\"composer\"]\'>Write a post</button></div></div>';
  const dueList=outreach.filter(isDue).sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:a.id-b.id); /* Cycle 18 (491) */
  /* Cycle 31 (792): dashboard par pehlay 20 due, baqi outreach mein */
  document.getElementById("dash-due").innerHTML=dueList.length?dueList.slice(0,20).map(outreachHTML).join("")+(dueList.length>20?'<div class="empty">'+(dueList.length-20)+' more follow-ups due. See them all in Outreach.</div>':""):
    '<div class="empty"><b>No follow-ups due.</b> Day-3 and day-7 reminders land here.</div>';
  renderChart("dash-chart");
  const recent=[...outreach].sort((a,b)=>{const ka=a.statusDate||a.date,kb=b.statusDate||b.date;return kb>ka?1:kb<ka?-1:b.id-a.id;}).slice(0,4); /* Cycle 18 (491) */
  document.getElementById("dash-outreach").innerHTML=recent.length?recent.map(outreachHTML).join(""):
    '<div class="empty"><b>No brands logged yet.</b> Add each brand you DM.<div class="emptyact"><button type="button" class="ghost" data-act="openSection" data-ev="click" data-args=\'[\"outreach\"]\'>Add a brand</button></div></div>';
  renderOnboard();renderNavCounts();countUp(document.getElementById("dash-stats"));
}
/* KPI number count-up (Framer/GSAP pattern, WAAPI par): sirf transform/opacity
   wali duniya, number rAF se, reduced motion par seedha final number. */
function countUp(root){
  if(!root||matchMedia("(prefers-reduced-motion: reduce)").matches)return;
  root.querySelectorAll(".n").forEach(el=>{
    if(el.querySelector(".n-of"))return; /* "0/22" wala bug wapas nahi: denominator wala number chhoona nahi */
    const target=parseInt(String(el.childNodes[0]?.textContent||"").replace(/[^0-9-]/g,""),10);
    if(!isFinite(target)||target<=0||target>999999)return; /* 0 seedha 0 rehta hai */
    if(window.gsap){const o={v:0};
      gsap.to(o,{v:target,duration:.55,ease:"power3.out",overwrite:"auto",
        onUpdate:()=>{if(el.isConnected)el.textContent=String(Math.round(o.v));},
        onComplete:()=>{el.textContent=String(target);}});
    }else{const t0=performance.now(),dur=520;
      const tick=t=>{const k=Math.min(1,(t-t0)/dur),e=1-Math.pow(1-k,3);
        el.textContent=String(Math.round(target*e));
        if(k<1&&el.isConnected)requestAnimationFrame(tick);else el.textContent=String(target);};
      requestAnimationFrame(tick);}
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
  [...selectedPosts].forEach(id=>{if(!lastVisiblePostIds.has(id))selectedPosts.delete(id);});
  renderPosts();
}
function renderBulkBar(){
  const bar=document.getElementById("bulkbar");if(!bar)return;
  const alive=[...selectedPosts].filter(id=>posts.some(p=>p.id===id));
  const n=alive.length;
  const hiddenSel=alive.filter(id=>!lastVisiblePostIds.has(id)).length;
  bar.classList.toggle("show",n>0);
  bar.innerHTML=n?`<span class="n">${plural(n,"post selected","posts selected")}${hiddenSel?", including "+hiddenSel+" hidden by this filter; the action will still apply to them":""}</span>
    ${hiddenSel?'<button type="button" class="ghost small" data-act="pruneSelection" data-ev="click">Remove hidden from selection</button>':""}
    <button type="button" class="ghost small" data-act="bulkStatus" data-ev="click" data-args='["ready"]'>Mark ready</button>
    <button type="button" class="ghost small" data-act="bulkStatus" data-ev="click" data-args='["posted"]'>Mark posted</button>
    <button type="button" class="ghost small" data-act="bulkStatus" data-ev="click" data-args='["draft"]'>Mark draft</button>
    <button type="button" class="ghost small" data-act="bulkCopy" data-ev="click">Copy</button>
    <button type="button" class="ghost small danger" data-act="bulkDelete" data-ev="click">Delete</button>
    <button type="button" class="plain" data-act="clearSelect" data-ev="click">Clear selection</button>`:"";
}
let queueShowLimit=200,queueShowSig=""; /* Cycle 33 (829) */
function showMorePosts(){queueShowLimit+=200;renderPosts();}
function renderPosts(){
  const q=searchFold((document.getElementById("q-search").value||"").trim()); /* Cycle 26 (682) */
  const qAccount=q.replace(/^@+/,""); /* Cycle 23 (615) + Cycle 24 (640): sirf @ likhne par saari posts nahi atin */
  const f=document.getElementById("q-filter").value||"";
  const pf=(document.getElementById("q-platform")||{}).value||"";
  const sort=(document.getElementById("q-sort")||{}).value||"date";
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
    const groupKey=p=>isOverduePost(p)?"past":(p.date||"none");
    const groupRank=p=>groupKey(p)==="past"?"0000-00-00":groupKey(p)==="none"?"9999-99-99":groupKey(p);
    list=[...list].sort((a,b)=>groupRank(a).localeCompare(groupRank(b))||byDateTime(a,b));
    /* Cycle 34 (843): shownList group tartib ke baad banta hai,
       warna din beech mein kat kar header do dafa ata tha */
    shownList=list.slice(0,queueShowLimit);
    moreHtml=list.length>shownList.length?'<div class="empty">Showing first '+shownList.length+' of '+list.length+' posts.<div class="emptyact"><button type="button" class="ghost" data-act="showMorePosts" data-ev="click">Show 200 more</button></div></div>':"";
    let html="",lastKey=null;
    shownList.forEach(p=>{
      const key=groupKey(p); /* Cycle 19 (518) */
      if(key!==lastKey){lastKey=key;const n=list.filter(x=>(isOverduePost(x)?"past":(x.date||"none"))===key).length;
        html+=`<div class="daygroup">${esc(dayLabel(key==="past"?"2000-01-01":p.date,p.timezone,key!=="past"))}<span>${plural(n,"post","posts")}${p.date&&key!=="past"?" — "+esc(p.date):""}</span></div>`;}
      html+=postHTML(p,true);
    });
    document.getElementById("posts").innerHTML=html+moreHtml;
  }else{
    document.getElementById("posts").innerHTML=shownList.map(p=>postHTML(p,true)).join("")+moreHtml; /* Cycle 33 (829) */
  }
  lastVisiblePostIds=new Set(shownList.map(p=>p.id)); /* Cycle 33 (829) */
  setCount("q-count",list.length+" / "+plural(posts.length,"post","posts")+" shown"+(recycleOnly?" — recurring series. To stop one, edit the post and turn off recycle, or stop all here: ":""));if(recycleOnly){const qc=document.getElementById("q-count");const btn=document.createElement("button");btn.type="button";btn.className="plain";btn.textContent="Stop all series";btn.onclick=stopAllRecycle;qc.appendChild(btn);}
  renderQueueChips();renderBulkBar();wireQueueDrag();
}
let dragPostId=null,recycleOnly=false;
function toggleRecycleOnly(){recycleOnly=!recycleOnly;const b=document.getElementById("q-recycle-btn");if(b)b.setAttribute("aria-pressed",String(recycleOnly));renderPosts();}
async function stopAllRecycle(){const n=posts.filter(p=>p.recycle).length;if(!n)return toast("No recurring posts");if(!(await askConfirm("Stop "+n+" recurring post series? The posts will stay; only recycling will stop.")))return;const snap=JSON.parse(JSON.stringify(posts));posts.forEach(p=>{if(p.recycle){p.recycle=0;addHistory(p,"Recycle series stopped");}});if(!store.set("sm-posts",posts)){posts=snap;return;}renderPosts();renderDash();toast("All recycle series stopped");}
/* Queue reorder: press the handle, the card lifts and follows the pointer, the others slide aside, and the page scrolls near the edges. Works with mouse, pen and touch. */
function wireQueueDrag(){
  const box=document.getElementById("posts");if(!box)return;
  box.querySelectorAll(".item[data-post-id] .draghandle").forEach(handle=>{
    handle.removeAttribute("draggable");
    handle.addEventListener("pointerdown",e=>{
      if(e.button!==undefined&&e.button!==0)return;
      const card=handle.closest(".item"),rows=[...box.querySelectorAll(".item[data-post-id]")];
      if(!card||rows.length<2)return;e.preventDefault();
      try{handle.setPointerCapture(e.pointerId);}catch(err){}
      const dragId=+card.dataset.postId,startY=e.clientY,startScroll=window.scrollY,reduce=window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
      const home=rows.map(r=>{const q=r.getBoundingClientRect();return{r,top:q.top+window.scrollY,h:q.height};});
      const me=home.findIndex(x=>x.r===card),gap=rows.length>1?Math.max(0,home[1].top-home[0].top-home[0].h):0;
      let pointerY=startY,target=me,raf=0;
      box.classList.add("is-reordering");card.classList.add("dragging");
      rows.forEach(r=>{if(r!==card)r.classList.add("drag-shift");});
      const place=()=>{
        const dy=pointerY-startY+(window.scrollY-startScroll);
        card.style.transform="translateY("+dy+"px)";
        const mid=home[me].top+home[me].h/2+dy;
        let t=me;home.forEach((x,i)=>{if(i<me&&mid<x.top+x.h/2)t=Math.min(t,i);if(i>me&&mid>x.top+x.h/2)t=Math.max(t===me?me:t,i);});
        target=t;
        const shift=home[me].h+gap;
        home.forEach((x,i)=>{if(i===me)return;let m=0;if(me<target&&i>me&&i<=target)m=-shift;if(me>target&&i<me&&i>=target)m=shift;x.r.style.transform=m?"translateY("+m+"px)":"";});
      };
      const edge=()=>{const y=pointerY,H=window.innerHeight,z=90;let v=0;if(y<z)v=-Math.ceil((z-y)/6);else if(y>H-z)v=Math.ceil((y-(H-z))/6);
        if(v&&!reduce){window.scrollBy(0,v);place();}raf=requestAnimationFrame(edge);};
      const move=ev=>{pointerY=ev.clientY;place();};
      const end=ev=>{
        handle.removeEventListener("pointermove",move);handle.removeEventListener("pointerup",end);handle.removeEventListener("pointercancel",end);
        cancelAnimationFrame(raf);
        try{handle.releasePointerCapture(ev.pointerId);}catch(err){}
        const drop=ev.type==="pointerup"&&target!==me?home[target].r.dataset.postId:null;
        box.classList.remove("is-reordering");
        rows.forEach(r=>{r.classList.remove("drag-shift","dragging");r.style.transform="";});
        if(drop!==null)reorderPost(dragId,+drop);
      };
      handle.addEventListener("pointermove",move);handle.addEventListener("pointerup",end);handle.addEventListener("pointercancel",end);
      raf=requestAnimationFrame(edge);place();
    });
  });
}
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
}
/* Composer draft poori state hai: caption, platform, account, date,
   time, status, media link, comment, variants, qism, timezone,
   workspace aur cross-post. Reload par sab wapis. Edit ke doran
   draft save nahi hota, warna edit asal draft ko kha jati thi. */
function collectComposerDraft(){
  const v=id=>{const el=document.getElementById(id);return el?el.value:"";};
  const media=v("p-media");
  return {text:v("p-text"),platform:v("p-platform"),account:v("p-account"),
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
  return !!(d&&((d.text||"").trim()||d.date||d.time||d.media||(d.comment||"").trim()
    ||(d.variantX||"").trim()||(d.variantLi||"").trim()||d.workspace
    ||(Array.isArray(d.cross)&&d.cross.length)
    ||d.mediaDropped
    ||(d.status&&d.status!=="draft")||(d.type&&d.type!=="post")
    ||(d.recycle&&d.recycle!=="0")));
}
function clearComposerDraftStorage(){
  try{localStorage.removeItem("sm-composer-draft-v2");localStorage.removeItem("sm-composer-draft");}catch(e){}
}
function saveComposerDraft(){
  if(editId)return; // edit asal draft ko nahi khati
  const d=collectComposerDraft();
  try{
    if(draftHasContent(d)){
      localStorage.setItem("sm-composer-draft-v2",JSON.stringify(d));
      localStorage.setItem("sm-composer-draft",d.text);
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
  const stash=preEditDraft;resetEditUI();
  const restored=restoreStashOrClear(stash);
  fieldError("");
  toast(restored?"Edit cancelled. Your previous draft is back.":"Edit cancelled");
}
function renderAccountSelect(keep){
  const sel=document.getElementById("p-account");if(!sel)return;
  const plat=document.getElementById("p-platform").value;
  const cur=keep||sel.value;
  const accounts=accountsForPlatform(plat);
  // Cycle 10 (285): edit wali post ka account list mein na ho to wo
  // khamoshi se default par nahi badalta, option ban kar rehta hai
  if(keep&&!accounts.includes(keep))accounts.push(keep);
  sel.innerHTML=accounts.map(h=>`<option value="${esc(h)}">${esc(h)}${isConnectedAccount(plat,h)?" — connected":""}</option>`).join("");
  let remembered="";try{remembered=localStorage.getItem("sm-account-"+plat)||""}catch(e){}
  const samePlatform=sel.dataset.platform===plat;
  sel.dataset.platform=plat;
  sel.value=accounts.includes(cur)&&(keep||samePlatform)?cur:(accounts.includes(remembered)?remembered:(accounts.includes(defaultAccountFor(plat))?defaultAccountFor(plat):accounts[0]));
  const hint=document.getElementById("account-hint");
  const chosen=sel.value;
  const live=isConnectedAccount(plat,chosen);
  if(hint)hint.textContent=!live
    ? plat+" is not connected yet. The post waits in your queue until you connect it."
    : (accounts.length>1
      ? plat+" has "+accounts.length+" accounts. The post will go to the selected account."
      : "The post will go to this account.");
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
      : "You are logged in to the backend, but no workspace has loaded yet. Open the Team section to load it.";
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
  const data={platform:plat,account:accountVal,date:dateVal,time:timeVal,status:statusVal,
    text:text,media:dataMediaOk(mediaEl.value.trim())?mediaEl.value.trim():safeUrl(mediaEl.value.trim()), /* Cycle 37 (904): link asal href shakl mein save hota hai, phone photo waisi hi */comment:preserveText(commentEl.value), /* Cycle 32 (796) */recycle:+document.getElementById("p-recycle").value,assignee:(document.getElementById("p-assignee")||{}).value||"",
    workspace_id:wsId,workspace_name:wsObj?wsObj.name:"",variants:variants,post_type:(document.getElementById("p-type")||{}).value||"post",timezone:(document.getElementById("p-tz")||{}).value||"Asia/Karachi",
    history:editingPost&&Array.isArray(editingPost.history)?editingPost.history.slice():[]};
  addHistory(data,editId?"Post edited":"Post created ("+STATUS_LABEL[statusVal]+")");
  if(data.status==="posted"&&!data.date)data.date=todayInTz(data.timezone); /* Cycle 20 (534) */
  // Team post: server par jati hai, approval rule wahi lagta hai (issue 50)
  if(wsId||(editingPost&&editingPost.server_id)){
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
}
async function editPost(id){
  const p=posts.find(x=>x.id===id);if(!p)return toast("This post could not be found");
  const curText=document.getElementById("p-text").value;
  if(editId&&editId!==id&&curText.trim()&&!(await askConfirm("You are editing another post. Discard that edit and open this one?")))return;
  if(!editId)preEditDraft=collectComposerDraft();
  editId=id;document.getElementById("cancel-edit").hidden=false;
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
  renderPlatformChips();paintTzHint();
  document.querySelector('[data-s="composer"]').click();updateCount();renderPreview();
  document.getElementById("p-text").focus();
}
function dupPost(id){const p=posts.find(x=>x.id===id);if(!p)return toast("This post could not be found");
  if(posts.length>=5000)return toast("The queue is at the 5,000-post limit. Delete some old posts first"); /* Cycle 35 (872) */
  posts.push(Object.assign(clonePost(p),{id:uid(),order:nextOrder(),status:"draft",server_id:null,workspace_id:null,workspace_name:""}));
  if(!store.set("sm-posts",posts)){posts.pop();return;}
  renderPosts();renderDash();toast("Copy created as a draft");}
function copyPost(id){const p=posts.find(x=>x.id===id);if(!p)return toast("This post could not be found");const own=effectiveVariant(p);copyText(own+ /* Cycle 19 (501) */ /* Cycle 14 (382): apnay platform ki variant copy hoti hai */(p.comment?"\n\nFirst comment: "+p.comment:""),"Caption copied");}
async function editPostResult(id){
  const p=posts.find(x=>x.id===id);if(!p)return toast("This post could not be found");
  const askNum=async(label,cur)=>{
    const v=await askPrompt(label+" (leave blank to keep the current value)",cur?String(cur):"");
    if(v===null)return null;
    if(v.trim()==="")return cur||0;
    if(!/^\d+$/.test(v.trim()))return -1;
    return +v.trim();
  };
  const reach=await askNum("Enter reach",p.result_reach);if(reach===null)return;
  const saves=await askNum("Enter saves",p.result_saves);if(saves===null)return;
  const clicks=await askNum("Enter clicks",p.result_clicks);if(clicks===null)return;
  if(reach<0||saves<0||clicks<0)return toast("Enter a whole number, 0 or more");
  if(reach>1000000000000||saves>1000000000000||clicks>1000000000000)
    return toast("That number is too large. Please check it");
  // Cycle 9 (270): team post ka result sirf yahan save hota tha, server
  // par jata hi nahi tha aur pull par ur jata tha
  if(p.workspace_id&&p.server_id){
    if(!backend.token)return toast("Log in to the backend to enter results for a team post");
    const teamHist=[...(Array.isArray(p.history)?p.history:[]),
      {at:karachiDate(),what:"Result entered: reach "+reach+", saves "+saves+", clicks "+clicks}].slice(-30);
    try{await beFetch("/api/posts/"+p.server_id,{method:"PUT",
      body:JSON.stringify({result_reach:reach,result_saves:saves,result_clicks:clicks,
        history:JSON.stringify(teamHist)})}); /* Cycle 20 (540): history bhi server jati hai */
      p.history=teamHist;}
    catch(e){return toast("Result could not be saved on the server: "+e.message);}
  }
  const before={r:p.result_reach,s:p.result_saves,c:p.result_clicks};
  p.result_reach=reach;p.result_saves=saves;p.result_clicks=clicks;
  if(!(p.workspace_id&&p.server_id))addHistory(p,"Result entered: reach "+reach+", saves "+saves+", clicks "+clicks);
  if(!store.set("sm-posts",posts)){
    /* Cycle 20 (540): team post server par badal chuki hai, local
       purana number wapis lagana jhoot hai. Personal par wapis lagta hai. */
    if(!(p.workspace_id&&p.server_id)){p.result_reach=before.r;p.result_saves=before.s;p.result_clicks=before.c;}
    renderPosts();renderDash();return;}
  renderPosts();renderDash();toast("Result saved");
}
async function sharePostLink(id){
  const p=posts.find(x=>x.id===id);if(!p)return toast("This post could not be found");
  const serverId=p.server_id||(p.workspace_id?p.id:null);
  if(!backend.token||!serverId)
    return toast("To create a share link, first log in to the backend in Settings and send your data to the server");
  try{
    const d=await beFetch("/api/posts/"+serverId+"/share",{method:"POST",body:"{}"});
    const link=location.origin+location.pathname+"?share="+encodeURIComponent(d.token)
      +"&be="+encodeURIComponent(backend.url);
    copyText(link,"Share link copied. It is valid until "+String(d.expires_at||"").slice(0,10)+". The client can comment or approve");
    loadShareLinks();
  }catch(e){toast("Share link could not be created: "+e.message);}
}
let shareNewsCount=0;
async function loadShareLinks(){
  const el=document.getElementById("share-links-list");if(!el)return;
  if(!backend.token){
    el.innerHTML='<div class="empty"><b>Backend login required.</b> Share links are created by the backend. Log in in Settings, then your links and client replies will appear here.</div>';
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
async function cycleStatus(id){return oncePerPost(id,()=>cycleStatusNow(id));}
async function cycleStatusNow(id){const p=posts.find(x=>x.id===id);if(!p)return toast("This post could not be found");
  const next=p.status==="draft"?"review":p.status==="review"?"ready":p.status==="ready"?"posted":"draft";
  if(p.status==="posted"&&!(await askConfirm("This post is marked as posted. Move it back to draft? Its repeat copy schedule will stay the same.")))return;
  if(next==="ready"&&!p.date)return toast("Add a date before marking Ready. Open Edit and set a date");
  if(["ready","posted"].includes(next)&&charCount(effectiveVariant(p))>(LIMITS[p.platform]||70000))return toast("Caption exceeds the "+p.platform+" limit. Shorten it in Edit or write a variant, then mark "+STATUS_LABEL[next]+""); /* Cycle 29 (740) */
  if(["ready","posted"].includes(next)&&charCount(p.comment||"")>Math.min(5000,LIMITS[p.platform]||5000))return toast("First comment exceeds the "+p.platform+" limit. Shorten it in Edit, then mark "+STATUS_LABEL[next]+""); /* Cycle 28 (722) */
  if(next==="ready"&&postDueMs(p)<=Date.now()&&!(await askConfirm("This post time has passed. Marking it Ready will make it due immediately. Mark Ready anyway?")))return; /* Cycle 25 (660) */
  if(next==="posted"&&p.date&&p.date>todayInTz(p.timezone))return toast("This post is scheduled for the future and cannot be marked posted yet"); /* Cycle 15 (399) */
  if(next==="posted"&&p.date&&p.time&&postDueMs(p)>Date.now())return toast("This post time has not arrived yet, so it cannot be marked posted"); /* Cycle 27 (692) */
  if(p.workspace_id&&p.server_id){
    if(!backend.token)return toast("Log in to the backend to change a team post status");
    try{
      /* Cycle 22 (576): posted honay par date server ko bhi jati hai */
      await beFetch("/api/posts/"+p.server_id,{method:"PUT",body:JSON.stringify(next==="posted"&&!p.date?{status:next,date:todayInTz(p.timezone)}:{status:next})});
    }catch(e){return toast(e.message);}
    const prevStatus=p.status;
    p.status=next;addHistory(p,"Status "+STATUS_LABEL[prevStatus]+" to "+STATUS_LABEL[next]);
    if(next==="posted"&&!p.date)p.date=todayInTz(p.timezone); /* Cycle 20 (534) */
    if(!store.set("sm-posts",posts))return;
    preserveFocus(()=>{renderPosts();renderDash();});loadPublishQueue();
    return toast("Team post: "+STATUS_LABEL[next]+(next==="ready"?" — approved":""),async()=>{
      try{await beFetch("/api/posts/"+p.server_id,{method:"PUT",body:JSON.stringify({status:prevStatus})});
        p.status=prevStatus;store.set("sm-posts",posts);renderPosts();renderDash();loadPublishQueue();}
      catch(e){toast("Undo failed: "+e.message);}});
  }
  const before=JSON.parse(JSON.stringify(p)),prevStatus=p.status;let recycleCopyId=null;
  p.status=next;addHistory(p,"Status "+STATUS_LABEL[prevStatus]+" to "+STATUS_LABEL[next]);let note="";
  if(next==="posted"){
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
  if(!store.set("sm-posts",posts)){Object.assign(p,before);
    if(recycleCopyId)posts=posts.filter(x=>x.id!==recycleCopyId);return;}
  preserveFocus(()=>{renderPosts();renderDash();});
  if(backend.token)loadPublishQueue();
  // Cycle 12 (337): Undo sirf yehi tabdeeli wapis karta hai. Pehle
  // posts ki list purani lambai par kat jati thi, beech mein bani
  // nayi posts Undo dabane par ur jati theen.
  toast("Status: "+STATUS_LABEL[next]+note,()=>{
    const cur=posts.find(x=>x.id===id);if(cur)Object.assign(cur,before);
    if(recycleCopyId)posts=posts.filter(x=>x.id!==recycleCopyId);
    if(store.set("sm-posts",posts)){renderPosts();renderDash();}});
}
function recyclePost(id){const p=posts.find(x=>x.id===id);if(!p)return toast("This post could not be found");
  if(posts.length>=5000)return toast("The queue is at the 5,000-post limit. Delete some old posts first"); /* Cycle 35 (872) */
  const days=+p.recycle||14;
  /* Cycle 22 (588): copy ki tareekh post ke timezone ki aaj se hai */
  const target=addDaysISO(todayInTz(p.timezone),days); /* Cycle 33 (832) */
  if(!target)return toast("The copy date is out of range, so no copy was created");
  if(posts.some(x=>x.id!==p.id&&x.status==="draft"&&x.platform===p.platform&&x.text===p.text&&x.date===target&&sameAccount(x.account,p.account) /* Cycle 30 (756) */))
    return toast("This copy already exists as a draft for "+target+", so it was not created again");
  posts.push(Object.assign(clonePost(p),{id:uid(),order:nextOrder(),status:"draft",date:target,server_id:null,workspace_id:null,workspace_name:""}));
  if(!store.set("sm-posts",posts)){posts.pop();return;}
  renderPosts();renderDash();
  toast("Repeat copy added as a draft for "+target+"");}
function bestTime(){const plat=document.getElementById("p-platform").value;
  document.getElementById("p-time").value=BEST[plat]||"19:00";
  if(!document.getElementById("p-date").value){
    // Cycle 20 (533): aaj/kal post ke chunay hue timezone se ginna
    // hai, hamesha Karachi se nahi
    const tzSel=(document.getElementById("p-tz")||{}).value||"Asia/Karachi";
    const parts=Object.fromEntries(new Intl.DateTimeFormat("en-CA",{timeZone:tzSel,
      year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"})
      .formatToParts(new Date()).map(x=>[x.type,x.value]));
    const d=new Date(String(parts.year).padStart(4,"0")+"-"+parts.month+"-"+parts.day+"T00:00:00"); /* Cycle 29 (732) */
    const bt=BEST[plat]||"19:00";
    if(bt<=parts.hour+":"+parts.minute)d.setDate(d.getDate()+1);
    document.getElementById("p-date").value=localDate(d);}
  renderPreview();saveComposerDraft();
  toast(plat+" suggested time set ("+(((document.getElementById("p-tz")||{}).value)||"Asia/Karachi")+")");}
function updateBulkCount(){
  const el=document.getElementById("bulk-text"),out=document.getElementById("bulk-count");
  if(!el||!out)return;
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
    const bulkPast=!!date&&(date<today||(date===today&&(bulkTime||BEST[plat]||"")<=(nowParts0.hour+":"+nowParts0.minute))); /* Cycle 38 (934) */ /* Cycle 34 (844) */
    /* Cycle 29 (739): draft banne wali lambi line skip nahi hoti,
       sirf ready banne wali par platform had hai. */
    if(charCount(text)>70000||(date&&!bulkPast&&charCount(text)>LIMITS[plat])){skipped.push({e:e,why:plat+" limit of "+LIMITS[plat]+" by "+(charCount(text)-LIMITS[plat])+" characters"});return;}
    if(bulkPast)past++;
    seen.add(bulkKey(plat,date,bulkAccount,text));
    posts.push({id:uid(),order:nextOrder(),platform:plat,account:bulkAccount,date:date,time:bulkTime||BEST[plat]||"", /* Cycle 38 (934) */status:date&&!bulkPast?"ready":"draft",text:text,media:"",comment:"",recycle:0,workspace_id:null,workspace_name:"",server_id:null,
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
  preserveFocus(()=>{renderPosts();renderDash();});
  if(removed.workspace_id&&removed.server_id){toast("Team post deleted");return;}
  toast("Post deleted",()=>{posts.splice(Math.min(i,posts.length),0,removed);
    if(store.set("sm-posts",posts)){renderPosts();renderDash();}});}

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
  toast(ds+" — write a post");}
function openCalPost(id){editPost(id);}
function openQueueDay(ds){ /* Cycle 30 (758): usi din ki posts filter ho kar atin hain */
  const q=document.getElementById("q-search");if(q)q.value=ds;
  ["q-filter","q-platform","q-workspace"].forEach(id=>{const el=document.getElementById(id);if(el)el.value="";});
  if(recycleOnly)toggleRecycleOnly();
  openSection("queue");renderPosts();}
let calBestTimes=false;
const canDragCalendarPost=p=>!!p&&!p.workspace_id&&!p.server_id&&p.status!=="posted";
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
  if(timeEl&&time)timeEl.value=time;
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
function scheduleCalDraftNextSlot(id){
  const p=posts.find(x=>x.id===id);
  if(!canDragCalendarPost(p)||p.date)return;
  const slots=cleanSlots29(store.get("sm-queue-slots",null));
  if(!slots.length)return toast("Add queue times in Settings first");
  const slotTz=p.timezone||store.get("sm-tz","Asia/Karachi");
  const today=todayInTz(slotTz);
  const nowParts=Object.fromEntries(new Intl.DateTimeFormat("en-CA",{timeZone:slotTz,hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).formatToParts(new Date()).map(x=>[x.type,x.value]));
  const nowHM=nowParts.hour+":"+nowParts.minute;
  let date="",time="";
  for(let dayOff=0;dayOff<=14&&!date;dayOff++){
    const candDate=addDaysISO(today,dayOff);
    for(const s of slots){
      if(dayOff===0&&s<=nowHM)continue;
      const taken=posts.some(x=>x.id!==p.id&&x.date===candDate&&x.time===s&&x.platform===p.platform&&(x.account||"")===(p.account||""));
      if(!taken){date=candDate;time=s;break;}
    }
  }
  if(!date)return toast("No open queue slot found in the next 14 days.");
  const oldDate=p.date||"",oldTime=p.time||"";
  p.date=date;p.time=time;
  if(!store.set("sm-posts",posts)){p.date=oldDate;p.time=oldTime;renderCal();return;}
  renderCal();renderPosts();renderDash();
  toast("Scheduled for "+date+" at "+time+".");
}
function renderCalMeta(visibleDates){
  const sumEl=document.getElementById("cal-summary");
  if(sumEl){
    const dateSet=new Set(visibleDates||[]);
    const inView=posts.filter(p=>p.date&&dateSet.has(p.date)&&calVisible(p));
    const counts={ready:0,review:0,draft:0,posted:0};
    inView.forEach(p=>{if(Object.hasOwn(counts,p.status))counts[p.status]++;});
    const undatedCount=posts.filter(p=>!p.date&&calVisible(p)).length;
    const hasFilter=Boolean((document.getElementById("cal-workspace")||{}).value||(document.getElementById("cal-platform")||{}).value||(document.getElementById("cal-status")||{}).value);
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
  const _wd=new Date(ds+"T12:00:00Z").getUTCDay();return `<div class="day ${today?"today":""}${(_wd===0||_wd===6)?" weekend":""}${ds<karachiDate()?" past":""}" data-date="${ds}"><button type="button" class="daybtn" aria-label="${ds}, ${plural(dayPosts.length,"post","posts")}, ${esc(statusText)}. Create a new post" data-act="calDay" data-ev="click" data-args='["${escArg(ds)}"]'><span class="dnum">${esc(extra||d)}<span class="dow">${esc(new Date(ds+"T12:00:00Z").toLocaleDateString("en",{weekday:"short",timeZone:"UTC"}))}</span>${today?'<span class="today-dot" title="Today"></span>':""}</span>${dayPosts.length?`<span class="chip chip-count">${plural(dayPosts.length,"post","posts")}</span><span class="cal-n" aria-hidden="true">${dayPosts.length}</span>`:'<span class="addhint">+ Add post</span>'}</button>${bestHint?`<button type="button" class="cal-best-hint" data-act="calBestDay" data-ev="click" data-args='["${escArg(ds)}","${escArg(bestHint.platform)}","${escArg(bestHint.time)}"]'>${esc(bestHint.label)}</button>`:""}${dayPosts.slice(0,calView==="week"?5:3).map(p=>`<button type="button" class="chip cal-state-${esc(p.status||"draft")}" draggable="true" data-post-id="${numId(p.id)}" title="Open post, or drag to change the date" aria-label="${esc(p.platform)} post: ${esc(sliceChars(effectiveVariant(p),60))}" data-act="openCalPost" data-ev="click" data-args='[${numId(p.id)}]'>${platIcon(p.platform,"cal-ico")}<b class="cal-plat">${esc(p.platform)}</b>${p.time?" "+esc(p.time):""} ${esc(sliceChars(effectiveVariant(p),28))}${charCount(effectiveVariant(p))>28?"…":""}</button>`).join("")}${dayPosts.length>(calView==="week"?5:3)?`<button type="button" class="chip chip-count" data-act="openQueueDay" data-ev="click" data-args='["${escArg(ds)}"]'>+${dayPosts.length-(calView==="week"?5:3)} more — view in Queue</button>`:""}</div>`;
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
    const days=[...Array(7)].map((_,i)=>{const d=new Date(monday);d.setDate(d.getDate()+i);return d;});
    document.getElementById("cal-title").textContent=
      days[0].toLocaleDateString("en",{day:"numeric",month:"long"})+" to "+
      days[6].toLocaleDateString("en",{day:"numeric",month:"long",year:"numeric"})+
      " — select an empty day to create a post for that date";
    const visibleDates=days.map(d=>localDate(d));
    cal.innerHTML=["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map(d=>`<div class="head">${d}</div>`).join("")+
      days.map(d=>calCell(localDate(d),d.getDate())).join("");
    renderCalMeta(visibleDates);
    wireCalDrag();return;
  }
  const kParts=karachiDate().split("-").map(Number); /* Cycle 24 (639) */
  const now=new Date(kParts[0],kParts[1]-1,1);now.setMonth(now.getMonth()+calOffset);
  const y=now.getFullYear(),m=now.getMonth();
  document.getElementById("cal-title").textContent=now.toLocaleString("en",{month:"long",year:"numeric"});
  const first=(new Date(y,m,1).getDay()+6)%7,days=new Date(y,m+1,0).getDate(); /* Cycle 14 (388): mahina bhi Monday se, haftay jaisa */
  let html=["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map(d=>`<div class="head">${d}</div>`).join("");
  for(let i=0;i<first;i++)html+='<div class="day blank"></div>';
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
function wireCalDrag(){
  document.querySelectorAll('#cal .chip[draggable], #cal-unscheduled .cal-draft-chip[draggable="true"]').forEach(chip=>{
    chip.addEventListener("dragstart",e=>{dragCalId=+chip.dataset.postId;chip.classList.add("dragging");e.stopPropagation();
      try{e.dataTransfer.setData("text/plain",String(dragCalId));e.dataTransfer.effectAllowed="move";}catch(err){}});
    chip.addEventListener("dragend",()=>{chip.classList.remove("dragging");
      document.querySelectorAll("#cal .dragover").forEach(x=>x.classList.remove("dragover"));});
    chip.addEventListener("click",e=>e.stopPropagation());
  });
  document.querySelectorAll("#cal .day[data-date]").forEach(day=>{
    day.addEventListener("dragover",e=>{if(dragCalId===null)return;e.preventDefault();day.classList.add("dragover");});
    day.addEventListener("dragleave",()=>day.classList.remove("dragover"));
    day.addEventListener("drop",async e=>{e.preventDefault();day.classList.remove("dragover"); /* Cycle 28 (730) */
      const id=dragCalId;dragCalId=null;if(id===null)return;
      const p=posts.find(x=>x.id===id);if(!p)return;
      if(p.date===day.dataset.date)return;
      // Cycle 10 (283): team/posted post calendar drag se chup chaap
      // nahi badalti, approval aur server dono peeche reh jatay thay
      if(p.workspace_id)return toast("Change a team post date in Edit so it goes through the approval flow");
      if(p.status==="posted")return toast("A posted post date cannot be changed by dragging");
      if(p.status==="ready"&&postDueMs(Object.assign({},p,{date:day.dataset.date}))<=Date.now()
        &&!(await askConfirm("This time has passed. Moving a Ready post here will make it due immediately. Change the date anyway?")))return; /* Cycle 28 (730) */
      const old=p.date,oldStatus=p.status;p.date=day.dataset.date;
      /* Cycle 15 (410): limit se lambi draft drag par ready nahi hoti */
      if(p.status==="draft"&&day.dataset.date>=todayInTz(p.timezone) /* Cycle 22 (590) */
        &&postDueMs(p)>Date.now() /* Cycle 24 (649): aaj ka guzra waqt ready nahi banta */
        &&charCount(effectiveVariant(p))<=(LIMITS[p.platform]||70000)
        &&charCount(p.comment||"")<=Math.min(5000,LIMITS[p.platform]||5000))p.status="ready"; /* Cycle 19 (501) + Cycle 28 (722) */
      if(!store.set("sm-posts",posts)){p.date=old;p.status=oldStatus;renderCal();return;}
      renderCal();renderPosts();renderDash();
      toast("Post "+day.dataset.date+" moved",()=>{p.date=old;p.status=oldStatus;
        if(store.set("sm-posts",posts)){renderCal();renderPosts();renderDash();}});});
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
  el.innerHTML=(users.length?users:["@pixel_2tech"]).map(u=>`<option>${esc(u)}</option>`).join("");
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
const accDemoOn=()=>accDemo!==false&&!PLATFORMS.some((p,i)=>accReal(accRow(p,i))==="connected");
const accState=r=>{const st=accReal(r);return st==="disconnected"&&accDemoOn()&&accDemoSet().has(r.i)?"connected":st;};
function toggleAccDemo(){accDemo=accDemoOn()?false:true;renderAccounts();}
/* A row that is only connected in the demo says so everywhere, so this page never disagrees with Connect, Compose or Today. */
const accIsDemo=r=>r.st==="connected"&&accReal(r)!=="connected";
const ST_UI={demo:["demo","Demo"],connected:["ok","Connected"],reconnect_needed:["warn","Needs reconnecting"],disconnected:["off","Not connected"]};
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
  const all=PLATFORMS.map(accRow);all.forEach(r=>{r.st=accState(r);});
  const rows=all.filter(({p,i,plat,st})=>(!q||searchFold(p.name) /* Cycle 32 (811) */.includes(q) /* Cycle 26 (682) */||searchFold(p.user) /* Cycle 32 (811) */.includes(q) /* Cycle 26 (682) */||searchFold(String(notes[i]||"")) /* Cycle 32 (811) */.includes(q) /* Cycle 26 (682) */)
    &&(!grp||(groups[grp]||[]).includes(plat))
    &&(!connF||(connF==="connected")===(st==="connected")));
  setCount("acc-count",rows.length===PLATFORMS.length?PLATFORMS.length+" listed":rows.length+" of "+PLATFORMS.length+" shown");
  const nConn=all.filter(r=>accReal(r)==="connected").length,nDemo=all.filter(accIsDemo).length,nRe=all.filter(r=>r.st==="reconnect_needed").length;
  const nHandle=all.filter(r=>r.ph).length;
  const nPlat=new Set(all.map(r=>r.plat)).size;
  let bar=document.getElementById("acc-demo");
  if(!bar){bar=document.createElement("div");bar.id="acc-demo";bar.className="ad-sample";document.getElementById("acc-dash").before(bar);}
  bar.hidden=!accDemoOn();
  bar.innerHTML=accDemoOn()?'<span><b>Demo view.</b> 10 platforms are shown as connected so you can see the page. Nothing is saved, and it ends when you connect a real account.</span><button type="button" class="ghost small" data-act="toggleAccDemo" data-ev="click">Exit demo</button>':"";
  accTiles("acc-dash",[["Accounts",PLATFORMS.length,"across "+nPlat+(nPlat===1?" platform":" platforms")],["Connected",nConn,nDemo?"plus "+nDemo+" shown as a demo":"of "+PLATFORMS.length+" accounts"],[nRe?"Need reconnecting":"Not connected",nRe||PLATFORMS.length-nConn,nRe?"approve them again":(PLATFORMS.length-nConn?"press Connect on a row":"all connected")],["Need a handle",nHandle,nHandle?"open one and choose Edit details":"all have a handle"]]);
  if(!PLATFORMS.length){document.getElementById("accounts").innerHTML=
    '<div class="empty"><b>No accounts yet.</b> Use Connect account to add the first one, then log its numbers in Analytics.</div>';
    renderNavCounts();return;}
  const order=["connected","reconnect_needed","disconnected"],title={connected:"Connected",reconnect_needed:"Needs reconnecting",disconnected:"Not connected yet"};
  if(accDemoOn())title.connected="Shown as connected (demo)";
  const rowHtml=r=>{const {p,i,plat,ph,st}=r;
    const [cls,txt]=ST_UI[accIsDemo(r)?"demo":st]||ST_UI.disconnected;
    const act=st==="connected"?`<button type="button" class="ghost small" data-act="openAccountPop" data-ev="click" data-args='[${i}]'>Manage</button>`
      :`<button type="button" class="ghost small go" data-act="openAccountPop" data-ev="click" data-args='[${i}]'>${st==="reconnect_needed"?"Reconnect":"Connect"}</button>`;
    return `<div class="acc-row">
   <button type="button" class="acc-id" data-act="openAccountPop" data-ev="click" data-args='[${i}]' aria-label="Open ${esc(p.name)}">${platChip(plat)}<span class="acc-t"><b>${esc(p.name)}</b><span class="${ph?"ph":""}">${ph?"Add the real handle":esc(p.user)}</span></span></button>
   <div class="acc-st">${stDot(cls,txt)}</div>
   <div class="acc-note"><input aria-label="${esc(p.name)} note" placeholder="Add a note" value="${esc(notes[i]||"")}" class="note-input"
       data-act="saveNote" data-ev="change" data-args='[${i},"$this"]' data-act2="rememberPrev" data-ev2="focus" data-args2='["$this"]'></div>
   <div class="acts">${act}</div></div>`;};
  let html="";
  order.forEach(k=>{const g=rows.filter(r=>r.st===k);
    if(!g.length&&!(k==="connected"&&!connF&&!q&&!grp))return;
    html+=`<div class="conn-group${g.length?"":" nogrp"}">${title[k]}<span>${g.length}</span>${g.length?"":'<em>None yet. Press Connect on a row below, or use Connect account.</em>'}</div>`;
    html+=g.map(rowHtml).join("");});
  document.getElementById("accounts").innerHTML=rows.length?html:
   '<div class="empty"><b>No account matches that search.</b> Check the spelling, or clear the search to see every account.</div>';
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
 "Mastodon":["oauth_instance",1,1,1,"You log in on your own server, so the limits depend on it."],
 "Tumblr":["oauth",0,0,0,"Connects for identity. Publishing is not supported yet."],
 "WordPress":["app_password",1,0,0,"Analytics are limited to the post count."],
 "Medium":["manual",0,0,0,"Medium closed integration tokens to new apps. Plan here and publish by hand or by import."],
 "Dev.to":["api_key",1,0,1,""],
 "Hashnode":["api_key",1,0,1,"Needs Hashnode Pro on your publication."],
 "Twitch":["oauth",0,0,1,"Clips and analytics only. Live streams are not posts."]};
const CONNECT_KEY_HELP={
 "Telegram Channel":["Bot token and channel ID","Message @BotFather, create a bot and copy its token. Add the bot as an admin of your channel, then note the channel ID."],
 "Discord":["Bot token and a channel","In the Discord Developer Portal open your app, then Bot, and copy the token. Invite the bot to your server and pick the channel."],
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
  const steps=kind==="login"?["Press Connect. OmniSocial's backend opens "+name+"'s own approval screen.","Log in there and approve access. Your password never enters OmniSocial.","Come back and press Verify connection. It shows Connected only after "+name+" confirms it."]
    :kind==="manual"?["Write and schedule the post in OmniSocial as usual.","When it is due, use Copy post and paste it into "+name+".","Mark the account as connected here so it appears in your lists."]
    :[help?help[1]:"Create the key or token in "+name+"'s developer or account settings.","Press Connect and follow the setup screen it opens. The key is checked with "+name+" and stored encrypted by the backend.","Press Verify connection. It shows Connected only after "+name+" confirms it."];
  return {kind,label,badge,need,steps,can:[["Publish",pub],["Messages",dm],["Analytics",an]],note,def};
}
/* ---- Account and connect pop-ups ---- */
let accPopState={mode:"",i:-1,platform:"",q:""};
function accPopEl(){
  let d=document.getElementById("acc-pop");
  if(!d){d=document.createElement("dialog");d.id="acc-pop";d.className="acc-pop";d.setAttribute("aria-labelledby","acc-pop-title");document.body.appendChild(d);
    d.addEventListener("click",e=>{if(e.target===d){d.close();return;}
      if(e.target.closest("[data-edit-account],[data-delete-account]"))d.close();
      const pb=e.target.closest("[data-pick-platform]");if(pb){accPopState={mode:"add",i:-1,platform:pb.dataset.pickPlatform,q:""};paintAccPop();return;}
      if(e.target.closest("[data-pop-back]")){accPopState={mode:"pick",i:-1,platform:"",q:""};paintAccPop();}});
    d.addEventListener("input",e=>{if(e.target.id==="pop-q"){accPopState.q=e.target.value;const pos=e.target.selectionStart;paintAccPop();const n=document.getElementById("pop-q");if(n){n.focus();n.setSelectionRange(pos,pos);}}});
    d.addEventListener("close",()=>{accPopState.mode="";delete d.dataset.step;});}
  return d;
}
function howCard(name){
  const h=connHow(name);
  return `<section class="acc-how ${h.kind}" aria-label="How ${esc(name)} connects"><div class="acc-how-h"><em class="acc-badge ${h.kind}">${h.badge}</em><b>${esc(h.label)}</b></div>
   <div class="acc-how-n"><span>You need</span><ul>${h.need.map(n=>"<li>"+esc(n)+"</li>").join("")}</ul></div>
   <ol class="acc-how-s">${h.steps.map(t=>"<li>"+esc(t)+"</li>").join("")}</ol>
   <div class="acc-can">${h.can.map(([l,v])=>`<span class="${v?"yes":"no"}"><i aria-hidden="true"></i>${l}</span>`).join("")}</div>${h.note?`<p class="acc-how-note">${esc(h.note)}</p>`:""}</section>`;
}
function paintAccPop(){
  const d=accPopEl(),st=accPopState;let h="";
  const stepKey=st.mode+"|"+st.platform+"|"+st.i,fresh=d.dataset.step!==stepKey;d.dataset.step=stepKey;
  const head=(inner,back)=>`<header class="acc-pop-h">${back?'<button type="button" class="ghost small" data-pop-back aria-label="Back">Back</button>':""}${inner}<button type="button" class="acc-pop-x" data-act="closeAccPop" data-ev="click" aria-label="Close">&times;</button></header>`;
  if(st.mode==="account"){
    const p=PLATFORMS[st.i];if(!p){d.close();return;}
    const r=accRow(p,st.i),demoRow=accIsDemo({...r,st:accState(r)});r.st=accReal(r);const c=connFor(r.plat,p.user),info=PLATFORM_DEFS.find(x=>x.name===r.plat)||{};
    const [cls,txt]=ST_UI[r.st]||ST_UI.disconnected,url=profileUrl(p);
    const facts=[info.hint,c&&c.connected_at?"Connected "+String(c.connected_at).slice(0,10):"",c&&c.token_expires_at?"Token expires "+String(c.token_expires_at).slice(0,10):"",demoRow?"Shown as connected in the demo. It is not a real connection yet.":r.st==="connected"&&!backend.token?"Marked connected in this browser only. Log in to the backend so it can confirm with the platform.":""].filter(Boolean);
    h=head(`<span class="acc-pop-id">${platChip(r.plat)}<span><b id="acc-pop-title">${esc(p.name)}</b><small class="${r.ph?"ph":""}">${r.ph?"Add the real handle":esc(p.user)}</small></span></span>`)+
      `<div class="acc-pop-b"><div class="acc-pop-st">${stDot(cls,txt)}</div>${facts.length?'<ul class="acc-pop-f">'+facts.map(f=>"<li>"+esc(f)+"</li>").join("")+"</ul>":""}
      ${r.st==="connected"?"":howCard(r.plat)}<div class="acc-pop-a">${r.st==="connected"?`<button type="button" class="ghost danger" data-act="popDisconnect" data-ev="click" data-args='[${st.i}]'>Disconnect</button>`:`<button type="button" class="btn" data-act="popConnect" data-ev="click" data-args='[${st.i}]'>${r.st==="reconnect_needed"?"Reconnect":connHow(r.plat).kind==="manual"?"Mark as connected":"Connect"}</button>${r.st==="reconnect_needed"?`<button type="button" class="ghost danger" data-act="popDisconnect" data-ev="click" data-args='[${st.i}]'>Disconnect</button>`:""}`}
      <button type="button" class="ghost" data-edit-account="${st.i}">Edit details</button>${url?`<a class="ghost" href="${esc(url)}" target="_blank" rel="noopener noreferrer">Open profile</a>`:""}</div></div>
      <footer class="acc-pop-f2"><button type="button" class="plain danger" data-delete-account="${st.i}">Delete this account</button><span>Removes it from OmniSocial only. Your real account is not touched.</span></footer>`;
  }else if(st.mode==="pick"){
    const q=searchFold(st.q||"");
    const list=PLATFORM_DEFS.filter(x=>!q||searchFold(x.name).includes(q));
    h=head('<b id="acc-pop-title">Connect an account</b>')+`<div class="acc-pop-b"><p class="sub">Choose the platform first. You approve access on the platform's own screen; your password never enters OmniSocial.</p>
      <input id="pop-q" type="search" autocomplete="off" aria-label="Search platforms" placeholder="Search platforms" value="${esc(st.q||"")}">
      <div class="acc-pop-grid">${list.map(x=>{const n=PLATFORMS.filter(p=>basePlatform(p.name)===x.name).length;const hw=connHow(x.name);return `<button type="button" class="acc-pick" data-pick-platform="${esc(x.name)}">${platChip(x.name)}<span><b>${esc(x.name)}</b><small>${n?plural(n,"account","accounts"):"none yet"}</small></span><em class="acc-badge ${hw.kind}">${hw.badge}</em></button>`;}).join("")||'<div class="empty">No platform matches that name.</div>'}</div></div>`;
  }else if(st.mode==="add"){
    const pl=st.platform,mine=PLATFORMS.map((p,i)=>({p,i,r:accRow(p,i)})).filter(x=>x.r.plat===pl);
    h=head(`<span class="acc-pop-id">${platChip(pl)}<span><b id="acc-pop-title">Connect ${esc(pl)}</b><small>Pick an account below or add a new handle</small></span></span>`,true)+
      `<div class="acc-pop-b">${howCard(pl)}${mine.length?'<div class="acc-pop-list">'+mine.map(({p,i,r})=>{r.st=accReal(r);const [cls,txt]=ST_UI[r.st]||ST_UI.disconnected;return `<div class="acc-pop-row"><span class="acc-t"><b>${esc(p.name)}</b><span>${r.ph?"Add the real handle":esc(p.user)}</span></span>${stDot(cls,txt)}${r.st==="connected"?`<button type="button" class="ghost small" data-act="openAccountPop" data-ev="click" data-args='[${i}]'>Manage</button>`:`<button type="button" class="ghost small go" data-act="popConnect" data-ev="click" data-args='[${i}]'>${r.st==="reconnect_needed"?"Reconnect":"Connect"}</button>`}</div>`;}).join("")+"</div>":""}
      <label class="flabel" for="pop-handle">${mine.length?"Or add a new handle":"Account handle"}</label>
      <div class="acc-pop-new"><input id="pop-handle" autocomplete="off" spellcheck="false" placeholder="@brand" aria-label="New account handle"><button type="button" class="btn" data-act="popAddConnect" data-ev="click" data-args='["${escArg(pl)}"]'>Add and connect</button></div></div>`;
  }
  d.innerHTML=h;
  if(fresh){const b=d.querySelector(".acc-pop-b");if(b)b.classList.add("fresh");}
}
function showAccPop(state){accPopState=state;const d=accPopEl();paintAccPop();if(!d.open)d.showModal();
  const f=d.querySelector("#pop-q,#pop-handle,.acc-pop-a .btn,.acc-pop-a button");if(f)f.focus({preventScroll:true});}
function openAccountPop(i){showAccPop({mode:"account",i:+i,platform:"",q:""});}
function openConnectPop(){showAccPop({mode:"pick",i:-1,platform:"",q:""});}
function closeAccPop(){const d=document.getElementById("acc-pop");if(d&&d.open)d.close();}
function popConnect(i){const p=PLATFORMS[+i];if(!p)return;closeAccPop();return connectPlatform(basePlatform(p.name),p.user,null);}
function popDisconnect(i){const p=PLATFORMS[+i];if(!p)return;closeAccPop();return disconnectPlatform(basePlatform(p.name),p.user,null);}
async function popAddConnect(platform){
  const inp=document.getElementById("pop-handle"),handle=(inp&&inp.value||"").trim();
  if(!handle)return toast("Enter the account handle first");
  document.getElementById("acc-add-platform").value=platform;document.getElementById("acc-add-handles").value=handle;
  document.getElementById("acc-add-submit").click();
  const p=PLATFORMS.find(x=>basePlatform(x.name)===platform&&normHandle(x.user)===normHandle(handle));
  if(!p)return; /* the add step already explained why (invalid or already listed) */
  closeAccPop();return connectPlatform(platform,p.user,null);
}
let connections=[],myRole="",workspaceId=null,teamMembers=[],workspaces=[],auditLog=[];
let loadSeq={connections:0,team:0,queue:0,merge:0}; /* Cycle 12 (338): purana jawab naye ko nahi dabata */
// Cycle 11 (321): record mein code nahi, saaf Roman Urdu likha ata hai
const AUDIT_LABEL={"workspace.created":"Workspace created","workspace.renamed":"Workspace renamed","team.left":"Member left the team", /* Cycle 33 (823) */"team.invited":"Invite sent","team.joined":"Team joined","team.role_changed":"Role changed","team.removed":"Member removed","connection.started":"Connection started","connection.connected":"Account connected","connection.disconnected":"Account disconnected","connection.expired":"Token expired","connection.reconnect_needed":"Reconnect needed","connection.refreshed":"Token refreshed","connection.refresh_failed":"Token refresh failed","connection.unverified":"Connection not confirmed","post.approved":"Post approved","post.shared":"Share link created","post.share_approve":"Client approved","post.share_changes":"Client requested changes","post.share_comment":"Client commented"};
/* Cycle 13 (358): '@handle' aur 'handle' aik hi account hai */
const normHandle=h=>String(h||"").trim().replace(/^@+/,"").normalize("NFC").toLowerCase(); /* Cycle 25 (663) */ /* Cycle 21 (558) */
const connFor=(platform,handle)=>connections.find(c=>c.platform===platform&&normHandle(c.handle)===normHandle(handle));
function connectRows(){
  const rows=PLATFORMS.map(p=>({platform:basePlatform(p.name),handle:p.user,label:p.name}));
  connections.forEach(c=>{
    if(!rows.some(r=>r.platform===c.platform&&normHandle(r.handle)===normHandle(c.handle)))
      rows.push({platform:c.platform,handle:c.handle,label:c.platform});
  });
  return rows;
}
function connStatus(row){
  const c=connFor(row.platform,row.handle);
  if(c)return c.status;
  if(backend.token)return "disconnected";
  return isConnectedAccount(row.platform,row.handle)?"connected":"disconnected";
}
function renderConnect(){
  document.getElementById("conn-login").hidden=!!backend.token;
  const allRows=connectRows();
  const done=allRows.filter(r=>connStatus(r)==="connected").length;
  const need=allRows.filter(r=>connStatus(r)==="reconnect_needed").length;
  document.getElementById("connect-summary").textContent=
    (backend.token?"Backend confirmed. ":"")+
    done+" / "+allRows.length+" connected."+(need?" "+need+" to reconnect.":"")+(connections.some(c=>c.expiry_state==="expiring_soon")?" Some tokens expire soon.":"")
    +(window._lastPublish?" Last published: "+window._lastPublish+".":"");
  const label={connected:backend.token?"Connected":"Marked connected",reconnect_needed:"Reconnect",pending:"Connection incomplete",disconnected:"Not connected"};
  const q=searchFold((document.getElementById("conn-search")?.value||"").trim()); /* Cycle 26 (682) */
  const f=document.getElementById("conn-filter")?.value||"";
  const rank={connected:0,reconnect_needed:1,pending:2,disconnected:3};
  const rows=allRows
    .filter(r=>{const c=connFor(r.platform,r.handle);const info=PLATFORM_DEFS.find(x=>x.name===r.platform)||{};
      return (!q||searchFold([r.platform,r.handle,r.label,connStatus(r),label[connStatus(r)]||"",c?c.provider:"",info.hint||"",info.mcp||""].join(" ")) /* Cycle 32 (811) */.includes(q) /* Cycle 26 (682) */) /* Cycle 18 (492) */
      &&(!f||connStatus(r)===f||(f==="disconnected"&&connStatus(r)==="pending"));})
    .slice().sort((a,b)=>rank[connStatus(a)]-rank[connStatus(b)]||a.platform.localeCompare(b.platform)||a.handle.localeCompare(b.handle));
  const cc=document.getElementById("conn-count");if(cc)cc.textContent=rows.length===allRows.length?allRows.length+" listed":rows.length+" of "+allRows.length+" shown";
  const groupLabel={connected:"Connected",reconnect_needed:"Needs reconnecting",pending:"Connection incomplete",disconnected:"Not connected yet"};
  const sec=document.getElementById("s-connect");
  if(sec&&!document.getElementById("conn-dash")){const d=document.createElement("div");d.id="conn-dash";d.className="conn-dash";const p=sec.querySelector(".panel.mb6");p.before(d);p.classList.add("conn-links");}
  {const tot=allRows.length,rec=need,off=tot-done-need,pct=tot?Math.round(done/tot*100):0;
   const dd=document.getElementById("conn-dash");
   if(dd)dd.innerHTML='<div class="ad-kpis">'+[["Connected",done,"of "+tot+" accounts"],["Need reconnecting",rec,rec?"approve them again":"nothing to renew"],["Not connected yet",off,off?"pick one and press Connect":"all done"]].map(([l,v,t])=>`<div class="ad-kpi"><span class="ad-kl">${l}</span><b class="ad-kv">${v}</b><span class="ad-delta flat">${t}</span></div>`).join("")+`<div class="ad-kpi conn-prog"><span class="ad-kl">Progress</span><b class="ad-kv">${pct}%</b><i class="conn-bar" aria-hidden="true"><i data-dyn="width:${pct}%"></i></i></div></div>`;}
  const counts={};rows.forEach(r=>{const k=connStatus(r);counts[k]=(counts[k]||0)+1;});
  let lastGroup=null;
  document.getElementById("connect-list").innerHTML=rows.length?rows.map(r=>{
    const st=connStatus(r),c=connFor(r.platform,r.handle);
    const info=PLATFORM_DEFS.find(x=>x.name===r.platform)||{};
    const acts=st==="connected"
      ? `<button type="button" class="ghost small danger" data-act="disconnectPlatform" data-ev="click" data-args='["${escArg(r.platform)}","${escArg(r.handle)}","$this"]'>Disconnect</button>`
      : st==="reconnect_needed"||st==="pending"
        ? `<button type="button" class="btn small" data-act="connectPlatform" data-ev="click" data-args='["${escArg(r.platform)}","${escArg(r.handle)}","$this"]'>Reconnect</button><button type="button" class="ghost small danger" data-act="disconnectPlatform" data-ev="click" data-args='["${escArg(r.platform)}","${escArg(r.handle)}","$this"]'>Disconnect</button>`
        : `<button type="button" class="ghost small go" data-act="connectPlatform" data-ev="click" data-args='["${escArg(r.platform)}","${escArg(r.handle)}","$this"]'>Connect</button>`;
    const head=st!==lastGroup?`<div class="conn-group">${groupLabel[st]||esc(st)}<span>${counts[st]||0}</span></div>`:"";lastGroup=st;
    const stHtml=stDot(st==="connected"?"ok":st==="disconnected"?"off":"warn",label[st]||esc(st))+(c&&c.pending_reconnect?'<small>previous connection still active</small>':"")+(c&&c.expiry_state==="expiring_soon"?'<small>token expires soon</small>':"");
    const sub=[info.hint||"",c&&c.connected_at?"connected "+String(c.connected_at).slice(0,10):"",c&&c.token_expires_at?"expires "+String(c.token_expires_at).slice(0,10):""].filter(Boolean).map(esc).join(" · ");
    return head+`<div class="acc-row conn-row">
   <div class="acc-id">${platChip(r.platform)}<div class="acc-t"><b>${esc(r.label)}</b><span>${esc(r.handle)}</span></div></div>
   <div class="acc-st">${stHtml}</div><div class="acc-note acc-sub">${sub}</div>
   <div class="acts">${acts}</div></div>`;}).join("")
    :'<div class="empty"><b>No accounts found.</b> Check the name or set the filter to All platforms.</div>';
  renderNavCounts();renderBestTimes();renderAccounts(); /* the Accounts list shows the same connection state */
}
async function loadConnections(){
  const seq=++loadSeq.connections;
  if(!backend.token){connections=[];renderConnect();renderAccountSelect();return;}
  document.getElementById("connect-list").innerHTML=skeletonRows();
  try{
    if(!workspaceId)await loadWorkspaces();
    if(seq!==loadSeq.connections)return;
    const askedWs=workspaceId;
    const d=await beFetch("/api/connections"+(askedWs?"?workspace_id="+askedWs:""));
    /* Cycle 13 (356): jawab anay tak workspace badal gaya ho to
       purana jawab naye workspace par nahi lagta */
    if(seq!==loadSeq.connections||workspaceId!==askedWs)return;
    connections=d.connections||[];myRole=d.role||myRole;workspaceId=d.workspace_id||workspaceId;
    const prevConn=Object.assign({},connected);
    connections.forEach(c=>{connected[connKey(c.platform,c.handle)]=c.status==="connected";});
    if(!store.set("sm-connected",connected))connected=prevConn;
  }catch(e){if(seq!==loadSeq.connections)return;renderConnect();
    document.getElementById("connect-list").innerHTML=errorRow("Connections could not be loaded.",e.message,"loadConnections");
    return;}
  renderConnect();renderAccountSelect();
}
async function addAccountConnect(btn){
  const platInput=await askPrompt("Enter a platform name, e.g. Instagram or TikTok","");
  if(platInput===null)return;
  const plat=resolvePlatform(platInput);
  if(!plat)return toast("Platform not recognised. Enter the name as it appears in the list");
  const handleInput=await askPrompt(plat+" — enter another account handle","");
  if(handleInput===null)return;
  const handle=handleInput.trim();
  if(!handle)return toast("Enter a handle");
  await connectPlatform(plat,handle,btn);
}
async function connectPlatform(name,presetHandle,btn){
  /* The platform screen opens from a link inside the confirm dialog, so a pop-up blocker can never stop it. */
  const handleInput=await askPrompt(name+" — enter the account handle, e.g. @pixel_2tech",isPlaceholderHandle(presetHandle)?"":(presetHandle||""));
  if(handleInput===null)return;
  const handle=normHandle40(handleInput.trim()); /* Cycle 40 (957) */
  if(!handle){return toast("Enter a handle. The account cannot be identified without one");}
  if(charCount(handle)>120) /* Cycle 18 (490) */{return toast("Keep the handle within 120 characters");} /* Cycle 12 (341) */
  if(/:\/\//.test(handle)||/\.(com|net|org|io|social)\//i.test(handle)||badHandleShape(handle)||/^@+$/.test(handle)||invisibleHandle(handle)){return toast("Enter only the username, not a full profile link or a handle with unusual characters. E.g. @pixel_2tech");} /* Cycle 15 (422) + Cycle 37 (901) */
  const info=PLATFORM_DEFS.find(p=>p.name===name)||{};
  const MANUAL_ONLY=new Set(["Facebook Group","Snapchat","Medium"]);
  const provider=MANUAL_ONLY.has(name)||/manual/i.test(info.mcp||"")?"manual":"native"; /* Own system only: no third-party connect service. */
  if(provider==="manual")return toast(name+" is manual only — copy the post from the queue and publish it directly in "+name+".");
  if(btn)btn.disabled=true;
  try{
    if(!backend.token){
      /* Cycle 24 (643): manual platform par Facebook Groups nahi
         khulta. Wahan khud connect karo, yahan sirf nishaan lagta hai. */
      if(await askConfirm(name+" "+handle+" connected in its own app or site? Selecting OK only marks it here. The backend check with the platform happens after backend login.")){
        const key=connKey(name,handle),prev=connected[key];connected[key]=true;
        if(!store.set("sm-connected",connected)){connected[key]=prev;renderConnect();return;}
        renderConnect();renderAccountSelect();toast(handle+" marked in this browser only. Log in to the backend so it can confirm the account with the platform");
      }
      return;
    }
    if(!workspaceId)await loadWorkspaces();
    const start=await beFetch("/api/connections/start",{method:"POST",body:JSON.stringify({platform:name,handle:handle,provider:provider,workspace_id:workspaceId||undefined})});
    const setupUrl=/^https:\/\//.test(start.connect_url||"")?start.connect_url:"";
    if(!(await askConfirm("Open the platform screen and approve access for "+name+" "+handle+", then select Verify connection here. OmniSocial's backend will mark it Connected only after checking with the platform.",{href:setupUrl,okLabel:"Verify connection"}))){
      toast("Connection not finished, so the previous status stands. Start Connect again when ready");
      await loadConnections();return;
    }
    await beFetch("/api/connections/complete",{method:"POST",body:JSON.stringify({connection_id:start.connection_id,state:start.state}) /* Cycle 23 (606): handle provider pehchan nahi hai */});
    await loadConnections();toast(handle+" connected. OmniSocial's backend confirmed it with the platform");
  }catch(e){
    toast("Connection could not be confirmed: "+e.message);
    await loadConnections();
  }finally{if(btn)btn.disabled=false;}
}
async function disconnectPlatform(name,handle,btn,skipConfirm){
  if(!skipConfirm&&!(await askConfirm("Disconnect "+name+" "+handle+"? Only this account will be disconnected. Others will keep working. The token will be deleted immediately.")))return;
  if(btn)btn.disabled=true;
  try{
    const c=connFor(name,handle);
    /* Cycle 13 (357): backend login ho aur connection yahan load hi
       na hua ho to sirf local nishaan hata kar "disconnect ho gaya"
       kehna jhoot tha, server par account connected rehta tha */
    if(backend.token&&!c){
      await loadConnections();
      if(!connFor(name,handle))return toast("This connection was not found on the server. Load the Connect section and try again");
      return disconnectPlatform(name,handle,btn,true); /* Cycle 14 (386): confirm dobara nahi */
    }
    if(backend.token&&c){
      await beFetch("/api/connections/"+c.id,{method:"DELETE"});
    }
    const key=connKey(name,handle),prevD=connected[key];connected[key]=false;
    if(!store.set("sm-connected",connected)){connected[key]=prevD;renderConnect();return;}
    await loadConnections();toast(handle+" disconnected");
  }catch(e){toast("Could not disconnect: "+e.message);}
  finally{if(btn)btn.disabled=false;}
}
/* Cycle 14 (385): owner ko neeche karna bhi UI se hota hai */
function renderTeam(){renderEmployees();
  const el=document.getElementById("team-list");if(!el)return;
  const st=document.getElementById("team-status");
  if(!backend.token){
    st.textContent="Backend login required. Add the backend address and log in in Settings, then your team will appear here.";
    el.innerHTML='<div class="empty"><b>Team work needs the backend.</b> Log in under Settings, then invite members here.<div class="emptyact"><button type="button" class="ghost" data-act="openSection" data-ev="click" data-args=\'[\"library\"]\'>Log in to backend</button></div></div>';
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
        result_reach:+x.result_reach||0,result_saves:+x.result_saves||0,result_clicks:+x.result_clicks||0};
      const existing=posts.find(p=>p.server_id===x.id);
      if(existing){
        const before=JSON.stringify(existing);
        Object.assign(existing,local);
        if(JSON.stringify(existing)!==before)changed=true;
      }
      else{posts.push(Object.assign({id:uid()},local));changed=true;}
    });
    if(changed&&store.set("sm-posts",posts)){renderPosts();renderDash();}
  }catch(e){/* team posts na ayen to local queue waisi hi chalti hai */}
}
async function loadPublishQueue(){
  const seq=++loadSeq.queue;
  const el=document.getElementById("publish-queue");if(!el)return;
  if(!backend.token){
    el.innerHTML='<div class="empty"><b>Log in to see publishing status.</b> Until an account connection is confirmed, posts go out by copy-paste and there is no scheduler record to show.<div class="emptyact"><button type="button" class="ghost" data-act="openSection" data-ev="click" data-args=\'[\"library\"]\'>Log in to backend</button></div></div>';
    return;
  }
  try{
    const d=await beFetch("/api/queue");
    if(seq!==loadSeq.queue)return;
    const rows=d.queue||[];
    const lastPub=rows.find(q=>q.state==="published");
    window._lastPublish=lastPub?String(lastPub.processed_at||lastPub.due_at||"").slice(0,16):"";
    const label={published:"Published",copy_paste:"Copy-paste",failed:"Failed",queued:"Queued"};
    el.innerHTML=rows.length?rows.slice(0,20).map(q=>`<div class="item"><div class="main">
      <div class="meta"><span>${esc(q.platform)}${q.account?" — "+esc(q.account):""}</span><span>${esc(q.due_at||"")}</span>
      <span class="badge ${q.state==="published"?"posted":q.state==="failed"?"due":"ready"}">${label[q.state]||esc(q.state)}</span></div>
      <div class="text">${esc(sliceChars(String(q.text||""),120))}</div>
      ${q.detail?`<div class="desc">${esc(q.detail)}</div>`:""}</div>
      ${q.state==="failed"?`<div class="acts"><button type="button" class="plain" data-act="retryPublish" data-ev="click" data-args='[${serverId(q.post_id)},"$this"]'>Requeue</button></div>`:""}</div>`).join("")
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
    teamMembers=d.members||[];myRole=d.role||myRole;
    document.getElementById("team-ws-name").textContent=d.workspace.name+" (workspace "+d.workspace.id+")";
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
  if(!name)return toast("Enter a workspace name");
  if(!backend.token)return toast("Log in to the backend in Settings first");
  try{const d=await beFetch("/api/workspaces",{method:"POST",body:JSON.stringify({name:name})});
    workspaceId=d.workspace.id;try{localStorage.setItem("sm-workspace-id",String(workspaceId))}catch(e){}document.getElementById("team-new-ws").value="";
    await loadTeam();await loadConnections();toast("Workspace created: "+name);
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
  if(!/^\d+$/.test(wsId))return toast("Enter the workspace number using numbers only");
  const token=document.getElementById("team-accept-token").value.trim();
  if(!wsId||!token)return toast("Enter both the workspace number and token");
  if(!backend.token)return toast("Log in to the backend in Settings first, using your own email");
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
  if(role==="owner"&&!(await askConfirm("Make this person an owner? They will become a workspace owner and you will remain an owner too."))){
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

function addOutreach(){
  const brandEl=document.getElementById("o-brand");
  const brand=normBrand(brandEl.value);
  if(!brand)return toast(/\/|:\/\//.test(brandEl.value)?"Enter a brand name or @handle, not a full link":"Enter a brand name"); /* Cycle 34 (841) */
  if(charCount(brand)>120||charCount(preserveText(document.getElementById("o-issue").value))>1000 /* Cycle 32 (799) */) /* Cycle 18 (490) */
    return toast("Keep the brand within 120 characters and the website issue within 1,000"); /* Cycle 14 (384) */
  if(brand.startsWith("@")&&badHandleShape(brand))return toast("Enter only an @handle or name for the brand. Handles with unusual characters are not accepted"); /* Cycle 37 (901) */
  if(hasBadChars(brandEl.value)||hasBadChars(document.getElementById("o-issue").value)) /* Cycle 36 (878) */
    return toast("The brand or website issue contains hidden control characters. Paste plain text");
  // Cycle 7 (225): duplicate brand add nahi hota. Pehle confirm par
  // add ho jata tha, phir backend sync poora ruk jata tha.
  if(outreach.some(x=>normSearch(normBrand(x.brand))===normSearch(brand))) /* Cycle 27 (705) */
    return toast(brand+" is already in the list and was not added again");
  const dateEl=document.getElementById("o-date");
  const today=(dateEl&&dateEl.value)||karachiDate();
  if(!validDate(today)||today>karachiDate())return toast("Enter a DM date of today or earlier"); /* Cycle 21 (562) */
  if(outreach.length>=5000)return toast("Brands are at the 5,000 limit. Delete some old ones first"); /* Cycle 34 (853) */
  outreach.push({id:uid(),brand:brand,from:document.getElementById("o-from").value,
    date:today,status:"sent",statusDate:today,statusDates:{sent:today},
    website_issue:preserveText(document.getElementById("o-issue").value),note:"",reply:"",next_action:""}); /* Cycle 32 (799) */
  if(!store.set("sm-outreach",outreach)){outreach.pop();return;}
  brandEl.value="";document.getElementById("o-issue").value="";
  if(dateEl)dateEl.value=karachiDate();
  renderOutreach();renderDash();brandEl.focus();
  toast(brand+" added. DM sent");
}
function outreachHTML(o){
  const days=daysSince(o.date);
  const due=isDue(o)?(o.status==="sent"?"Follow-up 1 due":"Follow-up 2 due"):"";
  const badgeCls=o.status==="replied"?"posted":o.status==="closed"?"closed":"ready";
  return `<div class="item">${avaChip(o.brand)}<div class="main">
    <div class="meta"><span>${o.from?esc(o.from)+" sent":"account not set"}</span><span>DM: ${esc(o.date)}</span><span>${days===0?"today":plural(days,"day ago","days ago")}</span>
    <span class="badge ${badgeCls}">${OUT_LABEL[o.status]||esc(o.status)}</span>
    <span>${esc(OUT_LABEL[o.status]||o.status)}: ${esc(o.statusDate||o.date)}</span>
    ${due?`<span class="badge due">${due}</span>`:""}</div>
    <div class="text">${esc(o.brand)}</div>
    ${o.website_issue?`<div class="desc mt2">Website issue: ${esc(o.website_issue)}</div>`:""}
    ${o.note?`<div class="desc mt2">Note: ${esc(o.note)}</div>`:""}
    ${o.reply?`<div class="desc mt2">Reply: ${esc(o.reply)}</div>`:""}
    ${o.next_action?`<div class="desc mt2">Next action: ${esc(o.next_action)}</div>`:""}</div>
  <div class="acts">
    <select aria-label="${esc(o.brand)} status" data-fkey="out-status-${numId(o.id)}" data-act="setOutreachStatus" data-ev="change" data-args='[${numId(o.id)},"$value"]' class="wauto">
      ${OUT_ORDER.map(k=>`<option value="${k}"${o.status===k?" selected":""}>${OUT_LABEL[k]}</option>`).join("")}
    </select>
    ${kebabMenu(o.brand+": more actions",[["Change DM date","editOutreachDate","["+numId(o.id)+"]"],["Add note","editOutreachNote","["+numId(o.id)+"]"],["Delete","delOutreach","["+numId(o.id)+"]",true]])}</div></div>`;
}
function renderOutreach(){
  const el=document.getElementById("outreach-list");
  const q=searchFold(((document.getElementById("o-search")||{}).value||"").trim()).replace(/^@+/,""); /* Cycle 21 (558) + Cycle 26 (682) */
  const f=(document.getElementById("o-filter")||{}).value||"";
  const sort=(document.getElementById("o-sort")||{}).value||"due";
  let list=[...outreach].filter(o=>(!q||searchFold(o.brand) /* Cycle 32 (811) */.replace(/^@+/,"").includes(q)||searchFold(String(o.from||"")) /* Cycle 32 (811) */.includes(q) /* Cycle 26 (682) */||searchFold([o.website_issue,o.note,o.reply,o.next_action,OUT_LABEL[o.status]||"",o.date||"",o.statusDate||""].join(" ")) /* Cycle 32 (811) */.includes(q) /* Cycle 26 (682) */) /* Cycle 16 (442) + Cycle 18 (492) */&&(!f||(f==="due"?isDue(o):o.status===f)));
  if(sort==="new")list.sort((a,b)=>b.id-a.id);
  else if(sort==="old")list.sort((a,b)=>a.id-b.id);
  else if(sort==="brand")list.sort((a,b)=>a.brand.localeCompare(b.brand)||a.id-b.id); /* Cycle 18 (491) */
  else list.sort((a,b)=>(isDue(b)-isDue(a))||(a.date<b.date?-1:a.date>b.date?1:b.id-a.id));
  const shownOut=list.slice(0,200); /* Cycle 34 (853): 5,000 card mobile par nahi bantay */
  setCount("o-count",shownOut.length+" / "+plural(outreach.length,"brand","brands")+" shown"+(list.length>shownOut.length?", use search or filters to find the rest":""));
  el.innerHTML=list.length?shownOut.map(outreachHTML).join(""):
    outreach.length?'<div class="empty"><b>No brand matches this search or filter.</b> Clear the search, or set the filter to All statuses.</div>':
    '<div class="empty"><b>No brands logged yet.</b> Add the first brand above, with the date you sent the DM.</div>';
  renderInbox();
}
async function editOutreachNote(id){const o=outreach.find(x=>x.id===id);if(!o)return;
  const issue=await askPrompt("Main website issue for "+o.brand,o.website_issue||"");if(issue===null)return;
  const note=await askPrompt("Note (to remember)",o.note||"");if(note===null)return;
  const reply=await askPrompt("Reply received, if any",o.reply||"");if(reply===null)return;
  const next=await askPrompt("Next action",o.next_action||"");if(next===null)return;
  /* Cycle 15 (416): lambi baat chup chaap kat-ti nahi, saaf mana hai */
  if(charCount(preserveText(issue))>1000||charCount(preserveText(note))>1000||charCount(preserveText(reply))>1000||charCount(preserveText(next))>500) /* Cycle 32 (799) */ /* Cycle 18 (490) */
    return toast("Keep the website issue, note and reply within 1,000 characters and the next action within 500. Nothing was saved.");
  if([issue,note,reply,next].some(hasBadChars)) /* Cycle 36 (878) */
    return toast("This contains hidden control characters. Paste plain text. Nothing was saved.");
  const before=JSON.parse(JSON.stringify(o));
  o.website_issue=preserveText(issue);o.note=preserveText(note); /* Cycle 32 (799) */
  o.reply=preserveText(reply);o.next_action=preserveText(next);
  if(!store.set("sm-outreach",outreach)){Object.assign(o,before);return;}
  renderOutreach();renderDash();toast("Note saved");}
async function cycleOutreach(id){const o=outreach.find(x=>x.id===id);if(!o)return toast("This brand no longer exists");
  const before=JSON.parse(JSON.stringify(o));
  const today=karachiDate(); /* Cycle 21 (562) */
  let next;
  if(o.status==="closed"){
    if(!(await askConfirm(o.brand+" is closed. Send a new DM and start a new attempt? Dates will reset to the new attempt; old dates will not be kept.")))return; /* Cycle 17 (470) */
    next="sent";
  }else next=OUT_ORDER[OUT_ORDER.indexOf(o.status)+1];
  o.status=next;o.statusDate=today;
  if(!o.statusDates||typeof o.statusDates!=="object")o.statusDates={sent:o.date};
  /* Cycle 30 (754): band brand dobara shuru ho to purani
     follow-up/jawab tareekhein saaf hoti hain, warna sync girta tha */
  if(next==="sent"){o.date=today;o.statusDates={sent:today};}
  else o.statusDates[next]=today;
  if(!store.set("sm-outreach",outreach)){Object.assign(o,before);return;}
  preserveFocus(()=>{renderOutreach();renderDash();});
  toast(o.brand+": "+OUT_LABEL[next]+" ("+today+")");
}
async function setOutreachStatus(id,status){
  const o=outreach.find(x=>x.id===id);if(!o)return toast("This brand no longer exists");
  if(!OUT_ORDER.includes(status)||o.status===status){renderOutreach();return;}
  const before=JSON.parse(JSON.stringify(o));
  const today=karachiDate(); /* Cycle 21 (562) */
  const wasClosed=o.status==="closed";
  if(o.status==="closed"&&status==="sent"
    &&!(await askConfirm(o.brand+" was closed. Send a new DM and start a new attempt? Dates will reset to the new attempt."))){
    renderOutreach();return;}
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
  const val=await askPrompt("When was the DM sent to "+o.brand+"? Use this format: 2026-12-09",o.date);
  if(val===null)return;
  const ds=val.trim();
  if(!validDate(ds))return toast("Enter a valid date, e.g. 2026-12-09");
  if(ds>karachiDate())return toast("The DM date cannot be in the future"); /* Cycle 21 (562) */
  /* Cycle 21 (561): DM tareekh follow-up/jawab se aagay nahi jati */
  const laterDates=o.statusDates?Object.entries(o.statusDates).filter(([k,v])=>k!=="sent"&&validDate(v)).map(([,v])=>v):[];
  if(laterDates.some(v=>ds>v))return toast("The DM date must be before the follow-up or reply date");
  const before=JSON.parse(JSON.stringify(o));
  o.date=ds;
  if(!o.statusDates||typeof o.statusDates!=="object")o.statusDates={};
  o.statusDates.sent=ds;
  if(o.status==="sent")o.statusDate=ds;
  if(!store.set("sm-outreach",outreach)){Object.assign(o,before);return;}
  renderOutreach();renderDash();
  toast("DM date for "+o.brand+" set to "+ds+". Follow-ups will be calculated from this date.");
}
function delOutreach(id){const i=outreach.findIndex(x=>x.id===id);if(i<0)return;
  const removed=outreach[i];outreach.splice(i,1);
  if(!store.set("sm-outreach",outreach)){outreach.splice(i,0,removed);return;}
  preserveFocus(()=>{renderOutreach();renderDash();});
  toast("Brand deleted",()=>{outreach.splice(Math.min(i,outreach.length),0,removed);
    if(store.set("sm-outreach",outreach)){renderOutreach();renderDash();}});}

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
function addInbox(){
  const msgEl=document.getElementById("in-message");
  const message=msgEl.value; /* Cycle 32 (799) */
  if(!hasVisible(message))return toast("Enter the message they sent"); /* Cycle 30 (753) */
  if(charCount(message)>5000||charCount(document.getElementById("in-sender").value.trim())>120) /* Cycle 18 (490) */
    return toast("Keep the message within 5,000 characters and the sender name within 120"); /* Cycle 14 (384) */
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
  if(inbox.length>=5000)return toast("Inbox is at the 5,000-message limit. Delete some older messages first."); /* Cycle 34 (853) */
  inbox.unshift({id:uid(),platform:document.getElementById("in-platform").value,
    account:inAccount,sender:document.getElementById("in-sender").value.trim(),
    message:message,kind:(document.getElementById("in-kind")||{}).value==="comment"?"comment":"dm",reply:"",status:"new",received_at:karachiDate()}); /* Cycle 21 (562) */
  if(!store.set("sm-inbox",inbox)){inbox.shift();return;}
  const added=inbox[0];
  msgEl.value="";document.getElementById("in-sender").value="";
  const addDet=document.getElementById("in-add");if(addDet)addDet.open=false;
  const addBtn=document.getElementById("in-log-toggle");if(addBtn)addBtn.setAttribute("aria-expanded","false");
  if(!inboxIsMobile())inboxOpen[added.kind==="comment"?"comment":"dm"]=added.id;
  renderInbox();renderNavCounts();toast(added.kind==="comment"?"Added to Comments":"Added to Messages");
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
const inboxPlat={dm:"",comment:""};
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
  dm:["Thanks! Sending details now.","Let's schedule a quick call.","Got it — will update you today."],
  comment:["Thank you so much! 🙌","Sent you the details in DM!","Appreciate the love! ❤️"]
};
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
function inboxRowHTML(x,kind,isActive){
  const reEmoji=reactionEmoji(x.reaction),reLbl=reactionLabel(x.platform,x.reaction,kind);
  const statusPill=x.status==="replied"||x.status==="closed"?inboxBadge(x):"";
  return `<button type="button" class="inbox-item${x.status==="new"?" unread":""}${isActive?" active":""}" data-id="${numId(x.id)}" data-act="openInboxChat" data-ev="click" data-args='[${numId(x.id)},"${kind}"]'${isActive?' aria-current="true"':""} aria-label="Open conversation with ${esc(x.sender||x.platform)}">
    <span class="inbox-item-ava">${avaChip(x.sender||x.platform)}<span class="inbox-item-plat-badge" aria-hidden="true">${platChip(x.platform)}</span></span>
    <span class="inbox-item-main">
      <span class="inbox-item-top"><span class="inbox-item-sender"><b>${esc(x.sender||"Unknown sender")}</b>${x.status==="new"?'<span class="inbox-unread-dot" aria-label="Unread"></span>':""}</span><span class="inbox-item-when">${esc(inboxWhen(x.received_at))}</span></span>
      ${x.post?`<span class="inbox-item-post">${esc(x.post)}</span>`:""}
      <span class="inbox-item-text">${esc(x.message)}</span>
      ${x.reply?`<span class="inbox-item-reply"><b>You:</b> ${esc(x.reply)}</span>`:""}
      <span class="inbox-item-meta"><span class="inbox-item-acct">${esc(x.account||x.platform)}</span>${statusPill}${reEmoji||reLbl?`<span class="inbox-item-react" title="${esc(reLbl||"Reacted")}">${esc(reEmoji||reLbl)}</span>`:""}</span>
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
function inboxChatHTML(x,kind){
  const id=numId(x.id),reacts=reactionsForItem(x,kind);
  const accts=["",...accountsForPlatform(x.platform)];if(x.account&&!accts.includes(x.account))accts.push(x.account);
  const history=inbox.filter(y=>y.id!==x.id&&(kind==="comment")===(y.kind==="comment")&&y.sender&&y.sender===x.sender&&y.platform===x.platform)
    .sort((a,b)=>String(a.received_at||"").localeCompare(String(b.received_at||"")));
  const activeEmoji=reactionEmoji(x.reaction);
  const quickList=QUICK_REPLIES[kind]||QUICK_REPLIES.dm;
  const sendIco='<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false"><path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  return `<div class="chat" data-chat-kind="${kind}">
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
        ${x.status!=="new"?`<button type="button" class="ghost small chat-act-sub" data-act="setInboxStatus" data-ev="click" data-args='[${id},"new"]' title="Mark as unread">Unread</button>`:""}
        ${String(x.sender||"").trim()?`<button type="button" class="ghost small chat-act-contact" data-act="openInboxContact" data-ev="click" data-args='[${id}]'>${inboxContact(x)?"View contact":"Save contact"}</button>`:""}
        <button type="button" class="plain small danger chat-act-del" data-act="delInbox" data-ev="click" data-args='[${id}]' title="Delete">Delete</button>
      </div>
    </div>
    ${x.post?`<div class="chat-context"><span class="chat-context-k">${kind==="comment"?"Post":"Context"}</span><b class="chat-context-v">${esc(x.post)}</b></div>`:""}
    <div class="chat-body">
      ${history.map(h=>`<div class="bubble in past"><p>${esc(h.message)}</p><span class="bubble-meta">${esc(h.sender||"Them")} · ${esc(inboxWhen(h.received_at))}</span></div>`
        +(h.reply?`<div class="bubble out past"><p>${esc(h.reply)}</p><span class="bubble-meta">You · earlier</span></div>`:"")).join("")}
      <div class="bubble-group in">
        <div class="bubble in"><p>${esc(x.message)}</p><span class="bubble-meta">${esc(x.sender||"Unknown sender")} · ${esc(inboxWhen(x.received_at))}${activeEmoji?` <span class="bubble-react-pill" aria-label="Reacted">${esc(activeEmoji)}</span>`:""}</span></div>
        ${reacts.length?`<div class="chat-react" role="group" aria-label="React to this ${kind==="comment"?"comment":"message"}">${reacts.map(r=>`<button type="button" class="chat-react-btn" aria-pressed="${x.reaction===r[0]}" data-act="setInboxReaction" data-ev="click" data-args='[${id},"${r[0]}"]' title="${esc(r[1])}"><span aria-hidden="true">${REACTION_EMOJI[r[0]]||""}</span>${kind==="comment"?`<span>${esc(r[1])}</span>`:""}</button>`).join("")}</div>`:""}
      </div>
      ${x.reply?`<div class="bubble-group out"><div class="bubble out"><p>${esc(x.reply)}</p><span class="bubble-meta">You · saved</span></div>
        <div class="bubble-acts">
          <button type="button" class="plain small" data-act="copyInboxReply" data-ev="click" data-args='[${id}]'>Copy</button>
          <button type="button" class="plain small" data-act="editInboxReply" data-ev="click" data-args='[${id},"${kind}"]'>Edit</button>
          <button type="button" class="plain small danger" data-act="clearInboxReply" data-ev="click" data-args='[${id}]'>Remove</button>
        </div></div>`:""}
    </div>
    <div class="chat-compose-wrap">
      <div class="chat-quick-replies" role="group" aria-label="Quick replies">
        ${quickList.map(txt=>`<button type="button" class="chat-qr-chip" data-act="insertInboxQuickReply" data-ev="click" data-args='${esc(JSON.stringify([kind,txt]))}'>${esc(txt)}</button>`).join("")}
      </div>
      <div class="chat-compose">
        <textarea id="chat-reply-${kind}" rows="2" autocomplete="off" aria-label="Write your reply" placeholder="${kind==="comment"?"Write a public reply…":"Write a reply…"}" data-chat-id="${id}" data-chat-kind="${kind}"></textarea>
        <button type="button" class="btn chat-send-btn" data-act="saveInboxReply" data-ev="click" data-args='[${id},"${kind}",false]' aria-label="Save and copy reply">${sendIco}<span>Send</span></button>
      </div>
      <div class="chat-compose-foot">
        <span class="hintline">Saves &amp; copies for ${esc(x.platform)}${x.account?" ("+esc(x.account)+")":""} · Enter to send</span>
        ${kind==="comment"?`<button type="button" class="plain small chat-dm-handoff" data-act="copyCommentForDM" data-ev="click" data-args='[${id}]'>Copy for DM</button>`:""}
      </div>
    </div>
  </div>`;
}
function inboxEmptyDetailHTML(kind){
  return `<div class="chat-empty-state">
    <div class="chat-empty-ico" aria-hidden="true">${kind==="comment"?"💬":"✉️"}</div>
    <h3>${kind==="comment"?"Select a comment":"Select a conversation"}</h3>
    <p class="sub">Pick any thread on the left to read history, react, and write a reply.</p>
  </div>`;
}
function renderInboxPane(kind){
  const cfg=INBOX_PANES[kind],el=document.getElementById(cfg.list);if(!el)return;
  const detail=document.getElementById(cfg.detail),ws=document.getElementById(cfg.workspace),sec=document.getElementById(cfg.section);
  renderInboxRail(kind);
  const f=(document.getElementById(cfg.filter)||{}).value||"",plat=inboxPlat[kind];
  const q=searchFold(((document.getElementById(cfg.search)||{}).value||"").trim()); /* Cycle 26 (682) */
  const mine=inbox.filter(x=>(kind==="comment")===(x.kind==="comment"));
  const list=mine.filter(x=>(!f||x.status===f)&&(!plat||x.platform===plat)
    &&(!q||searchFold([x.platform,x.account,x.sender,x.message,x.reply,x.post||"",INBOX_LABEL[x.status]||"",x.received_at||""]
      .join(" ")) /* Cycle 32 (811) */.includes(q) /* Cycle 26 (682) */)); /* Cycle 18 (492) */
  const fresh=mine.filter(x=>x.status==="new").length;
  list.sort((a,b)=>String(b.received_at||"").localeCompare(String(a.received_at||""))); /* newest first; ties keep their order */
  const shownIn=list.slice(0,200); /* Cycle 34 (853) */
  setCount(cfg.count,shownIn.length+" / "+plural(mine.length,cfg.noun[0],cfg.noun[1])
    +(fresh?", "+fresh+" new":"")+(list.length>shownIn.length?", refine search":""));
  let explicit=inboxOpen[kind]!=null?mine.find(y=>y.id===inboxOpen[kind]):null;
  if(!explicit)inboxOpen[kind]=null;
  const mobile=inboxIsMobile();
  const activeItem=explicit||(!mobile&&shownIn.length?shownIn[0]:null);
  const activeId=activeItem?activeItem.id:null;
  const threadOpen=Boolean(explicit);
  if(ws)ws.dataset.threadOpen=String(threadOpen);
  if(sec)sec.dataset.threadOpen=String(threadOpen);
  const noun=cfg.noun[1];
  el.innerHTML=list.length?shownIn.map(x=>inboxRowHTML(x,kind,x.id===activeId)).join("")
    :mine.length?`<div class="empty"><b>${plat&&!q&&!f?"No "+noun+" from "+esc(plat)+" yet.":"Nothing matches this search or filter."}</b> ${plat&&!q&&!f?"Pick another platform"+(kind==="dm"?", or tap + Log message above.":"."):"Clear search, pick All platforms, or set All statuses."}</div>`
    :`<div class="empty"><b>No ${noun} yet.</b> ${kind==="dm"?"Tap + Log message above to add a DM.":"Comments on your posts show up here by platform."}</div>`;
  if(detail){
    detail.innerHTML=activeItem?inboxChatHTML(activeItem,kind):inboxEmptyDetailHTML(kind);
    const body=detail.querySelector(".chat-body");if(body)body.scrollTop=kind==="comment"?0:body.scrollHeight; /* a comment opens at what the person wrote */
  }
}
function openInboxChat(id,kind){
  kind=kind==="comment"?"comment":"dm";
  const x=inbox.find(y=>y.id===id);if(!x)return;
  inboxOpen[kind]=id;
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
  kind=kind==="comment"?"comment":"dm";const id=inboxOpen[kind];inboxOpen[kind]=null;renderInbox();
  const b=id!=null?document.querySelector('#'+INBOX_PANES[kind].list+' [data-id="'+numId(id)+'"]'):null;if(b)b.focus();
}
function toggleInboxLog(){
  const d=document.getElementById("in-add"),btn=document.getElementById("in-log-toggle");
  if(!d)return;
  d.open=!d.open;
  if(btn)btn.setAttribute("aria-expanded",String(d.open));
  if(d.open){const s=document.getElementById("in-sender");if(s)s.focus();}
}
function jumpInboxSources(kind){
  const cfg=INBOX_PANES[kind==="comment"?"comment":"dm"];
  const dock=document.getElementById(cfg.sources);if(!dock)return;
  const first=dock.querySelector("details");if(first&&!first.open)first.open=true;
  dock.scrollIntoView({behavior:"smooth",block:"start"});
}
function insertInboxQuickReply(kind,text){
  const ta=document.getElementById("chat-reply-"+(kind==="comment"?"comment":"dm"));if(!ta)return;
  ta.value=String(text||"");
  ta.focus();
  ta.setSelectionRange(ta.value.length,ta.value.length);
}
function copyInboxReply(id){
  const x=inbox.find(y=>y.id===id);if(!x||!x.reply)return;
  copyText(x.reply,"Reply copied. Paste it on "+x.platform+".");
}
function copyCommentForDM(id){
  const x=inbox.find(y=>y.id===id);if(!x)return;
  const starter="Hi "+(x.sender||"there")+", thanks for your comment"+(x.post?' on "'+x.post+'"':"")+" — ";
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
  renderInbox();toast(x.reaction?"Reacted "+(reactionEmoji(key)||lbl)+" ("+lbl+"). Apply on "+x.platform+".":"Reaction removed");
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
  toast(plural(rows.length,"message","messages")+" marked Seen",()=>{rows.forEach(x=>{if(x.status==="read")x.status="new";});
    if(store.set("sm-inbox",inbox)){renderInbox();renderNavCounts();}});
}
function editInboxReply(id,kind){
  const x=inbox.find(y=>y.id===id),ta=document.getElementById("chat-reply-"+(kind==="comment"?"comment":"dm"));if(!x||!ta)return;
  ta.value=x.reply||"";ta.focus();
}
function clearInboxReply(id){
  const x=inbox.find(y=>y.id===id);if(!x||!x.reply)return;
  const before={reply:x.reply,status:x.status};x.reply="";if(x.status==="replied")x.status="read";
  if(!store.set("sm-inbox",inbox)){x.reply=before.reply;x.status=before.status;return;}
  renderInbox();renderNavCounts();toast("Reply removed");
}
document.addEventListener("keydown",e=>{
  const t=e.target;
  if(e.key==="Escape"&&!document.querySelector("dialog[open]")){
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
  if(!hasVisible(reply))return toast("Write your reply first");
  if(charCount(preserveText(reply))>5000)return toast("Keep the reply within 5,000 characters. Nothing was saved."); /* Cycle 18 (490) */
  if(hasBadChars(reply))return toast("The reply contains hidden control characters. Paste plain text. Nothing was saved."); /* Cycle 36 (878) */
  const before={reply:x.reply,status:x.status};
  x.reply=preserveText(reply);x.status="replied";
  if(!store.set("sm-inbox",inbox)){x.reply=before.reply;x.status=before.status;return;}
  inboxOpen[kind==="comment"?"comment":"dm"]=x.id;
  renderInbox();renderNavCounts();
  copyText(x.reply,"Reply saved and copied. Paste it on "+x.platform+".");
  const link=openAfter?inboxLink(x.platform,kind):"";
  if(link)window.open(link,"_blank","noopener,noreferrer");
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
  preserveFocus(()=>{renderInbox();renderNavCounts();});
  toast("Message deleted",()=>{inbox.splice(Math.min(i,inbox.length),0,removed);
    if(store.set("sm-inbox",inbox)){renderInbox();renderNavCounts();}});
}

// ---- Analytics: har platform ka card, tafseel, muqabla ----
// Data abhi manual record + backend stats se ata hai. Live number native connection
// connect honay ke baad backend /api/analytics/refresh se ayega.
let analyticsRange=30, analyticsPlatform="";
const fmtNum=n=>Number(n||0).toLocaleString("en");
function setAnalyticsRange(days){analyticsRange=days;
  document.querySelectorAll(".an-range [data-range]").forEach(b=>b.setAttribute("aria-pressed",String(+b.dataset.range===days)));
  renderStats();}
function selectAnalyticsPlatform(name){analyticsPlatform=analyticsPlatform===name?"":name;renderStats();
  const d=document.getElementById("an-detail");if(d&&analyticsPlatform)d.scrollIntoView({behavior:"smooth",block:"nearest"});}
function statsInRange(){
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

/* ===== Analytics dashboard: trend, period comparison, insights, accounts, posting rhythm ===== */
let actSummary="",analyticsMetric="",anSample=null;
const AN_METRICS=[["followers","Followers"],["reach","Reach"],["engagement","Engagement"],["posts","Posts"]];
const anNorm=a=>String(a||"").trim().replace(/^@+/,"").normalize("NFC").toLowerCase();
const anShort=n=>{n=Number(n)||0;const a=Math.abs(n);return a>=1e6?(n/1e6).toFixed(1).replace(/\.0$/,"")+"M":a>=1e4?Math.round(n/1e3)+"K":a>=1e3?(n/1e3).toFixed(1).replace(/\.0$/,"")+"K":String(Math.round(n));};
const anArrow=up=>'<svg viewBox="0 0 12 12" width="10" height="10" aria-hidden="true"><path d="'+(up?"M6 2.5 10 8.5H2z":"M6 9.5 2 3.5h8z")+'" fill="currentColor"/></svg>';
function anSampleStats(){
  const t=karachiDate(),rows=[];
  [["Instagram","@yourbrand",[2100,2180,2290,2350,2480],[5200,6100,5800,7400,7900],[310,360,340,450,480]],
   ["LinkedIn Profile","",[860,880,905,930,960],[1400,1500,1900,1700,2100],[88,95,130,110,150]],
   ["YouTube","",[1240,1260,1310,1390,1450],[3100,2900,3800,4200,4600],[190,170,240,300,330]]].forEach(([pl,ac,f,r,e])=>f.forEach((v,i)=>
    rows.push({id:"sample"+pl+i,platform:pl,account:ac,date:addDaysISO(t,-(4-i)*7+1),followers:v,reach:r[i],engagement:e[i],posts_count:3})));
  return rows;
}
const anUseSample=()=>stats.length===0&&anSample!==false;
function toggleAnalyticsSample(){anSample=!anUseSample();analyticsPlatform="";renderStats();}
function anGroups(){
  const m=new Map();
  (anUseSample()?anSampleStats():stats).forEach(x=>{const k=x.platform+"|"+anNorm(x.account);let g=m.get(k);
    if(!g){g={key:k,raw:x.platform+"|"+(x.account||""),platform:x.platform,account:x.account||"",rows:[]};m.set(k,g);}g.rows.push(x);});
  const all=[...m.values()];all.forEach(g=>g.rows.sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:0));
  const named=new Set(all.filter(g=>g.account).map(g=>g.platform));
  return all.filter(g=>g.account||!named.has(g.platform)); /* a platform-wide row steps aside once named accounts exist */
}
const anAsOf=(g,d)=>{let r=null;for(const x of g.rows){if(x.date<=d)r=x;else break;}return r;};
function anTotalAt(groups,field,d){let s=0,seen=false;groups.forEach(g=>{const r=anAsOf(g,d);if(r){s+=Number(r[field])||0;seen=true;}});return seen?s:null;}
function anSeries(groups,field,from,to){
  const dates=new Set();groups.forEach(g=>g.rows.forEach(r=>{if(r.date>=(from||"0000-00-00")&&r.date<=to)dates.add(r.date);}));
  const ds=[...dates].sort();if(!ds.length)return [];
  let pts=ds.map(d=>({d,v:anTotalAt(groups,field,d)||0}));
  if(from&&ds[0]>from){const b=anTotalAt(groups,field,from);if(b!==null)pts.unshift({d:from,v:b});}
  if(pts.length>60){const step=Math.ceil(pts.length/60);pts=pts.filter((_,i)=>i%step===0||i===pts.length-1);}
  return pts;
}
function anMini(vals){
  if(vals.length<2)return "";
  const w=96,h=28,max=Math.max(...vals),min=Math.min(...vals),span=(max-min)||1;
  const pts=vals.map((v,i)=>Math.round(i/(vals.length-1)*w)+","+(h-3-Math.round((v-min)/span*(h-6)))).join(" ");
  return '<svg class="ad-mini" viewBox="0 0 '+w+" "+h+'" width="'+w+'" height="'+h+'" aria-hidden="true"><polyline points="'+pts+'" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round"/></svg>';
}
function anDelta(cur,prev,label,unit){
  if(cur===null||prev===null||prev===undefined)return '<span class="ad-delta flat">No earlier record to compare</span>';
  const diff=cur-prev;if(diff===0)return '<span class="ad-delta flat">No change '+label+"</span>";
  const pct=unit==="pp"?"":(prev>0?" · "+(Math.round(Math.abs(diff)/prev*1000)/10)+"%":"");
  const txt=unit==="pp"?(Math.round(Math.abs(diff)*10)/10)+" pts":fmtNum(Math.abs(diff));
  return '<span class="ad-delta '+(diff>0?"up":"down")+'">'+anArrow(diff>0)+"<span>"+(diff>0?"+":"-")+txt+pct+" "+label+"</span></span>";
}
function anLine(pts,metric){
  const bw=(document.getElementById("an-dash")||{}).clientWidth||0;
  const W=window.innerWidth<=900&&bw?Math.max(280,bw-40):640,H=window.innerWidth<=560?200:220,L=40,R=12,T=14,B=26;
  if(!pts.length)return "";
  const vs=pts.map(p=>p.v),lo=Math.min(...vs),hi=Math.max(...vs),pad=(hi-lo)*.2||Math.max(1,hi*.1);
  const niceStep=v=>{const p=Math.pow(10,Math.floor(Math.log10(v||1))),f=v/p;return (f<=1?1:f<=2?2:f<=5?5:10)*p;};
  const stp=niceStep(((hi+pad)-Math.max(0,lo-pad))/3||1),y0=Math.max(0,Math.floor(Math.max(0,lo-pad)/stp)*stp),y1=Math.max(y0+stp*3,Math.ceil((hi+pad)/stp)*stp);
  const t0=Date.parse(pts[0].d),t1=Date.parse(pts[pts.length-1].d),dt=(t1-t0)||1;
  const X=p=>pts.length===1?(L+(W-L-R)/2):Math.round(L+(Date.parse(p.d)-t0)/dt*(W-L-R));
  const Y=v=>Math.round(T+(1-(v-y0)/((y1-y0)||1))*(H-T-B));
  let grid="";for(let i=0;i<=3;i++){const v=y0+(y1-y0)*i/3,y=Y(v);grid+='<line x1="'+L+'" x2="'+(W-R)+'" y1="'+y+'" y2="'+y+'" class="ad-grid"/><text x="'+(L-8)+'" y="'+(y+4)+'" class="ad-ax" text-anchor="end">'+anShort(v)+"</text>";}
  const xs=[0,Math.floor((pts.length-1)/2),pts.length-1].filter((v,i,a)=>a.indexOf(v)===i);
  const xl=xs.map(i=>'<text x="'+X(pts[i])+'" y="'+(H-6)+'" class="ad-ax" text-anchor="'+(i===0&&pts.length>1?"start":i===pts.length-1&&pts.length>1?"end":"middle")+'">'+esc(pts[i].d.slice(5))+"</text>").join("");
  const line=pts.map((p,i)=>(i?"L":"M")+X(p)+","+Y(p.v)).join(" ");
  const area=pts.length>1?line+" L"+X(pts[pts.length-1])+","+(H-B)+" L"+X(pts[0])+","+(H-B)+"Z":"";
  const dots=pts.map((p,i)=>'<circle cx="'+X(p)+'" cy="'+Y(p.v)+'" r="'+(i===pts.length-1?4.5:pts.length<=24?3:2)+'" class="ad-dot'+(i===pts.length-1?" last":"")+'"><title>'+esc(p.d)+": "+fmtNum(p.v)+"</title></circle>").join("");
  return '<svg class="ad-line" viewBox="0 0 '+W+" "+H+'" role="img" aria-label="'+esc(metric)+" from "+fmtNum(vs[0])+" on "+esc(pts[0].d)+" to "+fmtNum(vs[vs.length-1])+" on "+esc(pts[pts.length-1].d)+'">'+grid+(area?'<path d="'+area+'" class="ad-area"/>':"")+(pts.length>1?'<path d="'+line+'" class="ad-path"/>':"")+dots+xl+"</svg>";
}
function setAnalyticsMetric(m){analyticsMetric=m;renderStats();}
function clearAnalyticsPlatform(){analyticsPlatform="";renderStats();}
function renderAnalyticsDash(){
  const sec=document.getElementById("s-analytics");if(!sec)return;
  let box=document.getElementById("an-dash");
  if(!box){
    box=document.createElement("div");box.id="an-dash";box.className="ad";
    const range=sec.querySelector(".an-range");range.after(box);
    /* the older stacked blocks stay in the page for the Compare table and the tests that pin them, but are not shown */
    ["an-insight","an-totals","an-cards","an-detail"].forEach(id=>{const e=document.getElementById(id);if(e)e.hidden=true;});
    const b30=range.querySelector('[data-range="30"]');
    if(b30&&!range.querySelector('[data-range="90"]')){const b=b30.cloneNode(true);b.dataset.range="90";b.setAttribute("aria-pressed","false");b.setAttribute("data-args","[90]");b.textContent="90 days";b30.after(b);}
    const exp=document.createElement("details");exp.className="ad-menu";
    exp.innerHTML='<summary class="ghost small">Export</summary><div class="ad-menu-list"></div>';
    range.append(exp);
    exp.addEventListener("click",e=>{if(e.target.closest("button"))exp.open=false;});
    document.addEventListener("click",e=>{if(exp.open&&!exp.contains(e.target))exp.open=false;});
    const cmpH=sec.querySelector("#an-compare").previousElementSibling;if(cmpH)cmpH.textContent="Compare accounts";
    /* Log numbers becomes a panel that opens when there is nothing logged yet */
    const logH=[...sec.querySelectorAll("h2.sectitle")].find(h=>h.textContent.trim()==="Log numbers");
    if(logH&&!sec.querySelector(".ad-log")){
      const d=document.createElement("details");d.className="ad-log panel";d.id="an-log";
      const sum=document.createElement("summary");sum.innerHTML='<span class="ad-log-t">Log numbers</span><span class="ad-log-s">Add followers, reach and engagement for an account</span>';
      d.append(sum);let n=logH.nextElementSibling;logH.before(d);logH.remove();
      while(n){const nx=n.nextElementSibling;d.append(n);if(n.id==="stats")break;n=nx;}
    }
  }
  const menuList=sec.querySelector(".ad-menu-list");
  if(menuList)sec.querySelectorAll('.an-range>[data-act="exportAnalyticsCSV"],.an-range>[data-act="exportAnalyticsReport"],.an-range>[data-act="printAnalytics"]').forEach(b=>{b.classList.remove("small");menuList.append(b);});
  const today=karachiDate(),days=analyticsRange||0,start=days?addDaysISO(today,-(days-1)):"";
  const groupsAll=anGroups(),sel=groupsAll.find(g=>g.raw===analyticsPlatform||g.key===analyticsPlatform);
  const groups=sel?[sel]:groupsAll;
  const hasStats=groupsAll.length>0;
  const realStats=statsInRange().length>0||stats.length>0;
  const inWin=p=>p.date&&(!start||p.date>=start);
  const done=posts.filter(p=>p.status==="posted"&&inWin(p)&&p.date<=today);
  const prevDone=days?posts.filter(p=>p.status==="posted"&&p.date&&p.date>=addDaysISO(today,-(2*days-1))&&p.date<addDaysISO(today,-(days-1))):[];
  const sched=posts.filter(p=>(p.status==="ready"||p.status==="review")&&p.date&&p.date>=(start||"0000-01-01"));
  const drafts=posts.filter(p=>p.status==="draft").length;
  actSummary=(done.length||sched.length)?done.length+" posted and "+sched.length+" scheduled"+(days?" in the last "+days+" days":"")+".":"";
  const cmp0=document.getElementById("an-compare");
  const logd=document.getElementById("an-log");if(logd&&!logd.dataset.seen){logd.dataset.seen="1";logd.open=stats.length===0&&!anUseSample();}
  const real0=stats.length>0;
  if(cmp0){cmp0.hidden=!real0;if(cmp0.previousElementSibling)cmp0.previousElementSibling.hidden=!real0;}
  if(!hasStats&&!posts.length){
    box.innerHTML='<div class="empty ad-empty"><b>Nothing to analyse yet.</b> Write a post to see your posting rhythm, or log follower numbers to see growth.<div class="emptyact"><button type="button" class="btn" data-act="openSection" data-ev="click" data-args=\'["composer"]\'>Write a post</button><button type="button" class="ghost" data-act="openLog" data-ev="click">Log numbers</button></div></div>';
    return;
  }
  /* ---- KPIs ---- */
  const prevDay=days?addDaysISO(today,-days):"";
  const kpi=(label,field)=>{
    const cur=hasStats?anTotalAt(groups,field,today):null;
    const sr=hasStats?anSeries(groups,field,start,today):[];
    let prev=days&&hasStats?anTotalAt(groups,field,prevDay):null,since="";
    /* with no record before the range, compare with the first record inside it */
    if(prev===null&&sr.length>1){prev=sr[0].v;since="since "+sr[0].d.slice(5);}
    return {label,cur,prev,since,spark:sr.map(p=>p.v)};};
  const kf=kpi("Followers","followers"),kr=kpi("Reach","reach"),ke=kpi("Engagement","engagement");
  const rateNow=kr.cur>0&&ke.cur!==null?Math.round(ke.cur/kr.cur*1000)/10:null;
  const ratePrev=kr.prev>0&&ke.prev!==null?Math.round(ke.prev/kr.prev*1000)/10:null;
  const word=days?"vs previous "+days+" days":"since the first record";
  const card=(label,val,delta,spark)=>`<div class="ad-kpi"><span class="ad-kl">${label}</span><b class="ad-kv">${val}</b>${delta}${spark}</div>`;
  const dash='<span class="ad-delta flat">Log numbers to see this</span>';
  const sampleBar=anUseSample()?'<div class="ad-sample"><span><b>Demo numbers.</b> These are not yours and nothing is saved. Log your own numbers and they replace this preview.</span><button type="button" class="btn small" data-act="openLog" data-ev="click">Log my numbers</button><button type="button" class="ghost small" data-act="toggleAnalyticsSample" data-ev="click">Exit preview</button></div>':"";
  const startCard='<div class="ad-kpi ad-start"><b>Add your first numbers to see growth</b><span class="ad-delta flat">Followers, reach and engagement are not fetched from the platforms. Log them once a week and OmniSocial draws the trend, the ranking and the change versus last period. It takes about 20 seconds.</span><span class="emptyact"><button type="button" class="btn small" data-act="openLog" data-ev="click">Log numbers</button><button type="button" class="ghost small" data-act="toggleAnalyticsSample" data-ev="click">Preview with sample numbers</button></span></div>';
  const kpis=!hasStats?'<div class="ad-kpis ad-kpis-start">'+card("Posts published",fmtNum(done.length),days?anDelta(done.length,prevDone.length,word):'<span class="ad-delta flat">Since the first post</span>',"")+startCard+"</div>":'<div class="ad-kpis">'+
    card("Followers",kf.cur===null?"—":fmtNum(kf.cur),kf.cur===null?dash:anDelta(kf.cur,kf.prev,kf.since||word),anMini(kf.spark))+
    card("Reach",kr.cur===null?"—":fmtNum(kr.cur),kr.cur===null?dash:anDelta(kr.cur,kr.prev,kr.since||word),anMini(kr.spark))+
    card("Engagement rate",rateNow===null?"—":rateNow+"%",rateNow===null?dash:anDelta(rateNow,ratePrev,ke.since||word,"pp"),"")+
    card("Posts published",fmtNum(done.length),days?anDelta(done.length,prevDone.length,word):'<span class="ad-delta flat">Since the first post</span>',"")+"</div>";
  /* ---- Main chart ---- */
  const metric=analyticsMetric||(hasStats?"followers":"posts");
  const tabs='<div class="ad-tabs" role="group" aria-label="Chart metric">'+AN_METRICS.map(([k,l])=>`<button type="button" class="chipbtn" aria-pressed="${k===metric}" data-act="setAnalyticsMetric" data-ev="click" data-args='["${k}"]'>${l}</button>`).join("")+"</div>";
  let chart="",tableRows="",label=(AN_METRICS.find(m=>m[0]===metric)||AN_METRICS[0])[1];
  const buckets=[];
  {const weekly=!days;const first=weekly?(posts.filter(p=>p.date).map(p=>p.date).sort()[0]||today):start;const endD=addDaysISO(today,6);
    const dayN=d=>Math.round((Date.parse(d+"T00:00:00Z")-Date.parse(today+"T00:00:00Z"))/864e5);
    if(!weekly){for(let d=start;d<=endD&&buckets.length<100;d=addDaysISO(d,1))buckets.push({from:d,to:d,label:d.slice(5),done:0,sched:0});}
    else{const dow=(new Date(first+"T00:00:00Z").getUTCDay()+6)%7;
      const lastWeek=addDaysISO(endD,-((new Date(endD+"T00:00:00Z").getUTCDay()+6)%7));
      const n=Math.max(1,Math.min(26,Math.round(dayN(lastWeek)/7-dayN(addDaysISO(first,-dow))/7)+1));let d=addDaysISO(lastWeek,-(n-1)*7);
      for(let i=0;i<n;i++){buckets.push({from:d,to:addDaysISO(d,6),label:d.slice(5),done:0,sched:0});d=addDaysISO(d,7);}}
    const put=(p,k)=>{const b=buckets.find(x=>p.date>=x.from&&p.date<=x.to);if(b)b[k]++;};
    done.forEach(p=>put(p,"done"));sched.forEach(p=>put(p,"sched"));}
  const maxB=Math.max(1,...buckets.map(b=>b.done+b.sched));
  const barsHTML=(h)=>`<div class="an-bars${h>150?" tall":""}" role="img" aria-label="${days?"Posts per day":"Posts per week"}: ${buckets.filter(b=>b.done+b.sched).map(b=>b.label+" "+b.done+" posted, "+b.sched+" scheduled").join("; ")||"no posts"}">${buckets.map((b,bi)=>`<div class="abar${b.from<=today&&b.to>=today?" now":""}" title="${esc(b.label)}: ${b.done} posted, ${b.sched} scheduled"><span class="astk"><i class="s" data-dyn="height:${Math.round(b.sched/maxB*100)}%"></i><i class="d" data-dyn="height:${Math.round(b.done/maxB*100)}%"></i></span>${buckets.length<=14||bi%7===0?`<span class="ak">${esc(b.label)}</span>`:'<span class="ak"></span>'}</div>`).join("")}</div><p class="legend"><span class="lg d"></span>Posted <span class="lg s"></span>Scheduled</p>`;
  let headVal="",headDelta="";
  if(metric==="posts"){
    chart=posts.some(p=>p.date)?barsHTML(190):'<p class="ad-none">No dated posts yet. Give a post a date and it shows here.</p>';
    headVal=fmtNum(done.length);headDelta=days?anDelta(done.length,prevDone.length,word):"";
  }else{
    const f=metric;const pts=hasStats?anSeries(groups,f,start,today):[];
    if(!pts.length)chart='<p class="ad-none">'+(hasStats?"No record in this range. Pick a longer range or log new numbers.":"Log numbers for one account to draw its "+label.toLowerCase()+" trend.")+'<span class="emptyact"><button type="button" class="ghost" data-act="openLog" data-ev="click">Log numbers</button></span></p>';
    else{chart=anLine(pts,label)+(pts.length<2?'<p class="sub">Add another record to draw a trend line.</p>':"");
      tableRows=pts.map(p=>"<tr><td>"+esc(p.d)+'</td><td class="num">'+fmtNum(p.v)+"</td></tr>").join("");}
    const k=metric==="followers"?kf:metric==="reach"?kr:ke;headVal=k.cur===null?"—":fmtNum(k.cur);headDelta=k.cur===null?"":anDelta(k.cur,k.prev,k.since||word);
  }
  const scope=sel?`<span class="ad-scope">${platChip(sel.platform)}${esc(sel.platform)}${sel.account?" — "+esc(sel.account):""}<button type="button" class="plain" aria-label="Show all accounts" data-act="clearAnalyticsPlatform" data-ev="click">&times;</button></span>`:"All accounts";
  const main=`<section class="panel ad-chart"><div class="ad-chart-h"><div><div class="ad-ct">${label}</div><div class="ad-cs">${scope} · ${days?"last "+days+" days":"all time"}</div></div><div class="ad-cv"><b>${headVal}</b>${headDelta}</div></div>${tabs}<div class="ad-plot">${chart}</div>${tableRows?`<details class="ad-data"><summary>View chart numbers as a list</summary><table class="an-table"><thead><tr><th>Date</th><th class="num">${label}</th></tr></thead><tbody>${tableRows}</tbody></table></details>`:""}</section>`;
  /* ---- Accounts ranked ---- */
  const ranked=groupsAll.map(g=>{const end=anAsOf(g,today)||g.rows[g.rows.length-1];const st=days?anAsOf(g,prevDay):null;return {g,end,growth:st?end.followers-st.followers:null};}).sort((a,b)=>b.end.followers-a.end.followers);
  const maxF=Math.max(1,...ranked.map(r=>r.end.followers));
  const accs=`<section class="panel ad-accs"><div class="ad-ct">Accounts</div><div class="ad-cs">${hasStats?"Followers, latest record":"No account numbers yet"}</div>${hasStats?ranked.slice(0,8).map(({g,end,growth})=>`<button type="button" class="ad-acc${sel&&sel.key===g.key?" on":""}" aria-pressed="${!!(sel&&sel.key===g.key)}" data-act="selectAnalyticsPlatform" data-ev="click" data-args='["${escArg(g.raw)}"]'><span class="ad-an">${platChip(g.platform)}<span>${esc(g.platform)}${g.account?'<small>'+esc(g.account)+"</small>":""}</span></span><b>${fmtNum(end.followers)}</b>${growth===null?"":`<span class="ad-delta ${growth>0?"up":growth<0?"down":"flat"}">${growth>0?"+":growth<0?"-":""}${fmtNum(Math.abs(growth))}</span>`}<i class="ad-share"><i data-dyn="width:${Math.round(end.followers/maxF*100)}%"></i></i></button>`).join("")+(ranked.length>8?`<p class="sub">Top 8 of ${ranked.length}. All accounts are in the table below.</p>`:""):'<p class="sub">Log followers for an account to see it ranked here.</p><div class="emptyact"><button type="button" class="btn" data-act="openLog" data-ev="click">Log numbers</button></div>'}</section>`;
  /* ---- Insights ---- */
  const ins=[];
  const lead=ranked.filter(r=>r.growth!==null&&r.growth>0).sort((a,b)=>b.growth-a.growth)[0];
  if(lead)ins.push(["up",esc(lead.g.platform)+(lead.g.account?" — "+esc(lead.g.account):"")+" grew most: +"+fmtNum(lead.growth)+" followers in "+days+" days."]);
  const names=["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"],byDow=[0,0,0,0,0,0,0];
  done.forEach(p=>{byDow[(new Date(p.date+"T00:00:00Z").getUTCDay()+6)%7]++;});
  const bd=Math.max(...byDow);if(bd>0&&done.length>=3)ins.push(["info",names[byDow.indexOf(bd)]+" is your most active posting day ("+bd+(bd===1?" post":" posts")+")."]);
  const postedDays=[...new Set(posts.filter(p=>p.status==="posted"&&p.date&&p.date<=today).map(p=>p.date))].sort();
  const lastPosted=postedDays[postedDays.length-1];
  const gap=lastPosted?Math.round((Date.parse(today+"T00:00:00Z")-Date.parse(lastPosted+"T00:00:00Z"))/864e5):null;
  const nextUp=posts.filter(p=>(p.status==="ready"||p.status==="review")&&p.date&&p.date>=today).sort((a,b)=>(a.date+(a.time||""))<(b.date+(b.time||""))?-1:1)[0];
  let streak=0;{const set=new Set(postedDays);let d=set.has(today)?today:addDaysISO(today,-1);while(d&&set.has(d)&&streak<3650){streak++;d=addDaysISO(d,-1);}}
  if(gap!==null&&gap>=4)ins.push(["warn","No post marked Posted for "+gap+" days."+(nextUp?" Next up: "+esc(nextUp.platform)+" on "+esc(nextUp.date)+".":" Nothing is scheduled.")]);
  else if(streak>=2)ins.push(["up","You have posted "+streak+" days in a row."]);
  else if(nextUp)ins.push(["info","Next up: "+esc(nextUp.platform)+" on "+esc(nextUp.date)+(nextUp.time?" at "+esc(nextUp.time):"")+"."]);
  const er=ranked.filter(r=>r.end.reach>0).map(r=>({r,v:r.end.engagement/r.end.reach})).sort((a,b)=>b.v-a.v);
  if(er.length>=2&&ins.length<3)ins.push(["info","Best engagement rate: "+esc(er[0].r.g.platform)+" at "+Math.round(er[0].v*1000)/10+"% of reach."]);
  const insights=ins.length?'<div class="ad-ins" role="list">'+ins.slice(0,3).map(([t,x])=>`<div class="ad-in ${t}" role="listitem"><i aria-hidden="true"></i><span>${x}</span></div>`).join("")+"</div>":"";
  /* ---- Posting rhythm: weekday x time of day ---- */
  const parts=[["Morning",5,11],["Midday",11,15],["Afternoon",15,19],["Evening",19,24],["Night",0,5]];
  const grid=names.map(()=>parts.map(()=>0));let timed=0;
  posts.filter(p=>(p.status==="posted"||p.status==="ready"||p.status==="review")&&p.date&&p.time&&(!start||p.date>=start)).forEach(p=>{
    const h=parseInt(String(p.time).slice(0,2),10);if(!(h>=0&&h<24))return;
    const c=parts.findIndex(x=>h>=x[1]&&h<x[2]);if(c<0)return;grid[(new Date(p.date+"T00:00:00Z").getUTCDay()+6)%7][c]++;timed++;});
  const maxH=Math.max(1,...grid.flat());
  const heat=timed?`<div class="ad-heat" role="table" aria-label="Posts by weekday and time of day"><span></span>${parts.map(p=>`<span class="ad-hc" role="columnheader">${p[0]}</span>`).join("")}${names.map((n,r)=>`<span class="ad-hr" role="rowheader">${n.slice(0,3)}</span>${grid[r].map((v,c)=>`<span class="ad-hm lv${v?Math.min(4,Math.ceil(v/maxH*4)):0}" role="cell" title="${n} ${parts[c][0].toLowerCase()}: ${v} ${v===1?"post":"posts"}">${v||""}</span>`).join("")}`).join("")}</div>`:'<p class="ad-none">Posts with a date and time show their rhythm here.</p>';
  const rhythm=`<section class="panel ad-rhythm"><div class="ad-ct">When you post</div><div class="ad-cs">Weekday by time of day, posted and scheduled</div>${heat}</section>`;
  /* ---- Posting activity ---- */
  const byPlat={};done.concat(sched).forEach(p=>{byPlat[p.platform]=(byPlat[p.platform]||0)+1;});
  const plat=Object.entries(byPlat).sort((a,b)=>b[1]-a[1]).slice(0,6),maxP=plat.length?plat[0][1]:1;
  const spanDays=days||Math.max(7,Math.round((Date.parse(today+"T00:00:00Z")-Date.parse((posts.filter(p=>p.date).map(p=>p.date).sort()[0]||today)+"T00:00:00Z"))/864e5)+1);
  const perWeek=Math.round(done.length/(spanDays/7)*10)/10;
  const act=`<section class="panel ad-act"><div class="ad-ct">Posting activity</div><div class="ad-cs">${fmtNum(done.length)} posted · ${fmtNum(sched.length)} scheduled or in review · ${fmtNum(drafts)} drafts · ${done.length?perWeek:0} per week</div>${barsHTML(120)}${plat.length?'<div class="ad-bp">'+plat.map(([n,c])=>`<div class="rowbar"><span class="rn">${platChip(n)}${esc(n)}</span><span class="rt"><i data-dyn="width:${Math.round(c/maxP*100)}%"></i></span><b>${fmtNum(c)}</b></div>`).join("")+"</div>":""}</section>`;
  box.innerHTML=sampleBar+insights+kpis+'<div class="ad-main">'+main+accs+'</div><div class="ad-two">'+act+rhythm+"</div>";
  const cmp=document.getElementById("an-compare"),cmpH=cmp&&cmp.previousElementSibling;
  if(cmp){cmp.hidden=!realStats;if(cmpH)cmpH.hidden=!realStats;}
}
function openLog(){const d=document.getElementById("an-log");if(d){d.open=true;d.scrollIntoView({behavior:"smooth",block:"start"});const f=document.getElementById("a-followers");if(f)setTimeout(()=>f.focus({preventScroll:true}),250);}}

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
  // Muqabla table: followers ke hisaab se
  /* Only platforms with numbers get a row; the "no record" rows for every other platform made the table 37 rows long */
  const sorted=data.filter(x=>x.latest).sort((a,b)=>b.latest.followers-a.latest.followers);
  cmpEl.innerHTML=data.some(x=>x.latest)?`<table class="an-table"><thead><tr>
    <th>Platform</th><th class="num">Followers</th><th class="num">Growth</th><th class="num">Reach</th>
    <th class="num">Engagement</th><th class="num">Engagement %</th><th class="num">Posts</th><th>Latest record</th></tr></thead>
    <tbody>${sorted.map(({def,account,key,latest,growth,stale})=>latest?`<tr class="${analyticsPlatform===key?"sel":""}">
      <td><button type="button" class="plain" data-act="selectAnalyticsPlatform" data-ev="click" data-args='["${escArg(key)}"]'>${platChip(def.name)}${esc(def.name)}${account?" — "+esc(account):""}</button></td>
      <td class="num">${fmtNum(latest.followers)}</td>
      <td class="num">${growth?(growth.diff>0?`<span class="an-up">+${fmtNum(growth.diff)}</span>`:growth.diff<0?`<span class="an-down">-${fmtNum(Math.abs(growth.diff))}</span>`:"0"):"—"}</td>
      <td class="num">${fmtNum(latest.reach)}</td><td class="num">${fmtNum(latest.engagement)}</td>
      <td class="num">${latest.reach>0?Math.round(latest.engagement/latest.reach*1000)/10+"%":"—"}</td>
      <td class="num">${fmtNum(latest.posts_count)}</td><td>${esc(latest.date)}${stale?" (older record)":""}</td></tr>`:
      `<tr><td><button type="button" class="plain" data-act="selectAnalyticsPlatform" data-ev="click" data-args='["${escArg(key)}"]'>${platChip(def.name)}${esc(def.name)}${account?" — "+esc(account):""}</button></td>
      <td class="num muted-cell" colspan="7">no record</td></tr>`).join("")}</tbody></table>`:
    '<div class="empty"><b>Comparison starts with your first record.</b></div>';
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
function focusStatForm(platform){
  const sel=document.getElementById("a-platform");if(sel&&platform)sel.value=platform;
  renderAnalyticsAccountSelect(false);
  const f=document.getElementById("a-followers");
  if(f){f.scrollIntoView({behavior:"smooth",block:"center"});f.focus({preventScroll:true});}
}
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
  if(typeof backend==="undefined"||!backend.token)
    return toast("Log in to the backend under Settings first. Account-supplied numbers need a confirmed connection; until then, records are the ones you type in");
  try{
    const data=await beFetch("/api/analytics/refresh",{method:"POST",body:"{}"});
    if(!data.ok){toast(data.message||"No connected account supplied numbers yet. Manual records are unchanged");return;}
    toast("Numbers received for "+(data.saved||[]).join(", ")+". Pull server data under Settings to see them here.");
  }catch(e){toast(e.message);}
}

function renderStats(){
  const el=document.getElementById("stats");
  renderAnalytics();
  if(!stats.length){el.innerHTML='<div class="empty"><b>No records yet.</b> Use Log numbers above.</div>';setCount("a-count","");renderNavCounts();return;}
  const q=searchFold(((document.getElementById("a-search")||{}).value||"").trim()); /* Cycle 26 (682) */
  const f=(document.getElementById("a-filter")||{}).value||"";
  const sort=(document.getElementById("a-sort")||{}).value||"new";
  const max=Math.max.apply(null,stats.map(x=>+x.followers||0).concat([1]));
  let rows=stats.map((x,idx)=>({s:x,idx:idx})).filter(({s})=>(!f||s.platform===f)&&(!q||searchFold(s.platform) /* Cycle 32 (811) */.includes(q) /* Cycle 26 (682) */||searchFold(String(s.account||"")) /* Cycle 32 (811) */.includes(q) /* Cycle 26 (682) */||String(s.date).includes(q)||searchFold(String(s.source||"")) /* Cycle 32 (811) */.includes(q) /* Cycle 26 (682) */ /* Cycle 18 (492) */));
  if(sort==="followers")rows.sort((a,b)=>(+b.s.followers||0)-(+a.s.followers||0));
  else if(sort==="reach")rows.sort((a,b)=>(+b.s.reach||0)-(+a.s.reach||0));
  else rows.reverse();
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
    <div class="meta"><span>${esc(s.date)}</span><span class="plat-name">${platChip(s.platform)}${esc(s.platform)}</span>${s.account?`<span>${esc(s.account)}</span>`:""}${s.source&&s.source!=="manual"?`<span>${esc(["bulkpublish","upload-post","postfast"].includes(s.source)?"imported":s.source)}</span>`:""}</div>
    <div class="text"><b class="fwmed">${Number(s.followers).toLocaleString("en")}</b> followers, reach ${Number(s.reach).toLocaleString("en")}, engagement ${Number(s.engagement||0).toLocaleString("en")}, posts ${Number(s.posts_count||0).toLocaleString("en")}${growth}</div>
    <div class="bar mw420" role="img" aria-label="${esc(s.platform)} followers ${Number(s.followers).toLocaleString("en")}"><i data-dyn="width:${Math.max(0,Math.min(100,Math.round((+s.followers||0)/max*100)))}%"></i></div>
  </div><div class="acts"><button type="button" class="plain" data-act="editStat" data-ev="click" data-args='[${idx}]'>Edit</button><button type="button" class="plain danger" data-fkey="stat-del-${idx}" data-act="delStat" data-ev="click" data-args='[${idx}]'>Delete</button></div></div>`;}).join(""):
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
  editingStatKey=s.platform+"\n"+s.date+"\n"+(s.account||"");
  document.getElementById("a-platform").value=s.platform;
  document.getElementById("a-date").value=s.date;
  renderAnalyticsAccountSelect(false);
  const accSel=document.getElementById("a-account");
  if(s.account&&![...accSel.options].some(o=>o.value===s.account)){
    const opt=document.createElement("option");opt.value=s.account;opt.textContent=s.account;accSel.appendChild(opt);}
  accSel.value=s.account||"";
  document.getElementById("a-followers").value=s.followers;
  document.getElementById("a-reach").value=s.reach||"";
  document.getElementById("a-engagement").value=s.engagement||"";
  document.getElementById("a-posts").value=s.posts_count||"";
  document.getElementById("a-followers").focus();
  toast("Record loaded into the form. Update the numbers and click Save.");}
let editingStatKey=null; /* Cycle 13 (359) */
async function addStat(){
  const fEl=document.getElementById("a-followers"),rEl=document.getElementById("a-reach"),
        eEl=document.getElementById("a-engagement"),pEl=document.getElementById("a-posts");
  const fRaw=fEl.value.trim(),rRaw=rEl.value.trim(),eRaw=eEl.value.trim(),pcRaw=pEl.value.trim(); /* Cycle 39 (946) */
  /* Cycle 39 (946): 1,000 aur 12.5k bhi asal number hain */
  const num39=v=>{const n=_num(v);return Number.isFinite(n)&&n>=0&&Number.isInteger(n)?String(n):null;};
  const f=num39(fRaw),r=rRaw===""?"":num39(rRaw),e=eRaw===""?"":num39(eRaw),pc=pcRaw===""?"":num39(pcRaw);
  if(f===null)return toast("Enter followers as a whole number, e.g. 1200, 1,200 or 12.5k");
  for(const [v,label] of [[r,"Reach"],[e,"Engagement"],[pc,"Posts"]])
    if(v===null)return toast(label+": enter a whole number, e.g. 1200, 1,200 or 12.5k");
  const plat=document.getElementById("a-platform").value;
  const today=document.getElementById("a-date").value||karachiDate(); /* Cycle 21 (562) */
  if(!validDate(today))return toast("Enter a valid date");
  // Cycle 9 (265): mustaqbil ka record latest ban jata tha, be-had bara
  // number sync par girta tha
  if(today>karachiDate())return toast("Date is in the future. Enter today or an earlier date.");
  if(+f>1000000000000||+(r||0)>1000000000000||+(e||0)>1000000000000||+(pc||0)>1000000000)
    return toast("That number is too large. Please check it.");
  const account=document.getElementById("a-account").value.trim();
  if(charCount(account)>120) /* Cycle 18 (490) */return toast("Keep the account within 120 characters"); /* Cycle 14 (380/384) */
  if(hasBadChars(account)||linkLikeAccount(account)||badHandleShape(account)
      ||/^@+$/.test(account)||invisibleHandle(account)) /* Cycle 36 (878) + Cycle 37 (905) */
    return toast("Enter only a username for the account, not a link, just @, or hidden characters");
  const snapshot=JSON.parse(JSON.stringify(stats));
  /* Cycle 13 (359): edit mein platform/date/account badal do to
     purana record bhi reh jata tha aur naya bhi ban jata tha.
     Edit wala purana record pehle hat-ta hai, phir naya lagta hai. */
  if(editingStatKey){
    const [ep,ed,ea]=editingStatKey.split("\n");
    const oldIdx=stats.findIndex(x=>x.platform===ep&&x.date===ed&&(x.account||"")===ea);
    if(oldIdx>=0&&(ep!==plat||ed!==today||ea!==account))stats.splice(oldIdx,1);
  }
  const existing=stats.findIndex(x=>x.platform===plat&&x.date===today&&String(x.account||"").trim().replace(/^@+/,"") /* Cycle 34 (839) */.normalize("NFC").toLowerCase()===account.trim().replace(/^@+/,"").normalize("NFC").toLowerCase()); /* Cycle 14 (380) */
  /* Cycle 37 (906): had asal naye record par hai. Wahi record
     update ho to had nahi lagti, doosray account ka naya record
     5,000 se aagay nahi jata, purana editing key bhi nahi bachata */
  if(existing<0&&stats.length>=5000){stats=snapshot;return toast("Records are at the 5,000 limit. Delete some older records first.");}
  if(existing>=0){
    if(!(await askConfirm("A record for "+plat+" on "+today+" already exists ("+Number(stats[existing].followers).toLocaleString("en")+" followers). Replace it with these new numbers?"))){stats=snapshot;return;}
    const old=stats[existing];
    stats[existing]={date:today,platform:plat,account:account,followers:+f,
      reach:r===""?old.reach:+r,engagement:e===""?(old.engagement||0):+e,
      posts_count:pc===""?(old.posts_count||0):+pc,source:"manual"};
  }else stats.push({date:today,platform:plat,account:account,followers:+f,reach:+(r||0),engagement:+(e||0),posts_count:+(pc||0),source:"manual"});
  if(!store.set("sm-stats",stats)){stats=snapshot;return;}
  editingStatKey=null;
  fEl.value="";rEl.value="";eEl.value="";pEl.value="";
  analyticsPlatform=plat+"|"+account;renderStats();renderDash();
  toast(existing>=0?"Record updated":"Record saved");
}
function renderBio(){const el=document.getElementById("bio-list");
  el.innerHTML=(bio.length?bio.slice(0,200).map((b,i)=> /* Cycle 34 (853) */`<div class="item"><div class="main">
    <div class="title">${esc(b.name)}</div><div class="desc">${safeBioUrl(b.url)?`<a href="${esc(safeBioUrl(b.url))}"${/^https?:/.test(safeBioUrl(b.url))?' target="_blank" rel="noopener noreferrer"':""}>${esc(b.url)}</a>`:esc(b.url)}</div></div>
    <div class="acts"><button type="button" class="ghost" data-act="editBio" data-ev="click" data-args='[${i}]'>Edit</button>
    ${kebabMenu("More actions for "+b.name,[["Copy link","copyBioLink","["+i+"]"],["Move up","moveBio","["+i+",-1]"],["Move down","moveBio","["+i+",1]"],["Delete","delBio","["+i+"]",true]])}</div></div>`).join(""):
    '<div class="empty"><b>No bio links yet.</b> Add the link people ask for most, such as your portfolio, then the rest.</div>')+(bio.length>200?'<div class="empty">Showing the first 200 links of '+bio.length+' total.</div>':"");} /* Cycle 34 (853) */
function addBio(){
  const nameEl=document.getElementById("bio-name"),urlEl=document.getElementById("bio-url");
  const name=nameEl.value.trim(),url=urlEl.value.trim();
  if(!name||!url)return toast("Enter both a name and a link");
  if(hasBadChars(name))return toast("The name contains hidden control characters. Enter plain text."); /* Cycle 36 (878) */
  if(charCount(name)>120) /* Cycle 18 (490) + Cycle 24 (645): had har jagah 120 hai */return toast("Keep the name within 120 characters");
  if(url.length>500)return toast("Keep the link within 500 characters"); /* Cycle 14 (384) */
  const clean=safeBioUrl(url); /* Cycle 39 (943) */
  if(!clean||clean.length>500)return toast("Enter a valid link, email or phone number within 500 characters"); /* Cycle 28 (725) */
  const norm=u=>{try{const x=new URL(safeBioUrl(u));return x.protocol+"//"+x.host+x.pathname.replace(/\/$/,"")+x.search+x.hash;}catch(e){return safeBioUrl(u);}}; /* Cycle 26 (685) */
  if(bio.some(b=>norm(b.url)===norm(clean)))return toast("This link is already in the list and was not added again");
  if(bio.length>=5000)return toast("Links are at the 5,000 limit. Delete some older links first."); /* Cycle 34 (853) */
  bio.push({name:name,url:clean,sort:bio.reduce((m,b)=>Math.max(m,+b.sort||0),-1)+1}); /* Cycle 27 (704) */
  if(!store.set("sm-bio",bio)){bio.pop();return;}
  nameEl.value="";urlEl.value="";renderBio();renderLibrary();nameEl.focus();
  toast("Link added");
}
/* Funnel share links: the same bio list and the same draft the rest of the app uses. */
function addBioLink(name,url){
  const clean=safeBioUrl(url);
  if(!clean||clean.length>500){toast("Add a valid web address first");return false;}
  if(bio.some(b=>safeBioUrl(b.url)===clean)){toast("This link is already in your bio links");return false;}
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
async function editBio(i){
  const b=bio[i];if(!b)return;
  const name=await askPrompt("Link name",b.name);if(name===null)return;
  const url=await askPrompt("Link address",b.url);if(url===null)return;
  if(!name.trim()||!url.trim())return toast("Enter both a name and a link");
  if(hasBadChars(name))return toast("The name contains hidden control characters. Enter plain text."); /* Cycle 36 (878) */
  if(charCount(name.trim())>120||charCount(url.trim())>500) /* Cycle 18 (490) + Cycle 24 (645) */return toast("Keep the name within 120 characters and the link within 500");
  const clean=safeBioUrl(url.trim()); /* Cycle 39 (943) */
  if(!clean||clean.length>500)return toast("Enter a valid link, email or phone number within 500 characters"); /* Cycle 28 (725) */
  const norm=u=>{try{const x=new URL(safeBioUrl(u));return x.protocol+"//"+x.host+x.pathname.replace(/\/$/,"")+x.search+x.hash;}catch(e){return safeBioUrl(u);}}; /* Cycle 26 (685) */
  if(bio.some((x,j)=>j!==i&&norm(x.url)===norm(clean)))return toast("This link is already in the list");
  const before={name:b.name,url:b.url};
  b.name=name.trim();b.url=clean;
  if(!store.set("sm-bio",bio)){Object.assign(b,before);return;}
  renderBio();renderLibrary();toast("Link updated");
}
function moveBio(i,dir){
  const j=i+dir;if(j<0||j>=bio.length)return toast(dir<0?"Already at the top":"Already at the bottom");
  const before=JSON.parse(JSON.stringify(bio));
  const t=bio[i];bio[i]=bio[j];bio[j]=t;
  bio.forEach((b,k)=>b.sort=k);
  if(!store.set("sm-bio",bio)){bio=before;renderBio();return;}
  preserveFocus(()=>{renderBio();renderLibrary();});
  toast("Order updated");
}
function delBio(i){const removed=bio[i];if(!removed)return;bio.splice(i,1);
  if(!store.set("sm-bio",bio)){bio.splice(i,0,removed);return;}
  renderBio();renderLibrary();
  toast("Link deleted",()=>{bio.splice(Math.min(i,bio.length),0,removed);
    if(store.set("sm-bio",bio)){renderBio();renderLibrary();}});}
function copyBioLink(i){const b=bio[i];if(!b)return;
  const u=safeBioUrl(b.url);if(!u)return toast("This link is not valid, so it was not copied"); /* Cycle 39 (943) */
  copyText(u,"Link copied");}
function copyBio(){
  const rows=bio.map(b=>({name:b.name,url:safeBioUrl(b.url)})).filter(b=>b.url); /* Cycle 39 (943) */
  if(!rows.length)return toast("Add a valid link first");
  copyText(rows.map(b=>b.name+": "+b.url).join("\n"),
    "Full list copied"+(rows.length<bio.length?". "+plural(bio.length-rows.length,"invalid link","invalid links")+" skipped":""));
}
/* Extra data kept outside the main lists: accounts and queue times, plus the module data (Contacts, Competitors, Sites, Campaigns, AI replies, media library, WhatsApp). */
const BACKUP_EXTRA_KEYS=["sm-custom-accounts","sm-account-overrides","sm-accounts-list","sm-queue-slots","sm-tz",
  "sm-contacts","sm-competitors","sm-competitors-meta","sm-sites","sm-campaigns","sm-ai-dm","sm-media-library","sm-wa-local-threads",
  "sm-wa-saved-replies","sm-wa-thread-meta","sm-wa-tools","sm-wa-local-rule-drafts","sm-brands","sm-prefs"];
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
  const a=document.createElement("a");
  let theme="";try{theme=localStorage.getItem("sm-theme")||""}catch(e){}
  /* Cycle 15 (412): apnay add kiye accounts, naam ki tabdeeli,
     queue waqt aur timezone bhi backup mein jatay hain */
  const extra=readPersonalBackupSnapshot();
  a.href=URL.createObjectURL(new Blob([JSON.stringify({version:1,exportedAt:new Date().toISOString(),employees:members,posts:posts,notes:notes,stats:stats,outreach:outreach,connected:connected,bio:bio,customItems:customItems,mediaLinks:mediaLinks,inbox:inbox,extra:extra,settings:{theme:theme,backendUrl:backend.url||"",backendEmail:backend.email||""}},null,2)],{type:"application/json"}));
  a.download="omnisocial-backup-"+karachiDate()+".json";document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);try{localStorage.setItem("sm-last-backup",karachiDate())}catch(e){}renderBackupNote();toast("Backup downloaded"); /* Cycle 24 (646): backup tareekh Karachi par hai */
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
  const urlKeys=new Set(["url","src","thumbSrc","media","formAction","href","website","link","avatar"]);
  const strip=(t,max)=>String(t).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g,"").slice(0,max);
  const clean=(val,depth,hint)=>{
    if(depth>8)return undefined;
    if(val===null||typeof val==="boolean")return val;
    if(typeof val==="number")return Number.isFinite(val)?val:0;
    if(typeof val==="string"){
      const big=["customHtml","customCss","customJs","thumbSrc","src"].includes(hint);
      const text=strip(val,big?120000:8000);
      return urlKeys.has(hint)&&badUrl.test(text)?"":text;}
    if(Array.isArray(val)){const out=[];
      for(let i=0;i<val.length&&i<(depth===0?2000:200);i++){const item=clean(val[i],depth+1,"");if(item!==undefined)out.push(item);}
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
  const listCaps={"sm-contacts":2000,"sm-competitors":200,"sm-sites":100,"sm-campaigns":200,"sm-media-library":40,"sm-wa-local-threads":200,"sm-wa-saved-replies":100,"sm-brands":50};
  const mapCaps={"sm-competitors-meta":64,"sm-ai-dm":64,"sm-wa-thread-meta":500,"sm-wa-tools":8,"sm-wa-local-rule-drafts":8,"sm-prefs":8};
  const out={};
  for(const [k,value] of Object.entries(isObj(extra)?extra:{})){
    if(Object.hasOwn(listCaps,k)){
      if(!Array.isArray(value)||value.length>listCaps[k]||!value.every(isObj))continue;
      out[k]=k==="sm-sites"?cleanSites(value):value.map(item=>clean(item,1,"")).filter(isObj);
    }else if(Object.hasOwn(mapCaps,k)){
      if(!isObj(value)||Object.keys(value).length>mapCaps[k])continue;
      out[k]=clean(value,0,"")||{};
    }
  }
  return out;
}
function importData(input){
  const file=input.files[0];input.value="";
  if(!file)return;
  if(file.size>10485760)return toast("File is too large. Provide a backup file under 10 MB.");
  if(file.size===0)return toast("File is empty. Provide a backup file.");
  file.text().then(async t=>{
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
    if(!(await askConfirm(counts+"."+(dropped?" "+plural(dropped,"record","records")+" will be skipped as invalid or duplicate.":"")+" Only the sections in the backup will change; other data stays as is. Exporting from Settings first is recommended. Import now?")))return;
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
        try{localStorage.setItem("sm-theme",d.settings.theme)}catch(e){}paintTheme();}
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
        "sm-accounts-list":v=>Array.isArray(v)&&v.length>=1&&v.length<=100&&v.every(okAcc), /* Cycle 29 (742) */
        /* Cycle 29 (751): override asal mein {name,user} hota hai,
           purani jaanch string maang kar sab rok deti thi. */
        "sm-account-overrides":v=>v&&typeof v==="object"&&!Array.isArray(v)&&Object.keys(v).length<=100&&Object.entries(v).every(([k,val])=>/^\d+$/.test(k)&&val&&typeof val==="object"&&typeof val.name==="string"&&typeof val.user==="string"&&hasVisible(val.name)&&!invisibleHandle(val.user)&&charCount(val.name)<=120&&charCount(val.user)<=120&&!!val.user.trim() /* Cycle 31 (775) */&&!hasBadChars(val.name)&&!hasBadChars(val.user)),
        "sm-queue-slots":v=>Array.isArray(v)&&v.length<=24&&v.every(t=>normTime(t)), /* Cycle 38 (935) */
        "sm-tz":v=>typeof v==="string"&&normTz38(v)&&["asia/karachi","asia_karachi","karachi_pakistan","asia/dubai","asia_dubai","dubai_uae" /* Cycle 40 (963) */,"europe/london","america/new_york","america/los_angeles","utc","pkt","karachi","dubai","london","nyc","new_york","los_angeles","la","gmt","utc+5","utc+05:00","gmt+5","pakistan_time","utc+4","utc+04:00","utc+0"] /* Cycle 39 (941) */.includes(v.trim().toLowerCase().replace(/\s*\/\s*/g,"/").replace(/[\s-]+/g,"_"))}; /* Cycle 38 (920) */
      Object.keys(okExtra).forEach(k=>{if(k in d.extra&&okExtra[k](d.extra[k])){
        const extraVal=k==="sm-queue-slots"?[...new Set(d.extra[k].map(t=>normTime(t)))].sort() /* Cycle 38 (935) */
          :k==="sm-tz"?normTz38(d.extra[k]):d.extra[k]; /* Cycle 38 (920) */
        try{localStorage.setItem(k,JSON.stringify(extraVal));extraApplied=true;}catch(e){}}});
    }
    const modulePrefs=validateBackupPreferences(d.extra);
    Object.entries(modulePrefs).forEach(([k,v])=>{try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}});
    if(Object.keys(modulePrefs).length){window.OmniContacts?.load?.();window.OmniCampaigns?.load?.();window.OmniSites?.load?.();window.OmniWhatsAppInbox?.refresh?.();
      window.OmniContacts?.render?.();window.OmniCampaigns?.render?.();window.OmniSites?.render?.();}
    resetEditUI();resetComposerSettings();document.getElementById("p-text").value="";
    clearComposerDraftStorage();paintDraftState();
    renderAll();toast("Data imported: "+counts+(extraApplied?". Refresh the page to apply accounts and queue times":"")); /* Cycle 15 (412) */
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
  const map={"YouTube":"<b>Title:</b> "+esc(sliceChars(first,100)||"first line will be the title") /* Cycle 32 (798) */+"<br>Use a 1280x720 thumbnail and keep the title within 100 characters.",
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
  document.getElementById("pv-body").innerHTML=`<div class="pv-card">
    <div class="pv-profile"><span class="pv-avatar" data-dyn="background:${esc(info.color)};color:${avatarTextColor(info.color)}" aria-hidden="true">${esc(initials)}</span>
      <span><span class="pv-name">${esc(chosenAccount)}</span><br><span class="pv-handle">${esc(plat)}${isConnectedAccount(plat,chosenAccount)?" — connected":""}</span></span>
      <span class="pv-platform plat-name">${platChip(plat)}${esc(plat)}</span></div>
    <div>${text?pvTags(visible)+(cut?`<span class="pv-cut" title="This part is over the limit">${pvTags(cut)}${textCount>lim+280?"…":""}</span>`:""):'<span class="placeholder">Write a caption and the preview will build here.</span>'}</div>
    ${pvSpecific(plat,text)}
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
  document.getElementById("pv-when").textContent=date?("Schedule: "+date+(time?" "+time:"")):"No date set yet";
  document.getElementById("pv-comment").textContent=comment?"First comment is in the preview":"";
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
function addCustomItem(){
  const kind=document.getElementById("custom-kind").value;
  const name=document.getElementById("custom-name").value.trim();
  const content=preserveText(document.getElementById("custom-content").value); /* Cycle 32 (799) */
  if(!name||!content)return toast("Enter both a name and text");
  if(hasBadChars(name)||hasBadChars(content))return toast("The name or text contains hidden control characters. Paste plain text."); /* Cycle 36 (878) */
  if(charCount(name)>120||charCount(content)>5000) /* Cycle 18 (490) */return toast("Keep the name within 120 characters and the text within 5,000"); /* Cycle 14 (384) */
  if(customItems.some(x=>x.kind===kind&&normSearch(x.name)===normSearch(name))) /* Cycle 27 (705) */
    return toast("A set with this name already exists. Choose another name.");
  if(customItems.length>=5000)return toast("Sets are at the 5,000 limit. Delete some older sets first."); /* Cycle 34 (853) */
  customItems.push({kind:kind,name:name,content:content});
  if(!store.set("sm-custom",customItems)){customItems.pop();return;}
  document.getElementById("custom-name").value="";document.getElementById("custom-content").value="";
  renderCustomItems();renderLibrary();toast("Custom set saved");}
async function editCustomItem(i){
  const x=customItems[i];if(!x)return;
  const name=await askPrompt("Set name",x.name);if(name===null)return;
  const content=await askPrompt("Set text",x.content);if(content===null)return;
  if(!name.trim()||!hasVisible(content))return toast("Enter both a name and text"); /* Cycle 32 (799) */
  if(hasBadChars(name)||hasBadChars(content))return toast("The name or text contains hidden control characters. Paste plain text."); /* Cycle 36 (878) */
  if(charCount(name.trim())>120||charCount(preserveText(content))>5000) /* Cycle 18 (490) */return toast("Keep the name within 120 characters and the text within 5,000");
  if(customItems.some((y,j)=>j!==i&&y.kind===x.kind&&normSearch(y.name)===normSearch(name.trim()))) /* Cycle 27 (705) */
    return toast("A set with this name already exists. Choose another name.");
  const before={name:x.name,content:x.content};
  x.name=name.trim();x.content=preserveText(content); /* Cycle 32 (799) */
  if(!store.set("sm-custom",customItems)){Object.assign(x,before);return;}
  renderCustomItems();renderLibrary();toast("Set updated");
}
async function editBuiltinItem(kind,idx){
  const src=kind==="hashtag"?TAGSETS:PROMPTS;
  const item=src[idx];if(!item)return;
  let mine=customItems.findIndex(x=>x.kind===kind&&x.name===(item[0]+" (mera)"));
  if(mine<0){
    if(customItems.length>=5000)return toast("Sets are at the 5,000 limit. Delete some older sets first."); /* Cycle 34 (853) */
    customItems.push({kind:kind,name:item[0]+" (mera)",content:item[1]});
    if(!store.set("sm-custom",customItems)){customItems.pop();return;}
    mine=customItems.length-1;
    toast("This built-in set is now your own copy. Edit it now; the original stays unchanged.");
  }
  renderCustomItems();renderLibrary();
  await editCustomItem(mine);
}
function delCustomItem(i){const removed=customItems[i];if(!removed)return;
  customItems.splice(i,1);
  if(!store.set("sm-custom",customItems)){customItems.splice(i,0,removed);return;}
  renderCustomItems();renderLibrary();
  toast("Set deleted",()=>{customItems.splice(Math.min(i,customItems.length),0,removed);
    if(store.set("sm-custom",customItems)){renderCustomItems();renderLibrary();}});}
function renderCustomItems(){
  const tagBox=document.getElementById("tags"),promptBox=document.getElementById("prompts");
  if(!tagBox||!promptBox)return;
  const baseTags=TAGSETS.map(([n,t],i)=>`<div class="item clickrow flexrow"><button type="button" class="plain grow-left" data-act="copyText" data-ev="click" data-args='["$datasetT","Hashtags copied"]' data-t="${esc(t)}"><span class="title">${esc(n)}</span><span class="desc dblock">${esc(t)}</span></button><button type="button" class="plain" data-act="editBuiltinItem" data-ev="click" data-args='["hashtag",${i}]'>Edit</button></div>`).join("");
  const basePrompts=PROMPTS.map(([n,t],i)=>`<div class="item clickrow flexrow"><button type="button" class="plain grow-left" data-act="copyText" data-ev="click" data-args='["$datasetT","Prompt copied"]' data-t="${esc(t)}"><span class="title">${esc(n)}</span><span class="desc dblock">${esc(t)}</span></button><button type="button" class="plain" data-act="editBuiltinItem" data-ev="click" data-args='["prompt",${i}]'>Edit</button></div>`).join("");
  const mine=kind=>customItems.map((x,i)=>({x:x,i:i})).filter(({x})=>x.kind===kind).slice(0,200).map(({x,i})=> /* Cycle 34 (853) */
    `<div class="item clickrow flexrow"><button type="button" class="plain grow-left" data-act="copyText" data-ev="click" data-args='["$datasetT","Copied"]' data-t="${esc(x.content)}"><span class="title">${esc(x.name)} (yours)</span><span class="desc dblock">${esc(x.content)}</span></button><button type="button" class="plain" data-act="editCustomItem" data-ev="click" data-args='[${i}]'>Edit</button><button type="button" class="plain" data-act="delCustomItem" data-ev="click" data-args='[${i}]'>Delete</button></div>`).join("");
  tagBox.innerHTML=mine("hashtag")+baseTags;
  promptBox.innerHTML=mine("prompt")+mine("template")+mine("note")+mine("media")+basePrompts; /* Cycle 13 (365) + Cycle 39 (953) */
  const sug=document.getElementById("tag-suggest");
  if(sug)sug.innerHTML=[...customItems.filter(x=>x.kind==="hashtag").slice(0,200) /* Cycle 34 (853) */.map(x=>[x.name+" (mera)",x.content]),...TAGSETS]
    .map(([n,t])=>`<button type="button" class="chipbtn" data-act="addTagSet" data-ev="click" data-args='["$this"]' data-t="${esc(t)}">${esc(n)}</button>`).join("");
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
  renderMediaLinks();toast("Media link saved");}
function delMediaLink(i){const removed=mediaLinks[i];if(!removed)return;
  mediaLinks.splice(i,1);
  if(!store.set("sm-media",mediaLinks)){mediaLinks.splice(i,0,removed);return;}
  renderMediaLinks();toast("Media link deleted");}
function renderMediaLinks(q=""){
  const el=document.getElementById("media-list");if(!el)return;
  q=searchFold(String(q||"").trim());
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
  el.innerHTML=(rows.length?rows.map(x=>`<div class="item"><div class="main"><div class="title">${esc(x.name)}</div>
    <div class="desc"><a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">${esc(x.url)}</a></div></div>
    <div class="acts"><button type="button" class="ghost" data-act="useMediaInComposer" data-ev="click" data-args='["${escArg(x.url)}"]'>Use in composer</button>
    ${kebabMenu("More actions for "+x.name,[["Copy link","copyText","[\""+escArg(x.url)+"\",\"Media link copied\"]"]].concat(x.post?[]:[["Delete","delMediaLink","["+x.i+"]",true]]))}</div></div>`).join("")
    :(q?'<div class="empty"><b>No media links match that search.</b></div>':'<div class="empty"><b>No media links saved yet.</b> Add a photo or video link above and attach it from the composer.</div>'))
    +(matches.length>200?'<div class="empty">Showing the first 200 media links of '+matches.length+' matching total.</div>':"");
  return rows.length;
}
async function useMediaInComposer(url){
  const el=document.getElementById("p-media");
  if(el.value.trim()&&el.value.trim()!==url
    &&!(await askConfirm("The composer already has media attached. Replace it with this link?")))return;
  el.value=url;
  openSection("composer");renderPreview();saveComposerDraft();
  toast("Media link added to the composer");
}
const csvCell=v=>{let t=String(v??"");if(/^'?\s*[=+\-@|]/.test(t)||/^'?[\t\r]/.test(t))t="'"+t; /* Cycle 36 (893): | se shuru value bhi spreadsheet formula nahi banti */ /* Cycle 32 (815) */ /* Cycle 17 (457) */
  return /[",\n\r]/.test(t)?'"'+t.replace(/"/g,'""')+'"':t;};
function downloadText(name,text,type){
  const a=document.createElement("a");
  a.href=URL.createObjectURL(new Blob(["\uFEFF"+text],{type:type||"text/csv;charset=utf-8"})); /* Cycle 35 (867) */
  a.download=name;document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),4000);}
function exportCSV(kind){
  if(kind==="posts"){
    /* Cycle 15 (411): qism, timezone, variant aur result bhi CSV
       mein jatay hain, wapis import par post adhoori nahi banti.
       Phone wali photo CSV mein nahi jati (base64 se file phoolti hai). */
    const rows=[["date","time","platform","account","status","text","comment","media","recycle","post_type","timezone","variants","result_reach","result_saves","result_clicks"],
      ...posts.map(p=>[p.date,p.time,p.platform,p.account,p.status,p.text,p.comment,/^data:/.test(p.media||"")?"":p.media,p.recycle,p.post_type||"post",p.timezone||"Asia/Karachi",JSON.stringify(p.variants||{}),p.result_reach||0,p.result_saves||0,p.result_clicks||0])];
    downloadText("omnisocial-posts-"+karachiDate()+".csv",rows.map(r=>r.map(csvCell).join(",")).join("\n")+"\n"); /* Cycle 24 (646) */
    /* Cycle 30 (768): jo CSV mein nahi gaya, wo saaf kaha jata hai */
    const teamN=posts.filter(p=>p.workspace_id).length;
    const photoN=posts.filter(p=>/^data:/.test(p.media||"")).length;
    toast(plural(posts.length,"post","posts")+" exported to CSV"
      +(teamN?". "+plural(teamN,"team post","team posts")+" will become personal on re-import":"")
      +(photoN?". "+plural(photoN,"photo from phone","photos from phone")+" not included in the CSV; included in backup export":""));
  }else{
    /* Cycle 29 (744): status ki tareekhein bhi jatay hain */
    const rows=[["brand","from_account","date","status","website_issue","note","reply","next_action","status_date","status_dates"],
      ...outreach.map(o=>[o.brand,o.from,o.date,o.status,o.website_issue||"",o.note||"",o.reply||"",o.next_action||"",o.statusDate||"",JSON.stringify(o.statusDates||{})])];
    downloadText("omnisocial-brands-"+karachiDate()+".csv",rows.map(r=>r.map(csvCell).join(",")).join("\n")+"\n"); /* Cycle 24 (646) */
    toast(plural(outreach.length,"brand","brands")+" exported to CSV");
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
  const rows=[];let row=[],cell="",quoted=false,afterQuote=false;
  for(let i=0;i<text.length;i++){const c=text[i];
    if(quoted){if(c==='"'){if(text[i+1]==='"'){cell+='"';i++;}else{quoted=false;afterQuote=true;}}else cell+=c;}
    /* Cycle 37 (911): cell se pehle walay space ke baad quote bhi
       quoted cell hai, caption comma par nahi toot-ta */
    else if(c==='"'&&cell.trim()===""){cell="";quoted=true;}
    else if(afterQuote&&(c===" "||c==="\t")){/* band quote ke baad walay space caption nahi hain */}
    else if(c===delim){row.push(cell);cell="";afterQuote=false;}
    else if(c==="\n"){row.push(cell);rows.push(row);row=[];cell="";afterQuote=false;}
    /* Cycle 38 (930): "abc"x ya "abc" "def" kharab CSV hai,
       chup chaap abc x nahi banta, poora import rukta hai */
    else if(afterQuote)return null;
    else{cell+=c;afterQuote=false;}} /* Cycle 16 (436): beech wala quote caption ka hisa hai */
  if(quoted)return null; /* Cycle 37 (911): band na hua quote poori file kharab hai, aadha import nahi */
  if(cell||row.length){row.push(cell);rows.push(row);}
  return rows.filter(r=>r.some(c=>String(c).trim()));
}
function importCSV(input,kind){
  const file=input.files[0];input.value="";if(!file)return;
  if(file.size>10485760)return toast("File is too large. Provide a file under 10 MB.");
  file.text().then(t=>{
    const rows=parseCSV(t);
    if(!rows)return toast("The CSV quoting is invalid. Fix the file and import again; nothing was imported."); /* Cycle 38 (930) */ /* Cycle 37 (911) */
    if(rows.length<2)return toast("No rows found after the CSV header");
    const headAliases38={caption:"text",post_text:"text",content:"text",message:"text",platform_name:"platform",channel:"platform",network:"platform",account_handle:"account",account_name:"account",handle:"account",username:"account",first_comment:"comment",media_link:"media",media_url:"media",image_url:"media",video_url:"media",image:"media",photo_url:"media",posttype:"post_type",type:"post_type",time_zone:"timezone",tz:"timezone",from:"from_account",sender_account:"from_account",website:"website_issue",issue:"website_issue",next:"next_action",reach:"result_reach",saves:"result_saves",clicks:"result_clicks",scheduled_date:"date",schedule_date:"date",publish_date:"date",post_date:"date",scheduled_time:"time",publish_time:"time",brand_name:"brand",company:"brand",dm_date:"date",sent_date:"date",caption_text:"text",post_caption:"text",social_platform:"platform",social_network:"platform",account_username:"account",profile_handle:"account",brand_handle:"brand",scheduled_at:"date",publish_at:"date"}; /* Cycle 40 (970) */ /* Cycle 39 (952): doosray tools walay header bhi chaltay hain */
    const head=rows[0].map(h=>{const k=String(h).trim().toLowerCase().replace(/[\s-]+/g,"_");return headAliases38[k]||k;}); /* Cycle 38 (928): Post Type / First comment walay header bhi chaltay hain */
    /* Cycle 25 (664): duplicate header par pehla column chup chaap
       jeet jata tha, doosra data ghayab ho jata tha */
    const dupHead=head.filter((h,i)=>h&&head.indexOf(h)!==i);
    if(dupHead.length)return toast("Duplicate CSV header: "+dupHead[0]+". Use each header once, then import again.");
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
    let added=0,skipped=0;
    if(kind==="posts"){
      const snap=JSON.parse(JSON.stringify(posts));
      const seenCsv=new Set(posts.map(x=>x.platform+"\n"+x.text+"\n"+(x.date||"")+"\n"+String(x.account||"").trim().replace(/^@+/,"").normalize("NFC").toLowerCase())); /* Cycle 30 (756) */
      rows.slice(1).forEach(r=>{
        if(r.length>head.length){skipped++;return;} /* Cycle 25 (664): extra column wala data chup chaap nahi urta */
        const text=getRaw(r,"text"),plat=resolvePlatform(get(r,"platform")); /* Cycle 29 (745) */
        /* Cycle 31 (777): na-dikhne wala caption/comment/account aur
           5,000 se zyada post import nahi hotay, sync nahi girta */
        if(posts.length>=5000){skipped++;return;}
        if(!text.trim()||!hasVisible(text)||!plat){skipped++;return;}
        if(getRaw(r,"comment").trim()&&!hasVisible(getRaw(r,"comment"))){skipped++;return;}
        if(invisibleHandle(get(r,"account"))){skipped++;return;}
        // Cycle 14 (389): duplicate, mustaqbil ki posted, kharab
        // date/media chup chaap theek nahi hotay, line skip hoti hai
        const csvDate39=get(r,"date")?(normDate39(get(r,"date"))||normDate39(get(r,"date").split(/[ T]/)[0])):""; /* Cycle 39 (937) + Cycle 40 (970): scheduled_at */
        const csvKey=plat+"\n"+text+"\n"+csvDate39+"\n"+String(get(r,"account")||defaultAccountFor(plat)).trim().replace(/^@+/,"").normalize("NFC").toLowerCase(); /* Cycle 30 (756) */
        if(seenCsv.has(csvKey)){skipped++;return;}
        if(get(r,"date")&&!csvDate39){skipped++;return;} /* Cycle 39 (937) */
        if(get(r,"media")&&(!safeUrl(get(r,"media"))||safeUrl(get(r,"media")).length>500)){skipped++;return;} /* Cycle 22 (573) + Cycle 28 (725) */
        /* Cycle 15 (411): ghalat status/time/recycle/qism/timezone
           chup chaap theek nahi hotay, line skip hoti hai */
        const csvStatus38=get(r,"status")?normEnum38(get(r,"status"),Object.keys(STATUS_LABEL),""):"draft";if(get(r,"status")&&!csvStatus38){skipped++;return;} /* Cycle 38 (928) */ /* Cycle 25 (654) */
        const csvTime38=get(r,"time")?normTime(get(r,"time")):(get(r,"date")&&get(r,"date").split(/[ T]/)[1]?normTime(get(r,"date").split(/[ T]/)[1]):"");if(get(r,"time")&&!csvTime38){skipped++;return;} /* Cycle 38 (922) + Cycle 40 (970) */
        /* Cycle 23 (623): recycle saaf number ho, account grapheme par */
        const csvRecycle38=normRecycle39(get(r,"recycle"));if(get(r,"recycle")&&!/^(0|7|14|30)(\s*days?)?$|^every\s+(7|14|30)\s+days?$|^(none|off|never|no|weekly|fortnightly|monthly|every week|1 week|2 weeks|every month|1 month)$/i /* Cycle 40 (965) */.test(get(r,"recycle").trim())){skipped++;return;} /* Cycle 38 (928) + Cycle 39 (945) */
        if(charCount(normHandle40(get(r,"account")))>120||linkLikeAccount(normHandle40(get(r,"account")))||badHandleShape(normHandle40(get(r,"account")))||/^@+$/.test(normHandle40(get(r,"account")))){skipped++;return;} /* Cycle 40 (957) */ /* Cycle 20 (535) + Cycle 26 (672) + Cycle 28 (724) */
        const csvType38=get(r,"post_type")?normEnum38(get(r,"post_type"),["post","reel","story","carousel","video","text"],""):"post";if(get(r,"post_type")&&!csvType38){skipped++;return;} /* Cycle 38 (928) */
        const csvTz38=get(r,"timezone")?normTz38(get(r,"timezone")):"Asia/Karachi";
        if(get(r,"timezone")&&!["asia/karachi","asia/dubai","europe/london","america/new_york","america/los_angeles","utc","pkt","karachi","dubai","london","nyc","new_york","los_angeles","la","gmt","utc+5","utc+05:00","gmt+5","pakistan_time","utc+4","utc+04:00","utc+0"] /* Cycle 39 (941) */.includes(get(r,"timezone").trim().toLowerCase().replace(/\s*\/\s*/g,"/").replace(/[\s-]+/g,"_"))){skipped++;return;} /* Cycle 38 (920/928) */
        let csvVariants={};
        if(get(r,"variants")){try{csvVariants=JSON.parse(get(r,"variants"));}catch(e){skipped++;return;}
          if(csvVariants&&typeof csvVariants==="object"&&!Array.isArray(csvVariants)){
            const nv38={};let dup38=false;
            for(const [rk,rv] of Object.entries(csvVariants)){const ck=resolvePlatform(rk);if(!ck||Object.hasOwn(nv38,ck)){dup38=true;break;}nv38[ck]=rv;}
            csvVariants=dup38?null:nv38; /* Cycle 38 (921) */}
          if(!csvVariants||typeof csvVariants!=="object"||Array.isArray(csvVariants)
            ||Object.entries(csvVariants).some(([k,v])=>!Object.hasOwn(LIMITS,k)||typeof v!=="string"||hasBadChars(v)||charCount(v)>LIMITS[k]||(v.trim()&&!hasVisible(v)))){skipped++;return;} /* Cycle 31 (777) */ /* Cycle 25 (654) + Cycle 28 (724) */} /* Cycle 20 (535): anjaan platform variant nahi */
        const csvNum=n=>{const v=_num(get(r,n));return get(r,n)&&Number.isFinite(v)&&v>=0&&Number.isInteger(v)&&v<=1000000000000?v:(get(r,n)?-1:0);}; /* Cycle 39 (946): 1,000 / 12.5k */
        if(csvNum("result_reach")<0||csvNum("result_saves")<0||csvNum("result_clicks")<0){skipped++;return;}
        if(csvStatus38==="posted"&&csvDate39&&(csvDate39>todayInTz(csvTz38)
          ||(csvTime38&&postDueMs({date:csvDate39,time:csvTime38,timezone:csvTz38})>Date.now()))){skipped++;return;} /* Cycle 38 (928) + Cycle 39 (937) */
        // Cycle 9 (263): purani had (63206/2200) par text chup chaap kat
        // jata tha, platform limit se lambi post bhi ready ban jati thi
        /* Cycle 23 (623): draft/review lambi ho sakti hai; ready/
           posted par asal shakl (variant ho to wahi) limit mein ho */
        const csvStatus=csvStatus38; /* Cycle 38 (928) */
        const csvVariant=csvVariants[plat]||(plat==="LinkedIn Page"?csvVariants["LinkedIn Profile"]:"");
        const csvEffective=(typeof csvVariant==="string"&&csvVariant.trim())?csvVariant:text;
        if(charCount(text)>70000||charCount(getRaw(r,"comment"))>5000||hasBadChars(text)||hasBadChars(getRaw(r,"comment")) /* Cycle 28 (724) + Cycle 29 (745) */
          ||(["ready","posted"].includes(csvStatus)&&(charCount(csvEffective)>(LIMITS[plat]||70000)||charCount(getRaw(r,"comment"))>Math.min(5000,LIMITS[plat]||5000)))){skipped++;return;}
        const p={id:uid(),order:nextOrder(),platform:plat,account:normHandle40(get(r,"account"))||defaultAccountFor(plat), /* Cycle 40 (957) */
          date:csvDate39,time:csvTime38, /* Cycle 39 (937) */
          status:csvStatus38,text:text, /* Cycle 38 (922/928) */
          comment:getRaw(r,"comment"),media:safeUrl(get(r,"media")), /* Cycle 29 (745) */
          recycle:csvRecycle38,post_type:csvType38,
          timezone:csvTz38, /* Cycle 38 (920/928) */
          result_reach:csvNum("result_reach"),result_saves:csvNum("result_saves"),result_clicks:csvNum("result_clicks"),
          workspace_id:null,workspace_name:"",server_id:null,history:[{at:karachiDate(),what:"Imported from CSV"}],variants:csvVariants}; /* Cycle 15 (411) */
        if(p.status==="ready"&&!p.date)p.status="draft";
        seenCsv.add(csvKey); /* Cycle 24 (650): skip hui line baad wali sahi line ko duplicate nahi banati */
        posts.push(p);added++;});
      if(!store.set("sm-posts",posts)){posts=snap;return;}
      renderPosts();renderDash();
    }else{
      const snap=JSON.parse(JSON.stringify(outreach));
      rows.slice(1).forEach(r=>{
        if(r.length>head.length){skipped++;return;} /* Cycle 25 (664): extra column wala data chup chaap nahi urta */
        if(outreach.length>=5000){skipped++;return;} /* Cycle 31 (777) */
        const brand=normBrand(get(r,"brand"));
        if(!brand||outreach.some(o=>normSearch(o.brand)===normSearch(brand))){skipped++;return;} /* Cycle 27 (705) */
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
        outreach.push({id:uid(),brand:brand,from:get(r,"from_account")||"" /* Cycle 31 (776) */,date:date,
          status:status,statusDate:csvDates[status],statusDates:csvDates,
          website_issue:getRaw(r,"website_issue"),note:getRaw(r,"note"),
          reply:getRaw(r,"reply"),next_action:getRaw(r,"next_action")});
        added++;});
      if(!store.set("sm-outreach",outreach)){outreach=snap;return;}
      renderOutreach();renderDash();
    }
    toast(added+" added"+(skipped?", "+skipped+" invalid or duplicate rows skipped":""));
  }).catch(()=>toast("CSV could not be read. Check the file."));
}
async function enableNotifications(btn){
  const state=document.getElementById("notify-state");
  if(!("Notification" in window)){if(state)state.textContent="This browser does not support notifications.";return;}
  const perm=await Notification.requestPermission();
  if(state)state.textContent=perm==="granted"?"Notifications are on. You will be alerted here when a follow-up is due.":"Permission was not granted, so notifications will stay off.";
  if(perm==="granted")checkNotifications(true);
}
function checkNotifications(force){
  if(!("Notification" in window)||Notification.permission!=="granted")return;
  const due=dueCount();
  const expiring=connections.filter(c=>c.expiry_state==="expiring_soon"||c.status==="reconnect_needed").length;
  let last="";try{last=localStorage.getItem("sm-notify-day")||""}catch(e){}
  if(!force&&last===karachiDate())return; /* Cycle 24 (646) */
  if(due||expiring){
    new Notification("OmniSocial",{body:(due?due+" follow-ups due. ":"")+(expiring?expiring+" accounts need to be reconnected.":"")});
    try{localStorage.setItem("sm-notify-day",karachiDate())}catch(e){} /* Cycle 24 (646) */
  }
}
function renderLibrary(){
  const q=searchFold(((document.getElementById("lib-search")||{}).value||"").trim()); /* Cycle 26 (682) */
  if(q)document.querySelectorAll(".libgroup").forEach(g=>g.style.display="");
  const links=renderMediaLinks(q)||0;
  let shown=links;
  document.querySelectorAll("#tags .clickrow, #prompts .clickrow").forEach(el=>{
    const hit=!q||searchFold(el.textContent) /* Cycle 32 (811) */.includes(q) /* Cycle 26 (682) */;
    el.style.display=hit?"":"none";if(hit)shown++;
  });
  document.querySelectorAll("#bio-list .item").forEach(el=>{ /* Cycle 15 (420) */
    const hit=!q||searchFold(el.textContent) /* Cycle 32 (811) */.includes(q) /* Cycle 26 (682) */;
    el.style.display=hit?"":"none";if(hit)shown++;
  });
  setCount("lib-count",q?plural(shown,"item found","items found"):"");
}
async function useTemplate(el){
  const t=document.getElementById("p-text");
  if(t.value.trim()&&t.value.trim()!==el.dataset.t.trim()&&
     !(await askConfirm("A caption is already written. Applying this template will replace it. Continue?")))return;
  t.value=el.dataset.t;t.dispatchEvent(new Event("input"));updateCount();renderPreview();t.focus();
  toast("Template loaded. Replace the bracketed parts with your own detail");
}
document.getElementById("templates").innerHTML=TEMPLATES.map(([n,t])=>
 `<button type="button" class="item clickrow" data-act="useTemplate" data-ev="click" data-args='["$this"]' data-t="${esc(t)}">
  <div class="main"><div class="title">${esc(n)}</div><div class="desc">${esc(t)}</div></div></button>`).join("");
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
updateBulkCount();
function onEnter(id,fn){const el=document.getElementById(id);if(!el)return;
  /* Scan fix: Enter dabaye rakhne par key repeat se wahi kaam
     baar baar nahi chalta (double invite/workspace nahi banta) */
  el.addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.repeat){e.preventDefault();fn();}});}
onEnter("o-brand",addOutreach);
onEnter("a-followers",addStat);onEnter("a-reach",addStat);
onEnter("a-engagement",addStat);onEnter("a-posts",addStat);
(function fillAnalyticsPlatforms(){const opts=PLATFORM_DEFS.map(d=>`<option>${esc(d.name)}</option>`).join("");const a=document.getElementById("a-platform");if(a)a.innerHTML=opts;const f=document.getElementById("a-filter");if(f)f.innerHTML='<option value="">All platforms</option>'+opts;})();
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
onEnter("in-sender",addInbox);onEnter("in-message",addInbox);
onEnter("team-new-ws",()=>createWorkspace());
onEnter("team-email",()=>inviteMember());
onEnter("team-accept-ws",()=>acceptInvite());
onEnter("team-accept-token",()=>acceptInvite());
onEnter("custom-name",addCustomItem);onEnter("custom-content",addCustomItem);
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
  const meta=document.querySelector('meta[name="theme-color"]');
  if(meta)meta.setAttribute("content",light?"#f7f7f5":"#141415");
  // Issue 6: favicon aur manifest bhi theme ke saath badaltay hain
  const fav=document.getElementById("favicon");
  if(fav)fav.href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><rect width='100' height='100' rx='22' fill='"+(light?"%23f7f7f5":"%2319191b")+"'/><circle cx='50' cy='50' r='14' fill='%238b5cf6'/></svg>";
  const man=document.getElementById("manifest-link");
  if(man)man.href="manifest-light.webmanifest";}
themeBtn.addEventListener("click",()=>{const next=document.documentElement.dataset.theme==="light"?"dark":"light";
  document.documentElement.dataset.theme=next;try{localStorage.setItem("sm-theme",next)}catch(e){}paintTheme();});
paintTheme();
if("serviceWorker" in navigator&&location.protocol.startsWith("http")){
  navigator.serviceWorker.register("sw.js").then(reg=>{
    reg.addEventListener("updatefound",()=>{const nw=reg.installing;if(!nw)return;
      nw.addEventListener("statechange",()=>{
        if(nw.state==="installed"&&navigator.serviceWorker.controller)
          toast("A new version is available. Refresh the page",()=>location.reload());});});
  }).catch(()=>{});
}

// ---- Backend mode (optional): URL + login ho to API se sync, warna localStorage ----
let backend=store.get("sm-backend",{url:"",token:"",email:""});
if(!backend||typeof backend!=="object"||Array.isArray(backend))backend={url:"",token:"",email:""};
backend={url:typeof backend.url==="string"?backend.url:"",token:"",
  email:typeof backend.email==="string"?backend.email.trim().toLowerCase():""};
/* Security (reel DfuHwbZyZPw audit): auth token sessionStorage mein, tab band = token khatam.
   Purana localStorage token ek dafa session mein le kar local se saaf kar do. */
try{const _lt=store.get("sm-backend",{}).token;const _st=sessionStorage.getItem("sm-backend-token");
backend.token=_st||(typeof _lt==="string"?_lt:"");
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
      +total+" items). This data will not be sent to the server for "+(backend.email||"the new user")
      +" automatically; push is paused. Pulling server data will replace the old data. You can also clear the old local data and start fresh, or confirm below if this data is yours.";
    if(clearBtn)clearBtn.hidden=false;
    if(mineBtn)mineBtn.hidden=false;
  }else if(total>0&&!owner){
    txt.textContent="You are logged in, but the data in this browser may be out of date and may not belong to this account ("
      +total+" items). Pull the server data and check it before sending anything. You will be asked before pushing.";
    if(clearBtn)clearBtn.hidden=false;
    if(mineBtn)mineBtn.hidden=false;
  }else{
    txt.textContent="You are logged in. The data in this browser may be out of date. Pull the latest server data from here.";
    if(clearBtn)clearBtn.hidden=true;
    if(mineBtn)mineBtn.hidden=true;
  }
}
async function clearLocalForNewUser(){
  const total=localDataTotal();
  if(!(await askConfirm("Clear the old local data in this browser ("+total+" items: posts, brands, analytics, links, inbox)? You will stay logged in to the backend. Exporting first is recommended. The page will reload after clearing.")))return;
  const keep=new Set(["sm-backend","sm-backend-host","sm-theme","sm-tz"]);
  Object.keys(localStorage).filter(k=>/^(sm|wt)-/.test(k)&&!keep.has(k))
    .forEach(k=>localStorage.removeItem(k));
  setLocalOwner();
  toast("Old local data cleared. Reloading the page");
  setTimeout(()=>location.reload(),700);
}
async function claimLocalData(){
  if(!(await askConfirm("Confirm this local data belongs to this account ("+(backend.email||"")+")? Push will then run without being paused.")))return;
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
function beSave(){try{backend.token?sessionStorage.setItem("sm-backend-token",backend.token):sessionStorage.removeItem("sm-backend-token");}catch(e){}store.set("sm-backend",{url:backend.url,email:backend.email});}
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
function endWorkspaceSession(){authEpoch++;connections=[];myRole="";workspaceId=null;teamMembers=[];workspaces=[];auditLog=[];}
function personalSyncScope(){return backend.url+"|"+backend.email+"|"+backend.token;}
/* Why this browser's own inbox can't be mixed with the signed-in workspace: another tab changed the login, or the records belong to someone else. */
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
async function beFetch(path,opts){
  const url=(backend.url||"").trim().replace(/\/$/,"");
  if(!url)throw new Error("Enter the backend address first");
  let parsed;try{parsed=new URL(url)}catch(e){throw new Error("Invalid backend address. Start it with https://")}
  if(parsed.protocol==="http:"&&parsed.hostname==="[::1]")throw new Error("Use 127.0.0.1 instead of [::1] in the backend address; browsers block [::1] addresses"); /* Scan fix */
  if((parsed.protocol!=="https:"&&!["localhost","127.0.0.1","[::1]"].includes(parsed.hostname)) /* Cycle 31 (785) */||parsed.username||parsed.password||parsed.search||parsed.hash)throw new Error("The backend address must use https with no password or query string, or the browser will block it"); /* Cycle 12 (330) */
  const quietRead=opts?.quietRead===true&&(!opts.method||opts.method==="GET"); /* background refreshes don't touch the sync status */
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
  if(!backend.url||!backend.email||!pass)return toast("Enter the address, email, and password");
  if(!(await confirmBackendHost("Your email and password")))return; /* Cycle 21 (557) */
  try{
    const data=await beFetch("/api/auth/"+mode,{method:"POST",body:JSON.stringify({email:backend.email,password:pass})});
    backend.token=data.token;const beSaved=store.set("sm-backend",backend);document.getElementById("be-pass").value="";syncDone("Backend login completed");
    if(!beSaved)toast("Logged in, but it could not be saved in this browser. You will need to log in again after refreshing");
    beStatus("Logged in: "+backend.email+" ("+backend.url+"). The data in this browser may be out of date. Use 'Pull data from server' below to fetch the server copy.");
    {const scope=backend.url+"|"+backend.email,owner=localOwnerScope();
     if(localDataTotal()===0||owner===scope)setLocalOwner();}
    paintSyncBanner();
    endWorkspaceSession();connected={};store.set("sm-connected",connected); /* Cycle 14 (387): puranay account ke nishaan naye par nahi */
    try{localStorage.setItem("sm-sync-hashes",JSON.stringify({scope:backend.url+"|"+(backend.email||""),map:{},version:null}))}catch(e){}
    loadConnections();loadTeam();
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
      beStatus(d.message+" The token will arrive by email/webhook. Then use 'Set password with reset token'.");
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
async function backendPush(btn){return withBusy(btn,()=>backendPushInner());}
async function backendPushInner(){
  setBackendUrlFromInput(); // Cycle 11 (319): address badla ho to purana server chup chaap nahi chalta
  if(!backend.token)return toast("Log in first");
  {const scope=(backend.url||"")+"|"+(backend.email||""),owner=localOwnerScope(),total=localDataTotal();
   if(total>0&&owner!==scope){
     const prevEmail=owner?owner.split("|").slice(1).join("|"):"unknown";
     if(!(await askConfirm("The local data in this browser ("+total+" items) "
       +(owner?"appears to belong to "+prevEmail+", not "+(backend.email||"this account")
              :"may not belong to this account")
       +". Send this data to this account's server? Sending it to the wrong account will overwrite that account's data. Pulling and checking first is recommended."))){
       paintSyncBanner();return toast("Push paused. Resolve this in the banner below first");}
     setLocalOwner();
   }}
  const syncDoneChunks=[];let syncCurrentChunk=""; /* Cycle 24 (633) */
  try{
    const personalPosts=posts.filter(p=>!p.workspace_id);
    const teamCount=posts.length-personalPosts.length;
    const chunks={
      posts:personalPosts.map(p=>{const row=Object.assign({},p,{sort_order:Math.min(100000000,Math.max(0,Math.round(+p.order||0))), /* Cycle 36 (881) */
        /* Cycle 15 (405): phone wali photo server par nahi jati, us
           ki wajah se poora posts sync nahi girta. Photo yahin rehti hai. */
        media:/^data:/.test(p.media||"")?"":(p.media||""),
        history:JSON.stringify(p.history||[]),variants:JSON.stringify(p.variants||{})});
        delete row.id;delete row.order;delete row.workspace_name;return row;}),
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
        message:x.message,reply:x.reply||"",status:x.status,received_at:x.received_at||""})),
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
      saveSyncState();
      syncDoneChunks.push(key); /* Cycle 24 (633) */
    }
    syncDone("Saved to server");
    beStatus("Saved to server: "+plural(counts.posts||0,"personal post","personal posts")+", "+plural(counts.outreach||0,"outreach brand","outreach brands")+", "+plural(counts.bio||0,"bio link","bio links")+", "+plural(counts.library||0,"saved set","saved sets")
      +(skipped?". "+skipped+" unchanged sections were not resent":"")
      +(teamCount?". "+plural(teamCount,"team post","team posts")+" were not synced; they are already in the server approval flow":"")
      +(personalPosts.some(p=>/^data:/.test(p.media||""))?". Photos added from your phone were not sent to the server; they stay in this browser":"")
      +". Theme is not synced to the server; it is included in backups."); /* Cycle 15 (405) */
    setLocalOwner();paintSyncBanner(true);
    toast("Data sent to the server");
  }catch(e){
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
    // Cycle 9 (250): server sync personal hi hai, phir bhi team wali
    // yahan aye to duplicate nahi banti, server_id bhi saath rehta hai
    const newPersonal=sanitizePosts(_arr(d.posts).filter(x=>x&&!x.workspace_id)
      .map(x=>Object.assign({},x,{server_id:x.id})));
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
    const emptyWarn=[];
    if(hasPosts&&!newPersonal.length&&posts.some(p=>!p.workspace_id))emptyWarn.push("personal posts are empty on the server, so local posts will be removed");
    if(hasOutreach&&!newOutreach.length&&outreach.length)emptyWarn.push("outreach is empty on the server, so local brands will be removed");
    if(hasBio&&!newBio.length&&bio.length)emptyWarn.push("bio links are empty on the server, so local links will be removed");
    if(hasStats&&!newStats.length&&stats.length)emptyWarn.push("analytics are empty on the server, so local records will be removed");
    if(Array.isArray(d.library)&&!d.library.length&&(customItems.length||mediaLinks.length))emptyWarn.push("saved sets/media links are empty on the server, so local ones will be removed");
    const newInbox=sanitizeInbox(d.inbox);
    if(Array.isArray(d.inbox)&&!newInbox.length&&inbox.length)emptyWarn.push("the inbox is empty on the server, so local messages will be removed");
    if(!(await askConfirm(counts+"\nServer data will replace the personal data in this browser."
      +(teamPosts.length?" Team posts will be kept.":"")
      +(emptyWarn.length?"\nWarning: "+emptyWarn.join("; ")+".":"")
      +"\nContinue?")))return;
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
    const snapshot=snapshotAll();
    if(hasPosts)posts=[...newPersonal,...teamPosts];
    if(hasOutreach)outreach=newOutreach;
    if(hasStats)stats=newStats;
    if(hasBio)bio=newBio;
    notes=newNotes;connected=sanitizeConnected(newConnected); /* Cycle 29 (746) */
    if(Array.isArray(d.inbox))inbox=newInbox;
    if(Array.isArray(d.library)){
      const libRows=d.library.filter(x=>x&&typeof x==="object");
      const isMedia=x=>(x.kind==="media"||(x.kind==="note"&&String(x.name||"").startsWith("Media: ")))&&safeUrl(x.content); /* Cycle 17 (456): purana note wala tareeqa bhi parha jata hai */
      mediaLinks=sanitizeMedia(libRows.filter(isMedia)
        .map(x=>({name:x.kind==="media"?String(x.name):String(x.name).slice(7),url:x.content}))); /* Cycle 17 (456) */
      customItems=sanitizeCustom(libRows.filter(x=>!isMedia(x)));
    }
    if(!saveAll()){restoreAll(snapshot);saveAll();renderAll();
      beStatus("Server data arrived but could not be saved in this browser. Your previous data was restored");
      setSync("err","Save failed. Previous local data is safe");return;}
    // Cycle 12 (329): sync version tab yaad hota hai jab data asal
    // mein save ho jaye. Pehle save fail honay par bhi naya version
    // lag jata tha aur agla push puranay local data se server ka
    // naya data ura deta tha, 409 bhi nahi ata tha.
    try{localStorage.setItem("sm-sync-hashes",JSON.stringify({scope:backend.url+"|"+(backend.email||""),map:{},version:Number.isInteger(d.sync_version)?d.sync_version:null}))}catch(e){}
    resetEditUI();resetComposerSettings();document.getElementById("p-text").value="";
    clearComposerDraftStorage();paintDraftState();
    renderAll();renderAccountSelect();
    syncDone("Data pulled from server");
    beStatus("Data pulled from server: "+plural(newPersonal.length,"personal post","personal posts")+", "+plural(newOutreach.length,"outreach brand","outreach brands")
      +(teamPosts.length?". "+plural(teamPosts.length,"team post","team posts")+" kept":"")
      +(skippedNotes?". "+plural(skippedNotes,"note","notes")+" did not match any account and were skipped rather than applied to the wrong account":""));
    setLocalOwner();paintSyncBanner(true);
    toast("Server data applied");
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
  if(backend.token){beStatus("Backend login saved: "+(backend.email||"")+" ("+backend.url+"). The data in this browser may be out of date. Use 'Pull data from server' below to fetch the server copy.");
    paintSyncBanner();loadConnections();loadTeam();}
  syncIdle();
  let healthBusy=false;
  setInterval(()=>{if(backend.token&&backend.url&&!document.hidden&&!healthBusy){
    healthBusy=true;
    fetch(backend.url.trim().replace(/\/+$/,"")+"/health",{signal:AbortSignal.timeout(10000)}).then(r=>{
      if(r.ok){const t=document.getElementById("sync-text");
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
    acts.innerHTML='<button type="button" class="btn small inbox-log-btn" id="in-log-toggle" aria-expanded="false" aria-controls="in-add" data-act="toggleInboxLog" data-ev="click">+ Log message</button>'
      +'<button type="button" class="ghost small" id="in-sources-jump" data-act="jumpInboxSources" data-ev="click" data-args=\'["dm"]\'>Connected sources</button>';
    title.before(head);head.append(inner,acts);inner.append(title,sub);
  }
  const addDet=document.getElementById("in-add");
  if(addDet){
    addDet.classList.add("inbox-log-drawer");
    addDet.addEventListener("toggle",()=>{const b=document.getElementById("in-log-toggle");if(b)b.setAttribute("aria-expanded",String(addDet.open));});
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
  section.innerHTML='<div class="pagehead inbox-pagehead"><div><h2 class="pagetitle" id="comments-title" tabindex="-1">Comments</h2><p class="sub">Comments from every platform, with the post they belong to. Write the reply here, then post it there.</p></div><div class="inbox-head-actions"><button type="button" class="btn small" id="comments-signin" data-act="openSettings" data-ev="click" data-args=\'[true]\' hidden>Sign in for Comments</button><button type="button" class="ghost small" id="cm-sources-jump" data-act="jumpInboxSources" data-ev="click" data-args=\'["comment"]\'>Sources &amp; listening</button></div></div><div class="inbox-rail" id="cm-rail" role="group" aria-label="Platforms"></div><div class="inbox-workspace" id="inbox-workspace-comment" data-thread-open="false"><div class="inbox-list-pane"><div class="toolbar inbox-list-toolbar"><input id="cm-search" type="search" autocapitalize="off" spellcheck="false" autocomplete="off" aria-label="Search comments" placeholder="Search comment, person, or post" data-act="debouncedRender" data-ev="input" data-args=\'["renderInbox"]\'><select id="cm-filter" aria-label="Filter comments by status" data-act="renderInbox" data-ev="change"><option value="">All statuses</option><option value="new">Unread</option><option value="read">Seen</option><option value="replied">Replied</option><option value="closed">Done</option></select><button type="button" class="ghost small" data-act="markAllSeen" data-ev="click" data-args=\'["comment"]\'>Mark all seen</button><span class="resultcount" id="cm-count" role="status"></span></div><div class="list" id="cm-list"></div></div><div class="inbox-detail-pane" id="inbox-detail-comment" aria-live="polite"></div></div><div class="inbox-sources-dock" id="comments-sources"></div>';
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
    library:()=>{renderBio();renderLibrary();renderMediaLinks();renderCustomItems();}}[name]||(()=>{}))();
}
renderAll();
if(location.hash&&!applyInviteHash())openSection(location.hash.slice(1));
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
  const item=document.querySelector('#posts .item[data-post-id="'+id+'"]');
  if(item)item.classList.toggle("selected",on);renderBulkBar();}
function clearSelect(){selectedPosts.clear();renderPosts();}
function clearQueueFilters(){document.getElementById("q-search").value="";recycleOnly=false;const rb=document.getElementById("q-recycle-btn");if(rb)rb.setAttribute("aria-pressed","false");const qw=document.getElementById("q-workspace");if(qw)qw.value="";
  document.getElementById("q-filter").value="";document.getElementById("q-platform").value="";renderPosts();}
function bulkStatus(status){
  const ids=[...selectedPosts].filter(id=>posts.some(p=>p.id===id));
  if(!ids.length)return;
  const snap=JSON.parse(JSON.stringify(posts));
  let done=0,skipped=0,pastReady=0; /* Cycle 25 (660) */
  const skipWhy={date:0,limit:0,future:0,comment:0}; /* Cycle 17 (472) + Cycle 28 (722) */
  let teamSkipped=0;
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
  if(!done)return toast(teamSkipped?"Team post status cannot be changed in bulk. Use the approval flow":"These posts have no date. Add a date before marking them ready");
  posts.push(...recycleCopies);
  if(!store.set("sm-posts",posts)){posts=snap;return;}
  selectedPosts.clear();renderPosts();renderDash();
  toast(plural(done,"post","posts")+" marked as "+STATUS_LABEL[status]
    +(skipped?". "+plural(skipped,"post","posts")+" skipped ("+[skipWhy.date?skipWhy.date+" with no date":"",skipWhy.limit?skipWhy.limit+" over the character limit":"",skipWhy.future?skipWhy.future+" scheduled in the future":"",skipWhy.comment?skipWhy.comment+" with a first comment that is too long":""].filter(Boolean).join(", ")+")":"") /* Cycle 17 (472) */
    +(pastReady?". "+plural(pastReady,"post","posts")+" were already past their scheduled time and are due now":"") /* Cycle 25 (660) */
    +(recycleFull?". The queue is at the 5,000 limit, so "+plural(recycleFull,"recycled copy","recycled copies")+" could not be created":"") /* Cycle 37 (910) */
    +(teamSkipped?". "+plural(teamSkipped,"team post","team posts")+" unchanged; their status changes through approval":""));}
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
  selectedPosts.clear();renderPosts();renderDash();
  // Cycle 12 (337): Undo sirf uri hui posts wapis lata hai, beech
  // mein bani nayi posts nahi urtin
  toast(plural(personalIds.size,"post deleted","posts deleted")
    +(teamIds.size?". "+plural(teamIds.size,"team post","team posts")+" not deleted; they are on the server":""),()=>{
    const have=new Set(posts.map(x=>x.id));
    posts.push(...removedPosts.filter(x=>!have.has(x.id)));
    if(store.set("sm-posts",posts)){renderPosts();renderDash();}});}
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
  if(!e.target.closest(".acts"))closeMoreMenus();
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
document.addEventListener("keydown",e=>{if(e.key==="Escape")togglePlatformDropdown(false);});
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
  c.dispatchEvent(new Event("input"));renderPreview();toast("Hashtags added");
}
renderPlatformChips();renderAccountSelect();renderComposerWorkspace();
// workspace sirf draft mein rehta hai, agli post par chup chaap nahi lagta

// Bottom nav + Aur sheet (mobile par roz ka kaam angoothay ke paas)
/* Same names, order and unread counts as the sidebar. Messages, Comments and WhatsApp are three separate places. */
const MORE_SECTIONS=[["inbox","Messages"],["comments","Comments"],["whatsapp","WhatsApp"],["calendar","Calendar"],["outreach","Brand outreach"],["contacts","Contacts"],["sites","Sites & Funnels"],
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
  document.querySelectorAll("#bottomnav button[data-s]").forEach(b=>
    b.classList.toggle("active",b.dataset.s===name));
  document.getElementById("more-open")?.classList.toggle("active",[...document.querySelectorAll("#more-list [data-more]")].some(b=>b.dataset.more===name));
  document.querySelectorAll("#more-list [data-more]").forEach(b=>{
    if(b.dataset.more===name)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current");});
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
document.getElementById("more-list").innerHTML=MORE_SECTIONS.map(([s,l,id=MORE_COUNT_IDS[s]])=>
  `<button type="button" class="cmd-item" data-more="${s}" data-act="closeAndOpen" data-ev="click" data-args='["more-sheet","${escArg(s)}"]'>${l.replace("&","&amp;")}${id?`<span class="more-count" data-more-count="${id}" hidden></span>`:""}</button>`).join("")+
  `<button type="button" class="cmd-item" data-act="closeAndCmd" data-ev="click" data-args='["more-sheet"]'>Search or run an action</button>
   <button type="button" class="cmd-item" data-act="closeAndTheme" data-ev="click" data-args='["more-sheet"]'>Switch theme</button>`;
document.getElementById("more-open").addEventListener("click",()=>{paintMoreCounts();moreSheet.showModal();const l=document.getElementById("more-list");if(l)l.scrollTop=0;moreSheet.scrollTop=0;});
moreSheet.addEventListener("click",e=>{if(e.target===moreSheet)moreSheet.close();});
syncBottom((location.hash||"#dashboard").slice(1)||"dashboard");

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
  items.push({label:"Apply suggested time",group:"Actions",icon:CMD_BOLT,run:()=>{openSection("composer");bestTime();}});
  items.push({label:"Export backup",group:"Actions",icon:CMD_BOLT,run:()=>exportData()});
  items.push({label:"Switch theme",group:"Actions",icon:CMD_BOLT,run:()=>themeBtn.click()});
  posts.slice().sort((a,b)=>b.id-a.id).forEach(p=>items.push({
    label:p.platform+" — "+sliceChars(p.text,60) /* Cycle 21 (559) */,sub:STATUS_LABEL[p.status]+(p.date?", "+p.date:""),
    group:"Posts",icon:platChip(p.platform),run:()=>editPost(p.id)}));
  PLATFORMS.forEach((p,i)=>items.push({label:p.name,sub:isPlaceholderHandle(p.user)?"":p.user,group:"Accounts",icon:platChip(basePlatform(p.name)),
    run:()=>{openSection("accounts");document.getElementById("acc-search").value=p.name;renderAccounts();}}));
  outreach.forEach(o=>items.push({label:o.brand,sub:OUT_LABEL[o.status]+(isDue(o)?", follow-up due":""),
    group:"Brands",icon:avaChip(o.brand),run:()=>{openSection("outreach");document.getElementById("o-search").value=o.brand;renderOutreach();}}));
  /* Cycle 36 (890): folded text aik dafa banta hai, har keystroke
     par 5,000 label dobara fold nahi hotay */
  items.forEach(x=>{x.folded=searchFold(x.label+" "+(x.sub||"")+" "+x.group);});
  return items;
}
function renderCmd(){
  const q=searchFold(cmdInput.value.trim()); /* Cycle 26 (682) */
  if(!cmdCache)cmdCache=cmdData();
  /* With nothing typed, show only where to go and what to do. Posts, accounts and brands appear once you type. */
  cmdItems=cmdCache.filter(x=>q?(x.folded||"").includes(q):(x.group==="Go to"||x.group==="Actions")).slice(0,30); /* Cycle 36 (890) */
  cmdActive=Math.min(cmdActive,Math.max(0,cmdItems.length-1));
  let last="";
  cmdList.innerHTML=cmdItems.length?cmdItems.map((x,i)=>{
    const head=x.group!==last?`<div class="cmd-group" role="presentation">${esc(x.group)}</div>`:"";last=x.group;
    return head+`<button type="button" id="cmd-opt-${i}" class="cmd-item${i===cmdActive?" active":""}" role="option" aria-selected="${i===cmdActive}" data-i="${i}">
      <span class="cmd-ic" aria-hidden="true">${x.icon||""}</span>
      <span class="cmd-tx">${esc(x.label)}${x.sub?`<span class="sub2">${esc(x.sub)}</span>`:""}</span>
      <kbd class="cmd-enter" aria-hidden="true">Enter</kbd></button>`;}).join("")
    :'<div class="cmd-empty">No results. Try a word from a post, a brand name, or a section.</div>';
  cmdList.querySelectorAll(".cmd-item").forEach(b=>b.addEventListener("click",()=>runCmd(+b.dataset.i)));
  if(cmdItems.length)cmdInput.setAttribute("aria-activedescendant","cmd-opt-"+cmdActive);
  else cmdInput.removeAttribute("aria-activedescendant");
  const act=document.getElementById("cmd-opt-"+cmdActive);if(act&&cmdDlg.open)act.scrollIntoView({block:"nearest"});
}
function runCmd(i){const x=cmdItems[i];if(!x)return;cmdDlg.close();x.run();}
function openCmd(){cmdInput.placeholder="Search or jump to";
  if(!cmdDlg.querySelector(".cmd-foot"))cmdDlg.insertAdjacentHTML("beforeend",'<div class="cmd-foot" aria-hidden="true"><span><kbd>&uarr;</kbd><kbd>&darr;</kbd> move</span><span><kbd>Enter</kbd> open</span><span><kbd>Esc</kbd> close</span></div>');
  cmdList.classList.remove("cmd-in");void cmdList.offsetWidth;cmdList.classList.add("cmd-in");setTimeout(()=>cmdList.classList.remove("cmd-in"),700);
  cmdInput.value="";cmdActive=0;cmdCache=null;renderCmd();cmdDlg.showModal();cmdInput.focus();}
document.getElementById("cmd-open").addEventListener("click",openCmd);
document.querySelectorAll('button[data-s="accounts"]').forEach(b=>b.addEventListener("click",()=>requestAnimationFrame(playAccAnim)));
["acc-group","acc-conn"].forEach(id=>{const el=document.getElementById(id);if(el)el.addEventListener("change",()=>requestAnimationFrame(playAccAnim));});
/* Notifications panel (reel Df8Nh5iBFPO pattern): Needs you pehle,
   severity label, unread dot, tabs. Data asal inbox/follow-up/ready se. */
let notifTab="all";
/* The bell counts exactly what its panel lists. */
function paintNotifBadge(){
  const nb=document.getElementById("notif-badge");if(!nb)return;
  const {needs,alerts}=notifItems(),n=needs.length+alerts.length;
  nb.hidden=!n;nb.textContent=n>9?"9+":String(n);
  document.getElementById("notif-btn")?.setAttribute("aria-label","Notifications, "+plural(n,"item","items"));
}
/* Each kind can be switched off in Settings, Notifications. */
function notifItems(){
  const needs=[],alerts=[],mute=store.get("sm-prefs",null)?.mute||{};
  connections.filter(c=>c.expiry_state==="expiring_soon"||c.status==="reconnect_needed").forEach(c=>alerts.push({kind:"tokens",icon:c.platform,
    title:"Renew "+c.platform,sub:(c.handle||"")+(c.status==="reconnect_needed"?" needs your approval again":" stops working soon"),sev:"High",cls:"due",go:"connect"}));
  outreach.filter(isDue).forEach(o=>needs.push({kind:"followups",icon:o.brand,title:"Follow up "+o.brand,
    sub:"DM sent "+o.date+" — day 3 / day 7 follow-up due",sev:"Waiting",cls:"due",go:"outreach"}));
  posts.filter(p=>p.status==="ready").forEach(p=>needs.push({kind:"posts",icon:p.platform,title:"Ready to publish: "+p.platform,
    sub:sliceChars(effectiveVariant(p),70),sev:"Ready",cls:"ready",go:"queue"}));
  inbox.filter(x=>x.status==="new").forEach(x=>alerts.push({kind:x.kind==="comment"?"comments":"messages",icon:x.sender||x.platform,
    title:"New reply from "+(x.sender||x.platform),sub:sliceChars(x.message,70),sev:"New",cls:"review",go:x.kind==="comment"?"comments":"inbox"}));
  (window.OmniWhatsAppInbox?.threads?.()||[]).filter(t=>t.unread).forEach(t=>alerts.push({kind:"messages",icon:t.name,title:"WhatsApp from "+t.name,
    sub:sliceChars(t.inbound[t.inbound.length-1]||"New message",70),sev:"New",cls:"review",go:"whatsapp",tab:"chats"}));
  const waTools=store.get("sm-wa-tools",{});
  (Array.isArray(waTools?.scheduled)?waTools.scheduled:[]).filter(f=>f&&Date.parse(f.at||"")<=Date.now()).forEach(f=>needs.push({kind:"followups",icon:f.name||"WhatsApp",
    title:"Follow up "+(f.name||"on WhatsApp"),sub:sliceChars(f.msg||"",70),sev:"Waiting",cls:"due",go:"whatsapp",tab:"tools"}));
  posts.filter(p=>isOverduePost(p)).forEach(p=>alerts.push({kind:"posts",icon:p.platform,title:"Overdue: "+p.platform+" post",
    sub:(p.date||"")+" "+(p.time||"")+" — "+sliceChars(effectiveVariant(p),50),sev:"High",cls:"due",go:"queue"}));
  const on=n=>!mute[n.kind];
  return {needs:needs.filter(on),alerts:alerts.filter(on)};
}
function renderNotif(){
  const {needs,alerts}=notifItems();
  const total=needs.length+alerts.length;
  const nn=document.getElementById("notif-new");if(nn)nn.textContent=total?plural(total,"new","new"):"";
  const group=(label,items)=>items.length?'<div class="notif-group">'+label+'<span>'+items.length+'</span></div>'+
    items.slice(0,40).map(n=>'<button type="button" class="notif-item" data-notif-go="'+n.go+'"'+(n.tab?' data-notif-tab-to="'+n.tab+'"':"")+'>'+avaChip(n.icon)+
      '<span class="notif-main"><b>'+esc(n.title)+'</b><span>'+esc(n.sub)+'</span>'+
      '<span class="badge '+n.cls+'">'+esc(n.sev)+'</span></span><i class="notif-dot" aria-hidden="true"></i></button>').join(""):"";
  const el=document.getElementById("notif-list");if(!el)return;
  el.innerHTML=total?((notifTab!=="alerts"?group("Needs you",needs):"")+(notifTab!=="needs"?group("Alerts",alerts):""))
    :'<div class="empty"><b>All clear.</b> No follow-up due, no new reply, nothing overdue.</div>';
  el.querySelectorAll("[data-notif-go]").forEach(b=>b.addEventListener("click",()=>{
    document.getElementById("notif-panel").hidden=true;
    if(b.dataset.notifGo==="inbox")goInbox();else openSection(b.dataset.notifGo);
    if(b.dataset.notifTabTo)window.OmniWhatsAppHub?.show(b.dataset.notifTabTo);}));
}
document.getElementById("notif-btn")?.addEventListener("click",e=>{
  const panel=document.getElementById("notif-panel");if(!panel)return;
  panel.hidden=!panel.hidden;if(!panel.hidden)renderNotif();e.stopPropagation();});
document.addEventListener("click",e=>{
  const panel=document.getElementById("notif-panel");
  if(panel&&!panel.hidden&&!e.target.closest(".notif-panel")&&!e.target.closest("#notif-btn"))panel.hidden=true;});
document.addEventListener("keydown",e=>{
  if(e.key==="Escape"){const panel=document.getElementById("notif-panel");if(panel)panel.hidden=true;}});
document.querySelectorAll("[data-notif-tab]").forEach(b=>b.addEventListener("click",()=>{
  notifTab=b.dataset.notifTab;
  document.querySelectorAll("[data-notif-tab]").forEach(x=>x.setAttribute("aria-pressed",String(x===b)));
  renderNotif();}));
document.getElementById("notif-allread")?.addEventListener("click",()=>{
  document.getElementById("notif-panel").hidden=true;goInbox();});
(function(){
  const btn=document.getElementById("profile-btn"),pop=document.getElementById("profile-pop");if(!btn||!pop)return;
  pop.innerHTML=`<div class="pp-head"><span class="sup sup-ava pp-ava" id="pp-ava" aria-hidden="true">Me</span><div class="pp-id"><b id="pp-name">Your name</b><span id="pp-status">Local only. Data stays in this browser.</span></div></div><button type="button" class="pp-edit" data-pgo="rename">Edit name</button><div class="pp-list"><button type="button" role="menuitem" data-pgo="accounts"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg><span>Accounts</span></button><button type="button" role="menuitem" data-pgo="settings"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/></svg><span>Settings</span></button><button type="button" role="menuitem" data-pgo="backend"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="11" width="18" height="10" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg><span>Backend login</span></button><button type="button" role="menuitem" data-pgo="shortcuts"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/></svg><span>Keyboard shortcuts</span></button></div><div class="pp-sep" role="separator"></div><div class="pp-list"><a role="menuitem" href="help.html"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 1-1 1.7M12 17h.01"/></svg><span>Help</span></a><a role="menuitem" href="privacy.html"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3 4 6v6c0 5 3.4 8 8 9 4.6-1 8-4 8-9V6l-8-3Z"/></svg><span>Privacy</span></a><a role="menuitem" href="terms.html"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z"/><path d="M14 3v5h5M9 13h6M9 17h6"/></svg><span>Terms</span></a></div>`;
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
  pop.addEventListener("click",async e=>{const b=e.target.closest("[data-pgo]");if(!b)return;const k=b.dataset.pgo;toggle(false);
    if(k==="rename"){const v=await askPrompt("Your name, shown on your profile.",store.get("sm-profile-name","")||"");
      if(v===null||v===undefined)return;const t=String(v).trim().slice(0,60);store.set("sm-profile-name",t);paint();toast(t?"Name saved":"Name cleared");return;}
    if(k==="shortcuts"){shortcutsDlg.showModal();return;}
    if(k==="backend"){openSection("settings");setTimeout(()=>document.getElementById("backend-anchor")?.scrollIntoView({block:"start"}),60);return;}
    openSection(k);});
  document.addEventListener("sm-profile-change",paint);
  paint();})();
/* AI assistant (local preview): jawab asal queue/inbox/follow-up data se,
   live AI ka dawa nahi — backend AI key lagne par wahi jagah live hogi. */
function aiAnswer(q){
  const ready=posts.filter(p=>p.status==="ready"),due=outreach.filter(isDue),
        fresh=inbox.filter(x=>x.status==="new"),draft=posts.filter(p=>p.status==="draft");
  const t=String(q||"").toLowerCase();
  if(t.includes("caption")||t.includes("idea"))
    return "Caption angles from your ready posts: "+(ready.length?ready.slice(0,3).map(p=>p.platform+" — "+sliceChars(effectiveVariant(p),60)).join(" · "):"no ready post yet. Write one in Write a post and I will build angles from it.")+" Open Write a post to draft with the character counter and preview.";
  if(t.includes("plan"))
    return "Today: "+plural(ready.length,"ready post","ready posts")+" to publish, "+plural(due.length,"follow-up","follow-ups")+" due, "+plural(fresh.length,"new reply","new replies")+" in the inbox, "+plural(draft.length,"draft","drafts")+" waiting. Start with follow-ups, then publish the ready post at its suggested time.";
  if(t.includes("follow"))
    return due.length?plural(due.length,"follow-up","follow-ups")+" due: "+due.slice(0,5).map(o=>o.brand+" (DM "+o.date+")").join(", ")+". Follow up on day 3, then day 7, then close the thread.":"No follow-up is due right now. New brand DMs get a follow-up on day 3 and day 7.";
  if(t.includes("queue")||t.includes("post"))
    return "Queue: "+plural(ready.length,"ready post","ready posts")+", "+plural(draft.length,"draft","drafts")+", "+plural(posts.filter(p=>p.status==="review").length,"post in review","posts in review")+". "+(ready.length?"Next ready: "+ready[0].platform+" — "+sliceChars(effectiveVariant(ready[0]),70):"Nothing is marked Ready yet.");
  if(t.includes("inbox")||t.includes("repl"))
    return fresh.length?plural(fresh.length,"new reply","new replies")+" waiting. First: "+(fresh[0].sender||fresh[0].platform)+" — "+sliceChars(fresh[0].message,80):"Inbox is clear. No new reply is waiting.";
  if(t.includes("connect")||t.includes("account"))
    return "Accounts: "+PLATFORMS.length+" preset handles are listed under My accounts. Connected accounts are confirmed only in Connect accounts after the backend confirms with the platform.";
  return "Due today: "+plural(ready.length,"ready post","ready posts")+", "+plural(due.length,"brand follow-up","brand follow-ups")+" (day 3 / day 7), and "+plural(fresh.length,"new inbox reply","new inbox replies")+". "+(due.length?"First follow-up: "+due[0].brand+".":"No follow-up is due right now.");
}
function askAI(q){
  const out=document.getElementById("ai-answer");if(!out)return;
  out.textContent=aiAnswer(q);
}
document.getElementById("ai-ask")?.addEventListener("click",()=>askAI(document.getElementById("ai-input")?.value));
document.getElementById("ai-input")?.addEventListener("keydown",e=>{if(e.key==="Enter")askAI(e.target.value);});
document.querySelectorAll("[data-ai-q]").forEach(b=>b.addEventListener("click",()=>{
  const inp=document.getElementById("ai-input");if(inp)inp.value=b.dataset.aiQ;askAI(b.dataset.aiQ);}));
/* AI Assistant proper chat screen (2026-12-19, Asad: GHL/ChatGPT jaisa
   alag feature). History is device par localStorage mein, jawab asal
   queue/follow-up/inbox data se local preview — live AI backend key par. */
let aiChats=(()=>{try{const v=JSON.parse(localStorage.getItem("sm-ai-chats")||"[]");
  return Array.isArray(v)?v.filter(c=>c&&Array.isArray(c.msgs)):[];}catch(e){return[];}})();
let aiChatId=aiChats.length?aiChats[0].id:null;
function saveAiChats(){try{localStorage.setItem("sm-ai-chats",JSON.stringify(aiChats.slice(0,30)));}catch(e){}}
function currentChat(){return aiChats.find(c=>c.id===aiChatId)||null;}
function renderAssistant(){
  try{void aiChats;}catch(e){return;} /* hash se seedha khule to init ke baad render hoga */
  const hist=document.getElementById("chat-history"),box=document.getElementById("chat-messages");
  if(!hist||!box)return;
  hist.innerHTML=aiChats.length?aiChats.map(c=>
    `<div class="chat-hist-item${c.id===aiChatId?" active":""}" role="listitem">
       <button type="button" class="chat-hist-open" data-chat-open="${numId(c.id)}">${esc(c.title||"New chat")}</button>
       <button type="button" class="chat-hist-del" data-chat-del="${numId(c.id)}" aria-label="Delete chat ${esc(c.title||"")}">×</button>
     </div>`).join("")
    :'<div class="chat-hist-empty">No chats yet. Ask your first question.</div>';
  hist.querySelectorAll("[data-chat-open]").forEach(b=>b.addEventListener("click",()=>{
    aiChatId=+b.dataset.chatOpen;renderAssistant();}));
  hist.querySelectorAll("[data-chat-del]").forEach(b=>b.addEventListener("click",()=>{
    aiChats=aiChats.filter(c=>c.id!==+b.dataset.chatDel);
    if(aiChatId===+b.dataset.chatDel)aiChatId=aiChats.length?aiChats[0].id:null;
    saveAiChats();renderAssistant();}));
  const chat=currentChat();
  box.innerHTML=chat&&chat.msgs.length?chat.msgs.map(m=>
    `<div class="chat-msg ${m.role==="user"?"user":"ai"}">
       <span class="sup sup-ava" aria-hidden="true">${m.role==="user"?"You":"AI"}</span>
       <div class="chat-bubble">${esc(m.text)}</div>
     </div>`).join("")
    :`<div class="chat-empty"><span class="sup sup-ava" aria-hidden="true">AI</span>
       <b>How can I help with today's work?</b>
       <span>Ready posts, follow-ups or caption ideas.</span>
       <span class="chat-plat-row" aria-hidden="true">${["Instagram","Facebook","LinkedIn","YouTube","TikTok"].map(n=>platChip(n)).join("")}</span></div>`;
  box.scrollTop=box.scrollHeight;
}
function sendChat(q){
  const text=String(q||"").trim();if(!text)return;
  let chat=currentChat();
  if(!chat){chat={id:Date.now(),title:sliceChars(text,42),msgs:[]};aiChats.unshift(chat);aiChatId=chat.id;}
  if(!chat.msgs.length)chat.title=sliceChars(text,42);
  chat.msgs.push({role:"user",text});
  chat.msgs.push({role:"ai",text:aiAnswer(text)});
  aiChats=[chat,...aiChats.filter(c=>c.id!==chat.id)];
  saveAiChats();renderAssistant();
  const inp=document.getElementById("chat-input");if(inp){inp.value="";inp.focus();}
}
document.getElementById("chat-send")?.addEventListener("click",()=>
  sendChat(document.getElementById("chat-input")?.value));
document.getElementById("chat-input")?.addEventListener("keydown",e=>{
  if(e.key==="Enter")sendChat(e.target.value);});
document.getElementById("chat-new")?.addEventListener("click",()=>{
  aiChatId=null;renderAssistant();document.getElementById("chat-input")?.focus();});
document.querySelectorAll("[data-chat-q]").forEach(b=>b.addEventListener("click",()=>sendChat(b.dataset.chatQ)));
renderAssistant();

cmdInput.addEventListener("input",()=>{cmdActive=0;renderCmd();});
cmdInput.addEventListener("keydown",e=>{
  if(e.key==="ArrowDown"){e.preventDefault();cmdActive=Math.min(cmdActive+1,cmdItems.length-1);renderCmd();}
  else if(e.key==="ArrowUp"){e.preventDefault();cmdActive=Math.max(cmdActive-1,0);renderCmd();}
  else if(e.key==="Enter"){e.preventDefault();runCmd(cmdActive);}
});
cmdDlg.addEventListener("click",e=>{if(e.target===cmdDlg)cmdDlg.close();});
document.addEventListener("keydown",e=>{
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="k"){
    e.preventDefault();cmdDlg.open?cmdDlg.close():openCmd();}
});
/* Cycle 7 (142): share link khulay to sirf wahi post dikhti hai.
   Backend address link mein hai, koi login/token nahi bheja jata. */
let shareCtx=null;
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
  const dlg=document.getElementById("share-dialog");
  try{
    const res=await fetch(be+"/api/share/"+encodeURIComponent(token));
    const d=await res.json().catch(()=>({}));
    if(!res.ok)throw new Error(d.error||"This link is not working");
    const p=d.post||{};
    document.getElementById("share-body").innerHTML=
      `<div class="pv-card"><div class="meta"><span>${esc(p.platform||"")}${p.account?" — "+esc(p.account):""}</span>`
      +`<span>${esc(p.date||"")}${p.time?" "+esc(p.time):""}${p.timezone&&p.timezone!=="Asia/Karachi"?" ("+esc(p.timezone)+")":""}</span></div>` /* Cycle 15 (409) */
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
renderOnboard();checkNotifications(false);openShareView();
setInterval(()=>{if(!document.hidden)checkNotifications(false);},3600000); /* Cycle 15 (421): page khula rahe to due ki khabar bhi ati hai, din mein aik dafa */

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
function openSettings(focusSignIn=false){openSection("settings");
  if(focusSignIn===true)requestAnimationFrame(()=>{const input=document.getElementById("be-url");
    if(input&&input.getClientRects().length){input.scrollIntoView({block:"center",behavior:"instant"});input.focus({preventScroll:true});}});}
function closeAndInbox(id){closeDialog(id);goInbox();}
function closeAndCmd(id){closeDialog(id);openCmd();}
function closeAndTheme(id){closeDialog(id);document.getElementById("theme-toggle").click();}
function toggleAllTimes(){showAllTimes=!showAllTimes;renderBestTimes();}
function toggleAllPlatforms(){showAllPlatforms=!showAllPlatforms;renderPlatformChips();}
function rememberPrev(el){el.dataset.prev=el.value;}

// Competitors + WhatsApp (idea match, 2026-12-19): top 5 first, mixed below; WhatsApp premium separate.
let competitors=(()=>{const v=store.get("sm-competitors",[]);return Array.isArray(v)?v.filter(x=>x&&typeof x==="object"&&String(x.name||"").trim()).slice(0,100).map(x=>({id:numId(x.id)||uid(),name:String(x.name).slice(0,120),handle:String(x.handle||"").slice(0,120),platform:String(x.platform||"").slice(0,60)})):[];})();
function saveCompetitors(){store.set("sm-competitors",competitors);renderNavCounts();}
function renderCompetitors(){
  try{competitors;}catch(e){return;} /* opening the page straight at #competitors runs this before the list is loaded */
  const top=document.getElementById("comp-top"),mixed=document.getElementById("comp-mixed");if(!top||!mixed)return;
  const card=(c,i)=>`<article class="comp-card"><header class="comp-card-head">${brandMark(c.name)}<div class="comp-card-main"><b>${esc(c.name)}</b><span class="sub">${esc(c.handle||"No handle")}</span></div><span class="comp-rank">Top ${i+1}</span></header><footer class="comp-card-foot"><span class="comp-card-plat">${c.platform?platIcon(c.platform)+" "+esc(c.platform):""}</span><button type="button" class="plain danger" data-act="delCompetitor" data-ev="click" data-args='[${numId(c.id)}]'>Remove</button></footer></article>`;
  const add=`<button type="button" class="comp-card comp-add" data-act="focusCompetitorForm" data-ev="click"><span class="comp-add-plus" aria-hidden="true">+</span><b>Add another competitor</b><span class="sub">${competitors.length>=5?"Only your top 5 are listed here":(5-competitors.length)+" of 5 spots left"}</span></button>`;
  top.innerHTML=competitors.slice(0,5).map(card).join("")+add;
  mixed.innerHTML=competitors.length?competitorPostsHTML():'<div class="empty"><b>Nothing to mix yet.</b> Add a competitor above.</div>';
}
/* Sample carousel and video cards for each saved competitor. They show the layout only; real posts replace them once an account is connected. */
var compFormat="all";
const COMP_SAMPLE_CAROUSEL=["5 hooks that doubled saves","Before and after: one reel, three edits","The weekly content checklist","Mistakes we stopped making","Behind the scenes of a client shoot"];
const COMP_SAMPLE_VIDEO=["30-second editing walkthrough","How we plan a month of posts","One idea, five formats","Client result in 20 seconds","Quick tips for better hooks"];
const COMP_VIDEO_WORD={"Instagram":"Reel","Facebook Page":"Reel","Facebook Group":"Video","YouTube":"Short","TikTok":"Video","LinkedIn Profile":"Video","LinkedIn Page":"Video"};
/* Demo brand marks: a flat colour and a simple glyph per competitor, drawn inline so nothing is fetched. */
const BRAND_GLYPH=['<path fill="#fff" d="M15 11.5v17l14-8.5z"/>','<path fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" d="M9 15c4-5 7 5 11 0s7 5 11 0M9 25c4-5 7 5 11 0s7 5 11 0"/>','<g fill="#fff"><rect x="9" y="9" width="9" height="9" rx="2"/><rect x="22" y="9" width="9" height="9" rx="2"/><rect x="9" y="22" width="9" height="9" rx="2"/><rect x="22" y="22" width="9" height="9" rx="2"/></g>','<path fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" d="M11 11l18 18M29 11L11 29"/>','<circle cx="20" cy="20" r="6" fill="#fff"/><circle cx="20" cy="20" r="11" fill="none" stroke="#fff" stroke-width="3"/>','<g fill="#fff"><rect x="9" y="19" width="6" height="12" rx="2"/><rect x="17" y="11" width="6" height="20" rx="2"/><rect x="25" y="15" width="6" height="16" rx="2"/></g>'];
function brandIdx(name){let h=0;for(const ch of String(name||"?"))h=(h*33+ch.charCodeAt(0))>>>0;return h%BRAND_GLYPH.length;}
function brandMark(name,cls){const i=brandIdx(name);return `<span class="brand-mark bc${i}${cls?" "+cls:""}" aria-hidden="true"><svg viewBox="0 0 40 40" focusable="false">${BRAND_GLYPH[i]}</svg></span>`;}
function setCompFormat(k){compFormat=["carousel","video"].includes(k)?k:"all";renderCompetitors();}
renderCompetitors();
function competitorPostsHTML(){
  const cards=[];
  competitors.slice(0,5).forEach((c,i)=>{
    const who=esc(c.name)+(c.platform?" · "+esc(c.platform):""),slides=4+(i%4)+2,vw=COMP_VIDEO_WORD[c.platform]||"Video";
    const body=(title)=>`<div class="comp-post-body"><b>${esc(title)}</b><span class="comp-post-by">${brandMark(c.name,"sm")}<span class="sub">${who}</span></span><span class="comp-post-foot"><span class="badge draft">Sample</span><button type="button" class="plain" data-act="openSection" data-ev="click" data-args='["composer"]'>Plan a similar post</button></span></div>`;
    cards.push({kind:"carousel",html:`<article class="comp-post"><div class="comp-thumb bc${brandIdx(c.name)} carousel" aria-hidden="true"><span class="comp-stack"></span>${brandMark(c.name,"lg")}<span class="comp-fmt">Carousel · ${slides} slides</span></div>${body(COMP_SAMPLE_CAROUSEL[i%5])}</article>`});
    cards.push({kind:"video",html:`<article class="comp-post"><div class="comp-thumb bc${brandIdx(c.name)} video" aria-hidden="true">${brandMark(c.name,"lg")}<span class="comp-play"></span><span class="comp-fmt">${vw} · 0:${String(18+i*7).padStart(2,"0")}</span></div>${body(COMP_SAMPLE_VIDEO[i%5])}</article>`});
  });
  const shown=cards.filter(x=>compFormat==="all"||x.kind===compFormat);
  const chip=(k,l)=>`<button type="button" class="chipbtn" aria-pressed="${compFormat===k}" data-act="setCompFormat" data-ev="click" data-args='["${k}"]'>${l}</button>`;
  return `<div class="comp-mixed-bar"><div class="comp-mixed-filter" role="group" aria-label="Format">${chip("all","All")}${chip("carousel","Carousels")}${chip("video","Videos")}</div><span class="sub">Sample cards show the layout. Real posts replace them once an account is connected.</span></div><div class="comp-posts">${shown.map(x=>x.html).join("")}</div>`;
}
function addCompetitor(){
  const g=id=>{const el=document.getElementById(id);return el?el.value.trim():"";};
  const name=g("comp-name");if(!name)return toast("Write the competitor name first");
  if(competitors.some(c=>c.name.toLowerCase()===name.toLowerCase()&&c.handle.toLowerCase()===g("comp-handle").toLowerCase()))return toast("That competitor is already in your list");
  competitors.push({id:uid(),name:name.slice(0,120),handle:g("comp-handle").slice(0,120),platform:g("comp-platform").slice(0,60)});
  ["comp-name","comp-handle"].forEach(id=>{const el=document.getElementById(id);if(el)el.value="";});
  saveCompetitors();renderCompetitors();toast("Competitor added: "+name);
}
function focusCompetitorForm(){const el=document.getElementById("comp-name");if(el){el.scrollIntoView({block:"center",behavior:"smooth"});el.focus({preventScroll:true});}}
function delCompetitor(id){competitors=competitors.filter(c=>numId(c.id)!==numId(id));saveCompetitors();renderCompetitors();}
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
  return '<a class="ghost small" href="https://wa.me/'+d+'" target="_blank" rel="noopener noreferrer" aria-label="Message on WhatsApp">WhatsApp</a>';}
function renderEmployees(){const box=document.getElementById("emp-list");if(!box||!members)return;
  const used=id=>posts.filter(p=>p.assignee===id).length;
  document.getElementById("emp-count").textContent=members.length?plural(members.length,"member","members"):"No members yet";
  box.innerHTML=members.length?members.map(m=>`<div class="item" data-emp="${esc(m.id)}"><div class="main"><div class="meta"><span class="sup sup-ava" aria-hidden="true">${esc((m.name.split(/\s+/).slice(0,2).map(w=>w[0]).join("")||"?").toUpperCase())}</span><b>${esc(m.name)}</b><span class="badge">${esc(m.role||"editor")}</span></div>
    <div class="desc">${[m.job,m.email,m.phone].filter(Boolean).map(esc).join(" · ")||"No contact details"}</div>
    <div class="desc">${plural(used(m.id),"post","posts")} assigned</div></div>
    <div class="acts">${waLink(m.phone)}<button type="button" class="ghost small" data-act="openEmployee" data-ev="click" data-args='["${esc(m.id)}"]'>Edit</button>
    <button type="button" class="ghost small danger" data-act="removeEmployee" data-ev="click" data-args='["${esc(m.id)}"]'>Remove</button></div></div>`).join("")
    :'<div class="empty">Nobody here yet. Add a team member, then pick them in Write a post under More options.</div>';
  paintAssigneeSelect();}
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
    members=members.filter(x=>x.id!==id);posts.forEach(p=>{if(p.assignee===id)p.assignee="";});
    saveMembers();store.set("sm-posts",posts);renderEmployees();if(typeof renderPosts==="function")renderPosts();toast(m.name+" removed");});}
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
function analyticsReportMD(){
  const rows=statsInRange();renderAnalyticsDash();if(!rows.length&&!actSummary)return "";
  const groups=new Map();
  rows.slice().sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:0).forEach(r=>{const k=r.platform+"\u0000"+(r.account||"");if(!groups.has(k))groups.set(k,[]);groups.get(k).push(r);});
  const sum=(a,f)=>a.reduce((t,x)=>t+(Number(x[f])||0),0);
  const lines=["# OmniSocial analytics report","",
    "Range: "+(analyticsRange?"last "+analyticsRange+" days":"all records")+". Generated "+karachiDate()+". "+plural(rows.length,"record","records")+".","",
    ...(actSummary?["## Posting","",actSummary+" Counted from the OmniSocial queue.",""]:[]),
    ...(rows.length?["## Account numbers","","| Platform | Account | Records | Followers now | Change | Reach | Engagement | Posts |","| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |"]:[])];
  groups.forEach((a,k)=>{const [plat,acc]=k.split("\u0000");const ch=a[a.length-1].followers-a[0].followers;
    lines.push("| "+[plat,acc||"-",a.length,fmtNum(a[a.length-1].followers),(ch>0?"+":"")+fmtNum(ch),fmtNum(sum(a,"reach")),fmtNum(sum(a,"engagement")),fmtNum(sum(a,"posts_count"))].join(" | ")+" |");});
  lines.push("","Numbers are the records you logged in OmniSocial or refreshed from a connected backend.");
  return lines.join("\n")+"\n";
}
function exportAnalyticsReport(){
  const md=analyticsReportMD();if(!md)return toast("Post or log a record first to build a report");
  const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([md],{type:"text/markdown"}));
  a.download="omnisocial-analytics-report.md";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000);toast("Report saved as Markdown");
}
function printAnalytics(){
  renderAnalyticsDash();if(!statsInRange().length&&!actSummary)return toast("Post or log a record first to print a report");
  toast("In the print window choose Save as PDF");setTimeout(()=>window.print(),350);
}
function openCompetitorAI(){const d=document.getElementById("comp-ai-dialog");if(!d)return;
  const niche=document.getElementById("comp-ai-niche"),plat=(document.getElementById("comp-platform")||{}).value||"Instagram";
  const paint=()=>{document.getElementById("comp-ai-prompt").value="List 10 real social media accounts that compete with this business: "+(niche.value.trim()||"[describe your business and city]")+".\nFocus on "+plat+" where possible.\nAnswer with one account per line in exactly this format: Name | @handle | Platform\nOnly include accounts you are sure exist. No other text.";};
  niche.oninput=paint;paint();document.getElementById("comp-ai-error").textContent="";d.showModal();niche.focus();}
function parseCompetitorLines(text,defPlat){
  const alias=[["instagram","Instagram"],["youtube","YouTube"],["tiktok","TikTok"],["linkedin","LinkedIn Page"],["facebook","Facebook Page"],["twitter","X (Twitter)"],["threads","Threads"],["pinterest","Pinterest"],["snapchat","Snapchat"]];
  const out=[];
  String(text||"").split(/\r?\n/).forEach(raw=>{
    const line=raw.replace(/^\s*(?:[-*\u2022>]|\d{1,2}[.)])\s+/,"").replace(/[*_`]/g,"").trim();
    if(!line||/^name\s*\|/i.test(line)||/^[-| :]+$/.test(line))return;
    const parts=line.split(/\s*[|\t]\s*|\s+[-\u2013\u2014]\s+/).map(x=>x.trim()).filter(Boolean);
    let name=parts[0]||"";
    const handle=(parts.find(p=>/^@[\w.]{2,}$/.test(p))||(line.match(/@[\w.]{2,}/)||[])[0]||"");
    const low=line.toLowerCase();const hit=alias.find(([k])=>low.includes(k));
    name=name.replace(/@[\w.]+/g,"").trim()||handle.replace(/^@/,"");
    if(name.length<2||name.length>120)return;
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
  const csv=document.querySelector('[data-act="exportAnalyticsCSV"]');
  if(csv&&!document.querySelector('[data-act="exportAnalyticsReport"]'))csv.insertAdjacentHTML("afterend",' <button type="button" class="ghost small" data-act="exportAnalyticsReport" data-ev="click">Report (Markdown)</button> <button type="button" class="ghost small" data-act="printAnalytics" data-ev="click">Print or save PDF</button>');
  const add=document.querySelector('#s-competitors [data-act="addCompetitor"]');
  if(add&&!document.querySelector('[data-act="openCompetitorAI"]'))add.insertAdjacentHTML("afterend",' <button type="button" class="ghost" data-act="openCompetitorAI" data-ev="click">Find with AI</button>');
  document.body.insertAdjacentHTML("beforeend",`<dialog class="ask comp-ai-dialog" id="comp-ai-dialog" aria-labelledby="comp-ai-title"><div class="ask-pad">
    <h2 class="sectitle nomargin" id="comp-ai-title">Find competitors with an AI assistant</h2>
    <p class="sub">OmniSocial does not run an AI model in this browser. Copy the request into ChatGPT, Claude or Gemini, then paste its answer here.</p>
    <div class="field"><label class="flabel" for="comp-ai-niche">Your business or niche</label><input id="comp-ai-niche" maxlength="160" autocomplete="off" placeholder="Video editing studio in Lahore"></div>
    <div class="field"><label class="flabel" for="comp-ai-prompt">Request to copy</label><textarea id="comp-ai-prompt" rows="5" readonly></textarea><p class="hintline"><button type="button" class="ghost small" id="comp-ai-copy">Copy request</button></p></div>
    <div class="field"><label class="flabel" for="comp-ai-paste">Paste the answer</label><textarea id="comp-ai-paste" rows="6" placeholder="Name | @handle | Platform"></textarea></div>
    <p class="field-error" id="comp-ai-error" role="alert"></p>
    <div class="row"><button type="button" class="btn" id="comp-ai-add">Add to my list</button><button type="button" class="ghost" id="comp-ai-close">Close</button></div></div></dialog>`);
  const dlg=document.getElementById("comp-ai-dialog");
  if(new URLSearchParams(location.search).get("entry")==="signin")setTimeout(()=>{openSection("settings");
    document.getElementById("backend-anchor")?.scrollIntoView({block:"start"});document.getElementById("be-email")?.focus({preventScroll:true});},200);
  document.getElementById("comp-ai-close").addEventListener("click",()=>dlg.close());
  document.getElementById("comp-ai-copy").addEventListener("click",()=>copyText(document.getElementById("comp-ai-prompt").value,"Request copied. Paste it into your AI assistant."));
  document.getElementById("comp-ai-add").addEventListener("click",()=>{const err=document.getElementById("comp-ai-error");
    const found=parseCompetitorLines(document.getElementById("comp-ai-paste").value,(document.getElementById("comp-platform")||{}).value||"Instagram");
    if(!found.length){err.textContent="No accounts found. Use one per line: Name | @handle | Platform.";return;}
    let added=0,skipped=0;
    found.slice(0,20).forEach(x=>{if(competitors.length>=100||competitors.some(k=>k.name.toLowerCase()===x.name.toLowerCase()&&k.handle.toLowerCase()===x.handle.toLowerCase())){skipped++;return;}
      competitors.push({id:uid(),name:x.name,handle:x.handle,platform:x.platform});added++;});
    saveCompetitors();renderCompetitors();dlg.close();document.getElementById("comp-ai-paste").value="";
    toast(added?(plural(added,"competitor","competitors")+" added"+(skipped?", "+skipped+" already on the list":"")):"All of those are already on your list");});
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
  function close(restore){if(!pop)return;pop.hidden=true;if(restore&&input)input.focus();input=null;}
  function inRange(o){const v=iso(o.y,o.m,o.d);return !(input.min&&v<input.min)&&!(input.max&&v>input.max);}
  function pick(o){if(!inRange(o))return;input.value=iso(o.y,o.m,o.d);
    input.dispatchEvent(new Event("input",{bubbles:true}));input.dispatchEvent(new Event("change",{bubbles:true}));close(true);}
  function paint(){
    const t=todayObj(),sel=parse(input.value),first=new Date(view.y,view.m,1);
    const lead=(first.getDay()+6)%7,cells=[];
    for(let i=0;i<42;i++){const o=addDays({y:view.y,m:view.m,d:1},i-lead);cells.push(o);}
    const same=(a,b)=>a&&b&&a.y===b.y&&a.m===b.m&&a.d===b.d;
    pop.innerHTML=`<div class="dp-head"><button type="button" class="dp-nav" data-dp="prev" aria-label="Previous month"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 6-6 6 6 6"/></svg></button>
      <b class="dp-title" aria-live="polite">${MONTHS[view.m]} ${view.y}</b>
      <button type="button" class="dp-nav" data-dp="next" aria-label="Next month"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg></button></div>
      <div class="dp-grid" role="grid" aria-label="${MONTHS[view.m]} ${view.y}">${DOW.map(d=>`<span class="dp-dow" role="columnheader">${d}</span>`).join("")}${cells.map(o=>{
        const out=o.m!==view.m,cls=["dp-day",out?"out":"",same(o,t)?"today":"",same(o,sel)?"sel":"",same(o,focus)?"focus":""].filter(Boolean).join(" ");
        return `<button type="button" role="gridcell" class="${cls}" tabindex="${same(o,focus)?0:-1}" data-d="${iso(o.y,o.m,o.d)}" aria-label="${fmtLong(o.y,o.m,o.d)}" aria-selected="${same(o,sel)}"${inRange(o)?"":" disabled"}>${o.d}</button>`;}).join("")}</div>
      <div class="dp-foot"><button type="button" class="dp-quick" data-dp="today">Today</button><button type="button" class="dp-quick" data-dp="tomorrow">Tomorrow</button><button type="button" class="dp-quick" data-dp="week">In a week</button>${input.required?"":'<button type="button" class="dp-quick dp-clear" data-dp="clear">Clear</button>'}</div>`;
  }
  function place(){const r=input.getBoundingClientRect(),w=Math.min(300,innerWidth-16);
    pop.style.width=w+"px";pop.classList.toggle("dp-sheet",innerWidth<=560);
    if(innerWidth<=560){pop.style.left="8px";pop.style.top="";return;}
    const h=pop.offsetHeight||330;let top=r.bottom+6;if(top+h>innerHeight-8&&r.top-h-6>8)top=r.top-h-6;
    pop.style.left=Math.max(8,Math.min(r.left,innerWidth-w-8))+"px";pop.style.top=Math.max(8,top)+"px";}
  function open(el){
    if(!pop){pop=document.createElement("div");pop.id="dp-pop";pop.className="dp-pop";pop.setAttribute("role","dialog");pop.setAttribute("aria-label","Choose a date");pop.hidden=true;document.body.appendChild(pop);
      pop.addEventListener("click",e=>{e.stopPropagation();const b=e.target.closest("button");if(!b)return;
        if(b.dataset.d){pick(parse(b.dataset.d));return;}
        const k=b.dataset.dp,t=todayObj();
        if(k==="prev"||k==="next"){const n=new Date(view.y,view.m+(k==="next"?1:-1),1);view={y:n.getFullYear(),m:n.getMonth(),d:1};focus={y:view.y,m:view.m,d:1};paint();return;}
        if(k==="today")pick(t);if(k==="tomorrow")pick(addDays(t,1));if(k==="week")pick(addDays(t,7));
        if(k==="clear"){input.value="";input.dispatchEvent(new Event("input",{bubbles:true}));input.dispatchEvent(new Event("change",{bubbles:true}));close(true);}});
      pop.addEventListener("keydown",e=>{
        const f=focus||todayObj();let n=null;
        if(e.key==="Escape"){e.preventDefault();close(true);return;}
        if(e.key==="ArrowLeft")n=addDays(f,-1);else if(e.key==="ArrowRight")n=addDays(f,1);else if(e.key==="ArrowUp")n=addDays(f,-7);else if(e.key==="ArrowDown")n=addDays(f,7);
        else if(e.key==="PageUp")n=new Date(f.y,f.m-1,f.d);else if(e.key==="PageDown")n=new Date(f.y,f.m+1,f.d);
        else if(e.key==="Home")n=addDays(f,-((new Date(f.y,f.m,f.d).getDay()+6)%7));else if(e.key==="End")n=addDays(f,6-((new Date(f.y,f.m,f.d).getDay()+6)%7));
        if(n){e.preventDefault();if(n instanceof Date)n={y:n.getFullYear(),m:n.getMonth(),d:n.getDate()};focus=n;view={y:n.y,m:n.m,d:1};paint();const b=pop.querySelector(".dp-day.focus");if(b)b.focus();}});
      document.addEventListener("click",e=>{if(pop&&!pop.hidden&&!e.target.closest(".dp-wrap"))close(false);});
      addEventListener("resize",()=>{if(pop&&!pop.hidden&&input)place();});
      addEventListener("scroll",()=>{if(pop&&!pop.hidden&&input&&innerWidth>560)place();},true);}
    if(input===el&&!pop.hidden){close(true);return;}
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
function jumpTo(id){const el=document.getElementById(id);if(el)el.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"start"});}
function syncThemeSeg(){const t=document.documentElement.dataset.theme;
  document.querySelectorAll("[data-theme-choice]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.themeChoice===t)));}
function setTheme(t){if(document.documentElement.dataset.theme!==t){const b=document.getElementById("theme-toggle");if(b)b.click();}syncThemeSeg();}
new MutationObserver(syncThemeSeg).observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]});
function paintSettingsExtras(){syncThemeSeg();
  const sel=document.getElementById("set-tz"),src=document.getElementById("p-tz");if(!sel||!src)return;
  if(!sel.options.length)sel.innerHTML=src.innerHTML;
  sel.value=store.get("sm-tz","Asia/Karachi");}
document.getElementById("set-tz")?.addEventListener("change",e=>{
  const src=document.getElementById("p-tz");store.set("sm-tz",e.target.value);
  if(src){src.value=e.target.value;src.dispatchEvent(new Event("change"));}});
const ACTIONS={openInboxContact,toggleCalBestTimes,exportCalendarICS,clearCalFilters,calBestDay,scheduleCalDraftNextSlot,setCompFormat,focusCompetitorForm,toggleAccDemo,openAccountPop,openConnectPop,closeAccPop,popConnect,popDisconnect,popAddConnect,toggleAnalyticsSample,closeAccAdd,setAnalyticsMetric,clearAnalyticsPlatform,openLog,discardDraft,exportAnalyticsReport,printAnalytics,openCompetitorAI,openEmployee,removeEmployee,jumpTo,setTheme,setInboxView,setInboxPlatform,openInboxChat,closeInboxChat,toggleInboxLog,jumpInboxSources,insertInboxQuickReply,copyInboxReply,copyCommentForDM,setInboxStatus,setInboxAccount,markAllSeen,setInboxReaction,editInboxReply,clearInboxReply,saveInboxReply,addCompetitor,delCompetitor,renderCompetitors,renderWhatsapp,saveWhatsapp,saveWhatsAppUrl,checkWhatsApp,openSettings,openQueueDay,claimLocalData,clearLocalForNewUser,copyPendingInvite,pruneSelection,editBio,editBuiltinItem,editCustomItem,editInboxAccount,editOutreachDate,loadShareLinks,moveBio,reopenOnboard,revokeShareLink,setOutreachStatus,useMediaInComposer,loadConnections,loadPublishQueue,loadTeam,pickPlatform,acceptInvite,addAccountConnect,addBio,addCustomItem,addInbox,addMediaLink,addOutreach,addPost,addStat,addTagSet,addUtm,backendAuth,backendLogout,backendPull,backendPush,bestTime,bulkAdd,bulkCopy,bulkDelete,bulkStatus,calDay,calMove,cancelEdit,changePassword,changeRole,clearQueueFilters,clearSelect,closeAndCmd,closeAndInbox,closeAndOpen,closeAndTheme,closeDialog,connectPlatform,copyAllPlatforms,copyBio,copyBioLink,copyPost,copyText,createWorkspace,cycleInbox,cycleOutreach,cycleStatus,debouncedRender,delBio,delCustomItem,delInbox,delMediaLink,delOutreach,delPost,delStat,disconnectPlatform,doCopySelected,dupPost,editOutreachNote,editPost,editPostResult,editStat,enableNotifications,exportAnalyticsCSV,exportCSV,exportData,focusStatForm,forgotPassword,hookHelp,importCSV,importData,inviteMember,loadMediaPreview,movePost,openCalPost,openSection,recyclePost,refreshLiveAnalytics,rememberPrev,removeMember,renderAccounts,renderCal,renderConnect,renderInbox,renderOutreach,renderPosts,renderStats,replyInbox,resetWithToken,retryPublish,saveNote,selectAnalyticsPlatform,sendShareDecision,setAnalyticsRange,setCalView,setQueueFilter,sharePostLink,showMorePosts,skipOnboard,switchWorkspace,toggleAllPlatforms,toggleAllTimes,toggleMore,toggleQueueFilter,toggleRecycleOnly,toggleSelect,useTemplate,verifyEmailFlow};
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
      if(cleanList.length)PLATFORMS.splice(0,PLATFORMS.length,...cleanList); /* khali/kharab list asal accounts nahi urati */
    }}catch(e){}
  /* Cycle 29 (743): kharab queue slot record screen nahi girata */
  const cleanSlots29=v=>{const out=Array.isArray(v)?[...new Set(v.map(t=>normTime(t)).filter(Boolean))].sort().slice(0,24):[]; /* Cycle 38 (935) */
    return out.length?out:["09:00","13:00","19:00"];};
  const persistAccounts=()=>store.set("sm-accounts-list",
    PLATFORMS.map(p=>({name:p.name,user:p.user,url:p.url||"",color:p.color||"#888"})));
  document.addEventListener("click",async e=>{
    const db=e.target.closest("[data-delete-account]");
    if(db){const i=+db.dataset.deleteAccount,p=PLATFORMS[i];if(!p)return;
      if(!(await askConfirm("Delete "+p.name+" ("+p.user+")? This handle will remain on old posts and outreach; it will only be removed from the accounts list.")))return;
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
      renderAccounts();renderConnect();refreshAccountDropdowns();renderNavCounts();
      toast("Account deleted");return;}
    const eb=e.target.closest("[data-edit-account]");
    if(eb){const i=+eb.dataset.editAccount,p=PLATFORMS[i];if(!p)return;
      const name=await askPrompt("Account name",p.name);if(name===null)return;
      const userRaw39=await askPrompt("Handle / username",p.user);if(userRaw39===null)return;
      const user=userRaw39.trim();
      if(!name.trim()||!user.trim()||!hasVisible(name))return toast("Enter both a name and a handle with visible text"); /* Cycle 31 (775) */
      if(charCount(name.trim())>80||charCount(user.trim())>120) /* Cycle 18 (490) */return toast("Keep the name within 80 characters and the handle within 120");
      if(hasBadChars(name)||!validHandle29(user))return toast("Enter only the username as the handle, not a full link or just @"); /* Cycle 29 (742) */
      /* Cycle 16 (440): edit se duplicate account nahi banta */
      if(PLATFORMS.some((x,j)=>j!==i&&basePlatform(x.name)===basePlatform(p.name)&&normHandle(x.user)===normHandle(user))
        ||connections.some(c=>c.platform===basePlatform(p.name)&&normHandle(c.handle)===normHandle(user)
          &&normHandle(c.handle)!==normHandle(p.user)))
        return toast("This account is already in the list");
      /* Cycle 15 (407): naam badalne se platform nahi tootta, warna
         sync aur connect dono is account ko pehchante hi nahi thay */
      const platName=basePlatform(p.name);
      const prevAcc={name:p.name,user:p.user,url:p.url};
      const oldConnKey=connKey(platName,p.user),wasConnected=!!connected[oldConnKey];
      p.name=name.trim().startsWith(platName)?name.trim():platName+" — "+name.trim();
      p.user=user.trim();
      p.url=profileUrl({name:p.name,user:p.user,url:""})||"";
      /* Cycle 21 (571): connected nishaan naye handle par jata hai,
         puranay handle par atka nahi rehta */
      if(wasConnected){delete connected[oldConnKey];connected[connKey(platName,p.user)]=true;}
      if(!persistAccounts()||!store.set("sm-connected",connected)){
        Object.assign(p,prevAcc);
        if(wasConnected){delete connected[connKey(platName,user.trim())];connected[oldConnKey]=true;}
        persistAccounts();store.set("sm-connected",connected);
        renderAccounts();renderConnect();refreshAccountDropdowns();
        return toast("Account could not be saved. The previous name was restored");}
      overrides[i]={name:p.name,user:p.user};store.set("sm-account-overrides",overrides);
      renderAccounts();renderConnect();refreshAccountDropdowns();toast("Account updated");return;}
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
        renderAccounts();renderConnect();refreshAccountDropdowns();}
      toast(added.length?plural(added.length,"account","accounts")+" added to "+resolved+(skipped.length?". Skipped "+skipped.length+": "+skipped.slice(0,3).join(", ")+(skipped.length>3?"...":"")+" (not a valid handle, or already listed)":"")+". Connect them from the Connect tab."
        :"Nothing added. Each handle was invalid or already listed.");
      return;}
    if(e.target.id==="nav-settings"){goSettings();return;}
    if(e.target.id==="nav-inbox"){goInbox();return;}
    if(e.target.id==="reset-data-btn"){
      if(!(await askConfirm("All local data will be cleared: posts, outreach, analytics, everything. Have you exported a backup first?")))return;
      if(!(await askConfirm("Are you sure? This cannot be undone.")))return;
      Object.keys(localStorage).filter(k=>/^(sm|wt)-/.test(k)).forEach(k=>localStorage.removeItem(k)); /* wt- are v108 names */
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
        if(!workspaceId)return toast("Select a workspace first");
        if(e.target.id==="ws-rename-btn"){
          const curWs=workspaces.find(w=>w.id===workspaceId);
          const name=await askPrompt("New workspace name",curWs?curWs.name:"");if(name===null||!name.trim())return; /* Cycle 15 (423) */
          await beFetch("/api/workspaces/"+workspaceId,{method:"PUT",body:JSON.stringify({name:name.trim()})});
          toast("Name updated");
        }else if(e.target.id==="ws-leave-btn"){
          if(!(await askConfirm("Leave this team? You will not be able to return without a new invite.")))return;
          await beFetch("/api/workspaces/"+workspaceId+"/leave",{method:"POST",body:"{}"});
          toast("You left the team");
        }else{
          if(!(await askConfirm("The workspace will be deleted, team members will lose access, and connected accounts in this workspace will be disconnected. Posts will become personal, ready posts will become drafts, and share links will stop working. Are you sure?")))return; /* Cycle 15 (400/423) */
          await beFetch("/api/workspaces/"+workspaceId,{method:"DELETE"});
          toast("Workspace deleted");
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
      const slots=cleanSlots29(store.get("sm-queue-slots",null)); /* Cycle 29 (743) */
      if(!slots.length)return toast("Add queue times in Settings first");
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
        time=slots.find(t=>!taken.has(t)&&(dayOff>0||t>(nowTime.hour+":"+nowTime.minute)))||"";
        if(time)date=ds;
      }
      if(!time)return toast("Every queue time that day already has a post. Add another time under Settings, or set the date and time yourself");
      document.getElementById("p-date").value=date;document.getElementById("p-time").value=time;
      if(document.getElementById("p-status").value==="draft")document.getElementById("p-status").value="ready";
      renderPreview();saveComposerDraft();toast("Queue time set: "+date+" "+time);return;}
  });
  function renderSlotHint(){
    const slots=cleanSlots29(store.get("sm-queue-slots",null)); /* Cycle 29 (743) */
    const inp=document.getElementById("slot-times");if(inp&&!inp.value)inp.value=slots.join(", ");
    const hint=document.getElementById("slot-hint");if(hint)hint.textContent="Queue times: "+slots.join(", ")+" (change in Settings)";
  }
  // 3) Media upload: sirf link tha, phone se photo chunna hi nahi tha
  const fileEl=document.getElementById("p-media-file");
  if(fileEl)fileEl.addEventListener("change",()=>{
    const f=fileEl.files&&fileEl.files[0];fileEl.value="";if(!f)return; /* Cycle 16 (438): wahi file dobara chun sakte ho */
    if(!/^(image|video)\//.test(f.type||"")||/svg/i.test(f.type||""))return toast("Add only a photo or video file. SVG files are not supported"); /* Cycle 36 (889) */
    if(f.size>1500000)return toast("File is larger than 1.5 MB and cannot be saved in the browser. Add a Drive link below instead");
    const r=new FileReader();
    r.onload=()=>{document.getElementById("p-media").value=r.result;renderPreview();saveComposerDraft();toast("Photo added: "+f.name);};
    /* Cycle 36 (889): file parhi na jaye to khamoshi nahi, saaf wajah */
    r.onerror=()=>toast("Could not read the file. Try another photo or video");
    r.onabort=()=>toast("File upload was interrupted. Try again");
    r.readAsDataURL(f);
  });
  // media data URL ko safeUrl rokta tha, is liye addPost check se pehle nahi, preview mein dikhao
  const tz=document.getElementById("p-tz");
  if(tz){let draftTz="";try{const dv2=JSON.parse(localStorage.getItem("sm-composer-draft-v2")||"null");
      if(dv2&&dv2.tz)draftTz=dv2.tz;}catch(e){}
    tz.value=draftTz||store.get("sm-tz","Asia/Karachi");
    tz.addEventListener("change",()=>{store.set("sm-tz",tz.value);paintTzHint();});
    paintTzHint();}
  const platSel=document.getElementById("p-platform");
  if(platSel)platSel.addEventListener("change",renderCross);
  renderCross();renderSlotHint();renderAccounts();
  if(window.__pendingDraft){applyComposerDraft(window.__pendingDraft);window.__pendingDraft=null;}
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
  const slots=Array.isArray(raw)?raw.filter(t=>/^\d{2}:\d{2}$/.test(t)).slice(0,5):["09:00","13:00","19:00"];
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
  document.querySelectorAll("[data-libtab]").forEach(btn=>{
    btn.addEventListener("click",()=>{
      document.querySelectorAll("[data-libtab]").forEach(x=>x.setAttribute("aria-pressed",String(x===btn)));
      document.querySelectorAll(".libgroup").forEach(g=>{
        g.style.display=g.dataset.libgroup===btn.dataset.libtab?"":"none";});
    });});
  const firstTab=document.querySelector('[data-libtab="bio"]');
  if(firstTab)firstTab.click();
  paintSlotTimes();
  document.addEventListener("click",e=>{
    if(e.target&&e.target.id==="slot-save"){
      const vals=[...document.querySelectorAll(".slot-time")].map(el=>el.value).filter(Boolean);
      const hidden=document.getElementById("slot-times");
      if(hidden&&vals.length)hidden.value=vals.join(", ");
    }
  },true);
  const fileEl=document.getElementById("p-media-file");
  if(fileEl)fileEl.addEventListener("change",()=>{
    const name=document.getElementById("p-media-name");
    const f=fileEl.files&&fileEl.files[0];
    if(name&&f)name.textContent=f.name;
  });
})();

/* ============================================================
   Motion module (2026-12-19): asal GSAP library (vendor/gsap.min.js)
   — pattern copy nahi. Section stagger entrance, chart bar stagger,
   tab indicator slide. Count-up upar countUp() mein GSAP par hai.
   Sirf transform/opacity, reduced-motion par kuch nahi chalta,
   GSAP load na ho to content seedha solid (halka kabhi nahi).
   ============================================================ */
const MOTION_RM=()=>matchMedia("(prefers-reduced-motion: reduce)").matches;
if(window.gsap&&!MOTION_RM())document.body.classList.add("gsap-on");
function animateSection(sec){
  if(!sec||!window.gsap||MOTION_RM())return;
  const mobile=innerWidth<=760;
  const cards=[...sec.querySelectorAll(".item,.an-card,#dash-stats>div,.strip>div,.an-kpis>div")]
    .filter(el=>el.offsetParent!==null).slice(0,mobile?8:14);
  if(cards.length)gsap.fromTo(cards,
    {opacity:0,y:mobile?5:9},
    {opacity:1,y:0,duration:.24,ease:"power3.out",stagger:mobile?.018:.025,
     delay:0,overwrite:"auto",clearProps:"transform,opacity"});
  const bars=[...sec.querySelectorAll(".chart .col i")].slice(0,24);
  if(bars.length)gsap.fromTo(bars,{scaleY:.12},
    {scaleY:1,duration:.42,ease:"power3.out",stagger:.028,delay:.06,
     overwrite:"auto",clearProps:"transform"});
}
/* Tab indicator slide: libtabs + notif-tabs, GSAP spring (back.out halka) */
function initTabIndicator(containerSel,btnSel){
  const box=document.querySelector(containerSel);if(!box||!window.gsap)return;
  const ind=document.createElement("span");ind.className="tab-ind";ind.setAttribute("aria-hidden","true");
  box.prepend(ind);
  const move=(animate)=>{
    const active=box.querySelector(btnSel+'[aria-pressed="true"]');
    if(!active||box.offsetParent===null&&!box.closest(".notif-panel"))return;
    const x=active.offsetLeft,w=active.offsetWidth,h=active.offsetHeight,y=active.offsetTop;
    if(!w)return;
    if(animate&&!MOTION_RM())gsap.to(ind,{x,y,width:w,height:h,opacity:1,duration:.26,ease:"back.out(1.4)",overwrite:"auto"});
    else gsap.set(ind,{x,y,width:w,height:h,opacity:1});
  };
  box.addEventListener("click",e=>{if(e.target.closest(btnSel))requestAnimationFrame(()=>move(true));});
  addEventListener("resize",()=>move(false));
  requestAnimationFrame(()=>move(false));
  return move;
}
window.moveLibInd=initTabIndicator(".libtabs","[data-libtab]");
window.moveNotifInd=initTabIndicator(".notif-tabs","[data-notif-tab]");
/* Notif panel khulay to indicator sahi jagah par (hidden mein width 0 hoti hai) */
document.getElementById("notif-btn")?.addEventListener("click",()=>setTimeout(()=>moveNotifInd&&moveNotifInd(false),30));
/* Pehli load par jo section khula hai us ka entrance */
requestAnimationFrame(()=>animateSection(document.querySelector(".section.active")));
